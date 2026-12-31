// Orthographic brick table. No GPU or graphics context required. The top
// and the two visible walls of each brick are projected analytically.
// Round studs use an exact ellipse and cylindrical walls at every zoom.
// Compile with art/relief.sh. No filesystem or library imports.
using U=unsigned;
using B=unsigned char;
#define api(name) extern "C" __attribute__((export_name(#name)))
#define hot inline __attribute__((always_inline))
extern "C" void* memset(void* dst,int c,__SIZE_TYPE__ n){
 B* p=(B*)dst;while(n--)*p++=(B)c;return dst;
}
struct Brick{
 float x,y,z,w,d,h,ca,sa,rgb,style,round,group;
};
static constexpr int limit=65536,pixels=4096*1024,S=1536;
static Brick model[limit];
static U colors[pixels];
static float depths[pixels],shadow[S*S];
static B tag[pixels];
using Id=unsigned short;
static Id litId[S*S],stamp[pixels],object;
static constexpr float LA=.815f,LB=-.579461f,LT=.78f,LF=.6257795f;
static constexpr float res=S/227.f;
static constexpr float low=-1000.f;
static int W,H;
static float cx,cy,ca,sa,ct,st,k,inv,dv,invT,lightX,lightY,edge;
static float *depth;
static bool quick;
hot float mn(float a,float b){return a<b?a:b;}
hot float mx(float a,float b){return a>b?a:b;}
hot float sat(float a){return mx(0,mn(a,1.f));}
hot float ab(float a){return __builtin_fabsf(a);}
hot float root(float a){return __builtin_sqrtf(a);}
hot float sq(float a){return a*a;}
hot int begin(float a,int m){return int(mn(mx(a+.5f,0),float(m)));}
struct Paint{
 float r,g,b,gloss,white;
 U object;
 hot U lit(float f,float glint=0.f)const{
  float t=glint*gloss+white;
  U R=U(mn(255.f,r*f+t)),G=U(mn(255.f,g*f+t)),D=U(mn(255.f,b*(.968f*f+.055f)+t));
  return R|(G<<8)|(D<<16)|0xff000000;
 }
};
hot Paint tint(const Brick &a){
 U rgb=U(a.rgb);int style=int(a.style);
 float sheen=style==1?1.17f:style==2?1.42f:style==4?.84f:style==5?.52f:.86f;
 return {float(rgb>>16),float((rgb>>8)&255),float(rgb&255),sheen,style==3?27.f:0.f,U(a.group)};
}
template<bool light> hot void paint(int p,float d,const Paint &pen,U rgb){
 if(d<=depth[p])return;
 depth[p]=d;
 if(light)litId[p]=object;
 else{colors[p]=rgb;tag[p]=B(pen.object);stamp[p]=object;}
}
// y and d refer to the top of the wall, in screen and view space.
template<bool light> hot void column(int i,float y,float h,float d,const Paint &pen,float bright,float gleam){
 int t=begin(y,H),end=begin(y+h,H);
 if(t>=end)return;
 int p=t*W+i;
 float q=t+.5f-y;
 d-=q*dv;
 U col=0;
 if(!light)col=pen.lit(bright,gleam);
 for(;t<end;t++,p+=W,q+=1.f,d-=dv){
  if(d<=depth[p])continue;
  U rgb=col;
  if(!light&&!quick){
   float f=bright*(1.f-.165f*sat((q/h-.58f)*2.38f));
   rgb=pen.lit(f,gleam+39.f*sat(1.f-q*edge));
  }
  paint<light>(p,d,pen,rgb);
 }
}
// Horizontal interval of a face at ordinate y. One independent clipping
// slab for each axis, including the exact profile and true north views.
hot void clip(float r,float a,float b,float &left,float &right){
 if(ab(a)<.0000001f){
  if(ab(b)>r)right=left-1.f;
 }else{
  float l=(-r-b)/a,h=(r-b)/a;
  left=mx(left,mn(l,h));right=mn(right,mx(l,h));
 }
}
template<bool light> hot void side(float x,float y,float z,float h,const Paint &pen,
 float startX,float startN,float deltaX,float deltaN,float nx,float ny){
 if(deltaX<.0000001f)return;
 int i=begin(x+k*startX,W),end=begin(x+k*(startX+deltaX),W);
 if(i==end)return;
 const float stepN=deltaN*inv/deltaX;
 float n=startN+(i+.5f-x-startX*k)*stepN;
 float l=mx(0.f,lightX*nx+lightY*ny),sh=.492f+.34f*l+.056f*(-ny),g=5.f*sq(l);
 for(;i<end;i++,n+=stepN)column<light>(i,y-st*k*n,h,z-ct*n,pen,sh,g);
}
template<bool light> hot void rectangular(const Brick &a,const Paint &pen,
 float x,float y,float z,float w,float d,float h){
 const float c=ca*a.ca+sa*a.sa,s=ca*a.sa-sa*a.ca;
 const float u=ab(c)*w+ab(s)*d,v=ab(s)*w+ab(c)*d;
 if(x+u*k<0||x-u*k>W||y-v*st*k>H||y+v*st*k+h<0)return;
 const float sx=c>=0?1.f:-1.f,sy=s>=0?1.f:-1.f;
 float dx=ab(c)*w,dy=ab(s)*d;
 if(h>.008f){
  // The two silhouette edges meet at the nearest vertex. Orient each left to right.
  side<light>(x,y,z,h,pen,-dx+sx*s*d,-sx*s*w-ab(c)*d,2*dx,2*sx*s*w,sx*s,-ab(c));
  side<light>(x,y,z,h,pen,-sy*c*w-dy,-ab(s)*w+sy*c*d,2*dy,-2*sy*c*d,-sy*c,-ab(s));
 }
 const int first=begin(y-v*k*st,H),end=begin(y+v*k*st,H);
 float b=(y-first-.5f)*invT;
 U base=0;
 if(!light)base=pen.lit(1.018f,2.f);
 for(int j=first;j<end;j++,b-=invT){
  float l=-u,r=u;
  clip(w,c,s*b,l,r);
  clip(d,-s,c*b,l,r);
  int i=begin(x+l*k,W),stop=begin(x+r*k,W);
  const float D=z-ct*b;
  float q=(i+.5f-x)*inv;
  for(int p=j*W+i;i<stop;p++,i++,q+=inv){
   if(depth[p]>=D)continue;
   U rgb=base;
   if(!light&&!quick){
    float m=c*q+s*b,n=c*b-s*q;
    float f=w-ab(m),t=d-ab(n);
    float e=sat(1.f-mn(f,t)*30.f);
    if(e>0.f){
     float dot=f<t?(lightX*c+lightY*s)*(m>0?1.f:-1.f):(lightY*c-lightX*s)*(n>0?1.f:-1.f);
     rgb=pen.lit(1.016f+e*(.209f*dot-.136f),2.f+e*mx(0.f,dot)*39.f);
    }
   }
   paint<light>(p,D,pen,rgb);
  }
 }
}
template<bool light> hot void cylinder(const Paint &pen,float x,float y,float z,float w,float h){
 const float a=w*k,b=a*st;
 if(x+a<0||x-a>W||y-b>H||y+b+h<0)return;
 int i=begin(x-a,W),end=begin(x+a,W);
 float u=(i+.5f-x)/a;
 for(;i<end;i++,u+=1.f/a){
  float n=root(mx(0.f,1.f-u*u));
  float span=n*b;
  float nw=n*w;
  float l=mx(0.f,u*lightX-n*lightY);
  float gl=15.f*sq(l)+48.f*sq(sq(sq(1.f-sat(ab(u+.314f)*.986f))));
  if(h>.008f)column<light>(i,y+span,h,z+ct*nw,pen,.426f+.396f*l+.036f*n,gl);
  int f=begin(y-span,H),r=begin(y+span,H);
  float v=(y-f-.5f)*invT;
  for(int p=f*W+i;f<r;f++,p+=W,v-=invT){
   float D=z-ct*v;
   if(depth[p]>=D)continue;
   U rgb=0;
   if(!light){
    float t=v/w;
    float e=quick?0.f:sat((u*u+t*t-.669f)*3.02f);
    float dot=u*lightX+t*lightY;
    rgb=pen.lit(1.04f+e*(.18f*dot-.135f),4.4f+e*mx(dot,0.f)*46.f);
   }
   paint<light>(p,D,pen,rgb);
  }
 }
}
template<bool light> static void draw(int count){
 inv=1.f/k;invT=inv/st;dv=st*inv/mx(.00001f,ct);
 lightX=ca*LB-sa*LA;lightY=-sa*LB-ca*LA;
 edge=1.f/mx(.54f,.031f*k);
 int n=W*H;
 for(int i=0;i<n;i++)depth[i]=low;
 if(!light){__builtin_memset(tag,0,n);__builtin_memset(colors,0,n*4);}
 for(int j=count-1;j>=0;j--){
  const Brick &m=model[j];object=Id(j);
  float X=ca*m.x+sa*m.y,Y=ca*m.y-sa*m.x,Z=m.z+m.h;
  float x=cx+k*X,y=cy-k*(st*Y+ct*Z),D=st*Z-ct*Y;
  float wide=(m.w+m.d)*.51f*k,high=ct*m.h*k;
  if(x+wide<0||x-wide>W||y-wide>H||y+wide+high<0)continue;
  const Paint pen=tint(m);
  if(m.round)cylinder<light>(pen,x,y,D,.5f*m.w,high);
  else rectangular<light>(m,pen,x,y,D,.5f*m.w,.5f*m.d,high);
 }
}
hot float shade(float x,float y,float z,Id surface){
 float t=LA*y-LB*x;
 float i=.5f*(S-1)+res*(LA*x+LB*y),j=.5f*(S-1)-res*(t*LT+z*LF);
 if(i<0||j<0||i>=S-1||j>=S-1)return 0;
 int a=int(i),b=int(j),p=b*S+a;
 float u=i-a,v=j-b,h=LT*z-LF*t+.124f;
 float l=shadow[p]>h&&litId[p]!=surface?1.f:0.f,r=shadow[p+1]>h&&litId[p+1]!=surface?1.f:0.f;
 float m=shadow[p+S]>h&&litId[p+S]!=surface?1.f:0.f,n=shadow[p+S+1]>h&&litId[p+S+1]!=surface?1.f:0.f;
 return (l+u*(r-l))*(1.f-v)+(m+u*(n-m))*v;
}
hot U clamp8(float f){return U(mn(mx(f,0.f),255.f));}
static void finish(){
 for(int j=0;j<H;j++){
  float T=(cy-j-.5f)*inv;
  float X=(.5f-cx)*inv;
  int p=j*W;
  for(int i=0;i<W;i++,p++,X+=inv){
   if(!tag[p])continue;
   U a=colors[p];
   float d=depth[p],Z=ct*T+st*d,Y=st*T-ct*d,x=ca*X-sa*Y,y=ca*Y+sa*X;
   float s=shade(x,y,Z,stamp[p]);
   float m=.979f+.064f*(1.f-X*.012f);
   float r=float(a&255),g=float((a>>8)&255),b=float((a>>16)&255);
   float warm=0,shine=0;
   if(tag[p]==16){
    // The glazed lowlands get a broad travelling sheen from the viewing angle.
    float stripe=X+.293f*Y-7.f-18.f*sa;
    float q=1.f/(1.f+.00174f*stripe*stripe);
    shine=11.4f*q*q*(1.f-s);
    warm=sq(sat(1.f-.085f*ab(x-4.1818f)-.042f*ab(y-9.23636f)));
    m+=.054f*q;
   }
   float floor=tag[p]==19?.52f:1.f;
   float t=s*floor;
   colors[p]=clamp8(r*(m-.413f*t)+shine+warm*39.f)|
    (clamp8(g*(m-.328f*t)+shine+warm*17.f)<<8)|
    (clamp8(b*(m-.241f*t)+shine*1.2f+3.f*t)<<16)|0xff000000U;
  }
 }
}
api(data) U data(){return (U)model;}
api(groups) U groups(){return (U)tag;}
api(zbuffer) U zbuffer(){return (U)depths;}
api(capacity) int capacity(){return limit;}
api(surface) int surface(){return pixels;}
api(sun) void sun(int n){
 if(n<=0||n>limit)return;
 quick=true;W=H=S;cx=cy=.5f*S;ca=LA;sa=LB;ct=LF;st=LT;k=res;
 depth=shadow;draw<true>(n);
}
api(picture) U picture(int n,int width,int height,float centerX,float centerY,float scale,
 float cosA,float sinA,float cosT,float sinT,int fast){
 if(n<=0||n>limit||width<=0||height<=0||width>pixels/height||scale<=0.f||sinT<.1f)return 0;
 quick=fast;W=width;H=height;cx=centerX;cy=centerY;ca=cosA;sa=sinA;ct=cosT;st=sinT;k=scale;
 depth=depths;draw<false>(n);
 if(!quick)finish();
 return (U)colors;
}
