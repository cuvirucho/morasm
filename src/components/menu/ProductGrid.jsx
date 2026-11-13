import Icon from "./Icon";
import ProductCard from "./ProductCard";
import { capitalizar } from "../../utils/format";

function SkeletonGrid() {
  return (
    <div className="product-grid" aria-busy="true" aria-label="Cargando menú">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="product-card skeleton-card">
          <div className="skeleton skeleton-image" />
          <div className="product-card-body">
            <div className="skeleton skeleton-line w-30" />
            <div className="skeleton skeleton-line w-70 h-lg" />
            <div className="skeleton skeleton-line w-90" />
            <div className="skeleton skeleton-line w-50" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function StateMessage({ icon, title, text, action, tone = "neutral" }) {
  return (
    <div className={`state-message tone-${tone}`} role={tone === "error" ? "alert" : "status"}>
      <div className="state-icon">
        <Icon name={icon} size={30} strokeWidth={1.8} />
      </div>
      <h2>{title}</h2>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export default function ProductGrid({ status, secciones, onRetry, onOpen, onQuickAdd, hayBusqueda, onClearFilters }) {
  if (status === "loading") return <SkeletonGrid />;

  if (status === "error") {
    return (
      <StateMessage
        tone="error"
        icon="alert"
        title="No pudimos cargar el menú"
        text="Revisa tu conexión a internet e inténtalo de nuevo."
        action={
          <button type="button" className="btn btn-primary" onClick={onRetry}>
            Reintentar
          </button>
        }
      />
    );
  }

  if (status === "empty") {
    return (
      <StateMessage
        icon="plate"
        title="El menú está en preparación"
        text="Todavía no hay productos publicados. Vuelve en unos minutos."
      />
    );
  }

  if (secciones.length === 0) {
    return (
      <StateMessage
        icon="search"
        title="Sin resultados"
        text={hayBusqueda ? "No encontramos productos con esa búsqueda." : "No hay productos en esta categoría."}
        action={
          <button type="button" className="btn btn-ghost" onClick={onClearFilters}>
            Ver todo el menú
          </button>
        }
      />
    );
  }

  let indice = 0;
  return (
    <div className="menu-sections">
      {secciones.map(({ categoria, productos }) => (
        <section key={categoria} className="menu-section" aria-labelledby={`sec-${categoria}`}>
          <div className="section-head">
            <h2 id={`sec-${categoria}`}>{capitalizar(categoria)}</h2>
            <span className="section-count">{productos.length}</span>
          </div>
          <div className="product-grid">
            {productos.map((p) => (
              <ProductCard key={p.id} producto={p} index={indice++} onOpen={onOpen} onQuickAdd={onQuickAdd} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
