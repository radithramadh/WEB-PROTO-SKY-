/**
 * Zero-dependency launcher that starts the Express backend and Vite frontend
 * concurrently, prefixes log lines by service, and terminates both on exit.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const backendDir = path.join(rootDir, 'backend');
const frontendDir = path.join(rootDir, 'frontend');
const backendServer = path.join(backendDir, 'server.js');
const backendModules = path.join(backendDir, 'node_modules');
const viteBin = path.join(frontendDir, 'node_modules', 'vite', 'bin', 'vite.js');

const useColor = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR;
const colorize = (code, text) => (useColor ? `\x1b[${code}m${text}\x1b[0m` : text);

function validateEntrypoints() {
  const missing = [];
  if (!fs.existsSync(backendServer)) {
    missing.push(`Missing backend entry file: ${backendServer}`);
  }
  if (!fs.existsSync(backendModules)) {
    missing.push('Backend dependencies missing. Run: npm.cmd --prefix backend install');
  }
  if (!fs.existsSync(viteBin)) {
    missing.push('Frontend dependencies missing (vite). Run: npm.cmd --prefix frontend install');
  }
  if (missing.length > 0) {
    for (const msg of missing) console.error(msg);
    process.exit(1);
  }
}

/**
 * Forward a readable stream line-by-line to `dest` with a fixed prefix.
 */
function attachPrefixedStream(stream, prefix, dest) {
  let buffer = '';
  const writeLine = (line) => {
    dest.write(`${prefix} ${line}\n`);
  };

  stream.setEncoding('utf8');
  stream.on('data', (chunk) => {
    buffer += chunk;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      writeLine(line);
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      writeLine(buffer);
      buffer = '';
    }
  });
}

validateEntrypoints();

const childEnv = {
  ...process.env,
  FORCE_COLOR: process.env.FORCE_COLOR ?? (process.stdout.isTTY ? '1' : '0'),
};

const services = [
  {
    name: 'backend',
    prefix: colorize('36', '[backend]'),
    args: ['server.js'],
    cwd: backendDir,
  },
  {
    name: 'frontend',
    prefix: colorize('33', '[frontend]'),
    args: [viteBin, ...process.argv.slice(2)],
    cwd: frontendDir,
  },
];

const active = new Set();
let shuttingDown = false;
let pendingExitCode = 0;
let killTimer = null;
let exitTimer = null;

function finalizeIfDone() {
  if (!shuttingDown || active.size > 0) return;
  if (killTimer) clearTimeout(killTimer);
  if (exitTimer) clearTimeout(exitTimer);
  process.exit(pendingExitCode);
}

function shutdown(exitCode) {
  if (shuttingDown) return;
  shuttingDown = true;
  pendingExitCode = exitCode;

  for (const entry of active) {
    if (entry.child.exitCode === null && !entry.child.killed) {
      try {
        entry.child.kill('SIGTERM');
      } catch {
        // Ignore if process already terminated between checks.
      }
    }
  }

  killTimer = setTimeout(() => {
    for (const entry of active) {
      if (entry.child.exitCode === null) {
        try {
          entry.child.kill('SIGKILL');
        } catch {
          // Best-effort force kill.
        }
      }
    }
  }, 2000);
  killTimer.unref();

  exitTimer = setTimeout(() => {
    process.exit(pendingExitCode);
  }, 2500);
  exitTimer.unref();

  finalizeIfDone();
}

for (const svc of services) {
  const child = spawn(process.execPath, svc.args, {
    cwd: svc.cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: childEnv,
  });

  const entry = { name: svc.name, child };
  active.add(entry);

  attachPrefixedStream(child.stdout, svc.prefix, process.stdout);
  attachPrefixedStream(child.stderr, svc.prefix, process.stderr);

  child.on('error', (err) => {
    console.error(`${svc.prefix} Failed to start: ${err.message}`);
    active.delete(entry);
    if (!shuttingDown) shutdown(1);
    else finalizeIfDone();
  });

  child.on('close', (code, signal) => {
    active.delete(entry);
    if (!shuttingDown) {
      const reason = signal ? `signal ${signal}` : `code ${code ?? 0}`;
      console.error(`${svc.prefix} Exited unexpectedly (${reason}). Stopping remaining services...`);
      shutdown(code ?? 1);
    } else {
      finalizeIfDone();
    }
  });
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
