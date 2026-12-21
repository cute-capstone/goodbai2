/* 地下留痕／一百年後。保留原編輯器，只取當下的墓型、紋樣與祭拜者來演出。 */
import * as T from './nature-engine.js';
import {palette,optics} from './nature-surface.js';
import {group,mesh,batch,cos,sin,PI,ease} from './nature-garden.js';
import {flood} from './future-flood.js';
import {reclaim} from './future-reclaim.js';
import {overgrowth} from './future-overgrowth.js';
import {ground} from './future-ground.js';
const mix=(a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f);
const captions={
  flood:[[0,'雨落在墓埕上，低窪處開始積水。'],[2.3,'水漫過墓埕，漸漸淹沒兩側的墓肩。'],[6.4,'水位持續升高，只剩碑頂還露在水面上。'],[9.9,'最後一截墓碑也沒入水中。']],
  reclaim:[[0,'這塊墓地即將收回。'],[1.6,'紋樣、碑石和墓肩依序拆下。'],[5.2,'移開基座，挖出原本埋在土裡的部分。'],[8.55,'開挖的地方重新覆土，慢慢整平。'],[11.5,'墓地收回後，只留下一片平地。']],
  nobody:[[0,'又過了一個清明，依然沒有人來。'],[2.2,'墓埕邊緣冒出了幾叢嫩草。'],[5.6,'草葉沿著石縫生長，碑面留下風化的痕跡。'],[9.,'多年無人打理，青草悄悄漫上石階。']]
};
function material(o,M,i){
  if(o.pid){
    if(['lotus','peach','pom','peony','bat'].includes(o.pid))return M.pink;
    if(['crane','duck','dragon'].includes(o.pid))return M.blue;
    return M.gold
  }
  if(o.role==='floor')return M.porcelain;
  if(o.role==='green')return M.green;
  if(o.role==='dome'||o.role==='back')return M.opal;
  if(o.role==='relief')return M.blue;
  if(o.geometry.type==='SphereGeometry')return M.ice;
  return [M.silver,M.silver,M.pearl,M.ice,M.opal,M.silver,M.pearl][i%7]
}
function copyDesign(s,M,data){
  let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
  const tomb=group(s),body=group(tomb),guests=group(s);
  const v=new T.Vector3();
  data.parts.forEach((o,i)=>{
    const q=mesh(body,o.geometry,material(o,M,i));
    q.matrix.copy(o.matrix);q.matrixAutoUpdate=false;
    const p=o.geometry.attributes.position;
    for(let k=0;k<p.count;k++){
      v.fromBufferAttribute(p,k).applyMatrix4(o.matrix);
      minX=Math.min(v.x,minX);minY=Math.min(v.y,minY);minZ=Math.min(v.z,minZ);
      maxX=Math.max(v.x,maxX);maxY=Math.max(v.y,maxY);maxZ=Math.max(v.z,maxZ)
    }
  });
  if(!Number.isFinite(minY))throw new Error('找不到墓型');
  const size=Math.min(4.16/(maxX-minX),2.3/(maxY-minY),4.18/(maxZ-minZ));
  body.scale.setScalar(size);body.position.set(-.5*(minX+maxX)*size,.027-minY*size,-.5*(minZ+maxZ)*size);
  data.guests.forEach(o=>{
    let m=o.texture?new T.MeshBasicMaterial({map:o.texture,side:T.DoubleSide}):M.pearl;
    const q=mesh(guests,o.geometry,m);q.matrix.copy(o.matrix);q.matrixAutoUpdate=false
  });
  guests.scale.copy(body.scale);guests.position.copy(body.position);
  body.updateMatrix();
  const components=body.children.map((o,i)=>({
    geometry:o.geometry,matrix:body.matrix.clone().multiply(o.matrix),material:o.material,role:data.parts[i].role,pid:data.parts[i].pid
  }));
  batch(body);
  return {tomb,guests,components,height:.027+(maxY-minY)*size,width:(maxX-minX)*size,depth:(maxZ-minZ)*size}
}

