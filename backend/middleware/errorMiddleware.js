const errorHandler = (err, req, res, next) => {
    if (process.env.NODE_ENV === 'production') {
        console.error('SERVER ERROR:', {
            errorName: err.name,
            statusCode: err.statusCode || err.status,
            method: req.method,
            path: req.path
        });
    } else {
        console.error('ERROR:', err);
    }
    if (res.headersSent) {
        return next(err);
    }
    if (err.code === 11000) {
        const field = Object.keys(
            err.keyPattern || {}
        )[0];

        return res.status(409).json({
            message: field
                ? `${field} already exists`
                : 'Duplicate record already exists'
        });
    }
    if (err.name === 'ValidationError') {
        const errors = {};

        for (const field in err.errors) {
            errors[field] = err.errors[field].message;
        }

        return res.status(400).json({
            message: 'Validation failed',
            errors
        });
    }
    if (err.name === 'CastError') {
        return res.status(400).json({
            message: 'Invalid ID or data format'
        });
    }
    if (
        err instanceof SyntaxError &&
        err.status === 400 &&
        Object.prototype.hasOwnProperty.call(err, 'body')
    ) {
        return res.status(400).json({
            message: 'Invalid JSON request body'
        });
    }
    if (err.type === 'entity.too.large') {
        return res.status(413).json({
            message: 'Request body is too large'
        });
    }
    const statusCode = err.statusCode || err.status;

    if (
        Number.isInteger(statusCode) &&
        statusCode >= 400 &&
        statusCode < 500
    ) {
        const safeMessages = [
            'Bad Request',
            'Unauthorized',
            'Forbidden',
            'Not Found',
            'Method Not Allowed',
            'Conflict',
            'Unprocessable Entity',
            'Too Many Requests'
        ];

        const message =
            process.env.NODE_ENV === 'production'
                ? safeMessages.includes(err.message)
                    ? err.message
                    : 'Request failed'
                : err.message || 'Request failed';

        return res.status(statusCode).json({
            message
        });
    }
    return res.status(500).json({
        message: 'Internal Server Error'
    });
};
module.exports = errorHandler;
