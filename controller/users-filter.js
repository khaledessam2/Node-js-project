const escapeRegex = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.userfilter = (req, res, next) => {
    const filteration = {};
    if (typeof req.query.name === 'string' && req.query.name) {
        filteration.username = { $regex: escapeRegex(req.query.name), $options: 'i' };
    }
    res.locals.userfilter = filteration;
    next();
}
