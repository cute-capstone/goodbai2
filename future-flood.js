/* 一百年後 · 會淹水。雨在原墓與地面上落下，水面越過墓頂後仍可看見水下的墓型。 */
import * as T from './nature-engine.js';
import {mesh,rng,clamp,ease,tau,sin,cos} from './nature-garden.js';

const radius=3.46;
const position=(geo,key,array,n)=>geo.setAttribute(key,new T.Float32BufferAttribute(array,n));

// Rasterize the actual roof and grave contours once, from directly overhead.
// Rain that hits a stone stops there; later impacts follow the moving water.
function catchment(tomb){
  const size=112,scale=size/(radius*2);
  const field=new Float32Array(size*size);
  const vertex=new T.Vector3(),transform=new T.Matrix4(),instance=new T.Matrix4();
  let peak=0;
  function mark(g){
    const src=g.attributes.position,indices=g.index?.array;
    const v=new Float32Array(src.count*3);
    for(let i=0;i<src.count;i++){
      vertex.fromBufferAttribute(src,i).applyMatrix4(transform);
      v[i*3]=vertex.x*scale+(size-1)*.5;
      v[i*3+1]=vertex.z*scale+(size-1)*.5;
      v[i*3+2]=vertex.y;
      peak=Math.max(peak,vertex.y);
    }
    const count=indices?indices.length:src.count;
    for(let k=0;k<count;k+=3){
      const a=(indices?indices[k]:k)*3,b=(indices?indices[k+1]:k+1)*3,c=(indices?indices[k+2]:k+2)*3;
      const x=v[a],z=v[a+1],x1=v[b]-x,z1=v[b+1]-z,x2=v[c]-x,z2=v[c+1]-z;
      const det=x1*z2-x2*z1;
      if(Math.abs(det)<.00001)continue;
      const l=Math.max(0,Math.ceil(Math.min(x,v[b],v[c]))),r=Math.min(size-1,Math.floor(Math.max(x,v[b],v[c])));
      const lo=Math.max(0,Math.ceil(Math.min(z,v[b+1],v[c+1]))),hi=Math.min(size-1,Math.floor(Math.max(z,v[b+1],v[c+1])));
      for(let j=lo;j<=hi;j++)for(let i=l;i<=r;i++){
        const u=((i-x)*z2-(j-z)*x2)/det,w=(x1*(j-z)-z1*(i-x))/det;
        if(u>=0&&w>=0&&u+w<=1){
          const index=j*size+i;
          field[index]=Math.max(field[index],v[a+2]+u*(v[b+2]-v[a+2])+w*(v[c+2]-v[a+2]));
        }
      }
    }
  }
  if(tomb){
    tomb.updateWorldMatrix(true,true);
    tomb.traverse(o=>{
      if(!o.isMesh)return;
      if(o.isInstancedMesh){
        for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,instance);transform.multiplyMatrices(o.matrixWorld,instance);mark(o.geometry);
        }
      }else {transform.copy(o.matrixWorld);mark(o.geometry)}
    });
  }
  return {peak,read:(x,z)=>field[Math.floor((z+radius)*scale)*size+Math.floor((x+radius)*scale)]||0};
}

// The section, the surface, impacts and foam all sample this same wave field.
const hydraulics=`
uniform float clock,level,storm,fill;
float surface(vec2 d){
  float t=clock;
  float roll=.041*sin(dot(d,vec2(2.16,1.28))-1.96*t)
    +.026*sin(dot(d,vec2(3.73,-2.03))+2.41*t+.72*sin(d.y*3.4+t))
    +.011*cos(d.y*7.2-d.x*3.6-3.58*t)
    +.007*sin(d.x*8.4+d.y*6.4+4.3*t);
  return level+roll*(.24+.61*storm+.38*fill);
}
float radiusAt(float a){
  return 32.;
}`;

function glass(uniforms,vertexShader,fragmentShader,side=T.DoubleSide){
  return new T.ShaderMaterial({uniforms,side,transparent:true,depthWrite:false,
    forceSinglePass:true,vertexShader:hydraulics+'\n'+vertexShader,fragmentShader});
}

