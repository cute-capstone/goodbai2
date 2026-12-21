import * as T from './nature-engine.js';
import {flora} from './nature-flora.js';
import {visitor} from './nature-figures.js';
export const tau=Math.PI*2, clamp=x=>Math.max(0,Math.min(1,x)), ease=x=>(x=clamp(x),x*x*(3-2*x));
export const {cos,sin,PI}=Math;
export function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
const round=new T.SphereGeometry(1,32,18),bead=new T.SphereGeometry(1,10,7),panel=new T.PlaneGeometry(1,1);
const hill=new T.SphereGeometry(1,20,12), pin=new T.SphereGeometry(1,6,4);
function place(g,o,x,y,z,sx,sy,sz){o.position.set(x,y,z);o.scale.set(sx,sy,sz);g.add(o);return o}
export function group(g,x=0,y=0,z=0,s=1){return place(g,new T.Group(),x,y,z,s,s,s)}
export function mesh(g,geo,m,x=0,y=0,z=0,sx=1,sy=sx,sz=sx){
  return place(g,new T.Mesh(geo,m),x,y,z,sx,sy,sz)
}
export function ball(g,m,x,y,z,sx,sy=sx,sz=sx){return mesh(g,sx<.025?pin:sx>1.8?hill:Math.max(sx,sy,sz)>.18?round:bead,m,x,y,z,sx,sy,sz)}
export function tube(g,m,points,r=.04,steps=36,sides=10){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const geo=new T.TubeGeometry(path,steps,1,sides);
  const pos=geo.attributes.position,normal=geo.attributes.normal;
  for(let i=0;i<=steps;i++){
    const u=i/steps,R=typeof r==='function'?r(u):r,center=path.getPointAt(u);
    for(let j=0;j<=sides;j++){
      const v=i*(sides+1)+j;
      pos.setXYZ(v,center.x+normal.getX(v)*R,center.y+normal.getY(v)*R,center.z+normal.getZ(v)*R)
    }
  }
  return mesh(g,geo,m)
}
export function lathe(g,m,profile,x=0,y=0,z=0,n=64){
  return mesh(g,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n),m,x,y,z)
}
export function ring(g,m,x,y,z,r,w,segments=88){
  const o=mesh(g,new T.TorusGeometry(r,w,8,segments),m,x,y,z);o.rotation.x=PI/2;return o
}
export function shade(g,M,x,z,w,d=w,y=.009){const o=mesh(g,panel,M.shade,x,y,z,w,d,1);o.rotation.x=-PI/2;return o}
export function plant(g,M,k,x,y,z,s,yaw=0){
  const o=flora(T,k);o.traverse(a=>{if(a.isMesh)a.material=M.decor});
  o.rotation.y=yaw;return place(g,o,x,y,z,s,s,s)
}
export function person(g,M,variant,x,z,height,yaw=0,y=0){
  const o=visitor(T,variant);o.traverse(a=>{if(a.isMesh)a.material=M.decor});
  o.rotation.y=yaw;place(g,o,x,y,z,height,height,height);
  shade(o,M,0,0,.68,.46,.009);return o
}

