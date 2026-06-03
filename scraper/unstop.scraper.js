const axios = require("axios");
const Internship = require("../models/Internship/Internship.model");

const scrapeUnstop = async () => {
  try {
    console.log("Fetching Unstop internships via API...");

    const response = await axios.get(
      "https://unstop.com/api/public/opportunity/search-result",
      {
        params: {
          opportunity: "internships",
          page: 1,
          per_page: 20,
          quickApply: true,
          oppstatus: "open",
        },
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
          Accept: "application/json",
        },
      }
    );

    // 🔥 Correct structure
    const jobs =
      response.data?.data?.data || [];

    console.log("Unstop API Jobs Found:", jobs.length);

    let newCount = 0;

    for (let item of jobs) {
      const title = item.title;
      const company =
        item.organization?.name || "Unstop";

      const location =
        item.location?.city ||
        item.location?.state ||
        "Not Mentioned";

      const applyLink =
        "https://unstop.com/internship/" + item.slug;

      if (!title || !applyLink) continue;

      const exists = await Internship.findOne({
        applyLink,
      });

      if (!exists) {
        await Internship.create({
          title,
          company,
          location,
          stipend: "Not Disclosed",
          applyLink,
          platform: "Unstop",
          approved: false,
        });

        newCount++;
      }
    }

    console.log("Unstop New Jobs Added:", newCount);
    console.log("✅ Unstop scraping completed");

  } catch (err) {
    console.error("❌ Unstop Scraper Error:", err.message);
  }
};

module.exports = scrapeUnstop;
