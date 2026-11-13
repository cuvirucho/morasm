import Icon from "./Icon";

export default function QuantityStepper({ value, onIncrement, onDecrement, min = 1, size = "md", label = "" }) {
  return (
    <div className={`stepper stepper-${size}`} role="group" aria-label={`Cantidad ${label}`.trim()}>
      <button
        type="button"
        className="stepper-btn"
        onClick={onDecrement}
        disabled={value <= min}
        aria-label="Disminuir cantidad"
      >
        <Icon name="minus" size={size === "sm" ? 16 : 18} />
      </button>
      <span className="stepper-value" aria-live="polite" key={value}>
        {value}
      </span>
      <button type="button" className="stepper-btn" onClick={onIncrement} aria-label="Aumentar cantidad">
        <Icon name="plus" size={size === "sm" ? 16 : 18} />
      </button>
    </div>
  );
}
