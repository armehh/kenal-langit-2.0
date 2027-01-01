
(()=>{
const L=x=>Array.isArray(x)?x[lang=="ms"?0:1]:x;
Object.assign(T.ms,{m3:"IATA → ICAO",m4:"Negeri",m5:"Fakta → Lapangan",m6:"Pengetahuan penerbangan",m7:"Campuran",path:"Laluan",cards:"Kad",back:"← Kembali",check:"Uji pemahaman",nextU:"Unit seterusnya",ap0:"Kenali 18 lapangan terbang",ap0d:"Flashcard ikut kawasan",unit:"Unit",rec:"Seterusnya",units:"unit selesai",mk:["Betul!","Salah."],qn:"soalan",nolv:"Mod ini tiada tahap; semua soalan dari unit Belajar.",quit:"Keluar",keys:"Petua: tekan 1 hingga 4 pada papan kekunci untuk jawab.",dT:"Cabaran harian",dS:"10 soalan campuran, sama untuk semua orang hari ini.",dGo:"Mula cabaran",dDone:(o,n)=>`Siap hari ini: ${o}/${n} betul. Datang lagi esok!`,dStreak:n=>`${n} hari berturut-turut`,practice:"Latihan bebas",correct:"betul",fAll:"Semua",fNew:"Belum tahu",fKnown:"Sudah tahu",fNone:"Tiada kad dalam tapisan ini."});
Object.assign(T.en,{m3:"IATA → ICAO",m4:"State",m5:"Fact → Airport",m6:"Aviation knowledge",m7:"Mixed",path:"Path",cards:"Cards",back:"← Back",check:"Check your understanding",nextU:"Next unit",ap0:"Meet the 18 airports",ap0d:"Flashcards by region",unit:"Unit",rec:"Up next",units:"units done",mk:["Correct!","Wrong."],qn:"questions",nolv:"This mode has no levels; questions come from the Learn units.",quit:"Quit",keys:"Tip: press 1 to 4 on your keyboard to answer.",dT:"Daily challenge",dS:"10 mixed questions, the same for everyone today.",dGo:"Start challenge",dDone:(o,n)=>`Done for today: ${o}/${n} correct. Come back tomorrow!`,dStreak:n=>`${n}-day streak`,practice:"Free practice",correct:"correct",fAll:"All",fNew:"Not yet known",fKnown:"Known",fNone:"No cards match this filter."});

const nm=a=>[NAMES[a.iata][0],NAMES[a.iata][1]];
const opts=(ok,others)=>shuffle([ok,...others]);
const gen={
 1:(a,P)=>({s:a.iata+"?",a:a.iata,ref:a.iata,air:1,o:opts({id:a.iata,t:nm(a)},shuffle(P.filter(z=>z!==a)).slice(0,3).map(z=>({id:z.iata,t:nm(z)})))}),
 2:(a,P)=>({s:nm(a),a:a.iata,ref:a.iata,air:1,o:opts({id:a.iata,t:a.iata},shuffle(P.filter(z=>z!==a)).slice(0,3).map(z=>({id:z.iata,t:z.iata})))}),
 3:(a,P)=>({s:[`Apakah kod ICAO bagi ${a.iata}?`,`What is the ICAO code for ${a.iata}?`],a:a.iata,ref:a.iata,air:1,o:opts({id:a.iata,t:a.icao},shuffle(P.filter(z=>z!==a)).slice(0,3).map(z=>({id:z.iata,t:z.icao})))}),
 4:a=>{const ss=shuffle([...new Set(AIRPORTS.map(z=>z.state))].filter(s=>s!=a.state)).slice(0,3);
  return{s:[`${a.iata} (${a.city}) terletak di negeri mana?`,`Which state is ${a.iata} (${a.city}) in?`],a:a.state,ref:a.iata,air:1,o:opts({id:a.state,t:a.state},ss.map(s=>({id:s,t:s})))}},
 5:(a,P)=>{const m=f=>f.split(a.city).join("___");
  return{s:[`Lapangan terbang manakah ini? “${m(a.fact.ms)}”`,`Which airport is this? “${m(a.fact.en)}”`],a:a.iata,ref:a.iata,air:1,o:opts({id:a.iata,t:`${a.iata} · ${a.city}`},shuffle(P.filter(z=>z!==a)).slice(0,3).map(z=>({id:z.iata,t:`${z.iata} · ${z.city}`})))}}
};
Object.keys(gen).forEach(k=>{const f=gen[k];gen[k]=(a,P)=>{const q=f(a,P);q.fact=a.fact;return q}});
const KQ=()=>KL_UNITS.flatMap(u=>u.q.map(q=>({s:[q[0],q[1]],a:q[3],ref:u.id,air:0,e:q[4],fact:{ms:q[4][0],en:q[4][1]},o:shuffle(q[2].map((t,i)=>({id:i,t})))})));
function build(){
  const P=poolOf(),m=cfg.md,ai=shuffle(P),kq=shuffle(KQ());
  if(m==6)return kq.slice(0,10);
  if(m==7)return shuffle([...kq.slice(0,4),...ai.slice(0,6).map((a,i)=>gen[[1,2,3,4,5,4][i]](a,P))]);
  return ai.slice(0,10).map(a=>gen[m](a,P));
}

// Cabaran harian: set soalan ditentukan oleh tarikh Malaysia (UTC+8), jadi semua orang dapat soalan yang sama.
const DK="kl-daily",dayKey=(off=0)=>new Date(Date.now()+8*36e5+off*864e5).toISOString().slice(0,10);
function seeded(key,fn){
  let s=0;for(const c of key)s=Math.imul(s,31)+c.charCodeAt(0)|0;
  const real=Math.random;
  Math.random=()=>{s=s+0x6D2B79F5|0;let x=Math.imul(s^s>>>15,1|s);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296};
  try{return fn()}finally{Math.random=real}
}
function dailyState(){
  const d=ls.get(DK,null),today=dayKey();
  if(!d||!d.d)return{done:false,streak:0};
  return{done:d.d==today,streak:d.d==today||d.d==dayKey(-1)?d.streak:0,ok:d.ok,n:d.n};
}
function startDaily(){
  if(dailyState().done)return;
  const keep=cfg,day=dayKey();let list;
  cfg={lv:"med",md:7};
  try{list=seeded(day,build)}finally{cfg=keep}
  Q={pool:AIRPORTS,list,i:0,score:0,streak:0,missed:[],missedQ:[],finished:false,daily:day,lv:"med",md:7};
  go("quiz");ask();
}
window.KLDaily={state:dailyState,start:startDaily};
function dailyCard(){
  const d=dailyState();
  return `<div class="dly${d.done?" done":""}"><span class="dly-i">${ic(d.done?"check":"calendar")}</span><div class="dly-m"><b>${t("dT")}</b><p>${d.done?t("dDone")(d.ok,d.n):t("dS")}</p>${d.streak?`<span class="dly-s">${ic("flame")} ${t("dStreak")(d.streak)}</span>`:""}</div>${d.done?"":`<button class="cta" type="button" id="dgo">${t("dGo")}</button>`}</div>`;
}

const MI={1:["tag","Teka nama daripada kod","Guess the name from the code"],2:["type","Teka kod daripada nama","Guess the code from the name"],3:["swap","Padankan kod IATA dengan ICAO","Match IATA to ICAO codes"],4:["pin","Di negeri mana lapangan ini?","Which state is it in?"],5:["bulb","Teka lapangan daripada fakta","Guess the airport from a fact"],6:["plane","Soalan am daripada unit Belajar","General questions from the Learn units"],7:["dice","Gabungan semua jenis soalan","A bit of every question type"]};
setup=function(){
  Q=null;
  $("#qbox").innerHTML=`<div class="qsu"><h2 class="pg-h">${t("quiz")}</h2>${dailyCard()}<h3 class="qsu-p">${t("practice")}</h3>
  <p class="lbl">${t("mode")}</p><div class="mgrid">${[1,2,3,4,5,6,7].map(m=>`<button class="mc${m==7?" wide":""}" data-m="${m}"><span class="mi">${ic(MI[m][0])}</span><span><b>${t("m"+m)}</b><small>${MI[m][lang=="ms"?1:2]}</small></span></button>`).join("")}</div>
  <p class="lbl">${t("level")}</p>${seg("lv",["easy","med","hard"],cfg.lv)}<p class="lvn" id="lvn">${t("nolv")}</p>
  <p class="sum" id="sum"></p><button class="cta" id="go">${t("start")}</button></div>`;
  if($("#dgo"))$("#dgo").onclick=startDaily;
  const refresh=()=>{
    $$("#qbox .mc").forEach(b=>b.classList.toggle("on",+b.dataset.m==cfg.md));
    $$("#lv button").forEach(b=>b.classList.toggle("on",b.dataset.v==cfg.lv));
    const off=cfg.md==6;$("#lv").classList.toggle("off",off);$("#lvn").hidden=!off;
    const n=cfg.md>=6?10:Math.min(10,poolOf().length);
    $("#sum").textContent=`${n} ${t("qn")} · ${t("m"+cfg.md)}${off?"":" · "+t(cfg.lv)}`;
  };
  $$("#qbox .mc").forEach(b=>b.onclick=()=>{cfg.md=+b.dataset.m;refresh()});
  $$("#lv button").forEach(b=>b.onclick=()=>{cfg.lv=b.dataset.v;refresh()});
  $("#go").onclick=()=>{Q={pool:poolOf(),list:build(),i:0,score:0,streak:0,missed:[],missedQ:[],finished:false,lv:cfg.lv,md:cfg.md};ask()};
  refresh();$("main").scrollTop=0;
};
ask=function(){
  if(Q.list[0]&&Q.list[0].iata)Q.list=Q.list.map(a=>gen[1](a,AIRPORTS));
  Q.missedQ=Q.missedQ||[];
  if(Q.i>=Q.list.length)return finish();
  const q=Q.list[Q.i];$("main").scrollTop=0;
  $("#qbox").innerHTML=`<div class="bar"><i style="width:${Q.i/Q.list.length*100}%"></i></div>
  <div class="meta"><span>${Q.daily?t("dT")+" · ":""}${Q.i+1}/${Q.list.length}</span><span class="qm-r"><span>${t("score")}: <b>${Q.score}</b></span><span class="qm-s${Q.streak>1?" hot":""}">${ic("flame")} ${Q.streak}</span><button type="button" id="quit">${t("quit")}</button></span></div>
  <div class="q" id="qs"></div><div class="opts" id="opts"></div><p class="fb" id="fb"></p><p class="qkeys">${t("keys")}</p>`;
  $("#quit").onclick=()=>setup();
  $("#qs").textContent=L(q.s);
  if(q.s&&!Array.isArray(q.s))$("#qs").style.fontFamily="var(--mono)";
  const box=$("#opts");
  q.o.forEach(o=>{
    const b=document.createElement("button");b.textContent=L(o.t);b.dataset.id=o.id;
    b.onclick=()=>{
      const good=o.id==q.a;
      $$("#opts button").forEach(x=>x.disabled=true);
      b.classList.add(good?"ok":"no");
      if(!good)[...box.children].find(x=>x.dataset.id==q.a).classList.add("ok");
      if(good){Q.score+=10+Q.streak*2;Q.streak++}else{Q.streak=0;Q.missed.push(q.ref);Q.missedQ.push(q)}
      $("#fb").textContent=t("mk")[good?0:1];
      const n=document.createElement("button");n.className="cta";n.textContent=t("next");
      n.onclick=()=>{Q.i++;ask()};box.appendChild(n);n.focus();
    };
    box.appendChild(b);
  });
};
finish=function(){
  Q.finished=true;
  if(Q.daily&&!dailyState().done){
    const n=Q.list.length;ls.set(DK,{d:Q.daily,streak:dailyState().streak+1,ok:n-Q.missed.length,n});
  }
  const total=Q.list.length,ok=total-Q.missed.length,mq=Q.missedQ||[];
  missedSet=new Set(mq.filter(q=>q.air).map(q=>q.ref));
  const ans=q=>L(q.o.find(o=>o.id==q.a).t);
  $("#qbox").innerHTML=`<h2 class="pg-h">${Q.daily?t("dT"):t("done")}</h2><div class="res"><div class="res-r" style="--p:${ok/total*100}%"><span><b>${ok}/${total}</b>${t("correct")}</span></div><div class="res-s"><span>${t("score")}</span><b>${Q.score}</b>${Q.daily?`<span class="dly-s">${ic("flame")} ${t("dStreak")(dailyState().streak)}</span>`:""}</div></div>
  <h3>${t("missed")}</h3>${mq.length?`<ul class="res-m">${mq.map(q=>`<li><small>${L(q.s)}</small><b>${ans(q)}</b></li>`).join("")}</ul>`:`<p>${t("none")}</p>`}
  <input id="nick" maxlength="20" placeholder="${t("nick")}"><button class="cta" id="send">${t("send")}</button><p class="fb" id="fb"></p>
  <button class="cta sec" id="again">${t("again")}</button>${mq.length?`<button class="cta sec" id="rev">${t("review")}</button>`:""}`;
  $("main").scrollTop=0;
  $("#nick").value=ls.get("kl-name","");
  $("#again").onclick=setup;
  if($("#rev"))$("#rev").onclick=()=>{LV.v=missedSet.size?"cards":"path";go("learn")};
  $("#send").onclick=async()=>{
    const name=$("#nick").value.trim();if(!name)return $("#nick").focus();
    ls.set("kl-name",name);
    try{
      const r=await fetch("/api/leaderboard",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,score:Q.score,level:Q.lv||cfg.lv,mode:Q.md||cfg.md})});
      if(!r.ok)throw 0;$("#fb").textContent=t("sent");$("#send").disabled=true;
    }catch(e){$("#fb").textContent=t("fail")}
  };
};

