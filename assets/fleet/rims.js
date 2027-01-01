import {Batch,K,pi,tau} from './surface.js'
import {seq,mix} from './detail.js'

const {black,slate,graphite,metal,chrome,rim,rubber,tread}=K
// Outboard face is +X. Opposite hubs turn by pi, so the same buffer can
// be drawn four times without also building four invisible inner wheels.
export function alloy(r,w,style,detail){
 const high=detail===2,b=new Batch(false,false,detail)
 const sport=style==='coupe',truck=style==='suv',city=style==='mini',van=style==='van',cab=style==='taxi',commercial=style==='bus'
 const n=high?(sport?88:72):30
 const bead=sport?.735:truck?.597:city?.674:commercial?.633:van?.609:.693
 const pos=(a,q,x)=>[w*x,Math.cos(a)*r*q,Math.sin(a)*r*q]
 const revolved=(profile,col,n0=n)=>b.grid(seq(n0,t=>profile.map(([x,q])=>pos(t*tau,q,x))),col,true)
 const plate=(xc,q,width,color,count=n)=>b.rod([w*xc-width/2,0,0],[w*xc+width/2,0,0],r*q,color,count)
 const crown=x=>1-(truck?.048:.091)*x*x
 const grooves=[]
 if(high){
  for(const x of [-.271,-.089,.089,.271]){
   const y=crown(x)
   grooves.push([x-.021,y],[x-.016,y-.016],[x+.016,y-.016],[x+.021,y])
  }
 }else grooves.push([0,1])
 const shoulder=[[-.431,bead-.007],[-.486,bead+.024],[-.518,mix(bead,1,.353)],
  [-.526,mix(bead,1,.538)],[-.511,mix(bead,1,.659)],[-.474,.935],[-.422,.962],[-.358,.988]]
 const contour=high?shoulder:shoulder.filter((v,i)=>i===0||i===2||i===4||i===6||i===7)
 revolved([...contour,...grooves,...contour.slice().reverse().map(([x,y])=>[-x,y])],rubber)
 if(high){
  for(const side of [-1,1]){
   const columns=truck?29:38
   for(let j=0;j<columns;j++){
    const a=(j+(side<0?.43:.0))*tau/columns
    if(truck){
     const block=seq(4,t=>{
      const x=(.072+.428*t)*side,angle=a+side*(t*.037-.016),y=1.002-.088*t**5
      return [[-.078,y-.041],[-.069,y-.005],[-.062,y],[.064,y],[.076,y-.004],[.08,y-.041]].map(([v,q])=>pos(angle+v,q,x))
     })
     b.grid(block,tread);b.face(block.at(-1),rubber)
    }else{
     const slits=seq(5,t=>{
      const x=side*(.108+t*.359),a0=a+side*(.053*t+.037*t*t)
      const q=crown(x)-Math.max(0,t-.645)**2*.34
      return [pos(a0,q+.0019,x),pos(a0+.0164,q+.0019,x)]
     })
     b.grid(slits,black)
    }
   }
  }
  const stripe=truck?.708:sport?.811:.759
  revolved([[.518,stripe-.009],[.531,stripe-.007],[.533,stripe+.001],[.526,stripe+.008]],tread)
  revolved([[.522,stripe+.018],[.531,stripe+.02],[.53,stripe+.024]],black)
  for(let j=0;j<52;j++){
   const a=tau*j/52,x=.524
   b.face([pos(a,stripe+.038,x),pos(a+.009,stripe+.064,x),pos(a+.019,stripe+.064,x),pos(a+.012,stripe+.038,x)],tread)
  }
 }
 // Turned barrel, bead return, lathe-cut shoulder and a narrow diamond lip.
 revolved([[-.424,bead+.008],[-.431,bead-.061],[-.367,bead-.071],[.387,bead-.071],[.471,bead-.057],[.487,bead+.024]],graphite)
 revolved([[.438,bead+.027],[.506,bead+.027],[.534,bead+.009],[.535,bead-.012],[.512,bead-.024],[.481,bead-.038]],truck?metal:rim)
 if(high){
  revolved([[.534,bead+.014],[.539,bead+.006],[.541,bead-.001],[.537,bead-.009]],chrome)
  revolved([[.505,bead-.028],[.495,bead-.039],[.476,bead-.047]],black)
 }
 // Rotor with swept cooling holes and a separate fixed caliper carrier.
 const rotor=bead-.147
 plate(.157,rotor,.023,K.rotor,high?56:22)
 plate(.203,rotor*.621,.018,graphite,high?36:16)
 if(high){
  for(const rad of [rotor*.752,rotor*.913]){
   const x=w*.157+.01198
   for(let j=0;j<23;j++){
    const a=tau*j/23+.177*(rad/rotor)
    const y=Math.cos(a)*rad*r,z=Math.sin(a)*rad*r
    b.face(seq(6,t=>[x,y+Math.cos(t*tau)*.0042,z+Math.sin(t*tau)*.0042]).slice(0,-1),black)
   }
  }
  revolved([[.157+.012/w,rotor-.013],[.157+.012/w,rotor-.009]],metal)
 }
 if(commercial){
  // Pressed-steel wheel with a dished centre, ten vent apertures and the
  // protruding service cap on a separate bearing shoulder.
  const steps=high?68:28
  revolved([[.468,.596],[.433,.572],[.326,.504],[.314,.45],[.291,.391],[.316,.322],[.433,.298],[.494,.291],[.497,.257],[.477,.16]],metal,steps)
  revolved([[.444,.569],[.427,.536],[.359,.514],[.335,.498]],rim,steps)
  revolved([[.485,.302],[.506,.277],[.507,.156]],chrome,steps)
  plate(.504,.173,.021,slate,high?34:14)
  plate(.541,.151,.031,graphite,high?30:12)
  plate(.599,.112,.008,rim,high?24:12)
  for(let j=0;j<10;j++){
   const c=tau*j/10,v=pos(c,.424,.332)
   const bore=(x,r,k=0)=>[w*x,v[1]+r*Math.cos(k),v[2]+r*Math.sin(k)]
   const detail=high?13:7
   b.grid(seq(detail,t=>[bore(.333,.044,t*tau),bore(.36,.041,t*tau),bore(.361,.036,t*tau)]),chrome)
   b.rod(bore(.337,0),bore(.36,0),.036,black,detail)
   if(high){
    const p=pos(c+.314,.224,.506)
    b.rod(p,[p[0]+.014,p[1],p[2]],.014,slate,6)
    b.rod([p[0]+.014,p[1],p[2]],[p[0]+.021,p[1],p[2]],.009,rim,6)
   }
  }
  return b.geometry()
 }
 const count=truck?6:city?4:cab?7:van?8:5
 const fans=city||van
 const spokes=(a,branch)=>{
  const samples=high?19:5
  const shape=(t,edge,lift)=>{
   const sweep=city?.41:truck?.039:van?.064:sport?.185:.122
   const spread=branch*(sport?.138:.104)*Math.sin(pi*t*.595)
   const radius=mix(.121,bead-.039,t)
   const width=city?.341+.055*t:van?.194:truck?.19-.039*t:sport?.097:.108
   const angle=a+sweep*(.23*t+.77*t*t)+edge*width+spread
   const concavity=(sport?.133:truck?.075:.103)*Math.sin(pi*t)
   const x=.429+.061*t-concavity+lift
   return pos(angle,radius,x)
  }
  const profile=high?[[-1,-.084],[-1,-.006],[-.951,.008],[-.831,.017],[-.32,.026],[.264,.025],[.809,.015],[.94,.009],[1,-.006],[1,-.084]]:[[-1,-.067],[-.79,.017],[.79,.017],[1,-.067]]
  const strips=seq(samples,t=>profile.map(([e,y])=>shape(t,e,y)))
  b.grid(strips,truck||sport?graphite:metal)
  if(high)b.face(strips.at(-1),graphite)
  const cap=seq(samples,t=>{
   const x=.054+t*.926
   const lo=truck?-.8:city?-.79:-.837
   const hi=city?.713:truck?-.488:sport?-.201:.533
   return [shape(x,lo,.022),shape(x,(lo+hi)*.5,.034),shape(x,hi,.03)]
  })
  b.grid(cap,truck?metal:city||cab?rim:chrome)
  if(fans){
   const inset=seq(high?9:4,t=>{
    const x=.458+.451*t
    const hi=.367+.423*t
    return [shape(x,hi-.229*t-.086,.036),shape(x,hi,.036)]
   })
   b.grid(inset,graphite)
  }
 }
 for(let j=0;j<count;j++){
  const a=tau*j/count
  if(sport||cab){spokes(a,-1);spokes(a,1)}else spokes(a,0)
 }
 revolved([[.22,.172],[.398,.208],[.471,.197],[.494,.166],[.497,.112],[.461,.08]],truck?black:metal,high?42:17)
 plate(.474,.116,.018,graphite,high?36:18)
 revolved([[.519,.117],[.538,.108],[.534,.098]],chrome,high?36:16)
 plate(.531,.087,.009,truck?K.paint:slate,high?27:13)
 for(let j=-1;j<=1;j+=2)b.box(.537*w+.005,.0,j*.0052,.004,.026,.0058,sport?K.accent:chrome,0,[-.29,0,0])
 for(let j=0;j<(truck?6:5);j++){
  const a=tau*j/(truck?6:5),p=pos(a,.153,.492)
  b.rod(p,[p[0]+.005,p[1],p[2]],.0098,black,high?12:6)
  b.rod([p[0]+.004,p[1],p[2]],[p[0]+.009,p[1],p[2]],.0069,chrome,6)
 }
 if(high){
  const p=pos(.526,bead-.044,.503)
  b.rod(p,[p[0]+.013,p[1],p[2]],.0047,rubber,7)
  if(truck)for(let j=0;j<17;j++){
   const at=pos(j*tau/17,bead-.017,.519)
   b.rod(at,[at[0]+.006,at[1],at[2]],.0063,chrome,6)
  }
 }
 return b.geometry()
}
export function brakeCarrier(r,w,style){
 const b=new Batch(),sport=style==='coupe',truck=style==='suv'
 const tone=sport?0xf35b21:truck?0xb6532a:0x36495b
 const f=sport?.513:truck?.401:.444
 const y=r*.249,z=-r*f
 b.box(w*.135,0,z,.044,y*1.846,r*.193,graphite,.017,[.033,0,0])
 b.box(w*.236,0,z,.026,y*1.685,r*.177,tone,.013,[.033,0,0])
 b.box(w*.236+.013,0,z,.004,y*.748,.011,chrome,0,[.02,0,0])
 for(const k of [-1,1]){
  b.rod([w*.201,y*.626*k,z],[w*.236+.016,y*.626*k,z],.0081,slate,8)
 }
 return b.geometry()
}

