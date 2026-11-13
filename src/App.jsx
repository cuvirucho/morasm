import { CartProvider } from "./context/CartContext";
import MenuDigital from "./components/menu/MenuDigital";
import "./App.css";

function App() {
  return (
    <CartProvider>
      <MenuDigital />
    </CartProvider>
  );
}

export default App;
