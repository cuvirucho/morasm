import Icon from "./Icon";
import MoritaAvatar from "../morita/MoritaAvatar";

export default function MenuHeader({
  busqueda,
  onBusqueda,
  totalItems,
  onOpenCart,
  bump,
  mesa,
  onOpenMesa,
  onLlamarMorita,
}) {
  return (
    <header className="menu-header">
      <div className="menu-header-top">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <img
              src="https://res.cloudinary.com/db8e98ggo/image/upload/v1731124196/Que_esperas_._dqfhgg.png"
              alt=""
              width={32}
              height={32}
              className="brand-mark-img"
            />
          </div>
        </div>

        <div className="header-actions">
          {mesa.numero && (
            <button
              type="button"
              className="mesa-btn"
              onClick={onOpenMesa}
              aria-label={`Ver el pedido de la mesa ${mesa.numero}, ${mesa.items.length} productos${
                mesa.quitadosSinVer > 0
                  ? `, el local quitó ${mesa.quitadosSinVer}`
                  : ""
              }`}
            >
              <span className="mesa-btn-label">Mesa</span>
              <span className="mesa-btn-num">{mesa.numero}</span>
              {mesa.items.length > 0 && (
                <span className="mesa-btn-count">{mesa.items.length}</span>
              )}
              {mesa.quitadosSinVer > 0 && (
                <span
                  className="mesa-btn-dot"
                  title="El local quitó productos de tu mesa"
                />
              )}
            </button>
          )}

          <button
            type="button"
            className={`cart-btn ${bump ? "is-bumping" : ""}`}
            onClick={onOpenCart}
            aria-label={`Abrir carrito, ${totalItems} productos`}
          >
            <Icon name="cart" size={22} />
            {totalItems > 0 && (
              <span className="cart-badge">
                {totalItems > 99 ? "99+" : totalItems}
              </span>
            )}
          </button>
        </div>
      </div>

      {!mesa.numero && (
        <p className="mesa-aviso" role="note">
          {mesa.invalida
            ? "El número de mesa del enlace no es válido. Escanea de nuevo el código QR de tu mesa para pedir."
            : "Estás viendo el menú. Para hacer un pedido, escanea el código QR de tu mesa."}
        </p>
      )}

      <label className="search">
        <Icon name="search" size={18} />
        <input
          type="search"
          placeholder="Buscar platos, bebidas…"
          value={busqueda}
          onChange={(e) => onBusqueda(e.target.value)}
          aria-label="Buscar en el menú"
        />
        {busqueda && (
          <button
            type="button"
            className="search-clear"
            onClick={() => onBusqueda("")}
            aria-label="Limpiar búsqueda"
          >
            <Icon name="close" size={16} />
          </button>
        )}
      </label>

      {onLlamarMorita && (
        <button type="button" className="call-morita" onClick={onLlamarMorita}>
          <MoritaAvatar estado="en-espera" size="sm" />
          <span className="call-morita-text">
            <span className="call-morita-title">Llamar a Morita</span>
            <span className="call-morita-sub">
              Tu mesera IA: recomienda y toma tu pedido por voz
            </span>
          </span>
          <span className="call-morita-icon" aria-hidden="true">
            <Icon name="mic" size={20} />
          </span>
        </button>
      )}
    </header>
  );
}
