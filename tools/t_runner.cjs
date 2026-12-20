const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const p = await b.newPage();
  p.on('console', m => console.log('[console]', m.text()));
  p.on('pageerror', e => console.log('[pageerror]', e.message));
  await p.goto('http://127.0.0.1:8765/t.html');
  const t0 = Date.now();
  const v = await p.evaluate(() => HP.runner.start());
  console.log('ready', v, Date.now() - t0, 'ms');
  const cases = [
    { code: 'print("Xin chào", 2**10)\nprint(7//2, 7%2, 7/2)' },
    { code: 'ten = input("Tên: ")\ntuoi = int(input("Tuổi: "))\nprint(f"{ten} năm sau {tuoi+1} tuổi")', stdin: ['An'], echo: true },
    { code: 'ten = input("Tên: ")\ntuoi = int(input("Tuổi: "))\nprint(f"{ten} năm sau {tuoi+1} tuổi")', stdin: ['An', '12'], echo: true },
    { code: 'x = 5\nprint(x +)' },
    { code: 'def f(a):\n    return 10 / a\n\nprint(f(2))\nprint(f(0))' },
    { code: 'print(diem)' },
    { code: 'import math, random, fractions, statistics\nprint(math.gcd(12, 18), fractions.Fraction(6, 8), statistics.mean([7, 8, 9]))\nprint(random.randint(1, 10))', seed: 1 },
    { code: 'def ucln(a, b):\n    while b:\n        a, b = b, a % b\n    return a', post: 'print(ucln(12, 18))\nprint(ucln(7, 5))' },
    { code: 'with open("diem.txt", "w", encoding="utf-8") as f:\n    f.write("An,8\\nBình,9\\n")\nfor dong in open("diem.txt", encoding="utf-8"):\n    print(dong.strip().split(","))' },
    { code: 'while True:\n    print("a" * 1000)' },
  ];
  for (const c of cases) {
    const r = await p.evaluate(c => HP.runner.run(c, 8000), c);
    console.log(JSON.stringify(r).slice(0, 700));
  }
  let t1 = Date.now();
  const r = await p.evaluate(() => HP.runner.run({ code: 'while True:\n    pass' }, 1500));
  console.log('loop ->', JSON.stringify(r), Date.now() - t1, 'ms');
  t1 = Date.now();
  const r2 = await p.evaluate(() => HP.runner.run({ code: 'print("sống lại")' }, 20000));
  console.log('after restart ->', JSON.stringify(r2), Date.now() - t1, 'ms');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
