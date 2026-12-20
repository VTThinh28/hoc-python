// Thử các phần ngoài bài học: Sân chơi (có input), Ôn tập, Sổ tay, Cài đặt, Chuyển máy.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'], proxy: process.env.VIA_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } : undefined });
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const problems = [];
  p.on('console', m => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
  p.on('pageerror', e => problems.push('pageerror: ' + e.message));
  await p.goto(BASE);
  await p.waitForSelector('.chapter');

  // Mục đầu tiên trên màn hình Học: hướng dẫn cài Python
  const first = await p.evaluate(() => { const a = document.querySelector('.view > .sheet'); return a ? a.getAttribute('href') + ' | ' + a.querySelector('.chip').textContent : 'không có'; });
  await p.click('.startcard');
  await p.waitForSelector('.grouphead');
  const guide = await p.evaluate(() => ({
    groups: [...document.querySelectorAll('.grouphead')].map(h => h.textContent),
    items: document.querySelectorAll('details.acc').length,
    open: [...document.querySelectorAll('details.acc[open] > summary')].map(x => x.textContent),
    seen: !!HP.store.get().guide
  }));
  await p.locator('details.acc').nth(8).locator('summary').click();
  const cmd = await p.locator('details.acc').nth(8).locator('pre.cmd').textContent();
  console.log('Bắt đầu ở đây: thẻ đầu', first, '| nhóm', guide.groups.length, '| mục', guide.items, '| mở sẵn', JSON.stringify(guide.open), '| lệnh mẫu:', cmd, '| đã ghi nhớ:', guide.seen);
  if (first.indexOf('#cai-python') !== 0 || guide.groups.length !== 3 || guide.items < 10 || !guide.seen) problems.push('trang cài Python không đủ nội dung');
  await p.click('a.btn.primary.wide');
  await p.waitForSelector('.chapter');
  console.log('Sau khi xem: nhãn thẻ đầu =', await p.textContent('.startcard .chip'));

  // Sân chơi: chạy ví dụ mặc định có input()
  await p.evaluate(() => { location.hash = '#san-choi'; });
  await p.waitForSelector('#play-code');
  await p.locator('.runbar .btn.primary').first().click();
  await p.waitForSelector('.console .ask input', { timeout: 30000 });
  await p.locator('.console .ask input').fill('7');
  await p.locator('.console .ask button').click();
  await p.waitForFunction(() => /7 x 10 = 70/.test(document.querySelector('.console').textContent), null, { timeout: 15000 });
  console.log('Sân chơi: chạy có input được');
  await p.screenshot({ path: '/tmp/shots/misc-play.png' });
  // vòng lặp vô hạn rồi bấm Dừng
  await p.evaluate(() => { const ta = document.querySelector('#play-code'); ta.value = 'while True:\n    pass\n'; ta.dispatchEvent(new Event('input', { bubbles: true })); });
  await p.locator('.runbar .btn.primary').first().click();
  await p.waitForTimeout(700);
  await p.locator('.runbar .btn', { hasText: 'Dừng' }).click();
  await p.waitForFunction(() => /Đã dừng/.test(document.querySelector('.console').textContent), null, { timeout: 8000 });
  console.log('Sân chơi: dừng được vòng lặp vô hạn');
  await p.evaluate(() => { const ta = document.querySelector('#play-code'); ta.value = 'print(2 ** 100)\n'; ta.dispatchEvent(new Event('input', { bubbles: true })); });
  await p.locator('.runbar .btn.primary').first().click();
  await p.waitForFunction(() => /1267650600228229401496703205376/.test(document.querySelector('.console').textContent), null, { timeout: 20000 });
  console.log('Sân chơi: chạy lại được sau khi dừng');
  await p.locator('.runbar .btn', { hasText: 'Lưu' }).click();
  await p.waitForTimeout(300);
  console.log('Sân chơi: số đoạn đã lưu =', await p.evaluate(() => HP.store.get().snippets.length));

  // Học một bài rồi luyện thêm ở Ôn tập
  await p.evaluate(() => {
    const L = HP.debug.lessons()[0];
    HP.store.lessonDone(L.id, 10, L.steps.filter(s => s.k !== 'card').map(s => s.id));
    location.hash = '#on-tap';
  });
  await p.waitForTimeout(300);
  await p.locator('a.btn', { hasText: /Luyện thêm|Ôn ngay/ }).click();
  await p.waitForSelector('.player');
  await p.screenshot({ path: '/tmp/shots/misc-review.png' });
  console.log('Ôn tập: mở được phiên luyện, tiêu đề bước:', (await p.locator('.player .kind, .player .label').first().textContent().catch(() => '')).trim());
  await p.locator('.player button[aria-label]').first().click().catch(() => {});
  await p.waitForTimeout(300);

  // Sổ tay: mở mục đầu, chạy ví dụ, tìm kiếm
  await p.evaluate(() => { location.hash = '#so-tay'; });
  await p.waitForSelector('#cheat-search');
  await p.locator('details.acc summary').first().click();
  await p.locator('details.acc .runbox .btn.primary').first().click();
  await p.waitForFunction(() => /Xin chào/.test(document.querySelector('details.acc .console').textContent), null, { timeout: 15000 });
  await p.locator('#cheat-search').fill('f-string');
  await p.waitForTimeout(200);
  console.log('Sổ tay: chạy ví dụ được; tìm "f-string" còn', await p.locator('details.acc:not([hidden])').count(), 'mục');
  await p.screenshot({ path: '/tmp/shots/misc-cheat.png' });

  // Cài đặt: đổi giao diện tối
  await p.evaluate(() => { location.hash = '#cai-dat'; });
  await p.waitForTimeout(300);
  await p.locator('.seg button', { hasText: 'Tối' }).click();
  await p.waitForTimeout(200);
  console.log('Cài đặt: data-theme =', await p.evaluate(() => document.documentElement.getAttribute('data-theme')));
  await p.screenshot({ path: '/tmp/shots/misc-settings.png' });

  // Chuyển máy: xuất mã rồi nhập lại
  const code = await p.evaluate(() => HP.store.exportCode());
  const ok = await p.evaluate(c => HP.store.importCode(c), code);
  console.log('Chuyển máy: mã dài', code.length, 'ký tự, nhập lại', ok ? 'được' : 'KHÔNG được');
  console.log(problems.length ? 'VẤN ĐỀ:\n' + problems.join('\n') : 'Không có lỗi.');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
