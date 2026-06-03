const jwt = require("jsonwebtoken");
const { SECRET } = require("../../config");
const { getDbUserData } = require("../../helpers");

const tokenVerification = async (req, res, next) => {
  try {
    const authHeader = req.headers["authorization"];

    if (!authHeader) {
      return res.status(401).json({
        status: 401,
        message: "No token provided!",
      });
    }

    const token = authHeader.split(" ")[1]; // "Bearer <token>"
    if (!token) {
      return res.status(401).json({
        status: 401,
        message: "Token missing!",
      });
    }

    // ✅ Verify token
    jwt.verify(token, SECRET, async (err, decoded) => {
      if (err) {
        console.error("JWT Verification Error:", err.message);
        return res.status(403).json({
          status: 403,
          message: "Token Unauthorized!",
        });
      }

      // ✅ Debug (optional)
      // console.log("Decoded Token:", decoded);

      // ✅ Fetch user from DB
      const user = await getDbUserData("user", "_id", decoded.id);
      if (!user) {
        return res.status(404).json({
          status: 404,
          message: "User does not exist.",
        });
      }

      // ✅ Attach user to request for route access
      req.user = user;
      next();
    });
  } catch (error) {
    console.error("Token Verification Error:", error);
    return res.status(500).json({
      status: 500,
      message: "Internal Server Error",
    });
  }
};

module.exports = { tokenVerification };
