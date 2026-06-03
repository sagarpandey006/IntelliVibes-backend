// const puppeteer = require("puppeteer");
// const Internship = require("../models/Internship/Internship.model");

// const scrapeFreshersworld = async () => {
//   let browser;

//   try {
//     console.log("Opening Freshersworld...");

//     browser = await puppeteer.launch({
//       headless: true,
//       args: ["--no-sandbox", "--disable-setuid-sandbox"],
//     });

//     const page = await browser.newPage();

//     await page.goto(
//       "https://www.freshersworld.com/internship-jobs",
//       { waitUntil: "networkidle2" }
//     );

//     await new Promise(resolve => setTimeout(resolve, 5000));

//     const jobs = await page.evaluate(() => {
//       const data = [];

//       const cards = document.querySelectorAll(
//         ".job-container"
//       );

//       cards.forEach((card, index) => {
//         if (index < 15) {
//           const title =
//             card.querySelector("h3")?.innerText?.trim();

//           const company =
//             card.querySelector(".company-name")?.innerText?.trim();

//           const location =
//             card.querySelector(".location")?.innerText?.trim();

//           const linkElement =
//             card.querySelector("a");

//           const link = linkElement
//             ? linkElement.href
//             : null;

//           if (title && link) {
//             data.push({
//               title,
//               company,
//               location,
//               applyLink: link,
//             });
//           }
//         }
//       });

//       return data;
//     });

//     console.log("Freshersworld Jobs Found:", jobs.length);

//     let newCount = 0;

//     for (let job of jobs) {
//       const exists = await Internship.findOne({
//         applyLink: job.applyLink,
//       });

//       if (!exists) {
//         await Internship.create({
//   title: job.title,
//   company: job.company || "Not Mentioned",
//   location: job.location || "Not Mentioned",
//   stipend: "Not Disclosed",
//   applyLink: job.applyLink,
//   platform: "Freshersworld",
//   approved: false,
// });


//         newCount++;
//       }
//     }

//     console.log("Freshersworld New Jobs:", newCount);
//     console.log("✅ Freshersworld scraping completed");

//   } catch (err) {
//     console.error("❌ Freshersworld Error:", err.message);
//   } finally {
//     if (browser) await browser.close();
//   }
// };

// module.exports = scrapeFreshersworld;

const puppeteer = require("puppeteer");
const Internship = require("../models/Internship/Internship.model");

// ─── Helpers ─────────────────────────────────────────────────────────────────

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const randomDelay = (min = 1500, max = 3500) =>
  sleep(Math.floor(Math.random() * (max - min) + min));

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

// ─── Anti-detection ───────────────────────────────────────────────────────────

const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
];

const randomUA = () =>
  USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];

const applyStealthToPage = async (page) => {
  await page.setUserAgent(randomUA());
  await page.setExtraHTTPHeaders({
    "Accept-Language": "en-US,en;q=0.9",
    "Accept-Encoding": "gzip, deflate, br",
    Accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  });
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => false });
    Object.defineProperty(navigator, "plugins", { get: () => [1, 2, 3] });
    Object.defineProperty(navigator, "languages", { get: () => ["en-US", "en"] });
    window.chrome = { runtime: {} };
    const origQuery = window.navigator.permissions?.query?.bind(navigator.permissions);
    if (origQuery) {
      navigator.permissions.query = (params) =>
        params.name === "notifications"
          ? Promise.resolve({ state: Notification.permission })
          : origQuery(params);
    }
  });
};

// ─── Listing page scraper ─────────────────────────────────────────────────────

