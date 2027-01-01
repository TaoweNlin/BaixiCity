// IEEE-754 equivalent to the JS garment pass. The material evolves in
// Float32 buffers. Constraint expressions retain double precision,
// in the original Gauss-Seidel order. No relaxed math or contraction.
using U = unsigned;
using F = float;
using D = double;
static inline D maxd(D a,D b){return a>b?a:b;}
static inline D mind(D a,D b){return a<b?a:b;}
static inline D root(D a){return __builtin_sqrt(a);}
static inline D diff(const F* p,U a,U b){return D(p[a])-D(p[b]);}

struct Edge { U a,b; F lo2,hi2,lo,hi,sum,lambda; };
struct Panel {
 U count,ordinary;
 Edge* edges;
 F *mobility,*points,*store;
 D *guard;
 U *fanWords,*blocks;
 unsigned char* dirty;
 U begin,end,epoch,coarse;
};
struct Fabric {
 U size,groups,faces,stitches;
 U *vertex,*cluster,*bone,*triangles,*rule;
 D *weight,*matrices,*blend,*detail;
 F *rest,*normal,*position,*result,*inverse,*target,*shaped,*before,*after;
 Panel *main,*seams;
 const F* constNormal;
};
static_assert(sizeof(Edge)==32 && sizeof(Panel)==56 && sizeof(Fabric)==100);

// Blend X and Y in independent double-precision lanes. Inputs and rows
// are 16-byte aligned. XYZ output is tightly packed with a 12-byte stride.
using XY=D __attribute__((vector_size(16),may_alias));
using Output=F __attribute__((vector_size(8),aligned(4),may_alias));
static void project(Fabric& c,U present){
 for(U i=0;i<c.groups;i++){
    D* A=c.blend+i*12;
    XY w0={0,0},w1=w0,w2=w0,w3=w0;
    D z0=0,z1=0,z2=0,z3=0;
    for(U k=i*4;k<i*4+4;k++){
       const D w=c.weight[k];
       if(w==0)continue;
       const D* m=c.matrices+c.bone[k];
       const XY* v=reinterpret_cast<const XY*>(m);
       w0+=v[0]*w;w1+=v[2]*w;w2+=v[4]*w;w3+=v[6]*w;
       z0+=m[2]*w;z1+=m[6]*w;z2+=m[10]*w;z3+=m[14]*w;
    }
    XY* rows=reinterpret_cast<XY*>(A);
    rows[0]=w0;rows[1]=w1;rows[2]=w2;rows[3]=w3;
    A[8]=z0;A[9]=z1;A[10]=z2;A[11]=z3;
    // The inverse only converts the finished surface back to bind space.
    // Internal steps still advance every cloth, seam, and contact constraint.
    if(!present)continue;
    const D a=w0[0],b=w1[0],r=w2[0],d=w0[1],e=w1[1],f=w2[1],g=z0,h=z1,k=z2;
    const D x=e*k-f*h,y=f*g-d*k,z=d*h-e*g,det=a*x+b*y+r*z;
    const D t=__builtin_fabs(det)>.025?1.0/det:0;
    F* out=c.inverse+i*9;
    out[0]=x*t;out[1]=(r*h-b*k)*t;out[2]=(b*f-r*e)*t;
    out[3]=y*t;out[4]=(a*k-r*g)*t;out[5]=(r*d-a*f)*t;
    out[6]=z*t;out[7]=(b*g-a*h)*t;out[8]=(a*e-b*d)*t;
 }
 for(U i=0;i<c.size;i++){
    const D* A=c.blend+c.cluster[i]*12;
    const F* p=c.rest+3*i;
    const D x=p[0],y=p[1],z=p[2];
    F* out=c.target+3*i;
    const XY* rows=reinterpret_cast<const XY*>(A);
    *reinterpret_cast<Output*>(out)=__builtin_convertvector(x*rows[0]+y*rows[1]+z*rows[2]+rows[3],Output);
    out[2]=x*A[8]+y*A[9]+z*A[10]+A[11];
 }
}

static inline void apply(F* x,U a,U b,D dx,D dy,D dz,D scale,const F* move){
 const D i=scale*move[a],j=scale*move[b];
 x[a]+=dx*i;x[a+1]+=dy*i;x[a+2]+=dz*i;
 x[b]-=dx*j;x[b+1]-=dy*j;x[b+2]-=dz*j;
}

