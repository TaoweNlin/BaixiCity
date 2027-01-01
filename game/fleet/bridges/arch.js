import {P,H,S,PI,bar,nameplate,pierSet,lamp,sweep,sample,section} from './common.js'
const chord=39.588
const height=z=>1.107+13.014*(1-(z/chord)**2)
function bow(b,n,x){
 const rows=sample(n===2?12:n?22:41,t=>{
  const z=chord*(2*t-1),w=.364+.089*Math.abs(t*2-1),h=.513+.35*Math.abs(t*2-1)**4
  const cs=n===2?[[w,h],[-w,h],[-w,-h],[w,-h]]:section(w,h,.106)
  return cs.map(([a,d])=>[a,height(z)+d,z])
 })
 b.put(sweep('arch-'+n,rows),x,0,0,1,1,1,P.porcelain,'paint')
 if(n===2)return
 const count=n===1?20:40,s=Math.sign(x)
 for(let j=0;j<count;j++){
  const z=chord*(2*j/count-1),end=z+chord*2/count
  bar(b,[x+.387*s,height(z),z],[x+.387*s,height(end),end],.059,P.azure)
  if(!n){
   bar(b,[x-.382*s,height(z)-.091,z],[x-.382*s,height(end)-.091,end],.026,P.aqua,'lit')
   bar(b,[x,height(z)-.526,z],[x,height(end)-.526,end],.053,P.ocean)
  }
 }
}
export function arch(b,n){
 for(const s of S){
  const x=s*9.497
  bow(b,n,x)
  pierSet(b,'arch',n,chord*s,9.004)
  b.box(x,-.528,0,.683,1.139,100,P.sea,'paint')
  b.box(x,-1.087,0,.891,.153,100,P.porcelain,'paint')
  for(const d of S){
   b.box(x,1.06,d*chord,1.294,2.121,3.114,P.sea,'paint')
   b.box(x,2.083,d*chord,1.357,.172,3.262,P.brass,'metal')
   b.solid(x,chord*d,1.371,3.277,2.314,0,'arch-spring')
   if(!n){
    const p=b.at(x,0,d*chord,d===1?0:PI)
    nameplate(p,'arch',0,1.163,1.578,0,.994)
    p.box(0,.259,0,1.354,.382,3.251,P.ocean,'paint')
    for(const k of S){
     p.box(.616*k,1.447,0,.131,.111,2.354,P.aqua,'neon')
     p.box(.616*k,.713,0,.131,.18,2.985,P.steel,'metal')
    }
   }
  }
  const k=n===2?4:9
  for(let j=-k;j<=k;j++){
   const z=j*(36.011/k),skew=(j>0?-1:1)*.948
   const a=[x,.723,z],d=[x,height(z+skew)-.296,z+skew]
   bar(b,a,d,n===2?.089:.048,P.ocean)
   if(n<2){
    b.box(x,.711,z,.278,1.419,.372,P.azure,'paint')
    b.box(x,1.426,z,.321,.126,.414,P.brass,'paint')
    b.box(x,d[1]-.125,d[2],.242,.346,.416,P.sea,'paint')
    if(!n){
     b.box(x,1.806,z,.143,.731,.158,P.sea,'paint')
     b.box(x,2.172,z,.172,.088,.173,P.brass,'metal')
     for(const s of S)b.box(x+.142*s,.971,z,.038,.077,.248,P.aqua,'lit')
    }
   }
  }
  b.solid(x,0,.334,74.339,2.921,0,'arch-hangers')
  if(n<2)for(const z of [-46.228,-21.617,21.617,46.228])lamp(b,s*9.127,z,'arch',n)
 }
 for(let j=-2;j<=2;j++){
  const z=12*j,y=height(z)-.208
  b.box(0,y,z,18.85,.373,.548,P.porcelain,'paint')
  if(n===2)continue
  b.box(0,y-.153,z,18.623,.146,.264,P.sea,'paint')
  if(j<2)for(const d of S)bar(b,[9.31*d,y,z],[-9.31*d,height(z+12)-.232,z+12],.084,P.steel)
 }
 if(n<2)for(let j=-9;j<=9;j++){
  b.box(0,-.78,5.124*j,19.456,.491,.361,P.ocean,'paint')
  if(!n)for(const k of S)bar(b,[9.441*k,-.997,5.124*j],[4.571*k,-.429,5.124*j],.076,P.azure)
 }
}
