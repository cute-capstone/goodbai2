/* 獨立試看頁。沿用展覽內的模型與互動，不讀寫觀眾的通關或建墓紀錄。 */
import {mount} from './tombmodel.js';
import {createFilm} from './future.js';
import {mount as garden} from './nature.js';

const $=s=>document.querySelector(s),scene=$('#future'),box=$('#nature'),choices=$('#choices'),actions=$('#actions');
const ui={pause:$('#pause'),time:$('input'),text:$('#caption'),clock:$('output')};
const modes=[
  [['flood','會淹水'],['reclaim','要被收回'],['nobody','沒人來掃墓']],
  [['tree','樹葬','裝入容器','放進土穴','覆土','獻花追思'],['sea','海葬','搭船出海','灑入骨灰','撒下花瓣','繞行致意'],['scatter','灑葬','走入草地','灑下骨灰','覆土澆水','牆前追思']]
];
const tabs=$('nav');
let sample,film,park,current;
const highlight=(parent,i)=>[...parent.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
function buttons(parent,labels,letters,choose){
  parent.replaceChildren();
  labels.forEach((label,i)=>{
    const button=document.createElement('button'),small=document.createElement('small');
    small.textContent=letters?letters[i]:String(i).padStart(2,'0');small.setAttribute('aria-hidden','true');
    button.append(small,label);button.onclick=()=>{highlight(parent,i);choose(i)};
    parent.append(button)
  })
}
function show(i){
  const [id,name,...steps]=modes[current][i];
  highlight(choices,i);
  if(current===0){
    if(!sample){
      const editor=mount($('#sample'),'tainan',{decorate:true,design:[['lotus',0,.4,1,0,1,0,0,1,0]]});
      sample=editor.capture();editor.dispose()
    }
    if(!film)film=createFilm(scene,sample,{name:'臺南墓型',pats:['蓮花'],beads:['lotus','bat','deer','peach']},ui);
    film.show(id);
  }else{
    if(!park)park=garden(box);
    park.setKind(id);
    $('aside span').textContent=name+'・'+['樹下的花環','海上的花瓣','共生紀念牆'][i];
    buttons(actions,['全景',...steps,'家屬回訪'],null,n=>{park.act(Math.min(n,4));park.revisit(n===5)});
    highlight(actions,0)
  }
  $('#loading').hidden=true;
}
function chapter(i){
  if(i===current)return;
  current=i;
  highlight(tabs,i);
  const nature=i===1;
  $('#exhibit').href=nature?'./#symbiosis':'./#underground';
  if(film){film.dispose();film=null}
  scene.hidden=$('#film').hidden=nature;
  box.hidden=actions.hidden=!nature;
  $('aside small').textContent=nature?'回歸共生':'地下留痕';
  $('aside span').textContent='示範・臺南墓型／蓮花';
  buttons(choices,modes[i].map(m=>m[1]),'ABC',show);
  show(0)
}
[...tabs.children].forEach((button,i)=>button.onclick=()=>chapter(i));
try{chapter(0)}catch(error){
  $('#loading').textContent='無法載入模型，請使用支援 WebGL 2 的瀏覽器。';
  console.error(error)
}