addEventListener("keydown",e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||!$("#quiz").classList.contains("on")||!Q||Q.finished||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;
  const b=/^[1-4]$/.test(e.key)&&$$("#opts button:not(.cta)")[e.key-1];
  if(b&&!b.disabled)b.click();
});

const LV={v:"path",a:{},f:"all",last:null};
const prog=()=>ls.get("kl-course",{});
const isDone=id=>(prog()[id]||0)>=2;
const st=document.createElement("style");
st.textContent=`.ltabs{display:flex;gap:4px;margin:0 0 20px;padding:4px;border-radius:14px;background:var(--s0);border:1px solid var(--line)}.ltabs button{flex:1;background:none;color:var(--muted);font-weight:600;border-radius:10px;padding:10px}.ltabs button.on{background:var(--cyan);color:var(--ink);font-weight:700}
.path{position:relative}.path .uc{position:relative}.path .uc:not(:last-child)::after{content:"";position:absolute;left:36px;top:100%;height:11px;width:2px;background:var(--line)}
.lp{display:flex;justify-content:space-between;margin-bottom:8px;color:var(--muted)}.lp span{display:inline-block}.lp span::first-letter{text-transform:uppercase}.lp b{color:var(--text)}
.lf{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 6px}.lf button{padding:7px 14px;border-radius:99px;font-size:.88rem;border:1px solid var(--line);background:var(--s0)}.lf button.on{background:var(--sel);border-color:var(--cyan);color:var(--cyan)}
.fc.turn{animation:klturn .28s ease}@keyframes klturn{from{transform:rotateY(80deg);opacity:.3}to{transform:none;opacity:1}}
.dly{display:flex;align-items:center;gap:16px;padding:18px;border-radius:18px;background:var(--yellow);color:#241700;margin:16px 0 4px}
.dly-i{flex:none;width:48px;height:48px;border-radius:14px;display:grid;place-items:center;background:#241700;color:var(--yellow);font-size:1.25rem}
.dly-m{flex:1;min-width:0}.dly-m b{font-size:1.1rem}.dly-m p{font-size:.92rem;line-height:1.35}
.dly .cta{width:auto;margin:0;background:#241700;color:#fff;flex:none}.dly .cta:hover{background:#43300a}
.dly.done{background:var(--s0);color:var(--text);border:1px solid var(--green)}.dly.done .dly-i{background:var(--green);color:var(--ink)}
.dly-s{display:inline-flex;align-items:center;gap:5px;font-weight:700;font-size:.88rem;margin-top:5px}.dly.done .dly-s,.res .dly-s{color:var(--yellow)}
@media (max-width:520px){.dly{flex-wrap:wrap}.dly .cta{width:100%}}
.qsu-p{font-size:1.2rem;margin:26px 0 0}
.qm-r{display:flex;align-items:center;gap:14px}.qm-r b{color:var(--text)}.qm-s.hot{color:var(--yellow);font-weight:700}.meta #quit{padding:6px 12px;font-size:.85rem;border-radius:99px}
.qkeys{color:var(--muted);font-size:.85rem;margin-top:12px}@media (hover:none){.qkeys{display:none}}#opts:has(.cta)~.qkeys{display:none}
.res{display:flex;align-items:center;justify-content:center;gap:28px;margin:18px 0 22px}
.res-r{width:132px;height:132px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--green) var(--p),var(--s2) 0)}
.res-r span{width:108px;height:108px;border-radius:50%;background:var(--navy2);display:flex;flex-direction:column;align-items:center;justify-content:center;color:var(--muted);font-size:.88rem;line-height:1.2}.res-r b{font-size:1.9rem;color:var(--text)}
.res-s{display:flex;flex-direction:column;color:var(--muted)}.res-s>b{font-size:3rem;line-height:1;color:var(--cyan);font-variant-numeric:tabular-nums}
.res-m{list-style:none;padding:0}.res-m li{display:flex;flex-direction:column;gap:2px;padding:10px 0}
.uc{display:flex;align-items:center;gap:14px;width:100%;text-align:left;margin-bottom:10px;padding:14px;border-radius:16px;border:1px solid var(--line);background:var(--navy2)}
.uc.next{border-color:var(--cyan)}.uc .ic{flex:none;width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:var(--s2);color:var(--cyan);font-size:1.15rem}.uc.next .ic{background:var(--cyan);color:var(--ink)}.uc.dn .ic{background:#0f3d33;color:var(--green)}.uc .m{flex:1}.uc .s{color:var(--green);font-weight:700}.uc small{display:block}
.pts li{border:0;padding:4px 0}.mq{margin-top:10px;padding:14px}.mq p{margin-bottom:8px}
.qsu .coach{margin:4px 0 6px}.qsu .rabbit{height:72px}.qsu .bubble{font-size:.85rem;padding:8px 10px}
.mgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mc.wide{grid-column:1/-1}
.mc{display:flex;align-items:center;gap:12px;text-align:left;padding:14px;border:1px solid var(--line);background:var(--s0);border-radius:16px}
.mc b{display:block}.mc small{display:block;color:var(--muted);line-height:1.25;margin-top:2px}.mi{flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--s2);color:var(--cyan);font-size:1.1rem}.mc.on .mi{background:var(--cyan);color:var(--ink)}
.mc.on{border-color:var(--cyan);background:var(--sel);box-shadow:0 0 0 1px var(--cyan)}
.seg.off{opacity:.4;pointer-events:none}.lvn{color:var(--muted);font-size:.8rem;margin-top:6px}
.sum{color:var(--muted);text-align:center;margin-top:16px;font-size:.9rem}
@media (max-width:520px){.mgrid{grid-template-columns:1fr;gap:6px}.mc{padding:10px 12px}}`;
document.head.appendChild(st);

