// ═══════════════════════════════════════════════════════════
// PlayBill — اشتراكات Google Play عبر الإضافة الأصلية PlayBilling (Play Billing 8)
// مشترك بين تطبيقات النيل. لا يحتاج أي خادم أو مفتاح.
//   PlayBill.init({product:"x_pro", onChange:fn})
//   PlayBill.status  "web" | "loading" | "ready" | "unavailable"
//   PlayBill.active  اشتراك فعّال؟   PlayBill.plan("monthly"|"yearly") → {price, trialDays, offerToken}
//   PlayBill.buy(basePlan)  PlayBill.restore()  PlayBill.manage()  PlayBill.supportText()
// ═══════════════════════════════════════════════════════════
const PlayBill=(()=>{
  const CACHE="playbill.v1",TIMEOUT=12000;
  const logs=[],t0=Date.now();
  const st={product:"",status:"loading",active:false,err:"",errCode:"",offers:[],onChange:()=>{},since:0,lastPurchase:null};
  try{const c=JSON.parse(localStorage.getItem(CACHE)||"{}");st.active=!!c.active;st.since=c.since||0}catch(e){}
  const log=m=>{const s=((Date.now()-t0)/1000).toFixed(1);logs.push(`[${s}s] ${m}`);if(logs.length>120)logs.shift()};
  const native=()=>typeof Capacitor!=="undefined"&&Capacitor.isNativePlatform?.();
  const P=()=>native()?Capacitor.Plugins?.PlayBilling||null:null;
  const save=()=>{try{localStorage.setItem(CACHE,JSON.stringify({active:st.active,since:st.since}))}catch(e){}};
  const emit=()=>{try{st.onChange(api)}catch(e){console.log(e)}};
  const setActive=on=>{if(on!==st.active){st.active=on;st.since=on?Date.now():0;save();log("active → "+on);emit()}};
  const withTimeout=(p,ms,label)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej({code:"TIMEOUT",message:label+" timeout "+ms/1000+"s"}),ms))]);
  const errText=e=>(e&&(e.code||e.errorMessage||e.message))?`${e.code||""} ${e.message||e.errorMessage||""}`.trim():String(e);
  function applyPurchases(list){
    const mine=(list||[]).filter(p=>(p.products||[]).includes(st.product));
    const ok=mine.some(p=>p.state===1);
    log(`purchases: ${mine.length} for ${st.product}, active=${ok}`+(mine.some(p=>p.state===2)?" (pending)":""));
    return {ok,pending:mine.some(p=>p.state===2)};
  }
  async function load(){
    const pl=P();
    if(!pl){st.status=native()?"unavailable":"web";st.err=native()?"plugin missing":"";st.errCode=native()?"NO_PLUGIN":"";log("plugin: "+(pl?"yes":"none")+", native="+native());emit();return}
    st.status="loading";st.err="";st.errCode="";emit();
    try{
      await withTimeout(pl.connect(),TIMEOUT,"connect");log("connected");
      const r=await withTimeout(pl.getProducts({ids:[st.product]}),TIMEOUT,"products");
      log(`products ${r.code} (${r.responseCode}) ${r.debugMessage||""} n=${(r.products||[]).length}`+((r.unfetched||[]).length?" unfetched="+JSON.stringify(r.unfetched):""));
      const prod=(r.products||[]).find(p=>p.productId===st.product);
      st.offers=prod?prod.offers||[]:[];
      if(!prod||!st.offers.length){st.status="unavailable";st.errCode=r.code&&r.code!=="OK"?r.code:"NO_PRODUCT";st.err=r.debugMessage||"product not returned";}
      else st.status="ready";
      try{const o=await withTimeout(pl.getPurchases(),TIMEOUT,"purchases");if(o.code==="OK")setActive(applyPurchases(o.purchases).ok);else log("owned query "+o.code+" "+(o.debugMessage||""))}catch(e){log("owned error "+errText(e))}
    }catch(e){st.status="unavailable";st.errCode=e?.code||"ERROR";st.err=errText(e);log("load error "+st.err)}
    emit();
  }
  const api={
    get status(){return st.status},get active(){return st.active},get err(){return st.err},get errCode(){return st.errCode},
    native,
    init(o){
      st.product=o.product;st.onChange=o.onChange||st.onChange;log("init "+st.product+" v"+(o.version||"?"));
      const pl=P();
      if(pl){
        pl.addListener?.("log",x=>log("· "+x.msg));
        pl.addListener?.("purchasesUpdated",r=>{log(`update ${r.code} n=${(r.purchases||[]).length}`);if(r.code==="OK"){const a=applyPurchases(r.purchases);if(a.ok)setActive(true);if(a.pending)st.lastPurchase="pending"}});
        document.addEventListener("resume",()=>this.refresh());
      }
      load();
    },
    retry(){return load()},
    async refresh(){const pl=P();if(!pl||st.status!=="ready")return;try{const o=await pl.getPurchases();if(o.code==="OK")setActive(applyPurchases(o.purchases).ok)}catch(e){}},
    // خطة: monthly أو yearly. نفضّل عرض التجربة المجانية إن كان المستخدم مؤهلاً (Google لا ترسلها لغير المؤهلين)
    plan(bp){
      const all=st.offers.filter(o=>o.basePlanId===bp);if(!all.length)return null;
      const base=all.find(o=>!o.offerId)||all[0],trial=all.find(o=>o.offerId&&(o.phases||[]).some(p=>p.micros===0));
      const chosen=trial||base,ph=(chosen.phases||[]),rec=ph[ph.length-1]||{};
      const free=ph.find(p=>p.micros===0);
      const days=free?((m=>m?(+m[1]||0)*7+(+m[2]||0)+(+m[3]||0)*30:0)(/P(?:(\d+)W)?(?:(\d+)D)?(?:(\d+)M)?/.exec(free.period))):0;
      return {price:rec.price,micros:rec.micros,currency:rec.currency,period:rec.period,trialDays:days,offerToken:chosen.offerToken};
    },
    async buy(bp){
      const pl=P();if(!pl)return {ok:false,code:"NO_PLUGIN"};
      if(st.status!=="ready")await load();
      const pn=this.plan(bp);if(!pn)return {ok:false,code:st.errCode||"NO_PLAN"};
      log("buy "+bp);
      try{
        const r=await pl.purchase({productId:st.product,offerToken:pn.offerToken});
        log(`purchase ${r.code} ${r.debugMessage||""}`);
        if(r.code==="USER_CANCELED")return {ok:false,code:"USER_CANCELED"};
        if(r.code==="ITEM_ALREADY_OWNED"){await this.restore();return {ok:st.active,code:r.code}}
        if(r.code!=="OK")return {ok:false,code:r.code,msg:r.debugMessage};
        const a=applyPurchases(r.purchases);if(a.ok)setActive(true);
        return {ok:a.ok,pending:a.pending,code:a.pending?"PENDING":"OK"};
      }catch(e){log("purchase error "+errText(e));return {ok:false,code:e?.code||"ERROR",msg:errText(e)}}
    },
    async restore(){
      const pl=P();if(!pl)return {ok:false,code:"NO_PLUGIN"};
      try{const o=await withTimeout(pl.getPurchases(),TIMEOUT,"restore");if(o.code!=="OK")return {ok:false,code:o.code};const a=applyPurchases(o.purchases);setActive(a.ok);return {ok:a.ok,code:"OK"}}
      catch(e){log("restore error "+errText(e));return {ok:false,code:e?.code||"ERROR"}}
    },
    manage(){const pl=P();if(pl)pl.manage({productId:st.product}).catch(()=>window.open("https://play.google.com/store/account/subscriptions","_system"));else window.open("https://play.google.com/store/account/subscriptions","_blank")},
    supportText(extra){
      return [`app: ${extra||""}`,`product: ${st.product}`,`status: ${st.status} ${st.errCode} ${st.err}`,`active: ${st.active}`,
        `offers: ${st.offers.map(o=>o.basePlanId+(o.offerId?"/"+o.offerId:"")).join(", ")||"-"}`,`ua: ${navigator.userAgent}`,"— log —",...logs].join("\n");
    },
    // رسالة مفهومة للمستخدم حسب رمز الخطأ
    friendly(code){
      return ({BILLING_UNAVAILABLE:"خدمة الدفع في Google Play غير متاحة على هذا الجهاز أو الحساب الآن. تأكد أن متجر Play محدّث وأنك مسجّل الدخول فيه، ثم أعد المحاولة.",
        SERVICE_UNAVAILABLE:"تعذّر الاتصال بـ Google Play. تحقق من الإنترنت ثم أعد المحاولة.",NETWORK_ERROR:"تعذّر الاتصال بـ Google Play. تحقق من الإنترنت ثم أعد المحاولة.",
        SERVICE_DISCONNECTED:"انقطع الاتصال بـ Google Play. أعد المحاولة.",TIMEOUT:"Google Play تأخّر في الرد. تحقق من الإنترنت ثم أعد المحاولة.",
        ITEM_UNAVAILABLE:"الاشتراك غير متاح لحسابك في Google Play حالياً.",NO_PRODUCT:"الاشتراك غير متاح لحسابك في Google Play حالياً.",
        DEVELOPER_ERROR:"حدث خطأ في إعداد الاشتراك. أرسل لنا «تفاصيل للدعم».",NO_PLUGIN:"الدفع غير متاح في هذه النسخة. حدّث التطبيق من Google Play.",
        PENDING:"عملية الدفع قيد المعالجة. سيتفعّل الاشتراك تلقائياً عند اكتمالها.",ERROR:"حدث خطأ غير متوقع. أعد المحاولة."})[code]||"تعذّر إكمال العملية الآن. أعد المحاولة بعد قليل.";
    }
  };
  return api;
})();
