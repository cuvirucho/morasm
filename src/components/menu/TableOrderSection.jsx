import { useMemo, useState } from "react";
import Icon from "./Icon";
import { capitalizar, formatPrecio } from "../../utils/format";
import { ORIGEN_WEB } from "../../firebase/pedidosMesa";

const formatoHora = new Intl.DateTimeFormat("es-EC", { hour: "2-digit", minute: "2-digit" });

// Texto legible del detalle de un item del tomador (sin la nota interna "Detalle").
const describirDetalle = (detalle) => {
  if (!detalle || typeof detalle !== "object") return detalle ? String(detalle) : "";
  return Object.entries(detalle)
    .filter(([k, v]) => k !== "Detalle" && v)
    .map(([k, v]) => `${capitalizar(k)}: ${v}`)
    .join(" · ");
};

const etiquetaDe = (item) => {
  if (item.tipoPago) return { texto: "Pagado", clase: "tag-success" };
  if (item.origen === ORIGEN_WEB) return { texto: `Web${item.cliente ? ` · ${item.cliente}` : ""}`, clase: "tag-brand" };
  return { texto: "Agregado por el local", clase: "" };
};

/** El tomador guarda un item por unidad: agrupamos los iguales ("2 × Café"). */
function agrupar(items) {
  const grupos = new Map();
  items.forEach((item) => {
    const detalle = describirDetalle(item.detalle);
    const etiqueta = etiquetaDe(item);
    const precio = Number(item.precioVenta) || 0;
    const clave = `${item.nombre}|${detalle}|${etiqueta.texto}|${precio}`;
    const g = grupos.get(clave);
    if (g) g.cantidad += 1;
    else grupos.set(clave, { clave, nombre: item.nombre || "Producto", detalle, etiqueta, precio, cantidad: 1 });
  });
  return [...grupos.values()];
}

export default function TableOrderSection({ mesa, onLlamarMorita }) {
  const [abierta, setAbierta] = useState(true);
  const grupos = useMemo(() => agrupar(mesa.items), [mesa.items]);
  const total = mesa.items.reduce((s, i) => s + (Number(i.precioVenta) || 0), 0);
  const quitados = [...mesa.quitados].reverse();

  return (
    <section id="pedido-mesa" className="table-section" aria-labelledby="pedido-mesa-titulo">
      <button
        type="button"
        className="table-section-head"
        onClick={() => setAbierta((a) => !a)}
        aria-expanded={abierta}
        aria-controls="pedido-mesa-cuerpo"
      >
        <span className="table-section-chip">Mesa {mesa.numero}</span>
        <span className="table-section-titles">
          <span id="pedido-mesa-titulo" className="table-section-title">
            Pedido de la mesa
          </span>
          <span className="table-section-sub">
            <span className="live-dot" aria-hidden="true" />
            {mesa.status === "loading"
              ? "Cargando…"
              : `${mesa.items.length} ${mesa.items.length === 1 ? "producto" : "productos"} · ${formatPrecio(total)}`}
          </span>
        </span>
        {mesa.quitadosSinVer > 0 && <span className="mesa-btn-dot table-section-dot" aria-label="Hay cambios del local" />}
        <Icon name="chevron" size={20} className={`table-section-chevron ${abierta ? "is-open" : ""}`} />
      </button>

      {abierta && (
        <div id="pedido-mesa-cuerpo" className="table-section-body">
          {quitados.length > 0 && (
            <div className="removed-box">
              <div className="removed-head">
                <h3 className="removed-title">
                  <Icon name="alert" size={16} /> Quitados por el local
                </h3>
                {mesa.quitadosSinVer > 0 && (
                  <button type="button" className="link-btn removed-ok" onClick={mesa.marcarVistos}>
                    Entendido
                  </button>
                )}
              </div>
              <ul className="removed-list">
                {quitados.map((q, idx) => (
                  <li key={`${q.id}-${idx}`} className="removed-item">
                    <span className="removed-name">{q.nombre}</span>
                    <span className="removed-meta">
                      {formatPrecio(q.precioVenta)} · {formatoHora.format(new Date(q.quitadoEn))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {mesa.status === "loading" ? (
            <div className="table-section-skeleton" aria-busy="true">
              <div className="skeleton skeleton-line w-70" />
              <div className="skeleton skeleton-line w-50" />
            </div>
          ) : mesa.status === "error" ? (
            <p className="table-section-empty">No pudimos cargar el pedido de tu mesa. Revisa tu conexión.</p>
          ) : grupos.length === 0 ? (
            <div className="table-section-empty">
              <p>Tu mesa aún no tiene pedidos.</p>
              {onLlamarMorita && (
                <button type="button" className="btn btn-ghost" onClick={onLlamarMorita}>
                  <Icon name="mic" size={16} /> Pedir con Morita
                </button>
              )}
            </div>
          ) : (
            <>
              <ul className="table-section-list">
                {grupos.map((g) => (
                  <li key={g.clave} className="table-row">
                    <span className="table-row-qty">{g.cantidad}×</span>
                    <span className="table-row-info">
                      <span className="table-row-name">{g.nombre}</span>
                      {g.detalle && <span className="table-row-detail">{g.detalle}</span>}
                      <span className={`tag ${g.etiqueta.clase}`}>{g.etiqueta.texto}</span>
                    </span>
                    <span className="table-row-price">{formatPrecio(g.precio * g.cantidad)}</span>
                  </li>
                ))}
              </ul>
              <div className="table-section-total">
                <span>Total de la mesa</span>
                <span>{formatPrecio(total)}</span>
              </div>
              <p className="table-section-note">
                Se actualiza en vivo. Para quitar un producto ya enviado, pide ayuda al personal.
              </p>
            </>
          )}
        </div>
      )}
    </section>
  );
}
