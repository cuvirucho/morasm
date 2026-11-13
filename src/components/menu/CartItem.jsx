import Icon from "./Icon";
import ProductImage from "./ProductImage";
import QuantityStepper from "./QuantityStepper";
import { describirOpciones, formatPrecio } from "../../utils/format";
import { useCart } from "../../context/CartContext";

export default function CartItem({ linea }) {
  const { incrementar, decrementar, eliminar } = useCart();
  const opciones = describirOpciones(linea.opciones);

  return (
    <li className="cart-item">
      <ProductImage key={linea.imagen || "sin-foto"} src={linea.imagen} alt="" className="cart-item-image" />
      <div className="cart-item-info">
        <div className="cart-item-row">
          <h3 className="cart-item-name">{linea.nombre}</h3>
          <button
            type="button"
            className="icon-btn icon-btn-sm danger"
            onClick={() => eliminar(linea.key)}
            aria-label={`Eliminar ${linea.nombre}`}
          >
            <Icon name="trash" size={16} />
          </button>
        </div>
        {opciones && <p className="cart-item-options">{opciones}</p>}
        <p className="cart-item-unit">{formatPrecio(linea.precio)} c/u</p>
        <div className="cart-item-row">
          <QuantityStepper
            size="sm"
            min={0}
            value={linea.cantidad}
            onIncrement={() => incrementar(linea.key)}
            onDecrement={() => decrementar(linea.key)}
            label={linea.nombre}
          />
          <span className="cart-item-subtotal">{formatPrecio(linea.precio * linea.cantidad)}</span>
        </div>
      </div>
    </li>
  );
}
