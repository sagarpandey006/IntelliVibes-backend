// middleware/optionalAuth.js
const jwt = require("jsonwebtoken");
const { SECRET } = require("../../config/index");
const User = require("../../models/user/index");

const optionalAuth = async (req, res, next) => {
  const token = req.headers["authorization"]?.split(" ")[1];
  if (!token) {
    req.user = null; 
    return next();
  }

  try {
    const decoded = jwt.verify(token, SECRET);
    const user = await User.findById(decoded.id);
    req.user = user || null;
    next();
  } catch {
    req.user = null;
    next();
  }
};

module.exports = optionalAuth;
