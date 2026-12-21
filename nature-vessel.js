/* 海葬 · 追思船。+X 為船首，腳底落在 y=.44，水線為 y=0。 */
export function vessel(T, M) {
  const boat = new T.Group();
  boat.name = '追思船';
  const { sin, cos, PI } = Math, tau = 2 * PI;
  const V = (x,y,z) => new T.Vector3(x,y,z);
  function part(geo, mat, pos) {
    const o = new T.Mesh(geo,mat);
    if (pos) o.position.copy(pos);
    boat.add(o);
    return o;
  }
  const beadGeo = new T.SphereGeometry(1,16,10);
  function bead(mat,p,x,y=x,z=x) {
    const o = part(beadGeo,mat,p);
    o.scale.set(x,y,z);
    return o;
  }
  function spar(mat,p,q,r,r2=r) {
    const d = q.clone().sub(p);
    const o = part(new T.CylinderGeometry(r2,r,d.length(),9),mat,p.clone().lerp(q,.5));
    o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());
    return o;
  }
  function line(mat,r,path,n=24,loop=false) {
    const c = new T.CatmullRomCurve3(path,loop);
    return part(new T.TubeGeometry(c,n,r,8,loop),mat);
  }
  const series = (count,f) => Array.from({length:count},(_,i)=>f(i/count));
  // Indexed, closed waterlines share their seam normals, including at the stem.
  function loft(mat,at,rows,count=80) {
    const pos = [], faces = [], uv = [];
    rows.forEach((row,j) => {
      for (let i=0; i<count; i++) {
        const p = at(i*tau/count,row);
        pos.push(p.x,p.y,p.z);
        uv.push(i/count,j/(rows.length-1));
        if (j) {
          const a=(j-1)*count+i, b=(j-1)*count+(i+1)%count;
          faces.push(a,a+count,b,b,a+count,b+count);
        }
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(faces);
    g.computeVertexNormals();
    return part(g,mat);
  }
  // Fine entry, flared bow, a swept chine and a wide rounded transom.
  const sheer = x => .16 * Math.max(0,(x-1.3)/.93)**2 + .022 * Math.max(0,(-x-1.68)/.55)**2;
  function hull(a,[y,beam,length]) {
    const q = cos(a), curve = (1-q*q)*(.31+.69*Math.min(q,0)**2);
    const x = (2.225*q-curve+.16)*length-.16;
    const z = .744*sin(a)*beam*(1-.08*q-.47*Math.max(q,0)**6);
    return V(x,y+sheer(x),z);
  }
  loft(M.blue,hull,[[-.32,.001,.001],[-.30,.28,.68],[-.24,.56,.8],[-.16,.73,.88],
    [-.05,.85,.93],[.035,.918,.95],[.078,.944,.96],[.095,.949,.963]]);
  loft(M.pearl,hull,[[.095,.949,.963],[.11,.954,.966],[.142,.96,.97],[.26,.984,.985],
    [.317,.995,.993],[.35,1,.998],[.368,1,1]]);
  loft(M.blue,hull,[[.368,1,1],[.374,1.012,1.004],[.396,1.012,1.004],[.402,1,1]]);
  loft(M.silver,hull,[[.402,1,1],[.418,1,1],[.433,.99,.998],[.44,.968,.991],[.44,.929,.976]]);
  loft(M.pearl,hull,[[.44,.929,.976],[.44,.86,.92],[.44,.76,.84],[.44,.67,.76],[.44,.6,.7],
    [.44,.5,.58],[.44,.33,.46],[.44,.17,.24],[.44,.0001,.0001]]);
  const stripe = (mat,row,r) => line(mat,r,series(64,t=>hull(t*tau,row)),96,true);
  stripe(M.pink,[.119,.96,.968],.010);
  stripe(M.metal,[.358,1,1],.009);
  stripe(M.ice,[.441,.82,.887],.009);

  // Cabin sections recede in X as the wraparound windscreen rises.
  const cabin = (a,[y,x,rx,rz]) => {
    const q=cos(a), s=sin(a);
    return V(x+rx*q*(1+.32*s*s),y,rz*s*(1+.34*q*q)*(1-.08*q));
  };
  const foot = [.448,-.73,1.09,.54], sill = [.703,-.766,.964,.482];
  const brow = [1.122,-.908,.739,.416];
  loft(M.pearl,cabin,[[.432,-.73,1.065,.52],foot,[.495,-.73,1.08,.54],
    [.532,-.738,1.045,.529],[.66,-.762,.985,.489],sill],60);
  loft(M.navy,cabin,[sill,[.758,-.78,.947,.479],[1.076,-.896,.77,.427],brow],60);
  loft(M.silver,cabin,[brow,[1.164,-.923,.727,.412]],60);
  loft(M.blue,cabin,[[1.14,-.927,.739,.42],[1.16,-.923,.881,.492],[1.184,-.924,.887,.498]],60);
  loft(M.pearl,cabin,[[1.184,-.924,.887,.498],[1.201,-.926,.896,.51],[1.214,-.93,.895,.51],
    [1.24,-.929,.876,.493],[1.264,-.93,.809,.446],[1.286,-.945,.723,.384],
    [1.305,-.935,.563,.31],[1.32,-.9,.128,.063],[1.32,-.9,.0001,.0001]],60);
  const rim = (mat,row,r) => line(mat,r,series(44,t=>cabin(t*tau,row)),64,true);
  rim(M.blue,[.503,-.73,1.079,.54],.019);
  rim(M.silver,sill,.022);
  rim(M.metal,brow,.021);
  rim(M.pink,[1.203,-.928,.896,.51],.013);
  for (const a of [.02,.79,1.44,2.1,2.53,2.85,-.79,-1.44,-2.1,-2.53,-2.85]) {
    const pillar = [sill,[.758,-.78,.947,.479],[1.076,-.896,.77,.427],brow].map(row=>cabin(a,row));
    line(Math.abs(a)>2.4?M.pearl:M.silver,Math.abs(a)>2.4?.031:.018,pillar,9);
  }
  // The aft steps are slung just inside the transom rail.
  for (let i=0;i<3;i++) {
    bead(M.ice,V(-1.85-.12*i,.47-.012*i,0),.11,.016,.245);
  }
  // Stem rail, double lifelines, posts and small stainless chocks.
  function lifeline(a,h) {
    const p=hull(a,[.44,.925,.964]);
    p.y+=h;
    return p;
  }
  for (const h of [.113,.225]) {
    line(h>.2?M.silver:M.metal,h>.2?.014:.008,
      series(64,t=>lifeline(t*tau,h)),96,true);
  }
  for (let i=0;i<24;i++) {
    const a = tau*i/24;
    spar(M.metal,lifeline(a,0),lifeline(a,.228),.011,.009);
    if(i%3===0) bead(M.silver,lifeline(a,.226),.019);
  }
  for (const side of [-1,1]) {
    for (const t of [1.23,1.63,1.98,2.36]) {
      const p = hull(t*side,[.249,.986,.986]);
      // Seat each bezel tangent to the flared hull.
      const tangent = hull((t+.005)*side,[.249,.986,.986]).sub(p).normalize();
      const rise = hull(t*side,[.26,.984,.985]).sub(hull(t*side,[.142,.96,.97])).normalize();
      const normal = tangent.cross(rise).multiplyScalar(-side).normalize();
      const glass=bead(M.navy,p.clone().addScaledVector(normal,.004),.063,.059,.014);
      glass.quaternion.setFromUnitVectors(V(0,0,1),normal);
      const rim = part(new T.TorusGeometry(.064,.009,7,22),M.metal,p.clone().addScaledVector(normal,.007));
      rim.quaternion.copy(glass.quaternion);
    }
    const flank = lifeline(side*1.955,.155);
    flank.z+=side*.061;
    // Each float has its own white retaining bands and hanging line.
    part(new T.TorusGeometry(.143,.037,12,40),M.pink,flank);
    for (let i=0;i<4;i++) {
      const band = part(new T.TorusGeometry(.143,.039,10,6,.35),M.pearl,flank);
      band.rotation.z=i*PI/2-.175;
    }
    line(M.metal,.007,[lifeline(side*1.87,.225),
      flank.clone().add(V(.046,.167,0)),flank.clone().add(V(-.046,.167,0)),
      lifeline(side*2.04,.225)],16);
    const c = V(1.65,.473,side*.225);
    spar(M.metal,c,c.clone().add(V(0,.056,0)),.028,.018);
    spar(M.silver,c.clone().add(V(-.07,.053,0)),c.clone().add(V(.07,.053,0)),.016);
    // Swept arch supports over the aft footwell.
    line(M.silver,.032,[V(-1.87,.455,.376*side),V(-1.88,.71,.39*side),
      V(-1.79,1.065,.362*side),V(-1.59,1.185,.34*side)],16);
    bead(side>0?M.mint:M.pink,cabin(side*.92,[1.239,-.93,.878,.486]),.054,.033,.044);
  }
  // An oval skylight with concentric inlays like the park's arrival court.
  const skylight = (a,[r,y]) => V(-.616+.90*r*cos(a),y-.047*r*cos(a),r*sin(a));
  loft(M.silver,skylight,[[.285,1.25],[.293,1.316],[.282,1.329],[.251,1.337]],44);
  loft(M.blue,skylight,[[.251,1.337],[.226,1.341]],44);
  loft(M.ice,skylight,[[.226,1.341],[.188,1.349],[.153,1.352]],44);
  loft(M.silver,skylight,[[.153,1.352],[.146,1.358],[.127,1.358]],44);
  loft(M.blue,skylight,[[.127,1.358],[.11,1.366],[.063,1.37],[.0001,1.372]],44);
  // The small orbital navigation lamp repeats the park's garden lights.
  for(const x of [-1.32,-1.14]) {
    line(x< -1.2?M.silver:M.pearl,.035,
      [V(x+.17,1.265,-.372),V(x,1.51,-.255),V(x-.03,1.57,0),
       V(x,1.51,.255),V(x+.17,1.265,.372)],30);
  }
  bead(M.blue,V(-1.264,1.572,0),.177,.036,.18);
  bead(M.pearl,V(-1.264,1.604,0),.181,.046,.182);
  bead(M.pink,V(-1.264,1.622,0),.176,.014,.18);
  bead(M.blue,V(-1.264,1.67,0),.074);
  spar(M.metal,V(-1.264,1.688,0),V(-1.36,2.046,0),.018,.008);
  bead(M.light,V(-1.36,2.054,0),.025);
  const radar = V(-1.31,1.85,0);
  bead(M.silver,radar,.069,.022,.122);
  bead(M.ice,radar.clone().add(V(0,.018,0)),.062,.021,.116);
  for(const s of [-1,1]) spar(M.metal,V(-1.06,1.28,.29*s),V(-1.182,1.756,.314*s),.011,.004);
  // Low foredeck inset, keeping the open space between the cabin and bow free.
  bead(M.silver,V(1.71,.483,0),.17,.038,.131);
  const inset=bead(M.blue,V(1.71,.497,0),.14,.035,.109);
  inset.rotation.z=.137;
  return boat;
}
