const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
    const header = req.get('Authorization');
    if (!header) {
        const error = new Error("Not Authenticated..");
        error.statusCode = 401;
        return next(error);
    }
    const token = header.split(' ')[1];

    try {
        req.userData = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
        const error = new Error("Not Authenticated");
        error.statusCode = 401;
        return next(error);
    }
    next();
}
