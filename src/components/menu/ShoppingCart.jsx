import CartItem from "./CartItem";
import Icon from "./Icon";
import Modal from "./Modal";
import { useCart } from "../../context/CartContext";
import { formatPrecio } from "../../utils/format";

export default function ShoppingCart({ onClose, onCheckout, numeroMesa }) {
  const { lineas, totalItems, total, vaciar } = useCart();
  const vacio = lineas.length === 0;

  return (
    <Modal onClose={onClose} variant="drawer" labelledBy="carrito-titulo" className="cart" showClose={false}>
      {(cerrar) => (
        <>
          <div className="cart-head">
            <div>
              <h2 id="carrito-titulo">Tu pedido</h2>
              <p className="muted">
                {vacio ? "Sin productos" : `${totalItems} ${totalItems === 1 ? "producto" : "productos"}`}
              </p>
            </div>
            <div className="cart-head-actions">
              {!vacio && (
                <button type="button" className="link-btn" onClick={vaciar}>
                  Vaciar
                </button>
              )}
              <button type="button" className="icon-btn" onClick={cerrar} aria-label="Cerrar carrito">
                <Icon name="close" />
              </button>
            </div>
          </div>

          {vacio ? (
            <div className="cart-empty">
              <div className="state-icon">
                <Icon name="cart" size={30} strokeWidth={1.8} />
              </div>
              <h3>Tu carrito está vacío</h3>
              <p className="muted">Explora el menú y agrega tus favoritos.</p>
              <button type="button" className="btn btn-primary" onClick={cerrar}>
                Ver menú
              </button>
            </div>
          ) : (
            <>
              <ul className="cart-list">
                {lineas.map((l) => (
                  <CartItem key={l.key} linea={l} />
                ))}
              </ul>

              <div className="cart-footer">
                <div className="summary-row">
                  <span>Subtotal</span>
                  <span>{formatPrecio(total)}</span>
                </div>
                <div className="summary-row summary-total">
                  <span>Total</span>
                  <span>{formatPrecio(total)}</span>
                </div>
                {!numeroMesa && (
                  <p className="mesa-aviso mesa-aviso-sm" role="note">
                    Escanea el código QR de tu mesa para poder realizar el pedido.
                  </p>
                )}
                <button
                  type="button"
                  className="btn btn-primary btn-block btn-lg"
                  onClick={onCheckout}
                  disabled={!numeroMesa}
                >
                  REALIZAR PEDIDO
                  <Icon name="chevron" size={18} />
                </button>
              </div>
            </>
          )}
        </>
      )}
    </Modal>
  );
}
