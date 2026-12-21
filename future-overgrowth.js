/* 無人整理，草從地縫長出，碑面逐漸風化。只改情境裡的副本。 */
import * as T from './nature-engine.js';
import {group,mesh,ball,shade,tube,batch,sin,cos,tau,rng,ease} from './nature-garden.js';

const rockShader=`
  uniform float age;
  varying vec3 site;
  float hashRock(vec2 u){
    vec3 v=fract(vec3(u.xyx)*vec3(.1031,.103,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  float grit(vec2 u){
    vec2 i=floor(u),p=fract(u);
    p=p*p*(3.-2.*p);
    return mix(mix(hashRock(i),hashRock(i+vec2(1.,0.)),p.x),
      mix(hashRock(i+vec2(0.,1.)),hashRock(i+1.),p.x),p.y);
  }
  float veins(vec2 u){
    vec2 i=floor(u),p=fract(u);
    vec2 near=vec2(4.);
    for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
      vec2 s=vec2(float(x),float(y));
      vec2 r=s+.12+.76*vec2(hashRock(i+s),hashRock(i+s+5.94))-p;
      float d=dot(r,r);
      near=vec2(min(d,near.x),min(near.y,max(d,near.x)));
    }
    return sqrt(near.y)-sqrt(near.x);
  }`;
const wear=`
  vec2 pRock=site.xz+vec2(.29,1.08)*site.y;
  float grit1=grit(pRock*5.2),grit2=grit(pRock*22.),grit3=grit(pRock*89.);
  float erosion=grit1*.5+grit2*.32+grit3*.18;
  float chip=veins(pRock*1.94+grit2*.123+grit3*.045);
  float crack=smoothstep(.22,.92,age+grit1*.27);
  float gap=(1.-smoothstep(.0,.008+.019*crack,chip))*crack*.48;
  vec3 chalk=mix(vec3(.24,.26,.32),vec3(.85,.83,.74),erosion+.07);
  vec3 stone=mix(c,vec3(.58,.6,.62)*(.66+.52*n.y)+chalk*.31,.61*age);
  vec3 stain=mix(vec3(.045,.36,.21),vec3(.475,.795,.48),grit3);
  float moss=smoothstep(.64,.86,erosion+.40*age-site.y*.21);
  c=mix(stone,stain*(.73+.23*n.y),moss*age*.69);
  c+=age*.17*(grit3-.5);
  c+=.045*crack*(1.-smoothstep(.0,.04,abs(chip-.075)));
  c=mix(c,vec3(.091,.086,.11),gap);
`;

function weather(terrain,g,M,clock){
  const ruin=group(g),rock=new Map();
  const fallen=group(ruin),right=group(ruin),left=group(ruin),floor=group(ruin);
  let front=-.9,top=0,base=.13;
  for(const part of terrain.components){
    const geo=part.geometry.clone().applyMatrix4(part.matrix);
    geo.computeBoundingBox();
    const {min,max}=geo.boundingBox,x=(max.x+min.x)*.5;
    const isFloor=part.role==='floor'||max.y<.22;
    if(part.role==='floor'&&max.z>.35)base=Math.max(base,Math.min(.23,max.y-.03));
    const center=!isFloor&&part.role!=='dome'&&Math.abs(x)<.28&&max.y>terrain.height*.52&&min.z<.44;
    if(center&&max.y>top){front=max.z+.012;top=max.y}
    if(!rock.has(part.material)){
      const m=part.material.clone();
      m.uniforms.age=clock;m.uniforms.mist=M.shared.mist;
      m.vertexShader='varying vec3 site;\n'+m.vertexShader.replace('world=(modelMatrix*q).xyz;','world=(modelMatrix*q).xyz;site=q.xyz;');
      m.fragmentShader=rockShader+m.fragmentShader.replace('float dist=distance(cameraPosition,world);',wear+'\nfloat dist=distance(cameraPosition,world);');
      rock.set(part.material,m)
    }
    mesh(isFloor?floor:center?fallen:x<0?left:right,geo,rock.get(part.material))
  }
  for(const piece of [fallen,left,right,floor])batch(piece);
  shade(ruin,M,0,0,terrain.width*1.45,terrain.depth*1.48,.008);
  return {ruin,front,top,base,fallen,pose(t){
    const settle=ease((t-3)/8);
    fallen.rotation.z=-.031*settle;
    fallen.rotation.x=.018*settle;
    fallen.position.y=-.014*settle;
    left.rotation.z=.006*settle;
    right.rotation.z=-.006*settle;
    floor.position.y=-.008*settle;
  }}
}

