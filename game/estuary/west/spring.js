import {sectors,shellRows,shellYaw} from './benches.js'
// The performance shell belongs to S133. Its audience is split by the
// original accessible ramp rather than occupying the middle of the ramp.
import {ground} from '../plan.js'
import {normalize} from '../shell.js'
import {Panels,pi,tau,bar,lineRun,samples,signs,white,pale,silver,carbon,ink,porcelain,
        steel,deep,foam,turquoise,orange,lemon,honey,cedar,rose} from './envelope.js'

const marine=0x036777,tide=0x11b7bd,milk=0xffefc5,coral=0xf56250,moss=0x3d9957,andou=0x894b3b
const blend=(a,b,t)=>a+(b-a)*t

function speaker(b,lod){
 b.solid(0,0,.777,.616,2.323,0,'column')
 b.box(0,.247,0,.856,.287,.712,deep,'paint')
 if(lod<2)b.box(0,1.295,-.215,.629,2.021,.113,ink,'metal')
 for(const [i,h]of [[0,.577],[1,1.153],[2,1.696],[3,2.136]]){
    if(lod===2&&i>0)continue
    const H=lod===2?1.941:i<2?.567:.435,Y=lod===2?1.352:h
    b.box(0,Y,0,.717,H,.556,ink,'paint')
    if(lod===2)return
    b.box(0,Y,.282,.652,H-.051,.032,carbon,'grate')
    if(!lod){
       b.rod(0,Y,.292,H*.341,.053,steel,'metal',pi*.5)
       b.rod(0,Y,.313,H*.308,.051,ink,'rubber',pi*.5)
       b.rod(0,Y,.335,H*.117,.043,carbon,'metal',pi*.5)
       b.box(.269,Y-.141,.314,.031,.037,.027,foam,'lit')
    }
 }
}

function score(g,lod){
 // Recessed backdrop, skyline of illuminated bars and three offset wave
 // lines. The wall itself is inset under the rear rib of the shell.
 const b=g.b
 b.solid(0,-1.982,7.756,.393,3.038,.139,'screen')
 b.box(0,1.655,-1.982,7.715,2.949,.377,marine,'paint')
 b.box(0,1.843,-1.785,6.682,2.169,.109,ink,'paint')
 b.box(0,.362,-1.864,7.88,.489,.562,cedar,lod?'paint':'wood')
 b.box(0,2.982,-1.765,6.833,.086,.119,milk,'lit')
 if(lod===2)return
 for(let j=0;j<29;j++){
   const x=6.412*(j/28-.5),y=.347+.327*Math.sin(.428*j)+.378*Math.cos(.979*j+1.431)
   b.box(x,1.631+y*.5,-1.701,.146,.69+Math.abs(y),.044,j%5===1?0x087d9a:0x165a82,'paint')
 }
 const bright=g.mat('lit')
 for(const j of [0,1,2]){
   const point=(t,v)=>{
     const angle=t*7.912-j*.74
     return [6.533*(t-.5),1.716+.267*Math.sin(angle)+.188*Math.sin(angle*2.371)+.096*v+j*.067,-1.662+j*.026]
   }
   bright.grid(lod?24:64,1,point,[tide,foam,0xffc549][j])
 }
 if(lod)return
 for(const side of signs){
    b.box(side*3.602,1.69,-1.756,.383,2.735,.144,milk,'paint')
    for(let j=0;j<6;j++)b.box(side*3.594,.961+j*.323,-1.668,.167,.224,.052,j%2?coral:marine,'paint',0,.189)
 }
}

