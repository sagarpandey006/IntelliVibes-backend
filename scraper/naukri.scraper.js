const axios = require("axios");
const Internship = require("../models/Internship/Internship.model");

const scrapeNaukri = async () => {
  try {
    console.log("Fetching Naukri internships via API...");

    const response = await axios.get(
      "https://www.naukri.com/jobapi/v3/search",
      {
        params: {
          keyword: "internship",
          pageNo: 1,
          noOfResults: 20,
          searchType: "adv",
          location: "",
        },
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
          Accept: "application/json, text/plain, */*",
          appid: "109",
          systemid: "109",
          "cache-control": "no-cache",
          Referer: "https://www.naukri.com/internship-jobs",
        },
      }
    );

    const jobs =
      response.data?.jobDetails ||
      response.data?.jobDetails?.jobDetails ||
      [];

    console.log("Naukri API Jobs Found:", jobs.length);

    let newCount = 0;

    for (let job of jobs) {
      const title = job.title;
      const company = job.companyName;
      const location =
        job.location || "Not Mentioned";

      const applyLink =
        "https://www.naukri.com" + job.jdURL;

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
          platform: "Naukri",
          approved: false,
        });

        newCount++;
      }
    }

    console.log("Naukri New Jobs Added:", newCount);
    console.log("✅ Naukri scraping completed");

  } catch (err) {
    console.error(
      "❌ Naukri Scraper Error:",
      err.response?.status,
      err.message
    );
  }
};

module.exports = scrapeNaukri;