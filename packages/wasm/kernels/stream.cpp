// Offline-capable freestanding Wasm. No runtime, imports or system calls.
// The exported slab belongs to the caller, dimensions are validated in JS.
// 32-byte core, optional metadata, and a portable 48-byte reference format. Input spans are de-interleaved.
using u32=unsigned int;
using i16=short;
using u16=unsigned short;
using vec4=float __attribute__((vector_size(16)));
#include "subd.h"
extern "C" unsigned char __heap_base;
extern "C" u32 base(){return ((u32)&__heap_base+31u)&~31u;}
// Expand compact normalized plant and prop streams directly from typed
// buffers. The temporary integer span comes after the destination and is
// recycled by the next input attribute. All integer divisions here match the
// normalized vertex attribute rules, including the asymmetric negative range.
template<typename T, int peak> static void channel(float* __restrict dst,u32 n,const T* src){
 for(u32 i=0;i<n;i++){
   float x=float(src[i])/float(peak);
   dst[i]=x < -1.f?-1.f:x;
 }
}
extern "C" void expand(float* dst,u32 n,u32 tag){
 const void* data=dst+n;
 if(tag==1)channel<unsigned char,255>(dst,n,(const unsigned char*)data);
 if(tag==2)channel<signed char,127>(dst,n,(const signed char*)data);
 if(tag==3)channel<unsigned short,65535>(dst,n,(const unsigned short*)data);
 if(tag==4)channel<short,32767>(dst,n,(const short*)data);
}
static float ab(float x){return __builtin_fabsf(x);}
static short sn(float x){
 const float t=x*32767.f;
 return (short)(t<0?t-.5f:t+.5f);
}
static u16 half(float x){
 union {float f; u32 i;} v{x};
 const u32 sign=(v.i>>16)&0x8000u;
 const int exp=int((v.i>>23)&255u)-112;
 u32 mantissa=v.i&0x7fffffu;
 if(exp<=0){
   if(exp<-10)return sign;
   mantissa=(mantissa|0x800000u)>>(1-exp);
   return sign+((mantissa+4096u)>>13);
 }
 if(exp>30)return sign+0x7bffu;
 return sign+(exp<<10)+((mantissa+4096u)>>13);
}
struct Primary {
 float p[3];
 i16 oct[2];
 float uv[2];
 u16 rgb[4];
};
struct Vertex:Primary{float aux[4];};
static_assert(sizeof(Primary)==32&&sizeof(Vertex)==48);
static inline void core(Primary& v,u32 i,const float* p,const float* normal,
   const float* tex,const float* tint,u32 colors){
  for(u32 j=0;j<3;j++)v.p[j]=p[i*3+j];
  float x=0,y=1,z=0;
  if(normal){x=normal[i*3];y=normal[i*3+1];z=normal[i*3+2];}
  const float m=1.f/(ab(x)+ab(y)+ab(z)+1e-24f);
  x*=m;y*=m;
  if(z<0.f){
    float a=x;
    x=__builtin_copysignf(1.f-ab(y),x);
    y=__builtin_copysignf(1.f-ab(a),y);
  }
  v.oct[0]=sn(x);v.oct[1]=sn(y);
  v.uv[0]=tex?tex[i*2]:0;v.uv[1]=tex?tex[i*2+1]:0;
  for(u32 j=0;j<4;j++)v.rgb[j]=tint&&j<colors?half(tint[i*colors+j]):0x3c00;
}
static inline void panel(Primary& v,float* a,const float* p){
 if(a[3]<1.f||a[3]>=8.f||!(p[3]>0.f))return;
 v.uv[0]=p[0];v.uv[1]=p[1];
 const float width=(float)(u32)(ab(p[2])*1000.f+.5f);
 a[0]=(width+a[0])*(p[2]<0.f?-1.f:1.f);
 a[1]+=(float)(u32)(p[3]*1000.f+.5f);
}
// Keep the portable 48-byte ABI available to consumers and parity tests.
extern "C" void pack(Vertex* __restrict out,u32 n,const float* p,const float* normal,
   const float* tex,const float* tint,u32 colors,const float* aux,u32 extra){
 for(u32 i=0;i<n;i++){
  Vertex& v=out[i];core(v,i,p,normal,tex,tint,colors);
  for(u32 j=0;j<4;j++)v.aux[j]=aux&&j<extra?aux[i*extra+j]:0;
 }
}
extern "C" void panels(Vertex* __restrict out,u32 n,const float* footprint){
 for(u32 i=0;i<n;i++)panel(out[i],out[i].aux,footprint+i*4);
}
// One allocation with a common 32-byte stream for colour, depth, the
// height survey and both sun maps. Append only authored float attributes.
// A vehicle tag is a single float. Panels retain their full four channels.
extern "C" u32 streams(Primary* __restrict out,u32 n,const float* p,const float* normal,
   const float* tex,const float* tint,u32 colors,const float* aux,u32 extra,const float* footprint){
 for(u32 i=0;i<n;i++)core(out[i],i,p,normal,tex,tint,colors);
 if(!aux||!extra)return 0;
 float* data=reinterpret_cast<float*>(out+n);
 if(extra==1&&!footprint){
   for(u32 i=0;i<n;i++)data[i]=aux[i];
   return 1;
 }
 for(u32 i=0;i<n;i++){
   float* a=data+i*4;
   for(u32 j=0;j<4;j++)a[j]=j<extra?aux[i*extra+j]:0;
   if(footprint)panel(out[i],a,footprint+i*4);
 }
 return 4;
}
// Batches of four world-space bounds. SoA inside each 4-wide cluster.
// Planes are unit length with inside >= 0. Return a byte mask per group.
// This is used to reject entire districts before their draw data is built.
extern "C" u32 visibility(const vec4* ranges,u32 groups,const float* planes,unsigned char* masks){
 u32 nonempty=0;
 for(u32 i=0;i<groups;i++){
  vec4 x=ranges[i*4],y=ranges[i*4+1],z=ranges[i*4+2],r=ranges[i*4+3];
  auto ok=(r>=0.f);
  for(u32 p=0;p<6;p++){
   auto v=planes+p*4;
   vec4 q=(x*v[0]+y*v[1])+(z*v[2]+r);
   ok&=(q>=-v[3]);
  }
  u32 mask=__builtin_wasm_bitmask_i32x4(ok);
  masks[i]=(unsigned char)mask;
  nonempty+=__builtin_popcount(mask);
 }
 return nonempty;
}
// Extract the direction and inverse lengths of instance normals in parallel.
// Each std430-aligned record is a 3 row affine matrix, per-instance colour,
// local bound center and radius. No loss from packing large seed numbers.
extern "C" void instances(float* dst,const float* matrices,const float* colors,u32 count,const float* bounds){
 for(u32 n=0;n<count;n++){
  const float* m=matrices+16*n;
  float* out=dst+20*n;
  float longest2=0;
  for(u32 j=0;j<3;j++){
    out[j*4]=m[j];out[j*4+1]=m[4+j];out[j*4+2]=m[8+j];out[j*4+3]=m[12+j];
    out[12+j]=colors?colors[3*n+j]:1.f;
    out[16+j]=m[j]*bounds[0]+m[j+4]*bounds[1]+m[j+8]*bounds[2]+m[12+j];
    const float* a=m+4*j;
    const float l=a[0]*a[0]+a[1]*a[1]+a[2]*a[2];
    longest2=l>longest2?l:longest2;
  }
  out[15]=0.f;
  out[19]=bounds[3]*__builtin_sqrtf(longest2);
 }
}

