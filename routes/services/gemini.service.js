const { GoogleGenerativeAI } = require("@google/generative-ai");
const config = require('../../config/index')

const analyzeInternship = async (description) => {
  try {
    if (!description || description.trim().length < 20) {
      return {
        trustScore: 40,
        status: "Suspicious",
        reason: "Description too short or missing",
      };
    }

    const genAI = new GoogleGenerativeAI(config.GEMINI_API_KEY);

    const model = genAI.getGenerativeModel({
      model: "gemini-3-flash-preview", 
    });

    const prompt = `
You are a strict JSON API.

Return ONLY valid JSON. No explanation, no markdown.

Format:
{
  "trustScore": number (0-100),
  "status": "Safe" | "Suspicious" | "Scam",
  "reason": "short explanation"
}

Analyze this internship:

${description}
`;

    const result = await model.generateContent(prompt);

    const text = result?.response?.text()?.trim();

    console.log("🧠 GEMINI RAW RESPONSE:\n", text);

    if (!text) {
      throw new Error("Empty response from Gemini");
    }

    const jsonMatch = text.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      throw new Error("No JSON found in response");
    }

    const parsed = JSON.parse(jsonMatch[0]);

    return {
      trustScore: parsed.trustScore ?? 50,
      status: parsed.status ?? "Suspicious",
      reason: parsed.reason ?? "No reason provided",
    };

  } catch (err) {
    console.error("❌ Gemini Error:", err.message);

    return {
      trustScore: 50,
      status: "Suspicious",
      reason: "",
    };
  }
};

module.exports = analyzeInternship;