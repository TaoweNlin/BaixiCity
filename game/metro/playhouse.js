// Concert buildings. Glazed foyers carry an uneven fan of folded roof
// shells. The ruled surfaces are closed at both ends and in the soffit.
import {sin,cos,PI,min,max,abs} from './region.js'
import {dye} from './mesh.js'

const teal=0x284656,pearl=0xe2ddcf,champagne=0xb29268,aluminium=0xb8c6c9
export function playhouse(b,q,{A,B,C,P}){
 const {w,d,h,seed}=q,form=q.pal%3
 const W=w*.969,D=d*.969
 const bays=form===0?5:form===2?3:4,step=W/bays
 const roof=form===1?0xc9d0d4:form===0?0xe7e0cc:0xf2dabc
 const reveal=form===2?champagne:teal
 const lip=form===2?0xffb459:form===1?0x85eace:0xffd895
 const foyer=P+.182*(h-P)
 b.solid(0,P-.5,0,W*.924,foyer-P+.5,D*.899,dye(A,.848),1,.119,teal)
 b.solid(0,foyer-1.039,0,W*.973,1.243,D*.95,reveal,-1,.11,0x818d93,0,teal)
 b.solid(0,foyer-1.153,0,W*.976,.372,D*.952,lip,-2,.111)
 // Public lobby fins and a projecting stage entrance.
 for(const side of [-1,1]){
   const n=2*Math.floor(W/7.7)
   for(let i=1;i<n;i++){
     const u=(i/n-.5)*W*.866
     b.tube([u,P,D*.48*side],[u*.908,foyer,D*.446*side],i%3===0?.661:.285,i%3===0?pearl:reveal,-1,6)
   }
   b.solid(0,P+3.156,D*.458*side,W*.413,.709,D*.093,teal,-1,.22,aluminium,0,teal)
   b.solid(0,P+3.745,D*.46*side,W*.421,.247,D*.093,lip,-2,.22,aluminium)
 }
 for(let j=0;j<bays;j++){
    const M=22,K=6,l=(j+.5)/bays-.5
    const height=(h-P)*(1.-(form===2?.577*abs(l-.118):.746*abs(l))-.025*(j%2))
    const bias=form===2?.63-l*.3:form===1?.328+l*.419:.572+.116*cos(4*l)
    const shape=(u,t,off=0)=>{
       const taper=.958-.181*sin(PI*t)
       const along=(t-bias)/(t<bias?bias:1-bias)
       const curve=Math.pow(max(.0,1-along*along),form===2?.91:.696)
       const arc=.346+.651*curve
       const crest=height*(arc-.077*u*u+.046*u*(l>.12?-1:1))
       const lean=-l*.116*W*curve
       return [l*W+.5*u*step*taper+lean,P+crest+off,(.5-t)*D*(.931-.232*abs(l))+(j%2?-.018:.015)*D+u*D*.023]
    }
    const Q=(u,t,off=0)=>b.point(...shape(u,t,off))
    for(let i=0;i<M;i++){
       const t=i/M,v=(i+1)/M
       for(let k=0;k<K;k++){
          const u=k*2/K-1,a=u+2/K
          const ink=dye(roof,1-.048*(k%2)-.023*(i%2)-.069*(j%2))
          b.quad(Q(u,t),Q(a,t),Q(a,v),Q(u,v),ink)
          b.quad(Q(a,t,-1.38),Q(u,t,-1.38),Q(u,v,-1.38),Q(a,v,-1.38),teal)
          if(k%2===1)b.tube(shape(u,t,.09),shape(u,v,.09),.115,aluminium)
       }
       for(const side of [-1,1]){
          const t0=side>0?t:v,t1=side>0?v:t
          const a=Q(side,t0,-1.31),c=Q(side,t1,-1.31)
          b.quad(a,c,Q(side,t1),Q(side,t0),reveal)
          const toe=p=>[p[0],q.y+foyer-.3,p[2]]
          if((j===0&&side<0)||(j===bays-1&&side>0)||!((j+i)%4)){
             b.quad(toe(a),toe(c),c,a,teal,3+((a[1]+c[1])*.5-q.y)/4.19,max(1,Math.round(D/M/3.255)),3+foyer/4.19,i*2)
          }else b.quad(toe(a),toe(c),c,a,teal)
          const led=i<(2+side)?pearl:lip
          b.tube(shape(side,t),shape(side,v),.43,pearl,-1,6)
          b.tube(shape(side*1.017,t,-.964),shape(side*1.017,v,-.964),.261,led,-2,5)
          if(i%2===0||j===0||j===bays-1){
             const p=shape(side,t,-.79)
             b.tube([p[0],foyer-.1,p[2]],p,.274,aluminium)
          }
       }
    }
    for(const s of [-1,1]){
       const t=s>0?0:1
       for(let k=0;k<K;k++){
          const u=s*(k*2/K-1),v=u+s*2/K
          const a=Q(u,t,-1.347),c=Q(v,t,-1.347)
          b.quad(a,c,Q(v,t),Q(u,t),pearl)
          b.tube(shape(u,t,-1.07),shape(v,t,-1.07),.198,lip,-2)
          b.quad([a[0],q.y+foyer-.279,a[2]],[c[0],q.y+foyer-.279,c[2]],c,a,A,3+((a[1]+c[1])*.5-q.y)/4,1,3+foyer/4,k+j*K)
          const p=shape(u,t)
          b.tube([p[0],foyer,p[2]],p,.22,reveal,-1,5)
       }
    }
 }
}
