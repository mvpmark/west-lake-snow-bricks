// A tiny Z-buffer renderer for browsers without hardware 3D acceleration.
// It shares the exact mesh buffers, camera, lights, occlusion and articulated poses.
// Build with Zig or a WebAssembly-capable clang. No libc, SIMD or worker requirement.
typedef unsigned int u32;
typedef unsigned char u8;
typedef signed char i8;
#define EX(name) extern "C" __attribute__((export_name(#name)))
#define HOT inline __attribute__((always_inline))
extern "C" void* memset(void* dst,int c,__SIZE_TYPE__ count){
 auto d=(u8*)dst;for(__SIZE_TYPE__ j=0;j<count;j++)d[j]=(u8)c;return dst;
}
extern "C" void* memcpy(void* dst,const void* src,__SIZE_TYPE__ count){
 auto d=(u8*)dst;auto s=(const u8*)src;for(__SIZE_TYPE__ j=0;j<count;j++)d[j]=s[j];return dst;
}
extern unsigned char __heap_base;
EX(offset) u32 offset(){return (u32)&__heap_base;}
HOT float mn(float a,float b){return a<b?a:b;}
HOT float mx(float a,float b){return a>b?a:b;}
HOT float sat(float a){return mn(1.f,mx(0.f,a));}
HOT float ab(float v){return __builtin_fabsf(v);}
HOT int bound(int v,int max){return v<0?0:v>=max?max-1:v;}
HOT float sq(float x){return x*x;}
HOT float pow4(float x){return sq(sq(x));}
HOT float sqrtf(float x){return __builtin_sqrtf(x);}
HOT float inv(float f){return 1.f/sqrtf(f+1.e-15f);}
HOT float sat8(float x){return mn(255.f,mx(0.f,x));}
HOT float frac(float p){return p-__builtin_floorf(p);}
HOT float wave(float a){
 float t=frac(a*.159154943f+.5f)*2.f-1.f;
 float u=t*(4.f-4.f*ab(t));
 return u*(.775f+.225f*ab(u));
}
HOT float mix(float a,float b,float t){return a+(b-a)*t;}
HOT float step(float x){x=sat(x);return x*x*(3.f-2.f*x);}
HOT float atten(float x){return 1.f/(1.f+x*(1.f+x*(.494f+.192f*x)));}
struct V {
 float x,y,z;
 HOT V operator +(const V &b)const{return {x+b.x,y+b.y,z+b.z};}
 HOT V operator -(const V &b)const{return {x-b.x,y-b.y,z-b.z};}
 HOT V operator *(const V &b)const{return {x*b.x,y*b.y,z*b.z};}
 HOT V operator *(float k)const{return {x*k,y*k,z*k};}
 HOT V operator /(float k)const{return (*this)*(1.f/k);}
 HOT V &operator +=(const V &v){x+=v.x;y+=v.y;z+=v.z;return *this;}
 HOT V cross(const V &q)const{return {y*q.z-z*q.y,z*q.x-x*q.z,x*q.y-y*q.x};}
 HOT float dot(const V &q)const{return x*q.x+y*q.y+z*q.z;}
 HOT float norm2()const{return dot(*this);}
 HOT V unit()const{return (*this)*inv(norm2());}
};
constexpr V zenith={0,0,1};
constexpr V moon={-.46f,.591f,.662f};
constexpr V gold={1.f,.383f,.105f};
constexpr V fireGold={1.f,.292f,.054f};
constexpr V ivory={1.f,1.f,1.f};
HOT V vec(const float*p){return {p[0],p[1],p[2]};}
HOT V blend(V a,V b,float t){return a+(b-a)*t;}
HOT u32 rgba(V q){return 0xff000000u|(u32)sat8(q.x)|((u32)sat8(q.y)<<8)|((u32)sat8(q.z)<<16);}
HOT V channels(u32 c){return {float(c&255),float((c>>8)&255),float((c>>16)&255)};}
struct Source {
 V pos;
 i8 nx,ny,nz;
 u8 ao,r,g,b,kind,power,wind,hand,shadow;
};
static_assert(sizeof(Source)==24);
struct Point {
 float x,y,z; // projected coordinates in pixels, then reciprocal eye-space depth
 V color;
};
struct Corner {
 V eye;V world;
 Point p;
 u32 mask;u32 stamp;
};
struct Draw {
 float m[16];
 int ar, arm;
 const Source *src;
 const u32 *indices;
 int count;
};
static_assert(sizeof(Draw)==84);
static Corner cache[150000];
static u32 epoch=0;
static int W,H,WX,HY,refW,refH;
static float halfW,halfH,focal,near,clockT,cloudiness,density,ink,snow,breeze;
static u32 *rgbaBuffer;
static const u32 *mirrorBuffer;
static float *depth;
static const u8 *noise,*field;
static const Source *snowSheet;
static V snowNormal;
static bool bounce,casting;
static u32 *numbers,id,chosen;
static V keyLight;
static V eye,right,vertical,forward,sky,baseSky,ash,lantern,stern,palm[7],boat,tiller;
static const float *u;
static V dirX,dirY;
static float sqFire;
static float sineA,cosA;
static V lamp[9];static float strength[9];
static V transfer[4096];
static float tone[4096];
EX(init) void init(){
 for(int i=0;i<4096;i++){
  float e=i*.001953125f;
  tone[i]=255.f*sqrtf(sat(e*(1.36f*e+.217f)/(e*(1.34f*e+.64f)+.177f)));
  V q=channels((i*82972811u+26419561u)^((i*293u)<<13));transfer[i]=q*(1.f/255.f);
 }
}
HOT V film(V t){
 return {tone[bound(int(t.x*512.f),4096)],tone[bound(int(t.y*512.f),4096)],tone[bound(int(t.z*512.f),4096)]};
}
HOT float tex(float x,float y){
 return noise[(((int)y&255)<<8)|((int)x&255)]*(1.f/255.f);
}
HOT float noise2(float x,float y){
 float xx=__builtin_floorf(x),yy=__builtin_floorf(y);
 int a=(int)xx&255,b=(int)yy&255,c=(a+1)&255,d=(b+1)&255;
 return mix(mix(noise[a+256*b],noise[c+256*b],x-xx),mix(noise[a+256*d],noise[c+256*d],x-xx),y-yy)*(1.f/255.f);
}
HOT V camera(V loc){
 V d=loc-eye;
 return {d.dot(right)*focal,d.dot(vertical)*(-focal),d.dot(forward)};
}
HOT Point project(V q,V color){
 float z=1.f/q.z;
 return {halfW+q.x*z,halfH+q.y*z,z,color};
}
HOT V rotate(const float*m,V v){return vec(m)*v.x+vec(m+4)*v.y+vec(m+8)*v.z;}
HOT V transform(const float*m,V v){return rotate(m,v)+vec(m+12);}
EX(frame) void frame(int w,int h,u32 *output,float *zbuffer,const float *config,const u8 *grain,const u8 *atlas,const u32 *reflected,int rw,int rh){
 numbers=nullptr;
 W=w;H=h;WX=w-1;HY=h-1;halfW=w*.5f;halfH=h*.5f;rgbaBuffer=output;depth=zbuffer;
 mirrorBuffer=reflected;refW=rw;refH=rh;
 u=config;right=vec(u);vertical=vec(u+4);forward=vec(u+8)*(-1);eye=vec(u+12);
 focal=u[16];near=mx(u[17],.036f);clockT=u[19];
 cloudiness=u[20];density=u[21];ink=u[22];bounce=u[23]>.5f;boat=vec(u+24);
 ash=vec(u+28);sqFire=u[31];lantern=vec(u+32);palm[0]=vec(u+36);palm[1]=vec(u+40);tiller=vec(u+44);
 for(int i=0;i<5;i++)palm[2+i]=vec(u+108+4*i);
 for(int i=0;i<9;i++){lamp[i]=vec(u+48+4*i);strength[i]=u[51+4*i];}
 snow=u[84];breeze=u[86];sineA=u[104];cosA=u[105];
 dirX=right/focal;dirY=vertical*(-1.f/focal);
 stern=boat+V{1.18f*sineA,-1.18f*cosA,1.41f};
 noise=grain;field=atlas;
 sky=blend({80,115,142},{235,239,237},cloudiness);
 baseSky=blend({13,29,54},{164,192,211},cloudiness);
 for(int i=0;i<w*h;i++)zbuffer[i]=0.f;
}
static V workshop(const Source&,V,V,V,float);
HOT float beam(V n,V d,float energy,float k){
 float d2=d.norm2();
 return energy*(.129f+sat(n.dot(d)*inv(d2+.0005f)))/(d2+k);
}
HOT V colour(const Source &s,V w,V n,int group,float range){
 float ao=s.ao*(1.f/127.f),sun=s.shadow*(1.f/255.f);
 if(group==2&&w.z>.4f&&w.z<2.55f&&ab(n.z)>.31f){
  float u=mn(634.999f,mx(0.f,(w.x+46.f)*6.36f-.5f)),v=mn(634.999f,mx(0.f,(w.y+58.f)*6.36f-.5f));
  int x=(int)u,y=(int)v;
  auto stencil=[&](int channel){
   const u8 *t=field+(x+636*y)*2+channel;
   return mix(mix(t[0],t[2],u-x),mix(t[1272],t[1274],u-x),v-y);
  };
  ao*=.465f+stencil(0)*(.574f/255.f);
  sun*=stencil(1)*(1.f/255.f);
 }
 if(n.dot(eye-w)<0)n=n*(-1.f);
 V rgb={s.r*(1.f/255.f),s.g*(1.f/255.f),s.b*(1.f/255.f)};
 const bool face=s.kind==8;
 float metal=s.kind==4?.911f:s.kind==10?.85f:s.kind==3?.787f:s.kind==9?.082f:s.kind==11?.069f:s.kind==0?.443f:face?.648f:.573f;
 if(group==6)return workshop(s,w,n,rgb,metal);
 float occ=mix(face?.58f:.367f,1.031f,ao);
 if(ab(w.x)<6.31f&&ab(w.y)<5.f&&w.z<6.275f)occ*=.655f;
 V hemi=blend({.045f,.064f,.091f},{.156f,.249f,.37f},.5f+.5f*n.z);
 if(face)hemi+=V{.061f,.03f,.018f};
 hemi=hemi*(1.f+.43f*cloudiness)+V{.131f,.158f,.173f}*cloudiness;
 V diffuse=hemi*occ+V{.264f,.354f,.506f}*(sat(n.dot(moon))*(.078f+.922f*sun));
 diffuse=diffuse*(.992f+.113f*cloudiness);
 V glint=hemi*(metal*.022f);
 V e0=(eye-w)*inv((eye-w).norm2());
 V ray=n*(2.f*sat(e0.dot(n)))-e0;
 // Grazing strip lights reflected in the ABS moulding. Blend out with
 // distance so one-pixel glints cannot shimmer on the far shoreline.
 float gloss=(range<132.f&&group>0&&ink<.82f)?metal*(.29f+.711f*ao):0.f;
 auto shine=[](float x){return pow4(pow4(sq(sat(x))));};
 if(gloss){
  float rim=pow4(1.f-sat(n.dot(e0)));
  float skyLine=pow4(sat(1.f-ab(ray.z-.287f)*2.3f));
  float faceLight=shine(ray.dot(V{-.766f,-.396f,.506f}));
  float sideLight=shine(ray.dot(V{.619f,-.524f,.584f}));
  float spot=shine(ray.dot(moon));
  glint+=(hemi*(rim*.606f)+V{.15f,.21f,.26f}*(skyLine*(.461f+.455f*rim))
   +V{.41f,.61f,.813f}*(.431f*(faceLight+.874f*sq(sideLight))+sq(spot)*(.107f+sun)))*(gloss*(face?.66f:1.f));
 }
 float heat=0;
 const V wineA={-.215f,.236f,2.898f},wineB={.368f,.25f,2.888f};
 if(group==3){
  V light=gold*(beam(n,lantern-w,.391f,.069f)+beam(n,stern-w,.134f,.47f));
  light+=fireGold*beam(n,ash-w,.317f*sqFire,.084f);
  diffuse+=light*(.793f+.221f*ao);
  glint+=light*(metal*.016f+(face?.012f:0.f));
  if(gloss&&range<15.f){
   V d=lantern-w,c=ash-w;
   glint+=gold*(gloss*.644f*(shine(ray.dot(d.unit()))/(d.norm2()+.292f)
      +sqFire*shine(ray.dot(c.unit()))/(c.norm2()+.161f)));
  }
 }else if(group>0&&group<5){
  if(ab(w.x)<3.6f&&ab(w.y)<3.49f&&w.z<5.f){
   heat+=beam(n,wineA-w,.373f,.112f);
   heat+=beam(n,wineB-w,.359f,.119f);
   heat+=beam(n,V{.01f,-.091f,3.338f}-w,.26f,.159f);
   if(face)heat*=1.103f;
   if(gloss){V d=V{.083f,.139f,2.921f}-w;glint+=gold*(gloss*.456f*shine(ray.dot(d.unit()))/(d.norm2()+.387f));}
  }
  if(range<194.f){
   for(int j=0;j<9;j++){
    V d=lamp[j]-w;
    if(d.norm2()<35.f){
     heat+=beam(n,d,strength[j],.246f);
     if(gloss&&range<19.f)glint+=gold*(gloss*.57f*strength[j]*shine(ray.dot(d.unit()))/(d.norm2()+.681f));
    }
   }
  }
  V light=gold*heat;
  diffuse+=light*(.35f+.61f*ao);
  glint+=light*(metal*.016f+(face?.01f:0.f));
 }
 float e=s.power*(7.41f/255.f);
 V c=film(rgb*rgb*(diffuse*(1.f-metal*.082f)+ivory*e)+glint);
 if(e>.65f)c=blend(c,rgb*V{294,256,168},.272f);
 if(group==0&&s.kind==11)c=blend(c,blend({62,82,97},{144,167,183},sat(w.z*.0039f+.165f*n.dot(moon))),.51f);
 if(ink>.01f){
  float b=(c.x*.234f+c.y*.661f+c.z*.105f)*(1.f/255.f);
  V k=blend({4,16,24},{81,128,124},b*b*.86f+.139f);
  if(w.z>17.f)k+=V{12,16,15}*step((frac(w.z*.078f)-.8f)*5.f);
  c=blend(c,k,ink);
 }
 float opacity=1.f-atten(density*mx(0.f,range-4.f));
 if(range>4.f&&ink<.99f)c=blend(c,sky,opacity*(1.f-ink));
 return c;
}