const scrapeListingPage = async (page) => {
  return page.evaluate(() => {
    const safeText = (el, ...selectors) => {
      for (const sel of selectors) {
        const text = el.querySelector(sel)?.innerText?.trim();
        if (text) return text;
      }
      return "";
    };

    const safeHref = (el, ...selectors) => {
      for (const sel of selectors) {
        const href = el.querySelector(sel)?.href;
        if (href) return href;
      }
      return null;
    };

    const cardSelectors = [
      ".job-container", ".internship-container", ".job-listing",
      ".job-card", ".listing-card", "article.job", ".job_listing",
      '[class*="job-box"]', '[class*="internship-box"]',
    ];

    let cards = [];
    for (const sel of cardSelectors) {
      const found = document.querySelectorAll(sel);
      if (found.length > 0) { cards = [...found]; break; }
    }

    return cards.map((card) => {
      const title = safeText(card,
        "h1", "h2", "h3", "h4", ".job-title", ".position-title",
        ".title", '[class*="job-title"]', '[class*="title"]', "a[title]"
      ) || card.querySelector("a")?.title?.trim() || "";

      const company = safeText(card,
        ".company-name", ".company_name", ".employer-name", ".org-name",
        '[class*="company"]', '[class*="employer"]', "span.name", ".recruiter-name"
      );

      const locationEls = card.querySelectorAll(
        '.location, .job-location, [class*="location"] span, [class*="city"]'
      );
      const location =
        [...locationEls].map((s) => s.innerText.trim()).filter(Boolean).join(", ") ||
        safeText(card, ".location", ".job-location", '[class*="location"]');

      const stipend = safeText(card,
        ".salary", ".stipend", ".pay", '[class*="salary"]',
        '[class*="stipend"]', ".ctc", ".package"
      );

      const experience = safeText(card,
        ".experience", ".exp", '[class*="experience"]', ".fresher"
      );

      const jobType = safeText(card,
        ".job-type", ".category", '[class*="type"]', ".badge", ".tag", ".label"
      );

      const postedOn = safeText(card,
        ".posted-date", ".date", '[class*="posted"]', ".time-ago", "time", ".freshness"
      );

      const applyLink = safeHref(card,
        "h1 a", "h2 a", "h3 a", "h4 a", ".job-title a", ".title a",
        "a.apply-btn", "a[href*='job']", "a[href*='intern']", "a"
      );

      return { title, company, location, stipend, experience, jobType, postedOn, applyLink };
    });
  });
};

// ─── Detail page scraper — 4-strategy description extraction ─────────────────