// Each block stores the latest sweep in which *any* incident vertex
// changed. A skipped block was inside its strain interval on the previous
// visit and none of its endpoints has changed since then. A write marks
// both earlier and later neighbours immediately. The subsequent guards
// are looser than the ordinary intervals and use the very same order.
static constexpr U Width=8;
// Compiled once by compileClothFans. Larger tables use complete U32 lists.
struct Fan {U stamp;unsigned short rows[8];U extra;};
static_assert(sizeof(Fan)==24);
static inline void wake(Panel& p,U index,U stamp){
 // index is the XYZ offset (3*vertex). Each header has six U32 words.
 Fan& f=*reinterpret_cast<Fan*>(p.fanWords+index*2);
 const U step=stamp+p.epoch;
 if(f.stamp==step)return;
 f.stamp=step;
 if(!f.extra){
   for(U j=0;j<8;j++)p.dirty[f.rows[j]]=stamp;
 }else{
   const U at=f.extra,n=p.blocks[at-1];
   for(U j=0;j<n;j++)p.dirty[p.blocks[at+j]]=stamp;
 }
}

// A build-time suffix of long-range tethers has zero lower bound and
// an upper bound wider than the singularity guard. Specialise whole
// blocks only. Mixed blocks keep the original two-sided test.
template<bool upperOnly>
__attribute__((always_inline)) static inline void strainBlock(Panel& p,U from,U to,U sweep,bool backwards,D compliance){
 F* x=p.points;
 for(U j=0;j<to-from;j++){
   Edge& e=p.edges[backwards?to-1-j:from+j];
   if(!sweep)e.lambda=0;
   const U a=e.a,b=e.b;
   const D dx=diff(x,a,b),dy=diff(x,a+1,b+1),dz=diff(x,a+2,b+2);
   const D sq=dx*dx+dy*dy+dz*dz;
   if constexpr(upperOnly){
     if(sq<=e.hi2)continue;
   }else if((sq>=e.lo2&&sq<=e.hi2)||sq<1.e-15)continue;
   const D len=root(sq);
   const bool lower=!upperOnly&&sq<e.lo2;
   const D error=(lower?e.lo:e.hi)-len,alpha=compliance*(lower?1.8:1);
   const D prior=e.lambda;
   const D change=(error-alpha*prior)/(e.sum+alpha);
   const D lambda=lower?maxd(0,prior+change):mind(0,prior+change);
   const D scale=(lambda-prior)/len;
   e.lambda=lambda;
   apply(x,a,b,dx,dy,dz,scale,p.mobility);
   wake(p,a,sweep+1);wake(p,b,sweep+1);
 }
}
static void relax(Panel& p,const F* target,D memory,D compliance,D travel,U passes){
 F* x=p.points;
 const U count=p.end;
 for(U i=p.begin;i<count;i++)x[i]=target[i]+memory*p.store[i];
 const U groups=(p.count+Width-1)/Width;
 __builtin_memset(p.dirty,0,groups);
 // Eight or fewer sweeps; leave the upper eight stamps unused. A
 // separate epoch avoids clearing the incidence table every frame.
 p.epoch+=16;
 if(!p.epoch)for(U i=p.begin;i<count;i+=3)p.fanWords[i*2]=0;
 for(U sweep=0;sweep<passes;sweep++){
    const bool backwards=sweep&1;
    for(U block=0;block<groups;block++){
       const U row=backwards?groups-1-block:block;
       if(p.dirty[row]<sweep)continue;
       const U from=row*Width,to=p.count<from+Width?p.count:from+Width;
       if(from>=p.coarse)strainBlock<true>(p,from,to,sweep,backwards,compliance);
       else strainBlock<false>(p,from,to,sweep,backwards,compliance);
    }
 }
 const U base=(p.ordinary+Width-1)/Width;
 for(U sweep=0;sweep<3;sweep++){
   for(U block=0;block<base;block++){
      const U row=sweep==1?block:base-1-block;
      if(p.dirty[row]<sweep+passes)continue;
      const U from=row*Width,to=p.ordinary<from+Width?p.ordinary:from+Width;
      for(U j=0;j<to-from;j++){
      const U k=sweep==1?from+j:to-1-j;
      const Edge& e=p.edges[k];const U a=e.a,b=e.b;
      const D dx=diff(x,a,b),dy=diff(x,a+1,b+1),dz=diff(x,a+2,b+2);
      const D sq=dx*dx+dy*dy+dz*dz;
      const D* g=p.guard+4*k;
      if((sq<=g[1]&&sq>=g[0])||sq<1.e-14)continue;
      const D goal=sq>e.hi2?g[3]:g[2];
      const D scale=(goal/root(sq)-1)*.76/(e.sum+.005);
      apply(x,a,b,dx,dy,dz,scale,p.mobility);
      wake(p,a,passes+sweep+1);wake(p,b,passes+sweep+1);
      }
   }
 }
 for(U i=p.begin;i<count;i+=3){
    const D dx=D(x[i])-target[i],dy=D(x[i+1])-target[i+1],dz=D(x[i+2])-target[i+2];
    const D sq=dx*dx+dy*dy+dz*dz;
    const D scale=sq>travel*travel?travel/root(sq):1;
    p.store[i]=dx*scale;p.store[i+1]=dy*scale;p.store[i+2]=dz*scale;
 }
}

