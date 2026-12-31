// All camera and light math in this renderer uses the same Z-up frame as Blender.
// The output of each material is film-graded display RGB.
export const header=`
precision highp float;
precision highp int;
precision highp sampler2D;
uniform vec3 cameraPosition;
uniform mat4 viewMatrix,projectionMatrix,modelMatrix;
uniform float tick, white, fog, ink, fire, mirror, turnBack, lean, breeze;
uniform vec4 boatPose;
uniform vec3 stove, bowLight, palmA, palmB, handA, handB, cupA, cupB, jaw;
uniform sampler2D grain;
float sat(float x){return clamp(x,0.,1.);}
float cloud(vec2 p){return texture(grain,p).r;}
vec3 dusk(){return mix(vec3(.3137,.451,.557),vec3(.929,.933,.923),white);}
vec3 skyline(float z){
  vec3 a=dusk(),b=mix(vec3(.051,.114,.212),vec3(.687,.789,.848),white);
  return mix(a,b,smoothstep(-.056,.86,z));
}
vec3 aerial(vec3 col,vec3 world,float range){
  float n=cloud(world.xy*.0015-vec2(tick*.002,0.));
  float d=max(0.,range-4.)*fog*(.902+n*.226);
  float cover=1.-exp(-d);
  float drift=exp(-abs(world.z-1.674)*.208);
  float layer=drift*n*smoothstep(20.,227.,range)*.206;
  vec3 air=skyline((world.z-cameraPosition.z)/max(.25,range))*(.949+.062*n);
  return mix(col,air,sat(cover+layer));
}
vec3 printTone(vec3 light){
  light=max(vec3(0),light);
  // Soft shoulders preserve fire details against the blue-black water.
  vec3 c=light*(1.36*light+.217)/(light*(1.34*light+.64)+.177);
  return sqrt(clamp(c,0.,1.));
}
vec3 oldInk(vec3 c,vec3 loc,float kind){
  float b=dot(c,vec3(.236,.663,.101));
  vec3 pigment=mix(vec3(.022,.065,.092),vec3(.304,.477,.482),b*b*.77+.173);
  float height=max(loc.z,0.);
  float line=smoothstep(.94,.994,cos(height*.491))*smoothstep(4.,43.,height);
  return pigment+vec3(.059,.089,.083)*line+.04*cloud(loc.xy*.005);
}
`
export const solidVert=header+`
in vec3 position;
in vec4 pigment, surface, gesture;
uniform float arm;
#ifdef CLUSTER
 in mat4 instanceMatrix;
#endif
out vec3 loc, norm;
out vec4 tint, response;
out vec3 detail;
void main(){
  #ifdef CLUSTER
   mat4 current=instanceMatrix;
  #else
   mat4 current=modelMatrix;
  #endif
  vec3 world=(current*vec4(position,1.)).xyz;
  // Vertices at the ferryman's fingers follow the actual sculling pin.
  if(arm>.5){
    vec3 move=arm<1.5?palmA:arm<2.5?palmB:arm<3.5?handA:arm<4.5?handB:arm<5.5?cupA:arm<6.5?cupB:jaw;
    world+=move*gesture.z;
  }
  if(gesture.y>.001) {
    float breath=tick*1.23+dot(world.xy,vec2(.31,.17));
    world.xy+=vec2(sin(breath*.79)*.138+.16,cos(breath*.643)*.041)*gesture.y*breeze;
    world.z+=sin(1.684*breath)*gesture.y*.033;
  }
  loc=world;
  detail=position;
  vec3 n=mat3(current)*surface.xyz;
  norm=length(n)>.002?normalize(n):vec3(0.);
  tint=vec4(pigment.rgb,pigment.a*255.);
  response=vec4(surface.w,gesture.x*6.,gesture.w,gesture.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`