// Interpolate the lighting in short projected spans, never over the full
// triangles of the 87-metre island. Reconstruct ground positions from 1/Z.
static V powder(V ray,float iz){
 V w=eye+ray/iz;
 float range=sqrtf((w-eye).norm2());
 V color=colour(*snowSheet,w,snowNormal,2,range);
 if(!bounce&&range<154.f){
  float grain=noise2(w.x*4.82f,w.y*4.82f);
  if(range<26.f)grain=.61f*grain+.39f*noise2(w.x*67.84f,w.y*67.84f);
  color=color*(1.f+.145f*(grain-.5f));
 }
 return color;
}
#include "powder.h"
HOT void swap(Point&a,Point&b){Point t=a;a=b;b=t;}
HOT int ceiling(float v){return (int)__builtin_ceilf(v);}
static void triangle(Point a,Point b,Point c){
 if(a.y>b.y)swap(a,b);
 if(b.y>c.y)swap(b,c);
 if(a.y>b.y)swap(a,b);
 int first=(int)mx(0.f,__builtin_ceilf(a.y-.5f)),last=(int)mn(float(H),__builtin_ceilf(c.y-.5f));
 if(first>=last)return;
 float bh=b.y-a.y,ch=c.y-a.y;
 if(ch<.0001f)return;
 float bx=b.x-a.x,cx=c.x-a.x;
 float det=bx*ch-bh*cx;
 if(ab(det)<.001f)return;
 float invDet=1.f/det;
 float dx=(cx/ch),dz=((b.z-a.z)*ch-(c.z-a.z)*bh)*invDet;
 float za=(c.z-a.z)/ch;
 V cd=c.color-a.color,bd=b.color-a.color;
 bool smooth=ab(det)>3.f&&(cd.norm2()+bd.norm2()>5.f);
 V slopeX=(bd*ch-cd*bh)*invDet,slopeY=cd/ch;
 u32 base=rgba((a.color+b.color+c.color)*(1.f/3.f));
 for(int j=0;j<2;j++){
  Point l=j?b:a,r=j?c:b;
  if(r.y<=l.y)continue;
  int xstart=j?int(mx(first,__builtin_ceilf(b.y-.5f))):first;
  int stop=j?last:int(mn(last,__builtin_ceilf(b.y-.5f)));
  if(xstart>=stop)continue;
  float shortX=(r.x-l.x)/(r.y-l.y);
  for(int y=xstart;y<stop;y++){
   float v=y+.5f-a.y;
   float xA=a.x+dx*v,xB=l.x+shortX*(y+.5f-l.y);
   int x0=(int)mx(0.f,__builtin_ceilf(mn(xA,xB)-.5f));
   int x1=(int)mn(W,__builtin_ceilf(mx(xA,xB)-.5f));
   if(x0>=x1)continue;
   int idx=x0+W*y;
   float offsetX=x0+.5f-xA;
   float d=a.z+za*v+offsetX*dz;
   if(casting){
    for(int x=x0;x<x1;x++,idx++,d+=dz)depth[idx]=mx(depth[idx],d);
   }else if(snowSheet){
    drift(x0,x1,y,idx,d,dz);
   }else if(smooth){
    V col=a.color+slopeY*v+slopeX*offsetX;
    for(int x=x0;x<x1;x++,idx++,d+=dz,col+=slopeX){
     if(d>depth[idx]){depth[idx]=d;rgbaBuffer[idx]=rgba(col);if(numbers)numbers[idx]=id;}
    }
   }else{
    for(int x=x0;x<x1;x++,idx++,d+=dz)if(d>depth[idx]){depth[idx]=d;rgbaBuffer[idx]=base;if(numbers)numbers[idx]=id;}
   }
  }
 }
}
static Point clipPoint(const Corner &a,const Corner &b){
 float f=(near-a.eye.z)/(b.eye.z-a.eye.z);
 V v=blend(a.eye,b.eye,f);v.z=near;
 return project(v,blend(a.p.color,b.p.color,f));
}
static void clipped(const Corner&a,const Corner&b,const Corner&c){
 const Corner *v[4]={&a,&b,&c,&a};
 Point pt[5];int n=0;
 for(int i=0;i<3;i++){
  bool before=v[i]->eye.z>=near,after=v[i+1]->eye.z>=near;
  if(before)pt[n++]=v[i]->p;
  if(before!=after)pt[n++]=clipPoint(*v[i],*v[i+1]);
 }
 if(n>=3)triangle(pt[0],pt[1],pt[2]);
 if(n==4)triangle(pt[0],pt[2],pt[3]);
}
static void vertex(const Draw&draw,const Source&v,Corner&c){
 V w=transform(draw.m,v.pos);
 if(draw.arm&&v.hand)w+=palm[draw.arm-1]*(v.hand/255.f);
 if(v.wind){
  float t=clockT*1.23f+w.x*.31f+w.y*.17f;
  w+=V{.16f+.138f*wave(t*.79f),wave(t*.643f+1.57f)*.041f,wave(t*1.684f)*.033f}*(v.wind/255.f*breeze);
 }
 c.stamp=epoch;c.world=w;
 V q=camera(w);
 c.eye=q;c.p=project({q.x,q.y,mx(near,q.z)},{0,0,0});
 float maxX=halfW*q.z,maxY=halfH*q.z;
 c.mask=(q.z<near?1:0)|(q.x<-maxX?2:0)|(q.x>maxX?4:0)|(q.y<-maxY?8:0)|(q.y>maxY?16:0);
 if(bounce&&w.z<.001f)c.mask|=32;
 bool smooth=v.nx||v.ny||v.nz;
 c.p.color.x=smooth?-2.f:-1.f;
}
// Defer lighting until a triangle survives the viewport and subpixel tests.
HOT void shadePoint(const Draw&draw,const Source&v,Corner&c){
 if(c.p.color.x!=-2.f)return;
 V n=rotate(draw.m,V{float(v.nx),float(v.ny),float(v.nz)}).unit();
 c.p.color=colour(v,c.world,n,draw.ar&7,sqrtf((c.world-eye).norm2()));
}
// Reject hidden sub-stud triangles before evaluating the nine local lamps.
// The bounds include a margin for the scanline's float rounding.
HOT bool under(const Point &a,const Point &b,const Point &c){
 const float p=mn(a.x,mn(b.x,c.x)),q=mx(a.x,mx(b.x,c.x));
 if(q-p>22.f)return false;
 const float r=mn(a.y,mn(b.y,c.y)),s=mx(a.y,mx(b.y,c.y));
 if(s-r>22.f)return false;
 int x0=bound(ceiling(p-.503f),W),x1=bound(ceiling(q-.497f),W+1);
 int y0=bound(ceiling(r-.503f),H),y1=bound(ceiling(s-.497f),H+1);
 if((x1-x0)*(y1-y0)>84||x1<=x0||y1<=y0)return false;
 if(x1==x0+1&&y1==y0+1){
  const float x=x0+.5f,y=y0+.5f;
  float l=(b.x-a.x)*(y-a.y)-(x-a.x)*(b.y-a.y);
  float m=(c.x-b.x)*(y-b.y)-(x-b.x)*(c.y-b.y);
  float n=(a.x-c.x)*(y-c.y)-(x-c.x)*(a.y-c.y);
  if(mn(l,mn(m,n))<-.002f&&mx(l,mx(m,n))>.002f)return true;
 }
 const float d=mx(a.z,mx(b.z,c.z))*1.002f+.000001f;
 for(int y=y0;y<y1;y++){
  int k=y*W;
  for(int j=x0;j<x1;j++)if(depth[k+j]<d)return false;
 }
 return true;
}
static void raster(const Draw &draw,int first,int end){
 for(int j=first;j<end;j+=3){
  const u32 *index=draw.indices+j;
  auto &a=cache[index[0]],&b=cache[index[1]],&c=cache[index[2]];
  if(a.stamp!=epoch)vertex(draw,draw.src[index[0]],a);
  if(b.stamp!=epoch)vertex(draw,draw.src[index[1]],b);
  if(c.stamp!=epoch)vertex(draw,draw.src[index[2]],c);
  if(a.mask&b.mask&c.mask)continue;
  bool cut=((a.mask|b.mask|c.mask)&1)!=0;
  if(!cut){
   if((draw.ar&8)&&((b.p.x-a.p.x)*(c.p.y-a.p.y)>=(b.p.y-a.p.y)*(c.p.x-a.p.x)))continue;
   if(int(a.p.y+.5f)==int(b.p.y+.5f)&&int(a.p.y+.5f)==int(c.p.y+.5f))continue;
   if(int(a.p.x+.5f)==int(b.p.x+.5f)&&int(a.p.x+.5f)==int(c.p.x+.5f))continue;
  }
  snowSheet=nullptr;
  if((draw.ar&16)&&!bounce&&ink<.771f&&ab(a.world.z-b.world.z)<.0017f&&ab(a.world.z-c.world.z)<.0017f){
   snowSheet=draw.src+index[0];
   snowNormal=V{0,0,1};
   if(cut)clipped(a,b,c);else triangle(a.p,b.p,c.p);
   continue;
  }
  if((draw.ar&32)&&!cut&&under(a.p,b.p,c.p))continue;
  shadePoint(draw,draw.src[index[0]],a);
  shadePoint(draw,draw.src[index[1]],b);
  shadePoint(draw,draw.src[index[2]],c);
  if(a.p.color.x<0||b.p.color.x<0||c.p.color.x<0){
   V normal=(b.world-a.world).cross(c.world-a.world).unit();
   V center=(a.world+b.world+c.world)*(1.f/3.f);
   V col=colour(draw.src[index[0]],center,normal,draw.ar&7,sqrtf((center-eye).norm2()));
   Point A=a.p,B=b.p,C=c.p;
   if(A.color.x<0)A.color=col;
   if(B.color.x<0)B.color=col;
   if(C.color.x<0)C.color=col;
   if(!cut)triangle(A,B,C);
   else{Corner x=a,y=b,z=c;x.p=A;y.p=B;z.p=C;clipped(x,y,z);}
  }else if(!cut)triangle(a.p,b.p,c.p);
  else clipped(a,b,c);
 }
}
#include "visibility.h"
#include "workbench.h"
EX(meshes) void meshes(const Draw *draw,int n){for(int i=0;i<n;i++)object(draw[i]);if(rows)settle();}

