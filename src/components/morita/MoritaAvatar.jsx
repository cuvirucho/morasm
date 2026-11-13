// Avatar de Morita.
// ─────────────────────────────────────────────────────────────────────────────
// ESPACIO RESERVADO PARA EL AVATAR ANIMADO: reemplaza el contenido de
// `.morita-avatar-cara` por tu animación (Lottie, Rive, video, 3D…). El componente
// recibe `estado` = "inactiva" | "escuchando" | "pensando" | "hablando" | "en-espera"
// para sincronizar la animación con la conversación.
// ─────────────────────────────────────────────────────────────────────────────
export default function MoritaAvatar({ estado = "inactiva", size = "lg", onClick, label }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      className={`morita-avatar morita-avatar-${size}`}
      data-estado={estado}
      onClick={onClick}
      aria-label={label}
    >
      <span className="morita-ring r1" aria-hidden="true" />
      <span className="morita-ring r2" aria-hidden="true" />
      <span className="morita-ring r3" aria-hidden="true" />
      <span className="morita-avatar-cara" aria-hidden="true">
        <svg viewBox="0 0 120 120" className="morita-face">
          <defs>
            <linearGradient id="morita-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#8b5cf6" />
              <stop offset="1" stopColor="#6d28d9" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="56" fill="url(#morita-g)" />
          {/* hoja de mora */}
          <path d="M60 14c8 2 13 8 13 14-7 0-12-4-13-14z" fill="#4ade80" />
          <g className="morita-ojos">
            <ellipse cx="44" cy="56" rx="6" ry="8" fill="#fff" />
            <ellipse cx="76" cy="56" rx="6" ry="8" fill="#fff" />
            <circle cx="45" cy="58" r="3.4" fill="#1c1917" />
            <circle cx="77" cy="58" r="3.4" fill="#1c1917" />
          </g>
          <circle cx="34" cy="72" r="6" fill="#f9a8d4" opacity=".55" />
          <circle cx="86" cy="72" r="6" fill="#f9a8d4" opacity=".55" />
          <path className="morita-boca" d="M48 78q12 10 24 0" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
        </svg>
      </span>
    </Tag>
  );
}
