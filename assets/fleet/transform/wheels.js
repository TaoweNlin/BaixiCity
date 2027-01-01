import {TAU,lerp,mix,V,group,module,joint,bilateral,piece,ball,link,pin,ring,tube,hex,bolt,outline,sheet,grid,shell,lathe,band,soft,rail} from './forge.js'
import * as T from 'three'
export const axles=[[200,414,150,39],[1024,400,164,50]]
function radial(x,y,t,d,z=0){return [x+Math.cos(t)*d,y-Math.sin(t)*d,z]}
function tire(g,m,x,y,r,w){
 // Chevron channels are actual recessed troughs, with tapered ends and rounded shoulders.
 const tread=[[.0,0],[.13,-.2],[.29,-1.2],[.46,-3.25],[.62,-6.4],[.76,-10.2],[.865,-14.8],[.94,-20],[.986,-25.4],[1,-30]]
 let sides=bilateral(g,'肩部',(h,s)=>{
   const count=13,width=TAU/count
   for(let j=0;j<count;j++){
     let t0=(j+(s>0?0:.018))*width
     let ga=[0,.014,.033,.05,.064,.112,.19,.31,.435,.56,.684,.8,.87,.93,.968,.988,1]
     grid(h,m.pneu,ga.length-1,18,(u,v,i)=>{
       let [a,d]=rail(tread,v),tilt=.22*Math.pow(v,.69)
       let taper=soft(.005,.3,v)*(1-soft(.72,.957,v)),l=ga[i]
       let groove=Math.min(l,1-l)
       let depth=2.6*soft(.064,.011,groove)*taper
       let narrow=lerp(.22,1,taper)
       l=l<.5?l*(narrow+(1-narrow)*soft(.04,.31,l)):1-(1-l)*(narrow+(1-narrow)*soft(.04,.31,1-l))
       let pt=radial(x,y,t0+width*l+tilt,r+d-depth,w*a)
       pt[2]-=depth*.51*v
       return pt
     })
   }
   lathe(h,m.pneu,[x,y,0],[[w,r-30],[w+.1,r-32],[w-.6,r-34.5],[w-1.6,r-37],[w-2.9,r-39],[w-3,r-42],[w-7,r-43],[w-14,r-43],[w-15,r-31],[w-18,r-22]],104)
   ring(h,m.seal,[x,y,w-.62],r-35.8,.68,96,[0,0,1],5)
   for(let j=0;j<13;j++){
     let t=TAU*j/13+.215
     for(let k=0;k<3;k++)tube(h,m.pneu,[radial(x,y,t+.017*k,r-34,w-.49),radial(x,y,t+.022+.017*k,r-30,w+.12)],.45,2,4)
   }
 })

}
function rotor(g,m,x,y,r,z){
 // Floaters and through-drilled outer track on a separate wave carrier.
 const track=new T.Shape()
 track.absarc(0,0,r,0,TAU,false)
 function cut(cx,cy,d,n){
   const q=new T.Path()
   for(let j=0;j<n;j++){
     let a=j*TAU/n,p=[cx+d*Math.cos(a),cy+d*Math.sin(a)];j?q.lineTo(...p):q.moveTo(...p)
   }
   q.closePath();track.holes.push(q)
 }
 cut(0,0,r-17,64)
 for(let j=0;j<24;j++){
   cut(Math.cos(j*TAU/24)*(r-5.3),Math.sin(j*TAU/24)*(r-5.3),1.94,8)
   cut(Math.cos((j+.4)*TAU/24)*(r-11.3),Math.sin((j+.4)*TAU/24)*(r-11.3),1.31,7)
 }
 let disk=piece(g,m.disc,new T.ExtrudeGeometry(track,{depth:3.4,curveSegments:40,bevelEnabled:false}),'浮动刹车盘 · 散热孔')
 disk.position.set(x,-y,z)
 ring(g,m.alu,[x,y,z+3.33],r-.43,.43,64,[0,0,1],4)
 ring(g,m.anod,[x,y,z+3.34],r-16.71,.4,64,[0,0,1],4)
 const web=new T.Shape;web.absarc(0,0,r-16.5,0,TAU)
 let bore=new T.Path;bore.absarc(0,0,18.8,0,TAU);web.holes.push(bore)
 for(let i=0;i<6;i++){
   let t=TAU*i/6
   const a=radial(0,0,t-.36,29.8),b=radial(0,0,t-.23,r-20.8),c=radial(0,0,t+.28,r-20.8),d=radial(0,0,t+.24,29.8)
   web.holes.push(outline([a,b,c,d].map(p=>p.slice(0,2)),2.1,true))
   const [cx,cy]=radial(x,y,t+.56,r-18)
   pin(g,m.mach,cx,cy,z+1,z+4.7,5.2,4.5,14)
   pin(g,m.bore,cx,cy,z+4.7,z+4.86,2.42,2.42,10)
   pin(g,m.edge,cx,cy,z+4.86,z+5.4,1.42,1.18,6)
 }
 let spider=piece(g,m.mach,new T.ExtrudeGeometry(web,{depth:3,curveSegments:26,bevelEnabled:false}),'六爪盘座')
 spider.position.set(x,-y,z-.4)
}
function rim(g,m,x,y,r,w,front){
 const h=r-40,sp=front?14:15,depth=w-6
 lathe(g,m.spoke,[x,y,0],[[-depth,h],[-depth+3,h+3],[0,h+3],[depth-3,h+3],[depth,h],[depth,h-4],[depth-3,h-7],[0,h-11],[-depth+3,h-7],[-depth,h-4],[-depth,h]],96)
 pin(g,m.spoke,x,y,-w+5,w-5,26,26,48)
 for(let j=0;j<sp;j++){
   const a=j*TAU/sp,b=a+TAU/sp*.45
   const polar=(R,ang)=>radial(x,y,ang,R).slice(0,2)
   const p=[polar(24,a-.19),polar(h*.46,a-.115),polar(h*.78,a-.06),polar(h-7,a-.134),polar(h-7,b+.008),polar(h*.69,b-.073),polar(25,b-.071)]
   sheet(g,m.spoke,p,-10,20,1.55,[],3)
   shell(g,m.anod,[[radial(x,y,a-.1,26,11),radial(x,y,a-.04,h*.67,11.6),radial(x,y,a-.12,h-6,11.25)],[radial(x,y,a+.07,27,11),radial(x,y,a+.08,h*.67,13.1),radial(x,y,a+.036,h-6,11.5)]],false,3)
 }
 bilateral(g,'轮唇',(h0,s)=>{
   band(h0,m.anod,x,y,depth-4,h+3,9,6,96)
   band(h0,m.sun,x,y,depth+2,h+1.75,5.76,1.96,96)
   ring(h0,m.alu,[x,y,depth+1.13],h-5,.8,96,[0,0,1],5)
   ring(h0,m.peel,[x,y,depth+3.66],h-2.78,.47,96,[0,0,1],5)
   band(h0,m.bore,x,y,w-12,29,13,12,38)
   band(h0,m.alu,x,y,w-7,26.4,3,8,38)
   rotor(h0,m,x,y,front?68:65,w+.3)
 })
}
function caliper(g,m,x,y,r,w,front){
 const s=1,z=w+4
 const k=joint(g,'对置活塞',x,y).pivot
 const h=group(k,'金色径向卡钳');h.position.set(-x,y,0)
 k.rotation.z=front?.014:-.119
 const p=(a,b)=>[x+s*a,y+b]
 sheet(h,m.brass,[p(41,-44),p(50,-51),p(65,-46),p(72,-33),p(73,-14),p(69,-7),p(73,6),p(70,28),p(64,45),p(50,48),p(43,42),p(50,13),p(53,-6)],z-15,20,1.7,[],5)
 sheet(h,m.gold,[p(50,-44),p(58,-46),p(69,-32),p(70,-16),p(66,-11),p(68,9),p(63,36),p(53,43),p(48,37),p(55,7),p(56,-19)],z+6,3,1,[],4)
 for(let i of [-1,1]){
   let [a,b]=p(58,i*31)
   pin(h,m.brass,a,b,z+8,z+11,7.5,6,16);hex(h,m,a,b,z+11,3.6)
   let [c,d]=p(65,i*19)
   pin(h,m.red,c,d,z+9,z+10,2,2,8)
 }
 const [a,b]=p(64,0)
 pin(h,m.bore,a,b,z+2,z+10,1.9)
}
function springs(g,m,a,b,r,turns=6){
 const av=V(...a),bv=V(...b),e=bv.clone().sub(av).normalize()
 const side=e.clone().cross(new T.Vector3(0,0,1)).normalize(),up=side.clone().cross(e)
 const helix=[]
 for(let i=0;i<=turns*12;i++){
    const t=i/(turns*12),theta=TAU*t*turns
    let p=av.clone().lerp(bv,t).addScaledVector(side,r*Math.sin(theta)).addScaledVector(up,r*Math.cos(theta))
    helix.push([p.x,-p.y,p.z])
 }
 tube(g,m.brass,helix,3.5,turns*14,8)
 for(const [u,v] of [[-.06,.014],[.99,1.065]]){
   link(g,m.bore,mix(a,b,u),mix(a,b,v),r+3)
 }
}
function frontArm(g,m){
 const hole=[[252,422],[265,397],[320,380],[368,381],[356,404],[340,421]]
 pin(g,m.bore,200,414,48,65,27)
 sheet(g,m.alu,[[182,405],[198,390],[236,386],[270,373],[316,360],[382,361],[397,371],[386,393],[361,430],[350,435],[244,435],[203,438],[185,429]],61,10,2.2,[hole],8)
 sheet(g,m.mach,[[198,394],[246,386],[319,364],[377,364],[370,372],[312,372],[257,390],[244,414],[230,430],[210,430],[190,421]],73,1,.56,[],6)
 for(let [x,y,b,s] of [[200,414,24,1],[386,374,12,0],[352,425,11,0]]){
   pin(g,m.anod,x,y,54,76,b*.99)
   band(g,m.edge,x,y,73,b,b*.31,7,36)
   pin(g,s?m.seal:m.brass,x,y,76,81,b*.68,b*.56,18)
   band(g,m.mach,x,y,79,b*.56,b*.16,3.3,24)
   pin(g,m.black,x,y,81,83,b*.34,b*.34,10)
 }
 for(let p of [[237,398],[248,427],[321,366],[363,369]])hex(g,m,...p,73.16,2.43)
 const a=[263,384,55],b=[344,221,65]
 tube(g,m.seal,[[254,382,51],[265,337,50],[293,301,53],[307,245,39],[376,202,43]],2.8)
 link(g,m.edge,a,b,10.1)
 for(let [u,v,r,R,c] of [[.005,.22,18,15,m.mach],[.17,.22,18,19,m.bore],[.22,.466,14,14,m.alu],[.41,.47,18,18,m.anod],[.47,.51,16,16,m.edge],[.51,.96,14,14,m.bore],[.937,1,20,18,m.mach]]){
   link(g,c,mix(a,b,u),mix(a,b,v),r,R)
 }
 springs(g,m,mix(a,b,.55),mix(a,b,.91),17,5)
}
function rearArm(g,m){
 const p=[[750,328],[841,324],[904,333],[1013,375],[1045,393],[1048,412],[1020,426],[896,419],[820,418],[773,392]]
 sheet(g,m.bore,p,61,14,2.2,[[[793,346],[839,339],[879,347],[849,391],[806,392]]],6)
 sheet(g,m.ink,[[804,316],[849,314],[878,321],[984,358],[1021,377],[1014,387],[887,353],[871,341],[839,328],[807,329]],74,9,2,[],5)
 sheet(g,m.anod,[[811,322],[848,321],[876,327],[996,366],[992,371],[884,344],[870,334],[838,325],[818,326]],83.8,1,.45)
 const hole=[[873,399],[886,383],[905,383],[923,399]]
 sheet(g,m.alu,[[814,406],[830,389],[844,367],[840,358],[825,355],[839,349],[886,356],[952,375],[970,386],[954,406],[920,412],[870,414],[833,413]],77,9,2.1,[hole],5)
 sheet(g,m.mach,[[847,356],[890,362],[959,381],[951,387],[898,373],[855,367]],87,1,.5)
 for(let p of [[856,366],[835,403],[941,397],[957,386]])hex(g,m,...p,87.9,2.5)
 for(let p of [[911,341],[983,368]])hex(g,m,...p,85,2.4)
 for(let [z,z2,r,R,k] of [[56,80,26,26,m.anod],[80,84,28,28,m.mach],[84,87,28,25,m.alu],[87,91,23,23,m.edge],[91,93,20,18,m.mach],[93,94,14,14,m.bore],[94,95,9,9,m.black]])
   pin(g,k,1024,400,z,z2,r,R,36)
 ring(g,m.ocean,[1024,400,94],9.4,.81,32)
 link(g,m.mach,[784,330,37],[838,269,44],13)
 springs(g,m,[788,325,37],[833,271,44],15.6,5)
}
export function wheelBody(g,m,index){
 let [x,y,r,w]=axles[index],front=!index
 const assembly=joint(g,front?'01 · 前桥回收':'02 · 后桥回收',x,y),track=assembly.slot
 const yaw=joint(track,front?'转向柱':'后束角',x,y)
 const hub=joint(yaw.slot,front?'前轮 · 翻折轴':'后轮 · 翻折轴',x,y)
 const wheel=joint(hub.slot,front?'前轮 · 旋转':'后轮 · 旋转',x,y)
 tire(module(wheel.slot,'定向胎'),m,x,y,r,w)
 rim(module(wheel.slot,'旋叶锻轮'),m,x,y,r,w,front)
 const strut=joint(track,front?'前叉伸缩':'后臂伸缩',x,y)
 bilateral(strut.slot,'悬架',(h,s)=>{
   caliper(h,m,x,y,r,w,front)
   ;(front?frontArm:rearArm)(module(h,front?'镂空前摇臂':'后摇臂'),m)
 })
 return {gear:assembly.pivot,strut:strut.pivot,hub:hub.pivot,yaw:yaw.pivot,wheel:wheel.pivot}
}