function wildGrass(g,rnd,clock,base,width,depth){
  // 一叢草有長短不同的折葉。每一葉各有葉脊、弧度及萌發時間。
  const points=[],tint=[],dates=[],indices=[];
  for(let i=0;i<182;i++){
    const cluster=i%13;
    const a=cluster*2.4+.35*(rnd()-.5);
    const r=.80+.358*rnd(),x=r*cos(a)*width*.52,z=r*sin(a)*depth*.515;
    const inside=r<.99;
    const h=(.186+rnd()*.468)*(inside?.88:1)*(Math.abs(x)<.65&&z>0?.55:1);
    const delay=1.17+5.26*rnd()+(inside?.92:0),dry=rnd();
    const rootY=inside?base*.64:0;
    for(let k=0;k<10;k++){
      const dir=a+k*2.4+rnd(),cx=cos(dir),cz=sin(dir),size=h*(.36+.78*rnd());
      const width=.010+size*.021,reach=.21+rnd()*.64,bend=.13+rnd()*.49;
      const offset=rnd()*.165,at=points.length/3;
      const dye=Math.min(1,dry*.79+randColor(k));
      for(let j=0;j<=5;j++){
        const f=j/5,l=offset+size*reach*f*f,side=width*(1.-f*f);
        for(let p=-1;p<=1;p++){
          points.push(x+cx*l+cz*side*p,rootY+size*f*(1.-bend*f*f)+(!p?.44*side:0),z+cz*l-cx*side*p);
          tint.push(dye,f,p);
          dates.push(rootY,delay+.43*k/10);
        }
        if(j>0){
          const v=at+j*3;
          for(let n=0;n<2;n++)indices.push(v+n-3,v+n,v+n+1,v+n-3,v+n+1,v+n-2)
        }
      }
    }
  }
  function randColor(k){return .105*sin(k*4)+rnd()*.24}
  const geo=new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('data',new T.Float32BufferAttribute(tint,3));
  geo.setAttribute('birth',new T.Float32BufferAttribute(dates,2));
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{seconds:clock},
    vertexShader:`
      attribute vec3 data;attribute vec2 birth;uniform float seconds;varying vec3 colour;
      void main(){
        float growth=smoothstep(birth.y,birth.y+4.22,seconds);
        vec3 q=position;
        q.y=mix(-.028,q.y,growth);
        q.x+=data.y*data.y*growth*(.033*sin(seconds*2.8+position.x*2.+position.z)+.025);
        q.z+=.018*sin(q.x*6.+seconds*1.84)*data.y;
        float k=data.x;
        vec3 fresh=mix(vec3(.031,.44,.311),vec3(.51,.96,.49),k);
        fresh=mix(fresh,vec3(.517,.691,.986),smoothstep(.68,1.,k));
        colour=mix(fresh*.38,fresh+.125,data.y)+data.z*.047;
        colour+=.092*smoothstep(.7,1.,data.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
      }`,
    fragmentShader:`varying vec3 colour;void main(){gl_FragColor=vec4(colour,1.);}`});
  mesh(g,geo,mat)
}

export function overgrowth(g,M,tomb,design,terrain){
  const rnd=rng(2467),age={value:0},clock={value:0};
  const {ruin,base,pose}=weather(terrain,g,M,age);
  const growth=group(g);
  wildGrass(growth,rnd,clock,base,terrain.width,terrain.depth);
  const brush=group(growth);
  for(let i=0;i<22;i++){
    const a=i*2.39996;
    const x=cos(a)*terrain.width*.516,z=sin(a)*terrain.depth*.509;
    if(z>.43&&Math.abs(x)<.64)continue;
    const h=(.36+.35*rnd())*(z>0?.77:1.);
    tube(brush,M.leaf,[[x,0,z],[x+.044,h*.46,z],[x+.115,h*.88,z+.027],[x+.139,h,z+.04]],.006,9,5);
    const tuft=ball(brush,i%3?M.ice:M.blush,x+.137,h,z+.04,.018,.066,.019);
    tuft.rotation.z=-.56;tuft.rotation.x=.42;
    const leaf=ball(brush,M.green,x+.028,h*.535,z,.024,.091,.011);leaf.rotation.z=.46
  }
  batch(brush);
  return t=>{
    tomb.visible=t<=.75;ruin.visible=!tomb.visible;
    age.value=.64*ease((t-.91)/10.36);
    clock.value=t;
    pose(t);growth.visible=t>.8;
    brush.scale.y=.0001+ease((t-4.83)/6.55);
  }
}
