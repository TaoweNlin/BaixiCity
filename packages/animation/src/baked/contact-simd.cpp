// Compile with tools/motion21-kernel.mjs. The order inside a blend is fixed,
// and each projected coordinate has the same explicit float32 rounding as
// the CPU contact envelope. Double lanes process two neighbours at a time.
using U=unsigned;
using D=double __attribute__((vector_size(16)));
using F=float __attribute__((vector_size(8)));
#include "pose.h"
struct Matrix { double e[16]; };
struct Local { D x,y,z,w; };
struct Point { D x,y,z; };
struct Sphere { double x,y,z,r; };
struct Tile { U first,count,bones,ids[4],pad; };
struct Field { Point p[8]; double minY,maxY,minZ,maxZ,maxX; U count,pad; };
static_assert(sizeof(Tile)==32 && sizeof(Field)==432 && sizeof(Local)==64);
extern "C" unsigned char __heap_base;
extern "C" U base(){return (U(&__heap_base)+15u)&~15u;}
inline D rounded(D a){return __builtin_convertvector(__builtin_convertvector(a,F),D);}
inline D low(D a,D b){return __builtin_wasm_pmin_f64x2(a,b);}
inline D high(D a,D b){return __builtin_wasm_pmax_f64x2(a,b);}
inline double smaller(double a,double b){return a<b?a:b;}
inline double larger(double a,double b){return a>b?a:b;}
inline Point position(const Matrix& m,const Local& p){
 const double *a=m.e;
 return {p.w*(a[0]*p.x+a[4]*p.y+a[8]*p.z+a[12]),
         p.w*(a[1]*p.x+a[5]*p.y+a[9]*p.z+a[13]),
         p.w*(a[2]*p.x+a[6]*p.y+a[10]*p.z+a[14])};
}
template<U N> inline void project(const Tile& t,const Matrix *matrices,const Local *in,double side,Field& out){
 const Matrix &a=matrices[t.ids[0]],&b=matrices[t.ids[1]],&c=matrices[t.ids[2]],&d=matrices[t.ids[3]];
 const Local *v=in+t.first;
 D minY={__builtin_inf(),__builtin_inf()},maxY=-minY,minZ=minY,maxZ=maxY,maxX=maxY;
 for(U i=0;i<t.count;i++,v+=N){
   Point p=position(a,v[0]);
   if(N>=2){const Point h=position(b,v[1]);p.x+=h.x;p.y+=h.y;p.z+=h.z;}
   if(N>=3){const Point h=position(c,v[2]);p.x+=h.x;p.y+=h.y;p.z+=h.z;}
   if(N>=4){const Point h=position(d,v[3]);p.x+=h.x;p.y+=h.y;p.z+=h.z;}
   p.x=side*rounded(p.x);p.y=rounded(p.y);p.z=rounded(p.z);
   minY=low(minY,p.y);minZ=low(minZ,p.z);maxY=high(maxY,p.y);maxZ=high(maxZ,p.z);maxX=high(maxX,p.x);
   out.p[i]=p;
 }
 out.count=t.count;
 out.minY=smaller(minY[0],minY[1]);out.minZ=smaller(minZ[0],minZ[1]);
 out.maxY=larger(maxY[0],maxY[1]);out.maxZ=larger(maxZ[0],maxZ[1]);out.maxX=larger(maxX[0],maxX[1]);
}
extern "C" void deform(const Tile *tiles,U n,const Matrix *matrices,const Local *in,double side,Field *out){
 for(U i=0;i<n;i++){
   const Tile &t=tiles[i];
   switch(t.bones){
     case 1:project<1>(t,matrices,in,side,out[i]);break;
     case 2:project<2>(t,matrices,in,side,out[i]);break;
     case 3:project<3>(t,matrices,in,side,out[i]);break;
     case 4:project<4>(t,matrices,in,side,out[i]);break;
   }
 }
}
extern "C" void contacts(const Field *field,U n,const Sphere *probes,U count,double *out,double floor){
 for(U j=0;j<count;j++){
   const Sphere q=probes[j];
   const double r2=q.r*q.r;
   double best=floor;
   for(U i=0;i<n;i++){
     const Field& b=field[i];
     if(b.maxX-q.x+q.r<best||b.minY-q.y>q.r||q.y-b.maxY>q.r||
        b.minZ-q.z>q.r||q.z-b.maxZ>q.r)continue;
     D upper={best,best};
     for(U k=0;k<b.count;k++){
       const Point p=b.p[k];
       const D y=p.y-q.y,z=p.z-q.z;
       const D d=r2-y*y-z*z;
       const D h=p.x-q.x+__builtin_wasm_sqrt_f64x2(d);
       upper=high(upper,d>0.?h:upper);
     }
     best=larger(upper[0],upper[1]);
   }
   out[j]=best;
 }
}
#include "limb.h"
#include "chains.h"
#include "reach.h"
