const fs = require("fs");
const path = require("path");
const postcss = require("postcss");
const tailwindcss = require("@tailwindcss/postcss");

async function main() {
  const rootDir = path.resolve(__dirname, "..");
  const distDir = path.resolve(rootDir, "dist");
  const tailwindSourcePath = path.resolve(rootDir, "src/styles/tailwind.source.css");
  const distCssPath = path.resolve(distDir, "index.css");

  const sourceCss = fs.readFileSync(tailwindSourcePath, "utf-8");
  const result = await postcss([tailwindcss()]).process(sourceCss, {
    from: tailwindSourcePath,
    to: distCssPath,
  });

  const existingCss = fs.existsSync(distCssPath)
    ? fs.readFileSync(distCssPath, "utf-8")
    : "";

  fs.writeFileSync(distCssPath, `${result.css}\n${existingCss}`);
  console.log(`Built ${path.relative(rootDir, distCssPath)} with precompiled Tailwind utilities.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
