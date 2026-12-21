"""
generate_voices.py — Auto-generates MP3 voiceovers for the Hook and every scene
in output/project.json using free edge-tts (no API key required).
Saves files to public/audio/hook.mp3 and public/audio/scene_{id}.mp3
"""
import asyncio
import json
from pathlib import Path
import edge_tts

ROOT = Path(__file__).parent
PROJECT_JSON = ROOT / "output" / "project.json"
AUDIO_DIR = ROOT / "public" / "audio"

VOICE_MAP = {
    "English": "en-US-AndrewNeural",
    "Tagalog": "fil-PH-BlessicaNeural",
    "Taglish": "fil-PH-AngeloNeural",
    "Korean": "ko-KR-SunHiNeural",
    "Japanese": "ja-JP-NanamiNeural",
    "Spanish": "es-ES-ElviraNeural",
    "Indonesian": "id-ID-GadisNeural",
    "Hindi": "hi-IN-SwaraNeural",
}

async def synth(text: str, voice: str, out_path: Path):
    communicate = edge_tts.Communicate(text, voice)
    await communicate.save(str(out_path))
    print(f"  [SAVED] {out_path.name} ({voice})")

async def main():
    if not PROJECT_JSON.exists():
        print(f"[ERROR] Missing {PROJECT_JSON}")
        return
    with open(PROJECT_JSON, "r", encoding="utf-8") as f:
        plan = json.load(f)

    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    lang = plan.get("language", "English")
    voice = plan.get("voice") or VOICE_MAP.get(lang, "en-US-AndrewNeural")
    if voice == "gendesu":
        print("  [NOTE] 'gendesu' is not a built-in edge-tts ID; falling back to fil-PH-AngeloNeural.")
        voice = "fil-PH-AngeloNeural"

    hook = (plan.get("hook") or "").strip()
    if hook:
        print(f"Generating hook voice: {hook}")
        await synth(hook, voice, AUDIO_DIR / "hook.mp3")

    for scene in plan.get("scenes", []):
        sid = scene.get("id", 0)
        sub = (scene.get("subtitle") or "").strip()
        if sub:
            print(f"Generating scene #{sid} voice...")
            await synth(sub, voice, AUDIO_DIR / f"scene_{sid}.mp3")

    print("All AI voices generated in public/audio/!")

if __name__ == "__main__":
    asyncio.run(main())
