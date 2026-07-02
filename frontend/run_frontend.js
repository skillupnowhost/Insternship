import { spawn } from 'child_process';
import fs from 'fs';

const out = fs.openSync('./out.log', 'a');
const err = fs.openSync('./err.log', 'a');

const child = spawn('npm.cmd', ['run', 'dev'], {
  detached: true,
  stdio: ['ignore', out, err]
});

child.unref();
console.log(`Frontend server started with PID ${child.pid}`);
