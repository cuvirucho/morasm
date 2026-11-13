import { useState } from "react";
import Icon from "./Icon";

/** Imagen con carga suave y marcador elegante si no hay foto o falla la URL. */
export default function ProductImage({ src, alt, className = "" }) {
  const [estado, setEstado] = useState(src ? "loading" : "error");

  return (
    <div className={`product-image ${className} is-${estado}`}>
      {src && estado !== "error" && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setEstado("loaded")}
          onError={() => setEstado("error")}
        />
      )}
      {estado === "error" && (
        <div className="product-image-fallback" aria-hidden="true">
          <Icon name="plate" size={40} strokeWidth={1.5} />
        </div>
      )}
    </div>
  );
}
