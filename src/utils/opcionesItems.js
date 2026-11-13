// En Firestore, `preguntas` guarda por cada item un texto libre escrito desde el
// panel de control, con las opciones incluidas en la misma frase, por ejemplo:
//   "¿Cómo quieres tus huevos? Revueltos, fritos o tibios."
//   "Deseas con Pancakes o Waffles"
//   "deseas agregar leche"
// Aquí se extraen esas opciones para mostrarlas como botones. Si no se pueden
// deducir con seguridad, se ofrece un campo de texto libre con la pregunta original.

const SI_NO = ["Sí", "No"];

const limpiar = (s = "") => s.replace(/\s+/g, " ").trim();
const capitalizar = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

const comoPregunta = (texto) => {
  const t = limpiar(texto).replace(/^¿+/, "").replace(/[?.\s]+$/, "");
  return `¿${capitalizar(t)}?`;
};

/** Divide una lista tipo "a, b o c" (o "Mora Fresa Papaya"). Devuelve [] si no es confiable. */
function partirOpciones(texto) {
  const t = limpiar(texto).replace(/^[.:,\s]+/, "").replace(/[.¿?\s]+$/, "");
  if (!t) return [];

  let partes;
  if (/,|\so\s/i.test(t)) {
    partes = t.split(/\s*,\s*|\s+o\s+/i);
  } else {
    const palabras = t.split(" ");
    // Lista sin separadores solo si todas las palabras empiezan en mayúscula.
    if (palabras.length < 2 || !palabras.every((w) => /^[A-ZÁÉÍÓÚÑ]/.test(w))) return [];
    partes = palabras;
  }

  const unicas = [
    ...new Map(
      partes
        .map(limpiar)
        .filter(Boolean)
        .map((p) => [p.toLowerCase(), capitalizar(p)]),
    ).values(),
  ];

  if (unicas.length < 2 || unicas.some((p) => p.split(" ").length > 3)) return [];
  return unicas;
}

/** Devuelve { pregunta, opciones } para un item del plato. opciones vacío ⇒ respuesta libre. */
export function configurarItem(item, preguntas = {}) {
  const original = limpiar(preguntas[item] || "");
  if (!original) return { pregunta: `Preferencia para ${item}`, opciones: [] };

  // Caso 1: "¿Pregunta? opción, opción o opción"
  const fin = original.indexOf("?");
  if (fin !== -1) {
    return {
      pregunta: comoPregunta(original.slice(0, fin)),
      opciones: partirOpciones(original.slice(fin + 1)),
    };
  }

  // Caso 2: "Deseas con X o Y", "que sabor deseas X, Y, Z", "deseas agregar leche"
  const m = original.match(/^(.*?\bdes(?:e)?as\b(?:\s+con)?)\s+(.+)$/i);
  if (m) {
    const opciones = partirOpciones(m[2]);
    if (opciones.length > 0) return { pregunta: comoPregunta(original), opciones };
    if (!/,|\so\s/i.test(m[2])) return { pregunta: comoPregunta(original), opciones: SI_NO };
  }

  return { pregunta: comoPregunta(original), opciones: [] };
}
