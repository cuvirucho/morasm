// Envío de pedidos del menú web a las mesas del "tomadordepedidos".
//
// El tomador guarda cada mesa en el documento `pedidos/mesa{n}` = { mesa, items, hora, actualizadoEn }
// y lo escucha en vivo (tomadordepedidos/src/Firebase/PedidosMesa.js), así que basta con
// actualizar ese documento para que el pedido aparezca en la mesa.
//
// Reglas:
//  - Nunca se reemplazan los items existentes: siempre se agregan al final (transacción).
//  - La mesa tiene una clave (guardada como hash en `claveHash`). La crea el primer pedido web
//    y se exige para agregar más productos. Cuando el tomador finaliza el pedido
//    borra el documento completo, y con él la clave.
//  - Una vez enviado, el pedido solo se puede modificar/quitar desde el tomador de pedidos.
//    El menú solo muestra (useMesa) lo que el local quitó.
import { doc, runTransaction, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
import { sha256Hex } from "../utils/sha256";

export const ORIGEN_WEB = "menu-web";
export const CLAVE_MIN = 4;

export const refMesa = (numero) => doc(db, "pedidos", `mesa${numero}`);

export class ErrorMesa extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const hashClave = (numero, clave) => sha256Hex(`mesa${numero}:${String(clave).trim()}`);

/** La clave solo cuenta mientras la mesa tenga productos (si quedó vacía, se puede crear otra). */
export const tieneClaveVigente = (data) =>
  Boolean(data?.claveHash) && Array.isArray(data?.items) && data.items.length > 0;

const generarId = () =>
  Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);

/** Convierte las líneas del carrito al formato de items del tomador (un item por unidad). */
export function construirItemsMesa(lineas, cliente) {
  const items = [];
  lineas.forEach((l) => {
    const detalle = { ...(l.opciones || {}), Detalle: `Pedido web · ${cliente}` };
    for (let i = 0; i < l.cantidad; i += 1) {
      items.push({
        id: generarId(),
        nombre: l.nombreCocina || l.nombre,
        detalle,
        tipo: l.tipo || "",
        precioVenta: Number(l.precio) || 0,
        ingredientes: Array.isArray(l.ingredientes) ? l.ingredientes : [],
        origen: ORIGEN_WEB,
        cliente,
      });
    }
  });
  // Firestore no acepta `undefined`: se limpia el objeto.
  return JSON.parse(JSON.stringify(items));
}

/** Agrega items a la mesa verificando (o creando) la clave. No borra nada de lo existente. */
export async function agregarPedidoMesa(numero, nuevosItems, clave) {
  if (!nuevosItems.length) throw new ErrorMesa("vacio", "El pedido está vacío.");
  const hash = await hashClave(numero, clave);
  const ref = refMesa(numero);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.exists() ? snap.data() : null;
    const existentes = Array.isArray(data?.items) ? data.items : [];
    const vigente = tieneClaveVigente(data);

    if (vigente && data.claveHash !== hash) {
      throw new ErrorMesa("clave", "La clave de la mesa no es correcta.");
    }

    const cambios = {
      mesa: String(numero),
      items: [...existentes, ...nuevosItems],
      actualizadoEn: serverTimestamp(),
      claveHash: hash,
    };
    if (existentes.length === 0) cambios.hora = serverTimestamp();

    tx.set(ref, cambios, { merge: true });
    return { claveCreada: !vigente };
  });
}

/** Mensaje amigable para cualquier error al hablar con la mesa. */
export function mensajeErrorMesa(error) {
  if (error instanceof ErrorMesa) return error.message;
  if (error?.code === "unavailable" || !navigator.onLine) {
    return "No hay conexión. Revisa tu internet e inténtalo de nuevo.";
  }
  if (error?.code === "permission-denied") return "No tienes permiso para modificar esta mesa.";
  return "No pudimos completar la acción. Inténtalo de nuevo.";
}
