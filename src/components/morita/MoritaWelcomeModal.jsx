import "./morita.css";
import Modal from "../menu/Modal";
import Icon from "../menu/Icon";
import MoritaAvatar from "./MoritaAvatar";

export default function MoritaWelcomeModal({ onClose, onIrAOrdenar }) {
  return (
    <Modal onClose={onClose} variant="center" labelledBy="morita-bienvenida" className="morita-welcome" showClose={false}>
      {(cerrar) => (
        <div className="morita-welcome-content">
          <MoritaAvatar estado="en-espera" size="md" />
          <span className="morita-badge">
            <Icon name="sparkle" size={14} /> Nuevo
          </span>
          <h2 id="morita-bienvenida">Habla con Morita</h2>
          <p className="morita-welcome-sub">nuestra mesera IA</p>
          <p className="morita-welcome-text">
            Pídele recomendaciones y haz tu pedido conversando, como con una mesera de verdad.
          </p>
          <div className="morita-welcome-actions">
            <button type="button" className="btn btn-ghost btn-lg" onClick={cerrar}>
              Cerrar
            </button>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => {
                // Se llama dentro del clic: así el navegador permite micrófono y audio.
                onIrAOrdenar();
                cerrar();
              }}
            >
              <Icon name="mic" size={18} /> Ir a ordenar
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
