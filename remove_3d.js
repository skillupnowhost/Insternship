const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'frontend', 'src', 'index.css');
let css = fs.readFileSync(cssPath, 'utf8');

// Remove entire lines containing perspective, translateZ, preserve-3d
css = css.split('\n').filter(line => {
  if (line.includes('perspective:')) return false;
  if (line.includes('translateZ')) return false;
  if (line.includes('preserve-3d')) return false;
  if (line.includes('animation: float3D')) return false;
  if (line.includes('rotateX')) return false;
  return true;
}).join('\n');

// Fix button box-shadows to be flat
css = css.replace(/box-shadow: 0 6px 0 #064e3b.*?;/g, 'box-shadow: none;');
css = css.replace(/box-shadow: 0 0px 0 #064e3b.*?;/g, 'box-shadow: none;');
css = css.replace(/box-shadow: 0 4px 0 rgba\(0,0,0,0\.1\);/g, 'box-shadow: none;');
css = css.replace(/box-shadow: 0 0px 0 rgba\(0,0,0,0\.1\);/g, 'box-shadow: none;');

fs.writeFileSync(cssPath, css);
console.log('3D effects removed from CSS.');
