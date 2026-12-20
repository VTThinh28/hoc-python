// Vẽ biểu tượng app: bìa vở màu mực tím, nhãn vở trắng có chữ "Py" viết tay và dấu tích đỏ của thầy cô.
// Dùng: NODE_PATH=/opt/node22/lib/node_modules node tools/make_icons.cjs
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const root = path.resolve(__dirname, "..", "docs");
const font = fs.readFileSync(path.join(root, "fonts", "patrick-hand-latin-400-normal.woff2")).toString("base64");

function page(size, rounded, inner) {
  const k = size / 512;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face { font-family: "PH"; src: url(data:font/woff2;base64,${font}) format("woff2"); }
html, body { margin: 0; background: transparent; }
.i { width: 512px; height: 512px; transform: scale(${k}); transform-origin: 0 0; position: relative; overflow: hidden;
  border-radius: ${rounded ? 112 : 0}px;
  background:
    linear-gradient(rgba(255,255,255,.07) 2px, transparent 2px) 0 0 / 64px 64px,
    linear-gradient(90deg, rgba(255,255,255,.07) 2px, transparent 2px) 0 0 / 64px 64px,
    linear-gradient(160deg, #6a4fe0 0%, #4a31b8 100%); }
.label { position: absolute; left: 96px; top: 118px; width: 320px; height: 276px; background: #fffdf7; border-radius: 34px;
  transform: rotate(-5deg); box-shadow: 0 10px 0 rgba(20, 10, 70, .28); }
.label::before { content: ""; position: absolute; inset: 14px; border: 5px solid #5137c4; border-radius: 24px; opacity: .22; }
.py { position: absolute; left: 0; right: 0; top: 14px; text-align: center; font: 400 204px/1 "PH"; color: #3f29a8; letter-spacing: -4px; padding-right: 26px; }
svg { position: absolute; right: -40px; top: -52px; width: 150px; height: 150px; overflow: visible; }
</style></head><body><div class="i"><div class="in" style="position:absolute;inset:0;transform:scale(${inner || 1});transform-origin:256px 256px"><div class="label"><div class="py">Py</div>
<svg viewBox="0 0 100 100"><path d="M18 54 L40 76 L86 20" fill="none" stroke="#e23744" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/></svg>
</div></div></div></body></html>`;
}

(async () => {
  const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  const out = path.join(root, "icons");
  fs.mkdirSync(out, { recursive: true });
  const jobs = [
    ["icon-512.png", 512, true], ["icon-192.png", 192, true], ["icon-180.png", 180, false],
    ["icon-32.png", 32, true], ["maskable-512.png", 512, false, 0.78], ["maskable-192.png", 192, false, 0.78],
  ];
  for (const [name, size, rounded, inner] of jobs) {
    const p = await browser.newPage({ viewport: { width: size, height: size } });
    await p.setContent(page(size, rounded, inner));
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(out, name), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
    await p.close();
    console.log(name);
  }
  await browser.close();
})();