HOT V mist(V d){
 float z=ab(d.z);
 float scale=20.f/(z+.157f);
 float n=tex(d.x*scale+clockT*.131f,d.y*scale);
 V c=blend(sky,baseSky,step((z+.065f)*1.128f));
 float a=pow4(sat(moon.dot(d)));
 c+=ivory*((n-.45f)*41.f*step(z*2.27f))+V{41,42,35}*sq(a);
 return blend(c,{8,23,32},ink);
}
HOT V reflected(V p,float a,float b,V fallback){
 if(!refW)return fallback;
 const float *mat=u+88;
 float zw=.5f/(mat[3]*p.x+mat[7]*p.y+mat[15]+.0001f);
 float x=.5f+zw*(mat[0]*p.x+mat[4]*p.y+mat[12])+a;
 float y=.5f-zw*(mat[1]*p.x+mat[5]*p.y+mat[13])+b;
 x=mx(.001f,mn(.998f,x))*(refW-2);y=mx(.001f,mn(.998f,y))*(refH-2);
 int i=int(x)+refW*int(y);
 V aa=channels(mirrorBuffer[i]),bb=channels(mirrorBuffer[i+1]);
 V cc=channels(mirrorBuffer[i+refW]),dd=channels(mirrorBuffer[i+refW+1]);
 return blend(blend(aa,bb,frac(x)),blend(cc,dd,frac(x)),frac(y));
}
HOT V lake(V p,V d,float range){
 if(ink>.923f){
  float n=tex(p.x*.212f,p.y*.212f);
  return V{6,18,27}+V{4,11,18}*n;
 }
 float fade=atten((range-1.f)*density);
 if(fade<.055f)return sky;
 float t=clockT;
 float near=1.f-step((range-21.f)*.0054f);
 // Wind-scoured lanes cross at separate angles. Vary the wavelength at
 // oblique distance so the small ripples don't comb the horizon into stripes.
 float wind=noise2(.38f*p.x+.11f*p.y+t*.115f,.674f*p.y-.073f*p.x);
 float far=1.f-near;
 float lanes=tex(.103f*p.x-.057f*p.y,.067f*p.y+.074f*p.x);
 float c=mix(tex(p.x*2.13f+p.y*.333f+wind*55.f,p.y*4.31f+t*.317f-.046f*p.x+29.f*wind),wind*.51f+lanes*.49f,far);
 float a=tex(p.x*19.34f+t*1.9f+c*41.f+4.5f*p.y,p.y*43.6f+t*9.361f-p.x*2.7f+wind*28.f);
 float b=tex(p.x*10.81f+c*39.66f-p.y*.927f,p.y*133.38f+t*11.93f+wind*48.f);
 a=mix(.5f,a,.161f+.839f*near);
 b=mix(.493f,b,.195f+.805f*near);
 float crest=(b-.41f)*(a*.608f+.456f);
 float tilt=sat(-d.z+.137f*crest);
 V water={12,36,54};
 water+=V{13,17,17}*(.63f*c+.46f*b-.093f);
 V r=reflected(p,(a-.5f)*(.011f+.022f*near),crest*(.013f+.04f*near),sky);
 float fresnel=.171f+.641f*pow4(1.f-tilt)*(1.f-tilt);
 water=blend(water,r,fresnel);
 water+=ivory*(12.f*crest*near+4.f*(c-.49f));
 // Transparent plates on the near lake. The relief dissolves gently with distance.
 if(range<39.f&&tilt>.065f){
  float xx=p.x*3.125f,yy=p.y*3.125f;
  float row=__builtin_floorf(yy*.5f);
  float tilex=(xx+4.f*frac(row*.5f))*.25f,tiley=yy*.5f;
  float x0=frac(tilex),y0=frac(tiley);
  float grain=frac(__builtin_floorf(tilex)*.326513f+row*.29436f);
  float dist=mn(mn(x0,1.f-x0)*4.f,mn(y0,1.f-y0)*2.f);
  float u0=frac(xx)-.5f,v0=frac(yy)-.5f;
  float rd=u0*u0+v0*v0;
  float strength0=step((39.f-range)*.034f)*step((tilt-.065f)*4.64f);
  float edge=1.f-step((dist-.006f)*16.f);
  float lip=step((dist-.028f)*28.f)*(1.f-step((dist-.066f)*16.f));
  float peg=(grain>.76f?.836f:.165f)*(1.f-step((rd-.064f)*25.f));
  float face0=(v0*.841f-u0)*step((rd-.029f)*26.f);
  water+=(V{11.f,19.f,27.f}*(grain-.35f)-water*(edge*.384f)
      +V{48.f,77.f,95.f}*(.158f*lip+peg*(.325f+face0*1.47f)))*strength0;
 }
 V delta=p-boat;
 if(delta.norm2()<314.f){
  float x=ab(delta.x*cosA+delta.y*sineA),y=delta.y*cosA-delta.x*sineA;
  water=water*(.426f+.574f*step((x*x+y*y*.081f-.42f)*.541f));
  float line=x-.57f+mn(0.f,y-2.672f)*.21f;
  float wake=pow4(sat(1.f-ab(line)*1.485f))*step((3.f-y)*.49f)*step((y+15.f)*.081f);
  float intensity=wake*(.513f+.4f*wave(line*21.f+t*2.62f+y*1.497f))*u[87];
  V q=tiller-p;
  if(q.norm2()<8.f)intensity+=.246f*atten(q.norm2()*3.1f)*(.5f+.5f*wave((sqrtf(q.norm2())-t)*29.71f))*u[47];
  water+=V{192,221,231}*(intensity*b);
  V lp=lantern-p;
  water+=V{61.f,26.f,4.f}*(sat(crest*2.f)/(1.f+26.f*sq(lp.x*d.y-lp.y*d.x)+lp.norm2()*.296f));
 }
 water+=V{18,25,28}*((.662f*lanes+.338f*wind-.42f)*far);
 float vapor=step((range-43.f)*.006f)*(.37f+lanes*.63f);
 return blend(sky,water,fade*(1.f-vapor*(.203f+.18f*wind)));
}
// The lake and fog are low-frequency functions. Integrate those at half
// resolution, keeping exact full-resolution depth tests for every silhouette,
// oar, reflection edge and snow particle. Lazily sample only uncovered cells.
static constexpr int maxGrid=4098;
static u32 cacheRow[2][maxGrid];
HOT u32 average(u32 a,u32 b){
 return (a&b)+(((a^b)&0xfefefefeu)>>1);
}
HOT u32 sampleBG(V a,float z){
 if(z>1.e-7f&&!bounce){
  float il=1.f/sqrtf(a.norm2());
  return rgba(lake(eye+a*(1.f/z),a*il,1.f/(il*z)));
 }
 return rgba(mist(a.unit()));
}
static void fullBasin(){
 float rec=1.f/(-eye.z);
 for(int y=0;y<H;y++){
  V start=forward+dirX*(.5f-halfW)+dirY*(y+.5f-halfH);
  float z=bounce?0.f:mx(0.f,start.z*rec);
  for(int x=0,i=y*W;x<W;x++,i++)if(depth[i]<=z){
   rgbaBuffer[i]=sampleBG(start+dirX*float(x),z);depth[i]=z;
  }
 }
}
EX(basin) void basin(){
 if(W+2>maxGrid*2){fullBasin();return;}
 float rec=1.f/(-eye.z);
 const V base=forward+dirX*(.5f-halfW)+dirY*(.5f-halfH);
 const int num=(1+(W+1)/2);
 u32 *prev=cacheRow[0],*next=cacheRow[1];
 for(int i=0;i<num;i++)prev[i]=0;
 for(int y=0;y<H;y+=2){
  for(int i=0;i<num;i++)next[i]=0;
  V start=base+dirY*float(y),end=start+dirY*2.f;
  float z0=bounce?0.f:mx(0.f,start.z*rec);
  float z1=bounce?0.f:mx(0.f,(start.z+dirY.z)*rec);
  float z2=bounce?0.f:mx(0.f,end.z*rec);
  int stride=y==HY?0:W;
  for(int x=0,i=y*W;x<W;x+=2,i+=2){
   int j=x==WX?0:1;
   bool a=depth[i]<=z0,b=depth[i+j]<=z0,c=depth[i+stride]<=z1,d=depth[i+stride+j]<=z1;
   if(!(a|b|c|d))continue;
   int k=x>>1;
   if(!prev[k])prev[k]=sampleBG(start+dirX*float(x),z0);
   if(!prev[k+1])prev[k+1]=sampleBG(start+dirX*float(x+2),z0);
   if(!next[k])next[k]=sampleBG(end+dirX*float(x),z2);
   if(!next[k+1])next[k+1]=sampleBG(end+dirX*float(x+2),z2);
   u32 A=prev[k],B=prev[k+1],C=next[k],D=next[k+1];
   if(a){rgbaBuffer[i]=A;depth[i]=z0;}
   if(b&&j){rgbaBuffer[i+1]=average(A,B);depth[i+1]=z0;}
   if(c&&stride){rgbaBuffer[i+stride]=average(A,C);depth[i+stride]=z1;}
   if(d&&stride&&j){rgbaBuffer[i+stride+1]=average(average(A,D),average(B,C));depth[i+stride+1]=z1;}
  }
  u32 *tmp=prev;prev=next;next=tmp;
 }
}
HOT void orb(V world,V rgb,float radius,float amount,float bias,int mode){
 V q=camera(world);
 if(q.z<.068f)return;
 Point p=project(q,rgb);
 float alpha=amount;
 float lim=mode==1?156.f:mode==2?6.4f:78.f;
 float r=mn(lim,mx(.81f,radius*focal*p.z));
 if(p.x+r<0||p.y+r<0||p.x-r>W||p.y-r>H)return;
 int x0=bound(int(p.x-r),W),x1=bound(ceiling(p.x+r),W);
 int y0=bound(int(p.y-r),H),y1=bound(ceiling(p.y+r),H);
 float r2=1.f/(r*r);
 float dz=1.f/mx(.002f,q.z-bias);
 if(mode==1&&p.x>0.f&&p.y>0.f&&p.x<W&&p.y<H&&depth[int(p.y)*W+int(p.x)]>dz)return;
 for(int y=y0;y<=y1;y++){
  float yy=sq(y+.5f-p.y)*r2;
  int i=y*W+x0;
  for(int x=x0;x<=x1;x++,i++){
   if(mode!=1&&dz<depth[i])continue;
   float t=sq(x+.5f-p.x)*r2+yy;
   if(t>=1.f)continue;
   V a=channels(rgbaBuffer[i]);
   if(mode==1){
    float f=(1.f-t)/(1.f+t*41.f);
    rgbaBuffer[i]=rgba(a+rgb*(alpha*f));
   } else {
    float f=mode==2?1.f-t:pow4(1.f-t);
    rgbaBuffer[i]=rgba(blend(a,rgb,alpha*f));
   }
  }
 }
}
EX(air) void air(const V *lights,const float *shapes,int size,int flakes,int steam){
 if(ink>.989f)return;
 for(int i=0;i<size;i++){
  orb(lights[i],{225,113,37},shapes[2*i]*.507f,shapes[2*i+1]*.916f*(1.f-ink),.41f,1);
 }
 if(steam){
  for(int i=0;i<38;i++){
   V r=transfer[i];
   float lift=frac(r.x+clockT*.382f)*.823f;
   V p={-.189f+lift*(.064f*wave(r.y*6.28f+clockT)+.09f*wave(lift*9.1f)),.134f+lift*(.09f*wave(clockT+r.z*6.28f)+.063f),3.06f+lift};
   orb(p,{241,213,202},.039f+lift*.19f,.049f*sat(1.f-lift*1.39f),.01f,0);
  }
 }
 if(snow<.022f)return;
 for(int i=0;i<flakes;i++){
  V r=transfer[i&4095];
  V d=transfer[(i*617+147)&4095];
  float span=13.32f+36.5f*r.z;
  V wind=V{.142f+.631f*r.y,.233f,-.676f-r.x*1.083f}*(breeze*clockT);
  wind.z+=u[85];
  V q=d+(wind-eye)/span;
  V p=V{frac(q.x)-.5f,frac(q.y)-.5f,frac(q.z)-.5f}*span;
  float alpha=step(1.f-(p.norm2()/(span*span)-.111f)*6.75f);
  p.x+=wave(clockT*.643f+r.z*6.283f+p.z*.636f)*.418f;
  p.y+=wave(clockT*.821f+r.x*11.921f+p.x*.18f)*.411f;
  V at=eye+p;
  if(at.z<.001f||p.dot(forward)<.19f||(ab(at.x)<6.637f&&ab(at.y)<5.36f&&at.z<6.61f))continue;
  orb(at,{225,238,250},.0071f+r.x*r.x*.0151f,(.311f+.563f*r.y)*alpha*snow,.006f,2);
 }
}

