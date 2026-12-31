// Postpone expensive lighting on the island's horizontal snow until we
// know which parts are still visible through the timber, steps and rug.
// A pending line owns its pixels by a temporary (transparent) colour tag.
// An ordinary triangle writes opaque RGBA, which always replaces the tag.
// Camera, light and texture inputs are constant until meshes() returns.
struct Drift {
 const Source*src;
 int x0,x1,y;
 float start,slope;
};
static constexpr u32 capacity=24576;
static Drift pending[capacity];
static u32 rows=0;
static void settle(){
 const Source*previous=snowSheet;
 for(u32 n=0;n<rows;n++){
  const auto&line=pending[n];
  u32 tag=n+1;
  int x=line.x0,idx=x+line.y*W;
  // Most of a terrace is often hidden under the pavilion.
  int hi=line.x1;
  const u32*scan=rgbaBuffer+line.y*W;
  while(hi>x&&scan[hi-1]!=tag)hi--;
  if(x>=hi)continue;
  snowSheet=line.src;
  int stride=bounce?6:4;
  V ray=forward+dirX*(x+.5f-halfW)+dirY*(line.y+.5f-halfH);
  float d=line.start,dz=line.slope,z=d;
  V begin={};
  bool available=false;
  while(x<hi){
   int k=mn(line.x1-x,stride);
   bool active=false;
   for(int j=0;j<k;j++)if(rgbaBuffer[idx+j]==tag){active=true;break;}
   // Maintain the exact original ray and depth recurrence, including
   // hidden spans, so the visible grain and edge samples stay identical.
   if(active&&!available)begin=powder(ray,z);
   ray+=dirX*float(k);
   z=mx(.00001f,d+float(k)*dz);
   if(active){
    V after=powder(ray,z);
    V dc=(after-begin)/float(k);
    for(int j=0;j<k;j++,x++,idx++,d+=dz,begin+=dc)
     if(rgbaBuffer[idx]==tag)rgbaBuffer[idx]=rgba(begin);
    begin=after;
   }else{
    for(int j=0;j<k;j++)d+=dz;
    x+=k;idx+=k;
   }
   available=active;
  }
 }
 snowSheet=previous;
 rows=0;
}
HOT void drift(int x0,int x1,int y,int idx,float d,float dz){
 if(rows>=capacity)settle();
 float first=d;
 bool active=false;
 const u32 tag=rows+1;
 for(int x=x0;x<x1;x++,idx++,d+=dz){
  if(d>depth[idx]){depth[idx]=d;rgbaBuffer[idx]=tag;active=true;}
 }
 if(active)pending[rows++]={snowSheet,x0,x1,y,first,dz};
}
