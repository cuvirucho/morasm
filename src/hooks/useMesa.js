import { useCallback, useEffect, useRef, useState } from "react";
import { onSnapshot } from "firebase/firestore";
import { refMesa, tieneClaveVigente } from "../firebase/pedidosMesa";

const TOTAL_MESAS = Number(import.meta.env.VITE_MESAS_TOTAL) || 4;

/** Lee ?mesa=N de la URL. */
function leerMesaDeUrl() {
  const raw = new URLSearchParams(window.location.search).get("mesa");
  if (raw == null || raw.trim() === "") return { numero: null, invalida: false };
  const n = Number(raw);
  const valida = Number.isInteger(n) && n >= 1 && n <= TOTAL_MESAS;
  return { numero: valida ? n : null, invalida: !valida };
}

// Memoria por mesa en sessionStorage: última lista conocida y productos quitados por el local.
const claveMemoria = (n) => `menu4d-mesa${n}-estado`;

const leerMemoria = (n) => {
  try {
    const m = JSON.parse(sessionStorage.getItem(claveMemoria(n)));
    return m && Array.isArray(m.items) && Array.isArray(m.quitados) ? m : null;
  } catch {
    return null;
  }
};

const guardarMemoria = (n, m) => {
  try {
    sessionStorage.setItem(claveMemoria(n), JSON.stringify(m));
  } catch {
    /* sin almacenamiento: el aviso funciona solo mientras la página siga abierta */
  }
};

const resumir = (item) => ({
  id: item.id,
  nombre: item.nombre || "Producto",
  precioVenta: Number(item.precioVenta) || 0,
});

/**
 * Mesa actual (desde la URL) y su pedido en vivo desde `pedidos/mesa{n}` (solo lectura).
 * Detecta los productos que el tomador de pedidos quita y cuándo finaliza la mesa.
 *   onQuitados(lista) → se quitaron productos
 *   onCerrada()       → el tomador finalizó/borró la mesa
 */
export function useMesa({ onQuitados, onCerrada } = {}) {
  const [{ numero, invalida }] = useState(leerMesaDeUrl);
  const [estado, setEstado] = useState({
    status: "loading",
    items: [],
    claveVigente: false,
    quitados: [],
    vistos: 0,
  });

  const memoriaRef = useRef(null);
  const callbacksRef = useRef({ onQuitados, onCerrada });
  useEffect(() => {
    callbacksRef.current = { onQuitados, onCerrada };
  }, [onQuitados, onCerrada]);

  useEffect(() => {
    if (!numero) return undefined;
    memoriaRef.current = leerMemoria(numero);

    return onSnapshot(
      refMesa(numero),
      (snap) => {
        const existe = snap.exists();
        const data = existe ? snap.data() : null;
        const items = Array.isArray(data?.items) ? data.items : [];
        const previa = memoriaRef.current;

        let quitados = previa?.quitados || [];
        let vistos = previa?.vistos || 0;
        let nuevos = [];
        let cerrada = false;

        if (!existe) {
          // El tomador finalizó o borró la mesa: se reinicia el historial.
          cerrada = Boolean(previa && previa.items.length > 0);
          quitados = [];
          vistos = 0;
        } else if (previa) {
          const actuales = new Set(items.map((i) => i.id));
          const ahora = Date.now();
          nuevos = previa.items
            .filter((i) => i.id && !actuales.has(i.id))
            .map((i) => ({ ...i, quitadoEn: ahora }));
          if (nuevos.length) quitados = [...quitados, ...nuevos];
        }

        const memoria = { items: items.map(resumir), quitados, vistos };
        memoriaRef.current = memoria;
        guardarMemoria(numero, memoria);

        setEstado({
          status: "ready",
          items,
          claveVigente: tieneClaveVigente(data),
          quitados,
          vistos,
        });

        if (nuevos.length) callbacksRef.current.onQuitados?.(nuevos);
        if (cerrada) callbacksRef.current.onCerrada?.();
      },
      (err) => {
        console.error("Error escuchando la mesa:", err);
        setEstado((prev) => ({ ...prev, status: "error" }));
      },
    );
  }, [numero]);

  /** Marca como vistos los productos quitados (quita el punto de aviso). */
  const marcarVistos = useCallback(() => {
    const m = memoriaRef.current;
    if (!m || m.vistos === m.quitados.length) return;
    const actualizada = { ...m, vistos: m.quitados.length };
    memoriaRef.current = actualizada;
    guardarMemoria(numero, actualizada);
    setEstado((prev) => ({ ...prev, vistos: actualizada.vistos }));
  }, [numero]);

  if (!numero) {
    return {
      numero,
      invalida,
      status: "sin-mesa",
      items: [],
      claveVigente: false,
      quitados: [],
      quitadosSinVer: 0,
      marcarVistos,
    };
  }

  return {
    numero,
    invalida,
    status: estado.status,
    items: estado.items,
    claveVigente: estado.claveVigente,
    quitados: estado.quitados,
    quitadosSinVer: Math.max(0, estado.quitados.length - estado.vistos),
    marcarVistos,
  };
}
