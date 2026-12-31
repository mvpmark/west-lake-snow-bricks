// The workbench has its own WASM instance. The same plate IDs drive picking,
// linework and placement. Its two lamps move with the viewer, so the tenons
// remain legible even when the hull is turned over.
#include "lamplight.h"
static V workshop(const Source&s,V w,V n,V rgb,float metal){
 if(carrying())return enamelNight(s,w,n,rgb,metal);
 float ao=.21f+.79f*sat(s.ao*(1.f/127.f));
 V view=(eye-w).unit(),ray=n*(2.f*sat(view.dot(n)))-view;
 V r={ray.dot(right),ray.dot(vertical),-ray.dot(forward)};
 float rim=pow4(1.f-sat(view.dot(n))),gloss=.47f+.62f*metal;
 float main=sat(n.dot(keyLight)),bounce=sat(.5f+.5f*n.z);
 float strip=sat(n.dot(forward*.685f+right*.577f+vertical*.448f));
 float cold=sat(n.dot(right)*.635f+n.dot(vertical)*.323f-n.dot(forward)*.682f);
 V ambient=blend({.294f,.199f,.184f},{.515f,.658f,.791f},bounce);
 V direct=V{.918f,.803f,.685f}*main+V{.379f,.584f,.722f}*strip+V{.129f,.171f,.232f}*cold;
 float speed=s.power*(4.3f/255.f);
 // Broad overhead silk, two narrow stripboxes and a low bounce card.
 auto lobe=[](float a){return pow4(pow4(sq(sat(a))));};
 float soft=pow4(pow4(sat(ray.dot(keyLight))));
 float hot=lobe((r.x*.766f+r.y*.447f+r.z*.468f));
 float line=step((r.x-.83f)*7.f)*step((.61f-ab(r.y-.17f))*4.42f);
 float top=sq(step((r.y-.698f)*4.36f))*sat(.951f-r.z);
 float edge=step((.126f-ab(r.z+.22f))*10.f)*sat(r.y+.26f);
 V sheen=V{.817f,.931f,1.f}*(.137f*top+.342f*line+.255f*hot+.221f*edge)
  +V{1.f,.878f,.651f}*(.344f*soft+.212f*sq(soft));
 sheen+=blend({.109f,.09f,.084f},{.263f,.327f,.384f},bounce)*rim;
 V colour=rgb*rgb*((ambient+direct)*ao+ivory*speed)+sheen*(gloss*(.057f+.943f*ao));
 if(id==chosen)colour=colour*.89f+V{.478f,.218f,.026f}*(.29f+.67f*rim);
 return film(colour*.84f);
}
EX(studio) void studio(u32*tags,u32 selected){
 // The clapper and the beads can be a few millimetres across in isolation.
 near=mx(u[17],.00085f);
 numbers=tags;chosen=selected;
 keyLight=(right*(-.539f)+vertical*.623f-forward*.495f+zenith*.45f).unit();
 for(int i=0;i<W*H;i++){numbers[i]=0;rgbaBuffer[i]=0;}
}
// Preserve the picking IDs of the hidden assembly, clear depth and make
// the outer form a translucent drawing. The selected brick is drawn again
// at its actual depth, even when naturally obscured by a later course.
EX(ghost) void ghost(int porcelain,int line){
 int s=line*W;
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  int i=x+y*W;
  u32 item=numbers[i];
  if(!item)continue;
  V src=channels(rgbaBuffer[i]);
  float shade=sat(src.dot({.00112f,.00223f,.00064f}));
  int edge=0;
  if(x>=line&&y>=line&&x<W-line&&y<H-line){
    if(!numbers[i-line]||!numbers[i+line]||!numbers[i-s]||!numbers[i+s])edge=2;
    else if(numbers[i-line]!=item||numbers[i-s]!=item)edge=1;
  }
  V dark=V{20,61,82}+V{47,67,81}*shade,pale=V{113,162,181}+V{112,87,74}*shade;
  V ink=porcelain?dark:pale;
  u32 alpha=edge==2?197:edge==1?99:porcelain?51:45;
  rgbaBuffer[i]=(rgba(ink)&0x00ffffffu)|(alpha<<24);
  depth[i]=0.f;
 }
}
static V xMap,yMap,zMap,origin;
static int span;
static float *mapZ;
static float scaleZ;
static void shadows(const Draw *draw,int n,float *pixels,int size){
 mapZ=pixels;span=size;
 origin=vec(u+24);
 scaleZ=size/(2.22f*u[27]);
 zMap=keyLight*scaleZ;
 xMap=vertical.cross(keyLight).unit()*scaleZ;
 yMap=keyLight.cross(xMap);
 float*save=depth;
 int old=W,high=H;
 depth=mapZ;W=H=size;
 for(int i=0;i<W*H;i++)depth[i]=-100000.f;
 casting=true;
 auto projectToLamp=[&](const Draw&d,u32 i)->Corner&{
  Corner &v=cache[i];
  if(v.stamp!=epoch){
   v.stamp=epoch;
   V p=transform(d.m,d.src[i].pos)-origin;
   v.p=Point{p.dot(xMap)+size*.5f,p.dot(yMap)+size*.5f,p.dot(zMap),{0,0,0}};
  }
  return v;
 };
 for(int k=0;k<n;k++){
  const Draw&d=draw[k];
  ++epoch;
  for(int j=0;j<d.count;j+=3){
   const u32 *idx=d.indices+j;
   auto &a=projectToLamp(d,idx[0]),&b=projectToLamp(d,idx[1]),&c=projectToLamp(d,idx[2]);
   triangle(a.p,b.p,c.p);
  }
 }
 casting=false;depth=save;W=old;H=high;
}
HOT float cover(V p){
 // Small kernel for contact, broader for the shadow of a high part.
 float fx=p.dot(xMap)+span*.5f,fy=p.dot(yMap)+span*.5f,zz=p.dot(zMap);
 if(fx<6.f||fy<6.f||fx>=span-6||fy>=span-6)return 0.f;
 int j=int(fx)+span*int(fy);
 float dz=mapZ[j]-zz;
 float a=step((dz-1.47f)*.31f);
 float gap=1.f+3.f*sat(dz*.022f);
 float f=a*2.f;
 const float taps[][2]={{-.98f,-.46f},{.421f,.703f},{-.21f,.521f},{.52f,-.71f},{-.75f,.41f},{.92f,.06f},{-.324f,-.812f},{.193f,-.188f}};
 for(int t=0;t<8;t++){
  int ix=int(fx+gap*taps[t][0]),iy=int(fy+gap*taps[t][1]);
  f+=step((mapZ[ix+iy*span]-zz-gap*1.18f-.61f)*.341f);
 }
 return f*.1f;
}
EX(printModel) void printModel(const Draw*draw,int total,float*shadow,int size,int line){
 const bool lit=carrying();
 if(size){
  if(lit)castSheet(draw,total,shadow,size,false);
  else shadows(draw,total,shadow,size);
 }
 V cam=eye-vec(u+24);
 float floor=u[28]-eye.z,k=u[30];
 int s=W*line;
 for(int y=0;y<H;y++){
  V r=forward+dirY*(y+.5f-halfH);
  for(int x=0;x<W;x++){
   int i=x+y*W;
   V ray=r+dirX*(x+.5f-halfW);
   if(chosen&&x>=line&&y>=line&&x<W-line&&y<H-line&&numbers[i]==chosen&&
    (numbers[i-line]!=chosen||numbers[i+line]!=chosen||numbers[i-s]!=chosen||numbers[i+s]!=chosen)){
     rgbaBuffer[i]=rgba({255.f,222.f,135.f});continue;
   }
   float d=depth[i];
   if(d>0){
    if(size){
     float f=lit?occluded(eye+ray/d-flamePoint()):cover(cam+ray/d);
     if(f>.01f)rgbaBuffer[i]=rgba(channels(rgbaBuffer[i])*blend(ivory,lit?V{.494f,.660f,.819f}:V{.646f,.72f,.801f},f));
    }
   }else if(ray.z<-.005f&&floor<0&&k>0.f){
    V p=cam+ray*(floor/ray.z);
    float q=sq((p.x-u[31])*u[32])+sq((p.y-u[33])*u[34]);
    if(q>7.f)continue;
    float a=atten(q*1.95f)*.37f;
    if(size)a+=(lit?occluded(p+vec(u+24)-flamePoint()):cover(p))*.316f*(1.f-step(.181f*q));
    // Fade the contact shadow before the canvas edge, including when panned.
    float fade=step(mn(mn(x,WX-x),mn(y,HY-y))*11.f/mn(W,H));
    rgbaBuffer[i]=(u32(sat(a*k*fade)*255.f)<<24)|0x00170e05;
   }
  }
 }
}
