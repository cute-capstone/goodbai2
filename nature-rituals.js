import * as T from './nature-engine.js';
import {group,mesh,ball,ring,tube,lathe,plant,shade,person,flowers,park,arch,batch,particles,cos,sin,tau,PI,ease,clamp,rng} from './nature-garden.js';

function inscriptions(M){
  if(M.ink.uniforms.etching.value)return;
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=768;
  const ctx=canvas.getContext('2d');
  ctx.textAlign='center';ctx.fillStyle='#294a9d';
  ctx.font='500 68px "Noto Serif TC","Microsoft JhengHei",serif';
  ctx.fillText('共　生　紀　念　牆',1024,108);
  ctx.strokeStyle='#96aee6';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(95,163);ctx.lineTo(1953,163);ctx.stroke();
  // 虛構的紀念題字，避免使用真實家屬資料
  const names=['清泉','秋月','瑞蘭','家和','雲生','松柏','秀梅','曉光','安然','文海',
    '月霞','明山','春和','怡君','宗岳','若竹','清風','錦華','玉枝','永安',
    '山海','桂香','萬福','秋霞','慧玲','昭明','青松','靜宜','志遠','春雨',
    '東昇','玉清','海棠','春華','美雲','振興','瑞芳','仁傑','冬青','月華'];
  ctx.font='500 44px "Noto Serif TC","Microsoft JhengHei",serif';
  names.forEach((name,i)=>{
    const x=184+i%10*187,y=265+Math.floor(i/10)*137;
    ctx.fillStyle=i===25?'#bb2875':'#475986';ctx.fillText(name[0]+' '+name[1],x,y);
    ctx.fillStyle=i===25?'#ef8bc8':'#b5c8f0';ctx.fillRect(x-51,y+29,102,3)
  });
  const tx=new T.Texture(canvas);tx.anisotropy=4;tx.needsUpdate=true;M.ink.uniforms.etching.value=tx
}
function wall(g,M,x,z,yaw,scale){
  inscriptions(M);
  const p=group(g,x,0,z,scale);p.rotation.y=yaw;
  const arc=(x,z=0)=>.13*x*x+z;
  const path=(w,y,z)=>Array.from({length:29},(_,i)=>{const x=w*(i/14-1);return [x,y,arc(x,z)]});
  const sheet=(width,height,y,z,m)=>{
    const geo=new T.PlaneGeometry(width,height,72,2),pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++)pos.setZ(i,arc(pos.getX(i),z));
    geo.computeVertexNormals();mesh(p,geo,m,0,y)
  };
  sheet(4.64,1.93,1.05,-.16,M.silver);sheet(4.61,1.87,1.05,.0,M.opal);
  sheet(4.33,1.5,1.07,.025,M.ink);
  for(const [y,r,m,z] of [[.12,.18,M.silver,-.03],[.24,.075,M.blue,.025],[.315,.025,M.metal,.025],
    [1.84,.026,M.blue,.025],[1.92,.09,M.silver,-.035],[2,.029,M.pink,-.022]]){
    tube(p,m,path(2.31,y,z),r,64,12)
  }
  for(const s of [-1,1]){
    const j=group(p,s*2.3,0,arc(2.3,-.06));
    lathe(j,M.silver,[[.28,0],[.29,.13],[.21,.28],[.145,.54],[.12,1.48],[.16,1.88],[.23,1.96],[.22,2.02],[0,2.05]]);
    ring(j,M.blue,0,2.02,0,.198,.027);ball(j,M.pink,0,2.12,0,.126);
    plant(j,M,'lotus',0,1.98,0,.195);
    plant(j,M,'beacon',.52*s,0,.3,1.32);plant(j,M,'lamp',.25*s,0,.55,.93)
  }
  shade(p,M,0,.31,6.9,1.6);
  return p
}
function treeOfLife(g,M,rand){
  const tree=group(g,-.54,0,-.66);
  // 銀白主幹分成彎曲支幹，樹冠從下方也可看到藍色內圈和吊珠。
  const trunk=[[0,-.04,0],[-.07,.4,.02],[.05,1.01,.03],[-.11,1.62,0],[.08,2.48,-.15],[.13,3.49,-.12]];
  tube(tree,M.silver,trunk,t=>.126+.25*Math.exp(-9*t)+.035*sin(5*t),56,28);
  const crowns=[
    [-1.24,2.18,.17,.87,.45,.74,M.opal],[1.18,2.32,.06,.9,.46,.73,M.green],
    [-.22,2.55,-.98,.95,.50,.7,M.blue],[-.63,2.88,.69,.86,.49,.73,M.green],
    [.72,2.99,.5,.83,.48,.69,M.opal],[-1.04,3.24,-.38,.92,.48,.71,M.ice],
    [1.03,3.37,-.42,.71,.42,.61,M.blush],[.04,3.57,-.03,.97,.56,.85,M.opal]
  ];
  for(let i=0;i<11;i++){
    const a=tau*i/11,r=.73+.53*rand(),co=cos(a),si=sin(a);
    tube(tree,i%2?M.vessel:M.pearl,[[co*.13,.7,si*.13],[co*.24,.25,si*.24],[co*.53,.092,si*.53],[cos(a+.22)*r,-.022,sin(a+.22)*r]],t=>.016+.097*(1-t),22,10)
  }
  crowns.forEach(([x,y,z,w,h,d,m],i)=>{
    const t0=.72+(y-2.18)*1.38;
    const branch=[[.01,t0,.01],[x*.18,t0+.37,z*.2],[x*.88,y-.71,z*.92],[x,y-.02,z]];
    tube(tree,M.pearl,branch,t=>.065+.045*cos(1.4*t),32,14);
    const cap=group(tree,x,y,z);cap.rotation.z=.07*sin(i*2.7);
    ball(cap,m,0,0,0,w,h,d);
    ball(cap,M.silver,0,-.76*h,0,w*.67,.31*h,d*.67);
    ring(cap,i%2?M.ice:M.blue,0,-.85*h,0,w*.48,.017,56).scale.y=d/w;
    for(let k=0;k<5;k++){
      const a=tau*k/5+i,x1=.72*w*cos(a),z1=.72*d*sin(a),y1=-h*(.94+.57*rand());
      tube(cap,M.metal,[[x1,-.58*h,z1],[x1,y1,z1]],.007,2,5);
      ball(cap,[M.pink,M.blue,M.pearl][(i+k)%3],x1,y1,z1,.046,.065,.046)
    }
    if(i%2===0){
      const j=group(cap,.24,.32,.1);
      ball(j,M.blush,0,.14,0,.112);ring(j,M.pearl,0,.14,0,.155,.016,28).rotation.x=1.86
    }
  });
  shade(tree,M,0,0,3.7,2.4);
  flowers(tree,M,rand,42,-.41,.09,.94,.62,.29);
  for(let i=0;i<7;i++){
    const a=i*tau/7;plant(tree,M,'lotus',.66*cos(a),.058,.57*sin(a),.09+rand()*.074,a)
  }
}
function capsule(g,M){
  const item=group(g);
  lathe(item,M.vessel,[[0,0],[.12,0],[.146,.017],[.19,.09],[.215,.18],[.211,.25],[.18,.31],[.139,.36],[.132,.39],[.12,.39],[.12,.35],[.159,.29],[.158,.18],[0,.14]]);
  for(const [r,y,m] of [[.144,.029,M.metal],[.214,.21,M.pink],[.137,.382,M.blue]])ring(item,m,0,y,0,r,.01,56);
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    tube(item,M.pearl,[[.133,.016],[.2,.11],[.216,.192],[.209,.245],[.183,.31],[.136,.36]].map(([r,y])=>[cos(a)*r,y,sin(a)*r]),t=>.006+.009*sin(PI*t),16,6)
  }
  const top=group(item);
  lathe(top,M.pearl,[[0,0],[.154,0],[.158,.024],[.135,.047],[.07,.071],[0,.076]]);
  plant(top,M,'lotus',0,.06,0,.066);
  ball(top,M.blue,0,.106,0,.028);return {item,top}
}
export function grove(scene,M){
  const root=group(scene),fixed=group(root),rand=rng(408);
  park(fixed,M);treeOfLife(fixed,M,rand);
  wall(fixed,M,-2.29,-1.24,.8,.39);
  for(const side of [-1,1])plant(fixed,M,'lamp',side*1.86,0,.33,.71);
  const x=.32,z=.56;
  lathe(fixed,M.soil,[[.405,.002],[.39,-.19],[.36,-.68],[0,-.69]],x,0,z);
  batch(fixed);
  const fill=ball(root,M.soil,x,-.73,z,.43,.13,.43);
  const {item,top}=capsule(root,M);
  const members=[person(root,M,0,1.36,.69,1.21,-1.84),person(root,M,1,1.73,.23,1.04,-1.53)];
  const ash=particles(root,M.light,96);
  const wreath=group(root,x,0,z);
  for(let i=0;i<14;i++){const a=i*tau/14;plant(wreath,M,'lotus',.52*cos(a),.008,.52*sin(a),.084+(i%2)*.015,a)}
  batch(wreath);
  return {root,
    update(t,u,visit){
      const lower=ease(u-1),cover=ease(u-2),offer=ease(u-3);
      M.shared.pit.value.set(x,z,.4*(1-cover));M.shared.soilMix.value=0;
      item.visible=u>0&&lower<1;
      item.scale.setScalar(Math.max(.001,ease(u*5)));
      item.position.set(x,.32-.995*lower+.022*sin(2*t),z);
      top.position.y=.388+.54*(1-ease((u-.63)*3));
      ash(u>0&&u<.84,(o,i)=>{
        const a=i*2.4,f=clamp((u-.004*i-.17)*3.7);
        o.position.set(x+.086*cos(a)*(1-f),1.19-.59*f,z+.086*sin(a)*(1-f));o.scale.setScalar(.017*sin(PI*f)+.0001)
      });
      fill.position.y=-.73+.68*cover;fill.scale.x=fill.scale.z=.42+.023*cover;
      wreath.visible=offer>0;wreath.scale.setScalar(Math.max(.001,offer));
      members.forEach((p,i)=>{p.rotation.x=.21*sin(PI*offer)+.064*visit;p.position.z=(i?.23:.69)-.14*visit});
      const focus=ease(u*1.5)*(1-ease((u-2.88)*1.3));
      return cameraMix(cameraMix(
        [-.04,1.78,0,5.08,.235,.135,5.42],
        [.3,.54,.41,2.4,.574,.305,2.86],focus),
        [-.21,1.33,-.17,3.8,.14,.38,4.1],visit)
    }}
}
export const cameraMix=(a,b,f)=>a.map((q,i)=>q+(b[i]-q)*f);
export function meadow(scene,M){
  const root=group(scene),fixed=group(root),rand=rng(459);
  park(fixed,M,true);
  wall(fixed,M,-.14,-1.92,.0,1);
  arch(fixed,M,-.14,0,-2.08,2.86,3.33,0,.14);
  arch(fixed,M,-.14,0,-2.13,3.08,3.54,0,.064);
  // 牆頂的蓮瓣與圓光
  plant(fixed,M,'lotus',-.14,2.04,-1.94,.39);
  ball(fixed,M.blue,-.14,2.52,-1.94,.182);
  for(const r of [.33,.47])ring(fixed,r<.4?M.pink:M.ice,-.14,2.51,-2.06,r,.014).rotation.x=0;
  for(const s of [-1,1]){
    flowers(fixed,M,rand,29,s*1.87,-.6,.52,.69,.55);
    plant(fixed,M,'lamp',s*1.83,0,1.35,.81);
    for(let i=0;i<5;i++)plant(fixed,M,'lotus',s*(.29+i*.4),.019,-1.37+i*.075,.113)
  }
  const x=.15,z=.27;
  ring(fixed,M.silver,x,.009,z,1.29,.023);
  ring(fixed,M.pearl,x,.015,z,1.35,.011);
  for(let i=0;i<24;i++){
    const a=tau*i/24;ball(fixed,i%3===0?M.pink:M.ice,x+1.33*cos(a),.025,z+1.33*sin(a),.029)
  }
  batch(fixed);
  const members=[person(root,M,0,-1.4,1.68,1.15,2.35),person(root,M,1,-1.94,1.49,1.01,2.35)];
  const powder=particles(root,M.light,235),water=particles(root,M.ice,90);
  const drops=Array.from({length:235},()=>{const a=rand()*tau,d=Math.sqrt(rand())*1.15;return [x+d*cos(a),z+d*sin(a),rand(),rand()]});
  const buds=group(root,x,0,z);
  flowers(buds,M,rand,86,0,0,1.12,1.12,.41);batch(buds);
  return {root,update(t,u,visit){
    const walk=ease(u),approach=ease(u-3),grow=ease(u-2);
    M.shared.pit.value.set(x,z,0);M.shared.soilMix.value=sin(PI*grow);
    members.forEach((p,i)=>{
      const a=walk,b=approach;
      p.position.set(-1.39-.48*i+.36*a+(.79-.065*i)*b,0,1.89-.26*i-1.21*a-1.58*b);
      p.rotation.y=2.8-1.01*a+1.43*b;
      p.userData.walk((walk*2+approach*2.8)*tau,.85*(sin(PI*walk)+sin(PI*approach)));
      p.rotation.x=.19*sin(PI*ease(u-1))+.09*visit
    });
    powder(u>1&&u<3,(o,i)=>{
      const [dx,dz,delay,s]=drops[i],f=clamp((u-1-delay*.44)*1.9);
      o.position.set(-.79+(dx+.79)*f,.78*(1-f*f)+.23*sin(f*PI)+.022-grow*.18,.48+(dz-.48)*f);
      o.scale.setScalar(.0001+(.018+s*.017)*ease(f*8)*(1-grow))
    });
    water(u>2&&u<3,(o,i)=>{
      const [dx,dz,delay]=drops[i],f=clamp((u-2-delay*.47)*2);
      o.position.set(dx,1.59*(1-f*f),dz);
      const size=.024*sin(PI*f)+.0001;o.scale.set(size,size*3,size)
    });
    buds.visible=grow>0;buds.scale.y=.001+grow;
    const close=ease((u-.76)*1.5)*(1-approach);
    return cameraMix(cameraMix(cameraMix(
      [-.08,1.22,-.57,4.75,.31,-.23,6.43],[0,.56,.16,3.1,.69,-.08,4.23],close),
      [-.18,1.11,-1.58,3.18,.15,.39,5.25],approach),
      [-.38,1.03,-1.71,2.62,.087,-.28,4.23],visit)
  }}
}
