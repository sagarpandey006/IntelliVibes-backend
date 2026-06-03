import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import 'dotenv/config';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

async function main() {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    console.error(
      'Missing ELEVENLABS_API_KEY. Add it to your .env file or export it in your shell.'
    );
    process.exit(1);
  }

  const text =
    process.argv.slice(2).join(' ') ||
    'उसने एक मशीन बनाई जो भविष्य बता सकती थी—लॉटरी के नंबर सही निकले, शेयर मार्केट भी बिल्कुल वैसा ही चला जैसा उसने देखा था, लेकिन जब उसने अपनी ही ज़िंदगी का भविष्य जानना चाहा तो स्क्रीन खाली रही; वह हल्का सा हंसा, मानो कोई गड़बड़ हो, तभी मशीन अचानक चालू हुई और उस पर सिर्फ एक शब्द उभरा—“कल।”';
  const voiceId = process.env.ELEVENLABS_VOICE_ID || 'JBFqnCBsd6RMkjVDRZzb';

  const elevenlabs = new ElevenLabsClient({ apiKey });
  const audio = await elevenlabs.textToSpeech.convert(voiceId, {
    text,
    modelId: 'eleven_v3',
    outputFormat: 'mp3_44100_128',
  });

  const outputDir = path.resolve(process.cwd(), 'tmp', 'tts-output');
  await mkdir(outputDir, { recursive: true });

  const timestamp = new Date().toISOString().replace(/[.:]/g, '-');
  const outputFile = path.join(outputDir, `elevenlabs-${timestamp}.mp3`);

  const reader = audio.getReader();
  const chunks: Buffer[] = [];

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    if (value) {
      chunks.push(Buffer.from(value));
    }
  }

  await writeFile(outputFile, Buffer.concat(chunks));
  console.log(`Audio saved to: ${outputFile}`);
}

main().catch((error) => {
  console.error('ElevenLabs text-to-speech failed:', error);
  process.exit(1);
});

