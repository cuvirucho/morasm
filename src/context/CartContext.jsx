/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useReducer } from "react";

const STORAGE_KEY = "menu4d-carrito";
const CartContext = createContext(null);

const claveLinea = (productoId, opciones) =>
  `${productoId}::${JSON.stringify(
    Object.keys(opciones || {})
      .sort()
      .map((k) => [k, opciones[k]]),
  )}`;

function cartReducer(state, action) {
  switch (action.type) {
    case "ADD": {
      const { producto, opciones = {}, cantidad = 1 } = action;
      const key = claveLinea(producto.id, opciones);
      const existe = state.find((l) => l.key === key);
      if (existe) {
        return state.map((l) =>
          l.key === key ? { ...l, cantidad: l.cantidad + cantidad } : l,
        );
      }
      return [
        ...state,
        {
          key,
          productoId: producto.id,
          nombre: producto.nombre,
          precio: producto.precio,
          imagen: producto.imagenes?.[0] || null,
          // Datos para el tomador de pedidos (mismo formato que Pedidoshome).
          nombreCocina: producto.alias?.[0] || producto.nombre,
          tipo: producto.tipo || "",
          ingredientes: producto.ingredientes || [],
          opciones,
          cantidad,
        },
      ];
    }
    case "INCREMENT":
      return state.map((l) =>
        l.key === action.key ? { ...l, cantidad: l.cantidad + 1 } : l,
      );
    case "DECREMENT":
      return state
        .map((l) => (l.key === action.key ? { ...l, cantidad: l.cantidad - 1 } : l))
        .filter((l) => l.cantidad > 0);
    case "REMOVE":
      return state.filter((l) => l.key !== action.key);
    case "CLEAR":
      return [];
    default:
      return state;
  }
}

const cargarInicial = () => {
  try {
    const guardado = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    return Array.isArray(guardado) ? guardado : [];
  } catch {
    return [];
  }
};

export function CartProvider({ children }) {
  const [lineas, dispatch] = useReducer(cartReducer, undefined, cargarInicial);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(lineas));
    } catch {
      /* almacenamiento no disponible: el carrito sigue funcionando en memoria */
    }
  }, [lineas]);

  const value = useMemo(() => {
    const totalItems = lineas.reduce((s, l) => s + l.cantidad, 0);
    const total = lineas.reduce((s, l) => s + l.precio * l.cantidad, 0);
    return {
      lineas,
      totalItems,
      total,
      agregar: (producto, opciones, cantidad) =>
        dispatch({ type: "ADD", producto, opciones, cantidad }),
      incrementar: (key) => dispatch({ type: "INCREMENT", key }),
      decrementar: (key) => dispatch({ type: "DECREMENT", key }),
      eliminar: (key) => dispatch({ type: "REMOVE", key }),
      vaciar: () => dispatch({ type: "CLEAR" }),
    };
  }, [lineas]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart debe usarse dentro de <CartProvider>");
  return ctx;
}