export const solidFrag=header+`
in vec3 loc, norm,detail;
in vec4 tint,response;
uniform sampler2D shade;
uniform float area;
uniform vec4 lamps[9];
out vec4 result;
const vec3 moon=vec3(-.458,.594,.662);
vec3 glow(vec3 n,vec3 d,float heat,float q){
  float r=dot(d,d);
  float x=sat(dot(n,d)*inversesqrt(r+.0005));
  return vec3(1.,.403,.119)*heat*(.129+x*.987)/(r+q);
}
void main(){
  if(mirror>.5&&loc.z<.004)discard;
  vec3 e=cameraPosition-loc;
  float range=max(length(e),.01);
  e/=range;
  vec3 flatN=cross(dFdx(loc),dFdy(loc));
  vec3 n=length(norm)>.46?normalize(norm):normalize(flatN+vec3(0.,0.,1.e-14));
  if(dot(e,n)<0.)n=-n;
  int m=int(floor(tint.a+.5));
  float ao=response.x,lit=response.z,ember=response.y;
  bool snow=m==2;
  bool face=m==8;
  float close=1.-smoothstep(7.,64.,range);
  float fibre=.49;
  float glaze=m==4?.91:m==10?.85:m==3?.787:m==9?.082:m==11?.069:m==0?.443:m==8?.648:.573;
  vec3 rgb=tint.rgb;
  if(close>.005) {
    vec2 point=detail.xy+detail.z*vec2(.79,1.32);
    if(m==1||m==3)point=vec2(detail.x+detail.y*.246,detail.z*.21+detail.y*.087);
    fibre=cloud(point*(m==1?2.41:snow?3.681:.794));
    float f=(fibre-.5)*close;
    rgb*=1.+f*(m==11?.106:.019);
  }
  if(area>1.5&&area<2.5 && loc.z>.4 && loc.z<2.562){
    vec2 uv=(loc.xy+vec2(46.,58.))*.01;
    vec2 mask=texture(shade,uv).rg;
    if(abs(n.z)>.31){
      ao*=mix(.482,1.035,mask.x);
      lit*=mask.y;
    }
  }
  float up=n.z*.5+.5;
  float nd=sat(dot(n,moon));
  float softness=face?.594:.364;
  float wet=glaze*.082;
  float roofShade=1.-.391*(1.-smoothstep(4.46,6.291,abs(loc.x)))*(1.-smoothstep(3.82,4.96,abs(loc.y)))*(1.-step(6.26,loc.z));
  float occlusion=mix(softness,1.05,ao);
  vec3 sky=mix(vec3(.046,.061,.088),vec3(.153,.241,.361),up);
  if(face)sky+=vec3(.061,.03,.018);
  sky=mix(sky,sky*1.47+vec3(.146,.16,.176),white*.877);
  vec3 light=(sky*occlusion*roofShade+vec3(.255,.364,.512)*nd*mix(.07,1.,lit))*(1.-wet);
  light*=.992+.113*white;
  // Two broad studio cards, a blue rim at the horizon and a tighter moon
  // reflection. All are evaluated with the reflected eye vector.
  vec3 v=reflect(-e,n);
  float nv=sat(dot(e,n));
  float edge=pow(1.-nv,4.);
  float sharp=mix(21.,101.,glaze);
  float spot=pow(sat(dot(v,moon)),sharp);
  float card=pow(sat(dot(v,vec3(-.766,-.396,.506))),32.)
    +pow(sat(dot(v,vec3(.619,-.524,.584))),64.)*.88;
  float rim=pow(sat(1.-abs(v.z-.287)*2.367),3.);
  vec3 spec=(vec3(.554,.783,.976)*spot*(lit+.15)
     +vec3(.389,.587,.814)*card*.587
     +vec3(.157,.227,.297)*rim*(.43+.57*edge)
     +sky*(.027+edge*.78))*glaze*(.291+.708*ao);
  float focus=pow(sat(dot(v,normalize(vec3(-.621,-.692,.444)))),88.);
  spec+=(vec3(.128,.164,.2)*focus*glaze);
  if(face)spec*=.73;
  if(area>2.5&&area<3.5){
    vec3 lamp=bowLight-loc, coal=stove-loc;
    vec3 L=glow(n,lamp,.392,.069)+glow(n,coal,.318*fire,.084)*vec3(1.,.747,.53);
    L+=glow(n,boatPose.xyz-vec3(sin(boatPose.w)*(-1.18),cos(boatPose.w)*1.18,-1.392)-loc,.104,.455);
    light+=L*(.793+.226*ao);
    float warmFocus=pow(sat(dot(v,normalize(lamp))),44.)/(.292+dot(lamp,lamp))
      +fire*pow(sat(dot(v,normalize(coal))),32.)/(.168+dot(coal,coal));
    spec+=L*(glaze*.017+float(face)*.012)+glaze*vec3(.627,.252,.063)*warmFocus;
  } else if(area>.52&&area<4.51){
    vec3 L=vec3(0);
    if(abs(loc.x)<3.6 && abs(loc.y)<3.49 && loc.z<5.) {
      L+=glow(n,vec3(-.215,.236,2.898)-loc,.38,.102);
      L+=glow(n,vec3(.368,.25,2.888)-loc,.34,.106);
      L+=glow(n,vec3(.01,-.091,3.338)-loc,.24,.091);
      if(face)L*=1.084;
      vec3 d=vec3(.083,.139,2.921)-loc;
      spec+=glaze*vec3(.48,.206,.069)*pow(sat(dot(v,normalize(d))),36.)/(.376+dot(d,d));
    }
    for(int i=0;i<9;i++){
     vec3 to=lamps[i].xyz-loc;
     if(dot(to,to)<38.){
      L+=glow(n,to,lamps[i].w,.24);
      spec+=glaze*vec3(.564,.244,.119)*pow(sat(dot(v,normalize(to))),39.)*lamps[i].w/(.687+dot(to,to));
     }
    }
    L*=.932+.03*sin(tick*2.397);
    light+=L*(.372+.61*ao);
    spec+=L*(glaze*.016+float(face)*.006);
  }
  // Printed ink stays deep even at the grazing edge of a circular part.
  vec3 unlit=rgb*rgb;
  vec3 energy=unlit*(light+ember*(1.235+.033*sin(tick*3.49)));
  vec3 c=printTone(energy+spec);
  if(ember>.7)c=mix(c,vec3(1.,.828,.507)*min(vec3(1.12),rgb*1.386),.22);
  if(area<.57&&range>280.) {
    vec3 mountains=mix(vec3(.251,.333,.36),vec3(.556,.663,.712),sat(loc.z*.0038+.176*dot(n,moon)));
    if(m==11)c=mix(c,mountains,.559);
  }
  if(ink<.99)c=aerial(c,loc,range);
  if(ink>.01)c=mix(c,oldInk(c,loc,tint.a),ink);
  result=vec4(c,1.);
}
`
export const skyVert=header+`
in vec3 position;
out vec3 ray;
void main(){
 ray=position;
 gl_Position=(projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.)).xyww;
}
`
export const skyFrag=header+`
in vec3 ray;
out vec4 result;
void main(){
 vec3 d=normalize(ray);
 d.z=abs(d.z);
 vec2 p=d.xy/max(.08,d.z+.153);
 float v=cloud(p*.076+tick*vec2(.00051,.00019));
 float cloudlet=cloud(p*vec2(.148,.176)-tick*.0017);
 float moonlight=pow(sat(dot(d,normalize(vec3(-.448,.859,.343)))),7.);
 float cover=mix(v,cloudlet,.29);
 vec3 s=skyline(d.z)+(.492-cover)*smoothstep(.01,.434,d.z)*.213;
 s+=vec3(.161,.164,.136)*moonlight*(1.159-cover*.471);
 s=mix(s,vec3(.04,.089,.118),ink);
 result=vec4(s,1.);
}
`
