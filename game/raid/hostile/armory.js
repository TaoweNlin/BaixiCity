import {Q,tau,colors as c,profiles} from './forms.js'

// The issued 08 / 09 are shared hard-surface models from Qinglan's bank.
// These are the unit-specific sight, front handle and rail markings only.
function attachments(f,heavy){
 const {tube,frame,box,metal,neon,wire}=f
 const z=heavy?.286:.301,h=heavy?.093:.081
 const y=heavy?-.016:-.024
 f.bone(16)
 box(0,y,z,.046,.031,.071,c.blue,.004,.003,c.steel)
 tube([0,y,z],[0,y-.124,z],.019,.016,c.gum,12)
 for(let k=0;k<7;k++){
   const a=y-.026-.013*k
   tube([0,a,z],[0,a-.005,z],.019,.019,c.carbon,10)
 }
 tube([0,y-.108,z],[0,y-.118,z],.019,.018,c.slate,10)
 const port=heavy?.025:.003,end=heavy?.197:.093,r=heavy?.023:.019
 box(0,h-.027,port+.054,.036,.028,.074,c.gum,.003,.002,c.edge)
 box(0,h-.016,port+.048,.039,.013,.089,c.rubber,.004)
 metal(()=>{
   tube([0,h,port],[0,h,end],r-.004,r-.004,c.carbon,16)
   for(const a of [port,end-.012]){
     tube([0,h,a],[0,h,a+.013],r,r,c.slate,16)
     tube([0,h,a+.003],[0,h,a+.011],r+.0007,r+.0007,c.ink,16)
   }
   tube([0,h,port-.001],[0,h,port],r-.003,r-.003,c.optic,16)
   tube([0,h,end],[0,h,end+.002],r-.002,r-.003,c.optic,16)
   tube([0,h+.009,port+.041],[0,h+r+.009,port+.041],.009,.012,c.armor,10)
 })
 neon(()=>tube([0,h,end+.002],[0,h,end+.003],r*.48,r*.51,c.red,13))
 if(heavy){
   tube([0,h,end-.072],[0,h,end-.028],r-.004,r+.006,c.rubber,14)
   tube([0,h,end-.027],[0,h,end],r+.006,r+.004,c.ink,14)
   tube([0,h,end-.024],[0,h,end-.019],r+.0065,r+.0065,c.red,14)
   box(-.031,.005,.336,.023,.028,.097,c.night,.005,.002,c.slate)
   wire([[-.034,.008,.296],[-.045,.034,.255],[-.027,.059,.199]],.003,c.rubber,6)
 }
 for(let d of [-1,1])frame([d*(heavy?.023:.029),.001,.098],Q(0,d*1.571),()=>{
   box(0,.002,0,.099,.028,.005,c.night,.002)
   for(let i=0;i<(heavy?3:2);i++)frame([-.026+.017*i,.001,.003],Q(0,0,d*.32),()=>{
      box(0,0,.001,.008,.018,.003,i?c.coral:c.silver)
   })
 })
}
export function armory(f,rank){
 if(rank!=='boss')return attachments(f,rank==='elite')
 const {tube,frame,neon,plate,wire,ell,bone,box,metal,arc}=f
 const length=profiles.boss.weapon
 bone(16)
 // The operator's stock bridges the rear receiver and padded cheek weld.
 frame([0,-.114,-.025],Q(.24),()=>box(0,0,0,.044,.145,.055,c.gum,.006,.004,c.slate))
 box(0,-.008,.072,.077,.122,.287,c.armor,.012,.007,c.edge)
 box(0,.005,-.144,.044,.049,.206,c.night,.004,.004,c.steel)
 box(0,-.009,-.242,.064,.119,.039,c.carbon,.008,.004,c.steel)
 for(const s of [-1,1]){
    tube([s*.021,-.056,-.236],[s*.019,-.019,-.054],.017,.011,c.slate,9)
    frame([s*.039,0,.093],Q(0,s*1.571),()=>{
       box(0,.003,0,.19,.079,.016,c.carbon,.014,.003,c.slate)
       box(.014,.007,.008,.163,.046,.008,c.slate,.007,.002,c.edge)
       box(0,-.009,.013,.134,.007,.003,c.red)
       for(let j=0;j<3;j++)neon(()=>box(-.063+j*.015,.014,.014,.01,.009,.004,c.glow))
    })
 }
 box(0,.054,.089,.053,.02,.36,c.gum)
 for(let j=0;j<13;j++)box(0,.068,-.074+j*.023,.064,.007,.011,c.slate)
 box(0,.101,.018,.087,.074,.105,c.night,.012,.003,c.slate)
 box(0,.102,-.035,.073,.058,.008,c.optic,.008)
 neon(()=>box(0,.102,-.04,.064,.049,.003,c.reflect,.003))
 // Armoured drive yoke, fluted armature, breaker windows and harness.
 box(0,-.014,.308,.235,.249,.336,c.night,.039,.013,c.slate)
 for(const d of [-1,1])frame([d*.11,0,.309],Q(0,d*1.571),()=>{
    plate([[-.187,-.089],[-.154,.082],[-.082,.131],[.137,.108],[.158,-.063],[.085,-.124]],0,.075,c.armor,.01,c.carbon,c.edge)
    box(0,.004,.041,.236,.113,.019,c.ink,.022)
    for(let i=0;i<5;i++)frame([-.086+i*.043,.002,.052],Q(0,0,-d*.27),()=>{
      box(0,0,0,.023,.094,.007,c.shade)
      neon(()=>box(0,.009,.005,.012,.059,.005,c.glow))
    })
    for(const x of [-.121,.113])for(const y of [-.068,.065]){
       tube([x,y,.037],[x,y,.043],.011,.008,c.steel,6)
       tube([x,y,.043],[x,y,.044],.004,.004,c.ink,6)
    }
    box(0,.091,.04,.168,.015,.006,c.carbon,.005)
    for(let i=0;i<6;i++)box(-.052+i*.018,.09,.045,.009,.011,.004,i<4?c.brass:c.ink)
    box(.02,-.076,.041,.117,.012,.006,c.slate)
 })
 for(const d of [-1,1]){
   wire([[d*.078,.084,.191],[d*.076,.154,.237],[d*.076,.154,.393],[d*.063,.081,.476]],.015,c.steel,9)
   tube([d*.076,.154,.251],[d*.076,.154,.371],.019,.019,c.night,10)
 }
 tube([0,0,.402],[0,0,.58],.164,.149,c.gum,22)
 for(const z of [.492,.525,.55])tube([0,0,z],[0,0,z+.008],.16,.16,c.edge,20)
 for(let i=0;i<18;i++)frame([0,0,.527],Q(0,0,tau*i/18),()=>{
   box(0,.155,0,.033,.022,.092,c.armor,.005,.003,c.steel)
   box(0,.166,0,.016,.004,.065,c.gum)
 })
 // Curved linked belt and stepped drum. Its cable path and support grip
 // leave the operator's wrists free while tracking an elevated target.
 const drum=[-.214,-.143,.22]
 frame(drum,Q(-.113,0,.071),()=>{
   tube([0,0,-.064],[0,0,.063],.141,.14,c.night,22)
   for(const s of [-1,1])frame([0,0,s*.063],Q(0,s===1?0:Math.PI,0),()=>{
     tube([0,0,-.01],[0,0,.012],.145,.144,c.armor,22)
     tube([0,0,.012],[0,0,.018],.128,.123,c.ink,22)
     tube([0,0,.018],[0,0,.024],.088,.082,c.blue,16)
     tube([0,0,.024],[0,0,.031],.046,.045,c.armor,10)
     tube([0,0,.031],[0,0,.035],.022,.02,c.steel,6)
     for(let j=0;j<12;j++)frame([0,0,0],Q(0,0,tau*j/12),()=>{
       box(0,.102,.022,.027,.034,.008,c.slate,.005)
       tube([0,.135,.011],[0,.135,.016],.0054,.005,c.steel,6)
     })
     arc(0,0,.025,.076,.012,c.red,.28,4.75,21)
     arc(0,0,.025,.076,.012,c.brass,5.32,.49,6)
   })
   for(let j=0;j<18;j++)frame([0,0,0],Q(0,0,tau*j/18),()=>box(0,.14,0,.025,.012,.108,c.rubber,.003))
 })
 for(let i=0;i<11;i++){
   const a=i*.185,x=-.102-.136*Math.sin(a),y=-.044-.155*(1-Math.cos(a)),z=.148-.046*Math.sin(a)
   frame([x,y,z],Q(0,0,a-.1),()=>{
     box(0,0,0,.026,.033,.061,c.carbon,.004)
     tube([0,0,-.047],[0,0,.041],.011,.011,c.brass,8)
     tube([0,0,-.051],[0,0,-.046],.013,.012,c.steel,8)
     tube([0,0,.041],[0,0,.06],.011,.003,c.brass,8)
   })
 }
 tube([.057,.005,.197],[.162,.005,.197],.026,.027,c.carbon,9)
 tube([.157,-.065,.203],[.157,.083,.203],.021,.021,c.gum,9)
 // Six conductive rails rotate around a stationary axial drive.
 bone(17)
 tube([0,0,.523],[0,0,length-.046],.048,.046,c.carbon,12)
 for(let j=0;j<6;j++){
   const a=tau*j/6
   frame([Math.sin(a)*.087,Math.cos(a)*.087,0],Q(0,0,-a),()=>{
     tube([0,0,.543],[0,0,length-.076],.033,.029,c.gum,12)
     tube([0,0,length-.12],[0,0,length-.031],.035,.031,c.steel,12)
     tube([0,0,length-.036],[0,0,length-.023],.033,.032,c.slate,12)
     tube([0,0,length-.023],[0,0,length-.009],.029,.029,c.ink,12)
     tube([0,0,length-.009],[0,0,length],.03,.03,c.steel,12)
     tube([0,0,length],[0,0,length+.0008],.0265,.0265,c.ink,12)
     box(0,.031,.739,.034,.022,.343,c.slate,.004)
     neon(()=>box(0,.044,.749,.011,.005,.271,c.coral))
   })
 }
 for(const z of [.626,.873,.957]){
   const end=z===.957
   tube([0,0,z],[0,0,z+.029],.133,.133,end?c.shade:c.blue,24)
   tube([0,0,z+.004],[0,0,z+.011],.136,.136,c.steel,24)
   for(let k=0;k<12;k++)frame([0,0,z],Q(0,0,tau*(k+.5)/12),()=>{
     box(0,.134,.016,.033,.015,.041,c.armor,.003,.002,c.slate)
     if(end)box(0,.143,.016,.029,.005,.028,c.coral)
     else tube([0,.137,.016],[0,.146,.016],.007,.007,c.steel,6)
   })
 }
 bone(23)
 neon(()=>{
    for(let j=0;j<6;j++){
      const a=tau*j/6,dx=Math.sin(a),dy=Math.cos(a)
      tube([dx*.095,dy*.095,-.03],[dx*.038,dy*.038,.045],.017,.007,c.amber,6)
    }
    for(let j=0;j<6;j++){
      const angle=tau*j/6
      arc(0,0,.022,.102,.004,c.red,angle+.113,.712,7)
      arc(0,0,.05,.076,.004,c.amber,angle-.05,.687,7)
      arc(0,0,.079,.051,.003,c.coral,angle-.171,.773,7)
      const path=[]
      for(let k=0;k<6;k++){
        const t=k*.2,r=.097-.077*t
        path.push([r*Math.sin(angle+t*.8),r*Math.cos(angle+t*.8),t*.105-.017])
      }
      wire(path,.0024,j%2?c.amber:c.red,5)
    }
    ell(0,0,.058,.022,.022,.052,c.gold,10,6)
 })
 bone(24)
 for(let d of [-1,1]){
   frame([d*.115,.113,-.089],Q(-.63,0,d*.13),()=>{
     box(0,0,0,.073,.222,.081,c.night,.014,.006,c.slate)
     for(let j=0;j<4;j++){
       box(0,.028+j*.02,.042,.059,.015,.009,c.shade)
       neon(()=>box(0,.031+j*.02,.049,.049,.009,.006,c.coral))
     }
   })
 }
}