// Chạy thử các phần mới của bản 1.2 trong Chrome không giao diện:
// nút quay lại bước trước, danh sách các bước, xem lại bài đã học, làm lại để tính điểm, phần luyện thêm.
// Dùng: NODE_PATH=... node tools/t_nav.cjs [mobile|desktop] [shots-dir]
const { chromium } = require('playwright');
const fs = require('fs');
const mode = process.argv[2] || 'mobile';
const shots = process.argv[3] || '/tmp/shots-nav';
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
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
  const check = (ok, what) => { console.log((ok ? '  được  ' : '  HỎNG  ') + what); if (!ok) problems.push(what); };
  const shot = name => p.screenshot({ path: `${shots}/${mode}-${name}.png` });
  const go = async h => { await p.evaluate(h => { location.hash = h; }, h); };
  const state = () => p.evaluate(() => {
    const q = s => document.querySelector(s);
    return {
      count: q('.pcount') ? q('.pcount').textContent.trim() : '',
      main: q('#main-action') ? q('#main-action').textContent : '',
      mainOff: q('#main-action') ? q('#main-action').disabled : null,
      prevOff: q('#prev-step') ? q('#prev-step').disabled : null,
      nextHidden: q('#next-step') ? q('#next-step').hidden : null,
      review: !!q('.pstep .kind .chip'),
      grade: q('.grade') ? q('.grade').textContent : '',
    };
  });
  const stepOf = (id, key, i) => p.evaluate(([id, key, i]) => JSON.parse(JSON.stringify(HP.debug.lessons().find(l => l.id === id)[key][i])), [id, key, i]);

  // Trả lời đúng bước đang hiện (không bấm Kiểm tra).
  async function answer(step) {
    if (step.k === 'mcq' || step.k === 'predict') {
      const want = step.opts[step.ans];
      const idx = await p.evaluate(([want, isOut]) => {
        const bs = [...document.querySelectorAll('.pstep .opt')];
        const tmp = document.createElement('div'); tmp.innerHTML = want;
        return bs.findIndex(b => isOut ? b.querySelector('pre').textContent === want : b.querySelector('.grow').textContent === tmp.textContent);
      }, [want, step.k === 'predict']);
      await p.locator('.pstep .opt').nth(idx).click();
    } else if (step.k === 'fill') {
      for (const alts of step.answers) {
        await p.locator('.pstep .tok:not(.used)').filter({ hasText: new RegExp('^' + alts[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }).first().click();
      }
    } else if (step.k === 'parsons') {
      for (const line of step.lines) {
        const idx = await p.evaluate(line => [...document.querySelectorAll('.pstep .plines .pline')].findIndex(b => b.textContent === line), line);
        await p.locator('.pstep .plines .pline').nth(idx).click();
      }
    } else if (step.k === 'code') {
      await p.evaluate(sol => { const ta = document.querySelector('.pstep textarea.ed-ta'); ta.value = sol; ta.dispatchEvent(new Event('input', { bubbles: true })); }, step.solution);
    }
  }
  // Làm đúng từ bước `from` đến hết (hoặc đến trước bước `to`).
  async function solve(id, key, from, to) {
    const n = await p.evaluate(([id, key]) => HP.debug.lessons().find(l => l.id === id)[key].length, [id, key]);
    for (let i = from; i < (to === undefined ? n : to); i++) {
      await p.waitForFunction(i => document.querySelector('.pcount').textContent.trim().startsWith((i + 1) + '/'), i);
      const step = await stepOf(id, key, i);
      if (step.k !== 'card') {
        await answer(step);
        await p.click('#main-action');
        await p.waitForSelector('.pfoot.ok', { timeout: 40000 });
      }
      await p.click('#main-action');
    }
  }

  await p.goto(BASE);
  await p.waitForSelector('.chapter');
  const L = await p.evaluate(() => { const l = HP.debug.lessons()[0]; return { id: l.id, n: l.steps.length, x: l.extra.length }; });

  console.log('1. Trang Học khi chưa học bài nào');
  let s = await p.evaluate(id => ({ locked: document.querySelectorAll('.extra.locked').length, open: document.querySelectorAll('a.extra').length, lessons: document.querySelectorAll('a.lesson').length }), L.id);
  check(s.locked === s.lessons && s.open === 0, `mỗi bài có một dòng Luyện thêm đang khóa (${s.locked}/${s.lessons})`);

  console.log('2. Quay lại bước trước trong lúc học');
  await go('#bai-' + L.id);
  await p.waitForSelector('.player');
  s = await state();
  check(s.count === `1/${L.n}` && s.prevOff === true && s.nextHidden === true, 'bước 1: nút quay lại tắt, chưa có nút sang bước sau');
  await solve(L.id, 'steps', 0, 2);
  s = await state();
  check(s.count === `3/${L.n}`, 'làm xong bước 1 và 2, đang ở bước 3');
  await p.click('#prev-step');
  await p.click('#prev-step');
  s = await state();
  check(s.count === `1/${L.n}` && s.review && s.main === 'Tiếp tục' && s.nextHidden === false, 'quay về bước 1: có nhãn Xem lại, có nút sang bước sau');
  await shot('01-xem-lai-buoc-truoc');
  await p.click('#next-step');
  s = await state();
  check(s.count === `2/${L.n}` && s.review && s.main === 'Tiếp tục' && s.mainOff === false, 'bước 2 là bài tập đã làm: xem lại được, bấm Tiếp tục là đi tiếp');
  await p.click('#main-action');
  s = await state();
  check(s.count === `3/${L.n}` && !s.review && s.nextHidden === true, 'trở lại bước 3 là bước đang học, không còn nhãn Xem lại');
  await solve(L.id, 'steps', 2, 3);
  s = await state();
  check(s.count === `4/${L.n}` && s.main === 'Kiểm tra' && s.mainOff === true, 'bước 4 là bài tập chưa làm: phải chọn đáp án và Kiểm tra');
  await p.click('#prev-step');
  await p.click('#next-step');
  s = await state();
  check(s.count === `4/${L.n}` && !s.review && s.main === 'Kiểm tra' && s.mainOff === true && s.nextHidden === true, 'xem lại bước 3 rồi trở về: bước 4 vẫn phải làm mới được đi tiếp');

  console.log('3. Danh sách các bước');
  await p.click('.pcount');
  await p.waitForSelector('.psteps');
  s = await p.evaluate(() => ({ n: document.querySelectorAll('.psteps li').length, off: document.querySelectorAll('.psteps li button:disabled').length, cur: document.querySelector('.psteps .cur .n').textContent, bodyHidden: getComputedStyle(document.querySelector('.pbody')).display === 'none' }));
  check(s.n === L.n && s.off === L.n - 4 && s.cur === '4' && s.bodyHidden, `danh sách có ${s.n} bước, ${s.off} bước chưa tới bị khóa`);
  await shot('02-danh-sach-buoc');
  await p.locator('.psteps li button').nth(0).click();
  s = await state();
  check(s.count === `1/${L.n}` && s.review && (await p.locator('.psteps').count()) === 0, 'bấm bước 1 trong danh sách: mở bước 1 để xem lại');
  await p.click('.pcount');
  await p.click('.pcount');
  check((await p.locator('.psteps').count()) === 0, 'bấm lại ô số bước thì đóng danh sách');

  console.log('4. Thoát giữa chừng rồi vào lại');
  await p.click('.ptop .iconbtn');
  await p.waitForSelector('.chapter');
  await go('#bai-' + L.id);
  await p.waitForSelector('.player');
  s = await state();
  check(s.count === `4/${L.n}` && s.prevOff === false, 'vào lại đúng bước 4, vẫn quay lại được các bước trước');
  await p.click('#prev-step');
  s = await state();
  check(s.count === `3/${L.n}` && s.review, 'sau khi vào lại vẫn xem lại được bước 3');

  console.log('5. Làm lại một bài tập đã qua thì không cộng điểm');
  const stepA = await stepOf(L.id, 'steps', 1);
  const xp0 = await p.evaluate(() => HP.store.xpToday());
  await p.click('#prev-step');
  s = await state();
  check(s.count === `2/${L.n}` && s.review && s.main === 'Tiếp tục', 'bài tập ở bước 2 hiện lại ở chế độ xem lại');
  await answer(stepA);
  s = await state();
  check(s.main === 'Kiểm tra' && s.mainOff === false, 'chọn đáp án ở bước xem lại thì có nút Kiểm tra');
  await p.click('#main-action');
  await p.waitForSelector('.pfoot.ok');
  const v = await p.locator('.pfoot .verdict').textContent();
  const xp1 = await p.evaluate(() => HP.store.xpToday());
  check(/Đúng rồi/.test(v) && !/điểm/.test(v) && xp0 === xp1, 'làm lại đúng: báo Đúng rồi, không cộng thêm điểm');
  await p.click('#main-action');
  await p.click('#next-step');

  console.log('6. Học xong bài');
  await solve(L.id, 'steps', 3);
  await p.waitForSelector('.grade');
  s = await p.evaluate(id => ({ extraBtn: !!document.querySelector(`.pfoot a[href="#luyen-${id}"]`), txt: document.querySelector('.pfoot').textContent, countOff: document.querySelector('.pcount').disabled }), L.id);
  check(s.extraBtn && /Luyện thêm: \d+ bài tập/.test(s.txt), 'màn hình điểm có nút Luyện thêm của bài này');
  await p.waitForTimeout(1200);
  await shot('03-xong-bai');
  await go('#hoc');
  await p.waitForSelector('.chapter');
  s = await p.evaluate(id => ({ row: (document.querySelector(`a.extra[href="#luyen-${id}"]`) || {}).textContent || '', more: [...document.querySelectorAll('.sheet.row')].map(x => x.textContent).find(t => /Luyện thêm: còn/.test(t)) || '' }), L.id);
  check(/chưa làm/.test(s.row), 'trang Học: dòng Luyện thêm của bài đã mở, ghi "chưa làm"');
  check(new RegExp(`còn ${L.x} bài tập`).test(s.more), `trang Học có thẻ "Luyện thêm: còn ${L.x} bài tập"`);
  await shot('04-trang-hoc-co-luyen-them');

  console.log('7. Mở lại bài đã học để xem lý thuyết');
  await go('#bai-' + L.id);
  await p.waitForSelector('.player');
  s = await state();
  check(s.count === `1/${L.n}` && s.review && s.nextHidden === false, 'bài đã học mở ở chế độ xem lại, từ bước 1');
  await p.click('.pcount');
  s = await p.evaluate(() => ({ off: document.querySelectorAll('.psteps li button:disabled').length }));
  check(s.off === 0, 'danh sách bước: mở được mọi bước');
  await p.locator('.psteps li button').nth(L.n - 1).click();
  s = await state();
  check(s.count === `${L.n}/${L.n}` && s.review, 'nhảy thẳng tới bước cuối');
  await p.click('#next-step');
  await p.waitForSelector('.grade');
  s = await state();
  check(/Đã xem lại bài/.test(s.grade) && (await p.locator('#retake').count()) === 1, 'hết bài xem lại: có nút Làm lại từ đầu để tính điểm');
  await shot('05-da-xem-lai');
  const rec0 = await p.evaluate(id => JSON.stringify(HP.store.get().lessons[id]), L.id);
  await p.click('#retake');
  await p.waitForSelector('#main-action');
  s = await state();
  check(s.count === `1/${L.n}` && !s.review && s.nextHidden === true, 'làm lại từ đầu: trở về chế độ làm bài tính điểm');
  await p.click('.ptop .iconbtn');
  await p.waitForSelector('.chapter');
  const rec1 = await p.evaluate(id => JSON.stringify(HP.store.get().lessons[id]), L.id);
  check(rec0 === rec1, 'bỏ dở lượt làm lại thì điểm cũ của bài vẫn giữ nguyên');

  console.log('8. Luyện thêm: làm dở, thoát, vào lại');
  await p.evaluate(() => { const st = HP.store.get(); st.pos = null; HP.store.save(true); });
  await go('#luyen-' + L.id);
  await p.waitForSelector('.player');
  s = await state();
  check(s.count === `1/${L.x}`, 'mở phần luyện thêm ở bài tập 1');
  await shot('06-luyen-them');
  await solve(L.id, 'extra', 0, 2);
  await p.click('.ptop .iconbtn');
  await p.waitForSelector('.chapter');
  s = await p.evaluate(id => (document.querySelector(`a.extra[href="#luyen-${id}"]`) || {}).textContent || '', L.id);
  check(new RegExp(`làm 2/${L.x}`).test(s), `trang Học ghi "làm 2/${L.x}"`);
  await go('#luyen-' + L.id);
  await p.waitForSelector('.player');
  s = await state();
  check(s.count === `3/${L.x}`, 'vào lại: tiếp tục từ bài tập 3');
  await solve(L.id, 'extra', 2);
  await p.waitForSelector('.grade');
  s = await state();
  check(/Xong phần luyện thêm/.test(s.grade), 'làm hết thì tới màn hình điểm của phần luyện thêm');
  await p.waitForTimeout(1200);
  await shot('07-xong-luyen-them');
  await go('#hoc');
  await p.waitForSelector('.chapter');
  s = await p.evaluate(id => ({ row: (document.querySelector(`a.extra[href="#luyen-${id}"]`) || {}).textContent || '', rec: HP.store.get().extras[id] }), L.id);
  check(/xong, 10đ/.test(s.row) && s.rec && s.rec.score === 10, 'trang Học ghi "xong, 10đ": điểm 10 vì làm đúng cả từ lần đầu');
  await shot('08-trang-hoc-sau-luyen-them');
  await go('#luyen-' + L.id);
  await p.waitForSelector('.player');
  s = await state();
  check(s.review && s.count === `1/${L.x}`, 'mở lại phần luyện thêm đã xong: chế độ xem lại');
  await p.click('.ptop .iconbtn');

  console.log('9. Mã chuyển máy mang theo phần luyện thêm');
  await p.waitForSelector('.chapter');
  s = await p.evaluate(id => !!(HP.store.shareable().extras || {})[id], L.id);
  check(s, 'tiến độ luyện thêm nằm trong dữ liệu chuyển máy');

  console.log(problems.length ? '\nVẤN ĐỀ:\n' + problems.join('\n') : '\nKhông có lỗi.');
  await b.close();
  process.exit(problems.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