// Bake a primitive's repeated placements into one material-local mesh.
// Match Vector3.applyMatrix4, applyNormalMatrix and the metre-space UV
// rules exactly. All arithmetic up to the final stores uses doubles.
extern "C" void fuse(
 float* __restrict result, u32 total, u32 offset, u32 count, u32 repetitions,
 const float* __restrict primitive, const double* __restrict rows, u32 metric){
 const float* srcN=primitive+count*3;
 const float* tex=srcN+count*3;
 float* dstN=result+total*3;
 float* uv=dstN+total*3;
 float* rgb=uv+total*2;
 for(u32 j=0;j<repetitions;j++){
   const double* m=rows+j*32;
   const double* normal=m+16;
   const double* scale=m+25;
   const double* tint=m+28;
   for(u32 i=0;i<count;i++){
     const u32 v=offset+j*count+i;
     const double x=primitive[3*i],y=primitive[3*i+1],z=primitive[3*i+2];
     const double inv=1./(m[3]*x+m[7]*y+m[11]*z+m[15]);
     for(u32 k=0;k<3;k++){
       result[v*3+k]=(m[k]*x+m[4+k]*y+m[8+k]*z+m[12+k])*inv;
       rgb[3*v+k]=tint[k];
     }
     const double a=srcN[i*3],b=srcN[i*3+1],c=srcN[i*3+2];
     const double u=normal[0]*a+normal[3]*b+normal[6]*c;
     const double r=normal[1]*a+normal[4]*b+normal[7]*c;
     const double w=normal[2]*a+normal[5]*b+normal[8]*c;
     const double len=__builtin_sqrt(u*u+r*r+w*w);
     const double gain=len>0.?1./len:1.;
     dstN[v*3]=u*gain;dstN[v*3+1]=r*gain;dstN[v*3+2]=w*gain;
     uv[v*2]=tex[i*2]*(metric?.5*scale[__builtin_fabs(a)>.91?2:0]:1.);
     uv[v*2+1]=tex[i*2+1]*(metric?.5*scale[__builtin_fabs(b)>.91?2:1]:1.);
   }
 }
}

