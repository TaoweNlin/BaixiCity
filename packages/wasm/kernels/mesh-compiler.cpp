// Freestanding wasm32. Each instance owns one reusable scratch arena.
// Endpoints are retained verbatim, so every artist channel has an exact
// source index. SIMD evaluates both directions of an edge in one pass.
using U=unsigned;
using V=float __attribute__((vector_size(16)));
using Pair=double __attribute__((vector_size(16)));
constexpr U NIL=~0u;
extern "C" U lanes(){
#ifdef __wasm_simd128__
 return 4;
#else
 return 1;
#endif
}
extern "C" unsigned char __heap_base;
extern "C" U base(){return (U(&__heap_base)+31u)&~31u;}
inline V point(const float* p,U i){p+=3*i;return V{p[0],p[1],p[2],0};}
inline void put(float* dst,U i,V v){dst+=3*i;dst[0]=v[0];dst[1]=v[1];dst[2]=v[2];}
inline float dot(V a,V b){const V p=a*b;return (p[0]+p[1])+p[2];}
inline V yzx(V a){return __builtin_shufflevector(a,a,1,2,0,3);}
inline V cross(V a,V b){return yzx(a*yzx(b)-b*yzx(a));}
inline V unit(V a,V fallback=V{0,0,0,0}){
 const float s=dot(a,a);
 return s>1e-30f?a*(1.f/__builtin_sqrtf(s)):fallback;
}
inline double fastMax(double a,double b){return a>b?a:b;}
inline U next(U c){return c%3==2?c-2:c+1;}
inline U prev(U c){return c%3==0?c+2:c-1;}
inline U bits(float x){union {float f;U i;} v{x};return v.i;}

