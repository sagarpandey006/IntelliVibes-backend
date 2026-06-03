const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { SECRET } = require("../../config/index");

const Admin = require("../../models/Admin/Admin.model");

router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).send({
        status: 400,
        message: "Name, email and password are required",
      });
    }

    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
      return res.status(409).send({
        status: 409,
        message: "Admin already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const admin = new Admin({
      name,
      email,
      password: hashedPassword,
      status: "active",
    });

    await admin.save();

    return res.status(201).send({
      status: 201,
      message: "Admin registered successfully",
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        status: admin.status,
      },
    });
  } catch (err) {
    return res.status(500).send({
      status: 500,
      message: "Server error",
      error: err.message,
    });
  }
});


router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).send({
        status: 400,
        message: "Email and password are required",
      });
    }

    const admin = await Admin.findOne({ email });
    if (!admin) {
      return res.status(404).send({
        status: 404,
        message: "Admin not found",
      });
    }

    if (admin.status !== "active") {
      return res.status(403).send({
        status: 403,
        message: "Admin account is not active",
      });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(401).send({
        status: 401,
        message: "Invalid password",
      });
    }

    const token = jwt.sign(
      { adminId: admin._id },
      SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).send({
      status: 200,
      message: "Login successful",
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        status: admin.status,
      },
    });
  } catch (err) {
    return res.status(500).send({
      status: 500,
      message: "Server error",
      error: err.message,
    });
  }
});

module.exports = router;
