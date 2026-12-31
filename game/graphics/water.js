import {header} from './light.js'
export const waterVert=header+`
in vec3 position;
out vec3 loc;
out vec4 reflection;
uniform mat4 waterCamera;
void main(){
 // A logarithmically spaced grid avoids catastrophic depth cancellation
 // at the eye. The near shore has centimetre precision even with a 20 km horizon.
 vec2 x=position.xy;
 vec2 grid=sign(x)*(exp(abs(x)*11.08)-1.)*.336;
 loc=vec3(grid+cameraPosition.xy,0.);
 reflection=waterCamera*vec4(loc,1.);
 gl_Position=projectionMatrix*viewMatrix*vec4(loc,1.);
}
`
export const waterFrag=header+`
in vec3 loc;
in vec4 reflection;
out vec4 result;
uniform sampler2D reflected;
uniform float ripple, sheen, haveLake, paddle;
uniform vec3 oarTip;
float wake(vec2 p,float speed){
 // The wave crests and the cut line rotate about the moving stern.
 p.x=abs(p.x);
 float d=abs(p.x-.634+min(0.,p.y-2.6)*.217);
 float aft=1.-smoothstep(1.,3.02,p.y);
 float fade=smoothstep(-15.,-2.9,p.y);
 float displacement=cloud(vec2(p.x*.716+tick*.0151,p.y*.322+tick*.067));
 float lines=pow(sat(1.-d*(1.6+.091*p.y)+.068),4.);
 float crest=smoothstep(.47,.84,.5+.5*cos(d*27.41+.641*tick+p.y*.36+displacement*3.63));
 return (lines+.061)*fade*aft*(.226+crest)*displacement*speed;
}
float lantern(vec2 pos,vec3 source,vec2 direction,float r){
 vec2 gap=source.xy-pos;
 float along=dot(gap,direction);
 float side=dot(gap,vec2(direction.y,-direction.x));
 return 1./(1.+r*side*side+along*along*.543)*smoothstep(-.216,.15,along+1.);
}
void main(){
 vec2 p=loc.xy;
 vec3 ray=loc-cameraPosition;
 float range=length(ray);
 vec3 d=normalize(ray);
 vec2 dir=normalize(ray.xy+vec2(.000001));
 float waving=mix(1.,.322,smoothstep(18.,180.,range));
 float lanes=cloud(mat2(.000409,.00029,-.000224,.000264)*p);
 float wind=cloud(mat2(.00148,-.00029,.00043,.00263)*p+vec2(tick*.00045,0.));
 vec2 n0=mat2(.291,-.084,.033,.681)*p+vec2(.113,.134)*cloud(p*.316)+vec2(.012,.063)*tick+wind*.177;
 vec2 n1=mat2(.15,.076,-.017,1.68)*p+tick*vec2(-.021,.154)-vec2(.196)*wind;
 float a=cloud(n0),b=cloud(n1);
 float c=cloud(p*vec2(.054,.124)-tick*vec2(.0034,.0211)+.126*vec2(b,a)+vec2(.33,.17)*wind);
 c=mix(c,lanes*.49+wind*.51,smoothstep(31.,184.,range));
 vec2 chop=vec2(a+.41*b-.672,b+.391*c-.684);
 vec2 dist=p-boatPose.xy;
 vec2 axis=vec2(cos(boatPose.w),sin(boatPose.w));
 vec2 boat=vec2(dot(dist,axis),dot(dist,vec2(-axis.y,axis.x)));
 float oval=length(boat*vec2(1.,.278));
 float distanceOar=length(oarTip.xy-p);
 float km=exp(-distanceOar*1.865)*(.5+.5*cos((distanceOar-tick*.982)*34.))*paddle;
 float foam=wake(boat,ripple)*.34+km*.615;
 float dy=length(dist)*17.816-tick*5.37;
 float crests=(sin(dy+chop.y*3.061)+.418)*.23*exp(-oval*1.631);
 float angle=sat(-d.z+.12*(chop.y+.33*chop.x)+crests*.31);
 vec3 surface=mix(vec3(.019,.057,.091),vec3(.097,.223,.269),.44+c*.402);
 vec2 tc=reflection.xy/max(.001,reflection.w)*.5+.5;
 vec2 displacement=vec2(chop.x*.018,chop.y*.028)*waving*sheen+vec2(0.,crests+km)*.023;
 vec3 reflectedLight=skyline(angle);
 if(haveLake>.5) {
   vec2 uv=clamp(tc+displacement,vec2(.003),vec2(.997));
   reflectedLight=texture(reflected,uv).rgb;
 }
 float fresnel=.163+.693*pow(1.-angle,5.14);
 vec3 col=mix(surface,reflectedLight,min(.964,fresnel));
 col*=.893+.109*c;
 col+=vec3(.096,.116,.121)*pow(sat(c+.243*chop.x+.118*chop.y),6.)*waving;
 float gc=lantern(p,bowLight,dir,29.)+lantern(p,stove,dir,31.)*.444*fire;
 float port=lantern(p,vec3(9.93,-42.8,3.76),dir,5.)+lantern(p,vec3(14.91,-43.12,3.76),dir,5.);
 col+=vec3(.594,.238,.042)*(gc*.455+port*.51)*smoothstep(.447,.895,b)*waving;
 // Clear teal plates with inset seams. Phase-locked to the lake, not the skiff.
 vec2 g=p*3.125;
 vec2 fw=fwidth(g);
 float close=(1.-smoothstep(12.,49.,range))*(1.-smoothstep(.11,.63,max(fw.x,fw.y)));
 if(close>.002) {
   float row=floor(g.y*.5);
   vec2 grid=vec2(g.x+2.*mod(row,2.),g.y);
   vec2 unitSize=vec2(4.,2.);
   vec2 local=fract(grid/unitSize);
   vec2 edges=min(local,1.-local)*unitSize;
   float h=fract(dot(floor(grid/unitSize),vec2(.326513,.29436)));
   float d=min(edges.x,edges.y);
   float aa=min(.09,.43*max(fw.x,fw.y));
   float seam=1.-smoothstep(.007,.031+aa,d);
   float lip=smoothstep(.018,.043+aa,d)*(1.-smoothstep(.045,.095+aa,d));
   vec2 uv=fract(g)-.5;
   float r=length(uv);
   float pin=(step(.76,h)*.67+.13)*(1.-smoothstep(.29,.321+aa,r));
   float bevel=(smoothstep(.183,.262,r)-smoothstep(.283,.309+aa,r))*(.847*uv.y-uv.x);
   vec3 sheen=vec3(.21,.334,.426)*(lip*.21+pin*(.399+bevel*1.136));
   col+=close*(sheen+vec3(.046,.087,.118)*(h-.32)-col*seam*.379);
 }
 col+=foam*vec3(.552,.702,.712);
 col*=mix(.382,1.,smoothstep(.59,1.35,oval));
 col+=vec3(.071,.098,.109)*(.662*lanes+.338*wind-.42)*smoothstep(31.,184.,range);
 col=aerial(col,loc,range);
 if(ink>.01) {
  float n=cloud(p*.0012);
  vec3 deep=vec3(.024,.076,.115)+n*vec3(.014,.047,.069);
  col=mix(col,deep,ink);
 }
 result=vec4(col,1.);
}
`
// Snow occupies a volume around the camera. A partial shelter covers the interior.
// No texture plates or screen-aligned rain loops are used for the lake crossing.
export const flakeVert=header+`
in vec3 position;
in vec3 seed;
uniform float pointScale,lightSnow;
out vec4 hue;
void main(){
 float r=mix(16.,48.,seed.z);
 vec3 wind=vec3(.238+.774*seed.y,.16, -(.649+seed.x*1.229))*tick*breeze;
 wind.z+=turnBack;
 vec3 p=mod(position*r-cameraPosition+wind+r*.5,r)-r*.5;
 p.x+=sin(tick*.688+seed.z*6.283+p.z*.63)*.441;
 p.y+=cos(tick*.811+seed.x*12.3+p.x*.192)*.37;
 vec3 world=cameraPosition+p;
 vec4 eye=viewMatrix*vec4(world,1.);
 float depth=-eye.z;
 float diffuse=smoothstep(0.,.782,depth);
 float blend=1.-smoothstep(.301,.5,length(p)/r);
 float inside=step(abs(world.x),6.682)*step(abs(world.y),5.41)*step(world.z,6.637);
 float alpha=(1.-inside)*diffuse*blend*step(.02,world.z)*mix(.161,.937,seed.y)*lightSnow;
 vec3 warm=vec3(1.,.658,.282);
 float glow=1.-smoothstep(0.,1.412,length(world-bowLight));
 hue=vec4(mix(vec3(.866,.934,.978),warm,glow),alpha);
 gl_PointSize=clamp((.0114+seed.x*seed.x*.0276)*pointScale/max(.205,depth),.734,17.);
 gl_Position=projectionMatrix*eye;
}
`
export const flakeFrag=`
precision highp float;
in vec4 hue;
out vec4 result;
void main(){
 float p=length((gl_PointCoord-.5)*vec2(2.1,1.936));
 result=vec4(hue.rgb,hue.a*(1.-smoothstep(.116,.976,p)));
}
`
export const glimmerVert=header+`
in vec3 position;
in vec2 form;
uniform float pointScale;
out vec4 glow;
void main(){
 vec4 eye=viewMatrix*vec4(position,1.);
 float d=max(.1,-eye.z);
 gl_Position=projectionMatrix*eye;
 gl_Position.z-=.000071;
 gl_PointSize=min(426.,max(14.,pointScale*form.x/d));
 float brightness=form.y*(.931+.058*sin(tick*2.38+position.x))*(1.-ink);
 glow=vec4(1.,.508,.178,brightness);
}
`
export const glimmerFrag=`
precision highp float;
in vec4 glow;
out vec4 result;
void main(){
 vec2 p=(gl_PointCoord-.5)*2.;
 float l=length(p);
 float a=exp(-6.3*l)*(1.-smoothstep(.47,1.,l));
 result=vec4(glow.rgb,glow.a*a);
}
`
export const vaporVert=header+`
in vec3 position;
uniform float pointScale;
out vec4 glow;
void main(){
 float lift=fract(position.x+tick*.368)*.886;
 float t=position.y*6.28+tick*1.531;
 vec3 p=vec3(-.188,.133,3.066);
 p+=vec3(.024+.057*cos(t*1.3)+.09*sin(lift*9.1),.09*sin(t)+lift*.069,1.)*lift;
 vec4 eye=viewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*eye;
 gl_PointSize=clamp(pointScale*(.078+.354*lift)/max(.1,-eye.z),.81,202.);
 glow=vec4(.995,.844,.708,(.092+.103*position.z)*(1.-smoothstep(.03,.814,lift))*(1.-ink));
}
`
