const express = require("express");
const router = express.Router();
const Internship = require("../../models/Internship/Internship.model");
const analyzeInternship = require("../services/gemini.service");
const analyzeURL = require("../services/urlAnalyzer.service")

// GET /api/analyze/:id
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || id.length !== 24) {
      return res.status(400).json({
        message: "Invalid Internship ID",
      });
    }

    const internship = await Internship.findById(id);

    if (!internship) {
      return res.status(404).json({
        message: "Internship not found",
      });
    }

    // // ✅ Cache check
    // if (internship.analysis) {
    //   return res.json(internship.analysis);
    // }

    if (!internship.description) {
      return res.status(400).json({
        message: "No description available",
      });
    }

    const analysis = await analyzeInternship(internship.description);

    internship.analysis = analysis;
    await internship.save();

    res.json(analysis);

  } catch (err) {
    console.error("❌ Analyze Route Error:", err.message);

    res.status(500).json({
      message: "Analysis failed",
    });
  }
});

// POST /api/url-analyze
router.post("/", async (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({
        message: "URL is required",
      });
    }

    const analysis = await analyzeURL(url);

    res.json(analysis);

  } catch (err) {
    console.error("❌ URL Route Error:", err.message);

    res.status(500).json({
      message: "URL analysis failed",
    });
  }
});

module.exports = router;