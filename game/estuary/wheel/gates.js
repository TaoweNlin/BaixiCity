import {Build,TAU,PI,drawOnce,decalText} from '../../library/kit.js'
import {Mill,Walk,pearl,bronze,lit,satin,white,stone,clearPane} from '../heart/form.js'
import {beam,join,trace} from '../ribbon.js'
import {ellipse,sheet,radiusRect} from '../civic/stencil.js'
import {waypanel} from '../civic/stationery.js'
import {garden,around,platform as H,crest,radius} from './layout.js'
const navy=0x213f64,ink=0x284461,orange=0xf57527,sun=0xffbe32,cream=0xfff4df,blue=0x0087c6,gold=0xffdd81
const {cos,sin}=Math
function turnstile(b,lod){
 // Take a short walk from the ticket arches to the north boarding sill.
 const st=sheet(b,(x,z)=>crest(z))
 st.block(0,-12.837,6.848,1.352,0xf3dbb3,.023,'stone')
 for(const x of [-2.7,-1.44,0,1.44,2.7]){
    const dir=Math.sign(x)||1
    const z=-10.69+.491*Math.abs(x)
    for(const s of [-1,1])st.stripe(x+s*.352,z,x,z+.41,.153,navy,.038)
 }
 st.stripe(-2.8,-3.719,2.799,-3.719,.109,blue,.025)
 st.stripe(-2.844,-3.55,2.844,-3.55,.119,orange,.025)
 st.block(0,-2.657,1.487,1.295,0xf28b49,.023)
 st.strokeArc(0,-2.644,.494,0,TAU,.064,cream,.032,32)
 for(const x of [-.067,.068])st.block(x,-2.644,.053,.411,cream,.037)
 st.flush()
 const rows=trace([-12.738,-12.68,-3.99,-1.27].map(z=>[0,crest(z),z]))
 const g=join(b)
 // The slope and landing meet on a common cross-section.
 g.strip(rows,r=>[[3.365,.009],[-3.365,.009],[-3.365,-r.y-.134],[3.365,-r.y-.134]],0xf1e8d9,'stone')
 for(const s of [-1,1]){
    const x=s*3.244
    g.rail(rows,x,.004,.216,.154,blue,'metal',.041)
    g.rail(rows,x,.151,.097,.874,0x9edfee,clearPane)
    g.rail(rows,x,1.048,.129,.088,navy,'metal',.033)
    g.rail(rows,x,1.133,.16,.066,white,'coat',.027)
    g.rail(rows,x,.193,.117,.081,sun,'lit')
    g.rail(rows,x*.939,.008,.114,.024,orange,'paint')
    b.solid(x,-7.029,.212,11.439,2.719,0,'fence')
    for(let k=0;k<=9;k++){
       const z=-12.653+1.257*k,h=crest(z)
       b.rod(x,h+.621,z,.056,1.118,navy,'metal')
       b.rod(x,h+1.178,z,.088,.087,sun,'lit')
    }
    const q=b.at(2.076*s,H,-1.416)
    q.box(0,.632,0,2.287,1.236,.086,blue,'coat')
    q.box(0,1.261,0,2.326,.087,.114,white,'paint')
    q.box(0,.113,0,2.287,.184,.142,orange,'paint')
    q.box(0,1.069,-.057,2.296,.037,.035,0xffd97d,'lit')
    q.rod(-s*1.099,.774,0,.085,1.636,navy,'metal')
    q.rod(-s*1.099,1.581,0,.101,.246,sun,'lit')
    if(!lod){
       for(let i=-4;i<=4;i++)q.box(i*.207,.532,-.057,.095,.324,.031,white,'paint',0,-.334)
       waypanel(q.at(0,0,0,PI),s<0?'海风观景轮':'小心间隙',s<0?'SKY LOOP    24':'MIND  THE  STEP',1.996,.47,.793,.089,2,s<0?'A':'!')
    }
    const entry=b.at(x,0,-12.273)
    entry.rod(0,1.52,0,.087,3.161,navy,'metal',0,0,true)
    entry.rod(0,.376,0,.223,.734,orange,'coat',0,0,true)
    entry.rod(0,2.951,0,.111,.645,sun,'lit')
    entry.anchor('light',0,2.777,0,0,{fixture:'canopy',color:0xffc672,power:8.93,reach:5.132})
 }
 g.finish()
 b.solid(0,-1.223,6.638,.135,1.842,H-.114,'fence')
 b.anchor('wheel',0,H,-2.642,0,{action:'gondola',title:'乘坐海风观景轮'})
 b.anchor('light',0,H+1.808,-1.622,0,{fixture:'neon',color:0x70e1ff,power:6.524,reach:6.382})
 // The two columns leave the sightline to the loading car unobstructed.
 const arch=b.at(0,0,-12.24,PI)
 arch.box(0,3.118,0,6.685,.647,.315,navy,'metal')
 arch.box(0,2.83,0,6.715,.073,.412,0xffd784,'lit')
 arch.box(0,3.496,0,6.882,.143,.657,orange,'coat')
 for(const s of [-1,1]){
    arch.put('ring',2.721*s,3.143,.206,.417,.417,.641,white,'lit')
    arch.box(2.721*s,3.143,.234,.054,.274,.035,sun,'lit')
 }
 if(lod!==2)waypanel(arch,'海风观景轮','SKY  LOOP     /     BOARDING',4.639,.586,3.139,.169,3,'02')
}
function machine(b,lod){
 const M=new Mill(b,{name:'观景轮底座'},lod)
 for(const s of [-1,1])for(const v of [-1,1]){
    const x=9.91*s,z=4.87*v,p=b.at(x,0,z)
    const w=new Walk(radiusRect(x,z,4.811,4.677,.684))
    w.profile(M.page(stone),[[0,-.31],[0,.277,ink],[-.179,.391,0xb0c2ce],[-.181,.486,cream]])
    M.cap(w.offset(-.177),.487,0xb6c7d4,stone)
    p.solid(0,0,4.656,4.479,1.446,0,'wheel.shoe')
    p.box(0,.552,0,3.652,.17,3.911,orange,'coat')
    p.box(0,1.326,0,3.191,.202,3.791,white,'metal')
    p.rod(0,1.428,0,1.181,.233,navy,'metal',0,0,true)
    p.rod(0,1.591,0,1.047,.091,0xd09652,'brass',0,0,true)
    if(lod!==2)for(let i=0;i<8;i++){
       const q=p.at(0,0,0,TAU*i/8)
       q.rod(0,1.683,.93,.071,.144,ink,'metal')
       q.rod(0,1.733,.93,.09,.06,white,'metal')
    }
    p.anchor('light',0,1.911,1.28*v,0,{fixture:'neon',color:0xffc96a,power:8.75,reach:7.811})
    const axisX=x=>s*9.91*(1-x)
    for(let i=0;i<6;i++){
       const t=(i+.5)/6
       b.solid(axisX(t),v*(4.87-2.29*t),2.852,1.56,4.147,1.167+i*3.784,'wheel.arm')
    }
    if(!lod){
       for(let k=0;k<4;k++){
         const t=.164+k*.189
         p.box(-s*9.91*t,1.28+22.742*t,-v*2.29*t,1.512,.371,1.42,0xf48942,'metal',0,.408*s,-v*.104)
       }
    }
 }
 M.put()
 // A below-platform interlock and maintenance way along the lowest orbit.
 b.box(0,.194,.011,25.993,.403,2.698,navy,'concrete')
 b.box(0,.433,.014,25.834,.103,2.676,0x6b828e,'grate')
 b.solid(0,0,25.97,2.544,1.421,0,'wheel.drive')
 for(const side of [-1,1]){
   const x=side*7.867
   for(const v of [-1,1]){
      const q=b.at(x,0,v*1.392)
      q.box(0,.666,0,9.258,1.22,.084,white,'coat')
      q.box(0,.356,0,9.276,.092,.098,orange,'paint')
      q.box(0,1.229,0,9.311,.143,.127,navy,'metal')
      q.solid(0,0,9.252,.116,1.479,0,'fence')
      for(let k=-3;k<=3;k++)q.box(k*1.309,.768,0,.09,1.376,.117,ink,'metal')
   }
   if(lod!==2)for(let k=0;k<4;k++){
      const p=b.at((3.496+k*1.322)*side,.38,0)
      p.rod(0,.324,.011,.419,1.808,ink,'rubber',PI*.5,0,true)
      for(const s of [-1,1])p.rod(0,.324,.922*s,.248,.146,0xacbbca,'metal',PI*.5)
   }
 }
 b.solid(0,1.493,6.619,.124,1.369,0,'fence')
 b.box(0,.609,1.374,6.444,1.173,.122,teal,'paint')
}
const teal=0x119bac
export function entrance(t){
 const make=lod=>{
   const b=new Build(),q=b.at(garden.x,0,garden.z,garden.yaw)
   turnstile(q,lod);machine(q,lod)
   const mark=sheet(q)
   const queue=[[-26.943,-9.85],[-14.964,-9.166],[-8.738,-7.906],[-6.057,-12.712],[-3,-14.013],[0,-14.044]]
   // Blue glazed aggregate runs under the amber wayfinding strip. The
   // threshold mosaic to its north remains slightly higher than the path.
   for(let i=1;i<queue.length;i++){
      const a=queue[i-1],u=queue[i]
      mark.stripe(...a,...u,3.623,0x6d9aad,.007,'stone')
      mark.paint(ellipse(...u,3.61,3.61,24),0x6d9aad,.008,'stone')
      mark.stripe(...a,...u,3.211,0xe4e7de,.013,'concrete')
      mark.paint(ellipse(...u,3.21,3.21,24),0xe4e7de,.014,'concrete')
      const dx=u[0]-a[0],dz=u[1]-a[1],L=Math.hypot(dx,dz)
      if(lod===0)for(let k=1;k<L-.53;k+=1.092){
        const x=a[0]+dx*k/L,z=a[1]+dz*k/L
        mark.stripe(x-dz*1.56/L,z+dx*1.56/L,x+dz*1.56/L,z-dx*1.56/L,.031,0xa9b6b7,.017,'stone')
      }
   }
   mark.paint(radiusRect(-12.515,-13.92,18.278,11.877,.935,6),0xc2dbdf,.012,'stone')
   mark.paint(radiusRect(-12.515,-14.21,17.732,10.736,.884,6),0xd8e9e7,.015,'stone')
   for(const i of [-18.31,-14.374,-10.438,-6.502]){
      mark.stripe(i,-19.879,i,-9.716,2.389,0xf2efe0,.018,'stone')
      for(let j=0;j<3;j++){
         const z=-17.45+j*.682
         for(const d of [-1,1])mark.stripe(i+d*.412,z,i,z+.188,.116,0x56a5ae,.021)
      }
      mark.stripe(i-.921,-12.723,i-.921,-10.013,.074,0x5ec1c4,.022)
      mark.stripe(i+.921,-12.723,i+.921,-10.013,.074,0x5ec1c4,.022)
   }
   mark.stroke(queue,.113,0xf69143,.029)
   for(let i=0;i<queue.length-1;i++)for(let k=0;k<5;k++){
      const t=k/5
      const x=queue[i][0]*(1-t)+queue[i+1][0]*t,z=queue[i][1]*(1-t)+queue[i+1][1]*t
      mark.paint(ellipse(x,z+.301,.117,.118,9),0xffbf5d,.029)
   }
   mark.flush()
   return b.finish({name:'星轮 · 进站坡道'})
 }
 t.store(t.cells.add({id:'inlet.wheel',x:garden.x,y:5,z:garden.z,radius:32,reach:716,high:54,mid:141,base:2,make}))
}
