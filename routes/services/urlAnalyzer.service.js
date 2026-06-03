const axios = require("axios");
const cheerio = require("cheerio");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const config = require("../../config/index");

const analyzeURL = async (url) => {
  try {
    if (!url) {
      throw new Error("URL is required");
    }

    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        "User-Agent": "Mozilla/5.0",
      },
    });

    const html = response.data;

    const $ = cheerio.load(html);

    const title = $("title").text();
    const metaDesc = $('meta[name="description"]').attr("content") || "";
    const headings = $("h1, h2, h3")
      .map((i, el) => $(el).text())
      .get()
      .join(" ");

    const bodyText = $("body").text().replace(/\s+/g, " ").slice(0, 1500); // limit

    const content = `
Title: ${title}
Description: ${metaDesc}
Headings: ${headings}
Body: ${bodyText}
`;

    console.log("🌐 Extracted Content:", content.slice(0, 300));

    const genAI = new GoogleGenerativeAI(config.GEMINI_API_KEY);

    const model = genAI.getGenerativeModel({
      model: "gemini-3-flash-preview",
    });

//     const prompt = `
// You are a website scam detection AI.

// Return ONLY valid JSON.

// Format:
// {
//   "trustScore": number (0-100),
//   "status": "Safe" | "Suspicious" | "Scam",
//   "reason": "short explanation"
// }

// Analyze this website content:

// ${content}
// `;

const prompt = `
You are a strict fraud detection AI.

If ANY of these are found → mark Suspicious or Scam:
- payment required
- unrealistic salary
- vague job description
- no company info
- urgency pressure
- use historical data too

Be strict. Do NOT assume safety unless clearly legitimate.

Return ONLY JSON:
{
  "trustScore": number,
  "status": "Safe" | "Suspicious" | "Scam",
  "reason": "main issue"
}

Content:
${content}
`;

    const result = await model.generateContent(prompt);

    const text = result?.response?.text()?.trim();

    console.log("🧠 GEMINI RESPONSE:", text);

    if (!text) throw new Error("Empty Gemini response");

    const jsonMatch = text.match(/\{[\s\S]*\}/);

    if (!jsonMatch) throw new Error("Invalid JSON response");

    const parsed = JSON.parse(jsonMatch[0]);

    return {
      trustScore: parsed.trustScore ?? 50,
      status: parsed.status ?? "Suspicious",
      reason: parsed.reason ?? "No reason",
    };
  } catch (err) {
    console.error("❌ URL Analyze Error:", err.message);

    return {
      trustScore: 50,
      status: "Suspicious",
      reason: "Failed to analyze website",
    };
  }
};

module.exports = analyzeURL;