export function createFilm(host,data,design,ui){
  const M=palette(),s=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.055,105);
  // 只在墓體材質上借用流壤的鈷藍反光、珠白高光和淡粉色邊緣。
  for(const m of [M.silver,M.opal,M.pearl,M.porcelain,M.ice]){
    m.fragmentShader=m.fragmentShader.replace('float dist=distance(cameraPosition,world);',`
      vec2 uvw=world.xy+.29*world.z;
      float arcLight=.58*sin(1.55*uvw.x+1.1*uvw.y)+.28*cos(4.*uvw.y+uvw.x);
      float shoulder=exp(-pow(abs(.7*uvw.x+.55*uvw.y-.34)*2.55,2.));
      vec3 sheen=mix(vec3(.19,.34,.812),vec3(.965,.988,1.),smoothstep(-.79,.41,h+.26*arcLight));
      sheen=mix(sheen,vec3(.98,.66,.874),.32*exp(-pow(abs(uvw.x+1.03)*1.65,2.)));
      c=mix(c,sheen,.34);
      c=mix(c,vec3(.975,.99,1.),.219*shoulder);
      c+=.047*arcLight;
      float dist=distance(cameraPosition,world);`);
  }
  const terrain=ground(s,M,copyDesign(s,M,data)),{tomb,guests}=terrain;
  const renderer=new T.WebGLRenderer({alpha:false,antialias:false});
  renderer.setClearColor(0xfcfdff,1);
  const draw=optics(renderer),canvas=renderer.domElement;
  canvas.setAttribute('aria-label','一百年後的墓園，可拖曳旋轉和縮放');
  host.prepend(canvas);
  const sets={},reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let zone,mode,counter=0,playing=true,nowTime=0,prev=0,lastDraw=0,w=0,h=0,destroyed=false;
  let yaw=0,tilt=0,zoom=1,drag=null,slowFrames=0,movingBudget=1000000,budget=0;
  const DURATION=12;
  function play(value){
    playing=value;
    ui.pause.textContent=playing?'暫停':nowTime>=DURATION?'重播':'播放';
    prev=performance.now()
  }
  function screen(){
    const width=host.clientWidth,height=host.clientHeight;
    if(!width||!height||destroyed||!zone)return;
    const pixels=playing?movingBudget:1360000;
    if(width!==w||height!==h||pixels!==budget){
      w=width;h=height;cam.aspect=w/h;cam.updateProjectionMatrix();
      budget=pixels;
      renderer.setPixelRatio(Math.min(1.75,Math.max(1.18,devicePixelRatio),Math.sqrt(budget/(w*h))));
      renderer.setSize(w,h,false)
    }
    const t=nowTime;
    terrain.prepare(mode,t);
    zone.animate(t);
    guests.visible=!!data.guests.length&&t<2.78;
    guests.scale.copy(tomb.children[0].scale).multiplyScalar(1-.999*ease((t-1.36)/1.4));
    M.shared.time.value=t;
    let lens=[0,.48,0,4.33,.372,.41,6.48];
    if(mode==='flood')lens=mix(lens,[0,terrain.height*.525,0,4.48,.418,.22,6.45],ease((t-1.3)/7.55));
    if(mode==='reclaim'){
      lens=mix(lens,[0,.32,0,4.92,.43,.24,7.05],ease((t-.8)/4.));
      lens=mix(lens,[0,-.095,0,4.34,.627,-.13,6.27],ease((t-4.8)/5.5));
    }
    if(mode==='nobody'){
      lens=mix(lens,[0,terrain.height*.42,-.23,3.21,.34,-.145,4.76],ease((t-1)/5.5));
      lens=mix(lens,[0,.458,0,4.15,.371,.345,6.16],ease((t-7.4)/4.47))
    }
    const [x,y,z,span,pitch,angle,widthMin]=lens;
    const d=Math.max(span,widthMin/cam.aspect)*zoom*.5/Math.tan(17*PI/180);
    const a=angle+yaw,b=Math.min(1.22,Math.max(-.21,pitch+tilt));
    cam.position.set(x+d*sin(a)*cos(b),y+d*sin(b),z+d*cos(a)*cos(b));cam.lookAt(x,y,z);
    M.shared.mist.value=d+1.65;
    draw(s,cam);
    const cue=captions[mode].filter(([from])=>from<=t).at(-1)[1];
    if(ui.text.textContent!==cue)ui.text.textContent=cue;
    ui.time.value=t;ui.clock.textContent=String(Math.floor(t)).padStart(2,'0')+' / 12 s'
  }
  function loop(now){
    counter=0;
    if(!playing||destroyed||document.hidden)return;
    if(now-lastDraw>26){
      const dt=Math.max(0,now-prev);
      if(dt>65&&movingBudget>390000){
        if(++slowFrames>=5){movingBudget=Math.max(390000,movingBudget*.64);slowFrames=0}
      }else slowFrames=0;
      nowTime=Math.min(DURATION,nowTime+Math.min(500,dt)/1000);
      if(nowTime>=DURATION)play(false);
      lastDraw=prev=now;screen()
    }
    if(playing)counter=requestAnimationFrame(loop)
  }
  function resume(){
    if(counter)cancelAnimationFrame(counter);
    prev=performance.now();
    if(playing&&!document.hidden)counter=requestAnimationFrame(loop)
  }
  const resize=new ResizeObserver(screen);resize.observe(host);
  document.addEventListener('visibilitychange',resume);
  function show(which){
    mode=which;
    if(zone)zone.root.visible=false;
    tomb.scale.setScalar(1);tomb.rotation.set(0,0,0);tomb.position.set(0,0,0);tomb.visible=true;

    if(!sets[mode]){
      const root=group(s),build={flood,reclaim,nobody:overgrowth}[mode];
      sets[mode]={root,animate:build(root,M,tomb,design,terrain)}
    }
    zone=sets[mode];zone.root.visible=true;
    yaw=tilt=0;zoom=1;nowTime=reduce?DURATION:0;
    play(!reduce);screen();resume()
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};
  canvas.onpointermove=e=>{
    if(!drag)return;
    yaw-=(e.clientX-drag[0])*.006;tilt+=(e.clientY-drag[1])*.005;drag=[e.clientX,e.clientY];
    if(!playing)screen()
  };
  canvas.onpointercancel=canvas.onlostpointercapture=canvas.onpointerup=()=>{drag=null};
  canvas.onwheel=e=>{e.preventDefault();zoom=Math.min(1.58,Math.max(.48,zoom*Math.exp(.001*e.deltaY)));if(!playing)screen()};
  canvas.ondblclick=()=>{yaw=tilt=0;zoom=1;screen()};
  ui.pause.onclick=()=>{
    if(nowTime>=DURATION){nowTime=0;yaw=tilt=0;zoom=1}
    play(!playing);if(!playing)screen();resume()
  };
  ui.time.oninput=()=>{nowTime=+ui.time.value;play(false);screen()};
  function dispose(){
    destroyed=true;cancelAnimationFrame(counter);resize.disconnect();document.removeEventListener('visibilitychange',resume);
    ui.time.oninput=ui.pause.onclick=null;
    renderer.dispose();renderer.forceContextLoss();canvas.remove()
  }
  return {show,dispose}
}