static void sew(Fabric& c){
 F* x=c.shaped;
 F* offset=c.main->store;
 const F* target=c.target;
 for(U i=0;i<3*c.size;i++)x[i]=D(target[i])+offset[i];
 for(U i=0;i<c.stitches;i++){
   const U* step=c.rule+5*i;
   const U code=step[0],k=step[1],a=step[2],b=step[3],g=step[4];
   const D* w=c.detail+4*i;
   if(code==0){
      const D p=diff(x,b,a),q=diff(x,b+1,a+1),s=diff(x,b+2,a+2);
      const D d=diff(x,g,a),e=diff(x,g+1,a+1),f=diff(x,g+2,a+2);
      const D u=q*f-s*e,v=s*d-p*f,z=p*e-q*d;
      const D scale=w[3]/maxd(1e-8,root(u*u+v*v+z*z));
      x[k]=w[0]*x[a]+w[1]*x[b]+w[2]*x[g]+scale*u;
      x[k+1]=w[0]*x[a+1]+w[1]*x[b+1]+w[2]*x[g+1]+scale*v;
      x[k+2]=w[0]*x[a+2]+w[1]*x[b+2]+w[2]*x[g+2]+scale*z;
   }else for(U j=0;j<3;j++){
      if(code==1)x[k+j]=x[a+j]*w[0]+x[b+j]*w[1];
      else if(code==2)x[k+j]=D(target[k+j])+offset[a+j];
      else if(code==3)x[k+j]=.87*(x[a+j]*w[0]+target[b+j]*w[1])+.13*target[k+j];
   }
   for(U j=0;j<3;j++)offset[k+j]=D(x[k+j])-target[k+j];
 }
}

