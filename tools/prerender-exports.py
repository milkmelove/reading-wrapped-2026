# Pre-render the Wrapped export images (exports/card-NN-post.png + card-NN-story.png).
# Run from the repo root with the booktok venv python while a local server serves this dir:
#   (python3 -m http.server 8811 &) ; ~/workspace/booktok/render/venv/bin/python tools/prerender-exports.py
# Uses the live-render test hook (window.__exportCard) in export.js. Re-run after any
# content change (numbers, copy, covers) and commit the regenerated exports/ files.

import base64, os
from playwright.sync_api import sync_playwright

URL = "http://localhost:8811/index.html"
OUT = "/home/hatch/workspace/reading-wrapped-2026/repo/exports"
os.makedirs(OUT, exist_ok=True)

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    pg.goto(URL)
    pg.wait_for_timeout(2500)
    for idx in range(1, 13):
        for fmt in ("post", "story"):
            r = pg.evaluate(
                """([idx, fmt]) => Promise.race([
                  window.__exportCard(idx, fmt).then(c => ({ok: true, w: c.width, h: c.height, dataUrl: c.dataUrl})),
                  new Promise(res => setTimeout(() => res({ok: false, timeout: true}), 20000))
                ])""",
                [idx, fmt],
            )
            if not r.get("ok"):
                print(f"card {idx} {fmt}: FAILED {r}")
                continue
            raw = base64.b64decode(r["dataUrl"].split(",", 1)[1])
            path = os.path.join(OUT, f"card-{idx:02d}-{fmt}.png")
            with open(path, "wb") as f:
                f.write(raw)
            print(f"card {idx} {fmt}: {r['w']}x{r['h']} {len(raw)//1024}KB -> {path}")
    b.close()
print("DONE")