struct Quadric{
 // Symmetric upper triangle. Off-diagonal entries include the factor 2.
 double q[10];
 void plane(V normal,V p){
    const double x=normal[0],y=normal[1],z=normal[2];
    const double h=-(x*p[0]+y*p[1]+z*p[2]);
    q[0]+=x*x;q[1]+=2*x*y;q[2]+=2*x*z;q[3]+=2*x*h;
    q[4]+=y*y;q[5]+=2*y*z;q[6]+=2*y*h;
    q[7]+=z*z;q[8]+=2*z*h;q[9]+=h*h;
 }
 void join(const Quadric& b){for(U j=0;j<10;j++)q[j]+=b.q[j];}
 Pair costs(const Quadric& b,V a,V c)const{
    const Pair x={a[0],c[0]},y={a[1],c[1]},z={a[2],c[2]};
    const auto s=[&](U i){return q[i]+b.q[i];};
    return x*(s(0)*x+s(1)*y+s(2)*z+s(3))+y*(s(4)*y+s(5)*z+s(6))+z*(s(7)*z+s(8))+s(9);
 }
};
struct Node{
 Quadric q;
 U parent,tail,member,first,original,touched;
};
struct Marker{U tag,face,count,sign;};
struct Candidate{U key,from,to;};
struct Work{
 Node* v;
 Marker* mark;
 V* planes;
 U* links;
 U** back;
 U* originals;
 U* hash;
 U slots;
 Candidate* order;
 Candidate* temp;
};
template<class T> T* reserve(U& cursor,U n){
 U start=cursor;
 cursor=(cursor+sizeof(T)*n+15)&~15u;
 return reinterpret_cast<T*>(start);
}
static Work w;
static U layout(U start,U n,U m,Work& a){
 U p=start;
 a.v=reserve<Node>(p,n);a.mark=reserve<Marker>(p,n);
 a.planes=reserve<V>(p,m);a.links=reserve<U>(p,3*m);
 a.back=reserve<U*>(p,3*m);a.originals=reserve<U>(p,3*m);
 U slots=8;while(slots<n*2)slots*=2;
 a.slots=slots;a.hash=reserve<U>(p,slots);
 // Every collapsible edge has two opposite half-edges. Open and
 // non-manifold edges are locked, so 3*m directed candidates suffice.
 a.order=reserve<Candidate>(p,3*m);a.temp=reserve<Candidate>(p,3*m);
 return p-start;
}
extern "C" U required(U n,U m){Work t;return layout(0,n,m,t);}
static const float *p,*normal,*uv;
static U *idx,*locks;
static const U* mat;
static U nv,nf,active,rounds,merges,epoch,collapsed,rejected,attempts;
static double limit,travel,peak,offset;
static float hardCos,turnCos;
static V origin;
enum : U {MANUAL=1,BOUNDARY=2,SPLIT=4,HARD=8,MATERIAL=16,UV=32,BROKEN=64};
inline V pos(U i){return point(p,i);}
inline V face(U a,U b,U c){return unit(cross(pos(b)-pos(a),pos(c)-pos(a)));}
inline double areaUV(U a,U b,U c){
 const double x=uv[2*a],y=uv[2*a+1];
 return (uv[2*b]-x)*(uv[2*c+1]-y)-(uv[2*c]-x)*(uv[2*b+1]-y);
}
inline U word(float x){return x==0?0:bits(x);}
static void canonical(bool soup){
 for(U k=0;k<w.slots;k++)w.hash[k]=NIL;
 for(U i=0;i<nv;i++){
   auto& a=w.v[i];a.parent=i;a.member=NIL;a.tail=i;a.touched=0;
   for(double& t:a.q.q)t=0;
   w.mark[i].tag=0;
   U h=word(p[i*3])*0x9e3779b1u^word(p[i*3+1])*0x85ebca77u^word(p[i*3+2])*0x27d4eb2fu;
   h=(h^(h>>16))*0x7feb352du;h^=h>>15;
   for(;;h++){
     U& other=w.hash[h&(w.slots-1)];
     if(other==NIL){other=i;break;}
     U j=other;
     if(p[3*i]!=p[3*j]||p[3*i+1]!=p[3*j+1]||p[3*i+2]!=p[3*j+2])continue;
     const bool seam=uv&&(uv[2*i]!=uv[2*j]||uv[2*i+1]!=uv[2*j+1]);
     const bool sharp=normal&&(normal[3*i]!=normal[3*j]||normal[3*i+1]!=normal[3*j+1]||normal[3*i+2]!=normal[3*j+2]);
     if(!soup||seam||sharp||locks[i]||locks[j]){
       U reason=SPLIT|(seam?UV:0)|(sharp?HARD:0);
       locks[i]|=reason;locks[j]|=reason;
     }else{a.parent=j;merges++;}
     break;
   }
 }
 if(merges)for(U c=0;c<nf*3;c++)idx[c]=w.v[idx[c]].parent;
}
// Linked incidence lists avoid a fixed valence budget. The original ring is
// retained separately for the hard metric error check across many rounds.
inline void insert(U c,U i){
 U& head=w.v[i].first;
 w.back[c]=&head;w.links[c]=head;
 if(head!=NIL)w.back[head]=&w.links[c];
 head=c;
}
inline void removeCorner(U c){
 U tail=w.links[c];
 *w.back[c]=tail;
 if(tail!=NIL)w.back[tail]=w.back[c];
}
static void adjacency(){
 for(U i=0;i<nv;i++)w.v[i].first=NIL;
 for(U j=0;j<nf;j++){
    const U t=j*3;
    const V f=w.planes[j]=face(idx[t],idx[t+1],idx[t+2]);
    for(U k=t;k<t+3;k++){
       const U i=idx[k];
       insert(k,i);w.originals[k]=w.links[k];
       if(dot(f,f)<.5f)locks[i]|=BROKEN;
       else w.v[i].q.plane(f,pos(i)-origin);
    }
 }
 for(U i=0;i<nv;i++)w.v[i].original=w.v[i].first;
}
static void protect(){
 for(U i=0;i<nv;i++){
    const U stamp=++epoch;
    for(U c=w.v[i].first;c!=NIL;c=w.links[c]){
       U faceA=c/3;
       for(U side=0;side<2;side++){
          U j=idx[side?prev(c):next(c)];
          Marker& mark=w.mark[j];
          if(mark.tag!=stamp){mark={stamp,faceA,1,side};continue;}
          U reason=0,faceB=mark.face;
          if(++mark.count>2||mark.sign==side)reason|=BROKEN;
          if(mat&&mat[faceA]!=mat[faceB])reason|=MATERIAL;
          if(dot(w.planes[faceA],w.planes[faceB])<hardCos)reason|=HARD;
          if(normal){
             const V a=unit(point(normal,i)),b=unit(point(normal,j));
             if(dot(a,a)>.5f&&dot(b,b)>.5f&&dot(a,b)<hardCos)reason|=HARD;
          }
          if(uv){
             const U* a=idx+3*faceA;const U* b=idx+3*faceB;
             if(areaUV(a[0],a[1],a[2])*areaUV(b[0],b[1],b[2])<0)reason|=UV;
          }
          locks[i]|=reason;locks[j]|=reason;
       }
    }
    for(U c=w.v[i].first;c!=NIL;c=w.links[c]){
       for(U side=0;side<2;side++){
          U j=idx[side?prev(c):next(c)];
          if(w.mark[j].count==1){locks[i]|=BOUNDARY;locks[j]|=BOUNDARY;}
       }
    }
 }
}
// Stable radix order is independent of browser sort implementations.
// A short-edge tie break gives planar regions a regular triangulation.
static U candidates(){
 U count=0;
 for(U f=0;f<nf;f++){
    const U first=3*f;if(idx[first]==NIL)continue;
    for(U c=first;c<first+3;c++){
       const U a=idx[c],b=idx[next(c)];
       if(a>=b||(locks[a]&&locks[b]))continue;
       const V x=pos(a),y=pos(b),delta=x-y;
       const double len=dot(delta,delta);
       if(len>travel*travel*1.00001)continue;
       const Pair cost=w.v[a].q.costs(w.v[b].q,x-origin,y-origin);
       auto add=[&](U u,U v,double k){
          if(!locks[u]&&count<nf*3)w.order[count++]={bits(float(fastMax(k,0)+len*1.e-7)),u,v};
       };
       add(a,b,cost[1]);add(b,a,cost[0]);
    }
 }
 for(U shift=0;shift<32;shift+=8){
    U buckets[256]={};
    for(U i=0;i<count;i++)buckets[(w.order[i].key>>shift)&255]++;
    U total=0;
    for(U& slot:buckets){U n=slot;slot=total;total+=n;}
    for(U i=0;i<count;i++){
       Candidate q=w.order[i];w.temp[buckets[(q.key>>shift)&255]++]=q;
    }
    Candidate* swap=w.order;w.order=w.temp;w.temp=swap;
 }
 return count;
}

