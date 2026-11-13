import { useEffect, useMemo, useRef, useState } from "react";
import "./menu.css";
import MenuHeader from "./MenuHeader";
import CategoryNavigation from "./CategoryNavigation";
import ProductGrid from "./ProductGrid";
import ProductDetailsModal from "./ProductDetailsModal";
import ShoppingCart from "./ShoppingCart";
import CheckoutModal from "./CheckoutModal";
import OrderSuccessModal from "./OrderSuccessModal";
import TableOrderSection from "./TableOrderSection";
import Icon from "./Icon";
import { useMenu } from "../../hooks/useMenu";
import { useMesa } from "../../hooks/useMesa";
import { agregarPedidoMesa, construirItemsMesa } from "../../firebase/pedidosMesa";
import { useCart } from "../../context/CartContext";
import { formatPrecio } from "../../utils/format";
import MoritaWelcomeModal from "../morita/MoritaWelcomeModal";
import MoritaPanel from "../morita/MoritaPanel";
import { useMorita } from "../../morita/useMorita";
import { moritaDisponible } from "../../morita/moritaApi";

const normalizarTexto = (t = "") =>
  t
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

const coincideConsulta = (p, consulta) =>
  !consulta ||
  normalizarTexto([p.nombre, p.descripcion, p.categoria, ...p.alias, ...p.etiquetas].join(" ")).includes(consulta);

