// Temporal reach controller. A change in pole or wrist position follows
// the feasible arm cone before the ordinary two-bone solution is evaluated.
struct Reach {
 Vec shoulder,priorShoulder,priorElbow,priorWrist,goal,pole,elbow;
 Rot spinA,spinB,upper,fore;
 double dt,wristSpeed,a,b,minLength,maxLength,turnRate,bendRate,poleRate,jointRate,anchorHeight,liveHeight;
};
static_assert(sizeof(Reach)==49*8);
inline double length(Vec a){return __builtin_sqrt(dot(a,a));}
inline Rot partial(Rot v,double t){
 const double d=v.w;
 if(d>=1.)return {0.,0.,0.,1.};
 if(t>=1.)return v;
 const double s=1.-d*d;
 if(s<=2.220446049250313e-16){
   const Rot p={v.x*t,v.y*t,v.z*t,1.-t+v.w*t};
   const double k=1./__builtin_sqrt(p.x*p.x+p.y*p.y+p.z*p.z+p.w*p.w);
   return {p.x*k,p.y*k,p.z*k,p.w*k};
 }
 const double r=__builtin_sqrt(s),theta=afAtan2(r,d),m=afSin((1.-t)*theta)/r,n=afSin(t*theta)/r;
 return {v.x*n,v.y*n,v.z*n,m+v.w*n};
}
inline double inclination(double d,const Reach& c){
 d=bounded(d,c.minLength,c.maxLength);
 return afAcos(bounded((d*d+c.a*c.a-c.b*c.b)/(2.*c.a*d),-1.,1.));
}
inline void steer(Reach& c){
 if(c.priorWrist.y<c.anchorHeight||c.priorShoulder.y<.1)return;
 Vec from=sub(c.priorWrist,c.priorShoulder),goal=sub(c.goal,c.shoulder);
 const double previous=length(from),r=length(goal);
 if(previous<.001||r<.001)return;
 from=scale(from,1./previous);goal=scale(goal,1./r);
 const double angular=afAcos(bounded(dot(from,goal)/__builtin_sqrt(dot(from,from)*dot(goal,goal)),-1.,1.));
 Rot toward=aim(from,goal);
 if(angular>c.dt*c.turnRate){
   goal=direction(from,partial(toward,c.dt*c.turnRate/angular));
   toward=aim(from,goal);
 }
 const double old=inclination(previous,c),limit=c.bendRate*c.dt;
 const double angle=bounded(inclination(r,c),old-limit,old+limit);
 const double y=c.a*afSin(angle);
 const double distance=c.a*afCos(angle)+__builtin_sqrt(larger(.00001,c.b*c.b-y*y));
 c.goal=add(c.shoulder,scale(goal,distance));
 Vec arc=direction(sub(c.priorElbow,c.priorShoulder),toward);
 arc=add(arc,scale(goal,-dot(arc,goal)));
 if(dot(arc,arc)<.00001)return;
 const Vec desired=add(c.pole,scale(goal,-dot(c.pole,goal)));
 if(dot(desired,desired)<.00001)return;
 const double roll=afAtan2(dot(cross(arc,desired),goal),dot(arc,desired));
 const double cap=c.poleRate*c.dt,h=bounded(roll,-cap,cap)/2.,ss=afSin(h);
 c.pole=unit(direction(arc,{goal.x*ss,goal.y*ss,goal.z*ss,afCos(h)}));
}
extern "C" void reach(Reach& c){
 steer(c);
 const bool live=c.priorWrist.y>c.liveHeight;
 if(live){
   const Vec delta=sub(c.goal,c.priorWrist);
   const double len=length(delta);
   c.goal=add(c.priorWrist,scale(unit(delta),bounded(len,0.,c.dt*c.wristSpeed)));
 }
 const Vec ray=sub(c.goal,c.shoulder),normal=unit(ray);
 const double a=c.a,b=c.b,d=bounded(length(ray),__builtin_fabs(a-b)+.0001,a+b-.0002);
 c.goal=add(c.shoulder,scale(normal,d));
 Vec pole=add(c.pole,scale(normal,-dot(c.pole,normal)));
 if(dot(pole,pole)<.0001)pole=cross(normal,{1.,0.,0.});
 const double h=(a*a-b*b+d*d)/(2.*d),radius=__builtin_sqrt(larger(0.,a*a-h*h));
 const Vec mid=add(c.shoulder,scale(normal,h));
 pole=unit(pole);
 if(radius>.001){
   Vec up=add({0.,1.,0.},scale(normal,-normal.y));
   if(dot(up,up)<1.e-7)up=add({1.,0.,0.},scale(normal,-normal.x));
   up=unit(up);
   const Vec right=unit(cross(up,normal));
   double angle=afAtan2(dot(pole,right),dot(pole,up));
   if(live){
     const Vec old=sub(c.priorElbow,mid);
     const double x=dot(old,right),y=dot(old,up);
     if(x*x+y*y>.0000001){
       const double prior=afAtan2(x,y),difference=angle-prior;
       const double wrapped=afAtan2(afSin(difference),afCos(difference));
       const double limit=bounded(c.dt,0.,.065)*c.jointRate;
       const double result=prior+bounded(wrapped,-limit,limit);
       angle=afAtan2(afSin(result),afCos(result));
     }
   }
   pole=add(scale(up,afCos(angle)),scale(right,afSin(angle)));
 }
 c.elbow=add(mid,scale(pole,radius));
 const Vec down={0.,-1.,0.};
 c.upper=compose(aim(down,unit(sub(c.elbow,c.shoulder))),c.spinA);
 c.fore=compose(aim(down,unit(sub(c.goal,c.elbow))),c.spinB);
}
