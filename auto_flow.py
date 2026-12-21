"""
auto_flow.py — Automated Google Flow pipeline for C:\Users\STUDENT\studio
1. Submits Text-to-Image prompts from output/project.json
2. Downloads the rendered starting frame into public/frames/scene_{id}.png
3. Switches to Frame-to-Video, uploads scene_{id}.png, and submits frameToVideoPrompt (10s @ 360p)

Usage:
  python auto_flow.py full      # Full loop: Image -> Download -> Frame-to-Video
  python auto_flow.py image     # Only Step 1 (Text-to-Image + auto-download)
  python auto_flow.py video     # Only Step 2 (upload existing frames + Frame-to-Video)
"""

import json
import os
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

FLOW_URL = "https://labs.google/fx/tools/flow"
ROOT = Path(__file__).parent
PROJECT_JSON = ROOT / "output" / "project.json"
FRAMES_DIR = ROOT / "public" / "frames"
CHROME_PROFILE = Path(os.environ.get("LOCALAPPDATA", "")) / "Google" / "Chrome" / "User Data"

DELAY_AFTER_SUBMIT = 8
RENDER_WAIT_TIMEOUT = 120


def load_scenes():
    if not PROJECT_JSON.exists():
        print(f"[ERROR] Missing {PROJECT_JSON}. Click 'Generate All' at http://localhost:3000 first.")
        sys.exit(1)
    with open(PROJECT_JSON, "r", encoding="utf-8") as f:
        plan = json.load(f)
    return plan.get("title", "Untitled"), plan.get("scenes", [])


def find_prompt_box(page):
    for sel in [
        'textarea[placeholder*="prompt" i]',
        'textarea[placeholder*="describe" i]',
        'textarea',
        '[contenteditable="true"][role="textbox"]',
        '[contenteditable="true"]',
    ]:
        loc = page.locator(sel).first
        if loc.count() > 0 and loc.is_visible():
            return loc
    raise RuntimeError("Prompt box not found. Make sure you are inside a Google Flow project.")


def submit_prompt(page, text: str):
    box = find_prompt_box(page)
    box.click()
    time.sleep(0.3)
    page.keyboard.press("Control+A")
    page.keyboard.press("Backspace")
    time.sleep(0.2)
    if box.evaluate("el => el.tagName === 'TEXTAREA'"):
        box.fill(text)
    else:
        page.keyboard.type(text, delay=8)
    time.sleep(0.4)
    page.keyboard.press("Enter")


def auto_download_latest(page, target_path: Path):
    FRAMES_DIR.mkdir(parents=True, exist_ok=True)
    print(f"  Waiting up to {RENDER_WAIT_TIMEOUT}s for Download button...")
    download_btn = page.locator('button[aria-label*="download" i], a[download], button:has-text("Download")').first
    deadline = time.time() + RENDER_WAIT_TIMEOUT
    while time.time() < deadline:
        if download_btn.count() > 0 and download_btn.is_visible():
            with page.expect_download(timeout=30000) as dl_info:
                download_btn.click()
            dl = dl_info.value
            dl.save_as(str(target_path))
            print(f"  [SAVED] {target_path}")
            return True
        time.sleep(3)
    print("  [WARN] Auto-download timed out. Download manually if needed.")
    return False


def upload_starting_frame(page, image_path: Path):
    if not image_path.exists():
        print(f"  [SKIP] Frame not found: {image_path}")
        return False
    file_input = page.locator('input[type="file"]').first
    if file_input.count() > 0:
        file_input.set_input_files(str(image_path))
        print(f"  [UPLOADED] {image_path.name}")
        time.sleep(2)
        return True
    print("  [WARN] File upload input not visible. Switch to Frame-to-Video mode manually.")
    return False


def main():
    mode = sys.argv[1].lower() if len(sys.argv) > 1 else "full"
    title, scenes = load_scenes()
    print(f"Loaded {len(scenes)} scenes for: {title} (mode={mode})")
    print("Close all open Chrome windows before continuing.")

    with sync_playwright() as p:
        context = p.chromium.launch_persistent_context(
            user_data_dir=str(CHROME_PROFILE),
            channel="chrome",
            headless=False,
            accept_downloads=True,
            viewport={"width": 1280, "height": 800},
        )
        page = context.pages[0] if context.pages else context.new_page()
        page.goto(FLOW_URL, wait_until="domcontentloaded")

        print("\n=== ACTION NEEDED ===")
        print("1. Log into Google Flow and open your project.")
        print("2. Keep this tab visible on screen.")
        input("Press ENTER in PowerShell to start...")

        for scene in scenes:
            sid = scene.get("id", 0)
            img_prompt = (scene.get("imagePrompt") or "").strip()
            vid_prompt = (scene.get("frameToVideoPrompt") or "").strip()
            frame_file = FRAMES_DIR / f"scene_{sid}.png"

            if mode in ("full", "image") and img_prompt:
                print(f"\n[Scene #{sid}] Step 1: Text-to-Image...")
                submit_prompt(page, img_prompt)
                time.sleep(DELAY_AFTER_SUBMIT)
                auto_download_latest(page, frame_file)

            if mode in ("full", "video") and vid_prompt:
                print(f"\n[Scene #{sid}] Step 2: Frame-to-Video (10s @ 360p)...")
                if upload_starting_frame(page, frame_file):
                    submit_prompt(page, vid_prompt)
                    time.sleep(DELAY_AFTER_SUBMIT)
                else:
                    input("  Upload the frame manually, then press ENTER to submit prompt...")
                    submit_prompt(page, vid_prompt)
                    time.sleep(DELAY_AFTER_SUBMIT)

        print("\nDone! All scenes processed.")
        input("Press ENTER to close browser...")
        context.close()


if __name__ == "__main__":
    main()
