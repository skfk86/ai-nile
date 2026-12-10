// ═══════════════════════════════════════════════════════════
// حساب اختياري: تسجيل الدخول بـ Google عبر Firebase
// - يربط الاشتراك (RevenueCat) بالحساب فيعود Pro على أي جهاز
// - يحفظ التقدّم في Firestore ويدمجه بين الأجهزة
// يعمل فقط عندما تُضاف إضافات Firebase في البناء (سر GOOGLE_SERVICES_JSON)،
// وإلا يبقى مخفياً تماماً ويعمل التطبيق كالمعتاد بدون حساب.
// ═══════════════════════════════════════════════════════════
const SYNC_KEYS=["done","days","ach","bonusXp","rewarded","quizOk","rev","wrong","exams","proj","name","track","goal","onboarded"];

// دمج تقدّمين دون فقدان أي إنجاز: الاتحاد للكائنات، الأكبر للأرقام، "أو" للقيم المنطقية
function mergeVal(a,b){
  if(a==null)return b;if(b==null)return a;
  if(typeof a==="number"&&typeof b==="number")return Math.max(a,b);
  if(typeof a==="boolean"||typeof b==="boolean")return !!a||!!b;
  if(typeof a==="object"&&typeof b==="object"&&!Array.isArray(a)&&!Array.isArray(b)){
    const o={...a};for(const k in b)o[k]=mergeVal(a[k],b[k]);return o}
  return a||b;            // النصوص: نفضّل المحلي إن وُجد
}
function mergeProgress(local,cloud){
  const out={};SYNC_KEYS.forEach(k=>{out[k]=mergeVal(local[k],cloud?.[k])});
  out.wrong=local.wrong||{};          // الأخطاء الحالية تخص هذا الجهاز (تُحذف عند التصحيح)
  out.goal=local.goal||cloud?.goal||2;
  return out;
}

const Account={
  user:null,syncing:false,lastSync:0,_t:null,
  auth(){return typeof Capacitor!=="undefined"&&Capacitor.isNativePlatform()?Capacitor.Plugins?.FirebaseAuthentication||null:null},
  db(){return typeof Capacitor!=="undefined"&&Capacitor.isNativePlatform()?Capacitor.Plugins?.FirebaseFirestore||null:null},
  avail(){return !!(this.auth()&&this.db())},
  ref(){return `users/${this.user.uid}`},

  async init(){
    if(!this.avail())return;
    try{
      const {user}=await this.auth().getCurrentUser();
      if(user){this.user=user;await this.linkBilling();await this.pull()}
    }catch(e){console.log("Account init",e)}
  },

  async signIn(){
    if(!this.avail()){toast("تسجيل الدخول غير متاح في هذه النسخة","info");return}
    try{
      const {user}=await this.auth().signInWithGoogle();
      if(!user)return;
      this.user=user;
      if(!S.name&&user.displayName){S.name=user.displayName.split(" ")[0];save()}
      await this.linkBilling();
      await this.pull();
      render();toast("تم تسجيل الدخول — اشتراكك وتقدّمك محفوظان ☁️","check");
    }catch(e){if(!/cancel/i.test(String(e?.message||e)))toast("تعذّر تسجيل الدخول، حاول مرة أخرى","info")}
  },

  async signOut(){
    if(!confirm("تسجيل الخروج؟ سيبقى تقدّمك على هذا الجهاز، ويمكنك الدخول لاحقاً لاستعادته."))return;
    try{
      await this.push(true);
      await this.auth().signOut();
      const P=Billing.plugin();if(P&&Billing.ready){try{const {customerInfo}=await P.logOut();Billing.apply(customerInfo)}catch(e){}}
    }catch(e){}
    this.user=null;render();toast("تم تسجيل الخروج","info");
  },

  async deleteAccount(){
    if(!confirm("حذف الحساب نهائياً؟ سيُحذف تقدّمك المحفوظ في السحابة وبيانات تسجيل الدخول. لن يُلغى اشتراك Google Play تلقائياً — ألغِه من Google Play إن أردت."))return;
    try{
      await this.db().deleteDocument({reference:this.ref()});
      await this.auth().deleteUser();
      const P=Billing.plugin();if(P&&Billing.ready){try{await P.logOut()}catch(e){}}
      this.user=null;render();toast("تم حذف الحساب وبياناته","info");
    }catch(e){
      // Firebase يطلب أحياناً دخولاً حديثاً قبل الحذف
      toast("للأمان: سجّل الدخول مرة أخرى ثم أعد محاولة الحذف","info");
      try{await this.auth().signOut()}catch(_){}
      this.user=null;render();
    }
  },

  // ربط RevenueCat بمعرّف المستخدم: الاشتراك يتبع الحساب لا الجهاز
  async linkBilling(){
    if(!this.user)return;
    for(let i=0;i<20&&!Billing.ready&&RC_KEY;i++)await new Promise(r=>setTimeout(r,500));
    const P=Billing.plugin();if(!P||!Billing.ready)return;
    try{const {customerInfo}=await P.logIn({appUserID:this.user.uid});Billing.apply(customerInfo)}catch(e){console.log("RC logIn",e)}
  },

  async pull(){
    if(!this.user)return;
    try{
      const res=await this.db().getDocument({reference:this.ref()});
      const raw=res?.snapshot?.data?.progress;
      const cloud=raw?JSON.parse(raw):null;
      Object.assign(S,mergeProgress(S,cloud));
      save(false);render();
      await this.push(true);
    }catch(e){console.log("pull",e)}
  },

  async push(now){
    if(!this.user||!this.avail())return;
    if(!now){clearTimeout(this._t);this._t=setTimeout(()=>this.push(true),4000);return}
    if(this.syncing)return;this.syncing=true;
    try{
      const data={};SYNC_KEYS.forEach(k=>data[k]=S[k]);
      await this.db().setDocument({reference:this.ref(),data:{progress:JSON.stringify(data),updatedAt:Date.now(),v:1},merge:true});
      this.lastSync=Date.now();
    }catch(e){console.log("push",e)}
    this.syncing=false;
  },

  card(){
    if(!this.avail())return "";
    if(!this.user)return `<h3>الحساب</h3>
      <button class="row" style="width:100%" onclick="Account.signIn()"><span class="ico go">${ic("user")}</span><span class="t" style="text-align:right"><b>تسجيل الدخول بـ Google</b><span>اختياري — يحفظ اشتراكك وتقدّمك وينقلهما لأي جهاز</span></span>${ic("back")}</button>`;
    const u=this.user;
    return `<h3>الحساب</h3>
      <div class="row"><span class="ico go">${ic("check")}</span><span class="t"><b>${esc(u.displayName||"حساب Google")}</b><span>${esc(u.email||"")}${this.lastSync?" · تمت المزامنة ☁️":""}</span></span></div>
      <button class="row" style="width:100%" onclick="Account.push(true).then(()=>{render();toast('تمت المزامنة ☁️','check')})"><span class="ico">${ic("refresh")}</span><span class="t" style="text-align:right"><b>مزامنة الآن</b></span></button>
      <button class="row" style="width:100%" onclick="Account.signOut()"><span class="ico">${ic("back")}</span><span class="t" style="text-align:right"><b>تسجيل الخروج</b></span></button>
      <button class="row" style="width:100%" onclick="Account.deleteAccount()"><span class="ico">${ic("trash")}</span><span class="t" style="text-align:right"><b>حذف الحساب وبياناته</b></span></button>`;
  }
};
