const cron = require("node-cron");
const scrapeInternshala = require("./internshala.scraper");
const scrapeUnstop = require("./unstop.scraper");
// const scrapeWellfound = require("./wellfound.scraper");
const scrapeFreshersworld = require("./freshersworld.scraper");
// const scrapeNaukri = require("./naukri.scraper");

let isRunning = false;

cron.schedule("* * * * *", async () => {
  if (isRunning) {
    console.log("⏳ Scraper already running, skipping...");
    return;
  }

  try {
    isRunning = true;
    console.log("🔄 Running Daily Internship Scraper...");
    await scrapeInternshala();
    // await scrapeUnstop();
    // await scrapeWellfound();
    await scrapeFreshersworld();
    // await scrapeNaukri();
  } catch (err) {
    console.error("❌ Cron Error:", err.message);
  } finally {
    isRunning = false;
  }
});
