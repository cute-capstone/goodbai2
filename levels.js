/* GOOD拜 · 一關接一關（老師回饋 2026.12.20）
   四座島的章節不再全部攤在一頁往下捲：一次只出現一關。
   畫面下方固定一條「關卡列」：第幾關、這關要做什麼、做到哪；右邊一顆大按鈕直接到下一關。
   任務做完，按鈕亮起「下一關」；還沒做完也能按「先跳過」，不會卡住。最後一關的按鈕帶你去下一座島。 */
(()=>{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const L=window.GBLV; if(!L) return;
const ORDER=['underground','translation','symbiosis','beyond'];
const RN={underground:'地下留痕',translation:'身體轉譯',symbiosis:'回歸共生',beyond:'異域續存',oracle:'擇終殿'};
const NEXT={underground:'translation',translation:'symbiosis',symbiosis:'beyond',beyond:'oracle'};
const pad=n=>String(n).padStart(2,'0');
const ST={};
let curRealm=null;

const dock=document.createElement('div'); dock.className='lvdock'; dock.hidden=true; dock.setAttribute('role','region'); dock.setAttribute('aria-label','關卡');
dock.innerHTML='<div class="lvd-dots" aria-hidden="true"></div><div class="lvd-tx"><small></small><b></b></div><button type="button" class="lvd-go"></button>';
document.body.appendChild(dock);

function setup(sc){
  if(sc.dataset.lv) return; const r=sc.id, ids=L.REALMS[r]; if(!ids) return;
  const chs=ids.map(id=>document.getElementById(id)); if(chs.some(c=>!c)) return;
  sc.dataset.lv='1'; sc.classList.add('lvmode');
  let frame=chs[0].closest('.ug-frame');
  if(!frame){ frame=document.createElement('div'); frame.className='lv-frame'; chs[0].before(frame); chs.forEach(c=>frame.appendChild(c)); }
  const nav=$('[data-chapnav]',sc);
  $$('a',nav).forEach(a=>{ if(ids.includes(a.dataset.to)) a.onclick=e=>{ e.preventDefault(); show(r,ids.indexOf(a.dataset.to),true); }; });
  ST[r]={ids,chs,frame,nav,cur:0};
  const first=ids.findIndex(id=>!L.done(id));
  show(r,first<0?0:first,false);
  // 看得到關卡區才顯示「下一關」；還在島的封面時，按鈕是「開始」
  const chk=()=>{ const S=ST[r], R=frame.getBoundingClientRect(), v=document.body.matches('.ut-full,.bt-full')||(R.top<innerHeight*.75&&R.bottom>innerHeight*.2); if(v!==S.inView){ S.inView=v; if(curRealm===r) render(); } };
  addEventListener('scroll',chk,{passive:true}); addEventListener('resize',chk); ST[r].chk=chk; chk();
}
function show(r,i,scroll){
  const S=ST[r]; if(!S) return; S.cur=i; const id=S.ids[i], ch=S.chs[i];
  L.unlock(id);
  S.chs.forEach((c,k)=>{ const on=k===i; c.hidden=!on; c.classList.toggle('ug-on',on); });
  document.getElementById(r).dataset.cur=id; full();
  $$('a',S.nav).forEach(a=>a.classList.toggle('on',a.dataset.to===id));
  const sc=document.getElementById(r), h3=$('h3',ch); if($('#loc')&&h3) $('#loc').textContent=sc.dataset.name+' · '+h3.textContent;
  // 隱藏時量不到大小的元件（畫布、模型）重新量一次
  requestAnimationFrame(()=>{ dispatchEvent(new Event('resize')); dispatchEvent(new Event('scroll')); });
  if(scroll){ const f=$('[data-lvfocus]',ch), top=f?f.getBoundingClientRect().top+scrollY-(S.nav.offsetHeight+90):S.nav.getBoundingClientRect().top+scrollY-64; scrollTo({top,behavior:RM?'auto':'smooth'}); S.inView=true; }
  render();
}
/* 地下留痕第 1 關（流壤）：一進島就全螢幕展開，不再先看島的封面 */
const FULL={underground:'u0',symbiosis:'s1'};   // 未來訊號的模型關：一進島就全螢幕
function full(){ const S=ST[curRealm], on=!!(S&&FULL[curRealm]&&S.ids[S.cur]===FULL[curRealm]);
  document.body.classList.toggle('ut-full',on&&curRealm==='underground'); document.body.classList.toggle('bt-full',on&&curRealm==='symbiosis');
  if(on){ S.inView=true; scrollTo(0,0); } }
function tasks(id){
  return (L.Q[id]||[]).map(([t,n,l])=>{ const N=L.need(id,t,n), got=Math.min(N,(L.PROG[id][t]||new Set()).size), ok=got>=N||L.done(id);
    return {txt:l.replace('{n}',N),got,N,ok}; });
}
function render(){
  const r=curRealm, S=ST[r]; if(!S){ dock.hidden=true; document.body.classList.remove('has-lvdock'); return; }
  dock.hidden=false; document.body.classList.add('has-lvdock');
  const i=S.cur, id=S.ids[i], n=S.ids.length, T=tasks(id), done=L.done(id)||T.every(t=>t.ok);
  $('.lvd-dots',dock).innerHTML=S.ids.map((c,k)=>`<i class="${L.done(c)?'ok':''}${k===i?' cur':''}"></i>`).join('');
  $('small',dock).textContent=`第 ${i+1} 關 / 共 ${n} 關　${L.cname(r,i)}`;
  const todo=T.find(t=>!t.ok);
  $('b',dock).innerHTML=done?'<em>✓</em> 這一關完成了':`${todo.txt}${todo.N>1?`　<span>${todo.got} / ${todo.N}</span>`:''}`;
  const go=$('.lvd-go',dock);
  const nx=NEXT[r];
  const nextName=i<n-1?`下一關：${L.cname(r,i+1)}`:(nx==='oracle'?'下一站：擇終殿':`下一座島：${RN[nx]}`);
  if(!S.inView){ go.className='lvd-go ready'; go.innerHTML=`${i===0&&!done?'開始第 1 關':`回到第 ${i+1} 關`} <span aria-hidden="true">↓</span>`; go.dataset.act='start'; }
  else if(done){ go.className='lvd-go ready'; go.innerHTML=`${nextName} <span aria-hidden="true">→</span>`; go.dataset.act='next'; }
  else { go.className='lvd-go skip'; go.innerHTML=`先跳過，${i<n-1?'下一關':'離開這座島'} <span aria-hidden="true">→</span>`; go.dataset.act='next'; }
  dock.classList.toggle('done',done);
}
function next(){
  const r=curRealm, S=ST[r]; if(!S) return;
  if(S.cur<S.ids.length-1){ show(r,S.cur+1,true); return; }
  location.hash=NEXT[r]||'atlas';
}
$('.lvd-go',dock).addEventListener('click',()=>{ const S=ST[curRealm]; if(!S) return;
  if($('.lvd-go',dock).dataset.act==='start'){ show(curRealm,S.cur,true); return; }
  next(); });
window.gbLevel={next,go:id=>{ const r=ORDER.find(k=>L.REALMS[k].includes(id)); if(r) show(r,L.REALMS[r].indexOf(id),true); }};
document.addEventListener('gb-progress',()=>render());
document.addEventListener('gb-clear',e=>{ render(); dock.classList.remove('pop'); void dock.offsetWidth; dock.classList.add('pop'); });

// 哪座島正在顯示：島是第一次被打開時才初始化，所以等它出現再接上
function sync(){
  curRealm=ORDER.find(r=>{ const sc=document.getElementById(r); return sc&&!sc.hidden; })||null;
  if(curRealm==='underground'&&!window.__shrine3d){ window.__shrine3d=1; import('./shrine3d.js').catch(()=>{}); }   // 地下留痕封面的 3D 墓（478KB），進島才載
  if(curRealm){ const sc=document.getElementById(curRealm); setTimeout(()=>{ setup(sc); render(); },60); }
  else render();
  full();
}
ORDER.forEach(r=>{ const sc=document.getElementById(r); sc&&new MutationObserver(sync).observe(sc,{attributes:true,attributeFilter:['hidden']}); });
sync();
})();