export default function MenuDigital() {
  const { productos, categorias, status, retry } = useMenu();
  const { lineas, agregar, vaciar, totalItems, total } = useCart();

  const [categoria, setCategoria] = useState("todos");
  const [busqueda, setBusqueda] = useState("");
  const [productoAbierto, setProductoAbierto] = useState(null);
  const [vista, setVista] = useState(null); // null | "cart" | "checkout"
  const [pedido, setPedido] = useState(null);
  const [toast, setToast] = useState(null);
  const [bump, setBump] = useState(false);
  const timers = useRef({});

  useEffect(() => {
    const t = timers.current;
    return () => Object.values(t).forEach(clearTimeout);
  }, []);

  // Si la categoría activa desaparece (cambio en vivo en Firestore), volvemos a "todos".
  const categoriaActiva = categoria === "todos" || categorias.includes(categoria) ? categoria : "todos";

  const consulta = normalizarTexto(busqueda.trim());

  const encontrados = useMemo(
    () => productos.filter((p) => coincideConsulta(p, consulta)),
    [productos, consulta],
  );

  const conteos = useMemo(() => {
    const c = { todos: encontrados.length };
    encontrados.forEach((p) => {
      c[p.categoria] = (c[p.categoria] || 0) + 1;
    });
    return c;
  }, [encontrados]);

  const secciones = useMemo(
    () =>
      categorias
        .filter((cat) => categoriaActiva === "todos" || cat === categoriaActiva)
        .map((cat) => ({ categoria: cat, productos: encontrados.filter((p) => p.categoria === cat) }))
        .filter((s) => s.productos.length > 0),
    [encontrados, categorias, categoriaActiva],
  );

  // tono: "ok" (verde, agregado al carrito) | "aviso" (naranja) | "info" (morado)
  const notificar = (mensaje, { tono = "ok", duracion = 2200, rebote = tono === "ok" } = {}) => {
    clearTimeout(timers.current.toast);
    clearTimeout(timers.current.bump);
    setToast({ mensaje, tono, duracion, id: Date.now() });
    if (rebote) {
      setBump(true);
      timers.current.bump = setTimeout(() => setBump(false), 450);
    }
    timers.current.toast = setTimeout(() => setToast(null), duracion);
  };

  // Pedido de la mesa en vivo. Solo el tomador de pedidos puede quitar productos;
  // aquí únicamente se avisa al cliente cuando eso pasa.
  const mesa = useMesa({
    onQuitados: (lista) =>
      notificar(`El local quitó de tu mesa: ${lista.map((q) => q.nombre).join(", ")}`, {
        tono: "aviso",
        duracion: 5000,
      }),
    onCerrada: () =>
      notificar("El pedido de tu mesa fue finalizado. ¡Gracias por tu visita!", { tono: "info", duracion: 5000 }),
  });

  // Morita, mesera IA. El modal de bienvenida aparece en cada carga de la página.
  const [bienvenidaMorita, setBienvenidaMorita] = useState(moritaDisponible);
  const [moritaAbierta, setMoritaAbierta] = useState(false);
  const morita = useMorita({
    productos,
    mesaNumero: mesa.numero,
    // Cuando el cliente termina, se usa el mismo paso de confirmación de siempre.
    onFinalizar: () => {
      setMoritaAbierta(false);
      setVista("checkout");
    },
  });
  // Abre la llamada con Morita. Se llama dentro de un clic (permiso de micrófono y audio).
  const llamarMorita = () => {
    morita.iniciar();
    setBienvenidaMorita(false); // la bienvenida no vuelve a salir en esta visita
    setMoritaAbierta(true);
  };
  const colgarMorita = () => {
    morita.colgar();
    setMoritaAbierta(false);
  };

  const handleAgregar = (producto, opciones = {}, cantidad = 1) => {
    agregar(producto, opciones, cantidad);
    notificar(`${cantidad > 1 ? `${cantidad} × ` : ""}${producto.nombre} agregado`);
  };

  // Envía el carrito a la mesa del tomador de pedidos (se agrega a lo existente).
  // Si falla, lanza el error para que CheckoutModal lo muestre.
  const handleConfirmar = async (nombre, clave) => {
    const items = construirItemsMesa(lineas, nombre);
    const { claveCreada } = await agregarPedidoMesa(mesa.numero, items, clave);
    setPedido({ nombre, totalItems, total, mesa: mesa.numero, claveCreada });
    vaciar();
    setVista(null);
  };

  const limpiarFiltros = () => {
    setBusqueda("");
    setCategoria("todos");
  };

  return (
    <div className="menu-app">
      <MenuHeader
        busqueda={busqueda}
        onBusqueda={setBusqueda}
        totalItems={totalItems}
        onOpenCart={() => setVista("cart")}
        bump={bump}
        mesa={mesa}
        onOpenMesa={() => {
          // Baja a la sección "Pedido de la mesa".
          mesa.marcarVistos();
          document.getElementById("pedido-mesa")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
        onLlamarMorita={moritaDisponible ? llamarMorita : undefined}
      />

      {status === "ready" && (
        <CategoryNavigation
          categorias={categorias}
          activa={categoriaActiva}
          onChange={(c) => {
            setCategoria(c);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          conteos={conteos}
        />
      )}

      <main className="menu-main">
        {mesa.numero && (
          <TableOrderSection mesa={mesa} onLlamarMorita={moritaDisponible ? llamarMorita : undefined} />
        )}

        <ProductGrid
          status={status}
          secciones={secciones}
          onRetry={retry}
          onOpen={setProductoAbierto}
          onQuickAdd={(p) => handleAgregar(p)}
          hayBusqueda={Boolean(busqueda.trim())}
          onClearFilters={limpiarFiltros}
        />
      </main>

      {totalItems > 0 && !vista && !pedido && (
        <button type="button" className={`cart-bar ${bump ? "is-bumping" : ""}`} onClick={() => setVista("cart")}>
          <span className="cart-bar-count">{totalItems}</span>
          <span className="cart-bar-label">Ver carrito</span>
          <span className="cart-bar-total">{formatPrecio(total)}</span>
        </button>
      )}

      {toast && (
        <div
          className={`toast toast-${toast.tono}`}
          key={toast.id}
          role="status"
          style={{ animationDuration: `${toast.duracion}ms` }}
        >
          <Icon name={toast.tono === "ok" ? "check" : "alert"} size={18} strokeWidth={2.5} />
          {toast.mensaje}
        </div>
      )}

      {/* Morita va ANTES que los demás modales: así la confirmación del pedido
          y el carrito siempre quedan por encima en el orden del DOM. */}
      {moritaAbierta && (
        <MoritaPanel
          morita={morita}
          totalItems={totalItems}
          onColgar={colgarMorita}
          onVerCarrito={() => setVista("cart")}
        />
      )}

      {bienvenidaMorita && status === "ready" && !moritaAbierta && !vista && !pedido && !productoAbierto && (
        <MoritaWelcomeModal
          onClose={() => setBienvenidaMorita(false)}
          onIrAOrdenar={llamarMorita}
        />
      )}

      {productoAbierto && (
        <ProductDetailsModal
          key={productoAbierto.id}
          producto={productoAbierto}
          onClose={() => setProductoAbierto(null)}
          onAdd={handleAgregar}
        />
      )}

      {vista === "cart" && (
        <ShoppingCart
          numeroMesa={mesa.numero}
          onClose={() => setVista(null)}
          onCheckout={() => {
            // Si Morita estaba abierta, se cuelga para que el micrófono no siga
            // escuchando mientras el cliente escribe su nombre y la clave.
            if (moritaAbierta) colgarMorita();
            setVista("checkout");
          }}
        />
      )}

      {vista === "checkout" && mesa.numero && (
        <CheckoutModal mesa={mesa} onClose={() => setVista(null)} onConfirm={handleConfirmar} />
      )}

      {pedido && <OrderSuccessModal pedido={pedido} onClose={() => setPedido(null)} />}
    </div>
  );
}
