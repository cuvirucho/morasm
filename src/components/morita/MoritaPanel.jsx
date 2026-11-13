import { useEffect, useState } from "react";
import "./morita.css";
import Icon from "../menu/Icon";
import ProductImage from "../menu/ProductImage";
import MoritaAvatar from "./MoritaAvatar";
import { formatPrecio } from "../../utils/format";

const ETIQUETAS = {
  escuchando: "Te escucho…",
  pensando: "Pensando…",
  hablando: "Toca para interrumpir",
  "en-espera": "Toca el micrófono para hablar",
  inactiva: "",
};

/** Pantalla de "llamada" con Morita: avatar, subtítulos y controles. No es un chat. */
export default function MoritaPanel({ morita, totalItems, onColgar, onVerCarrito }) {
  const [texto, setTexto] = useState("");
  const {
    estado,
    textoCliente,
    textoMorita,
    producto,
    aviso,
    modoTexto,
    setModoTexto,
    puedeEscuchar,
    alternarMicrofono,
    enviarTexto,
  } = morita;

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onColgar();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onColgar]);

  const enviar = (e) => {
    e.preventDefault();
    if (!texto.trim()) return;
    enviarTexto(texto);
    setTexto("");
  };

  const micActivo = estado === "escuchando";

  return (
    <div className="morita-panel" role="dialog" aria-modal="true" aria-label="Conversación con Morita">
      <header className="morita-top">
        <div className="morita-top-title">
          <span className="morita-live" data-estado={estado} aria-hidden="true" />
          <div>
            <p className="morita-top-name">Morita</p>
            <p className="morita-top-sub">Mesera IA · Moritas</p>
          </div>
        </div>
        <button type="button" className="morita-cart" onClick={onVerCarrito} aria-label={`Ver carrito, ${totalItems} productos`}>
          <Icon name="cart" size={20} />
          {totalItems > 0 && <span className="morita-cart-count">{totalItems}</span>}
        </button>
      </header>

      <main className="morita-stage">
        <MoritaAvatar
          estado={estado}
          onClick={puedeEscuchar ? alternarMicrofono : undefined}
          label={ETIQUETAS[estado] || "Morita"}
        />
        <p className="morita-estado" aria-live="polite">
          {ETIQUETAS[estado]}
        </p>

        <div className="morita-subs">
          {textoCliente && (
            <p className={`morita-sub-cliente ${micActivo ? "is-parcial" : ""}`}>“{textoCliente}”</p>
          )}
          {textoMorita && estado !== "escuchando" && (
            <p className="morita-sub-morita" key={textoMorita}>
              {textoMorita}
            </p>
          )}
          {aviso && <p className="morita-aviso">{aviso}</p>}
        </div>

        {producto && (
          <div className="morita-producto" key={producto.id}>
            <ProductImage key={producto.imagenes[0] || "sin"} src={producto.imagenes[0]} alt={producto.nombre} className="morita-producto-img" />
            <div>
              <p className="morita-producto-nombre">{producto.nombre}</p>
              <p className="morita-producto-precio">{formatPrecio(producto.precio)}</p>
            </div>
          </div>
        )}
      </main>

      <footer className="morita-controls">
        {modoTexto && (
          <form className="morita-input" onSubmit={enviar}>
            <input
              type="text"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Escríbele a Morita…"
              maxLength={300}
              aria-label="Mensaje para Morita"
              disabled={estado === "pensando"}
            />
            <button type="submit" className="morita-send" aria-label="Enviar" disabled={!texto.trim() || estado === "pensando"}>
              <Icon name="send" size={18} />
            </button>
          </form>
        )}

        <div className="morita-buttons">
          <button
            type="button"
            className={`morita-ctrl ${modoTexto ? "is-on" : ""}`}
            onClick={() => setModoTexto(!modoTexto)}
            aria-pressed={modoTexto}
            aria-label="Escribir"
          >
            <Icon name="keyboard" size={22} />
          </button>

          {puedeEscuchar && (
            <button
              type="button"
              className={`morita-mic ${micActivo ? "is-listening" : ""}`}
              onClick={alternarMicrofono}
              disabled={estado === "pensando"}
              aria-label={micActivo ? "Dejar de escuchar" : estado === "hablando" ? "Interrumpir y hablar" : "Hablar"}
            >
              <Icon name={micActivo || estado !== "en-espera" ? "mic" : "micOff"} size={28} />
            </button>
          )}

          <button type="button" className="morita-ctrl morita-hangup" onClick={onColgar} aria-label="Terminar conversación">
            <Icon name="phoneOff" size={22} />
          </button>
        </div>
      </footer>
    </div>
  );
}
