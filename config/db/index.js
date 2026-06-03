const mongoose = require("mongoose");
const { DB_USER, DB_PASS, DB_NAME } = require("../");

mongoose.connect(
  // `mongodb+srv://morden:JB4ZaB6%2B%25M@mordenbazaar.syxaflc.mongodb.net/`
  `mongodb+srv://keven3605y:3lBAaYlLnrMGqXNw@cluster0.ld2av.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`
);

module.exports = mongoose;