// The light, reflection and colour passes all consume the same packed
// vertex. Collapse a vertex only after comparing EVERY word of that
// representation, including seams, custom charts, colour and occlusion.
// Remapping the index stream preserves triangle order and subset offsets.
extern "C" u32 compact(u32* data,u32 n,u32 extra,u32* map,u32 capacity){
 if(!n||capacity<=n||(capacity&(capacity-1))||(extra!=0&&extra!=1&&extra!=4))return n;
 u32* table=map+n;
 for(u32 k=0;k<capacity;k++)table[k]=0;
 const u32 mask=capacity-1,offset=n*8;
 u32 distinct=0;
 for(u32 i=0;i<n;i++){
   const u32* base=data+8*i;
   const u32* props=data+offset+i*extra;
   u32 key=2166136261u;
   for(u32 k=0;k<8;k++)key=(key^base[k])*16777619u;
   for(u32 k=0;k<extra;k++)key=(key^props[k])*16777619u;
   key=(key^(key>>16))*0x7feb352du;
   u32 slot=(key^(key>>15))&mask;
   for(;;){
     if(table[slot]==0){table[slot]=i+1;map[i]=distinct++;break;}
     const u32 j=table[slot]-1;
     u32 diff=0;
     for(u32 k=0;k<8;k++)diff|=base[k]^data[8*j+k];
     for(u32 k=0;k<extra;k++)diff|=props[k]^data[offset+extra*j+k];
     if(diff==0){map[i]=map[j];break;}
     slot=(slot+1)&mask;
   }
 }
 if(100u*distinct>=98u*n&&!(n>65535&&distinct<=65535))return n;
 u32 next=0;
 for(u32 i=0;i<n;i++)if(map[i]==next){
   if(next!=i)for(u32 k=0;k<8;k++)data[8*next+k]=data[8*i+k];
   next++;
 }
 if(extra){
   next=0;
   for(u32 i=0;i<n;i++)if(map[i]==next){
     for(u32 k=0;k<extra;k++)data[8*distinct+next*extra+k]=data[offset+i*extra+k];
     next++;
   }
 }
 return distinct;
}

// A chart owns three independent corners. Keep the native split streams
// intact, including their half-float payloads, auxiliary labels and paint.
// Input may be the previous pack result in this same slab. No heap or
// per-vertex JS bridge. Preserve all original indices when baking a patch.
using lane4 = u32 __attribute__((vector_size(16),aligned(4)));
extern "C" u32 corners(u32* __restrict dst,const u32* __restrict src,u32 count,u32 width,
 const u32* __restrict ids,u32 n,u32 preserve){
 if(width!=0&&width!=1&&width!=4)return 0;
 const u32 first=preserve?count:0, all=first+n;
 const lane4 *v=reinterpret_cast<const lane4*>(src);
 lane4 *out=reinterpret_cast<lane4*>(dst);
 const u32 *aux=src+8*count;
 u32 *extra=dst+8*all;
 if(preserve){
    for(u32 j=0;j<2*count;j++)out[j]=v[j];
    for(u32 j=0;j<width*count;j++)extra[j]=aux[j];
 }
 for(u32 i=0;i<n;i++){
    const u32 k=ids[i], j=first+i;
    if(k>=count)return 0;
    out[j*2]=v[k*2];out[j*2+1]=v[k*2+1];
    if(width==1)extra[j]=aux[k];
    else if(width==4)reinterpret_cast<lane4*>(extra)[j]=reinterpret_cast<const lane4*>(aux)[k];
 }
 return all;
}
