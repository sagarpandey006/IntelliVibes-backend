// const puppeteer = require("puppeteer");
// const Internship = require("../models/Internship/Internship.model");

// const scrapeWellfound = async () => {
//   let browser;

//   try {
//     console.log("Opening Wellfound...");

//     browser = await puppeteer.launch({
//       headless: true, // change to false if debugging
//       args: [
//         "--no-sandbox",
//         "--disable-setuid-sandbox",
//         "--disable-blink-features=AutomationControlled",
//       ],
//     });

//     const page = await browser.newPage();

//     // Reduce bot detection
//     await page.evaluateOnNewDocument(() => {
//       Object.defineProperty(navigator, "webdriver", {
//         get: () => false,
//       });
//     });

//     await page.setUserAgent(
//       "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
//     );

//     await page.goto(
//       "https://wellfound.com/jobs?role=intern",
//       { waitUntil: "networkidle2" }
//     );

//     // Wait for React render
//     await new Promise(resolve => setTimeout(resolve, 6000));

//     // Scroll to trigger lazy loading
//     await autoScroll(page);

//     // Extract job links safely
//     const jobs = await page.evaluate(() => {
//       const data = [];

//       const links = document.querySelectorAll("a[href*='/jobs/']");

//       links.forEach((link, index) => {
//         if (index < 25) {
//           const title = link.innerText?.trim();
//           const applyLink = link.href;

//           if (title && applyLink) {
//             data.push({
//               title,
//               company: "Wellfound",
//               location: "Not Mentioned",
//               applyLink,
//             });
//           }
//         }
//       });

//       return data;
//     });

//     console.log("Wellfound Jobs Found:", jobs.length);

//     let newCount = 0;

//     for (let job of jobs) {
//       const exists = await Internship.findOne({
//         applyLink: job.applyLink,
//       });

//       if (!exists) {
//         await Internship.create({
//           title: job.title,
//           company: job.company || "Wellfound",
//           location: job.location || "Not Mentioned",
//           stipend: "Not Disclosed",
//           applyLink: job.applyLink,
//           platform: "Wellfound",
//           approved: false,
//         });

//         newCount++;
//       }
//     }

//     console.log("Wellfound New Jobs:", newCount);
//     console.log("✅ Wellfound scraping completed");

//   } catch (err) {
//     console.error("❌ Wellfound Error:", err.message);
//   } finally {
//     if (browser) await browser.close();
//   }
// };


// // 🔥 Auto Scroll Helper
// const autoScroll = async (page) => {
//   await page.evaluate(async () => {
//     await new Promise((resolve) => {
//       let totalHeight = 0;
//       const distance = 400;

//       const timer = setInterval(() => {
//         window.scrollBy(0, distance);
//         totalHeight += distance;

//         if (totalHeight >= document.body.scrollHeight - window.innerHeight) {
//           clearInterval(timer);
//           resolve();
//         }
//       }, 500);
//     });
//   });
// };

// module.exports = scrapeWellfound;

const puppeteer = require("puppeteer");

const scrapeWellfound = async () => {
  let browser;

  try {
    browser = await puppeteer.launch({
      headless: false,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();

    page.on("response", async (response) => {
      const url = response.url();

      if (url.includes("graphql")) {
        console.log("GraphQL URL:", url);

        try {
          const data = await response.json();
          console.log("GraphQL Response Keys:", Object.keys(data));
        } catch (err) {}
      }
    });

    await page.goto(
      "https://wellfound.com/jobs?role=intern",
      { waitUntil: "networkidle2" }
    );

    await new Promise(resolve => setTimeout(resolve, 10000));

  } catch (err) {
    console.error("Error:", err.message);
  } finally {
    if (browser) await browser.close();
  }
};

module.exports = scrapeWellfound;
