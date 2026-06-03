const express = require("express");
const router = express.Router();
const {signUpUser, companySignup} = require("./signup");
const loginUser = require("./login");
const me = require("./me/index");
const getUser = require("./get-users");
const updateUser = require("./updateUser");
const getUserById = require("./UserGet");
const verifyOtp = require("./otp");
const forgotPassword = require("./forgot-password");
const resetPassword = require("./reset-password");


// ROUTES * /api/auth/
router.post("/login", loginUser);
router.post("/register", signUpUser);
router.post("/company-register", companySignup);
router.post("/verify-otp", verifyOtp);     
router.get("/me", me)
router.get("/getUser", getUser);
router.put("/updateUser/:id", updateUser);
router.get("/getUser/:id", getUserById);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);
// router.post("/", checkPassword);

module.exports = router;
