// Fitted biped extension for a rigid pose palette. The request already has
// support, palm controls, body and clothing motion in actor-local metres.
// Both leg and forearm constraints use the same instant of simulation.
// Use engine math intrinsics so the scalar reference and the compiled path
// agree at pole singularities and angle wrap thresholds.
#define IMPORT_MATH(id) __attribute__((import_module("math"),import_name(id)))
extern "C" IMPORT_MATH("sin") double afSin(double);
extern "C" IMPORT_MATH("cos") double afCos(double);
extern "C" IMPORT_MATH("acos") double afAcos(double);
extern "C" IMPORT_MATH("atan2") double afAtan2(double,double);

struct Links {
 U thigh,knee,kneeGuide,ankle,toe,arm,elbow,elbowGuide,wrist,cuff,matrixCount,tiles;
 Matrix *matrices;
 const Tile *groups;
 const Local *samples;
 Field *field;
 Limb *limb;
 U sources[15];
};
struct Chain {
 Links links;
 double lengthA,lengthB,floor,side;
 Rot spinA,spinB,rayA,rayB;
 Vec axis;
 double twistGain,limit,initial,unwrap,pad;
};
struct Constraint {
 Vec pole;
 double prior,hasPrior,freedom;
};
static_assert(sizeof(Links)==128 && sizeof(Chain)==352 && sizeof(Constraint)==48);
inline Vec point(const Pose& o){return {o.x,o.y,o.z};}
inline Rot quaternion(const Pose& o){return {o.a,o.b,o.c,o.d};}
inline Vec pivot(const Pivot& p){return {p.x,p.y,p.z};}
inline Vec child(const Pose& o,const Pivot& p){return add(direction(pivot(p),quaternion(o)),point(o));}
inline void assign(Pose& o,Vec v,Rot q){
 o.x=v.x;o.y=v.y;o.z=v.z;o.a=q.x;o.b=q.y;o.c=q.z;o.d=q.w;
}
inline double bounded(double x,double a,double b){return smaller(b,larger(a,x));}
inline double dot(Vec a,Vec b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline Vec cross(Vec a,Vec b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
inline Rot midpoint(Rot a,Rot b){
 double d=a.w*b.w+a.x*b.x+a.y*b.y+a.z*b.z;
 if(d<0.){d=-d;b={-b.x,-b.y,-b.z,-b.w};}
 if(d>=1.)return a;
 const double s=1.-d*d;
 if(s<=2.220446049250313e-16){
   const Rot v={.5*a.x+.5*b.x,.5*a.y+.5*b.y,.5*a.z+.5*b.z,.5*a.w+.5*b.w};
   const double t=1./__builtin_sqrt(v.x*v.x+v.y*v.y+v.z*v.z+v.w*v.w);
   return {v.x*t,v.y*t,v.z*t,v.w*t};
 }
 const double r=__builtin_sqrt(s),t=afSin(.5*afAtan2(r,d))/r;
 return {a.x*t+b.x*t,a.y*t+b.y*t,a.z*t+b.z*t,a.w*t+b.w*t};
}
inline void matrixFor(Matrix& m,const Pose& o){
 const double a=o.a,b=o.b,c=o.c,d=o.d,x=a+a,y=b+b,z=c+c;
 double *e=m.e;
 e[0]=1.-(b*y+c*z);e[1]=a*y+d*z;e[2]=a*z-d*y;
 e[4]=a*y-d*z;e[5]=1.-(a*x+c*z);e[6]=b*z+d*x;
 e[8]=a*z+d*y;e[9]=b*z-d*x;e[10]=1.-(a*x+b*y);
 e[12]=o.x;e[13]=o.y;e[14]=o.z;
}
inline void leg(const Chain& config,const Pivot* bind,const Constraint& solve,Pose* p){
 const Links& i=config.links;
 const Vec hip=point(p[i.thigh]),target=point(p[i.ankle]),line=sub(target,hip),normal=unit(line);
 const double a=config.lengthA,b=config.lengthB;
 const double d=bounded(__builtin_sqrt(dot(line,line)),__builtin_fabs(a-b)+.0001,a+b-.0002);
 const Vec ankle=add(hip,scale(normal,d));
 Vec pole=add(solve.pole,scale(normal,-dot(solve.pole,normal)));
 if(dot(pole,pole)<.0001)pole=cross(normal,{1.,0.,0.});
 const double h=(a*a-b*b+d*d)/(2.*d),radius=__builtin_sqrt(larger(0.,a*a-h*h));
 const Vec mid=add(hip,scale(normal,h));
 pole=unit(pole);
 if(radius>.001){
   Vec up=add({0.,1.,0.},scale(normal,-normal.y));
   if(dot(up,up)<1.e-7)up=add({1.,0.,0.},scale(normal,-normal.x));
   up=unit(up);
   const Vec right=unit(cross(up,normal));
   const double limit=afAcos(bounded((config.floor-mid.y)/larger(.00001,radius*up.y),-1.,1.));
   const double angle=bounded(afAtan2(dot(pole,right),dot(pole,up)),-limit,limit);
   pole=add(scale(up,afCos(angle)),scale(right,afSin(angle)));
 }
 const Vec knee=add(mid,scale(pole,radius)),down={0.,-1.,0.};
 const Rot upper=compose(compose(aim(down,unit(sub(knee,hip))),config.spinA),config.rayA);
 const Rot lower=compose(compose(aim(down,unit(sub(ankle,knee))),config.spinB),config.rayB);
 assign(p[i.thigh],hip,upper);assign(p[i.knee],knee,lower);
 assign(p[i.kneeGuide],knee,midpoint(upper,lower));
 assign(p[i.ankle],ankle,quaternion(p[i.ankle]));
 assign(p[i.toe],child(p[i.ankle],bind[i.toe]),quaternion(p[i.toe]));
}
inline void arm(const Chain& config,const Pivot* bind,Constraint& state,Pose* p){
 const Links& i=config.links;
 for(U j=0;j<i.matrixCount;j++)matrixFor(i.matrices[j],p[i.sources[j]]);
 Limb& s=*i.limb;
 s.base=point(p[i.arm]);s.first=quaternion(p[i.arm]);s.second=quaternion(p[i.elbow]);s.palm=quaternion(p[i.wrist]);
 clearLimb(i.groups,i.tiles,i.matrices,i.samples,config.side,i.field,&s,state.freedom);
 const Vec line=config.axis,dst=direction(line,s.second),start=direction(line,s.first);
 const Rot carry=compose(aim(start,dst),s.first),rel=compose({-carry.x,-carry.y,-carry.z,carry.w},s.palm);
 const double twist=afAtan2(dot(line,{rel.x,rel.y,rel.z}),rel.w)*2.,loop=6.283185307179586;
 double w=afAtan2(afSin(twist),afCos(twist));
 if(state.hasPrior)w+=loop*__builtin_floor((state.prior-w)/loop+.5);
 else if(w*config.side>config.initial)w-=config.side*loop;
 if(__builtin_fabs(w)>config.unwrap)w-=(w<0.?-loop:loop);
 state.prior=w;state.hasPrior=1.;
 const double angle=config.twistGain*bounded(w,-config.limit,config.limit)*.5,si=afSin(angle);
 const Rot fore=compose(carry,{line.x*si,line.y*si,line.z*si,afCos(angle)});
 const Rot bend=compose(aim(dst,direction(line,s.palm)),fore);
 assign(p[i.arm],s.base,s.first);
 const Vec elbow=child(p[i.arm],bind[i.elbow]);
 assign(p[i.elbow],elbow,fore);
 assign(p[i.elbowGuide],elbow,midpoint(s.first,fore));
 assign(p[i.wrist],child(p[i.elbow],bind[i.wrist]),s.palm);
 assign(p[i.cuff],child(p[i.elbow],bind[i.cuff]),bend);
}
extern "C" void articulate(const Pivot* bind,U count,Pose* poses,Skin* skin,const Chain* chains,U pairs,Constraint* state){
 for(U i=0;i<pairs;i++)leg(chains[i],bind,state[i],poses);
 for(U i=0;i<pairs;i++)arm(chains[i],bind,state[i],poses);
 palette(bind,count,poses,skin);
}
