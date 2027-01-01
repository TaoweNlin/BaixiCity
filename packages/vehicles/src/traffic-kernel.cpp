// ArcForge f64 lane solver. No approximations, fast-math or
// reordered vehicle ownership. JS keeps scene nodes and live vehicle IDs.
using I=int;
using U=unsigned;
using D=double;
using D2=double __attribute__((vector_size(16),aligned(8),may_alias));
extern "C" unsigned char __heap_base;
extern "C" U base(){ return (U(&__heap_base)+15u)&~15u; }
extern "C" D sine(D) __attribute__((import_module("math"),import_name("sin")));
extern "C" D cosine(D) __attribute__((import_module("math"),import_name("cos")));
constexpr D inf=__builtin_inf(),pi=3.14159265358979323846;
static inline D low(D a,D b){return a<b?a:b;}
static inline D high(D a,D b){return a>b?a:b;}
static inline D clamp(D a,D x,D y){return low(y,high(x,a));}
static inline D root(D x){return __builtin_sqrt(x);}
static inline D absd(D x){return __builtin_fabs(x);}
static inline D floorD(D x){return __builtin_floor(x);}
static inline D cycle(D s,D length){return s>=0&&s<length?s:s-length*floorD(s/length);}
static inline D signedGap(D to,D from,D length){
  D half=length*.5;
  return cycle(to-from+half,length)-half;
}
struct Car {
 D x,z,yaw,y,k,cap,pitch,roll;
 D s,speed,accel,stopped,safe,stop,dist,top;
 D radius,halfLength,id,path,hash,gate,priority,state;
 D tick,brake,forced,visible,signal,node,next,link;
};
struct Route {D length,step,size,table,lookup,first,count,unused;};
struct Gate {D wait,pass,s,floor,priority,major,dx,signal,passive,queue,row,slot;};
struct Group {D score,chosen,next,waiter,first,last;};
struct Body {D x,z,y,radius,halfLength,pad,cut,kind;};
struct Bin {U head,tail;};
struct Pair {D first,last;};
static_assert(sizeof(Car)==256&&sizeof(Route)==64&&sizeof(Gate)==96&&sizeof(Group)==48&&sizeof(Body)==64);
static inline D angle(D a,D b,D t){
 D d=b-a;
 return a+(d>pi?d-2*pi:d< -pi?d+2*pi:d)*t;
}
static inline D2 lerp2(const D* a,D t){
 auto v=(const D2*)a;
 return v[0]+(v[4]-v[0])*D2{t,t};
}
static inline U node(const Route& r,D f){
 U i=U(f);
 return i>=U(r.size)?U(r.size)-1:i;
}
static inline void sample(Car& c,const Route& r){
 const D f=c.s/r.step;
 U i=node(r,f);
 D u=f-i;
 const D* p=(D*)U(r.table)+i*8;
 c.node=i;
 *(D2*)&c.x=lerp2(p,u);
 c.yaw=angle(p[2],p[10],u);
 c.y=p[3]+(p[11]-p[3])*u;
 *(D2*)&c.k=lerp2(p+4,u);
 *(D2*)&c.pitch=lerp2(p+6,u);
}
static inline D clearance(const Car& c,const Route& r,D x,D z,D y,D h,D radius,D pad,D limit,D sn,D cs){
 D dx=x-c.x,dz=z-c.z;
 if(dx*dx+dz*dz>limit*limit||absd(c.y-y)>6.67)return inf;
 D strip=pad+radius+c.radius;
 D ahead=dx*sn+dz*cs,side=dx*cs-dz*sn;
 if(ahead< -h||absd(side)>strip+limit*.673)return inf;
 D dt=clamp(ahead,0,limit);
 D f=cycle(c.s+dt,r.length)/r.step;
 U i=node(r,f);
 D u=f-i;
 const D* p=(D*)U(r.table)+i*8;
 D2 v=lerp2(p,u);
 x-=v[0];z-=v[1];
 if(x*x+z*z>(strip+1.61)*(strip+1.61))return inf;
 D yaw=angle(p[2],p[10],u),s=sine(yaw),t=cosine(yaw);
 D d=dt+x*s+z*t;
 if(d<=0||absd(x*t-z*s)>strip||absd((p[3]+(p[11]-p[3])*u)-y)>2.611)return inf;
 return d-c.halfLength-h;
}
static inline U nextGate(const Car& c,const Route& r,const Gate* gates){
 const U old=U(c.gate);
 if(old && gates[old].floor<c.s && c.s<=gates[old].s+1.7)return old;
 if(r.lookup)return ((const U*)U(r.lookup))[node(r,c.s/r.step)];
 const U begin=U(r.first),end=begin+U(r.count);
 U lo=begin,hi=end;
 while(lo<hi){
   U mid=(lo+hi)>>1;
   if(gates[mid].s+1.7>=c.s)hi=mid;else lo=mid+1;
 }
 for(U i=begin;i<end;i++){
   if(lo==end)lo=begin;
   if(!gates[lo].passive)return lo;
   lo++;
 }
 return 0;
}
static inline const Pair& conflict(const Gate& a,const Gate& b){
 return ((const Pair*)U(a.row))[U(b.slot)];
}
static inline void admit(Car& c,U index,Car* cars,const Route* routes,const Gate* gates,Group& q){
 const auto& g=gates[U(c.gate)];
 if(c.stop<.79&&c.stopped>5.362&&(!q.next||c.stopped>cars[U(q.next)].stopped))q.next=index;
 D score=c.stop/high(3.58,c.speed)-.193*g.priority-low(32,c.stopped)*.766+c.id*.00001;
 if(q.waiter&&U(q.waiter)!=index){
    U gate=U(cars[U(q.waiter)].gate);
    if(gate&&gates[gate].queue==g.queue&&conflict(gates[gate],g).first!=inf)return;
 }
 if(score>=q.score)return;
 for(U i=U(q.first);i;i=U(cars[i].link)){
   const Car& owner=cars[i];
   const Gate& prior=gates[U(owner.priority)];
   const Pair& p=conflict(g,prior);
   if(p.first==inf)continue;
   D advance=signedGap(owner.s,prior.wait,routes[U(owner.path)].length);
   D v=c.speed,lead=high(0,p.first+c.stop);
   D time=(root(v*v+4.93*lead)-v)/2.465;
   D allow=low(time,owner.speed/7.16);
   if(advance+allow*(owner.speed-3.58*allow)<p.last)return;
 }
 q.chosen=index;q.score=score;
}
static inline U bucket(I key,U mask){return (U(key)^(U(key)>>8u))&mask;}
static inline void think(Car& c,Car* cars,const Route& r,const Body* obs,U nObs,const Bin* bins,U mask){
 D safe=low(c.top,c.cap),limit=inf,follow=inf;
 I cell=I(c.hash);
 D sn=sine(c.yaw),cs=cosine(c.yaw);
 c.state=0;
 if(c.gate&&c.stop<33&&c.stop>-.51&&c.priority!=c.gate){limit=c.stop;c.state=1;}
 if(c.dist<151*151){
   for(U j=0;j<nObs;j++){
     const auto& b=obs[j];
     if(b.kind==4&&(absd(b.x-c.x)>24||absd(b.z-c.z)>24))continue;
     D gap=clearance(c,r,b.x,b.z,b.y,b.halfLength,b.radius,b.pad,b.kind==4?26:31,sn,cs)-b.cut;
     if(gap<limit){limit=gap;c.state=b.kind;}
   }
 }
 constexpr I offsets[9]={-1025,-1,1023,-1024,0,1024,-1023,1,1025};
 for(I k:offsets){
   I key=cell+k;
   for(U j=bins[bucket(key,mask)].head;j;j=U(cars[j].next)){
     const Car& p=cars[j];
     if(p.hash!=key||&p==&c)continue;
     D dx=p.x-c.x,dz=p.z-c.z,ahead=dx*sn+dz*cs;
     if(ahead<.02||ahead>32.81||dx*dx+dz*dz>32*32)continue;
     D view=sn*sine(p.yaw)+cs*cosine(p.yaw);
     if(view<-.537)continue;
     D gap=clearance(c,r,p.x,p.z,p.y,p.halfLength,p.radius,.238,32,sn,cs);
     if(gap==inf||(view<.49&&c.priority&&!p.priority))continue;
     D drive=high(0,view)*p.speed;
     if(gap<1.091){safe=0;follow=0;c.state=6;}
     else{
       D space=gap-1.369-.878*c.speed;
       D closing=root(high(0,drive*drive+6.08*space));
       D max=space<0?high(0,drive+.61*space):low(drive+.701*space,closing);
       if(max<safe){safe=max;follow=gap;c.state=6;}
     }
   }
 }
 if(limit<inf)safe=low(safe,root(high(0,2*2.919*(limit-.289*c.speed-.058))));
 c.safe=safe;c.forced=limit<9.432||follow<4.31;
}
// Stable one-based IDs keep references valid as the active density changes.
// The three phases run sequentially: release / vote; reserve / think;
// integrate. No state is published to the host before all three complete.
extern "C" void advance(Car* cars,const Route* routes,const Gate* gates,Group* groups,
 const Body* obstacles,Bin* bins,U* pending,const U* order,
 U n,U queueCount,U obstacleCount,U mask,D tick,D dt,D vx,D vz,U green){
 for(U i=0;i<queueCount;i++){
   Group& q=groups[i];
   q.score=inf;q.chosen=0;
   q.waiter=q.next&&cars[U(q.next)].priority?0:q.next;
   q.next=0;
   U prior=0;
   for(U j=U(q.first);j;){
     Car& c=cars[j];
     U next=U(c.link);
     const Gate& g=gates[U(c.priority)];
     if(!c.priority||signedGap(c.s,g.wait,routes[U(c.path)].length)>g.pass||
          (c.stopped>1.47&&c.stop>1&&c.gate==c.priority)){
       if(prior)cars[prior].link=next;else q.first=next;
       c.priority=0;c.link=0;
     }else prior=j;
     j=next;
   }
   q.last=prior;
 }
 for(U i=0;i<=mask;i++)bins[i].head=0;
 U activeCount=0;
 for(U idx=0;idx<n;idx++){
   U j=order[idx];
   Car& c=cars[j];const auto& r=routes[U(c.path)];
   D dx=c.x-vx,dz=c.z-vz;
   c.dist=dx*dx+dz*dz;
   c.visible=c.dist<83*83;
   I key=I(floorD(c.x/33.48))+I(floorD(c.z/33.48))*1024;
   c.hash=key;c.next=0;
   auto& bin=bins[bucket(key,mask)];
   if(bin.head)cars[bin.tail].next=j;else bin.head=j;
   bin.tail=j;
   U gate=nextGate(c,r,gates);
   c.gate=gate;c.signal=0;
   if(gate){
      const auto& g=gates[gate];
      c.stop=signedGap(g.wait,c.s,r.length);
      if(g.signal&&c.stop<16)c.signal=g.signal;
      if(c.stop<=33&&c.stop>=-.001&&!c.priority&&(!g.major||(green&(g.dx?2:1)))){
         admit(c,j,cars,routes,gates,groups[U(g.queue)]);
      }
   }
   if(c.dist<92*92||(U(tick)+U(c.id))%5==0||c.tick==0)pending[activeCount++]=j;
 }
 for(U i=0;i<queueCount;i++){
   auto& q=groups[i];U j=U(q.chosen);
   if(!j)continue;
   Car& c=cars[j];
   if(c.stop<high(4.88,c.speed*1.258)&&!c.priority){
      c.priority=c.gate;
      if(q.last)cars[U(q.last)].link=j;else q.first=j;
      q.last=j;c.link=0;
   }
 }
 for(U i=0;i<activeCount;i++){
    Car& c=cars[pending[i]];
    think(c,cars,routes[U(c.path)],obstacles,obstacleCount,bins,mask);
    c.tick=tick;
 }
 D maxJerk=dt*8.71,brake=dt*11.676,emergency=dt*49;
 for(U idx=0;idx<n;idx++){
   Car& c=cars[order[idx]];
   const Route& r=routes[U(c.path)];
   D rate=clamp((low(c.cap,c.safe)-c.speed)*2.831,c.forced?-8.64:-4.328,2.461);
   c.accel+=clamp(rate-c.accel,c.forced?-emergency:-brake,maxJerk);
   c.speed=clamp(c.speed+dt*c.accel,0,16.83);
   if(c.safe<.064&&c.speed<.19)c.speed=0;
   if(c.gate&&c.stop>=0&&c.stop<=c.speed*dt+.025&&c.priority!=c.gate){
      c.speed=0;c.accel=0;
   }
   D before=c.s;
   c.s=cycle(before+c.speed*dt,r.length);
   c.stopped=c.speed<.183?c.stopped+dt:0;
   c.brake=c.accel<-.643||c.speed<.599;
   if(c.s!=before)sample(c,r);
 }
}
