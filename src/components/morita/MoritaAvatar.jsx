import { useEffect } from "react";
import { useRive, useStateMachineInput } from "@rive-app/react-canvas";

const MAPA_ESTADOS = {
  inactiva: 0,
  escuchando: 3,
  pensando: 5,
  hablando: 4,
  enespera: 2,
  Movimiento_Base: 1,
};

export default function MoritaAvatar({
  estado = "inactiva",
  size = "lg",
  onClick,
  label,
}) {
  const Tag = onClick ? "button" : "div";

  const { rive, RiveComponent } = useRive({
    src: "/morita.riv",
    stateMachines: "State Machine 1",
    autoplay: true,
  });

  const estadoInput = useStateMachineInput(
    rive,
    "State Machine 1",
    "estadoNum",
  );

  useEffect(() => {
    if (estadoInput) {
      estadoInput.value = MAPA_ESTADOS[estado] ?? 0;
    }
  }, [estado, estadoInput]);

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
        <RiveComponent style={{ width: "100%", height: "100%" }} />
      </span>
    </Tag>
  );
}
