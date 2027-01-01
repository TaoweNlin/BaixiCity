// A compiled transform stream. The controller owns absolute poses. Rigid
// branches supply a parent-relative quaternion and a baked pivot instead.
// Both use a full diagonal inverse bind, including independently graded limbs.
struct Pivot {
 double x,y,z;
 U parent,type;
 double sx,sy,sz,bx,by,bz;
};
struct Pose {
 double x,y,z,pad,a,b,c,d;
};
static_assert(sizeof(Pivot)==80 && sizeof(Pose)==64);
using SkinColumn=float __attribute__((vector_size(16)));
struct Skin { SkinColumn x,y,z,p; };
inline void palm(const Pivot& joint,const Pose& p,Pose& o){
 const double tx=2.*(p.b*joint.z-p.c*joint.y);
 const double ty=2.*(p.c*joint.x-p.a*joint.z);
 const double tz=2.*(p.a*joint.y-p.b*joint.x);
 o.x=(joint.x+p.d*tx+p.b*tz-p.c*ty)+p.x;
 o.y=(joint.y+p.d*ty+p.c*tx-p.a*tz)+p.y;
 o.z=(joint.z+p.d*tz+p.a*ty-p.b*tx)+p.z;
 if(joint.type==1){
   const double a=o.a,b=o.b,c=o.c,d=o.d;
   o.a=p.a*d+p.d*a+p.b*c-p.c*b;
   o.b=p.b*d+p.d*b+p.c*a-p.a*c;
   o.c=p.c*d+p.d*c+p.a*b-p.b*a;
   o.d=p.d*d-p.a*a-p.b*b-p.c*c;
 }else{
   o.a=p.a;o.b=p.b;o.c=p.c;o.d=p.d;
 }
}
inline SkinColumn column(D xy,double z,float w){
 const F pair=__builtin_convertvector(xy,F);
 return {pair[0],pair[1],float(z),w};
}
extern "C" void palette(const Pivot* joints,U count,Pose* pose,Skin* skin){
 for(U i=0;i<count;i++){
   const Pivot& j=joints[i];
   Pose& p=pose[i];
   if(j.type)palm(j,pose[j.parent],p);
   const double a=p.a,b=p.b,c=p.c,d=p.d;
   const double x=a+a,y=b+b,z=c+c;
   const D u={1.-(b*y+c*z),a*y+d*z};
   const D v={a*y-d*z,1.-(a*x+c*z)};
   const D w={a*z+d*y,b*z-d*x};
   const D t={p.x,p.y};
   const double r=a*z-d*y,s=b*z+d*x,h=1.-(a*x+b*y);
   Skin& out=skin[i];
   out.x=column(u*j.sx,r*j.sx,0.f);
   out.y=column(v*j.sy,s*j.sy,0.f);
   out.z=column(w*j.sz,h*j.sz,0.f);
   out.p=column(u*j.bx+v*j.by+w*j.bz+t,r*j.bx+s*j.by+h*j.bz+p.z,1.f);
 }
}
