/* 流壤地表調色。色值和原始 Flow shader 一樣，直接在顯示空間運算。 */
import * as T from './nature-engine.js';

const vertexShader=`
varying vec3 world, vn, base;
varying vec2 st;
uniform float time;
void main(){
  vec4 q=vec4(position,1.);
  vec3 nn=normal;
  #ifdef USE_INSTANCING
    mat3 mi=mat3(instanceMatrix);
    nn=mi*(nn/vec3(dot(mi[0],mi[0]),dot(mi[1],mi[1]),dot(mi[2],mi[2])));
    q=instanceMatrix*q;
  #endif
  #ifdef USE_COLOR
    base=color;
  #else
    base=vec3(1.);
  #endif
  world=(modelMatrix*q).xyz;
  st=uv;
  vn=normalMatrix*nn;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;

const fragmentShader=`
uniform vec3 tint;
uniform vec3 pit;
uniform float time, mist, soilMix;
uniform sampler2D etching;
varying vec3 world,vn,base;
varying vec2 st;
float fade(vec2 q,float w){return exp(-dot(q,q)*w);}
void main(){
  vec3 n=normalize(vn);
  vec3 v=normalize(mat3(viewMatrix)*(cameraPosition-world));
  if(dot(n,v)<0.) n=-n;
  vec2 p=n.xy;
  float edge=1.-abs(dot(n,v));
  float h=p.y+.23*p.x;
  float glint=fade(p-vec2(.34,.47),4.9);
  float shine=fade(p-vec2(.31,.44),4.1);
  float a1=fade(p-vec2(-.49,-.35),3.7),a2=fade(p-vec2(.48,-.42),3.5);
  float sweep=exp(-pow(abs(p.y+.19-.21*p.x)*6.,2.));
  vec3 milk=vec3(.965,.975,.999), blue=vec3(.13,.32,.84),ice=vec3(.71,.86,1.);
  vec3 pink=vec3(.97,.19,.75),leaf=vec3(.49,.99,.56),deep=vec3(.042,.29,.14);
  vec3 silver=mix(vec3(.16,.128,.18),milk,smoothstep(-.89,.44,h));
  silver=mix(silver,blue,a2*.89);
  silver=mix(silver,mix(leaf,vec3(.94,.66,.92),.4),.67*a1);
  silver=mix(silver,vec3(1.),glint)+.095*sweep;
  vec3 snow=milk-a1*vec3(.38,.183,.025)-a2*vec3(.022,.09,.32)-.24*edge;
  vec3 ray=reflect(-v,n);
  float up=ray.y+.085*sin(4.*ray.x+world.z*.46);
  float strip=exp(-pow(abs(up+.17)*9.,2.));
  vec3 metal=mix(vec3(.094,.101,.19),vec3(.9,.94,1.),smoothstep(-.48,.36,up));
  metal+=vec3(.29,.42,.61)*strip+.27*exp(-pow(abs(ray.x-.34)*3.,2.));
  metal=mix(mix(metal,vec3(.36,.67,1.),.41*a2),vec3(1.,.54,.86),.37*a1);
  vec3 c=tint;
  float alpha=1.;
  #if MODE == 0
    c=mix(tint*.24,tint,smoothstep(-.93,.32,h));
    c=mix(c,milk,.91*glint)+.06*edge+.065*strip;
  #elif MODE == 1
    c=silver;
  #elif MODE == 2
    c=mix(snow,silver,.38)+.04*shine;
  #elif MODE == 3
    c=metal;
  #elif MODE == 4
    c=mix(deep,leaf,smoothstep(-.88,.41,h));
    c=mix(c,vec3(1.),.96*glint)-.16*edge;
  #elif MODE == 5
    c=mix(vec3(.50,.007,.33),pink,smoothstep(-.9,.11,h));
    c=mix(c,vec3(1.),.97*fade(p-vec2(.31,.37),2.93))+.08*edge;
  #elif MODE == 6
    c=mix(vec3(.2,.19,.24),milk,smoothstep(-.92,.57,h));
    c=mix(c,blue,.85*a2); c=mix(c,vec3(1.,.62,.875),.78*a1);
    c=mix(c,vec3(1.),glint);
  #elif MODE == 7
    vec3 b=base*tint;
    vec3 glaze=mix(b*.49,b,.57+.43*p.y);
    glaze=mix(glaze,milk,.77*shine)+.12*edge;
    c=b.r>.86&&b.g>.85&&b.b>.72?snow:glaze;
    c+=.07*strip;
  #elif MODE == 8
    vec2 d=world.xz;
    #ifdef LAWN
      if(pit.z>0. && length(d-pit.xy)<pit.z) discard;
    #endif
    float f=.12*sin(d.x*1.1+d.y*.65)+.09*sin(d.y*1.95-.6*d.x);
    float grass=smoothstep(-.24,1.32,normalize(vn).y+.44+.15*p.x+f);
    c=mix(vec3(.035,.31,.19),vec3(.47,.96,.52),grass);
    c=mix(c,vec3(.91,1.,.915),.40*fade(p-vec2(.33,.84),5.));
    c=mix(c,vec3(.07,.45,.32),.35*fade(p-vec2(-.53,.21),4.));
    c+=.028*sin(d.x*2.+d.y*1.55)+.012*sin(d.x*9.+d.y*5.);
    #ifdef LAWN
      c*=.95+.035*sin(length(d)*2.);
      float r=length(d-pit.xy);
      c=mix(c,vec3(.55,.32,.27)+.05*sin(32.*d.x)*sin(33.*d.y),soilMix*(1.-smoothstep(.85,1.35,r))*.62);
      c*=1.-.38*(1.-smoothstep(.0,.14,abs(r-pit.z)))*step(.05,pit.z);
    #endif
  #elif MODE == 9
    c=mix(vec3(.3,.16,.16),vec3(.78,.53,.42),smoothstep(-.6,.9,h));
    c+=.019*sin(82.*world.y+2.*sin(18.*world.x))+.03*sin(40.*world.z)*sin(36.*world.x);
    c*=clamp(1.+world.y*1.6,.21,1.);
  #elif MODE == 10
    c=mix(ice,vec3(.97,.99,1.),.62+.25*sin(world.x+.74*world.z))+.10*glint;
    c-=.16*edge;
  #elif MODE == 11
    c=mix(tint*.4,tint,smoothstep(-.6,.5,p.y))+.27*a2+.18*a1+.33*strip+.14*edge;
  #elif MODE == 12
    c=mix(snow,vec3(1.),.46)+.14*glint;
    vec4 word=texture2D(etching,st);
    c=mix(c,word.rgb,word.a);
  #elif MODE == 13
    alpha=.41*max(0.,exp(-dot(st-.5,st-.5)*15.)-.024);
    c=vec3(.05,.08,.26);
  #elif MODE == 14
    c=mix(vec3(.4,.83,.68),milk,.66+.18*p.x)+.22*glint;
    c=mix(c,blue,.74*a2);c=mix(c,pink,.52*a1);
  #endif
  float dist=distance(cameraPosition,world);
  c=mix(c,vec3(.973,.985,1.),.89*smoothstep(mist,mist+18.,dist));
  gl_FragColor=vec4(c,alpha);
}`;

export function palette(){
  const shared={pit:{value:new T.Vector3(0,0,0)},soilMix:{value:0},time:{value:0},mist:{value:13}};
  function shade(mode,hex=0xffffff,extra={}){
    const obj=new T.ShaderMaterial({
      vertexShader,fragmentShader,side:T.DoubleSide,vertexColors:mode===7,
      defines:{MODE:mode,...extra},uniforms:{...shared,tint:{value:new T.Color(hex).convertLinearToSRGB()},etching:{value:null}}
    });
    if(mode===13){obj.transparent=true;obj.depthWrite=false}
    return obj;
  }
  return {shared,pearl:shade(2),silver:shade(1),opal:shade(6),metal:shade(3),
    blue:shade(0,0x345cdd),ice:shade(0,0x93bcff),navy:shade(11,0x172571),pink:shade(5),
    blush:shade(0,0xff9bda),mint:shade(0,0x39dcba),green:shade(4),jade:shade(0,0x10a976),gold:shade(0,0xffcf7b),
    light:shade(15),porcelain:shade(10),leaf:shade(0,0x1c8653),vessel:shade(14),
    land:shade(8),lawn:shade(8,0xffffff,{LAWN:1}),soil:shade(9),decor:shade(7),
    shade:shade(13),ink:shade(12),lavender:shade(0,0xaa90f6)};
}

/* 接觸陰影與微光採用流壤的雙側深度取樣，讓交錯的花葉和曲面仍能分辨。 */
export function optics(renderer){
  const film=new T.WebGLRenderTarget(2,2);
  film.depthTexture=new T.DepthTexture(2,2);
  const screen=new T.Scene(), eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const finish=new T.ShaderMaterial({depthTest:false,depthWrite:false,
    uniforms:{image:{value:film.texture},depthMap:{value:film.depthTexture},pixel:{value:new T.Vector2(1,1)}},
    vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 st;
      uniform sampler2D image,depthMap;uniform vec2 pixel;
      float z(vec2 t){return .055/(1.-texture2D(depthMap,t).r*(1.-.055/105.));}
      void main(){
        vec3 c=texture2D(image,st).rgb; float d=z(st);
        if(d<50.){
          float ao=0.;vec2 dir=vec2(.47,.88266);
          vec3 bloom=vec3(0.);
          for(int i=0;i<10;i++){
            dir=mat2(.737,-.676,.676,.737)*dir;
            float r=1.2+float(i*i)*.22; vec2 off=dir*pixel*r;
            float f=d*pixel.y*r*.56;
            vec2 v=vec2(d-z(st+off),d-z(st-off))/f;
            vec2 h=v/sqrt(1.+v*v); h*=1.-smoothstep(vec2(.025),vec2(.48),abs(v)*f);
            ao+=max(0.,(h.x+h.y-.155))*smoothstep(0.,.24,max(h.x,h.y))/(1.+.018*min(abs(v.x),abs(v.y)));
            vec3 tap=texture2D(image,st+dir*pixel*(2.+float(i)*1.04)).rgb;
            bloom+=tap*smoothstep(.78,1.,dot(tap,vec3(.24,.64,.12)));
          }
          c*=exp(-vec3(.055,.052,.036)*ao);c+=bloom*.006;
        }
        vec2 b=pixel*.65;
        vec3 nearC=.25*(texture2D(image,st+b).rgb+texture2D(image,st-b).rgb+texture2D(image,st+vec2(b.x,-b.y)).rgb+texture2D(image,st+vec2(-b.x,b.y)).rgb);
        gl_FragColor=vec4(mix(c,nearC,.13),1.);
      }`});
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),finish));
  return (scene,camera)=>{
    const w=renderer.domElement.width,h=renderer.domElement.height;
    if(film.width!==w||film.height!==h){film.setSize(w,h);finish.uniforms.pixel.value.set(1/w,1/h)}
    renderer.setRenderTarget(film);renderer.render(scene,camera);
    renderer.setRenderTarget(null);renderer.render(screen,eye);
  };
}