const tabs=()=>`<div class="ltabs"><button data-v="path" class="${LV.v=="cards"?"":"on"}">${ic("route")} ${t("path")}</button><button data-v="cards" class="${LV.v=="cards"?"on":""}">${ic("cards")} ${t("cards")}</button></div>`;
const wire=()=>{
  $$("#lbox [data-v]").forEach(b=>{if(b.parentNode.className=="ltabs")b.onclick=()=>{LV.v=b.dataset.v;buildCards()}});
  $$("#lbox [data-nav]").forEach(b=>b.onclick=()=>{LV.v=b.dataset.nav;LV.a={};buildCards();$("#learn").scrollTop=0;$("main").scrollTop=0});
};
function viewPath(){
  const p=prog(),done=KL_UNITS.filter(u=>isDone(u.id)).length,nx=KL_UNITS.find(u=>!isDone(u.id));
  let h=`<h1 class="pg-h" style="margin-bottom:18px">${t("learn")}</h1>`+tabs()+`<p class="lp"><span>${t("units")}</span><b>${done}/${KL_UNITS.length}</b></p><div class="bar"><i style="width:${done/KL_UNITS.length*100}%"></i></div>
  <div class="path"><button class="uc" data-nav="cards"><span class="ic">${ic("map")}</span><span class="m"><b>${t("ap0")}</b><small>${t("ap0d")}</small></span></button>`;
  KL_UNITS.forEach((u,i)=>{h+=`<button class="uc ${nx===u?"next":isDone(u.id)?"dn":""}" data-nav="${u.id}"><span class="ic">${ic(u.ic)}</span><span class="m"><b>${t("unit")} ${i+1}: ${L(u.t)}</b><small>${nx===u?t("rec"):(p[u.id]!=null?p[u.id]+"/3":"")}</small></span>${isDone(u.id)?`<span class="s">${ic("check")}</span>`:""}</button>`});
  $("#lbox").innerHTML=h+"</div>";
}
function viewUnit(u){
  const n=u.q.length,i0=KL_UNITS.indexOf(u),nx=KL_UNITS[i0+1];
  let h=`<button data-nav="path">${t("back")}</button><h1 class="pg-h" style="margin:18px 0 10px">${L(u.t)}</h1><ul class="pts">${u.p.map(x=>`<li>${L(x)}</li>`).join("")}</ul><h3>${t("check")}</h3>`;
  u.q.forEach((q,qi)=>{
    const a=LV.a[qi];
    h+=`<div class="card mq"><p><b>${qi+1}. ${L([q[0],q[1]])}</b></p><div class="opts">${q[2].map((o,oi)=>`<button data-q="${qi}" data-o="${oi}" ${a!=null?"disabled":""} class="${a!=null&&oi==q[3]?"ok":a==oi?"no":""}">${L(o)}</button>`).join("")}</div>${a!=null?`<p class="fb"><small>${L(q[4])}</small></p>`:""}</div>`;
  });
  const got=Object.keys(LV.a).length==n,sc=u.q.filter((q,qi)=>LV.a[qi]==q[3]).length;
  if(got)h+=`<p class="q">${t("score")}: ${sc}/${n}${sc>=2?" ✓":""}</p>${nx?`<button class="cta" data-nav="${nx.id}">${t("nextU")}</button>`:""}<button class="cta sec" data-nav="path">${t("back")}</button>`;
  $("#lbox").innerHTML=h;
  $$("#lbox [data-q]").forEach(b=>b.onclick=()=>{
    LV.a[b.dataset.q]=+b.dataset.o;
    if(Object.keys(LV.a).length==n){const p=prog(),s=u.q.filter((q,qi)=>LV.a[qi]==q[3]).length;p[u.id]=Math.max(p[u.id]||0,s);ls.set("kl-course",p)}
    buildCards();
  });
}
function viewCards(){
  const known=ls.get("kl-known",{}),n=AIRPORTS.filter(a=>known[a.iata]===1).length;
  const fits=a=>LV.f=="all"||(LV.f=="known")==(known[a.iata]===1);
  let h=`<h1 class="pg-h" style="margin-bottom:18px">${t("learn")}</h1>`+tabs()+`<p class="lp"><span>${t("known")}</span><b>${n}/${AIRPORTS.length}</b></p><div class="bar"><i style="width:${n/AIRPORTS.length*100}%"></i></div>
  <div class="lf" role="group">${[["all","fAll"],["new","fNew"],["known","fKnown"]].map(x=>`<button type="button" data-lf="${x[0]}" class="${LV.f==x[0]?"on":""}" aria-pressed="${LV.f==x[0]}">${t(x[1])}</button>`).join("")}</div><p class="lvn">${t("flip")}</p>`;
  if(!AIRPORTS.some(fits))h+=`<p class="lvn" style="margin-top:20px">${t("fNone")}</p>`;
  ["Semenanjung","Sabah","Sarawak"].filter(r=>AIRPORTS.some(a=>REG(a)==r&&fits(a))).forEach(r=>{
    h+=`<h3>${t(r)}</h3><div class="grid">`;
    AIRPORTS.filter(a=>REG(a)==r&&fits(a)).forEach(a=>{
      const s=known[a.iata]===1?"k":known[a.iata]===0?"r":"",f=flip[a.iata];
      h+=`<div class="fcw ${s} ${missedSet.has(a.iata)?"miss":""}"><button class="fc${LV.last==a.iata?" turn":""}" data-f="${a.iata}">${f?`${nameOf(a,lang)}<br><small>${a.state}</small>`:`<b>${a.iata}</b><br><small>${a.icao}</small>`}</button>
      <div class="act"><button data-k="${a.iata}" data-v="1" aria-label="${t("known")}">✓</button><button data-k="${a.iata}" data-v="0" aria-label="review">↻</button></div></div>`;
    });
    h+=`</div>`;
  });
  $("#lbox").innerHTML=h;LV.last=null;
  $$("#lbox .lf button").forEach(b=>b.onclick=()=>{LV.f=b.dataset.lf;buildCards()});
  $$("#lbox .fc").forEach(b=>b.onclick=()=>{LV.last=b.dataset.f;flip[b.dataset.f]=!flip[b.dataset.f];buildCards()});
  $$("#lbox .act button").forEach(b=>b.onclick=()=>{known[b.dataset.k]=+b.dataset.v;ls.set("kl-known",known);buildCards()});
}
buildCards=function(){
  const u=KL_UNITS.find(x=>x.id==LV.v);
  if(u)viewUnit(u);else if(LV.v=="cards")viewCards();else viewPath();
  wire();
};
setup();buildCards();
})();
