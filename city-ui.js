/* 回歸共生 CH.03 時代變遷：從自然回歸到都市共生（依組上企劃 2026.12.21）
   1 操作都市環境：五個條件滑桿 → 3D 地景跟著變
   2 選擇未來墓葬發展方向：向外擴張／集中安置／都市依附
   3 揭示蟲癭仿生概念：蟲癭 × 衍體 生成對照，一階段一按（看完完成這一關） */
(()=>{
const build=document.getElementById('ctBuild'); if(!build) return;
const $=(s,r=build)=>r.querySelector(s), $$=(s,r=build)=>[...r.querySelectorAll(s)];
const SL=[{k:'dev',nm:'都市開發程度',lo:'低',hi:'高',v:40,tx:'建築密度增加、土地配置改變'},{k:'green',nm:'自然空間分布',lo:'少',hi:'多',v:50,tx:'綠地與自然環境的可接近性改變'},
  {k:'vertical',nm:'居住型態',lo:'平鋪',hi:'垂直',v:30,tx:'生活空間集中與垂直化'},{k:'need',nm:'墓葬空間需求',lo:'低',hi:'高',v:40,tx:'安置及紀念空間配置改變'},
  {k:'eco',nm:'環境意識',lo:'低',hi:'高',v:30,tx:'共享空間及既有資源再利用需求增加（屋頂綠化）'}];
const DIR=[{id:'out',nm:'向外擴張',sub:'墓葬設施向都市外圍發展',tx:'城市外圍多出一圈墓園：離生活越來越遠，也需要更多土地。'},
  {id:'center',nm:'集中安置',sub:'建立共享式殯葬設施',tx:'一座共享的納骨設施取代分散的墓地：省地，但所有人擠在同一個地方。'},
  {id:'attach',nm:'都市依附',sub:'墓葬融入既有都市構造',tx:'構造長在既有建築上：不另外占地，逝者留在生者的日常裡。'}];
const CMP=[['既有植物','既有都市建築','宿主'],['外來生物刺激','新增生命安置需求','刺激'],['植物組織變化','既有空間調整','變化'],['蟲癭構造形成','衍體構造生成','生成'],['依附宿主存在','與都市生活空間共存','共存']];
const stage=$('.dv-stage'), box=$('.dv-3d'), cap=$('.dv-cap'), prev=$('.tb-pg-prev'), nxt=$('.tb-pg-next'), lab=$('.tb-pg-n');
let D=null, PG=1, moved=new Set(), dir=null, tried=new Set(), ph=0, cleared=false;
const capSet=(a,b)=>{ cap.innerHTML=`<span>${a}</span><b>${b}</b>`; };
new IntersectionObserver(([e])=>{ if(e.isIntersecting&&!D){ import('./city.js').then(m=>{ D=m.mount(box); SL.forEach(s=>D.set(s.k,s.v/100)); page(PG); }).catch(()=>{}); } },{rootMargin:'400px 0px'}).observe(stage);
$('.ct-sl').innerHTML=SL.map(s=>`<label><span>${s.nm}</span><i>${s.lo}</i><input type="range" min="0" max="100" value="${s.v}" data-k="${s.k}"><i>${s.hi}</i></label>`).join('');
$$('.ct-sl input').forEach(r=>r.oninput=()=>{ const s=SL.find(x=>x.k===r.dataset.k); moved.add(s.k); D&&D.set(s.k,r.value/100); capSet(s.nm,s.tx); upd(); });
$('.ct-dir').innerHTML=DIR.map(d=>`<button type="button" data-id="${d.id}" aria-pressed="false"><b>${d.nm}</b><span>${d.sub}</span></button>`).join('');
$$('.ct-dir button').forEach(b=>b.onclick=()=>{ dir=b.dataset.id; tried.add(dir); $$('.ct-dir button').forEach(x=>x.setAttribute('aria-pressed',String(x===b))); const d=DIR.find(x=>x.id===dir);
  D&&D.dir(dir); capSet(d.nm,d.tx); upd(); });
$('.ct-cmp').innerHTML=CMP.map(([a,b,k],i)=>`<li><span>${k}</span><b>${a}</b><em>↓</em><b>${b}</b></li>`).join('');
const NAMES={1:'都市環境',2:'發展方向',3:'蟲癭 × 衍體'};
function page(n){ PG=n; build.dataset.page=n;
  if(n<3){ D&&D.mode('city'); }
  if(n===1) capSet('TRANSITION','拖動下面的滑桿，改變這座城市');
  if(n===2){ capSet('發展方向',dir?DIR.find(x=>x.id===dir).tx:'面對這樣的城市，墓葬要往哪裡去？'); D&&D.dir(dir||''); }
  if(n===3){ D&&D.mode('compare'); D&&D.phase(ph); showPh(); }
  upd(); }
function showPh(){ $$('.ct-cmp li').forEach((l,i)=>{ l.classList.toggle('on',i===ph); l.classList.toggle('ok',i<ph); });
  const [a,b,k]=CMP[ph]; capSet(`左：蟲癭　右：衍體　·　${ph+1} / 5`,`${a}　↔　${b}`); }
function upd(){ prev.hidden=PG===1; lab.textContent=`${PG} / 3　${NAMES[PG]}`; nxt.disabled=false;
  if(PG===1){ nxt.disabled=moved.size<2; nxt.innerHTML=moved.size<2?`再拖動 ${2-moved.size} 個條件`:'下一步：選發展方向 →'; }
  else if(PG===2){ nxt.disabled=!dir; nxt.innerHTML=!dir?'先選一個方向':tried.size<3?'下一步：蟲癭仿生 →':'下一步：蟲癭仿生 →'; }
  else nxt.innerHTML=ph<4?'下一個階段 →':'衍體，就是這樣長出來的'; }
prev.onclick=()=>{ if(PG===3&&ph>0){ ph--; D&&D.phase(ph); showPh(); upd(); return; } page(Math.max(1,PG-1)); };
nxt.onclick=()=>{ if(PG<3){ page(PG+1); return; }
  if(ph<4){ ph++; D&&D.phase(ph); showPh(); upd();
    if(ph===4&&!cleared){ cleared=true; setTimeout(()=>document.dispatchEvent(new CustomEvent('gb',{detail:{t:'city',chap:'s3'}})),2600); } return; }
  capSet('從蟲癭到衍體','衍體是從蟲癭的依附與衍生機制，加上當代都市發展條件，所延伸出的未來推測。'); };
page(1);
})();