// Narrow rounded tyre carcass for the two-wheeler. Unlike a car rim both
// outboard faces can be seen, right through the webs of the opposite side.
export function bikeWheel(r,w,level){
 const high=level===2,n=high?72:28,b=new Batch(false,false,level)
 const point=(a,y,x)=>[w*x,r*y*Math.cos(a),r*y*Math.sin(a)]
 const profile=(p,t,samples=n)=>b.grid(seq(samples,u=>p.map(([x,h])=>point(u*tau,h,x))),t)
 const treadLine=seq(high?26:12,u=>{
  const a=(u*2-1)*1.813
  return [.51*Math.sin(a),.801+.199*Math.cos(a)]
 })
 profile([[-.392,.656],[-.452,.698],...treadLine,[.452,.698],[.392,.656]],rubber)
 profile([[-.438,.706],[-.474,.684],[-.478,.65],[-.434,.624],[-.347,.606],[.347,.606],[.434,.624],[.478,.65],[.474,.684],[.438,.706]],graphite)
 if(high)for(const s of [-1,1])for(let j=0;j<37;j++){
  const a=tau*j/37+.04*s
  b.grid(seq(7,t=>{
   const x=s*(.092+1.432*t),q=.801+.199*Math.cos(x),offset=.51*Math.sin(x)
   const phase=a+.056*t+.05*t*t
   return [point(phase,q+.0011,offset),point(phase+.018,q+.0011,offset)]
  }),black)
 }
 for(const s of [-1,1]){
  profile([[s*.468,.696],[s*.483,.688],[s*.483,.658],[s*.462,.651]],K.accent)
  profile([[s*.434,.628],[s*.454,.623],[s*.409,.613]],chrome)
  for(let j=0;j<6;j++){
   const start=j*tau/6
   const q=(u,x,k)=>{
    const a=start+.194*u+x*(.146-.087*u)
    return point(a,.132+.502*u,s*(.251-.079*Math.sin(u*pi)+k))
   }
   b.grid(seq(high?15:6,t=>[q(t,-1,-.073),q(t,-1,.016),q(t,-.792,.04),q(t,.637,.056),q(t,1,.021),q(t,1,-.073)]),metal)
   b.grid(seq(high?13:5,t=>[q(t,-.719,.052),q(t,-.426,.058),q(t,.012,.058)]),chrome)
  }
  const disk=(rq,x,d,col,k=n)=>{
   const p=s*w*x;b.rod([p-s*d,0,0],[p,0,0],rq*r,col,k)
  }
  // Perforated discs sit outside the spoke cage.
  profile([[s*.394,.214],[s*.396,.472],[s*.421,.476],[s*.439,.461],[s*.439,.218]],K.rotor)
  disk(.224,.459,.021,slate,high?36:18)
  disk(.178,.533,.023,metal,high?32:14)
  disk(.12,.56,.017,graphite,high?20:11)
  disk(.063,.62,.024,chrome,8)
  const boltCount=high?28:15
  for(let j=0;j<boltCount;j++){
   const a=j*tau/boltCount
   const p=point(a,.406,s*.443)
   if(high)for(const q of [.396,.336]){
    const v=point(a+q*1.431,q,s*.443)
    b.face(seq(6,t=>[v[0],v[1]+.0057*Math.cos(t*tau),v[2]+.0057*Math.sin(t*tau)]).slice(0,-1),black)
   }else b.face([p,point(a,.454,s*.443),point(a+.048,.458,s*.443),point(a+.047,.406,s*.443)],black)
  }
  for(let j=0;j<5;j++){
   const p=point(j*tau/5,.158,s*.503)
   b.rod(p,[p[0]+s*.007,p[1],p[2]],.008,chrome,6)
  }
 }
 return b.geometry()
}
