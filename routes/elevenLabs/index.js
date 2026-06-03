const express = require("express");
const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");

const router = express.Router();

function getElevenLabsClient() {
  const apiKey = process.env.ELEVENLABS_API_KEY;

  if (!apiKey) {
    return null;
  }

  return new ElevenLabsClient({ apiKey });
}

function readRequestBody(req) {
  if (req.body && typeof req.body === "object") {
    return req.body;
  }

  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch (error) {
      return {};
    }
  }

  return {};
}

function getStringValue(value) {
  return typeof value === "string" ? value.trim() : "";
}

function readRawBody(req) {
  return new Promise((resolve) => {
    if (!req || req.readableEnded || req.complete) {
      return resolve("");
    }

    const chunks = [];

    req.on("data", (chunk) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });

    req.on("end", () => {
      resolve(Buffer.concat(chunks).toString("utf8"));
    });

    req.on("error", () => {
      resolve("");
    });
  });
}

function readTextFromBody(body, req) {
  const directCandidates = [
    body.text,
    body.message,
    body.prompt,
    body.input,
    body.query,
  ];

  for (const candidate of directCandidates) {
    const cleaned = getStringValue(candidate);
    if (cleaned) {
      return cleaned;
    }
  }

  if (body.data && typeof body.data === "object") {
    const nestedCandidates = [
      body.data.text,
      body.data.message,
      body.data.prompt,
      body.data.input,
      body.data.query,
    ];

    for (const candidate of nestedCandidates) {
      const cleaned = getStringValue(candidate);
      if (cleaned) {
        return cleaned;
      }
    }
  }

  return getStringValue(req.query && req.query.text);
}

function applyAudioHeaders(res) {
  res.setHeader("Content-Type", "audio/mpeg");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Transfer-Encoding", "chunked");
}

async function streamAudioToResponse(audioStream, res) {
  if (!audioStream || typeof audioStream.getReader !== "function") {
    throw new Error("Invalid ElevenLabs stream response");
  }

  const reader = audioStream.getReader();

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }

      if (value && !res.writableEnded) {
        res.write(Buffer.from(value));
      }
    }
  } finally {
    reader.releaseLock();
  }

  if (!res.writableEnded) {
    res.end();
  }
}

router.get("/health", (req, res) => {
  const hasApiKey = Boolean(process.env.ELEVENLABS_API_KEY);

  return res.status(hasApiKey ? 200 : 503).json({
    status: hasApiKey ? 200 : 503,
    ok: hasApiKey,
    message: hasApiKey
      ? "ElevenLabs is configured"
      : "Missing ELEVENLABS_API_KEY",
  });
});

router.post("/stream", async (req, res) => {
  try {
    const client = getElevenLabsClient();

    if (!client) {
      return res.status(500).json({
        status: 500,
        message: "Missing ELEVENLABS_API_KEY",
      });
    }

    let body = readRequestBody(req);
    let text = readTextFromBody(body, req);

    if (!text) {
      const rawBody = await readRawBody(req);

      if (rawBody) {
        body = readRequestBody({ body: rawBody });
        text = readTextFromBody(body, req) || rawBody.trim();
      }
    }
    const voiceId =
      typeof body.voiceId === "string" && body.voiceId.trim()
        ? body.voiceId.trim()
        : process.env.ELEVENLABS_VOICE_ID || "JBFqnCBsd6RMkjVDRZzb";

    if (!text) {
      return res.status(400).json({
        status: 400,
        message: "text is required",
        acceptedFields: [
          "text",
          "message",
          "prompt",
          "input",
          "query",
          "data.text",
        ],
        receivedKeys: Object.keys(body),
        hint: "Send JSON body with Content-Type: application/json",
      });
    }

    applyAudioHeaders(res);

    const audio = await client.textToSpeech.stream(voiceId, {
      text,
      modelId: body.modelId || "eleven_v3",
      outputFormat: body.outputFormat || "mp3_44100_128",
    });

    await streamAudioToResponse(audio, res);
  } catch (error) {
    console.error("ElevenLabs stream failed:", error);

    if (!res.headersSent) {
      return res.status(500).json({
        status: 500,
        message: "Failed to stream audio",
      });
    }

    if (!res.writableEnded) {
      res.end();
    }
  }
});

module.exports = router;
