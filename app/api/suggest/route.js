import fs from "fs";
import path from "path";
import { askJSON } from "@/lib/gemini";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const FACT_NICHES = ["geography", "history", "science"];

const STORY_TWISTS = [
  "a hidden rule everyone in town follows except one person",
  "an unexpected reversal in the final 5 seconds",
  "a tiny everyday object that causes a huge chain reaction",
  "a secret timer or countdown with a surprising catch",
  "a misunderstanding that snowballs out of control",
  "someone breaking an unspoken rule with funny consequences",
  "a quiet stranger who knows way too much",
  "a strange coincidence that turns into a mystery",
  "a deal or promise that backfires immediately",
  "a clever shortcut that makes things ten times harder",
  "a lost item that reveals a completely different truth",
  "a bet between two rivals that goes sideways",
  "a weird glitch in an otherwise normal routine",
  "a fake rumor that accidentally becomes real"
];

const STORY_TONES = [
  "suspenseful and clever",
  "funny and chaotic",
  "mysterious with a twist",
  "heartwarming and surprising",
  "ironic and fast-paced",
  "curious and mind-bending",
  "tense and dramatic",
  "playful and absurd"
];

const STORY_SETTINGS = [
  "a rainy night street",
  "a quiet corner shop",
  "a busy rooftop at sunset",
  "an empty train platform",
  "a tiny crowded office",
  "a sleepy town square",
  "a neon alley after midnight",
  "a sunny park bench",
  "a cramped elevator",
  "a highway rest stop"
];

export async function POST(request) {
  try {
    const body = await request.json();
    const { styleId, nicheId, customNiche, language = "English", previousTitles = [] } = body;

    const file = path.join(process.cwd(), "data", "niches.json");
    const data = JSON.parse(fs.readFileSync(file, "utf-8"));

    const style = data.styles.find((s) => s.id === styleId);
    if (!style) return Response.json({ error: "Hindi kilala ang style" }, { status: 400 });

    let nicheName, nicheHint, styleLock = "";
    if (nicheId === "custom") {
      const text = String(customNiche || "").trim().slice(0, 200);
      if (!text) return Response.json({ error: "I-type muna ang custom niche" }, { status: 400 });
      nicheName = text;
      nicheHint = "Custom niche galing sa user. Sundin ang ibig sabihin nito.";
    } else {
      const niche = data.niches.find((n) => n.id === nicheId);
      if (!niche) return Response.json({ error: "Hindi kilala ang niche" }, { status: 400 });
      nicheName = niche.promptName || niche.name;
      nicheHint = niche.hint;
      styleLock = niche.styleLock || "";
    }

    const safeLang = String(language || "English").trim().slice(0, 40) || "English";

    const factRule = FACT_NICHES.includes(nicheId)
      ? "This is a FACT niche: every fact, date and place must be accurate. If unsure, choose a safer topic."
      : "";

    const isFlow = style.mode === "prompts";

    const rules = isFlow
      ? `- This will be made with Google Flow (AI video, 10-second clips), so describe stories that AI video can show clearly.
- The look of every clip is locked to this style: ${styleLock || "cinematic, vertical 9:16"}
- Original characters and worlds only. Never use existing movies, anime, studios, or famous characters.
- Characters can be realistic or stylized as the style lock says, but keep everything non-graphic and safe for all audiences. Children are always innocent and fully clothed.
- Each story must hook in the first 3 seconds and work in 60-70 seconds (about 6-7 clips).`
      : `- All people are simple stickman or blocky low-poly figures. Never realistic humans.
- Each story must hook in the first 3 seconds and work in 60-70 seconds.
- Safe for all audiences, no graphic violence.`;

    const randomTwist = STORY_TWISTS[Math.floor(Math.random() * STORY_TWISTS.length)];
    const randomTone = STORY_TONES[Math.floor(Math.random() * STORY_TONES.length)];
    const randomSetting = STORY_SETTINGS[Math.floor(Math.random() * STORY_SETTINGS.length)];
    const randomSeed = `${Date.now()}-${Math.floor(Math.random() * 10000000)}`;
    const avoidList = Array.isArray(previousTitles) && previousTitles.length > 0
      ? `- STRICT RULE — DO NOT repeat, paraphrase, or resemble ANY of these previously shown titles or plots: ${previousTitles.map((t) => `"${t}"`).join(", ")}`
      : "";

    const prompt = `
You are a story planner for vertical short videos (1080x1920, TikTok/Reels/Shorts).
Visual style: ${style.name} - ${style.description}
Niche: ${nicheName}
Niche notes: ${nicheHint}
Output Language: ${safeLang}
${factRule}

Random Creativity Seed: ${randomSeed}
Required Twist Angle (for at least 1 story): ${randomTwist}
Tone Direction: ${randomTone}
Starting Setting Inspiration: ${randomSetting}

Rules:
${rules}
${avoidList}
- Write title, mood, description, and visualStyle in natural ${safeLang} (if Taglish, mix natural Tagalog and English).
- Generate 3 BRAND-NEW, completely original, clearly different ideas (avoid clichés and repeated tropes).

Return ONLY a JSON array of exactly 3 objects. Each object has these keys:
"title": string,
"mood": string (mood/theme, short),
"description": string (2-3 sentences),
"characters": array of 2-5 strings (name + short look),
"locations": array of 2-5 strings,
"palette": array of 5 hex color strings like "#FFAA00",
"visualStyle": string (one short sentence about the look)
`;

    let result = await askJSON(prompt, { temperature: 1.25 });
    if (!Array.isArray(result)) result = result.suggestions || result.stories || Object.values(result);
    result = result.slice(0, 3);
    if (result.length === 0) throw new Error("Walang naibalik na suggestion si Gemini");

    return Response.json(
      { suggestions: result, seed: randomSeed, language: safeLang },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      }
    );
  } catch (e) {
    return Response.json({ error: String(e.message || e) }, { status: 500 });
  }
}