// 延伸至地平線的同一片水面，中央加密，讓水線隨波浪穿過墓碑和墓埕。
function tide(g,U){
  const vertex=`
    varying vec3 p;
    varying float edge;
    void main(){
      float r=uv.y;
      float distanceXZ=5.5*r+26.5*r*r*r*r;
      vec2 q=position.xz*distanceXZ;
      p=vec3(q.x,surface(q),q.y);
      edge=r;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`;
  const optics=`
    uniform float clock,level,storm,fill;
    varying vec3 p;
    varying float edge;
    const vec3 ice=vec3(.77,.962,1.);
    const vec3 aqua=vec3(.098,.81,.985);
    const vec3 cobalt=vec3(.075,.269,.847);
    float bell(float x){return exp(-x*x);}
    float strand(vec2 p){
      float f=sin(p.y+sin(p.x))+.68*cos(p.x*1.24+.8*sin(1.73*p.y))+.25*cos(p.y*2.7-p.x);
      return bell(f*5.4);
    }`;
  const water=glass(U,vertex,optics+`
    void main(){
      vec2 q=p.xz;
      float t=clock;
      vec3 N=normalize(cross(dFdx(p),dFdy(p)));
      if(N.y<0.)N=-N;
      float streak=sin(11.*q.x+3.*sin(q.y*2.1)+2.8*t);
      float fine=cos(21.*q.y+2.*sin(9.*q.x+2.*t)+4.*t);
      N=normalize(N+vec3(.035*streak,.0,.044*fine));
      vec3 V=normalize(cameraPosition-p);
      vec3 reflected=reflect(-V,N);
      float fres=pow(1.-abs(dot(N,V)),3.);
      float glint=bell(7.3*(reflected.y-.36))*.68+.39*bell(16.*(reflected.y+.035));
      float thread=strand(q*vec2(4.9,10.)+vec2(.4*t,t*1.25));
      float fringe=smoothstep(.964,1.,edge);
      vec3 c=mix(cobalt,aqua,.36+.33*reflected.y+.084*fine);
      c=mix(c,ice,.7*glint+.14*thread+.19*fres);
      c+=vec3(.085,.056,.12)*streak+.15*fringe;
      float film=.395+.115*fres+.165*glint+.12*thread+.075*fill;
      film*=1.-smoothstep(3.16,7.5,length(q));
      c=mix(c,vec3(.905,.961,1.),smoothstep(3.57,6.62,length(q)));
      gl_FragColor=vec4(c,film);
    }`);
  const coords=[],uvs=[],indices=[],N=177;
  for(let j=0;j<=93;j++)for(let i=0;i<N;i++){
    const angle=tau*i/N;
    coords.push(cos(angle),0,sin(angle));uvs.push(angle,j/93);
    if(j>0){
      const a=(j-1)*N+i,b=(j-1)*N+(i+1)%N;
      indices.push(a,b,a+N,b,b+N,a+N)
    }
  }
  const geo=new T.BufferGeometry();
  position(geo,'position',coords,3);position(geo,'uv',uvs,2);geo.setIndex(indices);
  const ocean=mesh(g,geo,water);ocean.frustumCulled=false;ocean.renderOrder=4;
  return ocean;
}

// One impact clock per drop. A strike on dry stone terminates the streak,
// while a strike on the water sends out a ring and a small splash.
function downpour(g,U,roof){
  const rand=rng(731);
  const drops=Array.from({length:432},()=>{
    const a=tau*rand(),r=3.215*Math.sqrt(rand()),x=r*cos(a),z=r*sin(a);
    return {x,z,y:roof.read(x,z),params:[rand(),rand(),rand(),rand()]};
  });
  const vert=`
    attribute vec4 seed;
    varying vec2 st;
    varying float fade;
    void main(){
      float speed=1.45+.68*seed.y;
      float progress=fract(clock*speed+seed.x);
      float strength=smoothstep(seed.z-.12,seed.z+.05,storm);
      float waterY=surface(position.xz);
      float hit=max(waterY,position.y);
      vec3 p=position;
      st=uv;
      #ifdef RAIN
        float h=(1.-progress)*5.74+(.111+.148*seed.w)*st.y;
        p.y=hit+h;
        p.x+=h*(.095+.021*sin(clock));
        vec4 v=modelViewMatrix*vec4(p,1.);
        v.x+=(st.x-.5)*(.015+.009*seed.w);
        fade=strength*(.69+.31*seed.w);
      #elif defined(SPLASH)
        float k=min(1.,progress*3.);
        float a=6.283185*seed.x;
        p.xz+=vec2(cos(a),sin(a))*.076*k;
        p.y=hit+.042+.103*4.*k*(1.-k);
        vec4 v=modelViewMatrix*vec4(p,1.);
        v.xy+=(st-.5)*vec2(.027,.041);
        fade=strength*(1.-k);
      #else
        float r=.014+progress*(.128+.102*seed.w);
        p.xz+=vec2(cos(st.x),sin(st.x))*(r+(st.y-.5)*.019);
        float y=surface(p.xz);
        p.y=max(.017,y)+.009;
        vec4 v=modelViewMatrix*vec4(p,1.);
        fade=strength*(1.-progress)*smoothstep(position.y-.026,position.y+.014,waterY);
      #endif
      gl_Position=projectionMatrix*v;
    }`;
  function spray(n,kind,count,fragment){
    const coords=[],seeds=[],uv=[],idx=[];
    for(let i=0;i<count;i++){
      const drop=drops[i],base=coords.length/3;
      for(let k=0;k<=n;k++)for(let j=0;j<=1;j++){
        coords.push(drop.x,drop.y,drop.z);
        seeds.push(...drop.params);
        uv.push(n===1?k:k*tau/n,j);
      }
      for(let k=0;k<n;k++){
        const a=base+2*k;
        idx.push(a,a+1,a+2,a+2,a+1,a+3);
      }
    }
    const geo=new T.BufferGeometry();
    position(geo,'position',coords,3);position(geo,'seed',seeds,4);position(geo,'uv',uv,2);
    geo.setIndex(idx);
    const mat=glass(U,'#define '+kind+'\n'+vert,
      'varying vec2 st; varying float fade; void main(){'+fragment+'}');
    const o=mesh(g,geo,mat);
    o.frustumCulled=false;o.renderOrder=kind==='RAIN'?8:7;
    return o;
  }
  const rain=spray(1,'RAIN',drops.length,`
    float a=(1.-smoothstep(.0,.5,abs(st.x-.5)))*(.87-.74*st.y);
    gl_FragColor=vec4(mix(vec3(.12,.46,.95),vec3(.58,.86,1.),st.y),a*fade);
  `);
  const splash=spray(1,'SPLASH',332,`
    float a=1.-smoothstep(.21,.5,length(st-.5));
    gl_FragColor=vec4(.87,.98,1.,a*fade);
  `);
  const rings=spray(20,'RING',305,`
    float a=1.-smoothstep(.2,.5,abs(st.y-.5));
    gl_FragColor=vec4(.81,.99,1.,a*.84*fade);
  `);
  return on=>{rain.visible=on;splash.visible=on;rings.visible=on};
}

