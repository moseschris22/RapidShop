import { Navigate, Outlet, useLocation } from 'react-router-dom';
function ProtectedRoute({ allowedRoles }) {
    const location = useLocation();
    const token =
        localStorage.getItem('rapidshop_token') ||
        sessionStorage.getItem('rapidshop_token');
    const storedUser =
        localStorage.getItem('rapidshop_user') ||
        sessionStorage.getItem('rapidshop_user');
    let user = null;
    try {
        user = storedUser ? JSON.parse(storedUser) : null;
    } catch (error) {
        user = null;
    }
    if (!token || !user) {
        return (
            <Navigate
                to="/login"
                state={{ from: location }}
                replace
            />
        );
    }
    if (allowedRoles && !allowedRoles.includes(user.role)) {
        return <Navigate to="/" replace />;
    }
    return <Outlet />;
}
export default ProtectedRoute;
