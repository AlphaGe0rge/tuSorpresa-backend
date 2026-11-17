
function editTokenMiddleware(req, res, next) {
    const authorization = req.get('Authorization');

    if (!authorization || !authorization.startsWith('Bearer ')) {
        return res.status(401).json({
            success: false,
            message: 'EDIT_TOKEN_REQUIRED'
        });
    }

    const editToken = authorization.slice(7).trim();

    if (!editToken) {
        return res.status(401).json({
            success: false,
            message: 'INVALID_EDIT_TOKEN'
        });
    }

    req.editToken = editToken;

    next();
}

module.exports = editTokenMiddleware;
