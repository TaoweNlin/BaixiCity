// Tensor charts of a quad control cage. Rows may be open, columns may
// close around a rail or appliance. Intermediate storage is caller-owned.
// Each float4 is one XYZ vertex and a spare scalar channel, SIMD128.
static inline vec4 blend4(vec4 a,vec4 b,float t){return a+(b-a)*t;}
static inline vec4 creasePoint(vec4 a,vec4 b,vec4 c){
 return (a+b*6.f+c)*.125f;
}
static inline vec4 facePoint(vec4 a,vec4 b,vec4 c,vec4 d){
 return (a+b+c+d)*.25f;
}
// For a regular interior P the smooth rule is (F + 2R + P)/4. A full
// crease follows its two incident edges, and two full creases pin P.
// Fractional sharpness is a blend weight inherited along child edges.
extern "C" u32 subd(const vec4* input,vec4* a,vec4* b,const float* cols,
 const float* rows,u32 width,u32 height,u32 levels,u32 loop){
 if(width<3||height<3||levels==0||levels>3||loop>1)return 0;
 for(u32 level=0;level<levels;level++){
    const u32 skip=1u<<level;
    const u32 w=(width-1+loop)*skip+1-loop,h=(height-1)*skip+1;
    const u32 pitch=w*2-1+loop;
    vec4* dst=(level&1)?b:a;
    for(u32 y=0;y<h;y++){
      const bool borderY=(y==0||y+1==h);
      const float cy=(y%skip)?0.f:rows[y/skip];
      const vec4* row=input+y*w;
      const vec4* up=borderY&&y==0?row:row-w;
      const vec4* dn=y+1==h?row:row+w;
      vec4* out=dst+2*y*pitch;
      for(u32 x=0;x<w;x++){
        const u32 l=x?x-1:loop?w-1:0,r=x+1<w?x+1:loop?0:x;
        const bool borderX=!loop&&(x==0||x+1==w);
        const float cx=(x%skip)?0.f:cols[x/skip];
        const vec4 p=row[x],u=up[x],d=dn[x],s=row[l],t=row[r];
        const vec4 alongX=creasePoint(s,p,t),alongY=creasePoint(u,p,d);
        const vec4 fSE=facePoint(p,t,d,dn[r]);
        if(borderX||borderY)out[0]=borderX&&borderY?p:borderX?blend4(alongY,p,cy):blend4(alongX,p,cx);
        else{
          const vec4 smooth=creasePoint(creasePoint(up[l],u,up[r]),alongX,creasePoint(dn[l],d,dn[r]));
          out[0]=blend4(blend4(smooth,alongY,cx),blend4(alongX,p,cx),cy);
        }
        if(loop||x+1<w){
           vec4 m=(p+t)*.5f;
           if(!borderY)m=blend4((p+t+fSE+facePoint(p,t,u,up[r]))*.25f,m,cy);
           out[1]=m;
        }
        if(y+1<h){
           vec4 m=(p+d)*.5f;
           if(!borderX)m=blend4((p+d+fSE+facePoint(p,s,d,dn[l]))*.25f,m,cx);
           out[pitch]=m;
           if(loop||x+1<w)out[pitch+1]=fSE;
        }
        out+=2;
      }
    }
    input=dst;
 }
 return (u32)input;
}