// Link condition plus signed area and UV tests. Recheck the accumulated
// turn against the original face, not only against its previous position.
static bool valid(U a,U b,double& error,double& movement){
 const U stamp=++epoch;
 U side[2],shared=0;
 for(U c=w.v[a].first;c!=NIL;c=w.links[c]){
    U x=idx[next(c)],y=idx[prev(c)];
    w.mark[x].tag=w.mark[y].tag=stamp;
    if(x==b||y==b){
       if(shared==2)return false;
       side[shared++]=x==b?y:x;
       continue;
    }
    const V q=face(b,x,y);
    if(dot(q,q)<.5f||dot(q,w.planes[c/3])<turnCos||dot(q,face(a,x,y))<turnCos)return false;
    if(uv){
       const double old=areaUV(a,x,y),after=areaUV(b,x,y);
       if(old!=0&&(old*after<=0||__builtin_fabs(after)<1.e-6*__builtin_fabs(old)))return false;
    }
 }
 if(shared!=2||side[0]==side[1])return false;
 bool joined=false;
 for(U c=w.v[b].first;c!=NIL;c=w.links[c]){
    U x=idx[next(c)],y=idx[prev(c)];
    if(x==a||y==a)continue;
    if(w.mark[x].tag==stamp&&x!=side[0]&&x!=side[1])return false;
    if(w.mark[y].tag==stamp&&y!=side[0]&&y!=side[1])return false;
    if(w.mark[x].tag==stamp&&w.mark[y].tag==stamp)joined=true;
 }
 if(joined)for(U c=w.v[a].first;c!=NIL;c=w.links[c]){
    U x=idx[next(c)],y=idx[prev(c)];
    if((x==side[0]&&y==side[1])||(x==side[1]&&y==side[0]))return false;
 }
 // Each represented original point and its original plane constraints
 // remain in the cluster. The QEM is a ranking, never the acceptance test.
 const float* dest=p+3*b;
 for(U j=a;j!=NIL;j=w.v[j].member){
    const double x=double(dest[0])-p[3*j],y=double(dest[1])-p[3*j+1],z=double(dest[2])-p[3*j+2];
    movement=fastMax(movement,x*x+y*y+z*z);
    if(movement>travel*travel)return false;
    for(U k=w.v[j].original;k!=NIL;k=w.originals[k]){
       const V n=w.planes[k/3];
       error=fastMax(error,__builtin_fabs(x*n[0]+y*n[1]+z*n[2]));
       if(error>limit)return false;
    }
 }
 return true;
}
static void contract(U a,U b){
 auto& source=w.v[a];auto& dest=w.v[b];
 source.parent=b;dest.q.join(source.q);
 w.v[dest.tail].member=a;dest.tail=source.tail;
 // Edges with untouched endpoints keep the same cost. Update all
 // affected rings immediately so their link and winding tests are fresh.
 source.touched=dest.touched=rounds;
 while(source.first!=NIL){
    const U c=source.first;
    if(idx[next(c)]==b||idx[prev(c)]==b){
       const U k=3*(c/3);
       removeCorner(k);removeCorner(k+1);removeCorner(k+2);
       idx[k]=NIL;active--;
    }else{removeCorner(c);idx[c]=b;insert(c,b);}
 }
 collapsed++;
}
extern "C" void begin(U vertices,U faces,const float* xyz,const float* ns,const float* st,
 U* triangles,const U* materials,U* lock,U arena,float crease,float turn,U soup){
 nv=vertices;nf=active=faces;p=xyz;normal=ns;uv=st;mat=materials;locks=lock;idx=triangles;
 hardCos=crease;turnCos=turn;peak=offset=0;
 rounds=merges=epoch=collapsed=rejected=attempts=0;
 origin=pos(0);
 layout(arena,nv,nf,w);
 canonical(soup!=0);
 adjacency();protect();
}
extern "C" U reduce(U target,double error,double maxOffset){
 limit=error;travel=maxOffset;
 while(active>=target+2){
    rounds++;
    const U prior=active,count=candidates();
    for(U i=0;i<count&&active>=target+2;i++){
       const U a=w.order[i].from,b=w.order[i].to;
       if(w.v[a].touched==rounds||w.v[b].touched==rounds)continue;
       attempts++;
       double e=0,d=0;
       if(!valid(a,b,e,d)){rejected++;continue;}
       peak=fastMax(peak,e);offset=fastMax(offset,d);
       contract(a,b);
    }
    if(active==prior)break;
 }
 return active;
}
extern "C" void snapshot(U* remap,double* stats){
 for(U v=0;v<nv;v++){
    U at=v;while(at!=w.v[at].parent)at=w.v[at].parent;
    remap[v]=at;w.v[v].parent=at;
 }
 stats[0]=peak;stats[1]=__builtin_sqrt(offset);stats[2]=rounds;stats[3]=collapsed;
 stats[4]=merges;stats[5]=attempts;stats[6]=rejected;
}
// Generate surface derivatives in four-wide lanes. Missing charts and
// collapsed UV triangles receive a stable orthogonal tangent and +1 sign.
extern "C" void frames(U n,U count,const float* xyz,const U* triangles,const float* st,
 float* ns,float* tangent,float* cage,float distance,V* scratch){
 V* sums=scratch;V* ts=sums+n;V* bs=ts+n;
 for(U i=0;i<3*n;i++)scratch[i]=V{};
 for(U j=0;j<count;j++){
    const U* ids=triangles+3*j;
    const U a=ids[0],b=ids[1],c=ids[2];
    const V origin=point(xyz,a),u=point(xyz,b)-origin,v=point(xyz,c)-origin;
    const V normal=cross(u,v);
    for(U i=0;i<3;i++)sums[ids[i]]+=normal;
    if(!st)continue;
    const float dx=st[2*b]-st[2*a],dy=st[2*b+1]-st[2*a+1];
    const float ex=st[2*c]-st[2*a],ey=st[2*c+1]-st[2*a+1];
    const float det=dx*ey-dy*ex;
    if(__builtin_fabsf(det)<1e-15f)continue;
    const float r=__builtin_sqrtf(dot(normal,normal))/det;
    const V t=(u*ey-v*dy)*r,bn=(v*dx-u*ex)*r;
    for(U i=0;i<3;i++){ts[ids[i]]+=t;bs[ids[i]]+=bn;}
 }
 for(U i=0;i<n;i++){
    const V given=point(ns,i);
    const V axis=unit(given,unit(sums[i],V{0,1,0,0}));
    if(dot(given,given)<1e-30f)put(ns,i,axis);
    const float x=__builtin_fabsf(axis[0]),y=__builtin_fabsf(axis[1]),z=__builtin_fabsf(axis[2]);
    const V basis=x<=y&&x<=z?V{1,0,0,0}:y<=z?V{0,1,0,0}:V{0,0,1,0};
    V t=unit(ts[i]-axis*dot(ts[i],axis),unit(cross(axis,basis)));
    t[3]=dot(cross(axis,t),bs[i])<0?-1.f:1.f;
    reinterpret_cast<V*>(tangent)[i]=t;
    put(cage,i,point(xyz,i)+axis*distance);
 }
}