const scrapeDetailPage = async (browser, url) => {
  const detailPage = await browser.newPage();
  await applyStealthToPage(detailPage);

  // Don't block images — some sites gate content behind image-load checks
  await detailPage.setRequestInterception(true);
  detailPage.on("request", (req) => {
    if (["font", "media"].includes(req.resourceType())) req.abort();
    else req.continue();
  });

  try {
    await withRetry(() =>
      detailPage.goto(url, { waitUntil: "networkidle2", timeout: 40000 })
    );

    // Give JS time to render dynamic content
    await sleep(4000);

    // Scroll to bottom to trigger lazy-rendered sections
    await detailPage.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await sleep(1500);

    // Click any "Read More" / "View More" buttons to expand collapsed description
    try {
      const expandBtns = await detailPage.$$(
        'button[class*="read-more"], a[class*="read-more"], .show-more, ' +
        '.view-more, [class*="expand"], [class*="see-more"]'
      );
      for (const btn of expandBtns) {
        await btn.click().catch(() => {});
        await sleep(800);
      }
    } catch (_) {}

    const details = await detailPage.evaluate(() => {
      // ── STRATEGY 1: Known specific selectors (most precise) ──────────────────
      const specificSelectors = [
        ".job-description",
        ".description-container",
        ".job-detail-description",
        ".jd-desc",
        "#job-description",
        "#jobDescription",
        ".job_description",
        ".jobdescription",
        '[class*="job-desc"]',
        '[class*="jd-container"]',
        '[class*="description-box"]',
        ".detail-description",
        ".post-description",
        ".vacancy-description",
        ".internship-description",
        ".about-job",
        ".about-internship",
        ".job-info",
        ".job-details-content",
        ".detail-content",
        ".job-role",
        ".roles-responsibilities",
        '[id*="description"]',
        '[id*="jobdetail"]',
        '[class*="detail-wrap"]',
        ".responsibilities",
        ".job-summary",
        ".job-overview",
        ".position-description",
        ".jd-section",
      ];

      for (const sel of specificSelectors) {
        const el = document.querySelector(sel);
        if (el && el.innerText.trim().length > 80) {
          return { description: el.innerText.trim(), strategy: sel };
        }
      }

      // ── STRATEGY 2: Largest meaningful text block on the page ─────────────
      const allBlocks = [...document.querySelectorAll("div, section, article")];
      let best = null;
      let bestLen = 100;

      for (const el of allBlocks) {
        const cls = (el.className || "").toLowerCase();
        const id  = (el.id || "").toLowerCase();

        // Skip navigation, chrome, ads, modals
        const isNoise =
          ["nav", "header", "footer", "sidebar", "menu", "cookie",
           "popup", "modal", "ad-", "advertisement", "breadcrumb",
           "related", "recommended", "banner", "promo"].some(
            (bad) => cls.includes(bad) || id.includes(bad)
          );
        if (isNoise) continue;

        const fullText = el.innerText?.trim() || "";

        if (
          fullText.length > bestLen &&
          fullText.length < 15000 &&
          el.querySelectorAll("div").length < 25 // not a mega-wrapper
        ) {
          best = fullText;
          bestLen = fullText.length;
        }
      }

      if (best) return { description: best, strategy: "largest-block" };

      // ── STRATEGY 3: Combine all <p> tags from main content area ───────────
      const mainContent =
        document.querySelector("main") ||
        document.querySelector('[role="main"]') ||
        document.querySelector(".container") ||
        document.querySelector("#content") ||
        document.body;

      const paragraphs = [...mainContent.querySelectorAll("p")]
        .map((p) => p.innerText.trim())
        .filter((t) => t.length > 40);

      if (paragraphs.length > 0) {
        return { description: paragraphs.join("\n\n"), strategy: "paragraphs" };
      }

      // ── STRATEGY 4: Raw body text (last resort) ────────────────────────────
      return {
        description: document.body.innerText.slice(0, 3000).trim(),
        strategy: "body-fallback",
      };
    });

    console.log(
      `  📄 Description via [${details.strategy}] — ${details.description.length} chars`
    );

    // ── Other detail fields ──────────────────────────────────────────────────
    const extra = await detailPage.evaluate(() => {
      const safeText = (...selectors) => {
        for (const sel of selectors) {
          const text = document.querySelector(sel)?.innerText?.trim();
          if (text) return text;
        }
        return "";
      };

      const skillSelectors = [
        ".skills li", ".skill-tags span", ".tags span",
        '[class*="skill"] li', '[class*="skill"] span',
        ".key-skills li", ".required-skills span",
      ];
      let skills = [];
      for (const sel of skillSelectors) {
        const els = document.querySelectorAll(sel);
        if (els.length) {
          skills = [...els].map((s) => s.innerText.trim()).filter(Boolean);
          break;
        }
      }

      const qualification = safeText(
        ".qualification", ".education",
        '[class*="qualification"]', '[class*="education"]', ".eligibility"
      );

      const lastDate = safeText(
        ".last-date", ".deadline", ".apply-by",
        '[class*="deadline"]', '[class*="last-date"]'
      );

      const openings = safeText(
        ".vacancies", ".openings",
        '[class*="vacanc"]', '[class*="opening"]', ".no-of-positions"
      );

      const category = safeText(
        ".job-category", ".category", ".domain", '[class*="category"]'
      );

      const salaryDetail = safeText(
        ".salary-detail", ".ctc-detail", ".compensation",
        '[class*="salary"]', '[class*="ctc"]'
      );

      const aboutCompany = safeText(
        ".about-company", ".company-about", ".company-description",
        '[class*="about-company"]'
      );

      return { skills, qualification, lastDate, openings, category, salaryDetail, aboutCompany };
    });

    return { description: details.description, ...extra };

  } catch (err) {
    console.warn(`  ⚠ Detail page failed (${url}): ${err.message}`);
    return {
      description: "", skills: [], qualification: "", lastDate: "",
      openings: "", category: "", salaryDetail: "", aboutCompany: "",
    };
  } finally {
    await detailPage.close();
  }
};

