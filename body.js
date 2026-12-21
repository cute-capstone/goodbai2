/* 回歸共生 CH.01 未來訊號：探索未來共生墓葬（依組上企劃 2026.12.21）
   一進關卡就全螢幕；每一步只有一件事：
   STEP 01 進入未來都市：鏡頭自己走進街區，牆上長著大小不一、像蟲癭的構造
   STEP 02 探索衍體構造：五個探索點（外部構造／內部剖面／附著位置／日常情境／紀念介面），點了鏡頭就飛過去；也能自己拖曳轉、滾輪縮放
   STEP 03 提出未來疑問：發現這些構造其實是墓葬 → 三個思辨問題（先呈現結果，不解釋原因） */
(()=>{
const host=document.getElementById('bd-stage'); if(!host) return;
const stepEl=document.getElementById('bdStep'), log=document.getElementById('bdLog'), act=document.getElementById('bdAct'), next=document.getElementById('bdNext');
let frame=null, seen=false, ready=false, state='idle';
const send=m=>frame?.contentWindow?.postMessage(m,'*');
const mount=()=>{ if(frame) return;
  frame=document.createElement('iframe'); frame.title='衍體：長在城市建築上的未來共生墓葬'; frame.allowFullscreen=true;
  frame.src='body/index.html?guide'; host.prepend(frame); };
new IntersectionObserver(([e])=>{ if(e.isIntersecting) mount(); },{rootMargin:'600px 0px'}).observe(host);
new IntersectionObserver(([e])=>{ seen=e.isIntersecting; start(); },{threshold:.35}).observe(host);

const step=(n,txt)=>{ stepEl.innerHTML=`<span>FUTURE SIGNALS${n?'　·　STEP 0'+n:''}</span><b>${txt}</b>`; };
const info=(h,t)=>{ log.innerHTML=`<b>${h}</b><span>${t}</span>`; log.classList.add('on','bd-info'); };
const done=()=>document.dispatchEvent(new CustomEvent('gb',{detail:{t:'body',chap:'s1'}}));
const SPOTS=[
  {id:'out',nm:'外部構造',go:{t:29,zoom:.5,yaw:.15,pitch:.02},h:'仿蟲癭的附著式造型',t:'表面一層層隆起、包覆，像植物受到刺激後長出的蟲癭。每一顆的輪廓都不一樣。'},
  {id:'in',nm:'內部剖面',go:{t:16.5,zoom:.45,yaw:0,pitch:0},h:'生命遺存的安置方式',t:'裡面不是空的。細小的紀念材料一點一點聚向中心，形成核心——那是一個人留下來的物質。'},
  {id:'site',nm:'附著位置',go:{t:28,zoom:1.45,yaw:.75,pitch:.12},h:'墓葬與既有建築的空間關係',t:'它長在住宅外牆、窗與窗之間，不另外占一塊地；建築是它的宿主。'},
  {id:'life',nm:'日常情境',go:{t:34,zoom:1,yaw:-.25,pitch:-.04},h:'生者與逝者共享生活空間',t:'樓下有人經過、有人正要回家。紀念構造就在每天的生活旁邊。'},
  {id:'visit',nm:'紀念介面',go:{t:37,zoom:.7,yaw:.35,pitch:-.08},h:'家屬如何回訪與追思',t:'家屬回到這面牆前，就能找到他：在構造前的平台停一下，不必再去城市外的墓園。'}];
const seenSet=new Set();
const QS=['為什麼未來的墓葬會依附於建築？','為什麼死亡必須與日常生活分開？','當墓葬成為城市的一部分，我們能接受這樣的生活嗎？'];

function start(){ if(!ready||!seen||state!=='idle') return; state='walk'; step(1,'進入未來都市');
  info('觀察這座城市','住宅、辦公大樓、公共空間⋯⋯建築表面附著著大小不一的特殊構造。');
  send({type:'g',cmd:'play',from:0,to:9.8,rate:1.4}); }
function explore(){ state='explore'; step(2,'探索衍體構造：點下面的五個地方，也可以拖曳轉動、滾輪縮放');
  info('這些構造是什麼？','點一個探索點，鏡頭會帶你過去。');
  act.innerHTML=`<div class="bd-spots">${SPOTS.map(s=>`<button type="button" data-id="${s.id}">${s.nm}</button>`).join('')}</div>`;
  act.querySelectorAll('button').forEach(b=>b.onclick=()=>visit(b.dataset.id)); }
function visit(id){ const s=SPOTS.find(x=>x.id===id); seenSet.add(id);
  act.querySelectorAll('button').forEach(b=>{ b.classList.toggle('on',b.dataset.id===id); b.classList.toggle('ok',seenSet.has(b.dataset.id)); });
  send({type:'g',cmd:'goto',...s.go}); info(`${s.nm}｜${s.h}`,s.t);
  if(seenSet.size===SPOTS.length&&!act.querySelector('.bd-reveal')){ const r=document.createElement('button'); r.type='button'; r.className='fe-one bd-reveal'; r.textContent='所以，這些是什麼？';
    r.onclick=reveal; act.appendChild(r); step(2,`五個地方都看過了　${SPOTS.length} / ${SPOTS.length}`); }
  else if(seenSet.size<SPOTS.length) step(2,`探索衍體構造　${seenSet.size} / ${SPOTS.length}`); }
let qi=0;
function reveal(){ state='ask'; act.innerHTML=''; send({type:'g',cmd:'goto',t:29,zoom:1.15,yaw:.35,pitch:.08});
  step(3,'原來，這些構造是墓葬'); qi=0; ask(); }
function ask(){ info(`未來的疑問　${qi+1} / ${QS.length}`,QS[qi]);
  act.innerHTML=`<button type="button" class="fe-one">${qi<QS.length-1?'下一個問題':'帶著這些問題，往下看'}</button>`;
  act.firstChild.onclick=()=>{ if(qi<QS.length-1){ qi++; ask(); } else end(); }; }
function end(){ state='end'; act.innerHTML=''; done(); step(0,'這裡先呈現未來的結果；它是怎麼形成的，接下來慢慢追溯');
  next.querySelector('p').innerHTML='<b>它們依附在建築上，和生者一起生活。</b>為什麼會變成這樣？下一關從自然葬開始追溯。'; next.hidden=false; }

addEventListener('message',e=>{ if(!frame||e.source!==frame.contentWindow) return;
  const m=e.data;
  if(m==='body-shown'){ host.classList.add('live'); ready=true; start(); }
  if(m?.type==='body-stop'&&state==='walk'){ state='grow'; step(1,'靠近一點看'); send({type:'g',cmd:'play',from:9.8,to:29,rate:2.6}); info('牆面正在變化','構造從牆面長出來、包覆、擴張。'); }
  else if(m?.type==='body-stop'&&state==='grow') explore(); });
next.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.fe==='restart'){ state='idle'; seenSet.clear(); act.innerHTML=''; log.classList.remove('on'); send({type:'g',cmd:'restart'}); start(); }
  next.hidden=true; });
})();