// At macro distances, filter only the background of the depth buffer. Each
// quarter-resolution cell holds premultiplied radiance and its visible mass.
struct Light {
 V col; float w;
 HOT Light operator+(const Light &b)const{return {col+b.col,w+b.w};}
 HOT Light operator-(const Light &b)const{return {col-b.col,w-b.w};}
 HOT Light operator*(float t)const{return {col*t,w*t};}
};
HOT Light mixLight(Light a,Light b,float t){return a+(b-a)*t;}
HOT float outside(float distance,float z){return step((.955f-distance*z)*(1.f/.425f));}
static void blurLine(Light* dst,const Light* src,int length,int stride,int r){
 Light tot={{0,0,0},0};
 for(int j=-r;j<=r;j++)tot=tot+src[bound(j,length)*stride];
 for(int j=0;j<length;j++){
  dst[j*stride]=tot;
  tot=tot+src[bound(j+1+r,length)*stride]-src[bound(j-r,length)*stride];
 }
}
EX(focus) void focus(Light* in,Light* temp,float distance,float radius,float power){
 const int w=(W+3)/4,h=(H+3)/4;
 for(int i=0;i<w*h;i++)in[i]={{0,0,0},0};
 for(int y=0;y<H;y++)for(int x=0,i=y*W;x<W;x++,i++){
  float m=outside(distance,depth[i]);
  if(m<=0.f)continue;
  V c=channels(rgbaBuffer[i]);
  int j=(y>>2)*w+(x>>2);
  in[j]=in[j]+Light{c*c*m,m};
 }
 int r=bound(int(.152f*radius+.5f),18);
 if(!r)r=1;
 for(int p=0;p<2;p++){
  for(int y=0;y<h;y++)blurLine(temp+w*y,in+w*y,w,1,r);
  for(int x=0;x<w;x++)blurLine(in+x,temp+x,h,w,r);
 }
 for(int y=0;y<H;y++){
  float v=(y-1.5f)*.25f;int iy=int(__builtin_floorf(v));float dy=v-iy;
  const Light *a=in+w*bound(iy,h),*b=in+w*bound(iy+1,h);
  for(int x=0,i=y*W;x<W;x++,i++){
   float m=outside(distance,depth[i])*power;
   if(m<=0.f)continue;
   float u=(x-1.5f)*.25f;int ix=int(__builtin_floorf(u));float dx=u-ix;
   int l=bound(ix,w),j=bound(ix+1,w);
   auto far=mixLight(mixLight(a[l],a[j],dx),mixLight(b[l],b[j],dx),dy);
   if(far.w>.1f){
    V c=far.col/far.w;
    V linear={sqrtf(mx(0,c.x)),sqrtf(mx(0,c.y)),sqrtf(mx(0,c.z))};
    rgbaBuffer[i]=rgba(blend(channels(rgbaBuffer[i]),linear,m));
   }
  }
 }
}

