// ═══════════════════════════════════════════════════════════
// AI Nile — منطق التطبيق
// ═══════════════════════════════════════════════════════════
const ic=id=>`<svg class="i"><use href="#${id}"/></svg>`;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const PCOL=["#27b5a3","#e6b450","#7c6cf2","#3b9be0","#ef7d57","#d65db1","#2bb673","#f2a541","#5b8def","#9aa5b1"];
const PATH_UNLOCK=[0,80,200,380,600,880];      // المسارات الأساسية تُفتح بالـ XP
const FREE_HINTS=3, EXAM_N=10, PASS=0.7;

// ── الحالة ──────────────────────────────────────────────
const K="ainile.v2", NOTIF_STORAGE_KEY="ainile_notif_8am";
let S={done:{},days:{},goal:2,theme:"auto",notif:false,ach:{},bonusXp:0,rewarded:{},quizOk:{},rev:{},
  wrong:{},hints:{},exams:{},name:"",pro:false,onboarded:false,proj:{},track:""};
try{
  const st=JSON.parse(localStorage.getItem(K)||"{}");S=Object.assign(S,st);
  ["rewarded","quizOk","rev","wrong","hints","exams","ach","done","days","proj"].forEach(k=>{if(!S[k]||typeof S[k]!=="object")S[k]={}});
  if(typeof S.bonusXp!=="number")S.bonusXp=0;
  const n=localStorage.getItem(NOTIF_STORAGE_KEY);if(n!==null)S.notif=n==="true";
  if(st.done&&Object.keys(st.done).length)S.onboarded=true;
}catch(e){}
const save=(sync=true)=>{try{localStorage.setItem(K,JSON.stringify(S));localStorage.setItem(NOTIF_STORAGE_KEY,S.notif?"true":"false")}catch(e){}if(sync&&typeof Account!=="undefined")Account.push()};

const dk=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const today=()=>dk(new Date());
const nd=s=>Object.keys(s.done).length;
const xp=s=>nd(s)*20+(s.bonusXp||0)+PROJECTS.filter(pr=>s.proj?.[pr.id]?.done).reduce((a,pr)=>a+pr.xp,0)+Object.keys(s.quizOk||{}).filter(k=>s.done[k]).length*5;
const lord=i=>L[i].o??i;   // ترتيب الدرس داخل دورته (o اختياري لإدراج دروس جديدة بين القديمة)
const lessonsOf=p=>L.map((l,i)=>i).filter(i=>L[i].p===p).sort((a,b)=>lord(a)-lord(b));
const ORDER=()=>PATHS.flatMap((_,p)=>lessonsOf(p));
const pc=(s,p)=>lessonsOf(p).filter(i=>s.done[i]).length;
const pathDone=p=>pc(S,p)===lessonsOf(p).length;
function streak(s){let c=0,d=new Date();if(!s.days[dk(d)])d.setDate(d.getDate()-1);while(s.days[dk(d)]){c++;d.setDate(d.getDate()-1)}return c}
const LEVELS=[[0,"مستكشف"],[100,"متعلّم"],[300,"مُجرِّب"],[600,"صانع"],[1000,"محترف"],[1600,"خبير"],[2400,"سيد النيل"]];
function level(x=xp(S)){let k=0;LEVELS.forEach((l,j)=>{if(x>=l[0])k=j});const nx=LEVELS[k+1];
  return {n:k+1,t:LEVELS[k][1],cur:x-LEVELS[k][0],need:nx?nx[0]-LEVELS[k][0]:1,max:!nx}}
const billingOn=()=>true;
const paidPro=()=>Billing.native()?PlayBill.active:!!S.pro;   // داخل التطبيق: حالة Google Play فقط. في المتصفح: وضع تجربة
const isPro=()=>paidPro();                                     // الوصول للمحتوى
const pathLocked=p=>PATHS[p].pro?!isPro():xp(S)<(PATH_UNLOCK[p]||0);
const lessonLocked=i=>pathLocked(L[i].p);
const qsOf=i=>[L[i].quiz,...(L[i].qs||[])].filter(Boolean).map((q,k)=>({...q,id:i+":"+k,li:i}));
const hintsLeft=()=>isPro()?Infinity:Math.max(0,FREE_HINTS-(S.hints[today()]||0));
function applyTheme(){const r=document.documentElement;S.theme==="auto"?r.removeAttribute("data-theme"):r.setAttribute("data-theme",S.theme);syncSystemBars()}
// أيقونات شريط الحالة تتبع سمة التطبيق (أندرويد 15+ يرسم التطبيق خلف الأشرطة)
function syncSystemBars(){
  if(typeof Capacitor==="undefined"||!Capacitor.isNativePlatform())return;
  const light=S.theme==="light"||(S.theme==="auto"&&matchMedia("(prefers-color-scheme: light)").matches);
  const style=light?"LIGHT":"DARK",{SystemBars,StatusBar}=Capacitor.Plugins;
  SystemBars?.setStyle({style}).catch(()=>{});
  StatusBar?.setBackgroundColor({color:light?"#f6f1e6":"#071a2e"}).catch(()=>{}); // أندرويد 14 وأقدم
}
matchMedia("(prefers-color-scheme: light)").addEventListener?.("change",syncSystemBars);

const ACHIEVEMENTS=[
{id:"a1",t:"الخطوة الأولى",d:"أكمل أول درس",ic:"star",f:s=>nd(s)>=1},
{id:"a2",t:"متعلم نشط",d:"أكمل 5 دروس",ic:"book",f:s=>nd(s)>=5},
{id:"a9",t:"عشرون درساً",d:"أكمل 20 درساً",ic:"book",f:s=>nd(s)>=20},
{id:"a3",t:"أتقنت المسار",d:"أكمل مساراً كاملاً",ic:"route",f:s=>PATHS.some((_,k)=>pc(s,k)===lessonsOf(k).length)},
{id:"a4",t:"100 نقطة",d:"اجمع 100 XP",ic:"zap",f:s=>xp(s)>=100},
{id:"a10",t:"ألف نقطة",d:"اجمع 1000 XP",ic:"zap",f:s=>xp(s)>=1000},
{id:"a5",t:"ثلاثة أيام",d:"تعلّم 3 أيام متتالية",ic:"flame",f:s=>streak(s)>=3},
{id:"a11",t:"أسبوع ناري",d:"تعلّم 7 أيام متتالية",ic:"flame",f:s=>streak(s)>=7},
{id:"a12",t:"عين الصقر",d:"أجب كل أسئلة 10 دروس من أول محاولة",ic:"target",f:s=>Object.keys(s.quizOk).length>=10},
{id:"a13",t:"خرّيج",d:"انجح في اختبار نهائي",ic:"trophy",f:s=>Object.values(s.exams).some(v=>v>=PASS)},
{id:"a7",t:"مبرمج Vibe",d:"أكمل مسار Vibe Coding",ic:"code",f:s=>pc(s,2)===lessonsOf(2).length},
{id:"a8",t:"خبير الأوامر",d:"أكمل مسار هندسة الأوامر",ic:"target",f:s=>pc(s,1)===lessonsOf(1).length},
{id:"a14",t:"أول مشروع",d:"أنجز مشروعاً تطبيقياً",ic:"tool",f:s=>PROJECTS.some(p=>s.proj[p.id]?.done)},
{id:"a15",t:"مبرمج بايثون",d:"أكمل دورة بايثون من الصفر",ic:"code",f:s=>pc(s,PY_PATH)===lessonsOf(PY_PATH).length},
{id:"a16",t:"جاهز للسوق",d:"أكمل مساراً مهنياً كاملاً",ic:"award",f:s=>TRACKS.some(t=>trackPct(t,s)===1)},
{id:"a6",t:"سيد النيل",d:"أكمل كل الدروس",ic:"trophy",f:s=>nd(s)===L.length}];
function checkAch(){const nw=[];ACHIEVEMENTS.forEach(a=>{if(!S.ach[a.id]&&a.f(S)){S.ach[a.id]=1;nw.push(a.t)}});return nw}