function bandshell(b,lod){
 const g=new Panels(b),shell=g.mat('paint'),inner=g.mat('wood')
 for(const s of signs)b.anchor('light',s*2.833,4.299,.346,-.34*s,{fixture:'canopy',power:12.348,reach:6.66,width:3.06,color:s<0?0x8cdeff:0xffda94})
 const n=lod===2?12:lod?24:44,m=lod===2?2:lod?4:8
 const pt=(u,v,offset=0)=>{
   const t=pi*u,S=Math.sin(t),C=-Math.cos(t)
   const X=(4.399+1.248*v+offset)*C
   const Y=1.026+(.198+.967*S)*offset+(.286*v)+(3.294+1.811*v)*S**.894
   const Z=-2.29+4.316*v+.681*v*S+.226*S*Math.sin(t*3)
   return [X,Y,Z]
 }
 shell.grid(n,m,pt,(i,j)=>[white,pale,0xe1f5f3,pale][Math.floor(i*12/n)%4],true)
 inner.grid(n,m,(u,v)=>pt(u,v,-.164),honey)
 for(const v of [0,1]){
    const C=v?marine:tide
    for(let j=0;j<n;j++){
       const u=j/n,w=(j+1)/n,p=s=>pt(s,v),q=s=>pt(s,v,-.164)
       if(v)shell.face(q(u),q(w),p(w),p(u),C)
       else shell.face(q(w),q(u),p(u),p(w),C)
    }
    if(lod<2)lineRun(b,samples(n,u=>pt(u,v,-.117)),.055,turquoise,'lit')
 }
 for(const side of signs){
    const u=side>0?1:0,p=pt(u,0),q=pt(u,1)
    const angle=Math.atan2(q[0]-p[0],q[2]-p[2])
    const f=b.at((q[0]+p[0])*.5,0,(q[2]+p[2])*.5,angle)
    f.solid(0,0,.541,4.561,2.918,.127,'column')
    f.box(0,.672,0,.513,1.254,4.562,marine,'paint')
    f.box(0,.926,0,.533,.173,4.601,milk,'paint')
    speaker(b.at(side*4.107,0,1.689,-side*.296),lod)
    if(lod<2)for(let j=0;j<7;j++)f.box(side*.271,.57,(j-3)*.681,.071,.63,.193,tide,'paint')
 }
 if(lod<2){
   for(let j=1;j<10;j++){
     lineRun(b,samples(m,v=>pt(j/10,v,.016)),.043,0x97c5c9,'metal')
   }
   // Five independent fixtures stay high, leaving the stage floor free.
   for(let i=0;i<7;i++){
      const u=.203+.594*i/6,[x,y,z]=pt(u,.738,-.233)
      const f=b.at(x,y,z,.628*(.5-u))
      f.box(0,-.096,0,.123,.411,.114,ink,'metal')
      f.rod(0,-.312,.054,.167,.484,carbon,'metal',pi*.325)
      f.rod(0,-.446,.279,.153,.062,[milk,foam,0xffbb8e][i%3],'lit',pi*.325)
   }
   if(!lod)for(let j=0;j<4;j++){
     lineRun(b,samples(n,u=>pt(u,j/3,-.198)),.044,milk,'paint')
   }
 }
 score(g,lod)
 g.close()
}

function concert(b,item,lod){
 const g=new Panels(b),loop=normalize(item.outline.map(([x,z])=>[x-item.x,z-item.z]))
 const offset=k=>loop.map(([x,z])=>[x*k,z*k])
 g.sweep(loop,.005,loop,.134,marine)
 g.cap(loop,.134,honey,'wood')
 g.sweep(loop,.134,offset(.965),.135,porcelain)
 if(lod<2){
   g.sweep(offset(.938),.141,offset(.919),.141,marine)
   g.sweep(offset(.86),.14,offset(.84),.14,white)
 }
 g.close()
 bandshell(b.at(0,0,0,pi/45),lod)
}

