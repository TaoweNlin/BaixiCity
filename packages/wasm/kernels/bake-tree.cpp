// Freestanding WebAssembly. Nodes are directly readable by the WebGPU
// trace kernel. Tree topology, face order and f32 bounds must be identical
// to the JavaScript worker reference, including coincident centroid ties.
using U=unsigned;
using V=float __attribute__((vector_size(16)));
constexpr U BINS=12,LEAF_SIZE=5;
constexpr float INF=__builtin_inff();
extern "C" unsigned char __heap_base;
extern "C" U base(){return (U(&__heap_base)+15u)&~15u;}
extern "C" U lanes(){return sizeof(V)/sizeof(float);}
inline V vmin(V a,V b){return __builtin_wasm_min_f32x4(a,b);}
inline V vmax(V a,V b){return __builtin_wasm_max_f32x4(a,b);}

struct Vertex{V xyz,normal;};
struct Node{float x,y,z;U escape;float X,Y,Z;U leaf;};
struct Box{
 V lo,hi;
 void clear(){lo=V{INF,INF,INF,INF};hi=-lo;}
 void add(Box b){lo=vmin(lo,b.lo);hi=vmax(hi,b.hi);}
 // Split costs use double even though the original positions and output
 // bounds are floats. Rounding the centroids changes the order of ties.
 double center(U k)const{return double(lo[k])+hi[k];}
 double area()const{
   const double x=double(hi[0])-lo[0],y=double(hi[1])-lo[1],z=double(hi[2])-lo[2];
   return x*y+y*z+z*x;
 }
};
static_assert(sizeof(Node)==32 && sizeof(Vertex)==32 && sizeof(Box)==32);
struct Tree{
 const Box *bounds;
 U *order;
 Node *out;
 U used,depth;
 // Histograms are valid only during a split and shared by all depths.
 Box bucket[BINS];
 U histogram[BINS];
 double cost[BINS];
 U split(U first,U end,double *minimum,double *maximum){
   U axis=3,cut=0;
   double best=INF,start=0,scale=0;
   for(U d=0;d<3;d++){
     const double low=minimum[d],span=maximum[d]-low;
     if(!(span>0))continue;
     const double mul=BINS/span;
     for(U i=0;i<BINS;i++){bucket[i].clear();histogram[i]=0;}
     for(U i=first;i<end;i++){
       const Box b=bounds[order[i]];
       U bin=U((b.center(d)-low)*mul);
       if(bin>=BINS)bin=BINS-1;
       histogram[bin]++;
       bucket[bin].add(b);
     }
     Box sum;
     U n=0;sum.clear();
     for(U i=BINS-1;i>0;i--){
       n+=histogram[i];sum.add(bucket[i]);
       cost[i]=n?sum.area()*n:INF;
     }
     n=0;sum.clear();
     for(U i=0;i<BINS-1;i++){
       n+=histogram[i];sum.add(bucket[i]);
       const double score=n?sum.area()*n+cost[i+1]:INF;
       if(score<best){axis=d;cut=i+1;best=score;start=low;scale=mul;}
     }
   }
   U middle=first;
   if(axis<3)for(U i=first;i<end;i++){
     const U id=order[i];
     if((bounds[id].center(axis)-start)*scale>=cut)continue;
     order[i]=order[middle];order[middle++]=id;
   }
   return middle;
 }
 void build(U first,U end,U level){
   const U slot=used++,length=end-first;
   if(level>depth)depth=level;
   Box sum;sum.clear();
   double lo[3]={INF,INF,INF},hi[3]={-INF,-INF,-INF};
   for(U i=first;i<end;i++){
     const Box b=bounds[order[i]];
     sum.add(b);
     for(U d=0;d<3;d++){
       const double mid=b.center(d);
       if(mid<lo[d])lo[d]=mid;
       if(mid>hi[d])hi[d]=mid;
     }
   }
   Node &node=out[slot];
   node={sum.lo[0],sum.lo[1],sum.lo[2],0,sum.hi[0],sum.hi[1],sum.hi[2],0};
   if(length<=LEAF_SIZE){
     node.leaf=(length<<28)|first;
   }else{
     U mid=level<32?split(first,end,lo,hi):first;
     if(mid==first||mid==end)mid=first+(length>>1);
     build(first,mid,level+1);
     build(mid,end,level+1);
   }
   node.escape=used;
 }
};
extern "C" U construct(const Vertex *vertices,const U *indices,U count,
                       Box *bounds,U *order,Node *nodes){
 for(U i=0;i<count;i++){
   const V a=vertices[indices[i*3]].xyz,b=vertices[indices[i*3+1]].xyz,c=vertices[indices[i*3+2]].xyz;
   bounds[i]={vmin(vmin(a,b),c),vmax(vmax(a,b),c)};
   order[i]=i;
 }
 Tree tree;
 tree.bounds=bounds;tree.order=order;tree.out=nodes;
 tree.used=tree.depth=0;
 tree.build(0,count,1);
 return tree.depth;
}

