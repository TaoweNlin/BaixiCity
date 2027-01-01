import {pi,clamp,ramp,mix,bell,spot,skin,torso,profile,tint,ring} from '../../tops/cut.js'

// Shared block in the drawing's frontal and side projections. All
// three cuts finish against the same pelvis and throat sockets.
const female=profile([
 [186,21.9,28.2,-16.6,6],[196.5,22.35,28.8,-17.6,6],
 [200,32,29.3,-22.4,6],[204,49.5,30.2,-26.5,6],[208.5,64.8,31.3,-29,6.5],
 [214,71,33.8,-31,7],[222,71.4,38.6,-33,8],[236,66.5,51,-35.5,10],
 [248,62,67.1,-37,12],[260,60.4,77.1,-37.4,14],[269,60.5,80.1,-37.1,15],
 [278,59.3,79.1,-36.5,15],[293,55.4,74,-34.4,15],[308,53.6,71.5,-34.6,14.5],
 [323,52.9,70.7,-35.4,14],[337,51.8,69.8,-35.6,13.9],
 [341,49.6,68.3,-35.7,13.5],[346,46.8,66.3,-35.1,13.5],[352,45.2,62.9,-34,13.5]
])
const male=profile([
 [153,25.3,31.4,-20.8,5],[163,28.7,34.6,-23,5.9],[168,42,36.9,-24.3,6.2],
 [175,56,42.8,-27.1,7.6],[182,73.5,48.6,-30,8.8],[188,88.6,52.2,-32,9],
 [196,96.3,55,-34.2,11],[207,94.4,59.6,-36.2,12],[225,86.1,66.7,-39.8,13],
 [241,80.2,72.4,-40.3,13.2],[265,76.1,75.2,-38.1,14],[289,74.6,77.2,-36.8,15.3],
 [310,73.5,78,-35,15.2],[337,72.8,79.2,-34.2,15.4],[362,72.1,80.2,-34.8,16],
 [391,73,81.5,-36.2,16],[410,73.9,82.1,-37.1,15],
 [425,75.5,82.7,-41.2,13.5],[434,76.4,83.4,-42.4,13.5],
 [442,78.6,83,-43.55,13.5],[454,81.4,80,-43.4,13.5]
])
function relief(F,index,x,y,s,c){
 const X=Math.abs(x)
 const front=ramp(-.15,.6,c),rear=ramp(.01,-.62,c)
 const hem=F?324:395,under=F?286:278
 const fold=(x0,y0,w,h,skew)=>spot(x-x0,y-y0-(x-x0)*skew,w,h)
 const crease=(x0,y0,w,h,skew)=>fold(x0,y0,w,h,skew)-.81*fold(x0,y0+h*1.2,w,h*.91,skew)
 const flat=index===2?.85:index===3?.81:F?.68:.84
 const near=ramp(hem+13,hem+4,y)*ramp(under-57,under-23,y)
 const ribs=1.46*Math.sin(16*s+.128*y+.27*Math.sin(.52*x))*bell((y-hem)/9)
 let d=front*(F?-.95*spot(X-41,y-289+.41*(X-42),10,6.5)
                  +.89*spot(X-46,y-269,6.6,24)
                  -1.19*spot(X-34,y-313-.4*(X-37),8,4.5)
                  +1.48*crease(-7,313,21,6.5,.31)
                  +1.73*crease(28,322,15,5.9,-.65):
           -1.99*spot(X-61-.06*(y-303),y-278,5.7,46)
           +1.59*spot(X-55-.06*(y-290),y-265,7.8,47)
           -1.88*spot(X-37+.039*(y-307),y-342,4.1,44)
           +1.45*crease(-14,369,37,9,.71)
           +2.44*crease(37,387,24,7.3,-.67))
 d+=rear*(2.64*crease(30,hem-11,22,8,.67)+2.51*crease(-14,hem-9,26,9,.54)
    +2.23*crease(-38,hem-8,15,6.2,.86)-1.51*fold(-9,under+8,19,12,.69))
 d+=ribs*(1-.64*front)
 return near*flat*d
}
export function block(kit,index,tones){
 const {F,size,lod}=kit
 const roomy=index===2,tailored=index===3
 const cut=F?female:male
 const top=F?196.5:163
 const end=F?(index===1?351.5:350.1):(index===1?449.5:roomy?438.3:445.8)
 const rib=roomy?(F?330:414):tailored?(F?336:431):end-(F?6:8)
 function piece(label,dye=0,material='cloth'){
   const b=kit.part('Top / '+label,material)
   b.dye=dye;b.dyeBase=dye?tones[dye-1]:0xffffff
   return b
 }
 const [main,accent]=tones
 function section(y){
    let [w,f,b,z]=cut(y)
    if(!F&&index===1){
      const relax=ramp(423,445,y)
      w+=1.38*relax;b-=1.73*relax
    }
    if(index!==1){
      const shoulder=ramp(top+3,top+25,y)
      const middle=ramp(F?225:207,F?254:279,y)
      const flare=ramp(F?282:319,F?322:398,y)
      const cinch=ramp(rib-9,rib+3,y)
      const ease=roomy?shoulder*(1.17+7.45*middle+4.35*flare):shoulder*(.63+2.98*middle+2.92*flare)
      w+=ease;f+=ease*(F?.49:.61);b-=ease*.75
      const width=F?(roomy?57.6:54.6):(roomy?83.9:81.75)
      const depth=F?(roomy?72.8:71.9):(roomy?88.3:86.3)
      const back=F?(roomy?-45.9:-44.2):(roomy?-46.35:-45.7)
      w=mix(w,width,cinch)
      z=mix(z,13.5,cinch)
      f=mix(f,depth,cinch);b=mix(b,back,cinch)
    }
    return [w,f,b,z]
 }
 function sample(a,y,extra=0){
    const [w,f,b,z0]=section(y),s=Math.sin(a),c=Math.cos(a)
    const drape=relief(F,index,w*s,y,s,c)
    const x=(w+drape+extra)*s
    const z=z0+(c>0?(f-z0)*c**.91:(z0-b)*c)+(drape+extra)*c
    const side=ramp(.68,1,Math.abs(s))
    const occlusion=side*bell((y-(F?252:247))/(F?52:73))
    const shade=.98+.048*c+.127*drape-.275*occlusion
      -(F?.159:.055)*bell((y-(F?292:284))/13)*ramp(.3,.9,c)
      -.137*bell((y-rib)/5.1)-.101*bell((y-top)/9)
    const W=skin('neck',torso(F,y),ramp(top,top+(F?21:27),y))
    return [[x,y,z],W,clamp(shade,.39,1.34)]
 }
 function surface(x,y,offset=.8,back=false){
    let u=x/section(y)[0]
    for(let i=0;i<3;i++){
      const a=Math.asin(clamp(u,-.999,.999))
      const [p]=sample(back?pi-a:a,y)
      u+=(x-p[0])/section(y)[0]
    }
    const a=Math.asin(clamp(u,-.999,.999)),[p,w,k]=sample(back?pi-a:a,y)
    p[0]=x;p[2]+=back?-offset:offset
    return [p,w,k]
 }
 return {kit,F,size,lod,index,top,end,rib,main,accent,piece,sample,section,surface}
}
export function torsoPanels(d){
 const {piece,F,index,main,top,end,rib,sample,lod,size}=d
 const part=piece('cut panels',1)
 const rows=F?[top,200,204,208.5,214,222,236,248,260,269,278,293,307,319]:[top,168,175,182,188,196,207,225,241,265,291,315,340,365,393]
 const detail=F?[1,1,2,2,2,3,3,3,2,2,4,4,3]:[1,2,2,2,2,3,4,4,5,5,5,5,6,6]
 const height=[top]
 for(let i=1;i<rows.length;i++){
   if(lod===2&&[2,5,8,10,12].includes(i))continue
   const a=height.at(-1),n=size(detail[i-1],Math.ceil(detail[i-1]*.53),1)
   for(let j=1;j<=n;j++)height.push(mix(a,rows[i],j/n))
 }
 const last=height.at(-1),n=size(F?6:9,4,2)
 for(let i=1;i<=n;i++)height.push(mix(last,rib,i/n))
 const cols=size(64,38,20)
 ring(part,cols,height.length-1,(a,t,i,j)=>{
   const [p,w,k]=sample(a,height[j])
   return [p,tint(main,k),w]
 })
 const welt=piece('hem',1)
 const edge=index===1?[[0,.04],[.41,.14],[.81,.12],[1,.03]]:
  [[0,.01],[.04,.49],[.12,.68],[.23,.18],[.8,.17],[.92,.55],[1,.11],[.958,-.47]]
 const rails=lod===0?edge:lod===1&&index>1?[edge[0],edge[2],edge[4],edge[6],edge[7]]:[edge[0],edge[index===1?2:6],edge.at(-1)]
 ring(welt,index===1?cols:size(128,56,20),rails.length-1,(a,t,i,j)=>{
   const [v,h]=rails[j],y=mix(rib,end,v)
   const [p,w,k]=sample(a,y,h)
   const wave=index!==1&&lod===0&&i%2
   const q=index===1?.94:(j===0||j===rails.length-1?.59:wave?.982:.825)
   return [p,tint(main,k*q),w]
 })
}
