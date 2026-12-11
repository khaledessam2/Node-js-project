const mongoose = require("mongoose");

let connection = null;

// Cached connection so serverless invocations reuse it
const DBConcction = () => {
    if (!connection) {
        connection = mongoose.connect(process.env.MONGO_URL).then(() => {
            console.log("DB Connected!!")
        }).catch(err => {
            connection = null;
            console.log(err);
            throw err;
        });
    }
    return connection;
}

exports.DBConcction = DBConcction;
