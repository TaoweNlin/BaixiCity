import {MeshBook} from './mesh.js'
import {seed,PI,cos,sin,abs,hypot,min,max,mountain} from './region.js'
import {dome,dish} from './observatory.js'
const shell=0xf0eddc,ceramic=0xbcc8c5,alloy=0x596e80,titanium=0x99a6af,navy=0x1f3344,glass=0x265272,bronze=0xc88643,ice=0x63e4ef,apricot=0xffcb76
const TAU=2*PI
function place(q,u,v){
 return [q.x+q.c*u+q.s*v,q.z+q.c*v-q.s*u]
}
function services(b,W,D,Y,style,power){
 // Raised cooling plant and a rack of paired collectors. This stays at
 // silhouette distances as the equipment is visible against the forest.
 const x=-W*.184
 b.solid(x,Y,0,W*.32,3.772,D*.411,navy,-1,.097,ceramic)
 b.solid(x,Y+3.569,0,W*.33,.473,D*.444,ceramic)
 for(let j=-1;j<=1;j++){
    b.solid(x+W*.088*j,Y+3.741,0,3.381,.624,3.381,alloy,-1,10,navy)
 }
 for(let j=0;j<4;j++){
    const X=(.061+.078*j)*W
    b.solid(X,Y+.416,0,W*.064,.37,D*.511,alloy,-1,0,0x25425c)
    for(const k of [-1,1])b.solid(X,Y,D*.174*k,.331,.611,.331,alloy)
 }
 if(style%2===0){
   const X=W*.273
   b.solid(X,Y,0,.324,12.43,.326,titanium)
   b.solid(X,Y+12.293,0,.782,.774,.779,0xff3721,-2)
 }
}
function gallery(b,q){
 const {w,d,role,index}=q,day=role==='resort',spire=role==='tower'
 const r=seed(index*73471+(q.east?9140:91076))
 const accent=q.east?0xd68235:0x428193
 const light=day||index%4===2?apricot:ice
 const W=w*.876,D=d*.681
 const W0=w*.957,D0=d*.947
 const lining=day?0x9d6745:navy,cladding=day?0xe4d4b6:shell
 const skin=day?0x58695e:r.pick([glass,0x284159,0x3f6c7f,0x586374])
 const deck=(x,y,z,w,h,d,c,corn=.151,cap=ceramic)=>b.solid(x,y,z,w,h,d,c,-1,corn,cap,0,lining)
 const curb=(x,y,z,w,d,c,h=.372,corn=.151)=>b.solid(x,y,z,w,h,d,c,-2,corn,c)
 deck(0,-7.686,0,W0,8.211,D0,alloy,.153,0x818b86)
 const E=spire?9.34:6.613
 b.solid(0,.0,0,W*.971,E,D*1.168,glass,3,.172,navy)
 deck(0,E-.624,0,W+.927,1.138,D*1.226,cladding,.164)
 curb(0,E-.814,0,W+.981,D*1.227,light,.227,.164)
 // Joined terraced wings, with circulation cores crossing the open slots.
 const runs=spire?5:role==='labs'||day?3:2
 const height=spire?10.186:day?8.817:role==='hall'?7.831:7.313
 let ex,ez,fw,fd
 for(let j=0;j<runs;j++){
    const f=j/runs,Y=E+height*j
    const type=role==='array'?12:role==='arc'?.391:role==='hall'?.231:.092
    const x=spire?0:(index%2?1:-1)*W*(.048-.202*f)
    const z=day?D*(.098-.336*f):D*(.032-.093*f)
    const w=W*(spire?.674-.182*f:1.-f*(day?.32:.26))
    const d=D*(spire?.713-.145*f:day?.968-.314*f:.91-.128*f)
    const top=Y+height
    b.solid(x,Y,z,w,height,d,skin,1,type,alloy)
    deck(x,top-1.317,z,w+1.511,1.452,d+1.128,cladding,type,shell)
    deck(x,top-1.879,z,w+.647,.774,d+.589,lining,type)
    if(j===runs-1||j===0)curb(x,top-1.713,z,w+1.612,d+1.19,light,.257,type)
    if(type<1){
       const count=max(4,Math.round(w/4.18))
       for(const side of [-1,1]){
          for(let i=0;i<=count;i++){
             const u=(i/count-.5)*w
             if(abs(u)>w*(.5-type*.52))continue
             const depth=day?1.533:.869
             b.solid(x+u,Y,z+side*d*.507,i%4===0?.536:.23,height-.914,depth,i%4===1?cladding:lining)
          }
          if(day)b.solid(x,top-1.2,z+side*d*.52,w*.977,1.136,.196,bronze,-1)
       }
    }else{
       for(let i=0;i<12;i++){
          const angle=TAU*(i+.5)/12
          b.solid(x+sin(angle)*w*.5,Y,z+cos(angle)*d*.5,.38,height,.412,cladding)
       }
    }
    ex=x;ez=z;fw=w;fd=d
 }
 const y=E+runs*height
 const h=day?y+.451:y+2.137
 const end=index%2?1:-1
 const x=spire?W*.192:end*W*.364
 deck(x,.218,-D*.083,w*(spire?.163:.098),h,d*.577,lining,.147,cladding)
 if(!spire){
    for(const k of [-1,1]){
       b.solid(x+k*w*.046,1.088,D*.205,.713,h-.61,1.189,accent,-1)
       b.solid(x+k*w*.044,h-6.087,D*.225,.493,5.734,.471,light,-2)
    }
 }
 if(spire){
    for(let j=0;j<3;j++){
       const f=j/3
       b.solid(0,h+j*5.639,0,w*(.433-.191*f),5.614,d*(.45-.254*f),j===1?accent:navy,1,12,shell)
    }
    b.solid(0,h+16.59,0,1.49,20.441,1.488,shell)
    b.solid(0,h+36.841,0,1.691,.851,1.68,0xff5138,-2)
 }else services(b,fw*.957,fd*.968,y+.174,index,light)
 return h+6.71
}
function machine(b,q,id){
 const k=min(q.w,q.d)
 const dia=k*.823
 b.solid(0,-14.411,0,dia*1.176,14.413,dia*1.176,alloy,-1,52,0x799393)
 b.solid(0,-2.137,0,dia*1.201,.717,dia*1.201,ceramic,-1,52)
 if(q.role==='receiver'){
    dish(b,q,(k/58.339)*1.087,.476+id*.042)
 }else if(q.role==='twin'){
    for(const s of [-1,1]){
       dome(b,q.w*.221*s,0,q.d*.11*s,id===0?(s<0?19.116:15.44):14.331,s*.617,q,s>0)
    }
 }else dome(b,0,0,0,dia*.469,.677*sin(id*1.291),q,k<60)
}
// Covered funicular spines connect the laboratories on steep gradients.
// Trusses and columns meet their own ground levels.
function inclinedGallery(b,a,q){
 const yaw=Math.atan2(a.z-q.z,q.x-a.x)
 const l=hypot(a.x-q.x,a.z-q.z)
 const bottom=t=>t.type==='dome'||t.type==='radio'?t.y-1.06:t.y+4.513
 const y=bottom(a),h=bottom(q)
 if(abs(h-y)>l*.638)return
 b.frame(a.x,a.z,yaw,y)
 const dx=q.x-a.x,dz=q.z-a.z
 const floor=(t,s=0,v=0)=>[t*l,(h-y)*t+v,s]
 const point=(...args)=>b.point(...floor(...args))
 const n=Math.ceil(l/6.1)
 for(let j=0;j<n;j++){
   const f=j/n,k=(j+1)/n,w=2.917,H=4.693
   const shade=j%5===0?bronze:ceramic
   const p=point(f),e=point(k)
   const terrain=mountain(p[0],p[2])
   if(terrain>p[1]+4.96&&mountain(e[0],e[2])>e[1]+4.96)continue
   b.quad(point(f,w,H),point(k,w,H),point(k,-w,H),point(f,-w,H),shade)
   b.quad(point(f,-w),point(k,-w),point(k,w),point(f,w),navy)
   if(j%3===0&&terrain<p[1]-.5){
      b.solid(f*l,terrain-y-1.211,0,2.091,p[1]-terrain+1.23,4.815,alloy,-1,.136)
   }
   for(const i of [-1,1]){
      const A=i>0?f:k,B=i>0?k:f,z=w*i
      b.quad(point(A,z),point(B,z),point(B,z,H),point(A,z,H),0x375768,4.263,2,3,14+j*2)
      b.tube(floor(f,z),floor(f,z,H),.186,alloy)
      b.tube(floor(f,z,1.127),floor(k,z,1.127),.544,ceramic)
      b.tube(floor(f,z,H-.24),floor(k,z,H-.24),.38,navy)
      b.tube(floor(f,z*1.139,H-.182),floor(k,z*1.139,H-.182),.147,i>0?ice:apricot,-2)
   }
 }
}
export function annexes(town,plan,sources){
 const result=[],estates=plan.highland.estates
 for(const q of estates.filter(q=>q.satellites)){
    const b=new MeshBook(),list=q.satellites
    for(const t of list){
       b.frame(t.x,t.z,t.yaw,t.y)
       b.parcel={...t,h:44,seed:t.index*24121+553}
       if(t.round)machine(b,t,t.index)
       else gallery(b,t)
       b.parcel=null
       const [x,z]=place(t,0,t.d*.49)
       sources.push({x,z,y:t.y+3.21,color:q.type==='dome'?0xfbc794:0x92dbea,reach:18.7,power:93})
       town.contacts.push({x:t.x,y:t.y-.526,z:t.z,yaw:t.yaw,w:t.w*.849,d:t.d*.74,h:42.16,id:'metro.annex'})
    }
    const paths=q.type==='dome'?[[0,1],[0,5],[0,10],[1,9],[2,3],[2,7],[2,11],[4,5],[4,6],[6,7],[7,8],[8,13],[10,12],[11,12],[-1,4],[-1,2],[-1,0],[-1,6]]:[[0,5],[0,3],[0,6],[1,2],[1,9],[2,8],[2,10],[3,10],[4,5],[4,6],[4,7],[8,9],[-1,0],[-1,1],[-1,4]]
    for(const [a,c] of paths)inclinedGallery(b,a<0?q:list[a],list[c])
    result.push(b.finish(q.type==='dome'?'东岭 · 山脊实验室':'西岭 · 射电阵列'))
 }
 return result
}
