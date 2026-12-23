import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
} from 'react';
import { useLocation } from 'react-router-dom';
import { API_BASE_URL } from '../services/api';
const CartContext = createContext(null);
export function CartProvider({ children }) {
    const location = useLocation();
    const [cartCount, setCartCount] = useState(0);
    const [cartLoading, setCartLoading] = useState(false);
    const getToken = () =>
        localStorage.getItem('rapidshop_token') ||
        sessionStorage.getItem('rapidshop_token');
    const refreshCart = useCallback(async () => {
        const token = getToken();
        if (!token) {
            setCartCount(0);
            return;
        }
        try {
            setCartLoading(true);
            const response = await fetch(`${API_BASE_URL}/cart`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to retrieve cart.'
                );
            }
            const items = Array.isArray(data.items)
                ? data.items
                : [];
            const totalProducts = items.filter(
                (item) => item.product
            ).length;
            setCartCount(totalProducts);
        } catch (error) {
            console.error('Cart count error:', error);
            setCartCount(0);
        } finally {
            setCartLoading(false);
        }
    }, []);
    useEffect(() => {
        refreshCart();
    }, [location.pathname, refreshCart]);
    const resetCart = () => {
        setCartCount(0);
    };
    return (
        <CartContext.Provider
            value={{
                cartCount,
                cartLoading,
                refreshCart,
                resetCart,
            }}
        >
            {children}
        </CartContext.Provider>
    );
}
export function useCart() {
    const context = useContext(CartContext);

    if (!context) {
        throw new Error(
            'useCart must be used inside CartProvider.'
        );
    }
    return context;
}
export default CartContext;
