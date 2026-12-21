import fs from "fs";
import path from "path";
import { askJSON } from "@/lib/gemini";

export const maxDuration = 120;

const POSES = ["stand", "walk", "run", "wave", "point", "sit", "jump", "think", "cry", "celebrate", "fall", "shrug"];
const FACES = ["happy", "sad", "angry", "surprised", "scared", "neutral", "laugh", "think"];
const HATS = ["none", "cap", "tophat", "beanie", "crown", "party"];
const PROPS = ["none", "glasses", "umbrella", "coffee", "phone", "bag", "sword"];
const SKIES = ["day", "night", "sunset", "indoor", "storm"];
const ELEMENTS = [
  "sun", "moon", "stars", "cloud", "tree", "house", "building", "road", "grass", "mountain",
  "bed", "mirror", "window", "door", "car", "bench", "table", "lamp", "fence", "water", "clock", "desk",
];
const TRANSITIONS = ["fade", "slide", "zoom", "none"];
const HEX = /^#[0-9a-fA-F]{6}$/;

const pick = (v, list, fallback) => (list.includes(v) ? v : fallback);
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const hex = (v, fallback) => (HEX.test(v) ? v : fallback);

function clean(raw, targetSeconds = 40, clipSeconds = 10, resolution = "360p", language = "English") {
  const idMap = {};
  const characters = (raw.characters || []).slice(0, 5).map((c, i) => {
    const id = "c" + (i + 1);
    idMap[String(c.id)] = id;
    return {
      id,
      name: String(c.name || "Stickman " + (i + 1)).slice(0, 30),
      color: hex(c.color, "#222222"),
      hat: pick(c.hat, HATS, "none"),
      prop: pick(c.prop, PROPS, "none"),
    };
  });
  if (characters.length === 0) throw new Error("Walang characters na nagawa si Gemini");

  const scenes = (raw.scenes || []).slice(0, 30).map((s, i) => ({
    id: i + 1,
    seconds: clamp(Number(s.seconds) || clipSeconds, 2, 15),
    background: {
      sky: pick(s.background?.sky, SKIES, "day"),
      elements: (s.background?.elements || []).filter((e) => ELEMENTS.includes(e)).slice(0, 6),
    },
    cast: (s.cast || [])
      .map((a) => ({
        characterId: idMap[String(a.characterId)],
        x: clamp(Number(a.x) || 50, 5, 95),
        pose: pick(a.pose, POSES, "stand"),
        expression: pick(a.expression, FACES, "neutral"),
        facing: a.facing === "left" ? "left" : "right",
      }))
      .filter((a) => a.characterId)
      .slice(0, 4),
    subtitle: String(s.subtitle || "").slice(0, 120),
    transition: pick(s.transition, TRANSITIONS, "fade"),
    imagePrompt: String(s.imagePrompt || "").trim(),
    frameToVideoPrompt: String(s.frameToVideoPrompt || s.veoPrompt || "").trim(),
  }));
  if (scenes.length < 2) throw new Error("Kulang ang scenes na nagawa si Gemini");

  const p = raw.palette || {};
  return {
    title: String(raw.title || "Untitled").slice(0, 80),
    hook: String(raw.hook || "").slice(0, 100),
    language,
    targetSeconds,
    clipSeconds,
    resolution,
    masterPrompt: String(raw.masterPrompt || "").trim(),
    palette: {
      bg: hex(p.bg, "#87ceeb"),
      ground: hex(p.ground, "#5a9e4b"),
      text: hex(p.text, "#ffffff"),
      accent: hex(p.accent, "#ffcc00"),
    },
    characters,
    scenes,
    totalSeconds: scenes.reduce((sum, s) => sum + s.seconds, 0),
  };
}

