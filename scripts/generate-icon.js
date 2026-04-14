const fs = require('fs');
const path = require('path');
const pngToIco = require('png-to-ico');
const { Resvg } = require('@resvg/resvg-js');

async function main() {
  const root = path.resolve(__dirname, '..');
  const pngPath = path.join(root, 'icon.png');
  const svgPath = path.join(root, 'icon.svg');
  const icoPath = path.join(root, 'icon.ico');

  // If icon.png isn't present, generate it from icon.svg
  if (!fs.existsSync(pngPath)) {
    if (!fs.existsSync(svgPath)) {
      console.error(`Missing icon.png and icon.svg (expected at: ${pngPath} or ${svgPath})`);
      process.exit(1);
    }

    const svg = fs.readFileSync(svgPath);
    const resvg = new Resvg(svg, {
      fitTo: { mode: 'width', value: 256 },
    });
    const pngData = resvg.render().asPng();
    fs.writeFileSync(pngPath, pngData);
    console.log(`Generated: ${pngPath}`);
  }

  const buf = await pngToIco(pngPath);
  fs.writeFileSync(icoPath, buf);
  console.log(`Generated: ${icoPath}`);
}

main().catch((err) => {
  console.error('Failed generating icon.ico:', err);
  process.exit(1);
});
