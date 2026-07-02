const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'frontend', 'src', 'index.css');
let css = fs.readFileSync(cssPath, 'utf8');

// We want to completely flatten the CSS.
// Remove all box-shadow, text-shadow, backdrop-filter, linear-gradient, animations, transitions.
// We also remove the pseudo elements of auth-card.

let newCss = [];
let skipBlock = false;

const lines = css.split('\n');
for (let i = 0; i < lines.length; i++) {
  let line = lines[i];

  // Skip keyframes blocks
  if (line.includes('@keyframes')) {
    skipBlock = true;
    continue;
  }
  if (skipBlock && line.includes('}')) {
    skipBlock = false;
    continue;
  }
  if (skipBlock) continue;

  // Skip pseudo elements completely
  if (line.includes('.auth-card::before') || line.includes('.auth-card::after')) {
    skipBlock = true;
    continue;
  }

  // Strip specific properties
  if (
    line.includes('box-shadow') || 
    line.includes('text-shadow') || 
    line.includes('backdrop-filter') || 
    line.includes('animation') ||
    line.includes('transition') ||
    line.includes('filter:')
  ) {
    continue;
  }

  // Replace gradients with solid colors
  if (line.includes('background: linear-gradient')) {
    if (line.includes('var(--primary-emerald)') || line.includes('#059669')) {
       line = line.replace(/background: linear-gradient.*/, 'background: var(--primary-gold);');
    } else {
       line = line.replace(/background: linear-gradient.*/, 'background: var(--input-bg);');
    }
  }

  // Simplify borders and radiuses to make it basic
  if (line.includes('border-radius: 30px') || line.includes('border-radius: 16px') || line.includes('border-radius: 14px')) {
    line = line.replace(/border-radius: \d+px/g, 'border-radius: 4px');
  }

  newCss.push(line);
}

fs.writeFileSync(cssPath, newCss.join('\n'));
console.log('Completely flattened all design elements.');
