// فحص شامل لـ AI Nile في متصفح حقيقي (Playwright) — يشمل الاشتراك بمحاكاة إضافة PlayBilling
// تشغيل: node tests/e2e.mjs www   → لقطات في e2e-screens/ ويفشل عند أي خطأ
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const DIR = path.resolve(process.argv[2] || 'www'), OUT = path.resolve(process.env.SHOTS || 'e2e-screens');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const base = `http://localhost:${srv.address().port}/index.html`;
const fails = []; let n = 0;
const check = (ok, msg) => { if (ok) console.log('  ✓', msg); else { console.log('  ✗', msg); fails.push(msg); } };

// محاكاة الإضافة الأصلية: ok = أسعار وشراء ناجح، unavailable = BILLING_UNAVAILABLE، hang = لا رد أبداً
const mockScript = mode => `(() => {
  const L = {}; const fire = (e, d) => (L[e] || []).forEach(f => f(d));
  const offers = [
    { basePlanId: 'monthly', offerId: null, offerToken: 'tm', phases: [{ price: 'US$1.99', micros: 1990000, currency: 'USD', period: 'P1M' }] },
    { basePlanId: 'yearly', offerId: null, offerToken: 'ty', phases: [{ price: 'US$14.99', micros: 14990000, currency: 'USD', period: 'P1Y' }] },
    { basePlanId: 'yearly', offerId: 'trial7d', offerToken: 'ty7', phases: [{ price: 'Free', micros: 0, currency: 'USD', period: 'P1W' }, { price: 'US$14.99', micros: 14990000, currency: 'USD', period: 'P1Y' }] }];
  let owned = JSON.parse(sessionStorage.getItem('mockOwned') || '[]');
  window.__bought = null;
  const PB = {
    addListener: (e, f) => { (L[e] = L[e] || []).push(f); return Promise.resolve({ remove() {} }); },
    connect: () => ${mode === 'hang' ? 'new Promise(() => {})' : 'Promise.resolve({ code: "OK", responseCode: 0 })'},
    getProducts: ({ ids }) => Promise.resolve(${mode === 'unavailable'
      ? '{ code: "BILLING_UNAVAILABLE", responseCode: 3, debugMessage: "Billing Unavailable", products: [], unfetched: [] }'
      : '{ code: "OK", responseCode: 0, products: [{ productId: ids[0], offers }], unfetched: [] }'}),
    getPurchases: () => Promise.resolve({ code: "OK", purchases: owned }),
    purchase: ({ productId, offerToken }) => { window.__bought = offerToken; owned = [{ products: [productId], state: 1, acknowledged: false, token: 'x' }]; sessionStorage.setItem('mockOwned', JSON.stringify(owned));
      const r = { code: "OK", responseCode: 0, purchases: owned }; setTimeout(() => fire('purchasesUpdated', r), 10); return Promise.resolve(r); },
    manage: () => Promise.resolve()
  };
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { PlayBilling: PB } };
})();`;

const browser = await chromium.launch();
async function newApp(mode, progress = true) {
  const pg = await browser.newPage({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2 });
  pg.on('pageerror', e => fails.push(`[${mode}] pageerror: ${e.message}`));
  pg.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_FAILED|net::/.test(m.text())) fails.push(`[${mode}] console: ${m.text()}`); });
  await pg.route('**/*', r => r.request().url().startsWith('http://localhost') ? r.continue() : r.abort());
  if (mode !== 'web') await pg.addInitScript(mockScript(mode));
  if (progress) await pg.addInitScript(() => { const d = {}; const t = new Date(); for (let i = 0; i < 6; i++) { const x = new Date(t - i * 864e5); d[`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`] = 2; }
    if (!localStorage.getItem('ainile.v2')) localStorage.setItem('ainile.v2', JSON.stringify({ name: 'سارة', onboarded: true, goal: 2, done: Object.fromEntries([...Array(17)].map((_, i) => [i, 1])), days: d, ach: { a1: 1, a2: 1, a4: 1, a9: 1 } })); });
  await pg.goto(base); await pg.waitForTimeout(1900);
  return pg;
}
const shot = async (pg, name) => { await pg.waitForTimeout(450); await pg.screenshot({ path: path.join(OUT, `${String(++n).padStart(2, '0')}-${name}.png`) }); };
const ev = (pg, js) => pg.evaluate(js);

