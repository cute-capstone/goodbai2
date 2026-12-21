/* 地下留痕 CH.01 樣本 UT-01：流壤——你是家屬，看一次「墓搬家」
   （老師回饋 2026.12.20：操作太複雜 → 每一步只有一顆按鈕，按了就自動播完這一段）
   1 家人自動走到 07 號碑前 →［獻花］
   2 ［往碑下面看］→ 鏡頭沿通道走進地下，紀錄跑出「墓室：空的」
   3 ［讓雨下下來］→ 雨季、積水，07 號艙沿坡道搬到高處（完成這一關）
   4 自動回到地表：碑還在原處 → 下方關卡列亮起「下一關」 */
(()=>{
const host=document.getElementById('fe-stage'); if(!host) return;
const stepEl=document.getElementById('feStep'), log=document.getElementById('feLog'), act=document.getElementById('feAct'), next=document.getElementById('feNext');
let frame=null, seen=false, state='walk', T=5, said=new Set();
const send=m=>frame?.contentWindow?.postMessage(m,'*');
const tell=()=>send({type:'view',active:seen});
const mount=()=>{ if(frame) return;
  frame=document.createElement('iframe'); frame.title='流壤：跟著家人祭拜，看墓怎麼搬家'; frame.allowFullscreen=true;
  frame.src='flow/index.html?guide'; host.prepend(frame); };
new IntersectionObserver(([e])=>{ if(e.isIntersecting) mount(); },{rootMargin:'600px 0px'}).observe(host);
new IntersectionObserver(([e])=>{ seen=e.isIntersecting; tell(); },{threshold:.35}).observe(host);

const step=(n,txt)=>{ stepEl.innerHTML=`<span>SPECIMEN UT-01${n?'　·　'+n+' / 3':''}</span><b>${txt}</b>`; };
const line=(key,txt)=>{ if(said.has(key)) return; said.add(key); const l=document.createElement('span'); l.textContent='> '+txt; log.append(l); log.classList.add('on'); };
const done=t=>document.dispatchEvent(new CustomEvent('gb',{detail:{t,chap:'u0'}}));
/* 這一步唯一的按鈕：按一下就做完這一步 */
function button(label,fn){
  act.innerHTML=`<button type="button" class="fe-one">${label}</button>`;
  const b=act.firstChild; b.onclick=()=>{ b.disabled=true; b.classList.add('done'); setTimeout(()=>{ act.innerHTML=''; },400); fn(); };
}
function arrive(){ state='offer'; step(1,'到了 07 號碑前'); line('arrive','樣本 UT-01：地表 07 號祭祀點，碑在原處');
  button('獻花',()=>{ send({type:'g',cmd:'offer'}); line('offer','獻花：完成');
    setTimeout(()=>{ state='look'; step(2,'碑的下面，是什麼？'); button('往碑下面看 ↓',()=>{ state='descend'; send({type:'g',cmd:'play',to:39}); }); },1800); }); }
function rain(){ state='rainwait'; step(3,'雨季來了');
  button('讓雨下下來',()=>{ state='rain'; send({type:'g',cmd:'play',from:40,to:81}); }); }
function ending(){ state='end'; done('rain'); step(0,'碑，還在原處'); setTimeout(()=>send({type:'g',cmd:'play',from:84,to:96}),900); }

addEventListener('message',e=>{ if(!frame||e.source!==frame.contentWindow) return;
  const m=e.data;
  if(m==='flow-ready') send({type:'flow-design',geometry:undefined});
  if(m==='flow-shown'){ host.classList.add('live'); tell(); }
  if(m?.type==='flow-t'){ T=m.t;
    if(state==='descend'){ if(T>=24) line('empty','碑下方墓室：空的'); if(T>=29) line('scratch','刮痕：沿坡道往深處延伸'); if(T>=35) line('pod','07 號留存艙：在左下方的深巢'); }
    if(state==='rain'){ if(T>=44) line('water','水位上升：低處巢室開始積水'); if(T>=52) line('move','07 號艙：沿坡道移往高處'); if(T>=75) line('dock','停靠：右上方較乾燥的巢室'); } }
  if(m?.type==='flow-stop'){
    if(state==='walk'&&m.t>=17.9) arrive();
    else if(state==='descend'&&m.t>=38.9) rain();
    else if(state==='rain'&&m.t>=80.9) ending();
    else if(state==='end'&&m.t>=95.9){ line('end','推定：這座墓不是靜止的。'); next.hidden=false; } } });
next.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.fe==='restart'){ state='walk'; said.clear(); log.innerHTML=''; log.classList.remove('on'); step(0,'跟著家人，走向 07 號碑'); act.innerHTML=''; send({type:'g',cmd:'restart'}); }
  next.hidden=true; });
})();
