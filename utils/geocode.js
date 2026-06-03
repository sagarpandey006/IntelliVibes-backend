const axios = require("axios");

const getCoordinates = async (location) => {
  try {
    const res = await axios.get(
      `https://api.opencagedata.com/geocode/v1/json?q=${location}&key=3dbcf2b833c5426d859996300b3d5935`
    );

    if (res.data.results.length === 0) return null;

    const { lat, lng } = res.data.results[0].geometry;

    return { lat, lng };
  } catch (error) {
    console.error("Geocoding error:", error.message);
    return null;
  }
};

module.exports = getCoordinates;