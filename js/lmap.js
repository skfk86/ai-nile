// ═══════════ ملخّص الدرس في صورة — إنفوجرافيك خاص بكل درس يُبنى من محتواه ═══════════
const LMAP_IC=["brain","target","code","rocket","trend","tool","chart","spark","rocket","lock","code","trend","zap","brain"];
function lmText(s,n=70){const t=String(s).replace(/<[^>]+>/g,"").replace(/[«»"]/g,"").replace(/\s+/g," ").trim();return t.length>n?t.slice(0,n-1).replace(/\s+\S*$/,"")+"…":t}
function lessonMap(i){
  const l=L[i],col=PCOL[l.p%PCOL.length],secs=[];let cur=null;
  l.body.forEach(b=>{if(b.h){cur={h:b.h,items:[],step:null,cmp:null};secs.push(cur)}else if(cur){if(b.l)cur.items.push(...b.l);if(b.step)cur.step=b.step;if(b.cmp)cur.cmp=b.cmp}});
  const key=(l.body.find(b=>b.key)||{}).key;
  const nodes=secs.slice(0,5).map((s,k)=>{
    let inner="";
    if(s.step)inner=`<div class="lm-flow">${s.step.slice(0,4).map((x,j)=>`<div class="lm-st" style="--d:${.15+k*.12+j*.1}s"><b>${j+1}</b><span>${esc(lmText(x,46))}</span></div>`).join(`<i class="lm-ar"></i>`)}</div>`;
    else if(s.cmp)inner=`<div class="lm-cmp"><div class="bad">${ic("x")}<span>${esc(lmText(s.cmp[0],60))}</span></div><div class="good">${ic("check")}<span>${esc(lmText(s.cmp[1],60))}</span></div></div>`;
    else if(s.items.length)inner=`<div class="lm-chips">${s.items.slice(0,3).map((x,j)=>`<span style="--d:${.2+k*.12+j*.08}s">${esc(lmText(x,52))}</span>`).join("")}</div>`;
    return `<div class="lm-node" style="--d:${.1+k*.12}s"><div class="lm-dot">${k+1}</div><div class="lm-body"><h4>${esc(lmText(s.h,56))}</h4>${inner}</div></div>`;
  }).join("");
  return `<figure class="lmap" style="--c:${col}">
    <div class="lm-head"><div class="lm-orb"><span class="lm-ring"></span><span class="lm-ring r2"></span>${ic(LMAP_IC[l.p]||"spark")}</div>
      <div><small>ملخّص الدرس في صورة</small><b>${esc(l.t)}</b></div></div>
    <div class="lm-tl">${nodes}</div>
    ${key?`<div class="lm-key">${ic("zap")}<span>${esc(lmText(key,140))}</span></div>`:""}
  </figure>`;
}
