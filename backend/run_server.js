import { spawn } from 'child_process';
import fs from 'fs';

const out = fs.openSync('./out.log', 'a');
const err = fs.openSync('./err.log', 'a');

const child = spawn('node', ['server.js'], {
  detached: true,
  stdio: ['ignore', out, err]
});

child.unref();
console.log(`Backend server started with PID ${child.pid}`);
