// Ejecución en el navegador de las herramientas que Claude pide (definidas en functions/index.js).
// Todo se valida contra el catálogo real y el carrito: Claude nunca escribe directo.
import { formatPrecio } from "../utils/format";

const normalizar = (t = "") =>
  String(t).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

const ok = (content) => ({ content });
const error = (content) => ({ content, is_error: true });

/**
 * @param {string} nombre  nombre de la herramienta
 * @param {object} input   argumentos de Claude
 * @param {object} ctx     { productos, lineas, mesaNumero, agregar, decrementar, eliminar, mostrar, finalizar, pendientes }
 *   pendientes: { items } unidades agregadas/quitadas en esta misma respuesta (el estado de React aún no se actualizó)
 */
export function ejecutarHerramienta(nombre, input = {}, ctx) {
  const buscar = (id) => ctx.productos.find((p) => p.id === id) || null;

  switch (nombre) {
    case "agregar_al_carrito": {
      const producto = buscar(input.producto_id);
      if (!producto) return error(`No existe el producto_id "${input.producto_id}". Usa uno exacto del MENÚ.`);
      if (!producto.disponible) return error(`${producto.nombre} no está disponible ahora.`);
      const cantidad = Math.trunc(Number(input.cantidad));
      if (!Number.isFinite(cantidad) || cantidad < 1 || cantidad > 20) {
        return error("La cantidad debe ser un número entre 1 y 20.");
      }

      // Solo se aceptan opciones que el plato realmente tiene.
      const opciones = {};
      for (const { item, valor } of Array.isArray(input.opciones) ? input.opciones : []) {
        const real = producto.items.find((i) => normalizar(i) === normalizar(item));
        const v = String(valor ?? "").trim().slice(0, 60);
        if (real && v) opciones[real] = v;
      }

      ctx.agregar(producto, opciones, cantidad);
      ctx.pendientes.items += cantidad;
      const detalle = Object.entries(opciones)
        .map(([k, v]) => `${k}: ${v}`)
        .join(", ");
      return ok(
        `Agregado al carrito: ${cantidad} × ${producto.nombre}${detalle ? ` (${detalle})` : ""} a ${formatPrecio(
          producto.precio,
        )} c/u.`,
      );
    }

    case "quitar_del_carrito": {
      const producto = buscar(input.producto_id);
      const lineas = ctx.lineas.filter((l) => l.productoId === input.producto_id);
      if (!producto || lineas.length === 0) return error("Ese plato no está en el carrito.");
      let resto = Math.max(1, Math.trunc(Number(input.cantidad)) || 1);
      let quitadas = 0;
      for (const l of lineas) {
        if (resto <= 0) break;
        if (l.cantidad <= resto) {
          ctx.eliminar(l.key);
          resto -= l.cantidad;
          quitadas += l.cantidad;
        } else {
          for (let i = 0; i < resto; i += 1) ctx.decrementar(l.key);
          quitadas += resto;
          resto = 0;
        }
      }
      ctx.pendientes.items -= quitadas;
      return ok(`Quitado del carrito: ${quitadas} × ${producto.nombre}.`);
    }

    case "ver_carrito": {
      if (ctx.lineas.length === 0) return ok("El carrito está vacío.");
      const total = ctx.lineas.reduce((s, l) => s + l.precio * l.cantidad, 0);
      const detalle = ctx.lineas
        .map((l) => {
          const op = Object.entries(l.opciones || {})
            .map(([k, v]) => `${k}: ${v}`)
            .join(", ");
          return `${l.cantidad} × ${l.nombre}${op ? ` (${op})` : ""} = ${formatPrecio(l.precio * l.cantidad)}`;
        })
        .join("; ");
      return ok(`Carrito: ${detalle}. Total: ${formatPrecio(total)}.`);
    }

    case "mostrar_producto": {
      const producto = buscar(input.producto_id);
      if (!producto) return error(`No existe el producto_id "${input.producto_id}".`);
      ctx.mostrar(producto);
      return ok(`Mostrando ${producto.nombre} en pantalla.`);
    }

    case "finalizar_pedido": {
      const unidades = ctx.lineas.reduce((s, l) => s + l.cantidad, 0) + ctx.pendientes.items;
      if (unidades <= 0) return error("El carrito está vacío: primero agrega lo que el cliente quiere.");
      if (!ctx.mesaNumero) {
        return error(
          "El cliente no abrió el menú desde el código QR de una mesa, así que no se puede enviar el pedido. Pídele que escanee el código QR de su mesa.",
        );
      }
      ctx.finalizar();
      return ok(
        `Al terminar de hablar se abrirá la pantalla de confirmación para la mesa ${ctx.mesaNumero}. Dile al cliente que ahí escriba su nombre y la clave de su mesa.`,
      );
    }

    default:
      return error(`Herramienta desconocida: ${nombre}`);
  }
}