export async function POST(request) {
  try {
    const {
      styleId,
      nicheName,
      story,
      language = "English",
      durationSeconds,
      clipSeconds = 10,
      resolution = "360p",
    } = await request.json();

    if (!story || !story.title) {
      return Response.json({ error: "Walang napiling story" }, { status: 400 });
    }

    const safeLang = String(language || "English").trim().slice(0, 40) || "English";
    const safeClip = clamp(Math.round(Number(clipSeconds) || 10), 4, 10);
    const safeRes = ["360p", "480p", "720p"].includes(resolution) ? resolution : "360p";
    const targetSeconds = clamp(Math.round(Number(durationSeconds) || 40), 10, 180);
    const targetScenes = Math.max(2, Math.round(targetSeconds / safeClip));

    const prompt = `You are a scriptwriter and prompt director for a vertical 2D-in-3D hybrid short video (TikTok/Reels, 9:16).
Style: ${styleId}
Niche: ${nicheName}
Subtitle & Hook Language: ${safeLang}
Chosen story (JSON): ${JSON.stringify(story)}

Workflow for Google Flow (low-credit setup):
1. First, generate a single static MASTER PROMPT in English (so Veo renders accurately) matching this exact style lock:
   "Vertical 9:16 (1080x1920) stylized low-poly 3D environment designed as a clean video background for a 2D stickman animated short. Crisp, modern geometric architecture with smooth pastel-and-contrast color palette, soft global illumination, subtle ambient occlusion, and clear depth separation between foreground ground plane and background scenery. Keep the center and lower-middle ground area open and uncluttered so 2D stickman characters can be layered on top later. Smooth, steady cinematic camera movement (slow dolly-in, gentle pan, or subtle parallax tracking shot) with natural ambient motion only. Consistent visual style, lighting direction, and geometry across all ${safeClip}-second clips at ${safeRes}. No human characters, no stickmen, no people, no hands, no faces, no text, no subtitles, no watermarks, no UI overlays."
2. For EVERY scene, generate a **text-to-image prompt** ("imagePrompt") in English for the static starting frame (no characters, no text).
3. For EVERY scene, generate a **Frame-to-Video prompt** ("frameToVideoPrompt") in English to animate THAT starting frame image in Google Flow / Veo for ${safeClip} seconds at ${safeRes}.

Rules:
- Target total length: ~${targetSeconds} seconds using about ${targetScenes} scenes of ~${safeClip} seconds each.
- hook: 5 to 9 punchy words in ${safeLang} that create instant curiosity in the first 2 seconds.
- Scene 1 must visually match the hook immediately with high energy, suspense, or contrast. The last scene must have a satisfying ending or twist.
- Max 4 characters, all simple stickmen. Give each a different color.
- subtitle: one short punchy sentence per scene (max 12 words) in natural ${safeLang} (if Taglish, mix natural Tagalog and English).
- Every value must come from the allowed lists below. Do not invent new words.

Allowed values:
- pose: ${POSES.join(", ")}
- expression: ${FACES.join(", ")}
- hat: ${HATS.join(", ")}
- prop: ${PROPS.join(", ")}
- background.sky: ${SKIES.join(", ")}
- background.elements (max 6 per scene): ${ELEMENTS.join(", ")}
- transition: ${TRANSITIONS.join(", ")}
- x is the horizontal position from 5 (far left) to 95 (far right).
- facing: left or right
- colors are hex like #ff8800

Return ONLY JSON in exactly this shape:
{
  "title": "",
  "hook": "5-9 punchy words in ${safeLang}",
  "masterPrompt": "Single reusable style-lock paragraph in English for Google Flow (${safeRes}, 9:16, ${safeClip}s clips)",
  "palette": { "bg": "#hex", "ground": "#hex", "text": "#hex", "accent": "#hex" },
  "characters": [ { "id": "c1", "name": "", "color": "#hex", "hat": "none", "prop": "none" } ],
  "scenes": [
    {
      "seconds": ${safeClip},
      "background": { "sky": "day", "elements": ["tree", "house"] },
      "cast": [ { "characterId": "c1", "x": 30, "pose": "walk", "expression": "happy", "facing": "right" } ],
      "subtitle": "",
      "transition": "fade",
      "imagePrompt": "Vertical 9:16 (1080x1920) stylized low-poly 3D environment static starting frame, crisp lighting, open center ground area, no human characters, no text",
      "frameToVideoPrompt": "Animate from the provided starting frame (${safeClip}s, ${safeRes}, 9:16): keep exact low-poly 3D geometry and lighting consistent, slow smooth dolly-in camera, natural ambient motion only, no human characters, no text"
    }
  ]
}`;

    let plan, lastErr;
    for (let i = 0; i < 2; i++) {
      try {
        plan = clean(await askJSON(prompt, { temperature: 0.8 }), targetSeconds, safeClip, safeRes, safeLang);
        break;
      } catch (e) {
        lastErr = e;
      }
    }
    if (!plan) throw lastErr;

    // Save lang sa local laptop, skip kapag nasa Vercel (read-only disk)
    if (!process.env.VERCEL) {
      const dir = path.join(process.cwd(), "output");
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, "project.json"), JSON.stringify(plan, null, 2));
    }

    return Response.json({ plan });
  } catch (e) {
    return Response.json({ error: String(e.message || e) }, { status: 500 });
  }
}
