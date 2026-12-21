/* 回歸共生 CH.02 歷史追溯：理解生命如何回歸自然（2026.12.21 改：只體驗葬法流程，不用時間軸）
   1 選擇自然葬形式（樹葬／海葬／灑葬）
   2 走一次流程：每按一次做一個步驟，3D 場景跟著演
   3 重新尋找紀念場所：切到家屬回訪視角，提出問題（完成這一關） */
(()=>{
const build=document.getElementById('ntBuild'); if(!build) return;
const $=(s,r=build)=>r.querySelector(s), $$=(s,r=build)=>[...r.querySelectorAll(s)];
const K={
  tree:{nm:'樹葬',sub:'骨灰與土壤、植栽的空間關係',steps:[
    ['裝入可分解容器','骨灰研磨後，放進會在土裡分解的容器'],['放進土穴','把容器輕輕放進樹旁挖好的土穴'],['覆土','蓋上土，和樹的根系在同一片土裡'],['獻花追思','不立碑；家屬在樹下放一圈花，安靜道別']],
    rv:['家屬回到這棵樹下','樹本身就是記號；旁邊的共享紀念牌刻著許多人的名字。']},
  sea:{nm:'海葬',sub:'骨灰隨海水分散的過程',steps:[
    ['搭船出海','家屬一起搭船，從碼頭開往指定海域'],['灑入骨灰','在指定海域，把骨灰灑進海裡'],['撒下花瓣','花瓣跟著骨灰漂散'],['繞行鳴笛致意','船繞著這片海域一圈，鳴笛道別，返航']],
    rv:['家屬站在岸邊望向那片海','沒有墓碑，也沒有一個確切的點；整片海都是想念的地方。']},
  scatter:{nm:'灑葬',sub:'個體遺存與共享環境的關係',steps:[
    ['走到指定區域','家屬走到公墓裡劃定的灑葬區'],['灑下骨灰','把研磨後的骨灰均勻灑在草地上'],['覆上薄土、澆水','骨灰沉進土裡，花草和其他人的長在一起'],['到共享紀念牆前追思','名字刻在共享紀念牆上，大家一起被記得']],
    rv:['家屬在共享紀念牆前','在一整面名字裡找到他；這片草地屬於所有人。']}};
const stage=$('.dv-stage'), box=$('.dv-3d'), cap=$('.dv-cap'), prev=$('.tb-pg-prev'), nxt=$('.tb-pg-next'), lab=$('.tb-pg-n');
// 退出第一關的全螢幕後，章節列才會固定。用完成排版後的位置對齊舞台。
const chapter=build.closest('article'),nav=build.closest('.scene')?.querySelector('[data-chapnav]');
chapter?.addEventListener('animationend',e=>{
  if(e.target!==chapter||e.animationName!=='lvIn'||!nav||innerWidth<=900)return;
  const top=stage.getBoundingClientRect().top,edge=nav.getBoundingClientRect().bottom;
  if(top>=0&&top<edge-2)scrollBy({top:top-edge-1,behavior:'instant'});
});
let D=null, PG=1, kind=null, step=0, busy=false, cleared=false;
const capSet=(a,b)=>{ cap.innerHTML=`<span>${a}</span><b>${b}</b>`; };
const loader=new IntersectionObserver(([e])=>{
  if(!e.isIntersecting)return;
  loader.disconnect();
  import('./nature.js').then(m=>{
    D=m.mount(box,{onSky:c=>stage.style.background=`linear-gradient(180deg,${c[0]},${c[1]})`});
    if(kind){D.setKind(kind);D.act(step);D.revisit(PG===3)}
  }).catch(error=>{
    console.error('自然葬場景載入失敗',error);
    box.textContent='無法載入 3D 場景，請確認瀏覽器支援 WebGL 2 並重新整理。';
  });
},{rootMargin:'400px 0px'});
loader.observe(stage);
$('.nt-kinds').innerHTML=Object.entries(K).map(([id,k])=>`<button type="button" data-id="${id}" aria-pressed="false"><b>${k.nm}</b><span>${k.steps.map(s=>s[0]).join('・')}</span></button>`).join('');
$$('.nt-kinds button').forEach(b=>b.onclick=()=>{ kind=b.dataset.id; step=0; $$('.nt-kinds button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
  D&&(D.setKind(kind),D.act(0)); capSet(K[kind].nm,`呈現：${K[kind].sub}`); upd(); });
function list(){ const k=K[kind]; $('.nt-steps').innerHTML=k.steps.map(([a,b],i)=>`<li class="${i<step?'ok':i===step?'on':''}"><span>0${i+1}</span><b>${a}</b><em>${b}</em></li>`).join(''); }
const NAMES={1:'選擇葬法',2:'葬法流程',3:'家屬回訪'};
function page(n){ PG=n; build.dataset.page=n; const k=K[kind]||{};
  if(n===1){ D&&D.revisit(false); capSet('TRACE',kind?`${k.nm}：${k.sub}`:'選一種自然葬'); }
  if(n===2){ D&&D.revisit(false); list(); capSet(k.nm,step<k.steps.length?`下一步：${k.steps[step][0]}`:'流程走完了'); }
  if(n===3){ D&&D.revisit(true); capSet(k.rv[0],k.rv[1]);
    if(!cleared){ cleared=true; setTimeout(()=>document.dispatchEvent(new CustomEvent('gb',{detail:{t:'nature',chap:'s2'}})),2600); } }
  upd(); }
function upd(){ prev.hidden=PG===1; lab.textContent=`${PG} / 3　${NAMES[PG]}`; nxt.disabled=busy; const k=K[kind]||{};
  if(PG===1){ nxt.disabled=!kind; nxt.innerHTML=kind?`開始${k.nm}流程 →`:'先選一種葬法'; }
  else if(PG===2){ nxt.innerHTML=busy?'⋯':step<k.steps.length?k.steps[step][0]:'下一步：家屬回訪 →'; }
  else nxt.innerHTML='換一種葬法看看'; }
prev.onclick=()=>page(Math.max(1,PG-1));
nxt.onclick=()=>{ const k=K[kind];
  if(PG===2&&step<k.steps.length){ const [a,b]=k.steps[step]; step++; D&&D.act(step); busy=true; list(); capSet(`${k.nm}　·　${step} / ${k.steps.length}`,`${a}：${b}`); upd();
    setTimeout(()=>{ busy=false; upd(); },2300); return; }
  if(PG===3){ kind=null; step=0; D&&D.setKind('tree'); $$('.nt-kinds button').forEach(x=>x.setAttribute('aria-pressed','false')); page(1); return; }
  page(PG+1); };
page(1);
})();
