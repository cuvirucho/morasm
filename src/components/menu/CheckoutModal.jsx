import { useState } from "react";
import Modal from "./Modal";
import { useCart } from "../../context/CartContext";
import { describirOpciones, formatPrecio } from "../../utils/format";
import { CLAVE_MIN, mensajeErrorMesa } from "../../firebase/pedidosMesa";

export default function CheckoutModal({ mesa, onClose, onConfirm }) {
  const { lineas, total } = useCart();
  const [nombre, setNombre] = useState("");
  const [clave, setClave] = useState("");
  const [claveRepetida, setClaveRepetida] = useState("");
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);

  const creandoClave = !mesa.claveVigente;

  const validar = () => {
    const e = {};
    if (lineas.length === 0) e.general = "Tu carrito está vacío. Agrega al menos un producto.";
    if (!nombre.trim()) e.nombre = "Por favor, escribe tu nombre para continuar.";
    if (clave.trim().length < CLAVE_MIN) {
      e.clave = creandoClave
        ? `Crea una clave de al menos ${CLAVE_MIN} caracteres.`
        : "Ingresa la clave de la mesa.";
    } else if (creandoClave && clave.trim() !== claveRepetida.trim()) {
      e.claveRepetida = "Las claves no coinciden.";
    }
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (enviando) return;
    const e = validar();
    setErrores(e);
    if (Object.keys(e).length > 0) return;

    setEnviando(true);
    try {
      await onConfirm(nombre.trim(), clave.trim());
    } catch (err) {
      console.error("Error enviando el pedido a la mesa:", err);
      if (err?.code === "clave") {
        setErrores({
          clave: creandoClave
            ? "Alguien de tu mesa ya creó una clave. Ingresa esa clave para agregar tu pedido."
            : err.message,
        });
      } else {
        setErrores({ general: mensajeErrorMesa(err) });
      }
      setEnviando(false);
    }
  };

  const limpiarError = (campo) => {
    if (errores[campo] || errores.general) setErrores((prev) => ({ ...prev, [campo]: undefined, general: undefined }));
  };

  return (
    <Modal
      onClose={onClose}
      dismissible={!enviando}
      variant="center"
      labelledBy="checkout-titulo"
      className="checkout"
    >
      <form onSubmit={handleSubmit} noValidate>
        <div>
          <span className="chip chip-soft">Mesa {mesa.numero}</span>
        </div>
        <h2 id="checkout-titulo" className="modal-title">
          Confirma tu pedido
        </h2>
        <p className="muted">Revisa el resumen. Se agregará a lo que ya tiene tu mesa.</p>

        <div className="table-wrap">
          <table className="summary-table">
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col" className="num">Cant.</th>
                <th scope="col" className="num">Precio</th>
                <th scope="col" className="num">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {lineas.map((l) => {
                const opciones = describirOpciones(l.opciones);
                return (
                  <tr key={l.key}>
                    <td>
                      <span className="summary-name">{l.nombre}</span>
                      {opciones && <span className="summary-opts">{opciones}</span>}
                    </td>
                    <td className="num">{l.cantidad}</td>
                    <td className="num">{formatPrecio(l.precio)}</td>
                    <td className="num strong">{formatPrecio(l.precio * l.cantidad)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" colSpan={3}>
                  Total
                </th>
                <td className="num">{formatPrecio(total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <label className="field">
          <span className="field-label">
            Nombre <span className="required">*</span>
          </span>
          <input
            className={`input ${errores.nombre ? "has-error" : ""}`}
            type="text"
            autoComplete="name"
            maxLength={60}
            placeholder="¿A nombre de quién?"
            value={nombre}
            onChange={(e) => {
              setNombre(e.target.value);
              limpiarError("nombre");
            }}
            aria-invalid={Boolean(errores.nombre)}
            disabled={enviando}
          />
        </label>
        {errores.nombre && <p className="field-error" role="alert">{errores.nombre}</p>}

        <div className="clave-box">
          <p className="clave-title">{creandoClave ? "Crea la clave de tu mesa" : "Clave de la mesa"}</p>
          <p className="clave-hint">
            {creandoClave
              ? "La necesitarás para agregar o quitar productos de esta mesa. Compártela solo con tu grupo."
              : "Esta mesa ya tiene una clave. Ingrésala para agregar tu pedido."}
          </p>
          <label className="field">
            <span className="field-label">
              Clave <span className="required">*</span>
            </span>
            <input
              className={`input ${errores.clave ? "has-error" : ""}`}
              type="password"
              autoComplete={creandoClave ? "new-password" : "current-password"}
              maxLength={30}
              placeholder={creandoClave ? `Mínimo ${CLAVE_MIN} caracteres` : "Clave de la mesa"}
              value={clave}
              onChange={(e) => {
                setClave(e.target.value);
                limpiarError("clave");
              }}
              aria-invalid={Boolean(errores.clave)}
              disabled={enviando}
            />
          </label>
          {errores.clave && <p className="field-error" role="alert">{errores.clave}</p>}

          {creandoClave && (
            <>
              <label className="field">
                <span className="field-label">Repite la clave</span>
                <input
                  className={`input ${errores.claveRepetida ? "has-error" : ""}`}
                  type="password"
                  autoComplete="new-password"
                  maxLength={30}
                  value={claveRepetida}
                  onChange={(e) => {
                    setClaveRepetida(e.target.value);
                    limpiarError("claveRepetida");
                  }}
                  aria-invalid={Boolean(errores.claveRepetida)}
                  disabled={enviando}
                />
              </label>
              {errores.claveRepetida && (
                <p className="field-error" role="alert">{errores.claveRepetida}</p>
              )}
            </>
          )}
        </div>

        {errores.general && (
          <p className="form-alert" role="alert">
            {errores.general}
          </p>
        )}

        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={enviando}>
          {enviando ? (
            <>
              <span className="spinner" aria-hidden="true" /> Enviando…
            </>
          ) : (
            <>Enviar pedido a la mesa {mesa.numero} · {formatPrecio(total)}</>
          )}
        </button>
      </form>
    </Modal>
  );
}
