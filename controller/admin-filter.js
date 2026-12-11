const escapeRegex = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Only whitelisted query params are turned into Mongo filters
exports.filter = (req, res, next) => {
    const queries = req.query;
    const filteration = {};

    if (typeof queries.keyword === 'string' && queries.keyword) {
        filteration.title = { $regex: escapeRegex(queries.keyword), $options: 'i' };
    }
    if (typeof queries.status === 'string' && queries.status) {
        filteration.status = queries.status;
    }
    if (typeof queries.userId === 'string' && queries.userId) {
        filteration.userId = queries.userId;
    }
    const deadline = {};
    if (typeof queries.fromDate === 'string' && queries.fromDate) deadline.$gte = queries.fromDate;
    if (typeof queries.toDate === 'string' && queries.toDate) deadline.$lte = queries.toDate;
    if (Object.keys(deadline).length) filteration.deadline = deadline;

    res.locals.filter = filteration;
    next();
}
