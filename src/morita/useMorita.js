// Conversación por voz con Morita.
// Ciclo manos libres: hablar → escuchar → pensar (Claude + herramientas) → hablar → escuchar…
import { useCallback, useEffect, useRef, useState } from "react";
import { pedirRespuesta } from "./moritaApi";
import { ejecutarHerramienta } from "./herramientas";
import { soporteVoz, useVoz } from "./useVoz";
import { useCart } from "../context/CartContext";

export const SALUDO =
  "¡Hola! Soy Morita, tu mesera virtual. Cuéntame, ¿tienes antojo de algo salado o de algo dulce?";

// La conversación arranca con el saludo que Morita ya dijo en voz alta.
const historialInicial = () => [
  { role: "user", content: [{ type: "text", text: "(El cliente acaba de abrir la conversación con Morita.)" }] },
  { role: "assistant", content: [{ type: "text", text: SALUDO }] },
];

const MAX_HISTORIAL = 44; // el servidor acepta hasta 60 mensajes
const MAX_VUELTAS_HERRAMIENTAS = 6;
const MAX_ESCUCHAS_VACIAS = 2;

/**
 * estado: "inactiva" | "escuchando" | "pensando" | "hablando" | "en-espera"
 */
export function useMorita({ productos, mesaNumero, onFinalizar }) {
  const carrito = useCart();
  const voz = useVoz();

  const [estado, setEstado] = useState("inactiva");
  const [textoCliente, setTextoCliente] = useState("");
  const [textoMorita, setTextoMorita] = useState("");
  const [producto, setProducto] = useState(null);
  const [aviso, setAviso] = useState("");
  const [modoTexto, setModoTexto] = useState(!soporteVoz.escuchar);

  const historialRef = useRef(historialInicial());
  const activaRef = useRef(false);
  const vaciasRef = useRef(0);
  const abortRef = useRef(null);
  const turnoRef = useRef(0); // cada turno nuevo invalida los anteriores

  // Siempre los datos más recientes para las herramientas (los callbacks viven entre renders).
  const ctxRef = useRef({});
  useEffect(() => {
    ctxRef.current = { productos, mesaNumero, onFinalizar, ...carrito };
  });

  /* ---------------- escuchar ---------------- */
  const escucharRef = useRef(() => {});

  const procesar = useCallback(
    async (texto) => {
      if (!activaRef.current) return;
      const turno = ++turnoRef.current;
      const vigente = () => activaRef.current && turnoRef.current === turno;
      voz.detenerEscucha();
      setTextoCliente(texto);
      setTextoMorita("");
      setAviso("");
      setEstado("pensando");

      if (historialRef.current.length > MAX_HISTORIAL) historialRef.current = historialInicial();
      const historial = historialRef.current;
      historial.push({ role: "user", content: [{ type: "text", text: texto.slice(0, 500) }] });

      const controller = new AbortController();
      abortRef.current = controller;
      let finalizarDespues = false;
      const textos = [];

      try {
        for (let vuelta = 0; vuelta < MAX_VUELTAS_HERRAMIENTAS; vuelta += 1) {
          const { content, stop_reason } = await pedirRespuesta(historial, controller.signal);
          if (!vigente()) return;
          // El contenido se guarda tal cual (incluye bloques de thinking con su firma).
          historial.push({ role: "assistant", content });

          content.filter((b) => b.type === "text" && b.text.trim()).forEach((b) => textos.push(b.text.trim()));
          const usos = content.filter((b) => b.type === "tool_use");
          if (stop_reason !== "tool_use" || usos.length === 0) break;

          const c = ctxRef.current;
          const pendientes = { items: 0 };
          const resultados = usos.map((uso) => {
            const r = ejecutarHerramienta(uso.name, uso.input, {
              productos: c.productos,
              lineas: c.lineas,
              mesaNumero: c.mesaNumero,
              agregar: c.agregar,
              decrementar: c.decrementar,
              eliminar: c.eliminar,
              mostrar: setProducto,
              finalizar: () => {
                finalizarDespues = true;
              },
              pendientes,
            });
            return { type: "tool_result", tool_use_id: uso.id, content: r.content, ...(r.is_error ? { is_error: true } : {}) };
          });
          // Todos los resultados en un solo mensaje.
          historial.push({ role: "user", content: resultados });
        }
      } catch (err) {
        if (err?.name === "AbortError" || !vigente()) return;
        console.error("[Morita]", err);
        // Si el servidor rechazó la conversación, empezamos de nuevo para no quedar atascados.
        if (err.status === 400) historialRef.current = historialInicial();
        else historial.pop();
        textos.length = 0;
        textos.push("Uy, se me cortó la comunicación con la cocina. ¿Me lo repites, por favor?");
        setAviso(err.message);
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
      }

      if (!vigente()) return;
      const respuesta = textos.join(" ") || "¿Te ayudo con algo más del menú?";
      setTextoMorita(respuesta);
      setEstado("hablando");
      await voz.hablar(respuesta);
      if (!vigente()) return;

      if (finalizarDespues) {
        activaRef.current = false;
        setEstado("inactiva");
        ctxRef.current.onFinalizar?.();
        return;
      }
      escucharRef.current();
    },
    [voz],
  );

  const escuchar = useCallback(() => {
    if (!activaRef.current) return;
    if (!soporteVoz.escuchar) {
      setModoTexto(true);
      setEstado("en-espera");
      return;
    }
    setEstado("escuchando");
    setTextoCliente("");
    voz.escuchar({
      onParcial: (t) => setTextoCliente(t),
      onFinal: (t) => {
        vaciasRef.current = 0;
        procesar(t);
      },
      onFin: () => {
        if (!activaRef.current) return;
        vaciasRef.current += 1;
        if (vaciasRef.current <= MAX_ESCUCHAS_VACIAS) escucharRef.current();
        else setEstado("en-espera"); // espera a que toque el micrófono
      },
      onError: (codigo) => {
        if (!activaRef.current) return;
        if (codigo === "not-allowed" || codigo === "service-not-allowed") {
          setAviso("No tengo permiso para usar el micrófono. Actívalo o escríbeme.");
          setModoTexto(true);
        } else if (codigo === "network") {
          setAviso("El reconocimiento de voz necesita internet. Puedes escribirme.");
          setModoTexto(true);
        } else if (codigo === "no-soportado") {
          setModoTexto(true);
        }
        if (codigo !== "no-speech") setEstado("en-espera");
      },
    });
  }, [voz, procesar]);

  useEffect(() => {
    escucharRef.current = escuchar;
  }, [escuchar]);

  /* ---------------- acciones públicas ---------------- */

  /** Llamar DENTRO de un clic (permiso de micrófono y audio en iOS). */
  const iniciar = useCallback(() => {
    activaRef.current = true;
    vaciasRef.current = 0;
    const turno = ++turnoRef.current;
    historialRef.current = historialInicial();
    setTextoCliente("");
    setTextoMorita(SALUDO);
    setProducto(null);
    setAviso("");
    setEstado("hablando");
    voz.hablar(SALUDO).then(() => {
      if (activaRef.current && turnoRef.current === turno) escucharRef.current();
    });
  }, [voz]);

  const colgar = useCallback(() => {
    activaRef.current = false;
    turnoRef.current += 1;
    abortRef.current?.abort();
    voz.detenerEscucha();
    voz.callarse();
    setEstado("inactiva");
  }, [voz]);

  /** Botón de micrófono / tocar el avatar. */
  const alternarMicrofono = useCallback(() => {
    if (!activaRef.current) return;
    if (estado === "escuchando") {
      voz.detenerEscucha();
      setEstado("en-espera");
    } else if (estado === "hablando") {
      voz.callarse(); // interrumpir: hablar() se resuelve y vuelve a escuchar
    } else if (estado === "en-espera") {
      vaciasRef.current = 0;
      escuchar();
    }
  }, [estado, voz, escuchar]);

  const enviarTexto = useCallback(
    (texto) => {
      const t = texto.trim();
      if (!t || !activaRef.current || estado === "pensando") return;
      voz.callarse();
      procesar(t);
    },
    [estado, voz, procesar],
  );

  useEffect(() => () => colgar(), [colgar]);

  return {
    estado,
    textoCliente,
    textoMorita,
    producto,
    aviso,
    modoTexto,
    setModoTexto,
    puedeEscuchar: soporteVoz.escuchar,
    iniciar,
    colgar,
    alternarMicrofono,
    enviarTexto,
  };
}
