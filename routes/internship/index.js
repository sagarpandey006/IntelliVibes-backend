const express = require("express");
const router = express.Router();
const getCoordinates = require("../../utils/geocode");
const Internship = require("../../models/Internship/Internship.model");
const mongoose = require("mongoose")


// router.post("/create", async (req, res) => {
//   try {
//     const internship = new Internship(req.body);
//     await internship.save();

//     return res.status(201).send({
//       status: 201,
//       message: "Internship created successfully",
//       data: internship,
//     });
//   } catch (err) {
//     return res.status(500).send({
//       status: 500,
//       message: "Server error",
//       error: err.message,
//     });
//   }
// });

router.post("/create", async (req, res) => {
  try {
    const { location } = req.body;

    let coordinates = null;

    if (location) {
      const coords = await getCoordinates(location);

      if (coords) {
        coordinates = coords;
      } else {
        coordinates = { lat: 0, lng: 0 }; 
      }
    }

    const internship = new Internship({
      ...req.body,
      coordinates,
    });

    await internship.save();

    return res.status(201).send({
      status: 201,
      message: "Internship created successfully",
      data: internship,
    });
  } catch (err) {
    return res.status(500).send({
      status: 500,
      message: "Server error",
      error: err.message,
    });
  }
});

router.get("/", async (req, res) => {
  try {
    const { location, platform, search } = req.query;

     let filter = { approved: false, status: "active" };
    // let filter = { approved: true, status: "active" };

    if (location) filter.location = location;
    if (platform) filter.platform = platform;

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { company: { $regex: search, $options: "i" } },
      ];
    }

    const internships = await Internship.find(filter).sort({
      createdAt: -1,
    });

    return res.status(200).send({
      status: 200,
      total: internships.length,
      data: internships,
    });
  } catch (err) {
    return res.status(500).send({
      status: 500,
      message: "Server error",
      error: err.message,
    });
  }
});


router.put("/approve/:id", async (req, res) => {
  try {
    const internship = await Internship.findByIdAndUpdate(
      req.params.id,
      { approved: true },
      { new: true }
    );

    return res.status(200).send({
      status: 200,
      message: "Internship approved",
      data: internship,
    });
  } catch (err) {
    return res.status(500).send({
      status: 500,
      message: "Server error",
      error: err.message,
    });
  }
});


router.get("/admin/all", async (req, res) => {
  try {
    const internships = await Internship.find().sort({
      createdAt: -1,
    });

    return res.status(200).send({
      status: 200,
      total: internships.length,
      data: internships,
    });
  } catch (err) {
    return res.status(500).send({
      status: 500,
      message: "Server error",
      error: err.message,
    });
  }
});

router.get("/map", async (req, res) => {
  try {
    const data = await Internship.find({
      // approved: true,
      approved : false,
      status: "active",
      "coordinates.lat": { $ne: null },
    });

    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || id.length !== 24) {
      return res.status(400).send({
        status: 400,
        message: "Invalid internship ID format",
      });
    }

    const internship = await Internship.findById(id);

    if (!internship) {
      return res.status(404).send({
        status: 404,
        message: "Internship not found",
      });
    }

    return res.status(200).send({
      status: 200,
      message: "Internship fetched successfully",
      data: internship,
    });

  } catch (err) {
    return res.status(500).send({
      status: 500,
      message: "Server error",
      error: err.message,
    });
  }
});

router.delete("/delete/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).send({
        status: 400,
        message: "Invalid Internship ID",
      });
    }

    const internship = await Internship.findByIdAndDelete(id);

    if (!internship) {
      return res.status(404).send({
        status: 404,
        message: "Internship not found",
      });
    }

    return res.status(200).send({
      status: 200,
      message: "Internship deleted successfully",
      data: internship,
    });

  } catch (error) {
    return res.status(500).send({
      status: 500,
      message: "Server error",
      error: error.message,
    });
  }
});



module.exports = router;  