// ═══════════════════════════════════════════════════════════
// مشاركة كصورة — بطاقة تقدّم وشهادة تُرسم على Canvas بدقة 1080×1350
// أندرويد: Filesystem (كتابة الصورة في الكاش) + Share · المتصفح: Web Share أو تنزيل
// ═══════════════════════════════════════════════════════════
const SHW=1080,SHH=1350;
function svgImg(svg){return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg.replace("<svg ",'<svg xmlns="http://www.w3.org/2000/svg" '))})}
async function canvasBase(){
  try{await document.fonts.load('700 40px "IBM Plex Sans Arabic"')}catch(e){}
  const c=document.createElement("canvas");c.width=SHW;c.height=SHH;const x=c.getContext("2d");
  const g=x.createRadialGradient(SHW/2,300,50,SHW/2,500,1100);g.addColorStop(0,"#165089");g.addColorStop(.6,"#0a2442");g.addColorStop(1,"#061525");
  x.fillStyle=g;x.fillRect(0,0,SHW,SHH);
  x.fillStyle="#27b5a322";x.beginPath();x.moveTo(0,SHH-260);for(let k=0;k<=SHW;k+=20)x.lineTo(k,SHH-260+Math.sin(k/90)*26);x.lineTo(SHW,SHH);x.lineTo(0,SHH);x.fill();
  x.direction="rtl";x.textAlign="center";return [c,x];
}
const F=(w,s)=>`${w} ${s}px "IBM Plex Sans Arabic",Tahoma,sans-serif`;
function rr(x,X,Y,W,H,R){x.beginPath();x.roundRect?x.roundRect(X,Y,W,H,R):x.rect(X,Y,W,H)}
function brand(x,d=0){x.font=F(700,46);x.fillStyle="#fff";x.fillText("AI Nile",SHW/2,SHH-90-d);x.font=F(500,28);x.fillStyle="#ffffffaa";x.fillText("تعلّم الذكاء الاصطناعي بالعربي",SHW/2,SHH-48-d)}

async function progressCanvas(){
  const [c,x]=await canvasBase(),lv=level();
  const m=await svgImg(mascot("cheer",120));if(m)x.drawImage(m,SHW/2-210,90,420,420);
  x.font=F(700,64);x.fillStyle="#fff";x.fillText(S.name?`${S.name}`:"رحلتي في AI Nile",SHW/2,590);
  x.font=F(600,36);x.fillStyle="#f7cf6b";x.fillText(`المستوى ${lv.n} · ${lv.t}`,SHW/2,650);
  const st=[[`${streak(S)}`,"أيام متتالية 🔥"],[`${nd(S)}/${L.length}`,"دروس مكتملة"],[`${xp(S)}`,"نقاط XP"]];
  st.forEach(([v,t],k)=>{const w=300,X=SHW/2+(1-k)*318;
    x.fillStyle="#ffffff14";rr(x,X-w/2+10,720,w-20,220,36);x.fill();
    x.fillStyle="#fff";x.font=F(700,76);x.fillText(v,X,830);x.font=F(500,30);x.fillStyle="#ffffffbb";x.fillText(t,X,890)});
  const done=Object.keys(S.ach).length;
  x.fillStyle="#e6b45026";rr(x,140,990,SHW-280,90,45);x.fill();
  x.font=F(600,34);x.fillStyle="#f7cf6b";x.fillText(`🏆 ${done} إنجازات · ${Object.values(S.exams).filter(v=>v>=PASS).length} شهادات`,SHW/2,1048);
  brand(x);return c;
}
async function certCanvas(p){
  const [c,x]=await canvasBase();
  const gg=x.createLinearGradient(0,0,SHW,SHH);gg.addColorStop(0,"#f7cf6b");gg.addColorStop(.5,"#c98f1d");gg.addColorStop(1,"#f7cf6b");
  x.strokeStyle=gg;x.lineWidth=18;rr(x,40,40,SHW-80,SHH-80,48);x.stroke();
  x.lineWidth=2;rr(x,72,72,SHW-144,SHH-144,36);x.stroke();
  const m=await svgImg(mascot("cheer",120));if(m)x.drawImage(m,SHW/2-160,110,320,320);
  x.font=F(600,36);x.fillStyle="#f7cf6b";x.fillText("شـهـادة إتـمـام",SHW/2,490);
  x.font=F(700,84);x.fillStyle="#fff";x.fillText(S.name,SHW/2,620);
  x.font=F(500,38);x.fillStyle="#ffffffcc";x.fillText("أتمّ بنجاح دورة",SHW/2,710);
  x.font=F(700,56);x.fillStyle="#f7cf6b";
  const t=PATHS[p].t,words=t.split(" ");let line="",y=800;const lines=[];
  words.forEach(w=>{const tt=line?line+" "+w:w;if(x.measureText(tt).width>SHW-240){lines.push(line);line=w}else line=tt});lines.push(line);
  lines.forEach((l,k)=>x.fillText(l,SHW/2,y+k*72));y+=lines.length*72;
  x.font=F(500,34);x.fillStyle="#ffffffaa";x.fillText(`بنتيجة ${Math.round(S.exams[p]*100)}% في الاختبار النهائي`,SHW/2,y+20);
  x.font=F(500,30);x.fillText(new Date().toLocaleDateString("ar-EG",{year:"numeric",month:"long",day:"numeric"}),SHW/2,y+80);
  brand(x,60);return c;
}
async function shareCanvas(c,text,name="ainile.png"){
  const data=c.toDataURL("image/png");
  try{
    const nat=typeof Capacitor!=="undefined"&&Capacitor.isNativePlatform();
    const FS=nat&&Capacitor.Plugins?.Filesystem,SH=nat&&Capacitor.Plugins?.Share;
    if(FS&&SH){
      const {uri}=await FS.writeFile({path:name,data:data.split(",")[1],directory:"CACHE"});
      await SH.share({title:"AI Nile",text,files:[uri]});return;
    }
    const blob=await (await fetch(data)).blob(),file=new File([blob],name,{type:"image/png"});
    if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text,title:"AI Nile"});return}
    const a=document.createElement("a");a.href=data;a.download=name;a.click();toast("تم حفظ الصورة","share");
  }catch(e){if(e?.name!=="AbortError"&&!/cancel/i.test(e?.message||""))shareText(text)}
}
async function shareProgressImg(){toast("جاري تجهيز الصورة…","share");shareCanvas(await progressCanvas(),`أتعلّم الذكاء الاصطناعي بالعربي على AI Nile 🌊`,"ainile-progress.png")}
async function shareCertImg(p){toast("جاري تجهيز الشهادة…","award");shareCanvas(await certCanvas(p),`أتممت دورة «${PATHS[p].t}» على AI Nile 🎓`,"ainile-certificate.png")}
