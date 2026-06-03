// const puppeteer = require("puppeteer");
// const Internship = require("../models/Internship/Internship.model");

// const scrapeInternshala = async () => {
//   let browser;

//   try {
//     browser = await puppeteer.launch({
//       headless: false, // keep false for testing
//       args: [
//         "--no-sandbox",
//         "--disable-setuid-sandbox",
//         "--disable-blink-features=AutomationControlled",
//       ],
//     });

//     const page = await browser.newPage();

//     // Remove webdriver flag
//     await page.evaluateOnNewDocument(() => {
//       Object.defineProperty(navigator, "webdriver", {
//         get: () => false,
//       });
//     });

//     await page.setUserAgent(
//       "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36"
//     );

//     console.log("Opening Internshala...");
//     await page.goto(
//       "https://internshala.com/internships/work-from-home-internships/",
//       { waitUntil: "domcontentloaded" }
//     );

//     // Wait manually instead of waitForSelector
//     await new Promise(resolve => setTimeout(resolve, 5000));

//     const jobs = await page.$$eval(".individual_internship", cards =>
//       cards.slice(0, 10).map(card => {
//         const title =
//           card.querySelector(".job-title-href")?.innerText?.trim();
//         const company =
//           card.querySelector(".company-name")?.innerText?.trim();
//         const location =
//           card.querySelector(".locations span")?.innerText?.trim();
//         const stipend =
//           card.querySelector(".stipend")?.innerText?.trim();

//         const linkElement = card.querySelector(".job-title-href");
//         const link = linkElement
//           ? "https://internshala.com" + linkElement.getAttribute("href")
//           : null;

//         return { title, company, location, stipend, applyLink: link };
//       })
//     );

//     console.log("Scraped Jobs:", jobs.length);

//     let newCount = 0;

//     // for (let job of jobs) {
//     //   if (!job.title || !job.company || !job.location || !job.applyLink)
//     //     continue;

//     //   const exists = await Internship.findOne({
//     //     applyLink: job.applyLink,
//     //   });

//     //   if (!exists) {
//     //     await Internship.create({
//     //       ...job,
//     //       platform: "Internshala",
//     //       approved: false,
//     //     });
//     //     newCount++;
//     //   }
//     // }

//     for (let job of jobs) {
//   if (!job.title || !job.company || !job.location || !job.applyLink)
//     continue;

//   const exists = await Internship.findOne({
//     applyLink: job.applyLink,
//   });

//   if (exists) continue;

//   // 🔥 STEP 2: OPEN DETAIL PAGE
//   const detailPage = await browser.newPage();

//   await detailPage.goto(job.applyLink, {
//     waitUntil: "domcontentloaded",
//   });

//   // Wait for content
//   await new Promise(resolve => setTimeout(resolve, 3000));

//   // 🔥 STEP 3: EXTRACT DESCRIPTION
//   let description = "";

//   try {
//     description = await detailPage.$eval(
//       ".internship_details",
//       el => el.innerText.trim()
//     );
//   } catch (err) {
//     console.log("❌ Description not found for:", job.title);
//   }

//   await detailPage.close();

//   // 🔥 STEP 4: SAVE WITH DESCRIPTION
//   await Internship.create({
//     ...job,
//     description,
//     platform: "Internshala",
//     approved: false,
//   });
// }
//     console.log("New Jobs Added:", newCount);
//     console.log("✅ Internshala scraping completed");

//   } catch (err) {
//     console.error("❌ Internshala Scraper Error:", err.message);
//   } finally {
//     if (browser) await browser.close();
//   }
// };

// module.exports = scrapeInternshala;

const puppeteer = require("puppeteer");
const Internship = require("../models/Internship/Internship.model");

// ─── Helpers ────────────────────────────────────────────────────────────────

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const randomDelay = (min = 1500, max = 3500) =>
  sleep(Math.floor(Math.random() * (max - min) + min));

/** Safe inner-text extractor — returns "" on miss, never throws */
const safeText = (el, selector) =>
  el.querySelector(selector)?.innerText?.trim() ?? "";

/** Retry a puppeteer page action up to `attempts` times */
const withRetry = async (fn, attempts = 3, delayMs = 2000) => {
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      if (i === attempts - 1) throw err;
      console.warn(`  ↩ Retry ${i + 1}/${attempts - 1}: ${err.message}`);
      await sleep(delayMs);
    }
  }
};

