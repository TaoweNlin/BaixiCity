// Strict binary64 CPU visibility bounds, before the existing GPU cull.
// Keep rectangle support, arithmetic order, margins and rejection relation
// identical to pass-mask.js. No float contraction or relaxed SIMD math.
using U=unsigned;
using D=double;

struct Page {
 D box[6];
 U first,jobs,pairs,bounded;
};
struct Item { U offset,n; };
struct Row { U pointer,delta,slot,band; };
// Two independent adjacent frustum planes per lane pair. The sign tests
// choose the same six support coordinates as JS, including +/-0 inputs.
using D2=D __attribute__((ext_vector_type(2)));
using M2=long long __attribute__((ext_vector_type(2)));
struct Plane{ D2 x,y,z,w,margin; M2 sx,sy,sz; };
static inline D2 support(M2 negative,D lo,D hi){
 const D2 low={lo,lo},high={hi,hi};
 return negative?low:high;
}
static_assert(sizeof(Page)==64 && sizeof(Row)==16 && sizeof(Item)==8);

static inline U maskOf(const Page& page,const Plane* planes,U active) {
 if(!page.bounded||!active)return 31;
 U mask=31;
 for(U j=0;j<5;j++){
  const U flag=1u<<j;
  if(!(active&flag))continue;
  const Plane* p=planes+j*3;
  for(U i=0;i<3;i++){
   const Plane& q=p[i];
   const D2 v=q.x*support(q.sx,page.box[0],page.box[3]);
   const D2 w=q.y*support(q.sy,page.box[1],page.box[4]);
   const D2 u=q.z*support(q.sz,page.box[2],page.box[5]);
   const D2 d=v+w+u+q.w;
   const D2 pad=.005+2.e-6*(__builtin_elementwise_abs(v)+__builtin_elementwise_abs(w)+__builtin_elementwise_abs(u)+q.margin);
   const M2 clip=d < -pad;
   if(clip[0]||clip[1]){mask^=flag;break;}
  }
 }
 return mask;
}

extern "C" U packets(Row* rows,U count,U* sums,U size,const D* input,U active){
 Plane p[15];
 for(U j=0;j<5;j++)if(active&(1u<<j)){
  for(U i=j*3;i<j*3+3;i++){
   const D* q=input+i*8;
   const D2 x={q[0],q[4]},y={q[1],q[5]},z={q[2],q[6]},w={q[3],q[7]};
   p[i]={x,y,z,w,__builtin_elementwise_abs(w),x<0.,y<0.,z<0.};
  }
 }
 __builtin_memset(sums,0,size*sizeof(U));
 U issued=0;
 for(U i=0;i<count;i++){
  Row& r=rows[i];
  if(!r.pointer)return ~0u;
  const Page& page=*reinterpret_cast<const Page*>(r.pointer);
  const U mask=maskOf(page,p,active);
  const Item* item=reinterpret_cast<const Item*>(&page+1);
  const Item* end=item+page.pairs;
  for(;item<end;item++){
   const U k=item->offset;
   if(k>=size-1u)return ~0u;
   sums[k]+=item->n;
   sums[k+1]|=mask;
  }
  r.delta=page.first-issued;
  issued+=page.jobs;
  r.pointer=issued;
 }
 return issued;
}
