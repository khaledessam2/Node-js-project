const mongoose = require("mongoose");

let connection = null;

// Tolerate quotes/whitespace and unescaped special chars (e.g. "@") in the password
const normalizeUri = raw => {
    let uri = String(raw || "").trim().replace(/^MONGO_URL=/, "").replace(/^['"]|['"]$/g, "").trim();
    const m = uri.match(/^(mongodb(?:\+srv)?:\/\/)(.*)$/);
    if (!m) return uri;
    const rest = m[2];
    const at = rest.lastIndexOf("@");
    if (at === -1) return uri;
    const creds = rest.slice(0, at);
    const colon = creds.indexOf(":");
    if (colon === -1) return uri;
    const safe = v => { try { return encodeURIComponent(decodeURIComponent(v)); } catch (e) { return encodeURIComponent(v); } };
    return m[1] + safe(creds.slice(0, colon)) + ":" + safe(creds.slice(colon + 1)) + "@" + rest.slice(at + 1);
};

// Cached connection so serverless invocations reuse it
const DBConcction = () => {
    if (!connection) {
        connection = mongoose.connect(normalizeUri(process.env.MONGO_URL)).then(() => {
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
