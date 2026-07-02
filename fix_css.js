const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, 'frontend', 'src', 'index.css');
let css = fs.readFileSync(cssPath, 'utf8');

// We will split into lines, and keep track of braces to remove unmatched closing braces
// AND we'll remove any line that starts with "X% {" since all keyframes are gone.

let lines = css.split('\n');
let newLines = [];
let openBraces = 0;

for (let i = 0; i < lines.length; i++) {
  let line = lines[i];

  // Remove orphaned keyframe bodies
  if (line.match(/^\s*\d+%\s*\{/)) {
    continue;
  }

  // Count braces
  let opens = (line.match(/\{/g) || []).length;
  let closes = (line.match(/\}/g) || []).length;

  // If a line is just a closing brace, but we have 0 open braces, it's an orphan! Skip it.
  if (closes > opens && openBraces <= 0) {
    // Attempt to remove the extra closing braces from the line.
    line = line.replace(/\}/g, '');
    if (line.trim() === '') continue; // skip entirely if empty
  } else {
    openBraces += opens;
    openBraces -= closes;
    // ensure it doesn't go below 0 on a single line
    if (openBraces < 0) {
       line = line.replace(/\}/g, '');
       openBraces = 0;
       if (line.trim() === '') continue;
    }
  }

  newLines.push(line);
}

fs.writeFileSync(cssPath, newLines.join('\n'));
console.log('Fixed orphaned keyframes and braces.');
