const express = require("express");
const router = express.Router();
const auth = require("./auth");
const adminAuth = require("./admin-auth/index")
const internship = require("./internship");
const Users = require('./users');
const analyze = require("./analyze");
const elevenLabs = require("./elevenLabs");
const urlAnalyze = require("./analyze");

// AUTH Routes * /api/auth/*
router.use("/auth", auth);
// router.use("/admin-auth", adminAuth);
router.use("/internships", internship);
router.use("/users", Users);
router.use("/analyze", analyze);
router.use("/elevenlabs", elevenLabs);
router.use("/url-analyze", urlAnalyze);


module.exports = router;