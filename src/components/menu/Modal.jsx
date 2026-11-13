import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "./Icon";

let modalesAbiertos = 0;

/**
 * Contenedor de modal reutilizable.
 * variant: "sheet" (hoja inferior en móvil, centrado en escritorio) | "center" | "drawer" (panel lateral)
 * children puede ser una función que recibe `cerrar` para cerrar con animación.
 */
export default function Modal({
  onClose,
  variant = "sheet",
  labelledBy,
  className = "",
  showClose = true,
  dismissible = true,
  children,
}) {
  const [cerrando, setCerrando] = useState(false);
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const cerrar = useCallback(() => {
    if (dismissible) setCerrando(true);
  }, [dismissible]);

  // Bloquea el scroll del body mientras haya algún modal abierto.
  useEffect(() => {
    modalesAbiertos += 1;
    document.body.style.overflow = "hidden";
    const previo = document.activeElement;
    panelRef.current?.focus();
    return () => {
      modalesAbiertos -= 1;
      if (modalesAbiertos === 0) document.body.style.overflow = "";
      if (previo instanceof HTMLElement) previo.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") cerrar();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cerrar]);

  // Si el usuario prefiere menos movimiento no hay animación de salida que esperar.
  useEffect(() => {
    if (!cerrando) return undefined;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => onCloseRef.current?.(), reduce ? 0 : 260);
    return () => clearTimeout(t);
  }, [cerrando]);

  return (
    <div
      className={`modal-root modal-${variant} ${cerrando ? "is-closing" : ""}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) cerrar();
      }}
    >
      <div
        ref={panelRef}
        className={`modal-panel ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
      >
        {showClose && (
          <button type="button" className="icon-btn modal-close" onClick={cerrar} aria-label="Cerrar">
            <Icon name="close" />
          </button>
        )}
        {typeof children === "function" ? children(cerrar) : children}
      </div>
    </div>
  );
}