// Edge-directed antialiasing for the CPU renderer. A long uninterrupted edge
// is already straight. Along a short run, estimate coverage where the edge
// steps up or down by one sample. Use the unfiltered source for both axes.
HOT int energy(u32 p){return int((p&255)+((p>>7)&510)+(p>>16&255));}
HOT int magnitude(int a){return a<0?-a:a;}
HOT u32 cover(u32 a,u32 b,int t){
 constexpr u32 rb=0x00ff00ffu,g=0x0000ff00u;
 u32 other=t,own=32-other;
 const u32 s=((a&rb)*own+(b&rb)*other+0x00100010u)>>5;
 const u32 v=((a&g)*own+(b&g)*other+0x00001000u)>>5;
 return 0xff000000u|(s&rb)|(v&g);
}
template<bool vertical>
static void runs(const u32 *original){
 const int dx=vertical?W:1,dy=vertical?1:W;
 const int width=vertical?H:W,height=vertical?W:H;
 for(int y=0;y<height-1;y++){
  for(int x=1,i=y*dy+dx;x<width-1;){
   int a=energy(original[i]),b=energy(original[i+dy]);
   const int delta=magnitude(a-b);
   if(delta<81){x++;i+=dx;continue;}
   int n=1,end=i+dx;
   while(x+n<width-1){
    int c=energy(original[end]),d=energy(original[end+dy]);
    if(magnitude(c-a)+magnitude(d-b)>delta*3/4)break;
    end+=dx;n++;
   }
   if(n<=8){
    // Round the corner on the side having a continuation of the other
    // colour. A tee junction, isolated dot or uninterrupted line is left alone.
    for(int side=0;side<2;side++){
     const int next=side?end:i-dx;
     int c=energy(original[next]),d=energy(original[next+dy]);
     int da=magnitude(c-a)+magnitude(d-a);
     int db=magnitude(c-b)+magnitude(d-b);
     if((da<db?da:db)>delta*3/4)continue;
     int sign=da<db?dy:0;
     int k=(side?end-dx:i)+sign;
     const int along=side?-dx:dx,across=sign?-dy:dy;
     const int half=(n+1)/2;
     for(int j=0;j<half;j++,k+=along){
      int alpha=n==1?5:11*(n-2*j-1)/n;
      if(alpha)rgbaBuffer[k]=cover(rgbaBuffer[k],original[k+across],alpha);
     }
    }
   }
   x+=n;i=end;
  }
 }
}
EX(edges) void edges(){
 // The z buffer has already been consumed by defocus. Nothing from this
 // pass is ever inserted into the cached opaque geometry or the mirror.
 auto original=(u32*)depth;
 for(int k=0;k<W*H;k++)original[k]=rgbaBuffer[k];
 runs<false>(original);
 runs<true>(original);
}
