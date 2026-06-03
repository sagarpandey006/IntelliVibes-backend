const mongoose = require("mongoose");

const InternshipSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    company: {
      type: String,
      required: true,
      trim: true,
    },

    location: {
      type: String,
      required: true,
    },

    coordinates: {
      lat: Number,
      lng: Number,
    },

    stipend: {
      type: String,
      default: "Not Disclosed",
    },

    duration: {
      type: String,
    },

    applyLink: {
      type: String,
      required: true,
    },

    platform: {
      type: String, // LinkedIn, Internshala, Cuvette, etc.
      required: true,
    },

    description: {
      type: String,
    },

    analysis: {
      trustScore: Number,
      status: {
        type: String,
        enum: ["Safe", "Suspicious", "Scam"],
      },
      reason: String,
    },

    skills: [
      {
        type: String,
      },
    ],

    approved: {
      type: Boolean,
      default: false, // IMPORTANT: Admin approval required
    },

    status: {
      type: String,
      enum: ["active", "expired"],
      default: "active",
    },

    postedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Internship", InternshipSchema);
