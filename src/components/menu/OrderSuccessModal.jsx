import Icon from "./Icon";
import Modal from "./Modal";
import { formatPrecio } from "../../utils/format";

export default function OrderSuccessModal({ pedido, onClose }) {
  return (
    <Modal onClose={onClose} variant="center" labelledBy="exito-titulo" className="success" showClose={false}>
      {(cerrar) => (
        <div className="success-content">
          <div className="success-check" aria-hidden="true">
            <Icon name="check" size={44} strokeWidth={3} />
          </div>
          <h2 id="exito-titulo">¡Gracias, {pedido.nombre}!</h2>
          <p className="success-lead">
            Tu pedido fue enviado a la <strong>mesa {pedido.mesa}</strong>.
          </p>

          <div className="success-summary">
            <span>
              {pedido.totalItems} {pedido.totalItems === 1 ? "producto" : "productos"}
            </span>
            <strong>{formatPrecio(pedido.total)}</strong>
          </div>

          <p className="notice notice-info">
            {pedido.claveCreada
              ? "Guarda la clave que creaste: la necesitarás para agregar o quitar productos de tu mesa."
              : "Puedes ver lo que lleva tu mesa en “Pedido de la mesa”."}
          </p>

          <button type="button" className="btn btn-primary btn-block btn-lg" onClick={cerrar}>
            Volver al menú
          </button>
        </div>
      )}
    </Modal>
  );
}
