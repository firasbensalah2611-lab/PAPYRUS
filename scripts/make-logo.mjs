// Draws every logo file from the one A and H mark below. The site header draws the same shapes in src/components/ui.tsx (Logo).
// Run again only if the mark changes: node scripts/make-logo.mjs
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
const root = path.join(import.meta.dirname, ".."), at = (f) => path.join(root, f);
const mark = (ink, leg, fold) => `<path d="M11.6 0H16.4L5.2 26H0Z" fill="${leg}"/><path d="M11.6 0H16.4V15.6H25.2V0L30 4.8V26H25.2V20H16.4V26H11.6V20H7.78L9.68 15.6H11.6Z" fill="${ink}"/><path d="M25.2 0V4.8H30Z" fill="${fold}"/>`;
const alone = (...c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 26">${mark(...c)}</svg>`;
const onNavy = ["#fff", "#5BA8A0", "#5BA8A0"], onWhite = ["#14284B", "#0F766E", "#5BA8A0"];
const tile = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M0 0H32V32H0Z" fill="#14284B"/><g transform="translate(3.25 4.95) scale(.85)">${mark(...onNavy)}</g></svg>`;
(async () => {
  fs.writeFileSync(at("src/app/icon.svg"), tile);
  fs.writeFileSync(at("public/brand/logo.svg"), alone(...onWhite));
  fs.writeFileSync(at("public/brand/logo-white.svg"), alone(...onNavy));
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined }), p = await b.newPage();
  const shot = async (html, width, height, file) => { await p.setViewportSize({ width, height }); await p.setContent(`<style>*{margin:0}svg{display:block}</style>${html}`); await p.screenshot({ path: at(file), omitBackground: true }); };
  await shot(tile.replace("<svg", '<svg width="180" height="180"'), 180, 180, "src/app/apple-icon.png");
  await shot(tile.replace("<svg", '<svg width="512" height="512"'), 512, 512, "public/brand/icon-512.png");
  // The sharing picture keeps its artwork; only the corner that holds the mark is redrawn.
  const og = fs.readFileSync(at("public/og.png")).toString("base64");
  await shot(`<div style="position:relative;width:1200px;height:630px"><img src="data:image/png;base64,${og}" style="display:block"><div style="position:absolute;left:70px;top:230px;width:180px;height:140px;background:#14284b"></div>${alone(...onNavy).replace("<svg", '<svg width="130" style="position:absolute;left:80px;top:247px"')}</div>`, 1200, 630, "public/og.png");
  await b.close();
})();
