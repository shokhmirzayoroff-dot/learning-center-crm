// Renders the app icons (PNG) from a small HTML template with the built-in Chromium.
// Run: node scripts/make-icons.cjs  (needs Playwright; the PNGs are committed).
// The logo text comes from src/config/brand.js (BRAND.mark), so run this after changing it.
const { chromium } = require("playwright");

const html = (mark, size, padding) => `<!doctype html><html><body style="margin:0">
<div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;
  background:linear-gradient(135deg,#4f46e5,#0d9488 55%,#d97706)">
  <div style="width:${size - 2 * padding}px;height:${size - 2 * padding}px;display:flex;align-items:center;justify-content:center;
    font:800 ${Math.round(((size - 2 * padding) * 0.62) / Math.max(1, mark.length * 0.72))}px/1 system-ui,sans-serif;letter-spacing:-0.02em;color:#fff">${mark}</div>
</div></body></html>`;

(async () => {
  const { BRAND } = await import("../src/config/brand.js");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  // [file, size, inner padding]: maskable icons keep the letter inside the safe zone.
  for (const [file, size, padding] of [
    ["public/icons/icon-192.png", 192, 0],
    ["public/icons/icon-512.png", 512, 0],
    ["public/icons/maskable-512.png", 512, 80],
    ["src/app/apple-icon.png", 180, 0],
    ["src/app/icon.png", 64, 0],
    // Source image for the native Android / iOS icons (see README → Phone apps).
    ["mobile/icon-only.png", 1024, 0],
  ]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(html(BRAND.mark, size, padding));
    await page.screenshot({ path: file });
  }
  await browser.close();
})();
