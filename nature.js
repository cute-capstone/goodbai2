/* 回歸共生／歷史追溯
   使用本專案內的 Three.js r170、流壤的人偶與植栽，不再載入完整的地下地景。 */
import * as T from './nature-engine.js';
import {palette,optics} from './nature-surface.js';
import {grove,meadow} from './nature-rituals.js';
import {estuary} from './nature-tide.js';
import {cos,sin,PI,ease} from './nature-garden.js';

export function mount(box,{onSky}={}){
  const renderer=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance'});
  const canvas=renderer.domElement;box.appendChild(canvas);
  renderer.setClearColor(0xfcfdff,1);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.055,105);
  const M=palette(),draw=optics(renderer);
  const layouts={},makers={tree:grove,sea:estuary,scatter:meadow};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const orbit={yaw:0,tilt:0,zoom:1};
  const aim={...orbit},pointers=new Map();
  let kind='',active,frame,shown=true,step=0,from=0,start=0,progress=0,returning=false,visit=0;
  let time=0,last=0,id=0,w=0,h=0,forced=true,slow=0,budget=1250000;
  function center(){aim.yaw=0;aim.tilt=0;aim.zoom=1}
  function setKind(next){
    if(!makers[next])return;
    if(active)active.root.visible=false;
    kind=next;
    active=layouts[kind]||(layouts[kind]=makers[kind](scene,M));
    active.root.visible=true;frame=null;visit=step=progress=from=0;returning=false;
    center();Object.assign(orbit,aim);forced=true;
    if(onSky)onSky(['#f7fbff','#fff'])
  }
  function act(next){
    from=progress;step=next;start=performance.now();forced=true;center()
  }
  function revisit(on){returning=on;center();forced=true}
  setKind('tree');
  canvas.style.touchAction='none';
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);
  });
  const distance=()=>{const [a,b]=pointers.values();return Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))};
  const zoom=f=>{aim.zoom=Math.min(1.68,Math.max(.56,aim.zoom*f));forced=true};
  canvas.addEventListener('pointermove',e=>{
    const old=pointers.get(e.pointerId);if(!old)return;
    const pinch=pointers.size===2?distance():0;
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    if(pinch){zoom(pinch/distance());return}
    aim.yaw-=(e.clientX-old[0])*.007;
    aim.tilt=Math.max(-.88,Math.min(1.05,aim.tilt+(e.clientY-old[1])*.005));forced=true
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>pointers.delete(e.pointerId));
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001))},{passive:false});
  canvas.addEventListener('dblclick',()=>{center();forced=true});
  const fit=(a,b,f)=>a+(b-a)*f;
  function tick(now){
    if(!shown||document.hidden)return;
    const width=box.clientWidth,height=box.clientHeight;
    const delta=(now-last)/1000;
    if(!width||!height||(!forced&&delta<.025))return;
    const dt=Math.max(0,Math.min(.15,delta));last=now;
    if(!reduced)time+=dt;
    if(reduced&&frame&&!forced&&width===w&&height===h)return;
    if(!reduced&&delta>.066&&budget>480000){
      if(++slow>=6){budget=Math.max(480000,budget*.66);w=0;slow=0}
    }else slow=0;
    if(width!==w||height!==h){
      w=width;h=height;camera.aspect=w/h;camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(2,Math.max(1.34,devicePixelRatio),Math.sqrt(budget/(w*h))));
      renderer.setSize(w,h,false);forced=true
    }
    forced=false;
    progress=fit(from,step,reduced?1:Math.min(1,Math.max(0,(now-start)/2160)));
    visit=fit(visit,returning?1:0,reduced?1:1-Math.exp(-dt*3.65));
    M.shared.time.value=time;
    const target=active.update(time,progress,ease(visit));
    if(!frame||reduced)frame=target;
    const speed=1-Math.exp(-dt*5.1);
    for(let i=0;i<frame.length;i++)frame[i]=fit(frame[i],target[i],speed);
    for(const key in aim)orbit[key]=fit(orbit[key],aim[key],reduced?1:1-Math.exp(-dt*17));
    const [x,y,z,span,pitch,yaw,minWidth]=frame;
    const size=Math.max(span,minWidth/camera.aspect);
    const d=size*.5/Math.tan(17*PI/180)*orbit.zoom;
    const az=yaw+orbit.yaw+(reduced||returning||step||orbit.yaw?0:.047*sin(.33*time));
    const alt=Math.min(1.22,Math.max(.045,pitch+orbit.tilt));
    M.shared.mist.value=d+3.65;
    camera.position.set(x+sin(az)*cos(alt)*d,y+sin(alt)*d,z+cos(az)*cos(alt)*d);
    camera.lookAt(x,y,z);
    if(active.beforeRender)active.beforeRender(renderer,camera);
    draw(scene,camera)
  }
  function loop(now){
    id=0;if(!shown||document.hidden)return;
    tick(now);id=requestAnimationFrame(loop)
  }
  function resume(){
    if(id)cancelAnimationFrame(id);
    id=0;last=performance.now();forced=true;
    if(shown&&!document.hidden)id=requestAnimationFrame(loop)
  }
  document.addEventListener('visibilitychange',resume);
  new IntersectionObserver(([entry])=>{shown=entry.isIntersecting;resume()}).observe(box);
  resume();
  return {setKind,act,revisit}
}
