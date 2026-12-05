// ═══════════════════════════════════════════════════════════
// نيلو — فرس النيل الأزرق، رفيق التعلّم في AI Nile
// mascot(mood, size)  mood: happy | cheer | think | sad | wow | wink | sleep
// ═══════════════════════════════════════════════════════════
const NILO_NAME="نيلو";
let _niloId=0;
function mascot(mood="happy",size=96){
  const u="n"+(++_niloId);
  const eyes={
    happy:`<ellipse cx="47" cy="40" rx="6" ry="7" fill="#fff"/><ellipse cx="73" cy="40" rx="6" ry="7" fill="#fff"/><circle cx="48" cy="41" r="3.6" fill="#0b2340"/><circle cx="74" cy="41" r="3.6" fill="#0b2340"/><circle cx="49.4" cy="39.4" r="1.3" fill="#fff"/><circle cx="75.4" cy="39.4" r="1.3" fill="#fff"/>`,
    cheer:`<path d="M41 41q6-8 12 0M67 41q6-8 12 0" stroke="#0b2340" stroke-width="3.2" fill="none" stroke-linecap="round"/>`,
    wink:`<ellipse cx="47" cy="40" rx="6" ry="7" fill="#fff"/><circle cx="48" cy="41" r="3.6" fill="#0b2340"/><circle cx="49.4" cy="39.4" r="1.3" fill="#fff"/><path d="M67 41q6-6 12 0" stroke="#0b2340" stroke-width="3.2" fill="none" stroke-linecap="round"/>`,
    think:`<ellipse cx="47" cy="40" rx="6" ry="7" fill="#fff"/><ellipse cx="73" cy="40" rx="6" ry="7" fill="#fff"/><circle cx="49" cy="37.5" r="3.4" fill="#0b2340"/><circle cx="75" cy="37.5" r="3.4" fill="#0b2340"/><path d="M41 31l11 2M68 33l11-2" stroke="#1d5f93" stroke-width="2.2" stroke-linecap="round"/>`,
    sad:`<ellipse cx="47" cy="41" rx="6" ry="6.5" fill="#fff"/><ellipse cx="73" cy="41" rx="6" ry="6.5" fill="#fff"/><circle cx="47" cy="42.5" r="3.4" fill="#0b2340"/><circle cx="73" cy="42.5" r="3.4" fill="#0b2340"/><path d="M40 33l11-3M80 33l-11-3" stroke="#1d5f93" stroke-width="2.2" stroke-linecap="round"/><path d="M41 50q-2 5 0 7q2-2 0-7" fill="#7fd0ff"/>`,
    wow:`<circle cx="47" cy="40" r="7.5" fill="#fff"/><circle cx="73" cy="40" r="7.5" fill="#fff"/><circle cx="47" cy="40" r="4.2" fill="#0b2340"/><circle cx="73" cy="40" r="4.2" fill="#0b2340"/><circle cx="48.6" cy="38.4" r="1.5" fill="#fff"/><circle cx="74.6" cy="38.4" r="1.5" fill="#fff"/>`,
    sleep:`<path d="M41 42q6 4 12 0M67 42q6 4 12 0" stroke="#0b2340" stroke-width="3" fill="none" stroke-linecap="round"/>`
  }[mood]||"";
  const mouth={
    happy:`<path d="M52 70q8 7 16 0" stroke="#0b2340" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    wink:`<path d="M52 69q8 8 16 0" stroke="#0b2340" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    cheer:`<path d="M49 67q11 15 22 0z" fill="#0b2340"/><path d="M53 72q7 5 14 0q-7 7-14 0" fill="#ff8fa3"/><rect x="55" y="67" width="4" height="3.5" rx="1" fill="#fff"/><rect x="61" y="67" width="4" height="3.5" rx="1" fill="#fff"/>`,
    think:`<path d="M53 71q4-2 7 0t7-1" stroke="#0b2340" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
    sad:`<path d="M52 73q8-6 16 0" stroke="#0b2340" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    wow:`<ellipse cx="60" cy="71" rx="4.5" ry="5.5" fill="#0b2340"/>`,
    sleep:`<ellipse cx="60" cy="71" rx="3" ry="2" fill="#0b2340"/>`
  }[mood]||"";
  const up=mood==="cheer"||mood==="wow";
  const arms=up
    ? `<path d="M30 84q-12-8-14-22" stroke="url(#${u}b)" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M90 84q12-8 14-22" stroke="url(#${u}b)" stroke-width="9" stroke-linecap="round" fill="none"/>`
    : mood==="think"
    ? `<path d="M31 88q-6 8 2 12" stroke="url(#${u}b)" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M89 88q4-14-14-18" stroke="url(#${u}b)" stroke-width="9" stroke-linecap="round" fill="none"/>`
    : `<path d="M31 86q-8 8-4 15" stroke="url(#${u}b)" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M89 86q8 8 4 15" stroke="url(#${u}b)" stroke-width="9" stroke-linecap="round" fill="none"/>`;
  const extra=mood==="think"?`<g fill="#e6b450"><circle cx="100" cy="22" r="3"/><circle cx="107" cy="13" r="4.5"/></g>`
    :mood==="sleep"?`<text x="92" y="24" font-size="14" font-weight="700" fill="#8fc6ef" font-family="sans-serif">z</text><text x="102" y="14" font-size="10" font-weight="700" fill="#8fc6ef" font-family="sans-serif">z</text>`
    :mood==="cheer"?`<g fill="#e6b450"><path d="M14 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M104 36l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/></g>`:"";
  return `<svg class="nilo nilo-${mood}" width="${size}" height="${size}" viewBox="0 0 120 120" role="img" aria-label="${NILO_NAME}">
<defs>
<linearGradient id="${u}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5bb4ea"/><stop offset="1" stop-color="#2a7dc4"/></linearGradient>
<linearGradient id="${u}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9dcfa"/><stop offset="1" stop-color="#78bfee"/></linearGradient>
</defs>
<ellipse cx="60" cy="114" rx="30" ry="4.5" fill="#000" opacity=".18"/>
<g class="nilo-bd">
<ellipse cx="60" cy="92" rx="31" ry="22" fill="url(#${u}b)"/>
<ellipse cx="60" cy="96" rx="19" ry="14" fill="#9fd6f7" opacity=".55"/>
<path d="M50 94q4-6 10 0q6-6 10 0M55 101q5-4 10 0" stroke="#1b5f99" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".55"/>
<rect x="38" y="106" width="14" height="9" rx="4.5" fill="#2a7dc4"/><rect x="68" y="106" width="14" height="9" rx="4.5" fill="#2a7dc4"/>
${arms}
</g>
<g class="nilo-hd">
<circle cx="36" cy="22" r="7" fill="#2f86cb"/><circle cx="36" cy="22" r="3.5" fill="#ff9fb4"/>
<circle cx="84" cy="22" r="7" fill="#2f86cb"/><circle cx="84" cy="22" r="3.5" fill="#ff9fb4"/>
<ellipse cx="60" cy="44" rx="32" ry="27" fill="url(#${u}b)"/>
<ellipse cx="60" cy="64" rx="25" ry="15" fill="url(#${u}s)"/>
<ellipse cx="52" cy="60" rx="2.6" ry="3.4" fill="#1b5f99"/><ellipse cx="68" cy="60" rx="2.6" ry="3.4" fill="#1b5f99"/>
<ellipse cx="36" cy="57" rx="5.5" ry="3.5" fill="#ff8fa3" opacity=".55"/><ellipse cx="84" cy="57" rx="5.5" ry="3.5" fill="#ff8fa3" opacity=".55"/>
${eyes}${mouth}
<g transform="translate(60 18)"><path d="M0-12q5 6 0 12q-5-6 0-12z" fill="#e6b450"/><path d="M0 0q-9-2-11-10q8 0 11 10zM0 0q9-2 11-10q-8 0-11 10z" fill="#f7cf6b"/><path d="M-8 1h16" stroke="#27b5a3" stroke-width="2.4" stroke-linecap="round"/></g>
</g>
${extra}
</svg>`;
}

