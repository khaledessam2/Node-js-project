const express = require('express');
const tasksRoute = require("./routes/admin")
const authRoute = require("./routes/auth")
const app = express()
const bodyParser = require("body-parser")
const DBConcction = require('./util/database').DBConcction
const multer = require('multer')
const path = require("path")
const swaggerUi = require('swagger-ui-express');
const swaggerJsDoc = require("swagger-jsdoc");
const swaggerDocument = require('./swagger.json');
require("dotenv").config();
const port = process.env.PORT;
const imagesDir = process.env.VERCEL ? '/tmp' : 'images';
const fileStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, imagesDir);
  },
  filename: (req, file, cb) => {
    cb(null,  file.originalname);
  }
});

const fileFilter = (req, file, cb) => {
    if (
      file.mimetype === 'image/png' ||
      file.mimetype === 'image/jpg' ||
      file.mimetype === 'image/jpeg'
      ) {
        cb(null, true);
      } else {
        cb(null, false);
      }
    };
    
    // app.use(bodyParser.urlencoded()); // x-www-form-urlencoded <form>
   // const specs = swaggerJsDoc(options);
    // Swagger assets come from a CDN: serverless can't serve swagger-ui-dist from node_modules
    const SWAGGER_CDN = "https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/4.18.3";
    app.use("/api-docs", swaggerUi.serve, (req, res, next) => {
      // "/" first = the server the docs are opened from (works on Vercel and locally)
      const doc = {
        ...swaggerDocument,
        servers: [{ url: "/", description: "Current server" }, ...(swaggerDocument.servers || [])]
      };
      swaggerUi.setup(doc, {
        customCssUrl: SWAGGER_CDN + "/swagger-ui.min.css",
        customJs: [SWAGGER_CDN + "/swagger-ui-bundle.min.js", SWAGGER_CDN + "/swagger-ui-standalone-preset.min.js"]
      })(req, res, next);
    });
    app.use(bodyParser.json()); // application/json
  app.use(
    multer({ storage: fileStorage, fileFilter: fileFilter }).single('image')
  );
  app.use('/images', express.static(process.env.VERCEL ? '/tmp' : path.join(__dirname, 'images')));
app.use((req , res , next) => {
    res.setHeader("Access-Control-Allow-Origin" , "*")
    res.setHeader("Access-Control-Allow-Methods" , "GET , POST , PUT , PATCH , DELETE")
    res.setHeader("Access-Control-Allow-Headers" , "Content-Type , Authorization") 

    next()
})
app.get('/', (req, res) => res.json({ message: 'API is running' }))
app.use((req, res, next) => {
    DBConcction().then(() => next()).catch(next)
})
app.use('/tasks' , tasksRoute)
app.use('/auth' , authRoute)

app.use((error, req, res, next) => {
    const status = error.statusCode || 500;
    const message = error.message;
    res.status(status).json({ message: message, data: error.data });
  });
if (!process.env.VERCEL) {
    DBConcction().then(() => app.listen(port))
}

module.exports = app
