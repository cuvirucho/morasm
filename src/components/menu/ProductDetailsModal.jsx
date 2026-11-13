import { useState } from "react";
import Modal from "./Modal";
import ProductImage from "./ProductImage";
import QuantityStepper from "./QuantityStepper";
import { capitalizar, formatPrecio } from "../../utils/format";
import { configurarItem } from "../../utils/opcionesItems";

export default function ProductDetailsModal({ producto, onClose, onAdd }) {
  const [cantidad, setCantidad] = useState(1);
  const [selecciones, setSelecciones] = useState({});
  const [foto, setFoto] = useState(0);

  const { nombre, descripcion, precio, categoria, imagenes, items, preguntas, etiquetas, disponible } = producto;
  const configuraciones = items.map((item) => ({ item, ...configurarItem(item, preguntas) }));

  const limpiarOpciones = () =>
    Object.fromEntries(
      Object.entries(selecciones)
        .map(([k, v]) => [k, String(v).trim()])
        .filter(([, v]) => v),
    );

  return (
    <Modal onClose={onClose} variant="sheet" labelledBy="detalle-titulo" className="details">
      {(cerrar) => (
        <>
          <div className="details-media">
            <ProductImage key={imagenes[foto] || "sin-foto"} src={imagenes[foto]} alt={nombre} className="details-image" />
            {imagenes.length > 1 && (
              <div className="details-dots" role="tablist" aria-label="Fotos del producto">
                {imagenes.map((src, i) => (
                  <button
                    key={src + i}
                    type="button"
                    role="tab"
                    aria-selected={i === foto}
                    aria-label={`Foto ${i + 1}`}
                    className={`dot ${i === foto ? "is-active" : ""}`}
                    onClick={() => setFoto(i)}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="details-body">
            <span className="chip chip-soft">{capitalizar(categoria)}</span>
            <h2 id="detalle-titulo" className="details-title">
              {nombre}
            </h2>
            <p className="price price-lg">{formatPrecio(precio)}</p>
            {descripcion && <p className="details-desc">{descripcion}</p>}
            {etiquetas.length > 0 && (
              <div className="tag-list">
                {etiquetas.map((t) => (
                  <span key={t} className="chip chip-outline">
                    {t}
                  </span>
                ))}
              </div>
            )}

            {configuraciones.map(({ item, pregunta, opciones }) => (
              <fieldset key={item} className="option-group">
                <legend>
                  {pregunta}
                  <span className="option-hint">Opcional</span>
                </legend>
                {opciones.length > 0 ? (
                  <div className="option-list">
                    {opciones.map((opt) => {
                      const activa = selecciones[item] === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          className={`option-chip ${activa ? "is-active" : ""}`}
                          aria-pressed={activa}
                          onClick={() =>
                            setSelecciones((prev) => ({ ...prev, [item]: activa ? "" : opt }))
                          }
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <input
                    className="input"
                    type="text"
                    maxLength={60}
                    placeholder="Escribe tu preferencia"
                    value={selecciones[item] || ""}
                    onChange={(e) => setSelecciones((prev) => ({ ...prev, [item]: e.target.value }))}
                  />
                )}
              </fieldset>
            ))}
          </div>

          <div className="details-footer">
            <QuantityStepper
              value={cantidad}
              onIncrement={() => setCantidad((c) => c + 1)}
              onDecrement={() => setCantidad((c) => Math.max(1, c - 1))}
              label={nombre}
            />
            <button
              type="button"
              className="btn btn-primary btn-block"
              disabled={!disponible}
              onClick={() => {
                onAdd(producto, limpiarOpciones(), cantidad);
                cerrar();
              }}
            >
              {disponible ? (
                <>
                  Agregar <span className="btn-sep">·</span> {formatPrecio(precio * cantidad)}
                </>
              ) : (
                "No disponible"
              )}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