// رسائل نيلو حسب الموقف — تتبدّل عشوائياً لتبقى مرحة
const NILO_LINES={
  morning:["صباح الخير! هل أنت مستعد لدرس اليوم؟ ☀️","يوم جديد يعني مهارة جديدة. هيا بنا!","أنا مستعد منذ الصباح الباكر… وأنت؟ 😄"],
  evening:["مساء الخير! ما رأيك في درس قصير قبل النوم؟ 🌙","آخر النهار وقت رائع للتعلّم الهادئ","خمس دقائق فقط… وتنام أذكى من الأمس 😉"],
  streak:["🔥 {n} أيام متتالية! أنت كالنيل… لا تتوقف","سلسلة من {n} أيام! أنا فخور بك جداً","{n} أيام متتالية؟ هذا إنجاز حقيقي 💪"],
  start:["أهلاً! أنا نيلو 🦛 وسأرافقك في كل درس","ابدأ بالدرس الأول — أعدك أنه سيكون ممتعاً"],
  correct:["أحسنت! 🎉","إجابة نموذجية! عقلك يعمل بكفاءة 🔥","رائع! هذا هو الصواب تماماً","ممتاز! أنت تتعلم بسرعة","إجابة صحيحة! 👏"],
  wrong:["لا بأس، الخطأ أول خطوة نحو الفهم 💙","قريب جداً! فكّر مرة أخرى بهدوء","حتى أذكى الناس يخطئون… حاول مجدداً","لا مشكلة، المهم أنك تحاول"],
  reveal:["ركّز في هذا الشرح — سيصنع فرقاً","الآن عرفت الإجابة، ولن تنساها أبداً 😉"],
  done:["درس جديد في رصيدك! 🎒","أنهيت الدرس! أنت نجم ⭐","كل درس يقرّبك من الاحتراف"],
  pathDone:["أنهيت المسار كاملاً؟! أنت أسطورة 🏆"],
  locked:["هذا المسار في انتظارك… بضع نقاط إضافية وتفتحه 🔓"],
  pro:["مع Pro تفتح جميع الدورات، وأرافقك بتلميحات ذكية 💎"],
  hint:["دعني أساعدك… 🤔"],
  review:["المراجعة تثبّت المعلومة في الذاكرة الطويلة 🧠","هيا نرى إن كنت ما زلت تتذكر 😄"],
  examPass:["نجحت في الاختبار النهائي! 🎓 مبارك يا بطل"],
  examFail:["اقتربت كثيراً! راجع الدروس وعُد أقوى 💪"]
};
function niloSay(key,vars={}){
  const a=NILO_LINES[key]||NILO_LINES.correct;
  return a[Math.floor(Math.random()*a.length)].replace(/\{(\w+)\}/g,(_,k)=>vars[k]??"");
}
