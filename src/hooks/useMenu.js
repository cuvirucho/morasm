import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../firebase/firebase";

export const MENU_USER_EMAIL = import.meta.env.VITE_MENU_USER_EMAIL;

// Adapta un documento de usuarios/{email}/Menu (campos reales definidos en
// "web de control" → Creadordemenu.jsx) al formato que usa la interfaz.
// Los campos de costos (ingredientes, costoTotal, ganancia...) no se exponen.
const normalizarPlato = (docSnap) => {
  const plato = docSnap.data() || {};
  return {
    id: docSnap.id,
    nombre: plato.nombrePlato || docSnap.id,
    descripcion: plato.descripcion || "",
    categoria: (plato.tipo || "otros").trim(),
    tipo: plato.tipo || "",
    // No se muestran: se envían con el pedido igual que en el tomador de pedidos.
    ingredientes: Array.isArray(plato.ingredientes) ? plato.ingredientes : [],
    precio: Number(plato.precioVenta) || 0,
    imagenes: Array.isArray(plato.IMAGENES) ? plato.IMAGENES.filter(Boolean) : [],
    items: Array.isArray(plato.items) ? plato.items : [],
    preguntas:
      plato.preguntas && typeof plato.preguntas === "object" ? plato.preguntas : {},
    etiquetas: Array.isArray(plato.etiquetas) ? plato.etiquetas : [],
    alias: Array.isArray(plato.alias) ? plato.alias : [],
    // No existe un campo de disponibilidad en los documentos actuales:
    // solo se marca como no disponible si alguien define explícitamente disponible === false.
    disponible: plato.disponible !== false,
  };
};

const ordenarPlatos = (a, b) => {
  // Primero los que tienen foto, luego alfabético.
  const fa = a.imagenes.length > 0 ? 0 : 1;
  const fb = b.imagenes.length > 0 ? 0 : 1;
  if (fa !== fb) return fa - fb;
  return a.nombre.localeCompare(b.nombre, "es");
};

// Orden de las categorías en el menú: primero estas (en este orden), luego el resto
// alfabéticamente y al final las "últimas".
const PRIORIDAD_CATEGORIAS = ["combos", "desayuno", "pancakes"];
const ULTIMAS_CATEGORIAS = ["bebidas"];

// Normaliza para comparar sin mayúsculas, tildes ni singular/plural ("Desayunos" = "desayuno").
const claveCategoria = (cat = "") =>
  cat
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .replace(/s$/, "");

const PRIORIDAD = PRIORIDAD_CATEGORIAS.map(claveCategoria);
const ULTIMAS = ULTIMAS_CATEGORIAS.map(claveCategoria);

const rangoCategoria = (cat) => {
  const k = claveCategoria(cat);
  const p = PRIORIDAD.indexOf(k);
  if (p !== -1) return p;
  const u = ULTIMAS.indexOf(k);
  if (u !== -1) return PRIORIDAD.length + 1 + u;
  return PRIORIDAD.length; // resto, en el medio
};

const compararCategorias = (a, b) =>
  rangoCategoria(a) - rangoCategoria(b) || a.localeCompare(b, "es");

export function useMenu(userEmail = MENU_USER_EMAIL) {
  const [productos, setProductos] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!userEmail) return undefined;

    const colRef = collection(db, "usuarios", userEmail, "Menu");
    const unsubscribe = onSnapshot(
      colRef,
      (snapshot) => {
        const lista = snapshot.docs.map(normalizarPlato).sort(ordenarPlatos);
        setProductos(lista);
        setStatus(lista.length > 0 ? "ready" : "empty");
      },
      (err) => {
        console.error("Error al cargar el menú desde Firestore:", err);
        setError(err);
        setStatus("error");
      },
    );

    return unsubscribe;
  }, [userEmail, intento]);

  const categorias = useMemo(
    () => [...new Set(productos.map((p) => p.categoria))].sort(compararCategorias),
    [productos],
  );

  const retry = () => {
    setStatus("loading");
    setError(null);
    setIntento((n) => n + 1);
  };

  if (!userEmail) {
    return {
      productos: [],
      categorias: [],
      status: "error",
      error: new Error("No se ha configurado el usuario del menú (VITE_MENU_USER_EMAIL)."),
      retry,
    };
  }

  return { productos, categorias, status, error, retry };
}
