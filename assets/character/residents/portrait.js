import * as T from 'three'
import {V,Q,TAU,pm,blend,gauss,ease,ramp,saturate,face,ink,metal,lens,leather,cream,gold} from './tailor.js'
// The facial skin has a continuous jaw, cheeks, forehead and bridge. The
// eyeliner, cornea, pupil, ear folds and lips use the same surface query.
const stations=[
 [1.479,.0028,.005,.068],[1.481,.008,.025,.053],[1.485,.015,.041,.042],
 [1.492,.027,.057,.032],[1.502,.043,.069,.024],[1.515,.062,.077,.019],
 [1.533,.081,.086,.012],[1.548,.089,.092,.009],[1.566,.098,.099,.006],
 [1.579,.102,.102,.005],[1.598,.105,.107,.002],[1.617,.107,.113,-.001],
 [1.644,.11,.117,-.004],[1.674,.107,.116,-.008],[1.7,.095,.108,-.012],
 [1.72,.081,.091,-.014],[1.737,.052,.061,-.014],[1.744,.023,.028,-.014],
 [1.747,.002,.003,-.014]
]
const N='head'
// Parameters by physical fit. Jaw, chin, nose, eye corners and smile are
// baked in rest metres, so the blink and viseme bones still share pivots.
// In particular, a larger jaw is not a uniform scale on a smaller face.
const likeness=[
 // jaw, chin, bridge, eye width, opening, cant, arch, smile
 [.155,.0112,.0116,.0256,.0126,.0025,.0017,.00136],
 [.014,.0014,.0081,.0267,.0193,-.0003,.0044,.00283],
 [.183,.0117,.0129,.0259,.0108,.0039,.0007,.00187],
 [-.016,.0018,.0083,.0279,.0173,.0031,.0032,.00081],
 [.126,.0092,.0118,.0253,.0121,.0011,.0012,.00232],
 [.024,.0022,.0096,.0268,.0168,.0021,.0028,.00163],
 [.17,.0106,.0126,.0258,.0112,.0029,.0008,.00096],
 [-.017,.0009,.0092,.0271,.0189,.0013,.004,.00211]
]
function station(y,p){
 let j=1
 while(j<stations.length-1&&stations[j][0]<y)j++
 const a=stations[j-1],b=stations[j],u=stations[Math.max(0,j-2)],v=stations[Math.min(stations.length-1,j+1)]
 const l=b[0]-a[0],t=saturate((y-a[0])/l)
 const h=(i)=>{
   const left=(b[i]-u[i])/(b[0]-u[0]),right=(v[i]-a[i])/(v[0]-a[0])
   return ease(a[i],b[i],t*t*(3-2*t))+l*t*(1-t)*(left*(1-t)-right*t)
 }
 const [angle,chin]=likeness[p.id]
 const jaw=angle*(1.-ramp(1.498,1.578,y))
 const width=(p.feminine?.969:1.012)+.011*((p.id%3)-1)
 const corner=chin*(1.-ramp(1.484,1.521,y))*ramp(1.478,1.482,y)
 const apex=p.feminine?0:.0038*gauss(y-1.497,.021)
 return [h(1)*width*(1+jaw)+corner,h(2)+apex,h(3)+apex*.324]
}
function relief(x,y,p){
 const dx=Math.abs(x)
 const nasal=likeness[p.id][2]
 const root=gauss(dx,.00947)*gauss(y-1.579,.0327)
 const tip=gauss(x,.01146)*gauss(y-1.552,p.feminine?.0111:.0145)
 const shadow=gauss(x,.00987)*gauss(y-1.541,.00472)
 const wings=gauss(dx-.00889,.00498)*gauss(y-1.547,.0062)
 const socket=gauss(dx-.0424,.0231)*gauss(y-1.596,.0179)
 const arch=gauss(dx-.043,.026)*gauss(y-1.617,.0125)
 const cheek=gauss(dx-.051,.0248)*gauss(y-1.568,.0298)
 const temple=gauss(dx-.083,.0117)*gauss(y-1.617,.017)
 const ridge=gauss(dx,.0146)
 const lips=ridge*(.00194*gauss(y-1.522,.00312)+.00203*gauss(y-1.516,.00257)-.00046*gauss(y-1.51925,.0012))
 return nasal*tip+(p.feminine?.0043:.0063)*root+.00204*wings-.0013*shadow-.00431*socket+(p.feminine?.00167:.0032)*arch+(p.feminine?.0035:.0027)*cheek-.00189*temple+lips
}
function zAt(x,y,p){
 const [a,b,z]=station(y,p)
 const u=Math.min(.99998,Math.abs(x/a))
 const arch=Math.sqrt(1.-u*u)
 return z+b*arch+relief(x,y,p)*ramp(.023,.281,arch)
}
const rows=depth=>{
 const list=[]
 for(let j=0;j<stations.length-1;j++){
   const a=stations[j][0],b=stations[j+1][0]
   const steps=depth===0&&j<=11?Math.max(2,Math.ceil((b-a)/(j===5?.00226:j>3&&j<11?.00406:.009))):1
   for(let i=0;i<steps;i++){
     if(depth===2&&j%2&&j!==5)continue
     list.push(ease(a,b,i/steps))
   }
 }
 list.push(stations[stations.length-1][0])
 return list
}
function cranium(b){
 const p=b.p,n=b.size(60,32,20)
 const rings=rows(b.lod)
 let last
 for(const y of rings){
   const start=b.xyz.length/3,[w,d,offset]=station(y,p)
   for(let j=0;j<n;j++){
     // Extra angular density along the nose, eyelids and lips.
     const f=TAU*j/n,angle=f-.512*Math.sin(f)-.069*Math.sin(2*f)
     const x=Math.sin(angle)*w,v=Math.cos(angle),m=ramp(.023,.281,v)
     const z=offset+d*v+relief(x,y,p)*m
     const blush=gauss(Math.abs(x)-.05,.0271)*gauss(y-1.563,.0176)
     const brow=gauss(Math.abs(x)-.042,.0193)*gauss(y-1.612,.0129)
     const tone=(p.feminine?.188:.115)*blush+.071*brow+.109*gauss(x,.013)*gauss(y-1.545,.009)
     const axis=(1.-m)*.11+.089*(1.-ramp(1.479,1.533,y))
     const color=blend(blend(p.skin,p.flush,tone*m),0xaf504b,axis)
     b.vert(x,y,z,color,N,face,.0,.74)
   }
   if(last!==undefined)b.join(last,start,n)
   last=start
 }
 const base=last-(rings.length-1)*n
 for(let j=1;j<n-1;j++)b.index.push(base,base+j+1,base+j,last,last+j,last+j+1)
}
function ear({body:b,trim:t},s){
 const p=b.p,wide=p.feminine?.946:1.047
 const x=(p.feminine?.102:.108)*s,y=1.569
 const pos=(a,b,z)=>[x+s*a,y+b,z]
 b.oval(N,blend(p.skin,p.flush,.192),pos(.001,.0,-.005),[.0145*wide,.0298,.0169],Q(.216,-s*.188,-s*.25),face,.827,b.size(16,10,6),b.size(11,6,3))
 if(b.small)return
 b.oval(N,blend(p.skin,p.lip,.347),pos(.0042,-.0005,.0089),[.0091,.0175,.00293],Q(.12,-s*.26,-s*.125),face,.897,b.size(11,8),b.size(7,4))
 t.path(N,blend(p.skin,p.flush,.163),[pos(-.006,.012,.009),pos(.002,.02,.01),pos(.009,.0158,.0115),pos(.008,.008,.012),pos(.0015,-.005,.0119)],.00271,face,b.size(11,6),4,.481)
 if(!p.feminine||p.courier)return
 b.oval(N,gold,pos(.0049,-.019,.0091),[.0046,.0047,.0041],null,metal,.772,b.size(10,6),b.size(6,4))
 if(!b.full)return
 b.line(N,0xd2935a,[pos(.0049,-.02,.0091),pos(.0075,-.03,.0095),pos(.0062,-.042,.011)],.00088,metal,6)
 b.oval(N,p.accent,pos(.0061,-.045,.011),[.00351,.0082,.00352],Q(.0,.41,.06),metal,.715,8,6)
 t.oval(N,cream,pos(.0055,-.0432,.0141),[.0011,.0029,.0008],null,lens,1,6,4,0)
}

