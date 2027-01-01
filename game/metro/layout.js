import {mountain,profile,coast,fringe,extent,influence,land,seed,noise,step,lerp,limit,PI,sin,cos,hypot,abs,max,min,crown,beacon} from './region.js'
export const X=[-3700,-3415,-3209,-3041,-2882,-2680,-2525,-2297,-2066,-1851,-1685,-1531,-1328,-1166,-1017,-831,-649,-447,-246,-51,166,311,525,738,902,1035,1213,1380,1536,1615,1817,1991,2159,2357,2531,2684,2811,2983,3221,3418,3614,3817,3964,4113,4312,4481,4663,4965]
export const Z=[-4873,-4609,-4350,-4054,-3803,-3577,-3382,-3196,-3027,-2804,-2573,-2357,-2153,-1960,-1757,-1581,-1407,-1244,-1054,-874,-683,-491,-194,-29,155,362,527,712,884,1105,1343]
const westAxis=x=>x<-764
export function grid(x,z){
 const v=step(96,532,hypot(x-crown.x,z-crown.z))
 const m=step(2,278,fringe(x,z))*v
 const radial=step(881,2301,abs(x-458)+abs(z+943))
 const bend=m*radial
 const tx=x+m*(sin(.00475*z+.0011*x)*19+sin(x*.00337+z*.00138)*46)+bend*107*sin(.00209*z+.00087*x)
 const river=profile(tx)
 let tz=z+m*(sin(.00431*x-.00132*z)*22+cos(z*.00311+x*.00136)*51)+bend*83*sin(.00303*x-.00077*z)
 const along=z<-342?river.north+422:river.south+263
 const shift=1-step(149,1651,abs(z+342))
 tz=lerp(tz,z+along*v,shift)
 // The north-bank arterial meets the end of the existing boulevard.
 if(x===902&&z===-491)return {x:901.18,z:-440.21}
 return {x:tx,z:tz}
}
export const monuments=[
 // block centre, name, height, footprint, concept and palette
 [1716,-964,'云汐之巅',613,104,106,'spire',1],
 [1904,-964,'双潮门',421,112,74,'portal',4],
 [1716,-1858.5,'白浪国际',315,85,79,'twist',0],
 [1458,-964,'望潮座',216,87,69,'cascade',6],
 [1716,-1149,'天弧中心',354,82,81,'slant',3],
 [2075,-778.5,'枫翼大厦',334,87,77,'wings',3],
 [1904,-778.5,'太平洋剧场',85,114,91,'shell',5],
 [1716,-778.5,'日晷大厦',276,88,81,'cylinder',4],
 [2075,-1858.5,'北辰中心',352,90,83,'cascade',2],
 [2258,-1494,'涟漪会馆',125,94,89,'shell',6],
 [2075,-1669,'穹蓝总部',327,91,85,'arc',0],
 [2747.5,-1149,'镜帆酒店',304,73,61,'sail',4],
 [1904,619.5,'星港广播塔',442,77,77,'needle',3],
 [1716,619.5,'鲸湾中心',261,76,82,'arc',0],
 [-1608,-778.5,'水镜双星',387,109,91,'twins',4],
 [-1768,-964,'云渡证券',312,78,76,'slant',0],
 [-1429.5,-964,'天幕公馆',274,75,72,'twist',6],
 [-2181.5,444.5,'海风之冠',292,87,75,'sail',2],
 [631.5,-2056.5,'极昼集团',357,100,82,'portal',5],
 [817,-1858.5,'银岭金融',311,74,71,'cascade',6],
 [418,-1858.5,'旋光中心',303,89,77,'twist',7],
 [631.5,-3289,'巡星大厦',304,79,79,'cylinder',3],
 [-2602.5,-2255,'天汉电视塔',340,74,73,'needle',5],
 [3890.5,-1494,'南十字座',265,80,79,'slant',2],
 [4038.5,258.5,'群岛歌剧院',94,95,92,'shell',4],
 [2444,-778.5,'镜帆星阁',263,113,89,'loom',1],
 [2607.5,-778.5,'潮音剧院',135,87,82,'shell',5],
 [3319.5,-587,'远航中心',342,81,131,'keel',0],
 [3516,-778.5,'银泉大厦',275,92,87,'facet',7],
 [3102,63,'海豚公馆',231,81,142,'twist',2],
 [3516,63,'飞虹双子',324,111,129,'twins',5],
 [3715.5,63,'红港湾',269,121,92,'sail',3],
 [3516,-111.5,'星幕码头',78,111,125,'wave',5],
 [3715.5,-778.5,'北辰环球',358,101,128,'loom',4],
 [3890.5,-964,'翼湾公馆',272,76,94,'slant',5],
 [4038.5,-111.5,'澄海塔',308,96,111,'keel',6],
 [4212.5,-964,'月岸广场',205,93,119,'arc',2],
 [2258,444.5,'星港瞭望塔',beacon.y,69,72,'beacon',1],
 [1904,-111.5,'逐星之轮',164,143,56,'wheel',4],
 [1716,994.5,'南湾邮轮港',73,158,142,'wave',0],
 [2075,994.5,'云鲸帆船会',173,86,107,'yacht',2],
 [-1958.5,-964,'水镜天街',292,146,101,'garden',2],
 [-1608,-1494,'恒曜金座',349,85,98,'deco',4],
 [-1768,-1325.5,'新月大厦',342,105,92,'halo',3],
 [-2181.5,-111.5,'西湾冰场',67,157,106,'stadium',2],
 [631.5,-2465,'极昼竞技场',81,164,195,'stadium',5],
 [631.5,-2255,'极昼空中花园',246,147,132,'garden',7],
 [2075,-1494,'琉璃塔',229,88,91,'facet',2],
 [2258,-778.5,'金穗交易所',227,117,82,'deco',4],
 [2258,-587,'白汐艺文馆',91,193,99,'wave',5],
 [2607.5,-1669,'滨江空间站',184,104,94,'halo',0],
 [3102,258.5,'浪潮新城',210,81,143,'yacht',5],
 [-2411,-2465,'天汉星轨',226,108,89,'facet',0],
 // A full-width commercial tower needs a level street block. The west
 // station hillside keeps its wooded slope and low-rise neighbours.
 [-2411,-1149,'晓风里',145,116,100,'garden',3],
 [-346.5,-1669,'栖霞国际',186,78,85,'facet',7],
 [2075,-3479.5,'北岸天文馆',149,107,123,'halo',6],
 [3715.5,-1494,'东湾中心',225,96,83,'yacht',2],
 [4212.5,444.5,'渔市工场',62,93,98,'wave',4],
 [1904,258.5,'星港迎宾馆',204,87,106,'deco',4]
]
const wxz=(x,z)=>x>extent.west+19&&x<extent.east-19&&z>extent.north+33&&z<extent.south-13
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const mid=(a,b)=>({x:(a.x+b.x)*.5,z:(a.z+b.z)*.5})
export function makePlan(){
 const sites=[],roads=[],parks=[],plots=[],icons=[],failure=[]
 const nodes=X.map(x=>Z.map(z=>grid(x,z)))
 const water=Z.indexOf(-491)
 const band=(x,z)=>fringe(x,z)<17
 function route(a,b,w,key,bridge=false,link=false){
   const c=mid(a,b)
   if(!link&&(band(c.x,c.z)||!wxz(c.x,c.z)))return
   if(!bridge&&(!land(a.x,a.z,3)||!land(b.x,b.z,3)))return
   if(!bridge&&!link&&(mountain(c.x,c.z)>62||mountain(a.x,a.z)>93||mountain(b.x,b.z)>93))return
   const D=dist(a,b)
   if(D<2.6)return
   roads.push({a,b,w,length:D,key,bridge,link})
 }
 const span=[-3209,-2680,-2066,-1531,-1017,1213,1817,2357,2811,3418,4113,4663]
 for(let i=0;i<X.length;i++)for(let j=0;j<Z.length;j++){
   const a=nodes[i][j],x=X[i],z=Z[j]
   const cross=span.includes(x)
   if(i<X.length-1)route(a,nodes[i+1][j],j===water||j===water+1||j%4===0?23:13,'E'+j)
   if(j<Z.length-1&&(j!==water||cross))route(a,nodes[i][j+1],cross?24:13,'N'+i,j===water)
 }
 for(let i=0;i<X.length-1;i++)for(let j=0;j<Z.length-1;j++){
   if(j===water)continue
   const x=(X[i]+X[i+1])*.5,z=(Z[j]+Z[j+1])*.5
   const a=nodes[i][j],b=nodes[i+1][j],c=nodes[i+1][j+1],d=nodes[i][j+1]
   const p=mid(mid(a,b),mid(c,d)),cx=p.x,cz=p.z
   const icon=monuments.find(v=>abs(x-v[0])<12&&abs(z-v[1])<13)
   const R=seed(5728711+1469*i+38563*j)
   const zone=influence(cx,cz)
   const above=mountain(cx,cz)
   const clear=fringe(cx,cz)>73&&land(cx,cz,60)&&wxz(cx,cz)&&above<31
   if(!clear){if(icon)failure.push(icon[2]);continue}
   let yaw=Math.atan2((a.z+d.z)-(b.z+c.z),(b.x+c.x)-(a.x+d.x))
   const u=cos(yaw),v=sin(yaw)
   let width=min(dist(a,b),dist(d,c)),depth=min(dist(a,d),dist(b,c))
   const edgeW=abs((d.x-a.x)*u-(d.z-a.z)*v)+abs((c.x-b.x)*u-(c.z-b.z)*v)
   const edgeD=abs((b.x-a.x)*v+(b.z-a.z)*u)+abs((c.x-d.x)*v+(c.z-d.z)*u)
   width-=min(.33*width,edgeW*.58)+35
   depth-=min(.33*depth,edgeD*.58)+35
   if(min(width,depth)<19)continue
   const {h,density,ward}=zone
   const id=i*100+j
   const rural=density<.113||above>9
   if(!icon&&(R()>.667+density*.49||rural&&R()>.363)){
     parks.push({id,x:cx,z:cz,w:width,d:depth,yaw,ward});continue
   }
   const block={id,x:cx,z:cz,w:width,d:depth,yaw,ward}
   plots.push(block)
   function push(x,z,w,d,H,style,pal,offset=0,name=''){
      const y=mountain(x,z)
      const key=sites.length
      const q={id:key,plot:id,x,z,w,d,h:H,y,yaw:yaw+offset,ward,style,pal,name,seed:R()*2147483647|0}
      sites.push(q);if(name)icons.push(q)
      return q
   }
   if(icon){
     const [, ,name,H,w,D,style,pal]=icon
     const anchor=style==='spire'?crown:style==='beacon'?beacon:null
     const sx=anchor?.x??cx,sz=anchor?.z??cz
     push(sx,sz,min(w,width-1),min(D,depth-1),H,style,pal,0,name)
     continue
   }
   const nx=limit(Math.floor(width/(h>112?47:31)+R()),1,5),nz=limit(Math.floor(depth/(h>112?44:33)+R()),1,5)
   const W=width/nx,D=depth/nz
   const style=R.pick(['plain','plinth','plain','chamfer','point','plain'])
   const color=(ward+(R()*3|0))%8
   const point=R()*nx*nz|0
   for(let k=0;k<nx;k++)for(let l=0;l<nz;l++){
     const big=k*nz+l===point
     if(!big&&R()<.083+(1-min(1,density))*.32)continue
     const w=W*(.58+.33*R()),d=D*(.643+.259*R())
     const tr=(k+.5)*W-width*.5+(R()-.5)*(W-w)*.916,tz=(l+.5)*D-depth*.5+(R()-.5)*(D-d)*.916
     const x=cx+tr*u+tz*v,z=cz+tz*u-tr*v
     const angle=(R()-.5)*.061
     const gap=hypot(w,d)*.41
     if(fringe(x,z)<gap+16||!land(x,z,gap+14)||!wxz(x,z)||mountain(x,z)>31)continue
     const grade=R(),rise=(big?.512:.096)+.451*R()**1.8
     let H=8.2+grade**2*max(13,17+43*density)+h*rise
     if(rural)H=6+R()*9
     H=min(H,min(w,d)*(big?6.728:4.724),big?322:218)
     const tier=H>126?R.pick(['chamfer','point','shelf','chamfer','lantern','cylinder','point']):H>58?style:'plain'
     push(x,z,w,d,H,tier,big||R()<.46?R()*8|0:color,angle)
   }
 }
 return {sites,roads,plots,parks,icons,nodes,failure}
}
