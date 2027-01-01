// Rigid garment probes. Use double for the original JS arithmetic, then
// explicitly round the deformed surface to float before measuring contact.
using U=unsigned;
using V=double __attribute__((vector_size(16)));
struct Matrix{V c[8];};
struct Entry{double a,b,c,w;};
struct Point{double x,y,z;};
struct Sphere{double x,y,z,r;};
struct Pair{V x,y,z;};
extern "C" unsigned char __heap_base;
extern "C" U base(){return (U(&__heap_base)+15u)&~15u;}
struct Block{Pair pairs[8];double minY,maxY,minZ,maxZ;};
static_assert(sizeof(Block)==416 && sizeof(Matrix)==128 && sizeof(Entry)==32 && sizeof(Sphere)==32);
inline Point sample(const Matrix *matrices,const Entry *input,const U *order,U &p,U stop,double side){
    V xy={0,0};
    double z=0;
    for(;p<stop;p++){
      const V *m=matrices[order[p]].c;
      const Entry v=input[p];
      xy+=v.w*(m[0]*v.a+m[2]*v.b+m[4]*v.c+m[6]);
      z+=v.w*(m[1][0]*v.a+m[3][0]*v.b+m[5][0]*v.c+m[7][0]);
    }
    return Point{side*double(float(xy[0])),double(float(xy[1])),double(float(z))};
}
inline V minV(V a,V b){return (a<b)?a:b;}
inline V maxV(V a,V b){return (a>b)?a:b;}
extern "C" void deform(const Matrix *matrices,const Entry *input,const U *table,U count,
                       double side,Block *field){
 const U *order=table+count;
 U p=0;
 for(U i=0;i<count;){
    Block &b=field[i/16];
    V low={__builtin_inf(),__builtin_inf()},high=-low;
    for(U j=0;j<8&&i<count;j++,i+=2){
      const Point a=sample(matrices,input,order,p,table[i],side);
      // Duplicating a final odd point leaves the contact maximum intact.
      const Point c=i+1<count?sample(matrices,input,order,p,table[i+1],side):a;
      b.pairs[j]=Pair{{a.x,c.x},{a.y,c.y},{a.z,c.z}};
      const V u={a.y,a.z},v={c.y,c.z};
      low=minV(low,minV(u,v));high=maxV(high,maxV(u,v));
    }
    b.minY=low[0];b.maxY=high[0];b.minZ=low[1];b.maxZ=high[1];
 }
}
// Pair adjacent points for each probe. Keep exactly the authored max of
// the sphere contacts. A negative radicand never contributes to that max.
extern "C" void contacts(const Block *field,U count,const Sphere *spheres,double *result){
 for(U j=0;j<7;j++){
   const Sphere q=spheres[j];
   const double r2=q.r*q.r;
   double best=-.014;
   for(U k=0;k<count;k+=16){
     const Block &block=field[k/16];
     if(block.minY-q.y>q.r||block.maxY-q.y< -q.r||
        block.minZ-q.z>q.r||block.maxZ-q.z< -q.r)continue;
     const U stop=count-k>=16?8:(count-k+1)/2;
     for(U i=0;i<stop;i++){
       const Pair &points=block.pairs[i];
       const V y=points.y-q.y,z=points.z-q.z;
       const V d=r2-y*y-z*z;
       if(d[0]>0.){
         const double h=points.x[0]-q.x+__builtin_sqrt(d[0]);
         if(h>best)best=h;
       }
       if(d[1]>0.){
         const double h=points.x[1]-q.x+__builtin_sqrt(d[1]);
         if(h>best)best=h;
       }
     }
   }
   result[j]=best;
 }
}

