// Draws the app icon from the site's own icon. Run again only if src/app/icon.svg changes.
const { chromium } = require("playwright"), fs = require("node:fs"), path = require("node:path");
const svg = fs.readFileSync(path.join(__dirname, "../src/app/icon.svg"), "utf8"), out = (f) => path.join(__dirname, "assets", f);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined }), p = await b.newPage();
  const draw = async (html, size, file) => { await p.setViewportSize({ width: size, height: size }); await p.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${html}`); await p.screenshot({ path: out(file), omitBackground: true }); };
  await draw(svg, 512, "icon.png");
  await draw('<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="#e5484d"/></svg>', 32, "dot.png");
  await b.close();
})();
