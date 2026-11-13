import Icon from "./Icon";
import Modal from "./Modal";
import { capitalizar, formatPrecio } from "../../utils/format";
import { ORIGEN_WEB } from "../../firebase/pedidosMesa";

const formatoHora = new Intl.DateTimeFormat("es-EC", { hour: "2-digit", minute: "2-digit" });

const describirDetalle = (detalle) => {
  if (!detalle || typeof detalle !== "object") return detalle ? String(detalle) : "";
  return Object.entries(detalle)
    .filter(([k, v]) => k !== "Detalle" && v)
    .map(([k, v]) => `${capitalizar(k)}: ${v}`)
    .join(" · ");
};

function ItemMesa({ item }) {
  const detalle = describirDetalle(item.detalle);
  return (
    <li className="table-item">
      <div className="table-item-main">
        <div className="table-item-info">
          <p className="table-item-name">{item.nombre}</p>
          {detalle && <p className="table-item-detail">{detalle}</p>}
          <p className="table-item-meta">
            {item.tipoPago ? (
              <span className="tag tag-success">Pagado</span>
            ) : item.origen === ORIGEN_WEB ? (
              <span className="tag tag-brand">Web{item.cliente ? ` · ${item.cliente}` : ""}</span>
            ) : (
              <span className="tag">Agregado por el local</span>
            )}
          </p>
        </div>
        <span className="table-item-price">{formatPrecio(item.precioVenta)}</span>
      </div>
    </li>
  );
}

export default function TableOrderModal({ mesa, onClose }) {
  const total = mesa.items.reduce((s, i) => s + (Number(i.precioVenta) || 0), 0);
  const quitados = [...mesa.quitados].reverse(); // más recientes primero

  const seccionQuitados = quitados.length > 0 && (
    <section className="removed-box" aria-labelledby="quitados-titulo">
      <h3 id="quitados-titulo" className="removed-title">
        <Icon name="alert" size={16} /> Quitados por el local
      </h3>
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
    </section>
  );

  return (
    <Modal onClose={onClose} variant="drawer" labelledBy="mesa-titulo" className="cart" showClose={false}>
      {(cerrar) => (
        <>
          <div className="cart-head">
            <div>
              <h2 id="mesa-titulo">Pedido de la mesa {mesa.numero}</h2>
              <p className="muted">
                {mesa.status === "loading"
                  ? "Cargando…"
                  : `${mesa.items.length} ${mesa.items.length === 1 ? "producto" : "productos"} · se actualiza en vivo`}
              </p>
            </div>
            <button type="button" className="icon-btn" onClick={cerrar} aria-label="Cerrar">
              <Icon name="close" />
            </button>
          </div>

          {mesa.status === "error" ? (
            <div className="cart-empty">
              <div className="state-icon tone-error-icon">
                <Icon name="alert" size={30} strokeWidth={1.8} />
              </div>
              <h3>No pudimos cargar la mesa</h3>
              <p className="muted">Revisa tu conexión e inténtalo de nuevo.</p>
            </div>
          ) : mesa.status === "loading" ? (
            <div className="cart-empty">
              <span className="spinner spinner-lg" aria-label="Cargando" />
            </div>
          ) : mesa.items.length === 0 ? (
            <div className="cart-list">
              {seccionQuitados}
              <div className="cart-empty">
                <div className="state-icon">
                  <Icon name="plate" size={30} strokeWidth={1.8} />
                </div>
                <h3>Tu mesa no tiene productos</h3>
                <p className="muted">Agrega productos al carrito y envíalos a la mesa.</p>
                <button type="button" className="btn btn-primary" onClick={cerrar}>
                  Ver menú
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="cart-list">
                {seccionQuitados}
                <ul className="table-list">
                  {mesa.items.map((item, idx) => (
                    <ItemMesa key={item.id || idx} item={item} />
                  ))}
                </ul>
              </div>
              <div className="cart-footer">
                <p className="muted table-note">
                  Los pedidos enviados solo los puede modificar el personal. Si necesitas quitar algo, pide
                  ayuda en el local.
                </p>
                <div className="summary-row summary-total">
                  <span>Total de la mesa</span>
                  <span>{formatPrecio(total)}</span>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </Modal>
  );
}
