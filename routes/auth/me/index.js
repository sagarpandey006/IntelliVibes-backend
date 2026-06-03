const jwt = require("jsonwebtoken");
const { SECRET } = require("../../../config");
const User = require("../../../models/user/index"); 

const getUserDetails = async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).send({ status: 401, message: "Authorization token missing or invalid" });
    }

    const token = authHeader.split(" ")[1];
    
    let decoded;
    try {
      decoded = jwt.verify(token, SECRET);
    } catch (err) {
      return res.status(401).send({ status: 401, message: "Invalid or expired token" });
    }

    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return res.status(404).send({ status: 404, message: "User not found" });
    }

    return res.status(200).send({
      status: 200,
      message: "User details fetched successfully",
      user,
    });
  } catch (err) {
    console.error("Error in /auth/me:", err);
    return res.status(500).send({ status: 500, message: "Server error" });
  }
};

module.exports = getUserDetails;