// ─── Main scraper ─────────────────────────────────────────────────────────────

const scrapeFreshersworld = async ({
  maxJobs = 20,
  headless = true,
  url = "https://www.freshersworld.com/internship-jobs",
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

    await page.setRequestInterception(true);
    page.on("request", (req) => {
      if (["image", "font", "media"].includes(req.resourceType())) req.abort();
      else req.continue();
    });

    console.log(`🌐 Navigating to: ${url}`);
    await withRetry(() =>
      page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 })
    );

    console.log("⏳ Waiting for job cards...");
    const cardSelectors = [
      ".job-container", ".internship-container", ".job-listing",
      ".job-card", "article.job",
    ];

    let foundSelector = null;
    for (const sel of cardSelectors) {
      try {
        await page.waitForSelector(sel, { timeout: 8000 });
        foundSelector = sel;
        break;
      } catch { /* try next */ }
    }

    if (!foundSelector) {
      console.warn("⚠ No card selector matched — waiting extra 6s...");
      await sleep(6000);
    }

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await sleep(1500);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await sleep(1000);

    console.log("📋 Scraping listing page...");
    let jobs = await scrapeListingPage(page);

    jobs = jobs.filter((j) => j.title && j.applyLink);
    jobs = jobs.slice(0, maxJobs);

    console.log(`✅ Found ${jobs.length} valid listings`);

    if (jobs.length === 0) {
      const html = await page.content();
      require("fs").writeFileSync("debug_freshersworld.html", html);
      console.error("❌ No jobs found. Saved debug_freshersworld.html for inspection.");
      return;
    }

    let newCount = 0;
    let skippedCount = 0;

    for (let i = 0; i < jobs.length; i++) {
      const job = jobs[i];
      console.log(`\n[${i + 1}/${jobs.length}] ${job.title} @ ${job.company || "Unknown"}`);

      const exists = await Internship.findOne({ applyLink: job.applyLink });
      if (exists) {
        console.log("  ⏭ Already exists, skipping.");
        skippedCount++;
        continue;
      }

      await randomDelay(1200, 2800);

      console.log("  🔍 Fetching detail page...");
      const details = await scrapeDetailPage(browser, job.applyLink);

      await Internship.create({
        title: job.title,
        company: job.company || "Not Mentioned",
        location: job.location || "Not Mentioned",
        stipend: details.salaryDetail || job.stipend || "Not Disclosed",
        experience: job.experience || "",
        jobType: job.jobType || "",
        postedOn: job.postedOn || "",
        applyLink: job.applyLink,
        description: details.description || "",
        skills: details.skills || [],
        qualification: details.qualification || "",
        lastDate: details.lastDate || "",
        openings: details.openings || "",
        category: details.category || "",
        aboutCompany: details.aboutCompany || "",
        platform: "Freshersworld",
        approved: false,
      });

      newCount++;
      console.log(`  ✅ Saved! (${newCount} new so far)`);
    }

    console.log(`\n📊 Summary:`);
    console.log(`   Total found   : ${jobs.length}`);
    console.log(`   New saved     : ${newCount}`);
    console.log(`   Skipped (dup) : ${skippedCount}`);
    console.log("🏁 Freshersworld scraping completed");

  } catch (err) {
    console.error("❌ Freshersworld Scraper Error:", err.message);
    console.error(err.stack);
  } finally {
    if (browser) {
      await browser.close();
      console.log("🛑 Browser closed.");
    }
  }
};

module.exports = scrapeFreshersworld;