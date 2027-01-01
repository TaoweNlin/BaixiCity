// Economy silhouette for the far band. It shares the live hip, shoulders,
// stride and accessories with the weighted close mesh. Jobs publish only
// the joints this mesh actually reads. No posed vertex cache is required.
import * as T from 'three'
import {Tailor,V,Q,pm,TAU,blend,ramp,face,fiber,ink,metal,cream,navy,dark} from './tailor.js'
const head='head',chest='chest',hip='hip',spine='spine'
// Printed cards and labels are smaller than two pixels here. Keep their
// actual volume but spend the rounded-corner budget on the hip silhouette.
function ticket(b,node,color,x,y,z,w,h,d){
 const base=b.xyz.length/3
 for(const v of pm)for(const a of [[1,1],[1,-1],[-1,-1],[-1,1]]){
    b.vert(x+w*a[0],y+h*v,z+d*a[1],color,node,ink,.0,.0)
 }
 b.join(base,base+4,4)
 const i=base,j=base+4
 b.index.push(i,i+2,i+1,i,i+3,i+2,j,j+1,j+2,j,j+2,j+3)
}
function headShape(b){
 const p=b.p,skin=p.skin,h=p.hair
 b.loft(head,skin,[
  [1.479,.004,.006,0,.072],[1.497,.036,.058,0,.032],
  [1.535,.08,.09,0,.011],[1.572,.1,.104,0,.005],[1.602,.107,.108,0,.002],
  [1.632,.11,.116,0,-.004],[1.686,.097,.105,0,-.006],[1.73,.056,.069,0,-.011]
 ],12,face,(x,y,z,i,s,c)=>({
    dz:i===3&&c>.98?.008:0,c:i===3?blend(skin,p.flush,c>.46?.223:.0):skin
 }))
 for(const s of pm){
   const x=s*.043
   const eye=(u,v)=>[x+s*.0261*u,1.596+v*(p.feminine?.016:.0118)+.003*u,.113-.009*u-.0036*u*u]
   b.patch(head,0xfff3e9,4,1,(u,v)=>{
     const q=2*u-1
     return eye(q,(v===1?1:-.73)*Math.sqrt(Math.max(.001,1-q*q)))
   })
   b.patch(head,p.iris[0],3,1,(u,v)=>{
     const a=u*2.-1.,p=eye(a*.56,(v===1?.954:-.798)*(1.-.37*a*a))
     p[2]+=.003;return p
   })
   b.patch(head,cream,1,1,(u,v)=>[x-.009+.006*u,1.598+v*.007,.1195])
   b.patch(head,dark,4,1,(u,v)=>{
     const a=u*2.-1.,p=eye(a,.91*Math.sqrt(Math.max(.001,1.-a*a))+.236*v)
     p[2]+=.004;return p
   })
   b.patch(head,p.root,3,1,(u,v)=>{
     const a=u*2.-1.,p=eye(a,2.22-.38*a*a+.263*v)
     p[2]+=.002;return p
   })
 }
 b.patch(head,0x663137,4,1,(u,v)=>[(u-.5)*.037,1.518+v*.0028+.01*(u-.5)**2,.098])
 const hat=p.courier
 if(hat){
   b.loft(head,p.coat,[
     [1.595,.139,.158,0,-.011,head,navy],[1.625,.157,.171,0,-.011,head,navy],
     [1.679,.158,.17,0,-.007],[1.692,.156,.167,0,-.007,head,p.accent],
     [1.73,.142,.154,0,-.007],[1.779,.093,.117,0,-.007],[1.807,.006,.009]
   ],12,0,(x,y,z,i,s,c)=>({dy:i<2?.068*Math.max(0,c):0}))
   b.oval(head,dark,[0,1.659,.15],[.121,.009,.054],Q(.084),0,.649,8,3)
   for(const s of pm)b.oval(head,p.pants,[s*.127,1.584,.0],[.021,.047,.035],null,0,.795,6,3)
   return
 }
 const short=p.short,y=short?1.543:p.tied?1.509:p.bob?1.436:1.269
 b.loft(head,h,[
  [y,.117,.102,0,-.077,head,p.root],[1.562,.129,.138,0,-.022,head,p.root],
  [1.644,.133,.147,0,-.015],[1.716,.117,.131,0,-.011],[1.761,.072,.082,0,-.015],
  [1.778,.005,.008]
 ],13,fiber,(x,y,z,i,s,c)=>{
   const front=ramp(-.078,.891,c)
   return {dy:Math.max(0,1.672-y)*front,dz:(i===0?.081:-.014)*front,g:i===2?.429:.0}
 })
 for(let i=-2;i<=2;i++){
   const x=i*.043,z=.132-.027*(i/2)**2
   b.patch(head,blend(h,p.tips,.132),2,2,(u,v)=>{
     const w=(u-.5)*(.002+.066*Math.sin(v*1.82))
     const tip=(p.feminine?1.621:1.637)+.012*Math.sin(p.id+1.431*i)
     return [x+w-.017*v,tip+.091*v,z-.047*v*v-.011*Math.abs(i)]
   },fiber)
 }
 if(!short)for(const s of pm){
    b.patch(head,h,2,3,(u,v)=>{
      const w=.019*Math.sin(Math.PI*v)**.574
      return [s*(.101+.016*Math.sin(Math.PI*v)+w*(2*u-1)),y+(1.689-y)*v-.023*(1-v),.069-.029*u-.011*v]
    },fiber)
 }
 if(p.sailor){
   b.loft(head,0xf6dca3,[[1.674,.2,.212,0,-.018,head,p.coat],
     [1.681,.207,.216,0,-.019],[1.693,.149,.168,0,-.019,head,p.coat],
     [1.72,.146,.154,0,-.018,head,p.coat],[1.777,.117,.116,0,-.016],
     [1.806,.027,.031,0,-.016]],10)
   b.patch(head,p.coat,1,1,(u,v)=>[-.146-.028*u,1.511+.198*v,-.139],ink)
 }
 if(p.trench)b.loft(head,p.hair,[[1.535,.018,.021,0,-.174],[1.574,.065,.053,0,-.185],[1.615,.068,.052,0,-.186],[1.657,.018,.019,0,-.179]],7,fiber)
 else if(p.tied)b.loft('tail',p.root,[[1.364,.007,.009,-.011,-.184],[1.47,.048,.043,0,-.199],[1.598,.037,.041,0,-.165]],6,fiber)
 if(p.passenger&&short&&!p.field)for(const s of pm)b.oval(head,navy,[s*.137,1.584,-.01],[.026,.049,.042],null,0,.782,6,3)
}
function dress(b){
 const p=b.p,under=p.clerk?p.accent:p.coat
 const w=p.width
 const cropped=p.runner||p.feminine&&p.passenger
 const offset=p.trench?.801:p.commuter?.863:p.clerk?.805:p.runner?.933:p.sailor?.989:p.field?.914:.945
 b.loft(hip,p.coat,[
  [offset,p.trench?.198:.185,p.trench?.153:.139,-.004,under],[p.sailor?.997:Math.min(.979,offset+.071),.173,.123,-.007,under],
  [p.sailor?1.014:.992,.156,.114,0,under],[1.1,.138,.106,-.004],[1.242,.154,.117,.009],
  [1.34,.163,.113,.002,p.courier?navy:p.coat],[1.377,.171,.089,-.005,p.courier?navy:p.coat],
  [1.406,.101,.068,-.005],[1.419,.059,.053,-.004]
 ].map(([y,x,d,z,c])=>[y,x*w,d,0,z,y<.994?hip:y<1.201?spine:chest,c??p.coat,.871]),10)
 b.loft(chest,p.skin,[[1.396,.063,.052],[1.434,.046,.046],[1.52,.049,.043,0,0,head]],8,face)
 if(p.commuter){
   b.patch(chest,p.trench?p.pants:cream,2,4,(u,v)=>[(u-.5)*.119*v,p.trench?1.194+.207*v:1.094+.307*v,.13-.04*(v-.518)**2])
   if(p.trench){
      b.patch(chest,p.accent,2,2,(u,v)=>[.072-.053*v+(u-.5)*.039,1.276+.131*v,.138-.041*v*v])
      b.loft(spine,0x996537,[[1.052,.143,.118],[1.085,.138,.113]],8)
   }else b.patch(chest,0x863543,1,2,(u,v)=>[(u-.5)*.031,1.158+.236*v,.136])
   const x=-p.shoulder-.008
   b.box('case',0x3d3037,[x,.56,0],[.044,.11,.161],null,0,.413,7,4)
   b.line('case',dark,[[x,.653,-.07],[x+.018,.742,-.043],[x+.018,.742,.043],[x,.656,.07]],.008,0,4)
 }else if(p.clerk){
   b.patch(chest,p.accent,3,4,(u,v)=>[(u-.5)*(.271-.087*v),1.01+.271*v,.136-(u-.5)**2*.125])
   for(const s of pm)b.line(chest,p.accent,[[s*.085,1.22,.124],[s*.109,1.381,.059],[s*.112,1.404,-.058],[0,1.177,-.154]],.011,0,4)
 }else if(p.courier){
   b.box('bag',p.coat,[0,1.218,-.259],[.189,.198,.114],null,0,.39,8,4)
   b.box('bag',navy,[0,1.217,-.36],[.162,.106,.026],null,0,.41,7,4)
   for(const s of pm)b.line(chest,navy,[[s*.118,1.163,.121],[s*.091,1.319,.141],[s*.113,1.401,.064],[s*.104,1.387,-.138]],.019,0,4)
 }else if(p.sailor){
   b.box(chest,0x563738,[0,1.113,.157],[.077,.047,.032],Q(),0,.456,7,3)
   b.oval(chest,navy,[0,1.108,.204],[.037,.036,.017],null,0,.819,6,3)
   for(const s of pm)b.patch(chest,cream,2,2,(u,v)=>[s*(.021+.033*v+.079*u*v),1.253+.131*v,.148-.048*v-.019*u])
 }else if(p.field){
   b.patch(chest,0xe7e4cd,3,4,(u,v)=>[(u-.5)*.16,.953+.443*v,.148-.051*(v-.613)**2])
   for(const s of pm)b.oval(chest,dark,[s*.093,1.341,.137],[.039,.048,.025],null,0,.827,6,3)
 }else if(p.passenger){
   b.box(chest,dark,[.034,1.216,.153],[.126,.058,.047],Q(.031,.06,-.371),0,.541,9,4)
   b.line(chest,navy,[[-.12,1.404,.05],[-.067,1.317,.13],[.062,1.219,.158],[.169,1.118,.01]],.015,0,4)
 }
 if(!p.commuter&&!p.clerk){
   const dye=cropped?p.sailor||p.runner?p.coat:0x556177:p.pants
   b.loft(hip,dye,[[.831,.118,.063,0,-.013],[.891,.159,.099,0,-.011],[.978,.143,.093,0,-.011]],8)
 }
 for(const s of pm){
   const t='thigh'+s,k='knee'+s,f='foot'+s,arm='upper'+s,e='elbow'+s,h='hand'+s,x=p.hip*s
   b.loft(t,p.pants,[
    [.127,.039,.044,-.013,k],[.207,.049,.053,-.011,k],[.352,.063,.07,-.014,k],
    [.489,.054,.06,.002,k],[.518,.061,.066,.008,[k,t,.481]],[.592,.069,.074,.006,t],
    [.734,.084,.091,.01,t],[.843,p.clerk||p.trench?.068:.078,p.trench?.079:.092,0,[t,hip,.247]],[.916,.071,.089,-.007,[t,hip,.658]],[.994,.048,.072,.0,hip]
   ].map(([y,w,d,z,m])=>[y,w,d,x,z,m,cropped&&y>.72?(p.sailor||p.runner?p.coat:0x556177):p.pants]),7)
   b.loft(f,navy,[
    [.001,.052,.126,.048,navy],[.011,.057,.139,.046,navy],[.04,.06,.138,.045,p.commuter?0x754931:cream],
    [.076,.058,.131,.044,p.commuter?0x462e35:p.pants],[.106,.05,.083,.013,navy],[.172,.045,.056,-.013,navy]
   ].map(([y,w,d,z,c])=>[y,w,d,x,z,f,c,.712]),8,0,(x,y,z,i,q,c)=>({dy:Math.max(.0,c-.636)*.038}))
   const A=s*p.shoulder,skin=p.clerk||p.runner||p.sailor||p.field,glove=p.courier?navy:p.skin
   b.loft(arm,p.coat,[
     [.827,.021,.026,h],[.862,skin?.023:.038,undefined,e],[1.018,skin?.036:.055,undefined,e],
     [1.094,skin?.033:.052,undefined,[e,arm,.48]],[1.193,skin?.041:.054,undefined,arm],
     [1.214,.057,.062,arm],[1.29,.063,.073,arm],[1.356,.059,.071,arm],[1.394,.021,.038,[arm,chest,.431]]
   ].map(([y,w,d,m])=>[y,w,d??w*1.116,A-s*.025*ramp(1.33,1.395,y),0,m,skin&&y<(p.field?1.064:p.sailor?1.143:1.214)?p.skin:p.courier&&y>1.293?navy:p.coat]),6)
   b.loft(h,glove,[[.694,.009,.023,A-.018*s,.0],[.723,.014,.036,A-.012*s,.0],[.778,.019,.04,A,.0],[.839,.018,.026,A,.0]],6,p.courier?0:face)
 }
 ticket(b,'phone',navy,0,0,0,.037,.076,.006)
 b.loft('cup',cream,[[-.07,.03,.03],[.054,.042,.042],[.076,.042,.042,0,0,'cup',dark]],6)
 b.loft('mug',cream,[[-.059,.032,.032],[.061,.043,.043]],6)
 ticket(b,'ticket',0x178a8a,0,0,0,.043,.027,.002)
 ticket(b,'rag',0x9fd1c7,0,-.023,0,.016,.084,.039)
}
export function compactPalette(rig){
 const bones={},inverses=[],list=[]
 const covered=/^(hip|spine|chest|head|tail|bag|case|phone|cup|ticket|mug|rag|(?:thigh|knee|foot|upper|elbow|hand)-?1)$/
 for(const node of rig.list)if(covered.test(node.b.name==='Head'?'head':node.b.name)){
    const k=node.b.name==='Head'?'head':node.b.name
    bones[k]={i:list.length}
    list.push(node.b);inverses.push(rig.skeleton.boneInverses[node.i])
 }
 return {bones,skeleton:new T.Skeleton(list,inverses)}
}
export function distant(p,bones){
 const b=new Tailor(p,bones,'street')
 headShape(b);dress(b)
 return [{type:'street',mesh:b.seal(),bind:new T.Matrix4(),edge:false}]
}