console.log('▶ web (وضع المتصفح)');
let pg = await newApp('web');
for (const [k, t] of [['home', 'الرئيسية'], ['courses', 'الدورات'], ['practice', 'التدريب'], ['me', 'حسابي']]) {
  await ev(pg, `go('${k}')`); await pg.waitForTimeout(250);
  check((await pg.locator('#main').innerText()).length > 50, `تبويب ${t} يعرض محتوى`); await shot(pg, `tab-${k}`);
}
await ev(pg, `go('home');openDrawer()`); check(await pg.locator('#drawer.on').count() === 1, 'القائمة الجانبية تفتح'); await shot(pg, 'drawer');
await ev(pg, `closeDrawer()`); await pg.waitForTimeout(400); check(await pg.locator('#drawer.on').count() === 0, 'القائمة الجانبية تتقفل');
await ev(pg, `openAbout()`); check(await pg.locator('.about').count() === 1, 'صفحة عن التطبيق'); await shot(pg, 'about'); await ev(pg, 'closeSheet()');
await ev(pg, `openCourse(0)`); await pg.waitForTimeout(400); check(await pg.locator('#course.on').count() === 1, 'صفحة الدورة'); await shot(pg, 'course');
await ev(pg, `openL(lessonsOf(0)[0])`); await pg.waitForTimeout(400); check((await pg.locator('#lbody').innerText()).length > 100, 'الدرس يعرض نصه'); check(await pg.locator('#lbody .lfig svg').count() === 1, 'الدرس فيه رسم توضيحي'); await shot(pg, 'lesson');
await ev(pg, `startQuiz()`); await ev(pg, `selQ(R.qs[0].ans)`); await pg.locator('#lcomplete .btn.ac').click(); await pg.waitForTimeout(300);
check((await pg.locator('#qfb').innerText()).length > 0, 'الإجابة تعرض شرحاً'); await shot(pg, 'quiz');
await ev(pg, `closeTop();closeTop()`);
await ev(pg, `openPaywall()`); check(await pg.locator('#pwbox .plan').count() === 2, 'شاشة الاشتراك بخطتين'); await shot(pg, 'paywall-web');
await ev(pg, `Billing.buy('ANNUAL')`); await pg.waitForTimeout(300); check(await ev(pg, 'isPro()'), 'وضع التجربة يفعّل Pro'); await ev(pg, 'S.pro=false;save();render()');
await ev(pg, `startReview()`); await pg.waitForTimeout(300); await shot(pg, 'review'); await ev(pg, 'closeTop()');
// الدورات المدفوعة مقفولة بدون اشتراك
const proP = await ev(pg, 'PATHS.findIndex(p=>p.pro)');
check(await ev(pg, `pathLocked(${proP})`), 'دورة Pro مقفولة بدون اشتراك');

// كل دروس التطبيق: كل درس يعرض رسماً بدون أخطاء
const figInfo = await ev(pg, `(()=>{let ok=0,bad=[];for(let i=0;i<L.length;i++){const h=lessonFig(i);if(h.includes('<svg'))ok++;else bad.push(i)}return {ok,bad,n:L.length}})()`);
check(figInfo.ok === figInfo.n, `رسم توضيحي لكل الدروس (${figInfo.ok}/${figInfo.n})`);
const mapInfo = await ev(pg, `(()=>{let ok=0,bad=[];for(let i=0;i<L.length;i++){const h=lessonMap(i);if(h.includes('lm-node')&&!/undefined|NaN/.test(h))ok++;else bad.push(i)}return {ok,bad,n:L.length}})()`);
check(mapInfo.ok === mapInfo.n, `ملخّص بصري لكل الدروس (${mapInfo.ok}/${mapInfo.n})` + (mapInfo.bad.length ? ' ناقص: ' + mapInfo.bad.slice(0, 10).join(',') : ''));
// لقطات قريبة للرسوم والملخّص في 4 دروس
await ev(pg, 'S.pro=true;S.bonusXp=5000');
for (const li of [1, 20, 60, 150]) {
  await ev(pg, `closeTop();closeTop();openL(${li})`); await pg.waitForTimeout(1600);
  const f = pg.locator('#lbody .lfig'); if (await f.count()) await f.screenshot({ path: path.join(OUT, `00-fig-l${li}.png`) });
  const m = pg.locator('#lbody .lmap'); check(await m.count() === 1, `ملخّص الدرس ${li} ظاهر`);
  await m.scrollIntoViewIfNeeded(); await pg.waitForTimeout(1500); await m.screenshot({ path: path.join(OUT, `00-map-l${li}.png`) });
}
await ev(pg, 'closeTop();closeTop();S.pro=false;S.bonusXp=0;save();render()');
await pg.close();
// معرض كل الرسوم (للمراجعة البصرية)
for (const th of ['dark', 'light']) {
  const g = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  g.on('pageerror', e => fails.push('[gallery] ' + e.message));
  await g.route('**/*', r => r.request().url().startsWith('http://localhost') ? r.continue() : r.abort());
  await g.addInitScript(t => localStorage.setItem('ainile.v2', JSON.stringify({ onboarded: true, theme: t })), th);
  await g.goto(base); await g.waitForTimeout(1600);
  await g.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;top:0;left:0;right:0;z-index:99999;background:var(--bg);display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:8px';
    d.innerHTML = Object.keys(FIGS).map(k => FK.svg([].concat(FIGS[k]()).join(''), k + ': ' + (FIG_CAP[k] || ''))).join(''); document.body.style.overflow = 'visible'; document.body.appendChild(d);
    document.documentElement.style.height = 'auto'; document.body.style.height = 'auto'; document.getElementById('app').style.display = 'none'; });
  await g.waitForTimeout(2500); await g.screenshot({ path: path.join(OUT, `00-figs-${th}.png`), fullPage: true }); await g.close();
}

