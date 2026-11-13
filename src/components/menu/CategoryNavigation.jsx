import { useEffect, useRef } from "react";
import { capitalizar } from "../../utils/format";

export default function CategoryNavigation({ categorias, activa, onChange, conteos }) {
  const refActiva = useRef(null);

  useEffect(() => {
    refActiva.current?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [activa]);

  const opciones = ["todos", ...categorias];

  return (
    <nav className="category-nav" aria-label="Categorías">
      <div className="category-track">
        {opciones.map((cat) => {
          const esActiva = cat === activa;
          return (
            <button
              key={cat}
              ref={esActiva ? refActiva : null}
              type="button"
              className={`category-chip ${esActiva ? "is-active" : ""}`}
              aria-pressed={esActiva}
              onClick={() => onChange(cat)}
            >
              {cat === "todos" ? "Todo" : capitalizar(cat)}
              {conteos?.[cat] != null && <span className="category-count">{conteos[cat]}</span>}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
