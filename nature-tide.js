import * as T from './nature-engine.js';
import {vessel} from './nature-vessel.js';
import {group,mesh,ball,ring,tube,lathe,plant,person,arch,bridge,batch,particles,cos,sin,tau,PI,ease,clamp,rng} from './nature-garden.js';
import {cameraMix} from './nature-rituals.js';

function surface(root,M){
  const reflection=new T.WebGLRenderTarget(768,384);
  const uniforms={time:M.shared.time,mirror:{value:reflection.texture},boat:{value:new T.Vector3()},motion:{value:0},ripple:{value:0},offshore:{value:0}};
  const waterMat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
    vertexShader:`
      varying vec4 clip;varying vec3 wp;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        clip=projectionMatrix*viewMatrix*vec4(wp,1.);
        gl_Position=clip;
      }`,
    fragmentShader:`
      varying vec4 clip;varying vec3 wp;
      uniform sampler2D mirror;
      uniform float time,motion,ripple,offshore;
      uniform vec3 boat;
      float wave(vec2 p){
        float t=time;
        vec2 q=p+vec2(.14*sin(p.y*3.1+t),.15*cos(p.x*2.1+.76*t));
        return sin(4.8*q.y+1.45*q.x-t*1.32)+.52*sin(9.6*q.y-3.62*q.x+t*1.86)
              +.27*cos(20.*q.y+.51*q.x-t*2.)+.095*sin(51.*q.y+16.*q.x+t*2.4);
      }
      void main(){
        vec2 p=wp.xz;
        float f=wave(p);
        vec2 slope=vec2(wave(p+vec2(.032,0.))-f,wave(p+vec2(0.,.022))-f);
        vec3 normal=normalize(vec3(-slope.x*.73,1.,-slope.y*.62));
        vec3 v=normalize(cameraPosition-wp);
        float edge=pow(1.-max(dot(normal,v),0.),3.);
        vec3 c=mix(vec3(.256,.57,.96),vec3(.51,.9,.98),.51+.26*sin(.75*p.x+1.25*p.y)+.14*f);
        c=mix(c,vec3(.21,.41,.92),.29+.23*slope.y);
        float ca=cos(boat.z),sa=sin(boat.z);
        vec2 boatSpace=mat2(ca,sa,-sa,ca)*(p-boat.xy);
        float wake=abs(abs(boatSpace.y)-.59+.31*boatSpace.x+.072*f);
        vec2 lookup=clip.xy/clip.w*.5+.5;
        vec3 reflectColor=texture2D(mirror,clamp(lookup+slope*vec2(.04,.088),.002,.998)).rgb;
        c=mix(c,reflectColor,.26+.26*edge);
        c*=1.-.51*exp(-dot(boatSpace*vec2(.52,1.17),boatSpace*vec2(.52,1.17)));
        float foam=exp(-wake*wake*85.)*smoothstep(.2,2.4,-boatSpace.x)*(1.-smoothstep(2.,5.,-boatSpace.x));
        c=mix(c,vec3(.97,.99,1.),foam*(.15+.73*motion));
        float d=length(p-vec2(.69+offshore,.67));
        float rings=pow(.5+.5*cos(17.*d-time*2.6),11.)*exp(-.91*d);
        c+=vec3(.66,.52,.32)*rings*ripple;
        vec3 r=reflect(-v,normal);
        float glint=pow(max(0.,dot(r,normalize(vec3(-.26,.51,-1.)))),68.);
        c+=vec3(.62,.52,.38)*glint+vec3(.20,.25,.37)*pow(.5+.5*sin(3.1*f+1.4*slope.x),9.)*.47;
        float fog=smoothstep(12.,34.,distance(cameraPosition,wp));
        gl_FragColor=vec4(mix(c,vec3(.972,.99,1.),fog),1.);
      }`});
  const plane=mesh(root,new T.PlaneGeometry(135,135),waterMat);plane.rotation.x=-PI/2;
  return {uniforms,plane,reflection}
}
function jetty(g,M){
  const dock=group(g,-4.2,0,-.83);
  const path=[[-16,.25,-4],[-9,.25,-2],[-6,.25,-1],[-3,.25,-.16],[-1,.25,-.03],[.8,.25,0]];
  for(const side of [-1,1]){
    for(const [dy,r,m] of [[0,.083,M.silver],[.08,.017,M.pink],[.16,.01,M.ice],[.41,.017,M.metal]]){
      tube(dock,m,path.map(([x,y,z])=>[x,y+dy,z+side*.62]),r,64)
    }
    for(let i=0;i<8;i++){
      const x=.8-i*.69,z=side*.62-.017*x*x;
      lathe(dock,M.silver,[[.108,-.5],[.09,.15],[.10,.3],[.038,.43],[.03,.66],[.072,.705],[.001,.73]],x,0,z,16);
      ball(dock,i%2?M.pearl:M.blue,x,.74,z,.062)
    }
  }
  for(let i=0;i<56;i++){
    const x=.77-i*.218;
    const slab=mesh(dock,new T.BoxGeometry(.215,.13,1.23),i%5?M.porcelain:M.ice,x,.21,-.017*x*x);
    slab.rotation.y=.034*x
  }
  plant(dock,M,'beacon',-.32,.28,-.38,1.57);
  plant(dock,M,'lamp',-1.62,.28,.41,.93);
  return dock
}
export function estuary(scene,M){
  const root=group(scene),shore=group(root),rand=rng(502);
  M.shared.pit.value.set(0,0,0);
  const dock=jetty(shore,M);
  const people=[person(root,M,0,-3.88,-.59,1.04,1.6,.28),person(root,M,1,-4.19,-.98,.92,1.7,.28)];
  for(const side of [-1,1]){
    for(let i=0;i<7;i++){
      const x=side*(6.7+rand()*10),z=-7-rand()*8,h=.98+rand()*1.51;
      ball(shore,M.land,x,-.48,z,2.3+rand()*1.8,h,1.9+rand()*2.2);
      plant(shore,M,i%3?'tree':'jade',x,h-.61,z,1.43+rand()*1.46,i)
    }
    arch(shore,M,side*9.1,0,-8.4,1.98,3.48,side*.24,.19);
    arch(shore,M,side*9.1,0,-8.4,2.44,3.87,side*.24,.052)
  }
  bridge(shore,M,-3,-15,.037,.88);
  const tower=group(shore,5.58,0,-6.89);
  lathe(tower,M.pearl,[[.62,-.5],[.64,.1],[.44,.2],[.32,.38],[.184,1.57],[.22,1.7],[.36,1.82],[.001,1.84]]);
  for(let i=0;i<3;i++)ring(tower,M.blue,0,.52+i*.34,0,.31-.032*i,.035);
  plant(tower,M,'lamp',0,1.15,0,1.42);
  for(let k=0;k<9;k++)ball(shore,M.silver,5.56+rand()*1.86,-.11,-6.64+rand(),.33,.24+rand()*.35,.37);
  batch(shore);
  const sea=group(root),boat=vessel(T,M);sea.add(boat);batch(boat);
  const passengers=[person(boat,M,0,.68,.2,.82,.024,.44),person(boat,M,1,1.15,.2,.74,-.19,.44)];
  const ash=particles(sea,M.light,185),petals=particles(sea,M.pink,78);
  const petals2=particles(sea,M.blush,46);
  const drift=Array.from({length:185},()=>[rand()*tau,rand(),rand(),rand()]);
  const ripples=[M.light,M.ice,M.pearl].map(m=>ring(sea,m,.69,.015,.67,1,.009,96));
  const {plane,reflection,uniforms}=surface(root,M);
  const seagulls=Array.from({length:6},(_,k)=>{
    const b=group(root);
    for(const s of [-1,1])tube(b,k%2?M.silver:M.blue,[[0,0,0],[s*.17,.096,.015],[s*.36,.05,.05]],u=>.004+.022*(1-u),10,6);
    return b
  });
  return {root,
    beforeRender(renderer,camera){
      // 以水平面為鏡，反射船、家屬、碼頭和遠方的島。
      const width=Math.min(960,Math.round(renderer.domElement.width*.68));
      const height=Math.max(128,Math.round(width/camera.aspect));
      if(width!==reflection.width||height!==reflection.height)reflection.setSize(width,height);
      plane.visible=false;root.scale.y=-1;
      renderer.setRenderTarget(reflection);renderer.render(scene,camera);
      renderer.setRenderTarget(null);root.scale.y=1;plane.visible=true
    },
    update(t,u,visit){
      const leave=ease(u),spill=ease(u-1),flower=ease(u-2),circle=ease(u-3);
      const offset=7.65*leave;
      uniforms.offshore.value=sea.position.x=offset;
      let x=-1.02+1.02*leave,z=-.79+.72*leave,angle=-.05;
      if(circle>0){
        const a=circle*tau;
        x+=2.67*sin(a);z+=2.48*(1-cos(a));angle=-a-.05
      }
      boat.position.set(x,.035*sin(t*1.54),z);
      boat.rotation.set(.02*cos(t*1.8),angle,.013*sin(t*1.7),'YXZ');
      boat.visible=visit<.77;
      people.forEach(p=>p.visible=visit>.04);
      passengers.forEach((p,i)=>p.rotation.x=.17*sin(PI*(i?flower:spill)));
      uniforms.boat.value.set(boat.visible?x+offset:80,z,angle);
      uniforms.motion.value=Math.max(sin(PI*leave),sin(PI*circle));
      uniforms.ripple.value=spill;
      ripples.forEach((r,i)=>{
        const s=.19+.49*i+.07*sin(t+i)+circle*.9;
        r.scale.set(s,s,1);r.visible=spill>.06&&visit<.8
      });
      ash(u>1&&circle<.85,(o,i)=>{
        const [a,d,b,q]=drift[i],f=clamp((u-1-b*.54)*2.2),r=(.19+.89*d+circle)*f;
        o.position.set(.72+cos(a)*r,1.04*(1-f*f)+.032+sin(2*t+a)*.011-.18*circle*q,.57+.40*f+sin(a)*r*.6);
        o.scale.setScalar(.0001+(.012+q*.026)*ease(f*8)*(1-circle))
      });
      [petals,petals2].forEach((fn,k)=>fn(u>2&&visit<.88,(o,i)=>{
        const [a,d,b,q]=drift[i+78*k],f=clamp((u-2-b*.5)*2);
        const r=(.35+1.26*d+circle*(.8+d))*f,s=(.035+.044*q)*ease(f*8)+.0001;
        const th=a+.075*t;
        o.position.set(1.12-.35*f+cos(th)*r,1.02*(1-f*f)+.04+.01*sin(t*2+i),.46+.93*f+sin(th)*r*.66);
        o.rotation.set((1-f)*i+.14*sin(t+i),th,.21*cos(t+i));o.scale.set(s,.18*s,.59*s)
      }));
      seagulls.forEach((o,i)=>{
        o.position.set(-3+i*1.2+sin(.25*t+i)*1.2,2.1+.26*i+.19*sin(t+i),-6.1-i*.47);
        o.rotation.z=.13*sin(.9*t+i);o.scale.y=.65+.31*cos(2*t+i)
      });
      const view=cameraMix(cameraMix(cameraMix(cameraMix(
        [-1.36,.83,-.51,4.11,.26,.39,7.0],
        [.02,.66,0,3.86,.31,.38,5.72],leave),
        [.73,.39,.62,2.65,.56,.28,3.72],spill*(1-ease((u-2.8)*2.8))),
        [.12,.17,1.79,7.34,.79,.08,9.48],ease((u-2.96)*4)),
        [-3.08,.93,-.66,3.46,.16,-1.88,4.31],visit);
      view[0]+=offset*(1-visit);
      return view
    }}
}
