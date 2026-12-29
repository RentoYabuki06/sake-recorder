// アプリアイコンを Logo.tsx の形から作り直す: node scripts/icons.mjs
import { readFileSync } from "node:fs";
import sharp from "sharp";

const source = readFileSync(new URL("../src/components/Logo.tsx", import.meta.url), "utf8");
const cup = source.match(/CUP = "([^"]+)"/)[1];
const shape = source
  .match(/<svg[^>]*>([\s\S]*)<\/svg>/)[1]
  .replaceAll("{CUP}", `"${cup}"`)
  .replaceAll("fillRule", "fill-rule")
  .replaceAll("strokeWidth", "stroke-width")
  .replaceAll('className="fill-surface"', 'fill="#23408e"');

for (const [name, size] of [["icon-192", 192], ["icon-512", 512], ["apple-touch-icon", 180]]) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 48 48">
    <rect width="48" height="48" fill="#23408e"/>
    <g transform="translate(7.700 8.200) scale(0.660)" fill="#ffffff">${shape}</g></svg>`;
  await sharp(Buffer.from(svg)).png().toFile(`public/icons/${name}.png`);
}
