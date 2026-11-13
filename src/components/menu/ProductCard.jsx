import Icon from "./Icon";
import ProductImage from "./ProductImage";
import { capitalizar, formatPrecio } from "../../utils/format";

export default function ProductCard({ producto, onOpen, onQuickAdd, index = 0 }) {
  const { nombre, descripcion, precio, categoria, imagenes, disponible, items } = producto;
  const personalizable = items.length > 0;

  const handleAdd = (e) => {
    e.stopPropagation();
    if (!disponible) return;
    if (personalizable) onOpen(producto);
    else onQuickAdd(producto, e.currentTarget);
  };

  return (
    <article
      className={`product-card ${disponible ? "" : "is-unavailable"}`}
      style={{ "--i": Math.min(index, 12) }}
    >
      <button type="button" className="product-card-hit" onClick={() => onOpen(producto)} aria-label={`Ver ${nombre}`} />
      <ProductImage src={imagenes[0]} alt={nombre} className="product-card-image" />
      {!disponible && <span className="badge badge-muted product-card-badge">No disponible</span>}
      {imagenes.length > 1 && (
        <span className="badge badge-glass product-card-count">{imagenes.length} fotos</span>
      )}

      <div className="product-card-body">
        <span className="chip chip-soft">{capitalizar(categoria)}</span>
        <h3 className="product-card-title">{nombre}</h3>
        {descripcion && <p className="product-card-desc">{descripcion}</p>}

        <div className="product-card-footer">
          <span className="price">{formatPrecio(precio)}</span>
          <button
            type="button"
            className="add-btn"
            onClick={handleAdd}
            disabled={!disponible}
            aria-label={personalizable ? `Personalizar ${nombre}` : `Agregar ${nombre} al carrito`}
          >
            <Icon name="plus" size={20} strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </article>
  );
}
