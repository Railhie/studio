import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Text lang ang sagot (para sa code, gagamitin natin mamaya)
export async function askText(prompt, { temperature = 0.7 } = {}) {
  const res = await callWithRetry({ temperature }, prompt);
  return res.text;
}

// JSON ang sagot, na-parse na
export async function askJSON(prompt, { temperature = 0.9 } = {}) {
  const res = await callWithRetry(
    { temperature, responseMimeType: "application/json" },
    prompt
  );
  const clean = res.text.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}

// Kapag busy o naubos ang free limit, maghihintay at ulit (hanggang 3 beses)
async function callWithRetry(config, prompt) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Walang GEMINI_API_KEY sa .env.local");
  }
  let lastErr;
  for (let i = 0; i < 3; i++) {
    try {
      return await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
       config: { ...config },
      });
    } catch (e) {
      lastErr = e;
      const msg = String(e.message || e);
      const retryable = msg.includes("429") || msg.includes("503") || msg.includes("500");
      if (!retryable) break;
      await sleep(3000 * (i + 1));
    }
  }
  throw lastErr;
}