// Small air pockets break loose as the tide covers each part of the grave.
function air(g,U,roof){
  const rand=rng(823);
  const geo=new T.SphereGeometry(1,9,6);
  const mat=glass(U,`
    varying vec3 N;
    varying float opacity;
    void main(){
      vec3 origin=instanceMatrix[3].xyz;
      float seed=instanceMatrix[0].x;
      float f=fract(clock*(.33+.41*seed)+instanceMatrix[1].y);
      float distanceY=max(0.,surface(origin.xz)-origin.y-.085);
      vec3 p=origin+vec3(.044*sin(6.*f+8.*seed),f*distanceY,.031*cos(7.*f-seed));
      p+=position*instanceMatrix[2].z*(.44+.56*f);
      N=normalMatrix*normal;
      opacity=smoothstep(.04,.49,distanceY)*smoothstep(.0,.12,f)*(1.-smoothstep(.92,1.,f));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,`
    varying vec3 N;
    varying float opacity;
    void main(){
      vec3 n=normalize(N);
      float rim=pow(1.-abs(n.z),1.5);
      float spot=exp(-12.*dot(n.xy-vec2(.27,.41),n.xy-vec2(.27,.41)));
      gl_FragColor=vec4(vec3(.7,.95,1.)+.27*spot,(.06+.89*spot+.93*rim)*opacity);
    }`,0);
  const beads=new T.InstancedMesh(geo,mat,87),d=new T.Object3D();
  for(let i=0;i<beads.count;i++){
    const a=tau*rand(),r=1.38+1.62*rand(),x=r*cos(a),z=r*sin(a);
    d.position.set(x,roof.read(x,z)+.044,z);
    d.scale.set(rand(),rand(),.012+.027*rand());d.updateMatrix();
    beads.setMatrixAt(i,d.matrix);
  }
  beads.frustumCulled=false;beads.renderOrder=3;g.add(beads);
  return beads;
}

export function flood(g,M,tomb,design,terrain){
  const roof=catchment(tomb);
  const height=Math.max(.35,terrain?.height||0,roof.peak);
  const U={clock:{value:0},level:{value:-.17},storm:{value:0},fill:{value:0}};
  const ocean=tide(g,U),rain=downpour(g,U,roof),bubbles=air(g,U,roof);
  function update(t){
    U.clock.value=t;
    U.storm.value=ease(t/.64)*(.28+.72*ease((t-.28)/2.46))*(1.-ease((t-8.6)/2.53));
    // Patches first gather at grade. Then a sustained surge reaches the
    // inscription and passes the highest ornament, with time to settle.
    const rise=clamp((t-2.34)/7.69);
    const u=rise*rise*(2.6-1.6*rise);
    const settle=clamp((rise-.89)/.11);
    const cover=u+.044*settle*settle*(1.-settle);
    U.level.value=-.15+.134*ease((t-1.28)/1.43)+(height+.385)*cover;
    U.fill.value=ease((U.level.value+.075)/(height+.59));
    ocean.visible=t>1.26;
    bubbles.visible=U.level.value>.13;
    rain(U.storm.value>.001);
  }
  update(0);
  return update;
}
