const express = require("express");
const bodyParser = require("body-parser");
const mongoose = require("./config/db");
const morgan = require("morgan");
const cors = require("cors");
const routes = require("./routes");
const app = express();


app.use(express.json()); // ye essential hai
app.use(express.json({ limit: "100mb" }));
app.use(express.urlencoded({ limit: "100mb", extended: true }));



app.use(cors({
  origin: [
    "http://localhost:3000",
    "http://localhost:3002",
    "http://localhost:3003",
    "http://65.20.83.115:3000",
    "https://internvibes.live"
  ],
  methods: "GET,POST,PUT,DELETE,PATCH",
  credentials: true,
}));

app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));


// * Database connection
var db = mongoose.connection;
db.on("error", console.error.bind(console, "connection error:"));
db.once("open", function () {
  console.log("db connected!");
});

// * Cors
app.use(cors());

// * Body Parser
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(morgan("short"));

// * Api routes
app.use("/api", routes);

app.get("/", (req, res) => {
  console.log("hello");
  res.send("hello");
});

app.use("*", (req, res) => {
  res.send("Route not found");
});

app.use(cors({
  origin: "*"
}));

let PORT = process.env.PORT || 3001;

app.listen(PORT, () => console.log(`Server is running on PORT ${PORT}`));
// require("./scraper/index");
