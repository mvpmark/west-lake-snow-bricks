// A small, self-contained photographic darkroom for paused views.
// Both renderers provide reciprocal camera-space depth. Each end of the
// octagonal blur spot moves at most one pixel per scanline.
// Accumulate linearised light on the two sides of the selected plane
// separately: a sharp petal can mask the blurred lamps behind it, whereas
// a nearer out-of-focus railing should spread over a more distant subject.
// Each strip only reads edge events from within LIMIT rows.
using u32=unsigned;
#define EX(name) extern "C" __attribute__((export_name(#name)))
#define HOT inline __attribute__((always_inline))
extern "C" unsigned char __heap_base;
EX(start) u32 start(){return (u32)(&__heap_base);}
HOT int smaller(int a,int b){return a<b?a:b;}
HOT int larger(int a,int b){return a>b?a:b;}
HOT float sat(float a){return a<0.f?0.f:(a>1.f?1.f:a);}
HOT float smooth(float x){x=sat(x);return x*x*(3.f-2.f*x);}
struct RGB{
 float r,g,b;
 HOT RGB operator*(float s)const{return {r*s,g*s,b*s};}
 HOT RGB operator+(RGB q)const{return {r+q.r,g+q.g,b+q.b};}
};
HOT RGB linear(u32 c){
 float r=(float)(c&255),g=(float)(c>>8&255),b=(float)(c>>16&255);
 return {r*r,g*g,b*b};
}
HOT u32 gamma8(float x){
 if(x<=0.f)return 0;
 if(x>=65025.f)return 255;
 return (u32)(__builtin_sqrtf(x)+.5f);
}
HOT RGB mix(RGB a,RGB b,float k){return a*(1.f-k)+b*k;}
// The longest possible sum at a point, over every one of the concentric
// one-pixel rings, is below 9. Across a strip the order of the additions
// changes. Unsigned differences leave no floating point seams between strips.
constexpr float WEIGHT=67108864.f,BRIGHT=1536.f;
struct Ray{
 u32 r,g,b,w,a;
 HOT void add(const Ray&q){r+=q.r;g+=q.g;b+=q.b;w+=q.w;a+=q.a;}
 HOT void sub(const Ray&q){r-=q.r;g-=q.g;b-=q.b;w-=q.w;a-=q.a;}
 HOT float opacity()const{return float(a)*(1.f/WEIGHT);}
 HOT RGB colour()const{float v=(WEIGHT/BRIGHT)/float(w);return {r*v,g*v,b*v};}
};
struct Layers{
 Ray back,front;
 HOT Ray&select(bool near){return near?front:back;}
 HOT void add(const Layers&v){back.add(v.back);front.add(v.front);}
};
struct Sweep{
 Layers left,mid,right;
};
constexpr int LIMIT=56,GUARD=LIMIT+3;
struct Disc{
 int side;
 float energy;
};
static Disc aperture[LIMIT+1];
EX(prepare) void prepare(){
 for(int r=0;r<=LIMIT;r++){
  int t=int(r*.41421356f+.5f);
  int area=(2*r+1)*(2*r+1)-2*(r-t)*(r-t+1);
  aperture[r]={t,1.f/(float)area};
 }
}
EX(scratch) unsigned scratch(int width,int rows){return (width+2*GUARD)*rows*sizeof(Sweep);}
// Every blurred point is an eight-bladed aperture. Its horizontal chord
// increases, remains constant, then shrinks. Each moving edge is completely
// determined by the row on which it begins and the row on which it ends.
template<int slope> HOT void chords(Sweep*buf,int stride,int lines,int begin,int end,
                                    int left,int right,bool near,const Ray&ray){
 if(begin>=lines||end<=0)return;
 if(begin<0){
  left-=slope*begin;right+=slope*begin;begin=0;
 }
 Sweep*row=buf+begin*stride;
 auto startL=[](Sweep&s)->Layers&{return slope>0?s.right:slope<0?s.left:s.mid;};
 auto startR=[](Sweep&s)->Layers&{return slope<0?s.right:slope>0?s.left:s.mid;};
 startL(row[left]).select(near).add(ray);
 startR(row[right]).select(near).sub(ray);
 if(end>=lines)return;
 int shift=slope*(end-begin);
 row=buf+end*stride;
 startL(row[left+shift]).select(near).sub(ray);
 startR(row[right-shift]).select(near).add(ray);
}
// Estimate the colour just beyond a defocused foreground edge if the
// background is sharp. It is only used for partly covered pixels whose true
// background is hidden. The focus plane itself is never re-coloured.
HOT RGB under(const u32 *photo,const float *inv,int x,int y,int w,int h,int r,float plane,RGB fallback){
 RGB sum={};int n=0;
 int x0=larger(0,x-r),x1=smaller(w-1,x+r),step=larger(1,r/2);
 int lo=larger(0,y-r),hi=smaller(h-1,y+r);
 for(int j=lo;j<=hi;j+=step){
  for(int i=x0;i<=x1;i+=step){
   int k=j*w+i;
   if(inv[k]<=plane){sum=sum+linear(photo[k]);n++;}
  }
 }
 return n?sum*(1.f/n):fallback;
}
EX(glaze) void glaze(const u32*photo,const float*inv,u32*out,Sweep*rows,int w,int h,
                     int from,int to,int first,int last,float focus,float slope,int limit){
 limit=smaller(LIMIT,limit);
 const int lines=to-from,stride=w+2*GUARD;
 for(int i=lines*stride-1;i>=0;i--)rows[i]={};
 for(int y=first;y<last;y++){
  int required=larger(1,larger(from-y,y-to+1)),line=y-from;
  for(int x=0,k=y*w;x<w;x++,k++){
   float z=(inv[k]-focus)*slope;
   float a=__builtin_fabsf(z);
   int r=a>=limit?limit:int(a+.5f);
   if(r<required)continue;
   RGB c=linear(photo[k]);
   float lum=c.r*.0000043f+c.g*.0000101f+c.b*.000001f;
   const Disc&d=aperture[r];
   // Ease the first few pixels. The foreground alpha should be
   // continuous when a receding water tile passes through focus.
   float opacity=d.energy*(z>0.f?smooth((a-.40f)*.235f):1.f);
   float p=opacity*(1.f+2.14f*lum*lum);
   Ray light={(u32)(c.r*p*BRIGHT+.5f),(u32)(c.g*p*BRIGHT+.5f),(u32)(c.b*p*BRIGHT+.5f),
              (u32)(p*WEIGHT+.5f),(u32)(opacity*WEIGHT+.5f)};
   int t=d.side,x0=x+GUARD,cut=line-t,flat=line+t+1;
   chords<-1>(rows,stride,lines,line-r,cut,x0-t,x0+t+1,z>0,light);
   chords<0>(rows,stride,lines,cut,flat,x0-r,x0+r+1,z>0,light);
   chords<1>(rows,stride,lines,flat,line+r+1,x0-r+1,x0+r,z>0,light);
  }
 }
 for(int j=from;j<to;j++){
  Layers sum={};
  Sweep*row=rows+(j-from)*stride;
  if(j>from){
   Sweep*prev=row-stride;
   for(int x=1;x<stride-1;x++){
    row[x].left.add(prev[x+1].left);
    row[x].mid.add(prev[x].mid);
    row[x].right.add(prev[x-1].right);
   }
  }
  for(int i=0;i<GUARD;i++){
   sum.add(row[i].left);sum.add(row[i].mid);sum.add(row[i].right);
  }
  for(int x=0,k=w*j;x<w;x++,k++){
   const Sweep&v=row[x+GUARD];
   sum.add(v.left);sum.add(v.mid);sum.add(v.right);
   const Ray&fore=sum.front,&far=sum.back;
   const float z=(inv[k]-focus)*slope;
   RGB col=linear(photo[k]);
   const bool near=fore.opacity()>.00001f;
   if(z<=3.5f){
    if(far.opacity()>.00001f)col=mix(col,far.colour(),smooth((-z-.45f)*.76f));
    if(near)col=mix(col,fore.colour(),sat(fore.opacity()));
   }else if(near){
    RGB soft=fore.colour();
    if(fore.opacity()<.994f){
     // At a frame edge a truncated footprint alone does not lower opacity.
     int span=z>=limit?limit:int(z+.5f);
     float edge=focus+(3.45f+.201f*z)/slope;
     RGB bg=far.opacity()>.018f?far.colour():under(photo,inv,x,j,w,h,span+1,edge,soft);
     bg=mix(col,bg,smooth((z-3.5f)*.374f));
     soft=mix(bg,soft,sat(fore.opacity()));
    }
    col=soft;
   }
   out[k-from*w]=gamma8(col.r)|(gamma8(col.g)<<8)|(gamma8(col.b)<<16)|0xff000000u;
  }
 }
}
