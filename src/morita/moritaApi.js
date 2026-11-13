// Cliente del servidor de Morita (Firebase Function "morita").
// La clave de Claude vive en el servidor; aquí solo se envía la conversación.

const URL_MORITA = import.meta.env.VITE_MORITA_URL;

export const moritaDisponible = Boolean(URL_MORITA);

if (!moritaDisponible && import.meta.env.DEV) {
  console.warn("[Morita] Falta VITE_MORITA_URL en .env: la mesera IA está desactivada.");
}

/** Envía el historial y devuelve { content, stop_reason } de Claude. */
export async function pedirRespuesta(messages, signal) {
  let res;
  try {
    res = await fetch(URL_MORITA, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
      signal,
    });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new Error("No hay conexión con Morita. Revisa tu internet.", { cause: err });
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || "Morita no está disponible ahora mismo.");
    error.status = res.status;
    throw error;
  }
  return data;
}
