// Chạy thử app trong Chrome không giao diện: đi hết các bài được chọn bằng cách bấm như người học.
// Dùng: NODE_PATH=... node tools/t_app.cjs [mobile|desktop] [shots-dir] [lesson ids, comma]
// Thêm EXTRA=1 để đi qua phần luyện thêm của từng bài thay cho bài học.
const { chromium } = require('playwright');
const fs = require('fs');
const mode = process.argv[2] || 'mobile';
const shots = process.argv[3] || '/tmp/shots';
const only = (process.argv[4] || '').split(',').filter(Boolean);
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const KEY = process.env.EXTRA ? 'extra' : 'steps';
fs.mkdirSync(shots, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'], proxy: process.env.VIA_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } : undefined });
  const ctx = await b.newContext(mode === 'mobile'
    ? { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: process.env.DARK ? 'dark' : 'light' }
    : { viewport: { width: 1366, height: 800 }, colorScheme: process.env.DARK ? 'dark' : 'light' });
  const p = await ctx.newPage();
  const problems = [];
  p.on('console', m => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
  p.on('pageerror', e => problems.push('pageerror: ' + e.message));
  await p.goto(BASE);
  await p.waitForSelector('.chapter');
  await p.screenshot({ path: `${shots}/${mode}-home.png` });
  const lessons = await p.evaluate(key => HP.debug.lessons().map(l => ({ id: l.id, n: l[key].length })), KEY);
  let shot = 0;
  for (const L of lessons) {
    if (only.length && !only.includes(L.id)) continue;
    if (!L.n) continue;
    await p.evaluate(h => { location.hash = h; }, (process.env.EXTRA ? '#luyen-' : '#bai-') + L.id);
    await p.waitForSelector('.player');
    for (let i = 0; i < L.n; i++) {
      const step = await p.evaluate(([id, i, key]) => { const s = HP.debug.lessons().find(l => l.id === id)[key][i]; return JSON.parse(JSON.stringify(s)); }, [L.id, i, KEY]);
      await p.waitForFunction(i => document.querySelector('.pcount').textContent.startsWith((i + 1) + '/'), i);
      const main = p.locator('#main-action');
      if (process.env.SHOTS && (only.length || L.id === lessons[0].id)) await p.screenshot({ path: `${shots}/${mode}-${L.id}-${String(i + 1).padStart(2, '0')}-${step.k}.png` });
      if (step.k === 'card') {
        if (process.env.RUNCARDS) {
          const n = await p.locator('.pstep .runbox .btn.primary').count();
          for (let k = 0; k < n; k++) { await p.locator('.pstep .runbox .btn.primary').nth(k).click(); await p.waitForTimeout(400); }
        }
      } else if (step.k === 'mcq' || step.k === 'predict') {
        const want = step.opts[step.ans];
        const idx = await p.evaluate(([want, isOut]) => {
          const bs = [...document.querySelectorAll('.pstep .opt')];
          const tmp = document.createElement('div'); tmp.innerHTML = want;
          return bs.findIndex(b => isOut ? b.querySelector('pre').textContent === want : b.querySelector('.grow').textContent === tmp.textContent);
        }, [want, step.k === 'predict']);
        if (idx < 0) { problems.push(`${L.id} step ${i + 1}: không tìm thấy đáp án đúng`); break; }
        await p.locator('.pstep .opt').nth(idx).click();
      } else if (step.k === 'fill') {
        for (const alts of step.answers) {
          const t = p.locator('.pstep .tok:not(.used)').filter({ hasText: new RegExp('^' + alts[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).first();
          await t.click();
        }
      } else if (step.k === 'parsons') {
        for (const line of step.lines) {
          const idx = await p.evaluate(line => [...document.querySelectorAll('.pstep .plines .pline')].findIndex(b => b.textContent === line), line);
          if (idx < 0) { problems.push(`${L.id} step ${i + 1}: thiếu dòng ${line}`); break; }
          await p.locator('.pstep .plines .pline').nth(idx).click();
        }
      } else if (step.k === 'code') {
        await p.evaluate(sol => { const ta = document.querySelector('.pstep textarea.ed-ta'); ta.value = sol; ta.dispatchEvent(new Event('input', { bubbles: true })); }, step.solution);
      }
      if (step.k !== 'card') {
        await main.click();
        try { await p.waitForSelector('.pfoot.ok', { timeout: 40000 }); }
        catch (e) {
          const v = await p.locator('.pfoot .verdict').textContent().catch(() => '');
          const t = await p.locator('.pstep .tests').textContent().catch(() => '');
          problems.push(`${L.id} step ${i + 1} (${step.k} ${step.id}): không đạt: ${v} ${t.slice(0, 300)}`);
          await p.screenshot({ path: `${shots}/${mode}-FAIL-${L.id}-${i + 1}.png` });
          break;
        }
        if (process.env.SHOTS && (only.length || L.id === lessons[0].id)) await p.screenshot({ path: `${shots}/${mode}-${L.id}-${String(i + 1).padStart(2, '0')}-${step.k}-ok.png` });
      }
      await main.click();
    }
    const done = await p.locator('.grade').count();
    if (done) { await p.waitForTimeout(shot < 1 || only.length ? 1400 : 0); if (shot++ < 1 || only.length) await p.screenshot({ path: `${shots}/${mode}-${L.id}-grade.png` }); }
    else problems.push(`${L.id}: chưa tới màn hình điểm`);
    console.log(L.id, done ? 'xong' : 'DỞ');
  }
  for (const h of ['on-tap', 'san-choi', 'so-tay', 'them', 'meo-hoc', 'tu-lieu', 'cai-dat', 'cai-app', 'chuyen-may', 'gioi-thieu', 'hoc']) {
    await p.evaluate(h => { location.hash = '#' + h; }, h);
    await p.waitForTimeout(250);
    await p.screenshot({ path: `${shots}/${mode}-page-${h}.png` });
  }
  console.log(problems.length ? 'VẤN ĐỀ:\n' + problems.join('\n') : 'Không có lỗi.');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