// Staggered crescent seating in three sectors. The central aisle points
// directly to the lower pond. Each individual bench is a collision segment.
export function crescents(b,lod){
 const f=b.at(-752,0,-477,shellYaw)
 const g=new Panels(f),bed=g.mat('stone'),trim=g.mat('paint')
 const pt=(t,r,y=.032)=>[-3.656+r*Math.sin(t),y,-.398+r*Math.cos(t)]
 const n=lod===2?18:lod?28:48
 for(let i=0;i<n;i++){
   const a=1.367*(i/n-.5),c=1.367*((i+1)/n-.5)
   const front=t=>pt(t,Math.max(11.623,10.727/Math.cos(t)))
   bed.face(front(a),pt(a,20.331),pt(c,20.331),front(c),i%2?0xd4d0c0:0xddd8c7)
   if(lod===2)continue
   for(const [r,d,col] of [[12.914,.106,marine],[15.031,.088,white],[17.213,.093,white],[19.821,.197,marine],[20.154,.047,orange]]){
      trim.face(pt(a,r,.043),pt(a,r+d,.043),pt(c,r+d,.043),pt(c,r,.043),col)
   }
 }
 if(lod<2)for(const t of [-.151,.217]){
    trim.face(pt(t-.024,11.912,.048),pt(t-.024,19.702,.048),pt(t+.024,19.702,.048),pt(t+.024,11.912,.048),pale)
    for(let j=0;j<8;j++){
       const r=12.087+j*.99
       trim.face(pt(t-.013,r,.052),pt(t-.013,r+.169,.052),pt(t+.013,r+.169,.052),pt(t+.013,r,.052),marine)
    }
 }
 g.close()
 for(const [j,r]of shellRows.entries()){
   for(const [start,end,n] of sectors){
     for(let i=0;i<n;i++){
       const angle=blend(start,end,(i+.5)/n)
       const width=(end-start)*r/n-.058
       const v=f.at(-3.656+r*Math.sin(angle),0,-.398+r*Math.cos(angle),angle)
       const height=.458+.068*j
       v.solid(0,0,width,.605,height,.02,'bench')
       v.box(0,height*.5-.079,0,width-.183,height-.056,.51,porcelain,'stone')
       v.box(0,height-.062,0,width,.124,.686,honey,lod?'paint':'wood')
       if(lod<2){
         v.box(0,.197,-.263,width-.207,.089,.033,marine,'paint')
         v.box(0,height-.039,.241,width,.112,.151,cedar,'wood')
         if(!lod)for(const s of signs){
            v.box(s*(width*.5-.096),height*.5,-.028,.118,height-.06,.584,tide,'paint')
            v.box(s*(width*.5-.093),height+.018,.017,.102,.037,.68,milk,'paint')
         }
       }
     }
   }
 }
}

function sandFloor(g,dy,lod){
 const n=lod===2?24:lod?36:72
 const point=(i,r,h)=>{
    const a=tau*i/n,x=8*r*Math.cos(a),z=-5*r*Math.sin(a)
    return [x,dy(x,z)+h,z]
 }
 const sand=g.mat('stone'),edge=g.mat('paint')
 for(let i=0;i<n;i++){
   const band=(sheet,r,h,R,H,c)=>sheet.face(point(i,R,H),point(i+1,R,H),point(i+1,r,h),point(i,r,h),c)
   const j=Math.floor(i*12/n),c=[tide,milk,orange,lemon][j%4]
   band(edge,.934,.116,1,.06,c)
   band(edge,.906,.046,.934,.116,c)
   for(const [r,R] of [[.57,.906],[.311,.57],[.116,.311]])band(sand,r,.046,R,.046,0xf1c58a)
   sand.face(point(i,.116,.046),point(i+1,.116,.046),[0,.046,0],null,0xf1c58a)
 }
 if(!lod)for(let i=0;i<44;i++){
    const angle=2.399964*i,r=.348+.482*(i%7)/7
    const x=7.983*r*Math.cos(angle),z=4.973*r*Math.sin(angle)
    g.b.box(x,dy(x,z)+.052,z,.127+.094*Math.sin(angle*7),.014,.057,i%2?milk:0xd2a775,'stone',angle)
 }
}

function shade(b,lod,x,y,z,r,hue){
 const f=b.at(x,y,z),g=new Panels(f)
 f.rod(0,1.487,0,.082,3.146,pale,'metal')
 f.rod(0,.224,0,.146,.514,hue,'rubber')
 f.solid(0,0,.261,.271,3.212,-.046,'post')
 const cap=g.mat('paint')
 for(let j=0;j<8;j++){
    const point=(u,v,dy=0)=>{
       const a=(j+u)*pi*.25,s=v*r,k=.083*Math.sin(pi*u)*v
       return [s*Math.cos(a),3.282-.677*v+k+dy,-s*Math.sin(a)]
    }
    cap.grid(lod?2:4,2,point,j%2?0xfff3d6:hue,true)
    cap.grid(lod?2:4,1,(u,v)=>point(u,v,-.067),j%2?pale:hue)
    if(lod<2)bar(f,[0,3.111,0],point(0,1,-.081),.032,honey)
 }
 f.put('globe',0,3.289,0,.178,.193,.188,orange,'coat')
 g.close()
}

