/* 收回。先依實際拓樸將上部構件、墓肩及基座分開，再開挖回填。 */
import * as T from './nature-engine.js';
import {group,mesh,shade,ball,sin,cos,ease,rng,PI} from './nature-garden.js';

export function reclaim(g,M,tomb,design,terrain){
  const random=rng(832),pieces=group(g),segments=[];
  const shadow=shade(pieces,M,0,0,terrain.width*1.45,terrain.depth*1.48,.008);
  for(const part of terrain.components){
    const geom=part.geometry.clone().applyMatrix4(part.matrix);
    geom.computeBoundingBox();
    const center=geom.boundingBox.getCenter(new T.Vector3());
    const {x,y,z}=center,top=geom.boundingBox.max.y;
    const side=x<-.03?-1:1;
    const low=part.role==='floor'||top<.208;
    const middle=Math.abs(x)<.31;
    const begin=part.pid?1.44:low?4.57:middle?2.22:3.12;
    const from=begin+.37*random()-.154*y;
    geom.translate(-x,-y,-z);
    const o=mesh(pieces,geom,part.material,x,y,z);
    segments.push({o,x,y,z,side,from,low,middle,duration:low?1.66:1.84,turn:.075+random()*.103});
  }
  // 只讓挖出的土沿坑緣堆起。最後一層土推回時，堆土與凹陷同步消失。
  const banks=group(g),levels=[];
  for(let k=0;k<28;k++){
    const a=PI*(.96+k/28*1.13),r=1.94+random()*.41;
    const radius=.162+random()*.209,h=.065+.136*random();
    const x=cos(a)*r,z=sin(a)*r;
    const mound=ball(banks,k%4===0?M.ice:M.pearl,x,-.052,z,radius,h,radius*.72);
    levels.push({mound,h,delay:.54*(1+cos(a))})
  }
  return t=>{
    tomb.visible=t<1.31;pieces.visible=!tomb.visible&&t<6.75;
    if(pieces.visible){
      shadow.visible=t<5.52;shadow.scale.y=terrain.depth*1.48*(1.-.999*ease((t-4.4)/1.16));
      for(const {o,x,y,z,side,from,duration,turn,low,middle} of segments){
        const f=ease((t-from)/duration),lift=sin(f*PI),out=ease((f-.18)/.82);
        o.visible=f<.999;
        const rise=low?.36:middle?.96:.65;
        o.position.set(x+(middle?.045:side*.54)*f,y+rise*lift+out*.36,z+(low?.09:.24)*f);
        o.rotation.set(-.117*lift,side*turn*lift,-side*.086*lift);
        o.scale.setScalar(1.-.999*ease((f-.31)/.69))
      }
    }
    const cut=ease((t-5.14)/2.51)*(1.-ease((t-8.38)/2.99));
    terrain.setPit(0,-.06,Math.min(1.78,terrain.width*.58+.38)*Math.sqrt(cut),.632*cut);
    banks.visible=t>5.44&&t<11.5;
    for(const {mound,h,delay} of levels){
      const amount=ease((t-5.44-delay)/1.82)*(1.-ease((t-8.18-delay)/2.16));
      mound.scale.y=h*amount;
      mound.visible=amount>.002
    }
  }
}
