// Optional light bake for the real-time viewer. Offline only, no CPU tracing in the game.
// Compile against Embree 4. Positions in the pavilion's metre-based construction frame.
#include <cmath>
#include <cstdint>
#include <algorithm>
#include <cstdio>
#include <embree4/rtcore.h>
struct Vec {
    float x,y,z;
    Vec operator +(const Vec &v) const {return {x+v.x,y+v.y,z+v.z};}
    Vec operator -(const Vec &v) const {return {x-v.x,y-v.y,z-v.z};}
    Vec operator *(float w) const {return {x*w,y*w,z*w};}
    Vec cross(Vec v) const {return {y*v.z-z*v.y,z*v.x-x*v.z,x*v.y-y*v.x};}
    float dot(Vec v) const {return x*v.x+y*v.y+z*v.z;}
    Vec unit() const {return (*this)*(1.f/std::sqrt(std::max(dot(*this),1.e-24f)));}
};
struct Area {
    RTCDevice device;
    RTCScene scene;
};
static Area air;
extern "C" int setup(int n, int nf,const float *vert, const uint32_t *tri) {
    air.device=rtcNewDevice("threads=4");
    if(!air.device)return 1;
    air.scene=rtcNewScene(air.device);
    RTCGeometry geometry=rtcNewGeometry(air.device,RTC_GEOMETRY_TYPE_TRIANGLE);
    rtcSetSharedGeometryBuffer(geometry,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,vert,0,sizeof(float)*4,n);
    rtcSetSharedGeometryBuffer(geometry,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,tri,0,sizeof(uint32_t)*3,nf);
    rtcCommitGeometry(geometry);
    rtcAttachGeometry(air.scene,geometry);
    rtcReleaseGeometry(geometry);
    rtcCommitScene(air.scene);
    return static_cast<int>(rtcGetDeviceError(air.device));
}
extern "C" void done(){
    rtcReleaseScene(air.scene);
    rtcReleaseDevice(air.device);
}
static inline float distance(Vec origin,Vec direction,float maximum){
    RTCRayHit query;
    auto &ray=query.ray;
    ray.org_x=origin.x;ray.org_y=origin.y;ray.org_z=origin.z;
    ray.dir_x=direction.x;ray.dir_y=direction.y;ray.dir_z=direction.z;
    ray.tnear=0.0015f;ray.tfar=maximum;ray.mask=0xffffffff;ray.flags=0;ray.time=0.f;
    ray.id=0;
    query.hit.geomID=RTC_INVALID_GEOMETRY_ID;
    rtcIntersect1(air.scene,&query);
    return query.hit.geomID==RTC_INVALID_GEOMETRY_ID ? maximum : ray.tfar;
}
static inline bool lit(Vec o, Vec d){
    RTCRay ray;
    ray.org_x=o.x;ray.org_y=o.y;ray.org_z=o.z;
    ray.dir_x=d.x;ray.dir_y=d.y;ray.dir_z=d.z;
    ray.tnear=.0015f;ray.tfar=48.f;ray.mask=0xffffffff;ray.flags=0;ray.time=0.f;ray.id=0;
    rtcOccluded1(air.scene,&ray);
    return ray.tfar>=0;
}
extern "C" void probe(int count, int samples, const Vec *p, const Vec *normal, float *result, float range,float eps,int atlas){
    Vec disk[192],sun[12];
    const int rays=std::min(192,samples),moon=std::min(10,std::max(3,samples/5));
    Vec light=Vec{-.58f,.75f,.84f}.unit();
    for(int i=0;i<rays;i++){
        float f=(i+.5f)/rays;
        disk[i]={std::sqrt(f)*std::cos(i*2.399963f),std::sqrt(f)*std::sin(i*2.399963f),std::sqrt(1.f-f)};
    }
    for(int i=0;i<moon;i++){
        float angle=i*2.39996f,r=.128f*std::sqrt((i+.25f)/moon);
        sun[i]=(light+Vec{r*std::cos(angle),r*std::sin(angle),0.f}).unit();
    }
    #pragma omp parallel for num_threads(4) schedule(dynamic,256)
    for (int i=0;i<count;i++){
        Vec n=normal[i].unit();
        if(n.dot(n)<.77f)n=Vec{0,0,1};
        Vec u=n.cross(std::abs(n.y)<.91f?Vec{0,1,0}:Vec{1,0,0}).unit();
        Vec v=n.cross(u);
        Vec q=p[i]+n*eps;
        float ao=0.f,moonlight=0.f;
        for(int j=0;j<rays;j++){
            const Vec &k=disk[j];
            Vec d=u*k.x+v*k.y+n*k.z;
            float t=distance(q,d,range)/range;
            // A contact shadow dies off rapidly beyond the nearest features.
            ao+=1.f/(1.f+6.f*t)-.142857f;
        }
        for(int j=0;j<moon;j++)moonlight+=lit(q,sun[j])?1.f:0.f;
        result[i*2]=std::clamp(1.f-1.19f*ao/rays,0.f,1.f);
        result[i*2+1]=moonlight/moon;
    }
}