// The two lanes are the same triangle before and after strain. Keeping
// both in lockstep preserves the original per-vertex accumulation order
// and all Float32 rounding boundaries, including normalization.
using F2=F __attribute__((vector_size(8)));
using D2=D __attribute__((vector_size(16)));
static inline D2 widen(F2 v){return __builtin_convertvector(v,D2);}
static inline F2 roundPair(D2 v){return __builtin_convertvector(v,F2);}
static inline void add(F2* n,U i,D2 v){n[i]=roundPair(widen(n[i])+v);}
static inline void face(const F2* v,F2* n,U a,U b,U c){
 const D2 ax=widen(v[a]),ay=widen(v[a+1]),az=widen(v[a+2]);
 const D2 s=widen(v[b])-ax,t=widen(v[b+1])-ay,u=widen(v[b+2])-az;
 const D2 d=widen(v[c])-ax,e=widen(v[c+1])-ay,f=widen(v[c+2])-az;
 const D2 x=t*f-u*e,y=u*d-s*f,z=s*e-t*d;
 add(n,a,x);add(n,a+1,y);add(n,a+2,z);
 add(n,b,x);add(n,b+1,y);add(n,b+2,z);
 add(n,c,x);add(n,c+1,y);add(n,c+2,z);
}
static inline D difference(D2 v){
 const F2 pair=roundPair(v);
 return D(pair[1])-pair[0];
}
using Quad=F __attribute__((vector_size(16),aligned(4),may_alias));
static void finish(Fabric& c,U present){
 F* offset=c.main->store;
 const F* sew=c.seams->store;
 if(!present){
    for(U j=0;j<c.size*3;j++)offset[j]+=D(sew[j]);
    return;
 }
 F2* pair=reinterpret_cast<F2*>(c.before);
 F2* normals=reinterpret_cast<F2*>(c.after);
 // Both summands are already Float32 and every sum is immediately stored
 // as Float32. Interleave the exact rounded values four at a time.
 U j=0;
 for(;j+4<=c.size*3;j+=4){
    const Quad t=*reinterpret_cast<const Quad*>(c.target+j);
    const Quad a=*reinterpret_cast<const Quad*>(sew+j);
    const Quad h=*reinterpret_cast<const Quad*>(c.shaped+j)+a;
    Quad *v=reinterpret_cast<Quad*>(pair+j);
    v[0]=__builtin_shufflevector(t,h,0,4,1,5);
    v[1]=__builtin_shufflevector(t,h,2,6,3,7);
    *reinterpret_cast<Quad*>(offset+j)+=a;
 }
 for(;j<c.size*3;j++){
    pair[j]=F2{c.target[j],F(D(c.shaped[j])+sew[j])};
    offset[j]+=D(sew[j]);
 }
 __builtin_memset(normals,0,c.size*3*sizeof(F2));
 for(U j=0;j<c.faces;j+=3)face(pair,normals,c.triangles[j],c.triangles[j+1],c.triangles[j+2]);
 for(U i=0;i<c.size;i++){
    const U q=i*3,id=c.vertex[i];
    const D x=offset[q],y=offset[q+1],z=offset[q+2];
    const F* m=c.inverse+c.cluster[i]*9;
    const F* p=c.rest+q;
    F* out=c.position+id;
    // There is no deformation correction when both triples are identical.
    // The fourth coefficient excludes authored +0/-0 components.
    using L=unsigned long long;
    const L aa=__builtin_bit_cast(L,normals[q]);
    const L bb=__builtin_bit_cast(L,normals[q+1]);
    const L cc=__builtin_bit_cast(L,normals[q+2]);
    const U delta=(U(aa)^U(aa>>32))|(U(bb)^U(bb>>32))|(U(cc)^U(cc>>32));
    if(c.constNormal[4*i+3]!=0&&!delta&&x==0&&y==0&&z==0){
       const F* source=c.constNormal+4*i;
       F* dest=c.result+id;
       for(U j=0;j<3;j++){out[j]=p[j];dest[j]=source[j];}
       continue;
    }
    out[0]=p[0]+x*m[0]+y*m[1]+z*m[2];
    out[1]=p[1]+x*m[3]+y*m[4]+z*m[5];
    out[2]=p[2]+x*m[6]+y*m[7]+z*m[8];
    const D2 ax=widen(normals[q]),ay=widen(normals[q+1]),az=widen(normals[q+2]);
    const D2 len=__builtin_wasm_sqrt_f64x2(ax*ax+ay*ay+az*az);
    const D2 eps={1e-8,1e-8};
    const D2 scale=D2{1,1}/(len>eps?len:eps);
    const D dx=difference(ax*scale),dy=difference(ay*scale),dz=difference(az*scale);
    const D d2=dx*dx+dy*dy+dz*dz;
    // sqrt(.333) < .341/.59, so the exact upper clamp wins.
    const D gain=d2<=.333?.59:mind(.59,.341/maxd(.01,root(d2)));
    const F* normal=c.normal+q;
    const D u=normal[0]+gain*(dx*m[0]+dy*m[1]+dz*m[2]);
    const D v=normal[1]+gain*(dx*m[3]+dy*m[4]+dz*m[5]);
    const D w=normal[2]+gain*(dx*m[6]+dy*m[7]+dz*m[8]);
    const D k=1/maxd(.00001,root(u*u+v*v+w*w));
    F* result=c.result+id;
    result[0]=u*k;result[1]=v*k;result[2]=w*k;
 }
}

extern "C" void dress(Fabric* c,D decay,D alpha,D travel,D edgeDecay,D edgeAlpha,D edgeTravel,U present){
 project(*c,present);
 relax(*c->main,c->target,decay,alpha,travel,5);
 sew(*c);
 relax(*c->seams,c->shaped,edgeDecay,edgeAlpha,edgeTravel,4);
 finish(*c,present);
}
