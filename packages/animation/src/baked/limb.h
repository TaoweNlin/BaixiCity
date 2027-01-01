// Two-link clearance with seven swept-sphere stations. Link lengths,
// shoulder offsets, radii, forearm and finger stations belong to the rig.
struct Vec { double x,y,z; };
struct Rot { double x,y,z,w; };
struct Limb {
 Vec upper,fore,reach;
 double length0,length1;
 double r[7],t[3],d[2];
 double nearWeight,tipWeight,lever,lo,hi,slack;
 Vec base;
 Rot first,second,palm;
};
static_assert(sizeof(Limb)==44*8);
inline Vec direction(Vec v,Rot q){
 const double tx=2.*(q.y*v.z-q.z*v.y),ty=2.*(q.z*v.x-q.x*v.z),tz=2.*(q.x*v.y-q.y*v.x);
 return {v.x+q.w*tx+q.y*tz-q.z*ty,v.y+q.w*ty+q.z*tx-q.x*tz,v.z+q.w*tz+q.x*ty-q.y*tx};
}
inline Vec add(Vec a,Vec b){return {a.x+b.x,a.y+b.y,a.z+b.z};}
inline Vec sub(Vec a,Vec b){return {a.x-b.x,a.y-b.y,a.z-b.z};}
inline Vec scale(Vec a,double t){return {a.x*t,a.y*t,a.z*t};}
inline Vec unit(Vec a){
 const double s=__builtin_sqrt(a.x*a.x+a.y*a.y+a.z*a.z);
 return s>0.?scale(a,1./s):a;
}
inline Rot aim(Vec a,Vec b){
 const double r=1.+(a.x*b.x+a.y*b.y+a.z*b.z);
 Rot q;
 if(r<1.e-8)q=__builtin_fabs(a.x)>__builtin_fabs(a.z)?Rot{-a.y,a.x,0.,0.}:Rot{0.,-a.z,a.y,0.};
 else q={a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x,r};
 const double n=__builtin_sqrt(q.x*q.x+q.y*q.y+q.z*q.z+q.w*q.w);
 if(n==0.)return {0.,0.,0.,1.};
 const double t=1./n;
 return {q.x*t,q.y*t,q.z*t,q.w*t};
}
inline Rot compose(Rot a,Rot b){
 return {a.x*b.w+a.w*b.x+a.y*b.z-a.z*b.y,
         a.y*b.w+a.w*b.y+a.z*b.x-a.x*b.z,
         a.z*b.w+a.w*b.z+a.x*b.y-a.y*b.x,
         a.w*b.w-a.x*b.x-a.y*b.y-a.z*b.z};
}
inline void push(Vec& dir,double delta,Rot& q,double length,double side,const Limb& settings){
 const double x=smaller(length*settings.hi,larger(length*settings.lo,side*dir.x+delta));
 const double u=__builtin_sqrt(larger(.00001,(length*length-x*x)/(dir.y*dir.y+dir.z*dir.z+.0000001)));
 const Vec goal=scale(unit({side*x,dir.y*u,dir.z*u}),length);
 q=compose(aim(unit(dir),unit(goal)),q);
 dir=goal;
}
inline Sphere station(Vec p,double side,double r){return {side*p.x,p.y,p.z,r};}
extern "C" void clearLimb(const Tile *tiles,U n,const Matrix *matrices,const Local *in,double side,Field *field,Limb *a,double freedom){
 deform(tiles,n,matrices,in,side,field);
 Vec u=direction(a->upper,a->first),v=direction(a->fore,a->second),ray=direction(a->reach,a->palm);
 for(U iteration=0;iteration<2;iteration++){
   const Vec elbow=add(a->base,u),wrist=add(elbow,v);
   Sphere spheres[7];double hit[7];
   spheres[0]=station(elbow,side,a->r[0]);
   for(U i=0;i<3;i++)spheres[i+1]=station(add(elbow,scale(sub(wrist,elbow),a->t[i])),side,a->r[i+1]);
   spheres[4]=station(wrist,side,a->r[4]);
   for(U i=0;i<2;i++)spheres[i+5]=station(add(wrist,scale(ray,a->d[i])),side,a->r[i+5]);
   contacts(field,n,spheres,7,hit,a->slack);
   const double fore=larger(hit[1],larger(hit[2],hit[3])),tip=larger(hit[4],larger(hit[5],hit[6]));
   const double upper=larger(hit[0],larger(fore*a->nearWeight,tip*a->tipWeight));
   const double lower=larger((fore-upper)/a->lever,tip-upper);
   if(upper<=.00001&&lower<=.00001)break;
   if(upper>.00001)push(u,upper*freedom,a->first,a->length0,side,*a);
   if(lower>.00001)push(v,lower*freedom,a->second,a->length1,side,*a);
 }
}