console.log('▶ native ok (أسعار وشراء)');
pg = await newApp('ok');
await pg.waitForTimeout(400);
check(await ev(pg, 'PlayBill.status') === 'ready', 'الأسعار وصلت من Google Play (محاكاة)');
await ev(pg, `openPaywall()`); await pg.waitForTimeout(300);
const txt = await pg.locator('#pwbox').innerText();
check(txt.includes('US$14.99') && txt.includes('US$1.99'), 'الشاشة تعرض أسعار Google Play');
check(txt.includes('7 أيام'), 'التجربة المجانية 7 أيام تظهر على السنوي');
await shot(pg, 'paywall-native');
await pg.locator('.pw-cta').click(); await pg.waitForTimeout(500);
check(await ev(pg, 'window.__bought') === 'ty7', 'الشراء استخدم عرض التجربة المجانية');
check(await ev(pg, 'isPro()'), 'Pro اتفعّل بعد الشراء');
check(!(await ev(pg, `pathLocked(${proP})`)), 'دورة Pro اتفتحت');
await shot(pg, 'after-buy');
await ev(pg, `go('me')`); await shot(pg, 'me-pro');
await ev(pg, `openPaywall();pickPlan('MONTHLY')`); await pg.waitForTimeout(200); await shot(pg, 'paywall-monthly'); await ev(pg, 'closeSheet()');
// بعد إعادة التشغيل يبقى Pro (من الذاكرة ثم من Google Play)
await pg.reload(); await pg.waitForTimeout(2000);
check(await ev(pg, 'isPro()'), 'Pro باقي بعد إعادة فتح التطبيق');
await pg.close();

console.log('▶ native unavailable (BILLING_UNAVAILABLE)');
pg = await newApp('unavailable');
await ev(pg, `openPaywall()`); await pg.waitForTimeout(500);
const t2 = await pg.locator('#pwbox').innerText();
check(t2.includes('الأسعار لم تصل') && t2.includes('تفاصيل للدعم'), 'رسالة واضحة + تفاصيل للدعم عند عدم توفر الدفع');
check(await pg.locator('.pw-cta[disabled]').count() === 1, 'زر الشراء مقفول بدون أسعار');
await shot(pg, 'paywall-unavailable');
await ev(pg, `Billing.support()`); await pg.waitForTimeout(300);
const sup = await pg.locator('pre.sup').innerText();
check(sup.includes('BILLING_UNAVAILABLE') && sup.includes('ainile_pro'), 'تفاصيل الدعم فيها رمز الخطأ والمنتج');
await shot(pg, 'support');
await pg.close();

console.log('▶ native hang (Google Play ما بيرد)');
pg = await newApp('hang');
await ev(pg, `openPaywall()`); await pg.waitForTimeout(1500);
check((await pg.locator('#pwbox').innerText()).includes('جارٍ تحميل الأسعار'), 'حالة التحميل تظهر');
await pg.waitForTimeout(12500);
check((await pg.locator('#pwbox').innerText()).includes('الأسعار لم تصل'), 'بعد 12 ثانية تظهر رسالة واضحة');
await shot(pg, 'paywall-timeout');
await pg.close();

await browser.close(); srv.close();
console.log(fails.length ? `\n✗ ${fails.length} مشكلة:\n- ` + fails.join('\n- ') : '\n✓ كل الفحوصات نجحت');
process.exit(fails.length ? 1 : 0);
