// لقطات متجر Google Play (1080×1920) من التطبيق الحقيقي
// تشغيل: node tests/store-shots.mjs www → store-screens/
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const DIR = path.resolve(process.argv[2] || 'www'), OUT = path.resolve(process.env.OUT || 'store-screens');
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
const base = `http://localhost:${srv.address().port}`;
const browser = await chromium.launch();
const app = await browser.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2.4 });
app.on('pageerror', e => console.log('PAGEERR', e.message));
await app.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
// إضافة دفع وهمية بأسعار للعرض فقط (لقطات)
await app.addInitScript(() => {
  const offers = [{ basePlanId: 'monthly', offerToken: 'm', phases: [{ price: 'US$1.99', micros: 1990000, currency: 'USD', period: 'P1M' }] },
    { basePlanId: 'yearly', offerToken: 'y', phases: [{ price: 'US$14.99', micros: 14990000, currency: 'USD', period: 'P1Y' }] },
    { basePlanId: 'yearly', offerId: 'trial7d', offerToken: 't', phases: [{ price: 'Free', micros: 0, currency: 'USD', period: 'P1W' }, { price: 'US$14.99', micros: 14990000, currency: 'USD', period: 'P1Y' }] }];
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { PlayBilling: {
    addListener: () => Promise.resolve({ remove() {} }), connect: () => Promise.resolve({ code: 'OK' }),
    getProducts: ({ ids }) => Promise.resolve({ code: 'OK', products: [{ productId: ids[0], offers }], unfetched: [] }),
    getPurchases: () => Promise.resolve({ code: 'OK', purchases: [] }), purchase: () => new Promise(() => {}), manage: () => Promise.resolve() } } };
  const d = {}; const t = new Date(); for (let i = 0; i < 6; i++) { const x = new Date(t - i * 864e5); d[`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`] = 2; }
  localStorage.setItem('ainile.v2', JSON.stringify({ name: 'سارة', onboarded: true, goal: 2, theme: 'dark', bonusXp: 60, done: Object.fromEntries([...Array(17)].map((_, i) => [i, 1])), days: d, ach: { a1: 1, a2: 1, a4: 1, a9: 1 }, track: '' }));
});
await app.goto(base + '/index.html'); await app.waitForTimeout(2400);

const SCENES = [
  { id: '01-home', title: 'تعلّم الذكاء الاصطناعي', sub: 'بالعربي مع نيلو… درس قصير كل يوم', go: "go('home')" },
  { id: '02-courses', title: 'دورات ومسارات مهنية', sub: 'من الأساسيات حتى المشاريع الاحترافية', go: "go('courses')" },
  { id: '03-lesson', title: 'دروس قصيرة وواضحة', sub: 'أمثلة حقيقية بلغة بسيطة', go: "openL(lessonsOf(1)[1])" },
  { id: '04-quiz', title: 'اختبر فهمك بعد كل درس', sub: 'أسئلة مع شرح لكل إجابة', go: "startQuiz();selQ(R.qs[0].ans);checkQ()" },
  { id: '05-practice', title: 'مراجعة ذكية يومية', sub: 'ثبّت ما تعلّمته وراجع أخطاءك', go: "closeTop();closeTop();go('practice')" },
  { id: '06-stats', title: 'تابع تقدّمك وإنجازاتك', sub: 'مستويات وسلسلة أيام وشارات', go: "go('me')" },
  { id: '07-drawer', title: 'كل شيء في متناولك', sub: 'قائمة منظّمة وتصميم مريح للعين', go: "go('home');openDrawer()" },
  { id: '08-pro', title: 'AI Nile Pro', sub: 'كل الدورات والشهادات بلا إعلانات', go: "closeDrawer();openPaywall();setTimeout(()=>{const s=document.getElementById('sheet');s.scrollTop=s.scrollHeight},700)", wait: 1800 },
];
const frame = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
for (const sc of SCENES) {
  await app.evaluate(c => (0, eval)(c), sc.go); await app.waitForTimeout(sc.wait || 1000);
  const shot = (await app.screenshot()).toString('base64');
  await frame.setContent(`<!doctype html><html dir="rtl"><head><meta charset="utf-8"><link rel="stylesheet" href="${base}/css/app.css">
<style>html,body{margin:0;width:1080px;height:1920px;overflow:hidden}
body{background:radial-gradient(120% 75% at 85% 0%,#1d6f78 0%,#0f3a52 40%,#071a2e 80%);font-family:'IBM Plex Sans Arabic',sans-serif;color:#eef5f6;position:relative}
h1{margin:0;position:absolute;top:110px;left:70px;right:70px;text-align:center;font-weight:700;font-size:80px;line-height:1.3}
p{margin:0;position:absolute;top:240px;left:80px;right:80px;text-align:center;font-weight:400;font-size:40px;color:#a9d3d1;line-height:1.5}
.phone{position:absolute;left:50%;top:420px;transform:translateX(-50%);width:780px;height:1560px;border-radius:86px;background:#03080d;padding:22px;box-sizing:border-box;box-shadow:0 40px 120px -20px #000c,0 0 0 3px #a0c8dc2e}
.phone img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:66px;display:block}
.glow{position:absolute;width:900px;height:900px;left:90px;top:520px;background:radial-gradient(closest-side,#e6b45026,transparent)}
</style></head><body><div class="glow"></div><h1>${sc.title}</h1><p>${sc.sub}</p><div class="phone"><img src="data:image/png;base64,${shot}"></div></body></html>`);
  await frame.evaluate(async () => { await document.fonts.ready; await new Promise(r => setTimeout(r, 300)); });
  await frame.screenshot({ path: path.join(OUT, sc.id + '.png') }); console.log('✓', sc.id);
}
await browser.close(); srv.close();
