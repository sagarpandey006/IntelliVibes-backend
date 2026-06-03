const jwt = require("jsonwebtoken");
const Seller = require("../models/seller/seller.model");
const {SECRET} = require("../config/index");

module.exports = async function vendorAuth(req, res, next) {
  try {
    const header = req.headers.authorization;

    if (!header) {
      return res.status(401).json({ message: "No token provided" });
    }

    const token = header.split(" ")[1];
    if (!token) {
      return res.status(401).json({ message: "Invalid token format" });
    }

    const decoded = jwt.verify(token, SECRET);
    const seller = await Seller.findById(decoded.sellerId);

    if (!seller) {
      return res.status(404).json({ message: "Seller not found" });
    }

    req.sellerId = seller._id; 
    req.seller = seller;

    next();
  } catch (err) {
    return res.status(403).json({ message: "Unauthorized", error: err.message });
  }
};