// 同樣花株和小珠共用幾何，其他固定零件按材質合批。以 parent 為局部原點。
export function batch(parent){
  parent.updateWorldMatrix(true,true);
  const inverse=parent.matrixWorld.clone().invert(), bins=new Map();
  parent.traverse(o=>{
    if(!o.isMesh)return;
    const byGeo=bins.get(o.material)||new Map(),list=byGeo.get(o.geometry)||[];
    list.push(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
    byGeo.set(o.geometry,list);bins.set(o.material,byGeo);
  });
  parent.clear();
  for(const [mat,byGeo] of bins){
    const singles=[];
    for(const [geo,poses] of byGeo){
      if(poses.length<4){poses.forEach(matrix=>singles.push([geo,matrix]));continue}
      const inst=new T.InstancedMesh(geo,mat,poses.length);
      poses.forEach((m,i)=>inst.setMatrixAt(i,m));parent.add(inst)
    }
    if(!singles.length)continue;
    const coords=[],normals=[],indices=[],uv=[],col=[];
    for(const [original,matrix] of singles){
      const geo=original.clone().applyMatrix4(matrix),a=geo.attributes,off=coords.length/3;
      for(const v of a.position.array)coords.push(v);
      for(const v of a.normal.array)normals.push(v);
      if(a.uv)for(const v of a.uv.array)uv.push(v);
      if(a.color)for(const v of a.color.array)col.push(v);
      if(geo.index){for(const v of geo.index.array)indices.push(off+v)}
      else for(let i=0;i<a.position.count;i++)indices.push(off+i);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    if(uv.length===coords.length*2/3)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    if(col.length===coords.length)geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
    geo.setIndex(indices);mesh(parent,geo,mat)
  }
  return parent
}

// 圓拱與波形步道，兩端降進地形
export function arch(g,M,x,y,z,w,h,angle=0,r=.105){
  const a=group(g,x,y,z);a.rotation.y=angle;
  const pts=(radius,shift)=>Array.from({length:19},(_,i)=>{
    const theta=i*PI/18;return [radius*cos(theta),h*sin(theta),shift]});
  tube(a,M.silver,pts(w,0),t=>r*(.81+.76*Math.pow(2*t-1,2)),64,16);
  tube(a,M.blue,pts(w,r*.8),r*.14,60,8);
  for(let i=0;i<=12;i++){
    const t=(.09+.82*i/12)*PI;
    ball(a,i%3?M.pearl:M.pink,w*cos(t),h*sin(t),r*.94,i%3?r*.19:r*.32)
  }
  return a
}
export function bridge(g,M,x,z,angle,h=1.55){
  const b=group(g,x,0,z);b.rotation.y=angle;
  const y=t=>h+.66*sin(t*.53)+.27*cos(t*.97),path=(dy,dz)=>Array.from({length:37},(_,i)=>{
    const t=i-18;return [t,y(t)+dy,dz+.74*sin(t*.5)]});
  const under=tube(b,M.silver,path(-.12,0),.31,152);under.scale.z=1.33;
  for(const [dy,dz,r,m] of [[.075,.32,.045,M.pink],[.25,.32,.015,M.ice],[.41,.32,.024,M.silver],[.41,-.33,.02,M.opal]]){
    tube(b,m,path(dy,dz),r,152,6)
  }
  for(let t=-17;t<=17;t+=.65){
    const d=.74*sin(t*.5);
    ball(b,M.metal,t,y(t)+.26,d+.32,.012,.17,.012);
    if(Math.abs((t+17)/.65%6-.01)<.1)ball(b,M.pearl,t,.4*y(t)-.1,d,.09,.62*y(t),.09)
  }
}
export function flowers(g,M,rand,n,x,z,rx,rz,h=.37,y=0){
  for(let i=0;i<n;i++){
    const angle=rand()*tau,r=Math.sqrt(rand());
    const type=['flower','aqua','bud','flower','bud'][i%5];
    plant(g,M,type,x+rx*r*cos(angle),y,z+rz*r*sin(angle),h*(.5+.72*rand()),rand()*tau)
  }
}
export function park(g,M,scatter=false){
  const rand=rng(scatter?88:73);
  mesh(g,panel,M.lawn,0,0,0,74,74,1).rotation.x=-PI/2;
  // 遠景層疊小丘，將地平線接到空中步道
  for(let i=0;i<32;i++){
    const a=i*tau/32,d=9+rand()*6,x=d*cos(a),z=d*sin(a),h=.45+rand()*2.15;
    ball(g,M.land,x,-.35,z,2.3+rand()*3,h,3.1+rand()*2);
    if(i%3!==0&&z<3)plant(g,M,i%4?'tree':'jade',x,h-.53,z,1.65+rand()*2,rand()*tau)
  }
  bridge(g,M,0,-9.8,.04,1.88);
  bridge(g,M,-5,-12,-.13,2.8);
  bridge(g,M,8,0,-1.1,1.5);
  for(let i=0;i<16;i++){
    const a=i*tau/16,d=5.1+rand()*2,x=d*cos(a),z=d*sin(a);
    const high=1.55+rand()*1.6;
    if(z<.3||Math.abs(x)>4){
      plant(g,M,i%3?'tree':'jade',x,0,z,high,a+.4);
      shade(g,M,x,z,2.2,1.68);
      ball(g,M.land,x+.1,-.31,z,1.72,.53+.39*rand(),1.32);
      if(i%2)plant(g,M,'jade',x+.83,0,z+.5,high*.68,1.47)
    }
  }
  for(const s of [-1,1]){
    arch(g,M,s*4.8,0,-5.25,1.66,2.8,-s*.53,.14);
    for(let i=0;i<7;i++){
      const x=s*(3.3+rand()*1.62),z=-3.38+i*1.;
      plant(g,M,i%2?'lamp':'beacon',x,0,z,.53+rand()*.65,i);
      flowers(g,M,rand,5,x,z,.66,.55,.42)
    }
  }
  // 低矮的環形步道與銀色路緣
  const road=lathe(g,M.porcelain,[[2.57,-.01],[2.59,.019],[2.65,.027],[3.52,.027],[3.58,.005],[3.6,-.015]],0,0,0,156);
  road.scale.z=.91;
  for(const [r,m,w] of [[2.6,M.blue,.023],[2.68,M.pearl,.014],[3.46,M.pink,.012],[3.55,M.blue,.02]]){
    ring(g,m,0,.024,0,r,w,152).scale.y=.91
  }
  for(let i=0;i<48;i++){
    const a=tau*i/48,co=cos(a),si=sin(a);
    tube(g,M.ice,[[2.7*co,.028,2.45*si],[3.42*co,.028,3.112*si]],.006,2,5)
  }
  for(let i=0;i<25;i++){
    const a=i*tau/25;
    if(sin(a)>.73)continue;
    const x=2.38*cos(a),z=2.14*sin(a);
    flowers(g,M,rand,5,x,z,.24,.18,.15+.29*rand());
    if(i%3===0)ball(g,M.opal,x,-.025,z,.19,.14,.16);
    if(i%4===0)plant(g,M,'lamp',x,0,z,.72)
  }
  shade(g,M,0,0,5.1,4.2,.003)
}
export function particles(g,m,n,geo=bead){
  const o=new T.InstancedMesh(geo,m,n),d=new T.Object3D();g.add(o);o.frustumCulled=false;
  return (on,update)=>{
    o.visible=on;if(!on)return;
    for(let i=0;i<n;i++){update(d,i);d.updateMatrix();o.setMatrixAt(i,d.matrix)}
    o.instanceMatrix.needsUpdate=true
  }
}