// ─── Anti-detection setup ────────────────────────────────────────────────────

const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
];

const randomUA = () => USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];

const applyStealthToPage = async (page) => {
  const ua = randomUA();
  await page.setUserAgent(ua);
  await page.setExtraHTTPHeaders({
    "Accept-Language": "en-US,en;q=0.9",
    "Accept-Encoding": "gzip, deflate, br",
    Accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  });
  await page.evaluateOnNewDocument(() => {
    // Hide webdriver
    Object.defineProperty(navigator, "webdriver", { get: () => false });
    // Spoof plugins length
    Object.defineProperty(navigator, "plugins", { get: () => [1, 2, 3] });
    // Spoof languages
    Object.defineProperty(navigator, "languages", {
      get: () => ["en-US", "en"],
    });
    // Override chrome runtime
    window.chrome = { runtime: {} };
    // Patch permissions
    const origQuery = window.navigator.permissions?.query?.bind(
      navigator.permissions
    );
    if (origQuery) {
      navigator.permissions.query = (params) =>
        params.name === "notifications"
          ? Promise.resolve({ state: Notification.permission })
          : origQuery(params);
    }
  });
};

// ─── Listing-page scraper ────────────────────────────────────────────────────

const scrapeListingPage = async (page) => {
  // Multiple fallback selector sets — Internshala changes class names often
  return page.$$eval(".individual_internship", (cards) =>
    cards.map((card) => {
      const safeText = (el, sel) =>
        el.querySelector(sel)?.innerText?.trim() ?? "";

      // Title: try multiple selectors
      const title =
        safeText(card, ".job-title-href") ||
        safeText(card, ".profile") ||
        safeText(card, "h3 a") ||
        safeText(card, ".heading_4_5 a");

      // Company
      const company =
        safeText(card, ".company-name") ||
        safeText(card, ".company_name") ||
        safeText(card, ".heading_6");

      // Location — join all spans (some show multiple cities)
      const locationEls = card.querySelectorAll(".locations span");
      const location =
        [...locationEls].map((s) => s.innerText.trim()).join(", ") ||
        safeText(card, ".location_link") ||
        "Work From Home";

      // Stipend
      const stipend =
        safeText(card, ".stipend") ||
        safeText(card, ".stipend_container") ||
        "Not specified";

      // Duration
      const duration =
        safeText(card, ".internship-other-details-container .item_body") ||
        safeText(card, ".other-details span:first-child") ||
        "";

      // Posted date
      const postedOn =
        safeText(card, ".status-container .status-info") ||
        safeText(card, ".posted-internship-duration") ||
        "";

      // Apply link — prefer data-href attr too
      const linkEl =
        card.querySelector(".job-title-href") ||
        card.querySelector("h3 a") ||
        card.querySelector(".heading_4_5 a");

      const href =
        linkEl?.getAttribute("href") ||
        card.getAttribute("data-href") ||
        null;

      const applyLink = href
        ? href.startsWith("http")
          ? href
          : "https://internshala.com" + href
        : null;

      return { title, company, location, stipend, duration, postedOn, applyLink };
    })
  );
};

// ─── Detail-page scraper ─────────────────────────────────────────────────────

const scrapeDetailPage = async (browser, url) => {
  const detailPage = await browser.newPage();
  await applyStealthToPage(detailPage);

  try {
    await withRetry(() =>
      detailPage.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 })
    );

    // Give JS time to render dynamic content
    await sleep(2500);

    const details = await detailPage.evaluate(() => {
      const safeText = (sel) =>
        document.querySelector(sel)?.innerText?.trim() ?? "";

      // Description — try multiple containers
      const description =
        safeText(".internship_details") ||
        safeText("#internship_meta_container") ||
        safeText(".about-the-internship") ||
        safeText(".detail-container") ||
        "";

      // Skills required
      const skillEls = document.querySelectorAll(
        ".round_tabs span, .skills-container span, #skills_container span"
      );
      const skills = [...skillEls].map((s) => s.innerText.trim()).filter(Boolean);

      // Number of openings
      const openings =
        safeText(".applications_message") ||
        safeText(".openings-and-applications span") ||
        "";

      // Start date
      const startDate =
        safeText(".start-date-container .item_body") ||
        safeText(".internship-other-details-container .item_body") ||
        "";

      // Who can apply
      const whoCanApply =
        safeText(".who-can-apply .internship-heading-container + div") ||
        safeText("#who-can-apply") ||
        "";

      return { description, skills, openings, startDate, whoCanApply };
    });

    return details;
  } catch (err) {
    console.warn(`  ⚠ Detail page failed (${url}): ${err.message}`);
    return { description: "", skills: [], openings: "", startDate: "", whoCanApply: "" };
  } finally {
    await detailPage.close();
  }
};