function sailboat(g,lod,dy){
 // Orange peel slide under a little mast. Clearance and all support
 // lengths use the local hillside datum, including the last slide segment.
 const b=g.b,deck=1.642,baseX=-2.921
 const f=b.at(baseX,0,0)
 f.box(0,deck-.127,0,2.217,.213,2.112,marine,'paint')
 f.box(0,deck,0,2.302,.112,2.138,honey,'wood')
 f.solid(0,0,2.185,2.018,2.442,-.246,'play')
 const deckY=deck+.046
 const pt=(u,v,d=0)=>{
    const x=blend(-1.798,3.871,u),z=v*.587
    const t=u*u*(3-2*u)
    return [x,blend(deckY,.172+dy(x,z),t)+.167*Math.abs(v)**4+d,z]
 }
 const shell=g.mat('coat')
 const n=lod===2?10:lod?15:27
 shell.grid(n,8,(u,v)=>pt(u,1-2*v),orange)
 shell.grid(n,6,(u,v)=>pt(u,2*v-1,-.115),coral)
 for(let i=0;i<6;i++){
    const [x,y,z]=pt((i+.5)/6,0)
    b.solid(x,z,1.021,1.221,Math.max(.287,y-dy(x,z)+.167),dy(x,z)-.046,'play')
 }
 for(const s of signs){
    lineRun(b,samples(n,u=>pt(u,s,-.036)),.092,lemon,'coat')
    for(const k of signs){
       const x=.964*k,z=.906*s,y=dy(baseX+x,z)-.166
       f.rod(x,(2.482+y)*.5,z,.119,2.482-y,white,'paint')
       f.put('globe',x,2.505,z,.297,.282,.291,moss,'coat')
       f.rod(x,.257+y,z,.148,.513,orange,'paint')
    }
    f.box(0,2.331,.886*s,2.164,.177,.124,tide,'paint')
    for(let j=0;j<5;j++)f.rod((j-2)*.341,2.011,.876*s,.064,.63,j%2?lemon:orange,'paint')
    bar(f,[-2.184,dy(baseX-2.184,s*.67),s*.67],[-1.044,deckY,s*.67],.071,marine)
 }
 f.solid(-1.601,0,1.092,1.434,1.594,-.158,'play')
 for(let i=0;i<5;i++)f.box(-2.092+i*.253,.269+i*.309,0,.292,.135,1.428,i%2?orange:lemon,'paint')
 f.rod(-.746,3.149,-.785,.089,2.961,white,'paint')
 const canvas=g.mat('canvas')
 const crux=baseX-.746
 canvas.face([crux,2.677,-.782],[crux+1.714,2.797,-.782],[crux,4.417,-.782],null,coral)
 canvas.face([crux+1.714,2.797,-.816],[crux,2.677,-.816],[crux,4.417,-.816],null,orange)
 if(lod<2){
   f.put('globe',-.751,4.631,-.793,.266,.253,.266,lemon,'coat')
   for(const s of signs)bar(f,[.975,2.321,s*.887],[-.744,4.49,-.791],.021,creamTint)
 }
}

const creamTint=0xfff5db
function sandpit(b,item,lod){
 const g=new Panels(b),dy=(x,z)=>ground(item.x+x,item.z+z)-item.y
 sandFloor(g,dy,lod)
 sailboat(g,lod,dy)
 shade(b,lod,4.889,dy(4.889,-1.93),-1.93,2.155,tide)
 shade(b,lod,-1.522,dy(-1.522,2.938),2.938,1.57,orange)
 // The buckets at the shaded end sit on the sand rather than floating
 // above the downhill half of the pit.
 if(!lod)for(const [x,z,c]of [[4.961,-1.286,coral],[4.652,-.996,lemon],[-2.16,2.709,moss]]){
    const f=b.at(x,dy(x,z)+.048,z,x)
    f.rod(0,.132,0,.137,.256,c,'paint')
    f.rod(0,.262,0,.152,.045,pale,'paint')
    f.rod(0,.288,0,.117,.021,honey,'stone')
    lineRun(f,samples(9,t=>[.15*Math.cos(pi*t),.237+.169*Math.sin(pi*t),0]),.013,pale,'paint')
 }
 g.close()
}

export function spring(b,item,lod){
 if(item.name==='浮台')concert(b.at(item.x,0,item.z),item,lod)
 else if(item.name==='沙坑')sandpit(b.at(item.x,0,item.z),item,lod)
 else return false
 return true
}
