// Strict-double symmetric solve and active-set contact projection. Preserve
// the scalar order within each row. SIMD lanes belong to independent rows,
// never to partial dot products. No FMA or relaxed SIMD instructions.
using U=unsigned;
using Pair=double __attribute__((vector_size(16)));
constexpr U Max=64;
struct Storage{
 double a[Max*Max],rhs[Max],low[Max],high[Max],x[Max];
 double h[Max*Max],r[Max],free[Max];
 signed char pin[Max];
 Pair pair[Max];
};
static Storage s;
extern "C" U data(){return reinterpret_cast<U>(&s);}
static inline double diag(double v){return 1./__builtin_sqrt(v<1.e-12?1.e-12:v);}
static inline double cell(double x,const double* a,const double* b,U j){
 U k=0;
 for(;k+3<j;k+=4){
   x-=a[k]*b[k];x-=a[k+1]*b[k+1];x-=a[k+2]*b[k+2];x-=a[k+3]*b[k+3];
 }
 for(;k<j;k++)x-=a[k]*b[k];
 return x;
}
static void factor(double* h,U n){
 U i=0;
 for(;i+1<n;i+=2){
    double *a=h+i*n,*b=a+n;
    for(U j=0;j<i;j++){
       const double* row=h+j*n;
       Pair p={a[j],b[j]};
       for(U k=0;k<j;k++)p-=s.pair[k]*row[k];
       p*=row[j];s.pair[j]=p;
       a[j]=p[0];b[j]=p[1];
    }
    a[i]=diag(cell(a[i],a,a,i));
    b[i]=cell(b[i],b,a,i)*a[i];
    b[i+1]=diag(cell(b[i+1],b,b,i+1));
 }
 if(i<n){
    double* a=h+i*n;
    for(U j=0;j<i;j++)a[j]=cell(a[j],a,h+j*n,j)*h[j*(n+1)];
    a[i]=diag(cell(a[i],a,a,i));
 }
}
static void solve(const double* h,const double* b,double* x,U n){
 for(U i=0;i<n;i++)x[i]=cell(b[i],x,h+i*n,i)*h[i*(n+1)];
 for(U i=n;i-->0;){
    double v=x[i];
    for(U j=i+1;j<n;j++)v-=x[j]*h[j*n+i];
    x[i]=v*h[i*(n+1)];
 }
}
extern "C" void linear(U n){
 if(n>Max)__builtin_trap();
 factor(s.a,n);solve(s.a,s.rhs,s.x,n);
}
extern "C" void bounded(U n){
 if(n>Max)__builtin_trap();
 const double *a=s.a;
 double *h=s.h,*x=s.x,*r=s.r,*free=s.free;
 signed char* pin=s.pin;
 __builtin_memset(pin,0,n);__builtin_memset(x,0,n*8);
 __builtin_memcpy(h,a,n*n*8);
 U pivot=0;
 for(U pass=0;pass<2*n+4;pass++){
   __builtin_memcpy(r,s.rhs,n*8);
   if(!pass)factor(h,n);
   else{
     for(U i=0;i<n;i++){
       if(!pin[i])continue;
       for(U j=0;j<n;j++)if(!pin[j])r[j]-=a[i>=j?n*i+j:n*j+i]*x[i];
       r[i]=x[i];
     }
     // Rebuild only the changed row and its trailing principal block.
     for(U i=pivot;i<n;i++){
       const U base=i*n;
       if(pin[i]){
         if(i==pivot){__builtin_memset(h+base,0,i*8);h[base+i]=1.;}
         continue;
       }
       for(U j=i==pivot?0:pivot;j<=i;j++){
         if(pin[j]){h[base+j]=0.;continue;}
         const double v=cell(a[base+j],h+base,h+j*n,j);
         h[base+j]=i==j?diag(v):v*h[j*(n+1)];
       }
     }
   }
   solve(h,r,free,n);
   double scale=1.;U id=n;int direction=0;
   for(U j=0;j<n;j++){
     if(pin[j])continue;
     const double v=free[j]-x[j];
     const double t=v>1.e-10?(s.high[j]-x[j])/v:v< -1.e-10?(s.low[j]-x[j])/v:2.;
     if(t<scale){scale=t;id=j;direction=v>0?-1:1;}
   }
   for(U j=0;j<n;j++)if(!pin[j])x[j]+=scale*(free[j]-x[j]);
   if(id<n){
     pivot=id;pin[id]=direction;x[id]=direction<0?s.high[id]:s.low[id];
     continue;
   }
   double worst=-1.e-8;
   for(U i=0;i<n;i++){
      if(!pin[i])continue;
      double gradient=-s.rhs[i];
      for(U j=0;j<n;j++)gradient+=a[i>=j?n*i+j:n*j+i]*x[j];
      if(gradient*pin[i]<worst){worst=gradient*pin[i];id=i;}
   }
   if(id>=n)return;
   pivot=id;pin[id]=0;
 }
}
