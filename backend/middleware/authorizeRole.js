const authorizeRole = (...allowedRoles) => {

    if (
        allowedRoles.length === 0 ||
        allowedRoles.some(
            role => !['customer', 'admin'].includes(role)
        )
    ) {
        throw new Error('Invalid or missing allowed roles');
    }
    return (req, res, next) => {

        if (!req.user) {
            return res.status(401).json({
                message: 'Authentication required.'
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: 'Access denied. You do not have permission.'
            });
        }

        next();
    };
};
module.exports = authorizeRole;
