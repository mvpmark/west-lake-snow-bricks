// The hand lantern. Like the other workshop tools it uses only the original
// vertices. The short range source is independent of the cool skylight.
HOT bool carrying(){return u[35]>0.f;}
HOT V flamePoint(){return vec(u+36);}
static V enamelNight(const Source &s,V w,V n,V rgb,float metal){
 V src=flamePoint()-w;
 float a=(.23f+.77f*sat(s.ao*(1.f/127.f)));
 float reach=u[35];
 float q=src.norm2()/(reach*reach);
 V toward=src.unit(),look=(eye-w).unit();
 V refl=n*(2.f*n.dot(look))-look;
 float fresnel=pow4(1.f-sat(n.dot(look)));
 V base=rgb*rgb;
 float f=s.power*(4.3f/255.f);
 // Two strips on the dark side let studs catch a cool rim even if the
 // lamp is behind the part. The broad amber highlight follows the wick.
 V ice={.492f,.765f,1.f};
 V light={1.f,.438f,.132f};
 V fill={.051f,.108f,.195f};
 V skyRay=(vertical*.69f+right*.81f+forward*.54f+zenith*.117f).unit();
 V edgeRay=(vertical*.195f-right*.961f-forward*.324f).unit();
 float overhead=sat(n.dot(skyRay)),strip=sat(n.dot(edgeRay));
 float shine=sat(refl.dot(skyRay)),outline=sat(refl.dot(edgeRay));
 float up=sat(.55f+n.z*.43f);
 float coat=.44f+.56f*metal;
 float key=sat(n.dot(toward)*.88f+.12f);
 float spec=sat(refl.dot(toward));
 float amount=1.f/(1.f+q);
 V lit=base*((fill*(.24f+up)+ice*(.38f*overhead+.129f*strip))*a+
  light*((2.16f*key+.114f)*amount*a)+ivory*f*1.264f);
 V rim=ice*(.052f*fresnel+.042f*pow4(shine)+.731f*pow4(pow4(shine))+.558f*pow4(pow4(outline)));
 rim+=light*((.251f*pow4(spec)+1.48f*pow4(pow4(spec))+.079f*fresnel)*amount);
 V finish=lit+rim*(a*coat);
 if(!id)finish+=V{.306f,.089f,.017f}*a+base*.54f;
 if(id&&id==chosen)finish+=V{.406f,.181f,.036f}*(.263f+.51f*fresnel);
 return film(finish*.915f);
}
// A perspective shadow map looks from the wick toward the model. All
// dimensions are relative to the framing of this kit, even for one bead.
// A second, orthographic pass along -Z is cached until a layer moves.
static float *nearMap;
static float mapSpan,mapLens;
HOT V wickSpace(V p){
 float z=p.dot(forward);
 float invZ=1.f/mx(z,.0001f*u[35]);
 return {p.dot(right)*mapLens*invZ+mapSpan,p.dot(vertical)*mapLens*invZ+mapSpan,invZ};
}
static void castSheet(const Draw*draw,int n,float*pixels,int size,bool skyPass){
 V origin=skyPass?vec(u+24):flamePoint();
 mapSpan=.5f*size;mapLens=.165f*size;nearMap=pixels;
 float scale=mapSpan/(u[27]*1.061f);
 float*save=depth;
 int old=W,high=H;
 depth=pixels;W=H=size;
 for(int i=0;i<W*H;i++)depth[i]=skyPass?-100000.f:0.f;
 casting=true;
 auto projectPlate=[&](const Draw&d,u32 j)->Corner&{
  Corner &v=cache[j];
  if(v.stamp!=epoch){
   v.stamp=epoch;
   V p=transform(d.m,d.src[j].pos)-origin;
   V q=skyPass?V{mapSpan+p.x*scale,mapSpan+p.y*scale,p.z}:wickSpace(p);
   v.p=Point{q.x,q.y,q.z,{0,0,0}};
   v.mask=(!skyPass&&p.dot(forward)<=.00011f*u[35])?1:0;
  }
  return v;
 };
 for(int k=0;k<n;k++){
  const Draw&d=draw[k];
  ++epoch;
  for(int j=0;j<d.count;j+=3){
   const u32 *idx=d.indices+j;
   auto &a=projectPlate(d,idx[0]);
   auto &b=projectPlate(d,idx[1]);
   auto &c=projectPlate(d,idx[2]);
   if(a.mask|b.mask|c.mask)continue;
   triangle(a.p,b.p,c.p);
  }
 }
 casting=false;depth=save;W=old;H=high;
}
EX(snowFloor) void snowFloor(const Draw*d,int n,float*dest,int size){castSheet(d,n,dest,size,true);}
HOT float occluded(V p){
 if(p.dot(forward)<.001f*u[35])return 0.f;
 V q=wickSpace(p);
 int s=int(2.f*mapSpan);
 int x=int(q.x),y=int(q.y);
 if(x<8||x>=s-8||y<8||y>=s-8)return 0.f;
 // Bias is proportional to the angular width of two texels, so the
 // shadow stays attached to the curved surfaces as the lantern moves.
 float k=mapLens*.69f;
 float gap=(nearMap[y*s+x]/q.z-1.f)*k;
 float penumbra=1.02f+sat(.068f*gap)*3.4f;
 float value=step(gap-.885f)*2.f;
 const float taps[][2]={{.626f,.312f},{-.689f,-.093f},{.168f,.698f},{.075f,-.712f},
  {-.642f,.855f},{.87f,-.49f},{.369f,.945f},{-.622f,-.797f}};
 for(int j=0;j<8;j++){
  int ix=int(q.x+taps[j][0]*penumbra),iy=int(q.y+taps[j][1]*penumbra);
  value+=step((nearMap[iy*s+ix]/q.z-1.f)*k-penumbra*.86f);
 }
 return value*.1f;
}
