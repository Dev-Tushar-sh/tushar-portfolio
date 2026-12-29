// Turns resume/resume.html into public/assets/resume.pdf using the Chrome or Edge already on this computer.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const browser = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((p) => p && existsSync(p));
if (!browser) throw new Error('Chrome or Edge not found. Set CHROME_PATH to its location.');

const out = resolve('public/assets/resume.pdf');
const started = Date.now();
const profile = mkdtempSync(join(tmpdir(), 'resume-'));
try {
  execFileSync(browser, ['--headless', '--disable-gpu', `--user-data-dir=${profile}`, '--no-pdf-header-footer', `--print-to-pdf=${out}`, pathToFileURL(resolve('resume/resume.html')).href], { stdio: 'ignore' });
} finally {
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); } catch { /* Chrome may still be closing */ }
}
if (!existsSync(out) || statSync(out).mtimeMs < started - 2000) throw new Error('The PDF was not written. Is it open in another program?');
console.log(`Wrote ${out}`);
