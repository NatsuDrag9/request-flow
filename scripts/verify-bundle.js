import fs from "node:fs";
import path from "node:path";

const distHtml = path.join(process.cwd(), "dist", "index.html");

if (!fs.existsSync(distHtml)) {
  console.error("Error: dist/index.html not found!");
  process.exit(1);
}

const htmlContent = fs.readFileSync(distHtml, "utf-8");
const sizeBytes = Buffer.byteLength(htmlContent, "utf-8");
const sizeKb = (sizeBytes / 1024).toFixed(2);

if (sizeBytes > 1024 * 1024) {
  console.error(`Error: Bundle size exceeds 1 MB limit (${sizeKb} KB)`);
  process.exit(1);
}

if (/<script[^>]+src=["']https?:\/\//i.test(htmlContent)) {
  console.error("Error: External script tags detected in bundle!");
  process.exit(1);
}

if (/<link[^>]+href=["']https?:\/\//i.test(htmlContent)) {
  console.error("Error: External stylesheet links detected in bundle!");
  process.exit(1);
}

if (/\b(?:var|let|const|function)\s+open\b/.test(htmlContent)) {
  console.error("Error: Forbidden top-level identifier 'open' found in bundle!");
  process.exit(1);
}

console.log(`✓ Verified self-contained single-file bundle: dist/index.html (${sizeKb} KB)`);
