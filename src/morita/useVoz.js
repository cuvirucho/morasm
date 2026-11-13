// Voz de Morita con la Web Speech API del navegador:
//  - escuchar: SpeechRecognition (Chrome, Edge, Safari; no Firefox)
//  - hablar:   speechSynthesis (todos los navegadores modernos)
// Requiere HTTPS o localhost para el micrófono.
import { useCallback, useEffect, useMemo, useRef } from "react";

const Reconocimiento =
  typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : undefined;

export const soporteVoz = {
  escuchar: Boolean(Reconocimiento),
  hablar: typeof window !== "undefined" && "speechSynthesis" in window,
};

// Preferimos voces femeninas en español latino; si no, cualquier voz en español.
const NOMBRES_PREFERIDOS = [
  "paulina", "dalia", "sabina", "helena", "laura", "elvira", "monica", "mónica",
  "lupe", "paloma", "elena", "google español de estados unidos", "google español",
];
const LOCALES_PREFERIDOS = ["es-ec", "es-419", "es-us", "es-mx", "es-co", "es-pe", "es-es"];

function elegirVoz() {
  const voces = window.speechSynthesis?.getVoices?.() || [];
  const espanol = voces.filter((v) => v.lang?.toLowerCase().startsWith("es"));
  if (espanol.length === 0) return null;
  const puntaje = (v) => {
    const nombre = v.name.toLowerCase();
    const n = NOMBRES_PREFERIDOS.findIndex((p) => nombre.includes(p));
    const l = LOCALES_PREFERIDOS.indexOf(v.lang.toLowerCase());
    return (n === -1 ? 50 : n) + (l === -1 ? 20 : l) - (v.localService ? 0 : 1);
  };
  return [...espanol].sort((a, b) => puntaje(a) - puntaje(b))[0];
}

// Quita lo que no se debe leer en voz alta.
const limpiarParaVoz = (texto) =>
  texto
    .replace(/[*_#`>~]/g, "")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/\s+/g, " ")
    .trim();

export function useVoz() {
  const recRef = useRef(null);
  const vozRef = useRef(null);
  const hablandoRef = useRef(null); // resolve de la promesa activa de hablar()

  useEffect(() => {
    if (!soporteVoz.hablar) return undefined;
    const cargar = () => {
      vozRef.current = elegirVoz();
    };
    cargar();
    window.speechSynthesis.addEventListener?.("voiceschanged", cargar);
    return () => window.speechSynthesis.removeEventListener?.("voiceschanged", cargar);
  }, []);

  const detenerEscucha = useCallback(() => {
    const rec = recRef.current;
    recRef.current = null;
    if (rec) {
      rec.onresult = rec.onerror = rec.onend = null;
      try {
        rec.abort();
      } catch {
        /* ya estaba detenido */
      }
    }
  }, []);

  /** Escucha una frase. Llama onParcial mientras habla y onFinal con el texto completo. */
  const escuchar = useCallback(
    ({ onParcial, onFinal, onError, onFin }) => {
      if (!Reconocimiento) {
        onError?.("no-soportado");
        return;
      }
      detenerEscucha();
      const rec = new Reconocimiento();
      rec.lang = "es-EC";
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;

      let final = "";
      rec.onresult = (e) => {
        let parcial = "";
        for (let i = e.resultIndex; i < e.results.length; i += 1) {
          const t = e.results[i][0].transcript;
          if (e.results[i].isFinal) final += t;
          else parcial += t;
        }
        onParcial?.((final + parcial).trim());
      };
      rec.onerror = (e) => {
        if (e.error === "language-not-supported" && rec.lang !== "es-ES") {
          // Reintento con español de España.
          rec.lang = "es-ES";
          return;
        }
        if (e.error !== "aborted") onError?.(e.error);
      };
      rec.onend = () => {
        if (recRef.current !== rec) return;
        recRef.current = null;
        const texto = final.trim();
        if (texto) onFinal?.(texto);
        else onFin?.();
      };

      recRef.current = rec;
      try {
        rec.start();
      } catch {
        onError?.("no-inicia");
      }
    },
    [detenerEscucha],
  );

  const callarse = useCallback(() => {
    if (soporteVoz.hablar) window.speechSynthesis.cancel();
    hablandoRef.current?.();
    hablandoRef.current = null;
  }, []);

  /** Lee el texto en voz alta. La promesa se resuelve al terminar (o al interrumpirla). */
  const hablar = useCallback(
    (texto) =>
      new Promise((resolve) => {
        const limpio = limpiarParaVoz(texto || "");
        if (!soporteVoz.hablar || !limpio) {
          resolve();
          return;
        }
        callarse();
        const u = new SpeechSynthesisUtterance(limpio);
        const voz = vozRef.current || elegirVoz();
        if (voz) u.voice = voz;
        u.lang = voz?.lang || "es-EC";
        u.rate = 1.04;
        u.pitch = 1.1;
        const terminar = () => {
          if (hablandoRef.current === terminar) hablandoRef.current = null;
          resolve();
        };
        hablandoRef.current = terminar;
        u.onend = terminar;
        u.onerror = terminar;
        window.speechSynthesis.speak(u);
      }),
    [callarse],
  );

  useEffect(
    () => () => {
      detenerEscucha();
      if (soporteVoz.hablar) window.speechSynthesis.cancel();
    },
    [detenerEscucha],
  );

  return useMemo(
    () => ({ escuchar, detenerEscucha, hablar, callarse }),
    [escuchar, detenerEscucha, hablar, callarse],
  );
}
