const formatter = new Intl.NumberFormat("es-EC", {
  style: "currency",
  currency: "USD",
});

export const formatPrecio = (valor) => formatter.format(Number(valor) || 0);

export const capitalizar = (texto = "") =>
  texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : "";

export const describirOpciones = (opciones = {}) =>
  Object.entries(opciones)
    .filter(([, v]) => v)
    .map(([k, v]) => `${capitalizar(k)}: ${v}`)
    .join(" · ");