// ─── Main scraper ─────────────────────────────────────────────────────────────

const scrapeInternshala = async ({
  maxJobs = 20,
  headless = true,
  url = "https://internshala.com/internships/work-from-home-internships/",
} = {}) => {
  let browser;

  try {
    console.log("🚀 Launching browser...");
    browser = await puppeteer.launch({
      headless,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-blink-features=AutomationControlled",
        "--disable-features=IsolateOrigins,site-per-process",
        "--window-size=1366,768",
      ],
      defaultViewport: { width: 1366, height: 768 },
    });

    const page = await browser.newPage();
    await applyStealthToPage(page);

    // Block heavy assets to speed up loading
    await page.setRequestInterception(true);
    page.on("request", (req) => {
      const type = req.resourceType();
      if (["image", "font", "media"].includes(type)) {
        req.abort();
      } else {
        req.continue();
      }
    });

    console.log(`🌐 Navigating to: ${url}`);
    await withRetry(() =>
      page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 })
    );

    // Wait for internship cards to appear
    console.log("⏳ Waiting for internship cards...");
    try {
      await page.waitForSelector(".individual_internship", { timeout: 15000 });
    } catch {
      console.warn(
        "⚠ Selector '.individual_internship' timed out — trying fallback..."
      );
      // Internshala sometimes loads via XHR; wait a bit more
      await sleep(6000);
    }

    // Scroll down to trigger lazy-loading
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await sleep(1500);

    console.log("📋 Scraping listing page...");
    let jobs = await scrapeListingPage(page);

    // Filter out completely empty cards
    jobs = jobs.filter((j) => j.title && j.applyLink);
    jobs = jobs.slice(0, maxJobs);

    console.log(`✅ Found ${jobs.length} valid listings`);

    if (jobs.length === 0) {
      console.error("❌ No jobs found. Selectors may have changed.");
      // Dump page HTML for debugging
      const html = await page.content();
      require("fs").writeFileSync("debug_listing.html", html);
      console.log("💾 Saved debug_listing.html for inspection.");
      return;
    }

    let newCount = 0;
    let skippedCount = 0;

    for (let i = 0; i < jobs.length; i++) {
      const job = jobs[i];
      console.log(`\n[${i + 1}/${jobs.length}] Processing: ${job.title} @ ${job.company}`);

      // Skip if already in DB
      const exists = await Internship.findOne({ applyLink: job.applyLink });
      if (exists) {
        console.log("  ⏭ Already exists, skipping.");
        skippedCount++;
        continue;
      }

      // Polite delay between detail page requests
      await randomDelay(1200, 2800);

      // Scrape the detail page
      console.log("  🔍 Fetching detail page...");
      const details = await scrapeDetailPage(browser, job.applyLink);

      // Save to DB
      await Internship.create({
        title: job.title,
        company: job.company,
        location: job.location,
        stipend: job.stipend,
        duration: job.duration,
        postedOn: job.postedOn,
        applyLink: job.applyLink,
        description: details.description,
        skills: details.skills,
        openings: details.openings,
        startDate: details.startDate,
        whoCanApply: details.whoCanApply,
        platform: "Internshala",
        approved: false,
      });

      newCount++;
      console.log(`  ✅ Saved! (${newCount} new so far)`);
    }

    console.log(`\n📊 Summary:`);
    console.log(`   Total found   : ${jobs.length}`);
    console.log(`   New saved     : ${newCount}`);
    console.log(`   Skipped (dup) : ${skippedCount}`);
    console.log("🏁 Internshala scraping completed");
  } catch (err) {
    console.error("❌ Internshala Scraper Error:", err.message);
    console.error(err.stack);
  } finally {
    if (browser) {
      await browser.close();
      console.log("🛑 Browser closed.");
    }
  }
};

module.exports = scrapeInternshala;