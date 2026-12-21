import { EdgeTTS } from "edge-tts-universal";

export const maxDuration = 60;

// Free neural voices via Node.js edge-tts-universal (works on Vercel, no API key required)
const VOICE_MAP = {
  English: "en-US-AndrewNeural",
  Tagalog: "fil-PH-BlessicaNeural",
  Taglish: "fil-PH-AngeloNeural",
  Korean: "ko-KR-SunHiNeural",
  Japanese: "ja-JP-NanamiNeural",
  Spanish: "es-ES-ElviraNeural",
  Indonesian: "id-ID-GadisNeural",
  Hindi: "hi-IN-SwaraNeural",
};

export async function POST(request) {
  try {
    const { text, language = "English", voice, sceneId = "hook" } = await request.json();
    const cleanText = String(text || "").trim();
    if (!cleanText) {
      return Response.json({ error: "No text provided for AI voice." }, { status: 400 });
    }

    let selectedVoice = voice || VOICE_MAP[language] || "en-US-AndrewNeural";
    if (selectedVoice === "gendesu") {
      // Fallback to Tagalog neural voice if custom Gendesu API isn't wired yet
      selectedVoice = "fil-PH-AngeloNeural";
    }

    const safeId = String(sceneId).replace(/[^a-zA-Z0-9_-]/g, "");
    const fileName = `voice_${safeId}_${Date.now()}.mp3`;

    // Generates MP3 in memory (no Python, no local disk storage used)
    const tts = new EdgeTTS(cleanText, selectedVoice);
    const result = await tts.synthesize();
    const audioBuffer = Buffer.from(await result.audio.arrayBuffer());
    const dataUrl = `data:audio/mpeg;base64,${audioBuffer.toString("base64")}`;

    return Response.json({
      url: dataUrl,
      voice: selectedVoice,
      fileName,
    });
  } catch (e) {
    return Response.json(
      {
        error: "AI voice failed. Details: " + String(e.message || e),
      },
      { status: 500 }
    );
  }
}