// ── أدوات واجهة ─────────────────────────────────────────
function toast(t,icon="trophy"){const e=$("toast");e.innerHTML=ic(icon)+"<span>"+t+"</span>";e.classList.add("on");clearTimeout(toast._t);toast._t=setTimeout(()=>e.classList.remove("on"),2800)}
function buzz(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
function confetti(){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const c=document.createElement("div");c.className="cf";
  for(let k=0;k<46;k++){const i=document.createElement("i");i.style.left=Math.random()*100+"%";i.style.background=PCOL[k%5];i.style.animationDelay=Math.random()*.5+"s";i.style.animationDuration=1.2+Math.random()*.9+"s";c.appendChild(i)}
  $("app").appendChild(c);setTimeout(()=>c.remove(),2600);
}
const bubble=(mood,text,size=72)=>`<div class="say"><div class="say-m">${mascot(mood,size)}</div><div class="say-b">${text}</div></div>`;
const ring=(pct,size,label,col="var(--go)")=>{const r=size/2-6,C=2*Math.PI*r;return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="ring"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".15" stroke-width="7"/><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-Math.min(1,pct))}" transform="rotate(-90 ${size/2} ${size/2})"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" fill="currentColor" font-size="${size/5}" font-weight="700">${label}</text></svg>`};
const nQ=n=>n===1?"سؤال واحد":n===2?"سؤالان":n<=10?n+" أسئلة":n+" سؤالاً";
const proTag=()=>billingOn()?`<span class="pro-tag">${ic("gem")}PRO</span>`:"";

// ── طبقات فوق بعض (للرجوع) ─────────────────────────────
const stack=[];
function pushLayer(id){stack.push(id);try{history.pushState({l:id},"")}catch(e){}}
function closeTop(){
  const id=stack.pop();if(!id)return false;
  if(id==="coursesub"){curView="track";renderTrack(curT);$("coursebody").scrollTop=0;render();return true}
  if(id==="sheet"){$("sheet").classList.remove("on");$("scrim").classList.remove("on")}
  else if(id==="drawer"){$("drawer").classList.remove("on");$("scrim").classList.remove("on");return true}
  else{$(id).classList.remove("on");const b=$(id==="lp"?"lbody":"coursebody");setTimeout(()=>{if(!$(id).classList.contains("on"))b.innerHTML=""},350)}
  if(id==="lp"&&$("course").classList.contains("on"))refreshCoursePage();
  render();return true;
}
function openSheet(html){$("sheetc").innerHTML=html;$("sheet").classList.add("on");$("scrim").classList.add("on");if(stack[stack.length-1]!=="sheet")pushLayer("sheet")}
function closeSheet(){if(stack[stack.length-1]==="sheet")closeTop()}

// ── القائمة الجانبية ─────────────────────────────────────
const PLAY_URL="https://play.google.com/store/apps/details?id=com.ali.ainile";
function openDrawer(){
  const lv=level(),pro=paidPro();
  const it=(i,t,fn,sub="")=>`<button class="dr-i" onclick="closeDrawer();${fn}">${ic(i)}<span><b>${t}</b>${sub?`<small>${sub}</small>`:""}</span></button>`;
  $("drawer").innerHTML=`<div class="dr-top"><div class="dr-av">${mascot(pro?"wink":"happy",64)}</div>
      <div><b>${S.name?esc(S.name):"متعلّم النيل"}</b><small>المستوى ${lv.n} · ${lv.t} · ${xp(S)} XP</small>${pro?`<span class="pro-tag">${ic("gem")}PRO</span>`:""}</div></div>
    <div class="dr-sec">
      ${it("home","الرئيسية","go('home')")}${it("route","الدورات والمسارات","go('courses')")}${it("brain","التدريب والمراجعة","go('practice')")}${it("chart","إحصائياتي وإنجازاتي","go('me')")}
    </div>
    <div class="dr-sec">
      ${pro?it("gem","AI Nile Pro مفعّل","Billing.manage()","إدارة الاشتراك في Google Play"):`<button class="dr-pro" onclick="closeDrawer();openPaywall()">${ic("gem")}<span><b>اشترك في Pro</b><small>كل الدورات والشهادات بلا إعلانات</small></span></button>`}
      ${it("refresh","استعادة المشتريات","Billing.restore()")}
    </div>
    <div class="dr-sec">
      ${it("share","شارك التطبيق","shareText('تعلّم الذكاء الاصطناعي بالعربي مع AI Nile 🌊\\n'+PLAY_URL)")}
      ${it("star","قيّم التطبيق","openUrl(PLAY_URL)")}
      ${it("lock","سياسة الخصوصية","openUrl(PRIVACY_URL)")}
      ${it("info","عن التطبيق","openAbout()")}
    </div>
    <div class="dr-foot">AI Nile ${APP_VERSION} · صُنع في السودان 🇸🇩</div>`;
  $("drawer").classList.add("on");$("scrim").classList.add("on");pushLayer("drawer");buzz(10);
}
function closeDrawer(){if(stack[stack.length-1]==="drawer")closeTop()}
function openAbout(){
  openSheet(`<div class="pw about"><div class="pw-m">${mascot("cheer",96)}</div><h2>AI <span class="gold">Nile</span></h2>
    <p class="muted">تعلّم الذكاء الاصطناعي بالعربي… مع نيلو</p>
    <div class="grid3"><div class="mini">${ic("book")}<b>${L.length}</b><span>درساً</span></div><div class="mini">${ic("route")}<b>${PATHS.length}</b><span>دورة</span></div><div class="mini">${ic("tool")}<b>${PROJECTS.length}</b><span>مشروعاً</span></div></div>
    <p class="about-t">دروس قصيرة واختبارات ومشاريع عملية تأخذك من الصفر حتى استخدام الذكاء الاصطناعي في عملك وتعلّمك، بلغة عربية واضحة.</p>
    <p class="muted" style="font-size:12.5px">الإصدار ${APP_VERSION} · مبرمج سوداني</p>
    <button class="btn ghost full" onclick="openUrl(PLAY_URL)">${ic("star")} قيّمنا على Google Play</button></div>`);
}

// ── التبويبات ───────────────────────────────────────────
let tab="home";
const TABS=[["home","الرئيسية","home"],["courses","الدورات","route"],["practice","التدريب","brain"],["me","حسابي","user"]];
// تمرير داخل الحاوية القابلة للتمرير فقط (scrollIntoView كان يحرّك إطار التطبيق كله)
function scrollToEl(el,nearest){
  if(!el)return;let box=el.parentElement;
  while(box&&box!==document.body){const oy=getComputedStyle(box).overflowY;if((oy==="auto"||oy==="scroll")&&box.scrollHeight>box.clientHeight)break;box=box.parentElement}
  if(!box||box===document.body)return;
  const r=el.getBoundingClientRect(),b=box.getBoundingClientRect();
  let top=box.scrollTop+r.top-b.top-8;
  if(nearest){if(r.bottom<=b.bottom&&r.top>=b.top)return;if(r.bottom>b.bottom)top=box.scrollTop+r.bottom-b.bottom+12}
  box.scrollTo({top,behavior:"smooth"});
}
// حارس: إطار التطبيق لا يُمرَّر أبداً
["app"].forEach(id=>{const e=document.getElementById(id);e&&e.addEventListener("scroll",()=>{if(e.scrollTop||e.scrollLeft){e.scrollTop=0;e.scrollLeft=0}})});
window.addEventListener("scroll",()=>{if(scrollY)scrollTo(0,0)});
function go(k){tab=k;render();$("main").scrollTop=0}

function render(){
  $("sk").textContent=streak(S);
  $("probtn").style.display=billingOn()?"":"none";
  $("probtn").innerHTML=isPro()?`${ic("gem")}<span>PRO</span>`:`${ic("gem")}<span>اشترك</span>`;
  $("probtn").classList.toggle("is",isPro());
  $("nav").innerHTML=TABS.map(([k,t,i])=>`<button class="${tab===k?"on":""}" onclick="go('${k}')" aria-label="${t}">${ic(i)}<span>${t}</span></button>`).join("");
  $("main").innerHTML=({home:vHome,courses:vCourses,practice:vPractice,me:vMe})[tab]();
}

function nextLesson(){return ORDER().find(i=>!S.done[i]&&!lessonLocked(i))??-1}

function vHome(){
  const lv=level(),sk=streak(S),td=S.days[today()]||0,nx=nextLesson(),h=new Date().getHours();
  const line=!nd(S)?niloSay("start"):sk>=2?niloSay("streak",{n:sk}):niloSay(h<16?"morning":"evening");
  let o=`<div class="hero">
    <div class="hero-top"><div><small>المستوى ${lv.n} · ${lv.t}</small><h2>${S.name?`أهلاً ${esc(S.name)} 👋`:"أهلاً بك في رحلة النيل 👋"}</h2></div>${ring(td/S.goal,74,`${Math.min(td,S.goal)}/${S.goal}`)}</div>
    ${bubble(td>=S.goal?"cheer":"happy",line,82)}
    <div class="lvbar"><i style="width:${lv.max?100:lv.cur/lv.need*100}%"></i></div>
    <div class="hero-meta"><span>${xp(S)} XP</span><span>${lv.max?"أعلى مستوى 🏆":`${lv.need-lv.cur} XP للمستوى التالي`}</span></div>
    ${nx>=0?`<button class="btn full" onclick="openL(${nx})">${ic("play")} ${nd(S)?"تابع":"ابدأ"}: ${L[nx].t}</button>`:`<button class="btn full" onclick="go('practice')">${ic("brain")} كل الدروس المتاحة مكتملة — راجع الآن</button>`}
  </div>`;
  o+=`<div class="grid3"><div class="mini">${ic("flame")}<b>${sk}</b><span>أيام متتالية</span></div><div class="mini">${ic("book")}<b>${nd(S)}</b><span>درس مكتمل</span></div><div class="mini">${ic("trophy")}<b>${Object.keys(S.ach).length}</b><span>إنجاز</span></div></div>`;
  if(!isPro())o+=`<button class="promo" onclick="openPaywall()"><span class="promo-m">${mascot("wink",64)}</span><span class="t"><b>AI Nile Pro ${ic("gem")}</b><span>${PATHS.filter(x=>x.pro).length} دورات احترافية، شهادات، بلا إعلانات، وتلميحات غير محدودة</span></span>${ic("back")}</button>`;
  const T=TRACKS.find(t=>t.id===S.track);
  o+=T?`<h3>مسارك المهني</h3>${trackCard(T)}`:`<button class="promo career" onclick="go('courses');setTimeout(()=>scrollToEl($('tracks')),80)"><span class="promo-m">${mascot("think",64)}</span><span class="t"><b>اختر مسارك المهني ${ic("route")}</b><span>${TRACKS.length} مسارات تقودك خطوة بخطوة إلى وظيفة أو دخل في المجال</span></span>${ic("back")}</button>`;
  // الدورات الجارية
  const cur=PATHS.map((_,p)=>p).filter(p=>!pathLocked(p)&&pc(S,p)>0&&!pathDone(p)).slice(0,3);
  if(cur.length){o+=`<h3>دوراتك الجارية</h3>`+cur.map(courseCard).join("")}
  o+=`<h3>تدريب اليوم</h3><button class="card" onclick="startReview()"><span class="ico go">${ic("brain")}</span><span class="t"><b>مراجعة سريعة</b><span>${S.rev[today()]?"راجعت اليوم ✓":"5 أسئلة · حتى +10 XP"}</span></span>${ic("back")}</button>`;
  o+=`<h3>استكشف</h3>`+PATHS.map((_,p)=>p).filter(p=>!cur.includes(p)&&!pathDone(p)).slice(0,3).map(courseCard).join("");
  return o;
}

function courseCard(p){
  const P=PATHS[p],n=lessonsOf(p).length,c=pc(S,p),lk=pathLocked(p),col=PCOL[p%PCOL.length];
  const sub=lk?(P.pro?"متاحة مع Pro":`🔒 تُفتح عند ${PATH_UNLOCK[p]} XP`):c===n?"✓ مكتملة":`${c}/${n} دروس`;
  return `<button class="course${lk?" lk":""}" style="--c:${col}" onclick="openCourse(${p})">
    <span class="course-ic">${ic(lk&&!P.pro?"lock":P.ic)}</span>
    <span class="t"><b>${P.t} ${P.pro?proTag():""}</b><span>${P.d}</span>
    <span class="bar"><i style="width:${c/n*100}%"></i></span><span class="course-sub">${sub}</span></span></button>`;
}
function vCourses(){
  const free=PATHS.map((_,p)=>p).filter(p=>!PATHS[p].pro),pro=PATHS.map((_,p)=>p).filter(p=>PATHS[p].pro);
  return `<div class="ph"><h2>الدورات</h2><span class="muted">${PATHS.length} دورات · ${L.length} درساً</span></div>
  <div class="srch">${ic("search")}<input type="search" placeholder="ابحث عن درس…" aria-label="بحث" oninput="searchL(this.value)"></div><div id="sres"></div>
  <div id="clist"><h3 id="tracks">المسارات المهنية ${ic("route")}</h3>${bubble("happy","اختر مساراً مهنياً وسأرتّب لك الدورات والمشاريع بالترتيب الصحيح 🎯",58)}${TRACKS.map(trackCard).join("")}
  <h3>الدورات الأساسية</h3>${free.map(courseCard).join("")}
  <h3>دورات Pro ${proTag()}</h3>${pro.map(courseCard).join("")}</div>`;
}
function searchL(q){
  q=q.trim().toLowerCase();$("clist").style.display=q?"none":"";
  if(!q){$("sres").innerHTML="";return}
  const r=L.map((l,i)=>i).filter(i=>(L[i].t+" "+PATHS[L[i].p].t).toLowerCase().includes(q));
  $("sres").innerHTML=r.length?r.map(lrow).join(""):bubble("think","لم أجد دروساً بهذا الاسم… جرّب كلمة أخرى",64);
}
function lrow(i){
  const l=L[i],d=S.done[i],lk=lessonLocked(i);
  return `<button class="card${d?" done":""}${lk?" lk":""}" onclick="${lk?`lockedTap(${l.p})`:`openL(${i})`}"><span class="ico">${ic(d?"check":lk?"lock":l.ic)}</span><span class="t"><b>${l.t}</b><span>${PATHS[l.p].t} · ${l.m} د</span></span>${ic("back")}</button>`;
}

// ── صفحة الدورة: خريطة الدروس ───────────────────────────
let curP=0,curView="course",curT=null;
function refreshCoursePage(){curView==="track"?renderTrack(curT):renderCourse(curP)}
function openCourse(p){
  if($("course").classList.contains("on")){const fromTrack=curView==="track";curP=p;curView="course";renderCourse(p);$("coursebody").scrollTop=0;if(fromTrack)pushLayer("coursesub");return}
  curP=p;curView="course";renderCourse(p);$("course").classList.add("on");$("coursebody").scrollTop=0;pushLayer("course")}
function renderCourse(p){
  const P=PATHS[p],ids=lessonsOf(p),c=pc(S,p),lk=pathLocked(p),col=PCOL[p%PCOL.length];
  $("coursetitle").textContent=P.t;
  let firstOpen=ids.find(i=>!S.done[i]);
  let o=`<div class="chero" style="--c:${col}"><div class="chero-ic">${ic(P.ic)}</div><h2>${P.t} ${P.pro?proTag():""}</h2><p>${P.d}</p>
    <div class="chips"><span>${ic("book")} ${ids.length} دروس</span><span>${ic("clock")} ${ids.reduce((a,i)=>a+L[i].m,0)} دقيقة</span><span>${ic("spark")} ${ids.reduce((a,i)=>a+qsOf(i).length,0)} سؤالاً</span></div>
    <div class="bar"><i style="width:${c/ids.length*100}%"></i></div></div>`;
  if(lk)o+=P.pro?`${bubble("wink",niloSay("pro"),70)}<button class="btn full" onclick="openPaywall()">${ic("gem")} افتح الدورة مع Pro</button>`
              :bubble("think",`يُفتح هذا المسار عند ${PATH_UNLOCK[p]} XP — تبقّى لك ${PATH_UNLOCK[p]-xp(S)} XP فقط!`,70);
  o+=`<div class="map">`;
  ids.forEach((i,k)=>{
    const d=S.done[i],cur=i===firstOpen&&!lk,side=["c","r","c","l"][k%4];
    o+=`<div class="node ${side}"><button class="nd${d?" d":""}${cur?" cur":""}${lk?" lk":""}" style="--c:${col}" onclick="${lk?`lockedTap(${p})`:`openL(${i})`}" aria-label="${esc(L[i].t)}">${ic(d?"check":lk?"lock":L[i].ic)}</button>
      ${cur?`<div class="nd-nilo">${mascot("happy",54)}</div>`:""}<span class="nd-t">${L[i].t}</span></div>`;
  });
  const ex=S.exams[p];
  o+=`<div class="node c"><button class="nd exam${ex>=PASS?" d":""}${lk?" lk":""}" style="--c:var(--go)" onclick="${lk?`lockedTap(${p})`:`startExam(${p})`}" aria-label="الاختبار النهائي">${ic("trophy")}</button><span class="nd-t">الاختبار النهائي${ex!=null?` · أفضل نتيجة ${Math.round(ex*100)}%`:""}</span></div></div>`;
  if(ex>=PASS)o+=`<button class="btn ghost full" onclick="showCert(${p})">${ic("award")} شهادة إتمام الدورة</button>`;
  const prs=PROJECTS.filter(x=>x.p===p);if(prs.length)o+=`<h3>مشاريع تطبيقية ${ic("tool")}</h3>`+prs.map(projCard).join("");
  $("coursebody").innerHTML=o;
}
function lockedTap(p){
  if(PATHS[p].pro)openPaywall();
  else{buzz(40);toast(`🔒 تحتاج ${PATH_UNLOCK[p]-xp(S)} XP إضافية لفتح هذا المسار`,"lock")}
}

// ── صفحة الدرس + محرك الأسئلة ──────────────────────────
let R=null;
function renderBlocks(l,li){
  let figDone=li==null;
  return l.body.map(s=>{
    const fig=(!figDone&&s.p)?(figDone=true,typeof lessonFig==="function"?lessonFig(li):""):"";
    return blockHTML(s)+fig;
  }).join("");
}
function blockHTML(s){
  return [s].map(s=>{
    if(s.h)return `<h2 class="ls-h">${s.h}</h2>`;
    if(s.p)return `<p class="ls-p">${s.p}</p>`;
    if(s.t)return `<div class="ls-tip">${mascot("wink",40)}<span><b>نصيحة نيلو:</b> ${s.t}</span></div>`;
    if(s.l)return `<ul class="ls-list">${s.l.map(x=>`<li>${x}</li>`).join("")}</ul>`;
    if(s.step)return `<ol class="ls-step">${s.step.map(x=>`<li><span>${x}</span></li>`).join("")}</ol>`;
    if(s.c)return `<div class="ls-code"><button class="cp" onclick="copyCode(this)" aria-label="نسخ">${ic("copy")}</button><pre>${esc(s.c)}</pre></div>`;
    if(s.cmp)return `<div class="ls-cmp"><div class="bad"><b>${ic("x")} أمر ضعيف</b><p>${esc(s.cmp[0])}</p></div><div class="good"><b>${ic("check")} أمر قوي</b><p>${esc(s.cmp[1])}</p></div></div>`;
    if(s.key)return `<div class="ls-key">${ic("zap")}<span><b>الخلاصة</b>${s.key}</span></div>`;
    return "";
  }).join("");
}
function copyCode(b){const t=b.nextElementSibling.textContent;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast("تم النسخ ✓","copy")).catch(()=>{})}

function openLP(title,num,prog){$("lptitle").textContent=title;$("lpnum").textContent=num;$("lprogi").style.width=prog+"%";if(!$("lp").classList.contains("on")){$("lp").classList.add("on");pushLayer("lp")}}
function openL(i){
  if(lessonLocked(i))return lockedTap(L[i].p);
  const l=L[i],ids=lessonsOf(l.p),pos=ids.indexOf(i)+1;
  R={mode:"lesson",li:i,qs:qsOf(i),k:-1,first:true};
  openLP(l.t,`${pos}/${ids.length}`,pos/ids.length*100);
  $("lbody").innerHTML=`<div class="lmeta" style="--c:${PCOL[l.p%PCOL.length]}"><span>${PATHS[l.p].t}</span><span>${ic("clock")} ${l.m} دقائق</span><span>${ic("spark")} ${nQ(R.qs.length)}</span></div>`
    +renderBlocks(l,i)
    +(typeof lessonMap==="function"?lessonMap(i):"")
    +`<div class="readyq">${bubble("happy",S.done[i]?"راجعت الدرس؟ يمكنك إعادة الاختبار لتثبيت المعلومات 💪":`هل فهمت الدرس؟ هيا نختبر فهمك بـ ${nQ(R.qs.length)}!`,64)}</div>`;
  $("lcomplete").innerHTML=`<button class="btn full" onclick="startQuiz()">${ic("spark")} ابدأ الاختبار</button>`;
  $("lbody").scrollTop=0;
}
function startQuiz(){R.k=0;R.score=0;R.first=true;showQ()}
function showQ(){
  const q=R.qs[R.k],n=R.qs.length,AL=["أ","ب","ج","د"];
  R.sel=null;R.tries=0;R.answered=false;R.hidden=[];
  $("lpnum").textContent=`${R.k+1}/${n}`;$("lprogi").style.width=(R.k/n*100)+"%";
  const sub=R.mode==="lesson"?L[R.li].t:R.mode==="exam"?`الاختبار النهائي · ${PATHS[R.p].t}`:L[q.li].t;
  $("lbody").innerHTML=`<div class="qwrap"><div class="qdots">${R.qs.map((_,j)=>`<i class="${j<R.k?"d":j===R.k?"c":""}"></i>`).join("")}</div>
    <div id="qnilo">${bubble("think",R.mode==="exam"?"ركّز… كل سؤال يصنع فرقاً 🎯":"اقرأ السؤال جيداً 👀",60)}</div>
    <div class="quiz"><span class="muted qsub">${sub}</span><p class="qq">${q.q}</p>
    ${q.opts.map((o,k)=>`<button class="qopt${q.opts.length===2?" tf":""}" id="qo${k}" onclick="selQ(${k})"><span class="qn">${q.opts.length===2?(k?"✗":"✓"):AL[k]}</span><span>${o}</span></button>`).join("")}
    <div id="qfb" class="qfb"></div></div></div>`;
  qFooter();$("lbody").scrollTop=0;
}
function qFooter(){
  const canHint=R.mode==="lesson"&&!R.answered&&R.qs[R.k].opts.length>2&&R.hidden.length===0;
  const hl=hintsLeft();
  $("lcomplete").innerHTML=R.answered
    ?`<button class="btn full" onclick="nextQ()">${R.k+1<R.qs.length?"التالي ←":"عرض النتيجة"}</button>`
    :`<div class="qbar">${canHint?`<button class="btn ghost" onclick="useHint()" aria-label="تلميح">${ic("bulb")} ${hl===Infinity?"تلميح":`تلميح (${hl})`}</button>`:""}<button class="btn ac" style="flex:1;justify-content:center" onclick="checkQ()">تحقّق</button></div>`;
}
function selQ(k){if(R.answered||R.hidden.includes(k))return;R.sel=k;document.querySelectorAll(".qopt").forEach((el,j)=>el.classList.toggle("sel",j===k))}
function useHint(){
  if(hintsLeft()<=0){openPaywall("hint");return}
  const q=R.qs[R.k],wrong=q.opts.map((_,k)=>k).filter(k=>k!==q.ans&&!R.hidden.includes(k));
  const k=wrong[Math.floor(Math.random()*wrong.length)];R.hidden.push(k);
  if(!isPro()){S.hints[today()]=(S.hints[today()]||0)+1;save()}
  const el=$("qo"+k);el.classList.add("gone");el.disabled=true;if(R.sel===k)R.sel=null;
  $("qnilo").innerHTML=bubble("wink","حذفت لك إجابة خاطئة… والباقي عليك 😉",60);qFooter();
}
function checkQ(){
  if(R.sel===null){$("qfb").className="qfb err";$("qfb").textContent="اختر إجابة أولاً.";return}
  const q=R.qs[R.k],ok=R.sel===q.ans;R.tries++;
  if(!ok&&R.mode==="lesson"&&R.tries<2){
    buzz(80);R.first=false;const el=$("qo"+R.sel);el.classList.add("err");el.disabled=true;R.hidden.push(R.sel);R.sel=null;
    $("qnilo").innerHTML=bubble("sad",niloSay("wrong"),60);$("qfb").className="qfb";qFooter();return;
  }
  R.answered=true;if(ok)R.score++;else R.first=false;
  if(ok&&R.tries===1)delete S.wrong[q.id];else if(!ok||R.tries>1)S.wrong[q.id]=1;save();
  buzz(ok?30:[60,40,60]);
  document.querySelectorAll(".qopt").forEach((el,j)=>{el.disabled=true;if(j===q.ans)el.classList.add("ok");else if(j===R.sel)el.classList.add("err")});
  $("qnilo").innerHTML=bubble(ok?"cheer":"sad",ok?niloSay("correct"):niloSay("reveal"),60);
  const fb=$("qfb");fb.className="qfb "+(ok?"ok":"err");fb.innerHTML=`<b>${ok?"✓ إجابة صحيحة":"✗ الإجابة الصحيحة: "+esc(q.opts[q.ans])}</b><br>${q.ex}`;
  qFooter();setTimeout(()=>scrollToEl(fb,true),60);
}
function nextQ(){R.k++;if(R.k<R.qs.length)showQ();else finishRun()}

function finishRun(){
  $("lprogi").style.width="100%";
  if(R.mode==="lesson")return finishLesson();
  if(R.mode==="exam")return finishExam();
  return finishReview();
}
function finishLesson(){
  const i=R.li,was=S.done[i];let gain=0;
  if(!was){S.done[i]=1;S.days[today()]=(S.days[today()]||0)+1;gain=20;if(R.first){S.quizOk[i]=1;gain+=5}}
  const nw=checkAch();save();render();
  const p=L[i].p,pd=!was&&pathDone(p),nx=(()=>{const inP=lessonsOf(p).find(j=>!S.done[j]&&j!==i);if(inP!=null)return inP;return nextLesson()})();
  const td=S.days[today()]||0,goalHit=!was&&td===S.goal;
  confetti();buzz([30,50,30]);
  $("lbody").innerHTML=`<div class="done-v">
    <div class="done-m">${mascot("cheer",150)}</div>
    <h2>${pd?niloSay("pathDone"):was?"أحسنت المراجعة!":niloSay("done")}</h2>
    <p class="muted">${R.score}/${R.qs.length} إجابات صحيحة${R.first?" · كلها من أول محاولة 🎯":""}</p>
    <div class="xpgain">${gain?`<div><b>+20</b><span>إكمال الدرس</span></div>${R.first?`<div><b>+5</b><span>أول محاولة</span></div>`:""}`:`<div><b>✓</b><span>مكتمل سابقاً</span></div>`}<div><b>${streak(S)}🔥</b><span>أيام متتالية</span></div></div>
    ${goalHit?`<div class="goal-hit">${ic("target")} حققت هدفك اليومي! 🎉</div>`:""}
    ${nw.length?`<div class="goal-hit">${ic("trophy")} إنجاز جديد: ${nw.join("، ")}</div>`:""}
  </div>`;
  const reward=!paidPro()&&S.done[i]&&!S.rewarded[i]?`<button class="btn ghost full" id="rbtn" onclick="showRewarded(${i})">🎬 شاهد إعلاناً واحصل على +20 XP</button>`:"";
  $("lcomplete").innerHTML=(pd?`<button class="btn full" onclick="startExam(${p})">${ic("trophy")} خذ الاختبار النهائي</button>`
    :nx>=0?`<button class="btn full" onclick="openL(${nx})">الدرس التالي ←</button>`:`<button class="btn full" onclick="closeTop()">تم</button>`)+reward;
  if(!was)maybeInterstitial();
}

// مراجعة: يومية (مجانية مرة/يوم بمكافأة) + مراجعة الأخطاء (Pro)
function startReview(mistakes=false){
  let pool;
  if(mistakes){
    if(!isPro())return openPaywall("mistakes");
    pool=Object.keys(S.wrong).map(id=>{const [i,k]=id.split(":").map(Number);return L[i]&&qsOf(i)[k]}).filter(Boolean);
    if(!pool.length)return toast("لا توجد أخطاء للمراجعة — ممتاز! 🎯","check");
  }else{
    if(!isPro()&&S.rev[today()])return openPaywall("review");
    pool=L.map((_,i)=>i).filter(i=>S.done[i]).flatMap(qsOf);
    if(pool.length<3)return toast("أكمل درسين على الأقل لتفتح المراجعة","info");
  }
  pool=pool.sort(()=>Math.random()-.5).slice(0,mistakes?10:5);
  R={mode:mistakes?"mistakes":"review",qs:pool,k:0,score:0};
  openLP(mistakes?"مراجعة أخطائي":"مراجعة سريعة",`1/${pool.length}`,0);showQ();
}
function finishReview(){
  let gain=0;
  if(R.mode==="review"&&!S.rev[today()]){gain=R.score*2;S.rev[today()]=1;S.bonusXp+=gain}
  checkAch();save();render();
  const full=R.score===R.qs.length;if(full)confetti();
  $("lbody").innerHTML=`<div class="done-v"><div class="done-m">${mascot(full?"cheer":R.score>=R.qs.length/2?"happy":"think",140)}</div>
    <h2>${R.score}/${R.qs.length} إجابات صحيحة</h2><p class="muted">${gain?`+${gain} XP مكافأة المراجعة اليومية`:R.mode==="mistakes"?"الأسئلة التي أجبتها صح خرجت من قائمة أخطائك":"تمت المراجعة"}</p>
    <p>${niloSay("review")}</p></div>`;
  $("lcomplete").innerHTML=`<button class="btn full" onclick="closeTop()">تم</button>`;
}

// الاختبار النهائي للدورة
function startExam(p){
  if(pathLocked(p))return lockedTap(p);
  const pool=lessonsOf(p).flatMap(qsOf).sort(()=>Math.random()-.5).slice(0,EXAM_N);
  R={mode:"exam",p,qs:pool,k:0,score:0};
  openLP("الاختبار النهائي",`1/${pool.length}`,0);
  $("lbody").innerHTML=`<div class="done-v">${mascot("wow",130)}<h2>الاختبار النهائي</h2><p class="muted">${PATHS[p].t}</p>
    <div class="xpgain"><div><b>${pool.length}</b><span>سؤالاً</span></div><div><b>${PASS*100}%</b><span>للنجاح</span></div><div><b>+50</b><span>XP عند النجاح</span></div></div>
    <p>محاولة واحدة لكل سؤال وبدون تلميحات. جاهز؟</p></div>`;
  $("lcomplete").innerHTML=`<button class="btn full" onclick="showQ()">${ic("play")} ابدأ</button>`;
}
function finishExam(){
  const p=R.p,sc=R.score/R.qs.length,pass=sc>=PASS,best=S.exams[p]||0,first=pass&&best<PASS;
  if(sc>best)S.exams[p]=sc;if(first)S.bonusXp+=50;
  const nw=checkAch();save();render();if(pass)confetti();
  $("lbody").innerHTML=`<div class="done-v"><div class="done-m">${mascot(pass?"cheer":"sad",150)}</div>
    <h2>${pass?niloSay("examPass"):niloSay("examFail")}</h2>
    <div class="score-big ${pass?"ok":""}">${Math.round(sc*100)}%</div><p class="muted">${R.score} من ${R.qs.length}${first?" · +50 XP":""}</p>
    ${nw.length?`<div class="goal-hit">${ic("trophy")} إنجاز جديد: ${nw.join("، ")}</div>`:""}</div>`;
  $("lcomplete").innerHTML=pass?`<button class="btn full" onclick="showCert(${p})">${ic("award")} احصل على شهادتك</button>`:`<button class="btn full" onclick="startExam(${p})">أعد المحاولة</button><button class="btn ghost full" style="margin-top:8px" onclick="closeTop()">راجع الدروس</button>`;
}

// الشهادة (Pro)
function showCert(p){
  if(!isPro())return openPaywall("cert");
  if(!S.name){const n=prompt("اكتب اسمك كما تريده على الشهادة:");if(!n)return;S.name=n.trim().slice(0,40);save()}
  const d=new Date().toLocaleDateString("ar-EG",{year:"numeric",month:"long",day:"numeric"});
  openSheet(`<div class="cert" id="certv"><div class="cert-in">
    <div class="cert-logo">${mascot("cheer",70)}</div><small>شهادة إتمام</small><h2>${esc(S.name)}</h2>
    <p>أتمّ بنجاح دورة</p><h3>${PATHS[p].t}</h3><p class="muted">بنتيجة ${Math.round(S.exams[p]*100)}% في الاختبار النهائي</p>
    <div class="cert-f"><span>AI <b>Nile</b></span><span>${d}</span></div></div></div>
    <button class="btn full" style="margin-top:12px" onclick="shareCertImg(${p})">${ic("share")} شارك إنجازك</button>`);
}

// ── التدريب ─────────────────────────────────────────────
function vPractice(){
  const wc=Object.keys(S.wrong).length,revd=S.rev[today()];
  let o=`<div class="ph"><h2>التدريب</h2></div>${bubble("happy",niloSay("review"),72)}
  <button class="card big" onclick="startReview()"><span class="ico go">${ic("brain")}</span><span class="t"><b>المراجعة اليومية</b><span>${revd?(isPro()?"راجعت اليوم ✓ — راجع مجدداً بلا حدود":"راجعت اليوم ✓ — مراجعات إضافية مع Pro"):"5 أسئلة من دروسك · حتى +10 XP"}</span></span>${ic("back")}</button>
  <button class="card big" onclick="startReview(true)"><span class="ico" style="color:#ef7d57">${ic("target")}</span><span class="t"><b>مراجعة أخطائي ${isPro()?"":proTag()}</b><span>${wc?`${wc} سؤالاً تحتاج تثبيتاً`:"لا توجد أخطاء حالياً 🎯"}</span></span>${ic("back")}</button>
  <h3>المشاريع التطبيقية ${ic("tool")}</h3>${PROJECTS.map(projCard).join("")}
  <h3>الاختبارات النهائية</h3>`;
  o+=PATHS.map((P,p)=>{const lk=pathLocked(p),ex=S.exams[p];return `<button class="card${lk?" lk":""}" onclick="${lk?`lockedTap(${p})`:`startExam(${p})`}"><span class="ico" style="color:${PCOL[p%PCOL.length]}">${ic(ex>=PASS?"award":lk?"lock":"trophy")}</span><span class="t"><b>${P.t} ${P.pro?proTag():""}</b><span>${ex!=null?`أفضل نتيجة ${Math.round(ex*100)}%${ex>=PASS?" · ناجح ✓":""}`:`${EXAM_N} أسئلة · النجاح ${PASS*100}%`}</span></span>${ic("back")}</button>`}).join("");
  return o;
}

// ── حسابي: إحصائيات + إنجازات + إعدادات ──────────────────
function vMe(){
  const lv=level();
  let bars="";for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const v=S.days[dk(d)]||0;bars+=`<div class="wk"><div><i style="height:${Math.max(8,Math.min(100,v/Math.max(1,S.goal)*100))}%;${v?"":"background:var(--s2)"}"></i></div><span>${["ح","ن","ث","ر","خ","ج","س"][d.getDay()]}</span></div>`}
  const prDone=PROJECTS.filter(p=>S.proj[p.id]?.done).length;
  const mins=L.reduce((a,l,i)=>a+(S.done[i]?l.m:0),0);
  return `<div class="prof"><div class="prof-av">${mascot(isPro()?"wink":"happy",84)}</div><div><h2>${S.name?esc(S.name):"متعلّم النيل"} ${paidPro()?proTag():""}</h2><span class="muted">المستوى ${lv.n} · ${lv.t} · ${xp(S)} XP</span>
    <button class="link" onclick="editName()">${ic("edit")} ${S.name?"تعديل الاسم":"أضف اسمك"}</button></div></div>
  <div class="grid2"><div class="stat">${ic("zap")}<b>${xp(S)}</b><span>نقاط الخبرة</span></div><div class="stat">${ic("flame")}<b>${streak(S)}</b><span>أيام متتالية</span></div><div class="stat">${ic("book")}<b>${nd(S)}/${L.length}</b><span>دروس مكتملة</span></div><div class="stat">${ic("clock")}<b>${mins}</b><span>دقيقة تعلّم</span></div><div class="stat">${ic("tool")}<b>${prDone}/${PROJECTS.length}</b><span>مشاريع منجزة</span></div><div class="stat">${ic("award")}<b>${Object.values(S.exams).filter(v=>v>=PASS).length}</b><span>دورات اجتزت اختبارها</span></div></div>
  <h3>آخر 7 أيام</h3><div class="stat weekc">${bars}</div>
  <h3>الإنجازات <span class="muted">${Object.keys(S.ach).length}/${ACHIEVEMENTS.length}</span></h3>
  <div class="grid3">${ACHIEVEMENTS.map(a=>{const o=S.ach[a.id];return `<div class="badge ${o?"on":"off"}" title="${a.d}"><span class="ico">${ic(o?a.ic:"lock")}</span><b>${a.t}</b><span>${a.d}</span></div>`}).join("")}</div>
  <button class="btn ghost full" style="margin-top:14px" onclick="shareProgressImg()">${ic("share")} شارك تقدّمك</button>
  ${typeof Account!=="undefined"?Account.card():""}
  ${billingOn()?`<h3>الاشتراك</h3>
  ${paidPro()?`<div class="row"><span class="ico go">${ic("gem")}</span><span class="t"><b>AI Nile Pro مفعّل</b><span>شكراً لدعمك 💙</span></span><button class="link" onclick="Billing.manage()">إدارة</button></div>`
    :`<button class="row" style="width:100%" onclick="openPaywall()"><span class="ico go">${ic("gem")}</span><span class="t" style="text-align:right"><b>ترقية إلى Pro</b><span>كل الدورات والشهادات بلا إعلانات</span></span>${ic("back")}</button>`}
  <button class="row" style="width:100%" onclick="Billing.restore()"><span class="ico">${ic("refresh")}</span><span class="t" style="text-align:right"><b>استعادة المشتريات</b></span></button>`:""}
  <h3>الإعدادات</h3>
  <div class="row"><span class="ico">${ic("moon")}</span><span class="t"><b>السمة</b></span><div class="seg">${[["auto","تلقائي"],["dark","داكن"],["light","فاتح"]].map(([v,t])=>`<button class="${S.theme===v?"on":""}" onclick="S.theme='${v}';save();applyTheme();render()">${t}</button>`).join("")}</div></div>
  <div class="row"><span class="ico">${ic("target")}</span><span class="t"><b>الهدف اليومي</b><span>دروس في اليوم</span></span><div class="seg">${[1,2,3,5].map(v=>`<button class="${S.goal===v?"on":""}" onclick="S.goal=${v};save();render()">${v}</button>`).join("")}</div></div>
  <div class="row"><span class="ico">${ic("bell")}</span><span class="t"><b>تذكير يومي</b><span>كل يوم الساعة 8:00 صباحاً</span></span><button class="sw ${S.notif?"on":""}" onclick="toggleDailyNotification()" aria-label="التذكير اليومي"></button></div>
  <button class="row" style="width:100%;color:#ff8a80" onclick="resetAll()"><span class="ico" style="color:#ff8a80">${ic("trash")}</span><span class="t" style="text-align:right"><b>إعادة ضبط التقدم</b><span>حذف الدروس والإنجازات (الاشتراك لا يتأثر)</span></span></button>
  <button class="row" style="width:100%" onclick="openUrl(PRIVACY_URL)"><span class="ico">${ic("lock")}</span><span class="t" style="text-align:right"><b>سياسة الخصوصية</b></span>${ic("back")}</button>
  <p class="muted" style="text-align:center;margin:18px 0 6px">AI Nile · الإصدار 3.0<br>علي القاسم · صُنع بشغف 🌊</p>`;
}
const PRIVACY_URL="https://skfk86.github.io/ai-nile/privacy-policy.html";
function openUrl(u){window.open(u,"_system")}
function editName(){const n=prompt("اسمك:",S.name||"");if(n===null)return;S.name=n.trim().slice(0,40);save();render()}
function resetAll(){if(!confirm("سيتم حذف تقدمك بالكامل. متأكد؟"))return;Object.assign(S,{done:{},days:{},ach:{},bonusXp:0,rewarded:{},quizOk:{},rev:{},wrong:{},hints:{},exams:{},proj:{},track:""});save();render();toast("تمت إعادة ضبط التقدم")}
async function shareText(t){
  try{const sh=typeof Capacitor!=="undefined"&&Capacitor.Plugins?.Share;
    if(sh){await sh.share({title:"AI Nile",text:t});return}
    if(navigator.share){await navigator.share({title:"AI Nile",text:t});return}
    await navigator.clipboard.writeText(t);toast("تم النسخ — الصقه أينما شئت","copy")}catch(e){}
}
const shareProgress=()=>shareText(`أتعلّم الذكاء الاصطناعي بالعربية على AI Nile 🌊\nأكملت ${nd(S)} من ${L.length} درساً · ${xp(S)} XP · ${streak(S)} أيام متتالية 🔥`);

// ═══════════════════════════════════════════════════════════
// الاشتراك — AI Nile Pro عبر Google Play Billing 8 مباشرة (إضافة PlayBilling الأصلية، js/play-billing.js)
// المنتج: ainile_pro · خطتان: monthly و yearly (تجربة مجانية على السنوي للمؤهلين)
// في المتصفح فقط: وضع تجربة لاختبار الواجهة.
// ═══════════════════════════════════════════════════════════
const PRO_PRODUCT="ainile_pro", APP_VERSION="3.4.0";
let pwReason="",pwBusy=false,pwSlow=null;
const Billing={
  native(){return PlayBill.native()},
  init(){
    PlayBill.init({product:PRO_PRODUCT,version:APP_VERSION,onChange:()=>{render();if($("pwbox"))paintPaywall()}});
  },
  price(type){const p=PlayBill.plan(type==="ANNUAL"?"yearly":"monthly");return p?p.price:null},
  async buy(type){
    if(!this.native()){S.pro=true;save();render();closeSheet();confetti();toast("وضع التجربة: تم تفعيل Pro (المتصفح فقط)","gem");return}
    if(pwBusy)return;pwBusy=true;paintPaywall();
    const r=await PlayBill.buy(type==="ANNUAL"?"yearly":"monthly");
    pwBusy=false;
    if(r.ok){closeSheet();confetti();toast("مرحباً بك في Pro! 💎","gem");render();return}
    if(r.code!=="USER_CANCELED")toast(PlayBill.friendly(r.code),"info");
    if($("pwbox"))paintPaywall();
  },
  async restore(){
    if(!this.native()){toast(S.pro?"Pro مفعّل (وضع التجربة)":"لا توجد مشتريات في وضع التجربة","info");return}
    toast("جارٍ البحث عن اشتراكك…","refresh");
    const r=await PlayBill.restore();
    if(r.code!=="OK")toast(PlayBill.friendly(r.code),"info");
    else toast(r.ok?"تمت استعادة Pro ✓":"لا يوجد اشتراك نشط على حساب Google Play هذا","info");
    render();
  },
  manage(){
    if(!this.native()){if(confirm("وضع التجربة: إلغاء Pro؟")){S.pro=false;save();render()}return}
    PlayBill.manage();
  },
  support(){
    const t=PlayBill.supportText(`AI Nile ${APP_VERSION}`);
    openSheet(`<div class="pw"><h2>تفاصيل للدعم</h2><p class="muted">انسخ النص وأرسله لنا لنعرف سبب المشكلة. لا يحتوي على أي بيانات دفع.</p>
      <pre class="sup">${esc(t)}</pre>
      <button class="btn full" onclick="copySupport()">${ic("copy")} نسخ التفاصيل</button></div>`);
  }
};
async function copySupport(){const t=PlayBill.supportText(`AI Nile ${APP_VERSION}`);try{await navigator.clipboard.writeText(t);toast("تم النسخ ✓","copy")}catch(e){shareText(t)}}
const PRO_FEATS=[["route",`${PATHS.filter(x=>x.pro).length} دورات احترافية`,`${L.filter(l=>PATHS[l.p].pro).length} درساً جديداً في البيانات، المحتوى، المشاريع والأمان`],
["tool","مشاريع تطبيقية متقدمة","مشاريع لمعرض أعمالك مع خطوات وقائمة تحقق"],
["award","شهادات إتمام","شهادة باسمك لكل دورة تنجح في اختبارها النهائي"],
["bulb","تلميحات غير محدودة","نيلو يساعدك في أي سؤال صعب"],
["target","مراجعة أخطائي","نظام ذكي يعيد عليك الأسئلة التي أخطأت فيها"],
["brain","مراجعة بلا حدود","راجع متى شئت لتثبيت المعلومات"],
["x","بلا إعلانات","تعلّم بتركيز كامل بدون مقاطعة"]];
let plan="ANNUAL";
function openPaywall(reason){
  pwReason=reason||"";
  openSheet(`<div class="pw" id="pwbox"></div>`);
  paintPaywall();
  // إن لم تصل الأسعار خلال 12 ثانية نعرض رسالة واضحة بدل انتظار لا ينتهي
  clearTimeout(pwSlow);pwSlow=setTimeout(()=>{if($("pwbox")&&Billing.native()&&PlayBill.status==="loading"){PlayBill._slow=true;paintPaywall()}},12000);
}
function pickPlan(p){plan=p;buzz(10);paintPaywall()}
function paintPaywall(){
  const box=$("pwbox");if(!box)return;
  const why={hint:"انتهت تلميحات اليوم المجانية 😅",cert:"الشهادات متاحة لمشتركي Pro 🎓",mistakes:"مراجعة الأخطاء من مزايا Pro 🎯",review:"راجعت اليوم! المراجعات الإضافية مع Pro 🧠",project:"المشاريع المتقدمة جزء من Pro 🛠️"}[pwReason];
  const nat=Billing.native(),stt=nat?PlayBill.status:"web";
  const pm=PlayBill.plan("monthly"),py=PlayBill.plan("yearly");
  const ready=!nat||stt==="ready";
  const loading=nat&&stt==="loading"&&!PlayBill._slow;
  const fail=nat&&(stt==="unavailable"||(stt==="loading"&&PlayBill._slow));
  const monthsOff=(pm&&py&&pm.micros)?Math.round((1-py.micros/(pm.micros*12))*100):(nat?0:37);
  const perMonth=py&&py.micros?(py.micros/12e6).toLocaleString("en-US",{style:"currency",currency:py.currency,maximumFractionDigits:2}):"";
  const priceY=nat?(py?py.price:(loading?'<i class="skel"></i>':"—")):"14.99 $";
  const priceM=nat?(pm?pm.price:(loading?'<i class="skel"></i>':"—")):"1.99 $";
  const trial=nat?(py&&py.trialDays):7;
  const sel=plan==="ANNUAL"?py:pm;
  let cta=`${ic("gem")} اشترك الآن`;
  if(plan==="ANNUAL"&&trial)cta=`${ic("gem")} ابدأ ${trial} أيام مجاناً`;
  if(pwBusy)cta=`<span class="spin"></span> جارٍ فتح Google Play…`;
  box.innerHTML=`<div class="pw-hero"><div class="pw-glow"></div><div class="pw-m">${mascot("cheer",104)}</div>
    <h2>AI Nile <span class="gold">Pro</span></h2><p class="muted">${why||"اطلق العنان لرحلتك الكاملة في الذكاء الاصطناعي"}</p></div>
    <div class="pw-f">${PRO_FEATS.map((f,i)=>`<div style="--d:${i*45}ms">${ic(f[0])}<span><b>${f[1]}</b>${f[2]}</span></div>`).join("")}</div>
    <div class="plans">
      <button class="plan ${plan==="ANNUAL"?"on":""}" onclick="pickPlan('ANNUAL')"><span class="save">${monthsOff>0?`وفّر ${monthsOff}%`:"الأوفر"}</span><b>سنوي</b><span class="pp">${priceY}</span>${perMonth?`<small>${perMonth} / شهر</small>`:`<small>${trial?trial+" أيام مجاناً":"الأوفر"}</small>`}</button>
      <button class="plan ${plan==="MONTHLY"?"on":""}" onclick="pickPlan('MONTHLY')"><b>شهري</b><span class="pp">${priceM}</span><small>مرن، ألغِ متى شئت</small></button>
    </div>
    ${fail?`<div class="pw-err">${ic("info")}<div><b>الأسعار لم تصل من Google Play</b><span>${PlayBill.friendly(PlayBill.errCode||"TIMEOUT")}</span>
      <div class="pw-err-a"><button class="link" onclick="PlayBill._slow=false;PlayBill.retry();paintPaywall()">${ic("refresh")} إعادة المحاولة</button><button class="link" onclick="Billing.support()">تفاصيل للدعم</button></div></div></div>`:""}
    <button class="btn full pw-cta" ${(!ready||pwBusy||(nat&&!sel))?"disabled":""} onclick="Billing.buy(plan)">${loading?'<span class="spin"></span> جارٍ تحميل الأسعار…':cta}</button>
    <p class="pw-legal">${plan==="ANNUAL"&&trial?`مجاناً ${trial} أيام ثم ${priceY.replace(/<[^>]+>/g,"")} سنوياً. `:""}يتجدد الاشتراك تلقائياً ويمكنك إلغاؤه في أي وقت من Google Play. ${nat?"":"<br><b>وضع التجربة في المتصفح — لن يتم خصم أي مبلغ.</b>"}</p>
    <div class="pw-links"><button class="link" onclick="Billing.restore()">استعادة المشتريات</button>${nat?`<span>·</span><button class="link" onclick="Billing.support()">تفاصيل للدعم</button>`:""}</div>`;
}

// ══════════ المسارات المهنية ══════════
const trackItems=t=>t.paths.length+t.projects.length;
function trackPct(t,s=S){
  const d=t.paths.filter(p=>pc(s,p)===lessonsOf(p).length).length+t.projects.filter(id=>s.proj?.[id]?.done).length;
  return d/trackItems(t);
}
function trackCard(t){
  const pct=trackPct(t),mine=S.track===t.id;
  return `<button class="course track${mine?" mine":""}" style="--c:${t.c}" onclick="openTrack('${t.id}')">
    <span class="course-ic">${ic(t.ic)}</span>
    <span class="t"><b>${t.t}${mine?` <span class="mytag">مساري</span>`:""}</b><span>${t.d}</span>
    <span class="bar"><i style="width:${pct*100}%"></i></span><span class="course-sub">${Math.round(pct*100)}% · ${t.paths.length} دورات · ${t.projects.length} مشاريع</span></span></button>`;
}
function openTrack(id){
  curT=id;curView="track";renderTrack(id);
  if(!$("course").classList.contains("on")){$("course").classList.add("on");pushLayer("course")}
  $("coursebody").scrollTop=0;
}
function renderTrack(id){
  const t=TRACKS.find(x=>x.id===id),pct=trackPct(t),mine=S.track===id;
  $("coursetitle").textContent=t.t;
  const nextP=t.paths.find(p=>pc(S,p)<lessonsOf(p).length);
  let o=`<div class="chero" style="--c:${t.c}"><div class="chero-ic">${ic(t.ic)}</div><h2>${t.t}</h2><p>${t.d}</p>
    <div class="chips"><span>${ic("target")} ${t.out}</span></div>
    <div class="chips">${t.skills.map(k=>`<span>${k}</span>`).join("")}</div>
    <div class="bar"><i style="width:${pct*100}%"></i></div><p style="margin-top:6px;font-size:13px">${Math.round(pct*100)}% من المسار</p></div>`;
  o+=mine?bubble("cheer","هذا مسارك! أكمل الخطوات بالترتيب وستكون جاهزاً للسوق 💪",62)
         :`<button class="btn full" style="margin:6px 0 10px" onclick="S.track='${id}';save();renderTrack('${id}');toast('تم اختيار مسارك المهني 🎯','route')">${ic("route")} اختر هذا المسار</button>`;
  o+=`<h3>الخطوات بالترتيب</h3><div class="steps">`;
  t.paths.forEach((p,k)=>{
    const n=lessonsOf(p).length,c=pc(S,p),d=c===n,cur=p===nextP;
    o+=`<div class="tstep${d?" d":""}${cur?" cur":""}"><span class="tnum">${d?ic("check"):k+1}</span><div class="tbody">${courseCard(p)}</div></div>`;
  });
  o+=`</div><h3>مشاريع المسار ${ic("tool")}</h3>${bubble("think","المشاريع هي معرض أعمالك — هي ما يقنع العميل أو صاحب العمل",54)}`+t.projects.map(pid=>projCard(PROJECTS.find(x=>x.id===pid))).join("");
  if(mine)o+=`<button class="link" style="margin:14px auto 0;display:flex" onclick="S.track='';save();renderTrack('${id}')">تغيير المسار المهني</button>`;
  $("coursebody").innerHTML=o;
}

// ══════════ المشاريع التطبيقية ══════════
const projLocked=pr=>(pr.pro&&!isPro());
function projCard(pr){
  const st=S.proj[pr.id]||{},n=Object.keys(st.c||{}).length,done=st.done,lk=projLocked(pr);
  return `<button class="card proj${done?" done":""}${lk?" lk":""}" onclick="${lk?"openPaywall('project')":`openProject('${pr.id}')`}">
    <span class="ico" style="color:${PCOL[pr.p%PCOL.length]}">${ic(done?"check":lk?"lock":"tool")}</span>
    <span class="t"><b>${pr.t} ${pr.pro?proTag():""}</b><span>${pr.lvl} · ${pr.h} ساعات تقريباً · +${pr.xp} XP</span>
    ${!done&&n?`<span class="bar"><i style="width:${n/pr.check.length*100}%"></i></span>`:""}</span>${ic("back")}</button>`;
}
let curProj=null;
function openProject(id){
  const pr=PROJECTS.find(x=>x.id===id);if(projLocked(pr))return openPaywall("project");
  curProj=id;R=null;
  openLP(pr.t,PATHS[pr.p].t,0);$("lpnum").textContent=pr.lvl;
  renderProject();$("lbody").scrollTop=0;
}
function renderProject(){
  const pr=PROJECTS.find(x=>x.id===curProj),st=S.proj[pr.id]||(S.proj[pr.id]={c:{}});st.c=st.c||{};
  const n=pr.check.filter((_,k)=>st.c[k]).length,all=n===pr.check.length;
  $("lprogi").style.width=(st.done?100:n/pr.check.length*100)+"%";
  $("lbody").innerHTML=`<div class="lmeta" style="--c:${PCOL[pr.p%PCOL.length]}"><span>${PATHS[pr.p].t}</span><span>${ic("clock")} ${pr.h} ساعات</span><span>${ic("zap")} +${pr.xp} XP</span></div>
    <h2 class="ls-h">${pr.t}</h2><p class="ls-p">${pr.d}</p>
    <h2 class="ls-h">خطوات التنفيذ</h2><ol class="ls-step">${pr.steps.map(x=>`<li><span>${x}</span></li>`).join("")}</ol>
    <div class="ls-key">${ic("award")}<span><b>ما ستسلّمه</b>${pr.deliver}</span></div>
    <div class="ls-tip">${mascot("wink",40)}<span><b>نصيحة نيلو:</b> استعن بالذكاء الاصطناعي عند التعثر، لكن اكتب الكود وافهمه بنفسك — المشروع لك وأنت من سيشرحه في المقابلة.</span></div>
    <h2 class="ls-h">قائمة التحقق الذاتي</h2>
    <div class="checks">${pr.check.map((x,k)=>`<button class="chk${st.c[k]?" on":""}" onclick="toggleCheck(${k})" ${st.done?"disabled":""}><span class="box">${ic("check")}</span><span>${x}</span></button>`).join("")}</div>
    ${st.done?bubble("cheer","أنجزت هذا المشروع! أضفه إلى معرض أعمالك 🏆",70):""}`;
  $("lcomplete").innerHTML=st.done?`<button class="btn full" onclick="shareText('أنجزت مشروع «${pr.t}» ضمن رحلتي في AI Nile 🛠️')">${ic("share")} شارك إنجازك</button>`
    :`<button class="btn full" ${all?"":"disabled"} onclick="finishProject()">${ic("check")} ${all?`أنجزت المشروع (+${pr.xp} XP)`:`أكمل قائمة التحقق (${n}/${pr.check.length})`}</button>`;
}
function toggleCheck(k){const st=S.proj[curProj];st.c[k]?delete st.c[k]:st.c[k]=1;save();buzz(15);const y=$("lbody").scrollTop;renderProject();$("lbody").scrollTop=y}
function finishProject(){
  const pr=PROJECTS.find(x=>x.id===curProj);S.proj[pr.id].done=1;S.days[today()]=S.days[today()]||0;
  const nw=checkAch();save();confetti();buzz([30,50,30]);renderProject();$("lbody").scrollTop=0;render();
  toast(`+${pr.xp} XP · مشروع جديد في معرض أعمالك 🛠️`,"tool");
  if(nw.length)setTimeout(()=>toast("إنجاز جديد: "+nw[0]),1200);
}

// ── الترحيب لأول مرة ────────────────────────────────────
function onboarding(){
  if(S.onboarded)return;
  openSheet(`<div class="pw"><div class="pw-m">${mascot("cheer",130)}</div><h2>أهلاً! أنا ${NILO_NAME} 🦛</h2>
    <p>سأكون رفيقك في تعلّم الذكاء الاصطناعي بالعربي: ${L.length} درساً، اختبارات، وشهادات.</p>
    <input id="obn" class="inp" placeholder="اسمك (اختياري)" maxlength="40">
    <p class="muted" style="margin:10px 0 6px">كم درساً في اليوم؟</p>
    <div class="seg big">${[1,2,3,5].map(v=>`<button class="${S.goal===v?"on":""}" onclick="S.goal=${v};this.parentNode.querySelectorAll('button').forEach(b=>b.classList.remove('on'));this.classList.add('on')">${v}</button>`).join("")}</div>
    <button class="btn full" style="margin-top:16px" onclick="S.name=($('obn').value||'').trim();S.onboarded=true;save();closeSheet();render()">هيا نبدأ 🚀</button></div>`);
}