function eye(b,s){
 const p=b.p,fem=p.feminine,lite=!b.full,far=b.small
 const anchor=far?N:'eye'+s,gaze=b.full?'iris'+s:anchor
 const [dark,iris,light]=p.iris
 const [, , ,width,h,lift,brow]=likeness[p.id]
 const x=(fem?.0441:.0431)+.00091*((p.id%3)-1),y=fem?1.5957:1.5966
 const top=u=>Math.max(0,1.-u*u)**(fem?.483:.582)*(.963+.138*u)
 const bottom=u=>-(Math.max(0,1.-u*u)**(fem?.591:.483))*(fem?.846:.768)*(.973-.071*u)
 const layer=(u,v,depth)=>{
   const X=s*(x+u*width),Y=y+v*h+u*lift
   const bow=1.-Math.min(1.,u*u+.792*v*v)
   return [X,Y,zAt(X,Y,p)+depth+.00318*bow]
 }
 const lash=blend(0x190f22,p.root,.253),shade=blend(p.lip,p.root,.574)
 b.patch(anchor,0xffffff,b.size(26,14,7),b.size(9,4,2),(i,j)=>{
   const u=i*1.998-.999,v=ease(bottom(u),top(u),j)
   const shift=saturate(.19*gauss(Math.abs(u)-.981,.231)+.48*ramp(.496,.974,j))
   return [...layer(u,v,.00129),blend(0xfffbf5,0xae9ab1,shift)]
 })
 const irisX=fem?-.061:-.079,irisY=fem?.099:.053
 const rx=(fem?.529:.417),ry=fem?.982:1.006
 const rings=(radius,dz,fill)=>{
   const seg=fill?b.size(24,11,8):b.size(34,15,9),levels=fill?b.size(3,2,1):b.size(9,4,2)
   const first=b.xyz.length/3
   const irisPoint=(d,j)=>{
      const a=TAU*j/seg,xx=Math.sin(a)*d*radius,yy=Math.cos(a)*d*radius
      const u=irisX+rx*xx*(fill?.874:1.)
      const v=Math.max(bottom(u)+.011,Math.min(top(u)-.012,irisY+yy*ry))
      const lower=(1.-ramp(-.55,.545,v))*(1.-ramp(.762,.962,d))*.966
      const glint=(1-ramp(-.35,.02,v))*ramp(.842,.64,d)*ramp(.398,.568,d)
      const stripe=.083*Math.cos(13.*a+.214)+.069*Math.sin(27.*a+2.9*d)
      const pigment=fill??blend(blend(dark,iris,saturate(lower*(1.071+stripe))),light,glint*.763)
      const point=layer(u,v,dz+.00047*(1.-d*d))
      b.vert(...point,pigment,gaze,ink,0,0)
   }
   irisPoint(0,0)
   for(let i=1;i<=levels;i++){
     const start=b.xyz.length/3
     for(let j=0;j<seg;j++)irisPoint(i/levels,j)
     if(i===1)for(let j=0;j<seg;j++)b.index.push(first,start+j,start+(j+1)%seg)
     else b.join(start-seg,start,seg)
   }
 }
 rings(1,.00254)
 rings(fem?.397:.349,.00352,blend(dark,0x0d0920,.68))
 const strip=(start,end,count,node,fn,level,col)=>{
    b.patch(node,col,count,1,(i,j)=>{
      const u=ease(start,end,i),[v,thickness,dye=col]=fn(u,i)
      return [...layer(u,v+(j-.5)*thickness/h,level),dye]
    },ink)
 }
 strip(-1.031,1.124,b.size(33,18,10),anchor,(u,t)=>{
    const end=ramp(.813,1,t)
    const v=top(u)+.059+(fem?.278:.128)*end
    const peak=Math.max(0,Math.sin(Math.PI*t))**.41
    return [v,(fem?.00518:.00336)*peak*(.569+1.046*t)+.00029]
 },.00522,lash)
 if(!far){
   // Keep a separate curved lash at full thickness when the eyes shut.
   // Compressing the open lid alone erases its stroke in a distant frame.
   strip(-1.079,1.099,b.size(28,13),'lash'+s,(u,t)=>{
      const peak=Math.max(0,Math.sin(t*Math.PI))
      return [.072*u-.161*(1.-u*u),.00034+(fem?.0049:.00394)*peak**.61]
   },.0067,lash)
   strip(fem?-.793:-.541,.993,b.size(23,12),anchor,(u,t)=>{
      const peak=Math.sin(Math.PI*t)
      return [bottom(u)-.014,.0002+.00126*peak*(.239+.817*t),blend(shade,lash,.57*t)]
   },.00435,shade)
   strip(-.837,.812,b.size(22,11),N,(u,t)=>[top(u)+.388+.054*u,.00107*Math.sin(t*Math.PI)+.00011],
       .00118,blend(p.lip,p.skin,.384))
   if(fem){
     for(const k of [0,1,2]){
       const d=k===0?.794:k===1?.867:.967
       const nodes=[layer(d,top(d)-.02,.00534),layer(.934+.047*k,.506-.138*k,.00578),layer(1.16-.044*k,.716-.202*k,.00633)]
       b.path(anchor,lash,nodes,k===0?.00173:.00123,ink,b.size(8,4),4,.956)
     }
   }
   const colours=[0xfefefe,blend(0xffebcf,light,.37),0xf8f6ff]
   const glints=[[-.246,.512,.00312],[.172,-.356,.00126],[.259,.413,.00117]]
   for(let i=0;i<(lite?2:3);i++){
     const [u,v,r]=glints[i],X=irisX+u*s*(fem?1.:.829)
     b.oval(gaze,colours[i],layer(X,v,.00474),[r*(fem?1.:.81),r*(fem?.984:.77),.00049],null,lens,1,b.size(9,6),b.size(4,3),0)
   }
   if(!lite){
     b.path(gaze,blend(light,0xffffff,.611),[layer(.014,-.58,.00401),layer(.146,-.491,.00437),layer(.219,-.429,.00412)],.000847,lens,8,4,.79)
     b.path(gaze,blend(iris,0x291f4b,.61),[layer(-.348,.41,.00371),layer(-.024,.527,.0032),layer(.318,.323,.00331)],.00091,ink,12,4,.8)
   }
 }else b.oval(gaze,cream,layer(-.189,.402,.00426),[.0035,.0036,.0007],null,lens,1,5,3,0)
 const arch=(fem?.034:.026)/h
 const adjust=(p.id%4)*.046
 strip(-1.01,1.153,b.size(24,13,6),b.full?'brow'+s:N,(u,t)=>{
   const mid=arch+brow/h*Math.sin(3.31*t)+adjust-.114*u*u+(fem?.014:.068)*u
   const taper=Math.sin(t*Math.PI)**(fem?.585:.319)*(1.-.479*t)
   return [mid,.00036+(fem?.00491:.00781)*taper,blend(p.root,p.hair,t*.319)]
 },.00164,p.root)
}
function features(t){
 const p=t.p,fem=p.feminine
 const width=fem?.0179:.0199
 const tilt=.00029*(p.id%5-2)
 const smile=x=>1.51964+likeness[p.id][7]*x*x+tilt*x
 const point=(x,y,z=.00101)=>[x,y,zAt(x,y,p)+z]
 const l=blend(p.lip,0x37152a,.618)
 t.patch(N,l,t.size(21,14,6),1,(i,j)=>{
    const x=2*i-1
    const y=smile(x)+(j-.5)*(.00071+.00029*(1.-x*x)+.000928*gauss(Math.abs(x)-.726,.289))
    return [...point(x*width,y,.00182),blend(l,p.lip,.31*j)]
 },ink)
 if(t.small)return
 t.patch('mouth',0x7c313b,t.size(16,8),2,(i,j)=>{
   const x=2*i-1,h=Math.max(.021,1.-x*x)
   const y=smile(x)+(j-.588)*.0087*h
   return [...point(x*width,y,.00226),blend(0x79323c,0xde8380,h*(1-j))]
 },ink)
 if(!t.full)return
 const peach=blend(p.lip,p.skin,fem?.563:.819)
 t.path(N,peach,[point(-.0129,1.51745),point(-.003,1.51577),point(.0027,1.51553),point(.0131,1.51738)],.000831,ink,13,4,.72)
 t.path(N,0xffdcc3,[point(-.005,1.51498,.00181),point(.00029,1.51469,.00186),point(.0042,1.51483,.00186)],.000639,lens,8,4,.56)
 t.path(N,blend(p.lip,p.skin,.528),[point(-.0011,1.5481),point(-.0004,1.5468),point(.00057,1.5466)],.000423,ink,6,4,.778)
 if(fem&&(p.id===3||p.id===7))t.oval(N,0x884638,point(-.0604,1.565),[.00087,.00091,.00059],null,ink,1,8,4,0)
}
export function portrait(parts){
 cranium(parts.face)
 features(parts.trim)
 for(const side of pm){
   ear(parts,side)
   eye(parts.trim,side)
 }
}
