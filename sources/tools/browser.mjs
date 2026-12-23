import { createRequire } from 'module';
const require = createRequire('/opt/npm-tools/node_modules/');
export const { chromium } = require('playwright');
export const sharp = require('sharp');
export async function open(file, { width = 1280, height = 720, touch = false, hash = '#banc', dsf = 1, wait = 'window.__rz && window.__rz.ready', timeout = 600000, quiet = false, opt = process.env.Q || null } = {}) {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--allow-file-access-from-files', '--disable-background-networking', '--disable-component-update', '--no-first-run'] });
  const c = await b.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: dsf });
  const p = await c.newPage(); if (opt) await p.addInitScript(o => { try { localStorage.setItem('rpg-zombie.options', JSON.stringify({ quality: o })); } catch {} }, opt); p.setDefaultTimeout(timeout);
  p.on('console', m => { const t = m.text(); if (!quiet || m.type() === 'error') console.log('[' + m.type() + ']', t.slice(0, 1800)); });
  p.on('pageerror', e => console.log('[ERREUR PAGE]', String(e.stack || e).slice(0, 2500)));
  await p.goto('file://' + file + hash);
  if (wait) await p.waitForFunction(wait, null, { timeout });
  return { b, c, p };
}
