import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { Outlet } from 'react-router-dom';
import { CartProvider } from '../context/CartContext';
function MainLayout() {
    return (
        <CartProvider>
            <Navbar />

            <main>
                <Outlet />
            </main>

            <Footer />
        </CartProvider>
    );
}
export default MainLayout;
