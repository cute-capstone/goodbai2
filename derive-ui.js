/* 回歸共生 CH.04 未來辨識：建立個人生命共生計畫（依組上企劃 2026.12.21）
   一個畫面、一次一步，下一步按鈕在模型右下：
   1 紀念對象 → 2 共生環境（場景跟著換）→ 3 情感意涵（五種植物）→ 4 紀念文字 → 5 生成個人共生計畫（完成這一關）
   → AR 模擬：掃描識別牌、手動記錄生長階段（種子／萌芽／展葉／開花／結籽），點衍體打開紀念內容 */
(()=>{
const build=document.getElementById('dvBuild'); if(!build) return;
const $=(s,r=build)=>r.querySelector(s), $$=(s,r=build)=>[...r.querySelectorAll(s)];
const esc=t=>String(t).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
const OPT={
  who:[{id:'family',nm:'親人',sub:'家人、長輩'},{id:'friend',nm:'朋友',sub:'一起走過的人'},{id:'partner',nm:'伴侶',sub:'最親近的人'},{id:'pet',nm:'寵物',sub:'陪伴過的生命'},{id:'self',nm:'未來的自己',sub:'想怎麼被紀念'}],
  env:[{id:'balcony',nm:'住宅陽台',sub:'每天開窗就看見'},{id:'indoor',nm:'室內空間',sub:'放在身邊'},{id:'yard',nm:'社區庭院',sub:'和鄰居共享'},{id:'wall',nm:'建築外牆',sub:'成為城市的一部分'},{id:'park',nm:'公共綠地',sub:'回到大家的自然'}],
  plant:[{id:'forget',nm:'勿忘草',emo:'思念',en:'REMEMBRANCE',why:'文化中的思念象徵',c:'#6f9dff',say:'想你的時候，我會來看看它',care:'喜歡涼爽與半日照，土壤保持微濕，避免積水。'},
    {id:'zinnia',nm:'百日草',emo:'延續',en:'CONTINUITY',why:'種子繁衍與生命週期',c:'#ff6f5a',say:'你留下的，會一直長下去',care:'需要全日照，土乾了再一次澆透，耐熱。'},
    {id:'periwinkle',nm:'日日春',emo:'陪伴',en:'COMPANIONSHIP',why:'持續開花的特性',c:'#ff6fb6',say:'每天都有一朵花陪著我',care:'喜歡陽光、耐旱，不要澆太多水。'},
    {id:'cosmos',nm:'大波斯菊',emo:'共生',en:'COEXISTENCE',why:'蜜源與生物互動',c:'#ff9bd6',say:'蜜蜂來的時候，我就知道你也在',care:'全日照、耐貧瘠，不需要太多肥料。'},
    {id:'marigold',nm:'孔雀草',emo:'守護',en:'PROTECTION',why:'根部分泌物與土壤環境的關係',c:'#ffad1f',say:'換我守護你留下的這片土',care:'全日照，土表乾了再澆；摘掉殘花能開更久。'}]};
const ST=[{nm:'種子',mean:'回歸',ar:'初始生命核心'},{nm:'萌芽',mean:'新生',ar:'虛擬構造開始附著'},{nm:'展葉',mean:'共存',ar:'衍體構造逐漸延伸'},
          {nm:'開花',mean:'延續',ar:'完整紀念構造生成'},{nm:'結籽',mean:'循環',ar:'新的生命單元衍生'}];
const stage=$('.dv-stage'), box=$('.dv-3d'), cap=$('.dv-cap'), card=$('.dv-paper'), input=$('.dv-say input');
const prev=$('.tb-pg-prev'), nxt=$('.tb-pg-next'), lab=$('.tb-pg-n');
const pick={who:null,env:null,plant:null}; let D=null, PG=1, planned=false, scanned=false, arStage=-1, busy=false, opened=false;

new IntersectionObserver(([e])=>{ if(e.isIntersecting&&!D){ import('./derive.js').then(m=>{ D=m.mount(box); sync3d(); }).catch(()=>{}); } },{rootMargin:'400px 0px'}).observe(stage);
const P=()=>OPT.plant.find(x=>x.id===pick.plant), get=k=>OPT[k].find(x=>x.id===pick[k]);
const say=()=>input.value.trim()||(P()?P().say:'');
function sync3d(){ if(!D) return; D.setEnv(pick.env||'');
  if(P()){ D.setPlant(P().id); D.setText(say(),P().emo); }
  if(PG<=2) D.setStage(pick.env?1:-1,{scan:false}); else if(PG<=5) D.setStage('preview',{scan:false}); else D.setStage(arStage,{scan:false}); }
const capSet=(a,b)=>{ cap.innerHTML=`<span>${a}</span><b>${b}</b>`; };

/* 1–3 選項格 */
$$('.dv-tiles').forEach(t=>{ const k=t.dataset.k;
  t.innerHTML=OPT[k].map(o=>`<button type="button" data-id="${o.id}" aria-pressed="false"${o.c?` style="--c:${o.c}"`:''}>${o.c?'<i></i>':''}<b>${o.nm}</b><span>${k==='plant'?`${o.emo}　${o.en}`:o.sub}</span></button>`).join('');
  $$('button',t).forEach(b=>b.onclick=()=>{ pick[k]=b.dataset.id; $$('button',t).forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    if(k==='env'){ capSet('共生環境',`${get('env').nm}：${get('env').sub}`); }
    if(k==='plant'){ const p=P(); input.placeholder=p.say; capSet(`${p.nm}　${p.emo}`,`設計依據：${p.why}`); sugg(); }
    if(k==='who') capSet('紀念對象',get('who').nm);
    sync3d(); upd(); }); });
/* 4 紀念文字 */
function sugg(){ const p=P(); const list=[p?p.say:'',...['謝謝你','我很好，別擔心','下次見']].filter(Boolean);
  $('.dv-sugg').innerHTML=list.map(t=>`<button type="button">${esc(t)}</button>`).join('');
  $$('.dv-sugg button').forEach(b=>b.onclick=()=>{ input.value=b.textContent; input.dispatchEvent(new Event('input')); }); }
input.addEventListener('input',()=>{ if(D&&P()) D.setText(say(),P().emo); });
/* 5 計畫 */
function mark(){ const k=(pick.who+pick.env+pick.plant+say()).split('').reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
  return Array.from({length:25},(_,i)=>`<i class="${[0,4,20,24,6,8,16,18,12].includes(i)||(k>>(i%28))&1?'on':''}"></i>`).join(''); }
function showPlan(){ const p=P(), no='GS-'+String((say().length*97+p.nm.charCodeAt(0))%900+100);
  $('.dv-plan').innerHTML=[['紀念對象',get('who').nm],['共生環境',get('env').nm],['植物種子',`${p.nm}（${p.emo}）`],['紀念文字',esc(say())],['照護說明',p.care]]
    .map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  card.style.setProperty('--c',p.c); card.hidden=false; card.classList.remove('mini');
  card.innerHTML=`<small>生長銀紙　GROWING OFFERING</small><b>${p.emo}</b><p>${esc(say())}</p><div class="dv-mark" aria-hidden="true">${mark()}</div><span>${no}　${p.nm}種子紙＋專屬識別牌</span>`; }
/* AR 模擬 */
$('.dv-tl').innerHTML=ST.map((s,i)=>`<li><button type="button" data-i="${i}" disabled><b>${s.nm}</b><span>${s.mean}</span><em>${s.ar}</em></button></li>`).join('');
$$('.dv-tl button').forEach(b=>b.onclick=()=>{ if(!scanned||busy) return; arStage=+b.dataset.i; D&&D.setStage(arStage,{scan:true}); hideOpen();
  $$('.dv-tl li').forEach((l,k)=>l.classList.toggle('on',k===arStage)); capSet(`AR　·　${ST[arStage].nm}｜${ST[arStage].mean}`,ST[arStage].ar); upd(); });
function hideOpen(){ opened=false; if(PG===6){ card.hidden=true; } }
function openMemo(){ const p=P(); opened=true; card.hidden=false; card.classList.remove('mini'); card.style.setProperty('--c',p.c);
  if(!planned){ planned=true; setTimeout(()=>document.dispatchEvent(new CustomEvent('gb',{detail:{t:'derive',chap:'s4'}})),2200); }
  card.innerHTML=`<small>紀念內容　·　${get('who').nm}</small><b>${p.emo}</b><p>${esc(say())}</p><span>${p.nm}　·　${get('env').nm}　·　${ST[Math.max(0,arStage)].nm}</span>`; }
box.addEventListener('click',()=>{ if(PG===6&&scanned&&arStage>=1&&!opened){ openMemo(); upd(); } });

const NAMES={1:'紀念對象',2:'共生環境',3:'情感意涵',4:'紀念文字',5:'共生計畫',6:'AR 模擬'};
const CAPS={1:['FUTURE READING','你想紀念誰？'],2:['共生環境','你希望它和什麼樣的環境一起存在？'],3:['情感意涵','你想透過它延續什麼樣的情感？'],4:['紀念文字','寫下想傳達的心意'],
  5:['你的個人共生計畫','此時的衍體還沒長完：要靠真實的種植與照護，才會慢慢出現'],6:['AR 共生紀念','把手機對準植物旁的識別牌']};
function page(n){ PG=n; build.dataset.page=n; capSet(...CAPS[n]);
  if(n<5) card.hidden=true;
  if(n===5) showPlan();
  if(n===6){ card.hidden=true; if(scanned&&arStage>=0) capSet(`AR　·　${ST[arStage].nm}｜${ST[arStage].mean}`,ST[arStage].ar); }
  sync3d(); upd(); }
function upd(){ prev.hidden=PG===1; lab.textContent=`${PG} / 6　${NAMES[PG]}`; nxt.hidden=false; nxt.disabled=false;
  const need={1:'who',2:'env',3:'plant'}[PG];
  if(need){ nxt.disabled=!pick[need]; nxt.innerHTML=pick[need]?'下一步 →':{who:'先選一個紀念對象',env:'先選一個共生環境',plant:'先選一種植物'}[need]; }
  else if(PG===4) nxt.innerHTML='生成我的共生計畫 →';
  else if(PG===5) nxt.innerHTML='種下之後：AR 模擬 →';
  else { if(busy){ nxt.disabled=true; nxt.innerHTML='掃描中⋯'; } else if(!scanned) nxt.innerHTML='掃描識別牌';
    else if(arStage<1) nxt.innerHTML='它長大了：記錄萌芽 →';
    else if(!opened) nxt.innerHTML='點衍體，打開紀念內容';
    else nxt.innerHTML='重新建立一份計畫'; } }
prev.onclick=()=>page(Math.max(1,PG-1));
nxt.onclick=()=>{ if(PG<6){ page(PG+1); return; }
  if(!scanned){ busy=true; upd(); capSet('掃描識別牌⋯','對準植物旁的專屬識別牌');
    setTimeout(()=>{ scanned=true; arStage=0; D&&D.setStage(0,{scan:true}); $$('.dv-tl button').forEach(b=>b.disabled=false); $$('.dv-tl li').forEach((l,k)=>l.classList.toggle('on',k===0));
      capSet(`AR　·　${ST[0].nm}｜${ST[0].mean}`,'辨識成功：'+ST[0].ar+'。用下面的按鈕記錄植物現在的樣子'); setTimeout(()=>{ busy=false; upd(); },2400); },1200); return; }
  if(arStage<1){ $$('.dv-tl button')[1].click(); return; }
  if(!opened){ openMemo(); upd(); return; }
  Object.keys(pick).forEach(k=>pick[k]=null); $$('.dv-tiles button').forEach(b=>b.setAttribute('aria-pressed','false')); input.value=''; scanned=false; arStage=-1; opened=false;
  $$('.dv-tl li').forEach(l=>l.classList.remove('on')); $$('.dv-tl button').forEach(b=>b.disabled=true); page(1); };
input.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); page(5); } });
page(1);
})();
