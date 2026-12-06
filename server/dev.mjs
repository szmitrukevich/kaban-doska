import { spawn } from 'node:child_process';

const [, , ...args] = process.argv;
const preview = args[0] === 'preview';
const serverOptions = ['--env-file-if-exists=.env.telegram.local', ...(preview ? [] : ['--watch'])];
const processes = [
  spawn(process.execPath, [...serverOptions, 'server/index.ts'], { stdio: 'inherit' }),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js', ...args], { stdio: 'inherit' }),
];

let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of processes) child.kill();
}

for (const child of processes) {
  child.on('exit', (code) => stop(code ?? 1));
  child.on('error', (error) => {
    console.error(error);
    stop(1);
  });
}

process.once('SIGINT', () => stop(130));
process.once('SIGTERM', () => stop(143));
