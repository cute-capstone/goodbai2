import * as T from './nature-engine.js';
import {group,mesh,lathe,shade,ball,plant,batch,cos,sin,rng,ease} from './nature-garden.js';

// 三種情境共用同一塊土地。以同心的細分網格表現開挖與回填，地面以下顯露土層。
export function ground(scene,M,design){

  const pit=new T.Vector3(),sink={value:0},washed={value:0};
  const soil=new T.ShaderMaterial({
    uniforms:{pit:{value:pit},sink,washed},side:T.DoubleSide,
    vertexShader:`
      uniform vec3 pit;
      uniform float sink,washed;
      varying vec3 point;
      void main(){
        point=position;
        float rad=length(position.xz);
        float w=atan(position.z,position.x);
        point.y+=smoothstep(2.2,2.9,rad)*(1.-smoothstep(2.9,4.9,rad))
          *(.037+.036*sin(3.*w+rad)+.027*sin(7.*w-rad))*(1.-washed);
        if(pit.z>.001 && point.y>-.001){
          vec2 d=point.xz-pit.xy;
          float a=atan(d.y,d.x),r=length(d)/pit.z;
          r*=1.+.034*sin(7.*a)+.024*sin(13.*a+1.5);
          point.y-=sink*(1.-smoothstep(.56,1.,r))*(.988+.012*sin(21.*a)*r);
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      varying vec3 point;
      uniform float washed;
      void main(){
        vec2 p=point.xz;
        vec3 n=normalize(cross(dFdx(point),dFdy(point)));
        float wave=.48*sin(2.1*p.x-.76*p.y)+.3*sin(3.*p.y+p.x)+.22*sin(4.*p.x-3.*p.y);
        float h=point.y+.047*wave;
        float a=atan(p.y,p.x);
        float r=length(p*vec2(1.06,.88))+.13*sin(3.*a)+.072*sin(5.*a+1.)+.046*cos(2.*p.x+1.5*p.y);
        vec3 white=vec3(.988,.993,1.);
        vec3 pearl=mix(vec3(.77,.858,.996),vec3(.946,.978,1.),.48+.35*wave+.12*sin(3.*a));
        vec3 jade=mix(vec3(.394,.812,.565),vec3(.778,.952,.765),.52+.26*wave+.095*sin(p.x));
        vec3 turf=mix(jade,pearl,.23+washed*.35);
        float curve=r+.075*sin(3.*p.y+p.x);
        turf=mix(turf,pearl,smoothstep(1.85,2.68,curve));
        turf=mix(turf,white,smoothstep(2.42,3.56,curve));
        turf+=.012*exp(-pow(abs(curve-2.63)*6.,2.));
        vec3 layer=mix(vec3(.209,.328,.711),vec3(.842,.907,1.),.52+.265*sin(16.*h)+.19*cos(9.*h+.6*wave));
        layer=mix(layer,vec3(.917,.638,.875),.29*pow(.5+.5*cos(h*23.),5.));
        layer+=.121*pow(.5+.5*sin(h*31.),8.);
        vec3 c=mix(layer,turf,smoothstep(-.116,-.007,point.y));
        c*=.74+.292*dot(n,normalize(vec3(.35,.89,.195)));
        c*=1.-.38*smoothstep(.22,.93,-point.y);
        c=mix(c,white,smoothstep(3.1,5.7,r));
        gl_FragColor=vec4(c,1.);
      }`
  });
  const profile=[[51,0],[11,0]];
  for(let i=100;i>=0;i--)profile.push([5.2*i/100,0]);
  lathe(scene,soil,profile,0,0,0,160);
  const edges=group(scene),rand=rng(121);
  for(let k=0;k<5;k++){
    const a=[-2.82,-.57,2.55,.46,-1.8][k],r=Math.min(2.16,.49*design.width+.38);
    const x=cos(a)*r,z=sin(a)*2.05;
    for(let i=0;i<5;i++){
      const w=.042+.051*rand();
      ball(edges,[M.silver,M.ice,M.pearl,M.mint,M.opal][i],x+rand()*.42-.2,w*.072,z+rand()*.42-.24,1.27*w,.63*w,w);
    }
    for(let i=0;i<3;i++)plant(edges,M,['aqua','bud','flower'][i],x-.17+.14*i,.0,z-.09+rand()*.22,.15+rand()*.2,k*i);
  }
  batch(edges);
  shade(design.tomb,M,0,0,design.width*1.45,design.depth*1.48,.008);
  return {
    ...design,
    setPit(x,z,radius,depth){pit.set(x,z,radius);sink.value=Math.min(.88,Math.max(0,depth))},
    prepare(mode,t){
      pit.z=sink.value=0;
      const fade=mode==='reclaim'?ease((t-3.)/2.65):0;
      washed.value=mode==='reclaim'?ease((t-8.45)/2.92):0;
      edges.visible=fade<1;edges.scale.y=1.-.999*fade
    }
  }
}
