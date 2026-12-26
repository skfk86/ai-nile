// ═══════════ FK — رسوم توضيحية متحركة (SVG) للدروس ═══════════
// مشترك بين تطبيقات النيل. الألوان من متغيرات CSS: --fa --fb --fc (ألوان) --fs (سطح) --ft (نص) --fm (باهت) --fl (خطوط)
const FK=(()=>{
  const X=s=>String(s).replace(/&(?![a-z#0-9]+;)/gi,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" class="ft${o.c?" "+o.c:""}" font-size="${o.fs||11}" text-anchor="${(o.ltr?{start:"start",end:"end"}:{start:"end",end:"start"})[o.a]||"middle"}"${o.w?` font-weight="${o.w}"`:""}${o.ltr?' direction="ltr"':""}>${X(s)}</text>`;
  const st=d=>d!=null?` style="animation-delay:${d}s"`:"";
  // صندوق: fill = fb (سطح) | fa | fbx | fcx (ألوان)
  const B=(x,y,w,h,label,o={})=>`<g class="${o.cls||"pop"}"${st(o.d)}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r??9}" class="${o.f||"fb"}"/>${label?T(x+w/2,y+h/2+(o.fs||11)*.36,label,o):""}</g>`;
  const A=(x1,y1,x2,y2,o={})=>{const cx=o.curve?(x1+x2)/2:null,cy=o.curve?Math.min(y1,y2)-o.curve:null;
    return `<path d="M${x1} ${y1} ${o.curve?`Q${cx} ${cy} `:"L"}${x2} ${y2}" class="fa-line${o.still?"":" flow"}${o.cl?" "+o.cl:""}" marker-end="url(#fkar)"${st(o.d)}/>`};
  const C=(x,y,r,o={})=>`<circle cx="${x}" cy="${y}" r="${r}" class="${o.f||"fa"}${o.cls?" "+o.cls:""}"${st(o.d)}/>`;
  const L=(x1,y1,x2,y2,o={})=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${o.cls||"fl-line"}"${st(o.d)}/>`;
  const P=(d,o={})=>`<path d="${d}" class="${o.cls||"fa-line"}"${st(o.d)}${o.fill?` fill="${o.fill}"`:""}/>`;
  // أيقونات صغيرة
  const I={
    doc:(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0h16l8 8v22H0z" class="fb"/><path d="M5 12h14M5 17h14M5 22h9" class="fl-line"/></g>`,
    img:(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><rect width="28" height="22" rx="4" class="fb"/><circle cx="9" cy="8" r="3" class="fcx"/><path d="M3 19l7-7 5 5 4-3 6 5" class="fa-line"/></g>`,
    mic:(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><rect x="7" width="10" height="16" rx="5" class="fbx"/><path d="M3 11a9 9 0 0 0 18 0M12 20v5" class="fa-line"/></g>`,
    phone:(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><rect width="34" height="60" rx="7" class="fb"/><rect x="4" y="7" width="26" height="44" rx="2" class="fa"/><circle cx="17" cy="55" r="2" class="fbx"/></g>`,
    gear:(x,y,s=1,cls="spin")=>`<g transform="translate(${x} ${y}) scale(${s})"><g class="${cls}"><path d="M10-2h4l1 4 3 1 3-2 3 3-2 3 1 3 4 1v4l-4 1-1 3 2 3-3 3-3-2-3 1-1 4h-4l-1-4-3-1-3 2-3-3 2-3-1-3-4-1v-4l4-1 1-3-2-3 3-3 3 2 3-1z" class="fbx" transform="translate(-12 -12)"/><circle r="4" class="fb"/></g></g>`,
    user:(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><circle cx="12" cy="8" r="6" class="fa"/><path d="M1 26a11 11 0 0 1 22 0z" class="fa"/></g>`,
    lock:(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><rect y="10" width="22" height="16" rx="3" class="fbx"/><path d="M5 10V7a6 6 0 0 1 12 0v3" class="fb-line"/></g>`,
    star:(x,y,s=1,c="fbx")=>`<path transform="translate(${x} ${y}) scale(${s})" d="M8 0l2.4 5 5.6.8-4 3.9 1 5.5L8 12.6 3 15.2l1-5.5-4-3.9L5.6 5z" class="${c}"/>`,
    check:(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><circle cx="9" cy="9" r="9" class="fcx"/><path d="M5 9l3 3 5-6" class="fw-line"/></g>`,
    cross:(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><circle cx="9" cy="9" r="9" class="fred"/><path d="M6 6l6 6M12 6l-6 6" class="fw-line"/></g>`,
    bulb:(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M12 0a9 9 0 0 0-5 16v4h10v-4A9 9 0 0 0 12 0z" class="fbx pulse"/><path d="M8 24h8" class="fa-line"/></g>`,
    cloud:(x,y,s=1)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M8 28a8 8 0 0 1 0-16 11 11 0 0 1 21-2 9 9 0 0 1 3 18z" class="fa"/>`,
    db:(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 4v18c0 2.5 6 4.5 13 4.5S26 24.5 26 22V4" class="fa"/><ellipse cx="13" cy="4" rx="13" ry="4.5" class="fbx"/><path d="M0 13c0 2.5 6 4.5 13 4.5S26 15.5 26 13" class="fa-line"/></g>`
  };
  const DEFS=`<defs><linearGradient id="fkga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--fa);stop-opacity:.34"/><stop offset="1" style="stop-color:var(--fa);stop-opacity:.12"/></linearGradient><linearGradient id="fkgb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--fb);stop-opacity:.36"/><stop offset="1" style="stop-color:var(--fb);stop-opacity:.12"/></linearGradient><linearGradient id="fkgc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--fc);stop-opacity:.34"/><stop offset="1" style="stop-color:var(--fc);stop-opacity:.12"/></linearGradient><linearGradient id="fkgs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--fs)"/><stop offset="1" style="stop-color:var(--fs);stop-opacity:.75"/></linearGradient><linearGradient id="fkgax" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--fa)"/><stop offset="1" style="stop-color:color-mix(in srgb,var(--fa) 70%,#000)"/></linearGradient><linearGradient id="fkgbx" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb,var(--fb) 80%,#fff)"/><stop offset="1" style="stop-color:var(--fb)"/></linearGradient><linearGradient id="fkgcx" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb,var(--fc) 85%,#fff)"/><stop offset="1" style="stop-color:var(--fc)"/></linearGradient><marker id="fkar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="fa-arrow"/></marker></defs>`;
  const svg=(body,cap)=>`<figure class="lfig"><svg viewBox="0 0 320 170" class="fk" role="img" aria-label="${cap}">${DEFS}${body}</svg><figcaption>${cap}</figcaption></figure>`;
  return {T,B,A,C,L,P,I,svg};
})();
