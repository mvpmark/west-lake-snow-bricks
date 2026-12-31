// Conservative visibility for static ranges of indexed triangles. Never
// substitutes a different mould or changes the drawing order. Each set of
// contiguous indices keeps one box, shared by every copy of that mesh.
static constexpr int widthOfRun=32*3;
struct Range {
 V centre,half;
 float wind,hand;
};
static_assert(sizeof(Range)==32);
EX(rangeBytes) int rangeBytes(int count){
 return count<widthOfRun*2?0:((count+widthOfRun-1)/widthOfRun)*int(sizeof(Range));
}
EX(ranges) void ranges(const Source*src,u32*ids,int count){
 Range *r=(Range*)(ids+count);
 for(int i=0;i<count;i+=widthOfRun,r++){
  int end=i+widthOfRun<count?i+widthOfRun:count;
  V lo=src[ids[i]].pos,hi=lo;
  float breeze=0,hand=0;
  for(int j=i;j<end;j++){
   const auto &p=src[ids[j]];
   V q=p.pos;
   lo={mn(lo.x,q.x),mn(lo.y,q.y),mn(lo.z,q.z)};
   hi={mx(hi.x,q.x),mx(hi.y,q.y),mx(hi.z,q.z)};
   breeze=mx(breeze,p.wind);hand=mx(hand,p.hand);
  }
  *r={(hi+lo)*.5f,(hi-lo)*.5f,breeze*(.308f/255.f),hand*(1.f/255.f)};
 }
}
HOT V absBasis(const float *m,V axis){
 return {ab(axis.dot(vec(m))),ab(axis.dot(vec(m+4))),ab(axis.dot(vec(m+8)))};
}
// A small opaque region can cover a whole group (e.g. studs behind a
// cornice). Empty depth samples always keep a potentially visible group.
HOT bool covered(int x0,int y0,int x1,int y1,float z){
 for(int i=y0;i<y1;i++){
  int p=i*W;
  for(int j=x0;j<x1;j++)if(depth[p+j]<z)return false;
 }
 return true;
}
HOT float firstEdge(float x,float a,float b){return x*(x<0?a:b);}
HOT float lastEdge(float x,float a,float b){return x*(x>0?a:b);}
static void object(const Draw&draw){
 id=u32(draw.ar)>>8;
 ++epoch;
 if(!(draw.ar&32)){raster(draw,0,draw.count);return;}
 const auto *ranges=(const Range*)(draw.indices+draw.count);
 const V x=absBasis(draw.m,right),y=absBasis(draw.m,vertical),z=absBasis(draw.m,forward);
 const float arm=draw.arm?sqrtf(palm[draw.arm-1].norm2()):0.f;
 for(int i=0;i<draw.count;i+=widthOfRun,ranges++){
  V world=transform(draw.m,ranges->centre);
  V q=camera(world);
  const float expand=.0023f+ab(q.z)*.00001f+arm*ranges->hand+ab(breeze)*ranges->wind;
  const V h=ranges->half;
  const float dz=z.dot(h)+expand;
  const float far=q.z+dz;
  if(far<near)continue;
  const float dx=(x.dot(h)+expand)*focal;
  if(ab(q.x)>halfW*far+dx)continue;
  const float dy=(y.dot(h)+expand)*focal;
  if(ab(q.y)>halfH*far+dy)continue;
  const float close=q.z-dz;
  if(close>near&&dx+dy<close*19.f){
   float a=1.f/close,b=1.f/far;
   int left=bound(int(halfW+firstEdge(q.x-dx,a,b))-1,W);
   int top=bound(int(halfH+firstEdge(q.y-dy,a,b))-1,H);
   int last=bound(int(halfW+lastEdge(q.x+dx,a,b))+1,W)+1;
   int end=bound(int(halfH+lastEdge(q.y+dy,a,b))+1,H)+1;
   if((last-left)*(end-top)<=306&&covered(left,top,last,end,a*1.001f))continue;
  }
  raster(draw,i,i+widthOfRun<draw.count?i+widthOfRun:draw.count);
 }
}
