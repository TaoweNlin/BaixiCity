import {Q,colors as c,tau} from './forms.js'

const amber=0xffae26,ochre=0xa3541c,cream=0xffe7a5,flare=0xffda53
const mint=0x66fff1,teal=0x06aeae,sea=0x12546a,ice=0xccfff9
export const drum=[-.154,-.103,.198]
export const aerial=[.248,.231,-.119]

function radio(f){
 const {bone,frame,box,wire,tube,plate,neon,arc}=f
 // A low fixed yoke and an open cradle survive a severed radio. Route
 // the earpiece lead down the rear seam, outside the graded collar.
 bone(2)
 wire([[.042,.057,-.131],[.178,.067,-.151],[.22,.124,-.157],[.22,.156,-.157]],.018,c.rubber,8)
 wire([[.046,.083,-.145],[.142,.11,-.137],[.201,.159,-.131]],.009,c.steel,7)
 frame([.233,.129,-.123],Q(),()=>{
   box(0,0,0,.132,.031,.105,c.ink,.006,.003,c.edge)
   for(const s of [-1,1]){
     box(s*.046,.013,.002,.019,.027,.077,c.steel,.004)
     box(s*.046,0,.055,.013,.008,.008,c.brass)
   }
 })
 // Matching throat switch and unit sleeve identify a signaller even
 // when his set has gone. Keep the PTT button on the chest socket.
 frame([.102,.088,.112],Q(.52,.17),()=>{
    box(0,0,0,.058,.071,.031,c.ink,.008,.002,c.edge)
    box(0,.018,.018,.048,.022,.011,teal,.004)
    for(let i=0;i<3;i++)box(0,-.002-i*.008,.017,.036,.004,.006,c.steel)
 })
 bone(26)
 box(0,0,0,.169,.202,.126,c.night,.024,.008,c.edge)
 for(const side of [-1,1]){
   frame([0,0,side*.056],Q(0,side<0?Math.PI:0),()=>{
     box(0,0,0,.162,.194,.031,teal,.02,.005,ice)
     plate([[-.067,-.052],[-.054,-.081],[.045,-.081],[.069,-.053],[.069,.058],[.047,.081],[-.048,.081],[-.067,.062]],.017,.018,sea,.004,c.carbon,c.edge)
     box(0,.025,.029,.109,.085,.011,c.ink,.012,.003,c.edge)
     neon(()=>{
       tube([0,.005,.035],[0,.005,.04],.009,.009,mint,9)
       for(let j=0;j<3;j++)arc(0,.005,.038,.022+j*.014,.007,mint,.57,2.02,14)
     })
     for(let i=0;i<3;i++)box(-.01,-.034-i*.014,.031,.087,.008,.008,i===2?c.silver:c.carbon,.002)
     box(.049,-.049,.031,.013,.042,.012,c.night,.002)
     neon(()=>box(.049,-.042,.039,.007,.021,.004,mint))
     for(const s of [-1,1])for(const y of [-.07,.066])tube([s*.052,y,.024],[s*.052,y,.032],.005,.005,c.silver,6)
   })
   frame([side*.082,-.003,0],Q(0,side*1.571),()=>{
     box(0,0,0,.097,.149,.017,sea,.012,.003,c.steel)
     for(let i=0;i<4;i++)box(0,-.047+i*.027,.011,.082,.013,.008,i===2?teal:c.ink,.004)
     neon(()=>box(0,.051,.012,.057,.011,.009,mint,.002))
   })
   const h=side>0?.281:.177
   frame([.047*side,.091,-.014],Q(-.12,0,-.078*side),()=>{
      tube([0,0,0],[0,.034,0],.021,.017,c.gum,10)
      for(let j=0;j<4;j++)tube([0,.006+j*.007,0],[0,.009+j*.007,0],.02,.02,c.steel,10)
      tube([0,.034,0],[0,h,0],.011,.008,c.night,8)
      tube([0,h-.051,0],[0,h-.039,0],.012,.012,teal,8)
      tube([0,h-.039,0],[0,h-.007,0],.011,.011,c.silver,8)
      neon(()=>tube([0,h-.012,0],[0,h+.002,0],.012,.009,mint,9))
   })
 }
 // A sliding luminous bar runs to the right during a real transmission.
 bone(27)
 neon(()=>box(0,0,0,.125,.013,.009,mint,.004))
}

function belt(f){
 const {bone,frame,box,tube,neon,arc,wire}=f
 bone(26)
 // Axial latch, toothed drum, two annular wear strips and a three-colour
 // index on each face. The hinge is on the magazine, not on the forearm.
 tube([0,0,-.067],[0,0,.067],.112,.112,c.night,20)
 for(let i=0;i<18;i++)frame([0,0,0],Q(0,0,tau*i/18),()=>{
   box(0,.11,0,.032,.014,.123,c.gum,.003)
   if(i%3===0)box(0,.119,0,.018,.005,.081,amber,.002)
 })
 for(const s of [-1,1])frame([0,0,s*.064],Q(0,s<0?Math.PI:0),()=>{
   tube([0,0,-.015],[0,0,.002],.12,.12,ochre,24)
   tube([0,0,.002],[0,0,.009],.12,.115,amber,24)
   tube([0,0,.009],[0,0,.014],.096,.093,c.ink,24)
   tube([0,0,.014],[0,0,.02],.07,.067,c.slate,18)
   for(let j=0;j<8;j++){
     const angle=tau*j/8
     arc(0,0,.015,.088,.01,j===7?cream:amber,angle+.063,.661,6)
     const x=.106*Math.sin(angle),y=.106*Math.cos(angle)
     tube([x,y,.007],[x,y,.012],.006,.005,c.gum,6)
     tube([x,y,.011],[x,y,.013],.003,.003,c.steel,6)
     frame([0,0,.021],Q(0,0,angle),()=>box(0,.051,0,.013,.007,.004,j%2?c.night:c.silver,.002))
   }
   tube([0,0,.019],[0,0,.031],.046,.042,c.gum,10)
   tube([0,0,.031],[0,0,.037],.036,.034,amber,10)
   box(0,0,.039,.049,.016,.008,c.ink,.002)
   box(0,0,.044,.031,.008,.004,c.steel,.002)
   arc(0,0,.039,.031,.003,c.ink,1.14,1.22,7)
   neon(()=>arc(0,0,.022,.062,.009,flare,.22,5.31,19))
 })
 box(.114,.048,0,.078,.092,.093,c.rubber,.011,.004,c.edge)
 // Drop handle at the magazine shoe. The left hand draws the adapter
 // and its drum as one assembly, leaving the normal rifle on failure.
 box(.154,-.013,-.013,.057,.122,.091,c.night,.007,.003,c.slate)
 for(const y of [-.062,.023]){
   tube([.172,y,-.008],[.191,y,-.008],.014,.013,ochre,9)
 }
 tube([.19,-.063,-.008],[.19,.024,-.008],.013,.013,c.gum,10)
 for(let j=0;j<5;j++)tube([.19,-.053+j*.015,-.008],[.19,-.049+j*.015,-.008],.014,.014,c.slate,8)
 // Real cartridges cross from the entry slot over the right-hand rim.
 for(let j=0;j<9;j++){
   const angle=j*.181
   const x=.138-.188*Math.sin(angle),y=.138-.125*(1-Math.cos(angle))
   frame([x,y,-.082],Q(0,0,-angle),()=>{
     box(0,0,0,.022,.027,.039,c.ink,.003)
     tube([0,0,-.036],[0,0,.031],.009,.009,0xe59b36,8)
     tube([0,0,-.039],[0,0,-.034],.011,.011,c.steel,8)
     tube([0,0,.031],[0,0,.05],.009,.002,cream,8)
   })
 }
 bone(16)
 // Two forward cooling guards unfold as the crew braces the rifle.
 tube([0,0,.392],[0,0,.546],.037,.035,c.gum,14)
 for(const z of [.398,.536]){
   tube([0,0,z],[0,0,z+.011],.046,.046,c.slate,16)
   tube([0,0,z+.005],[0,0,z+.009],.0465,.0465,ochre,14)
 }
 // Stepped, fluted heat shield around the original exposed barrel.
 tube([0,0,.546],[0,0,.553],.041,.04,c.ink,20)
 for(let j=0;j<10;j++){
   const a=tau*j/10
   arc(0,0,.554,.038,.007,j%5?c.slate:amber,a+.045,.538,4)
   frame([0,0,0],Q(0,0,a),()=>box(0,.027,.557,.009,.008,.009,c.gum,.002))
 }
 tube([0,0,.552],[0,0,.561],.026,.023,c.slate,16)
 tube([0,0,.561],[0,0,.563],.021,.021,c.ink,16)
 tube([0,0,.563],[0,0,.579],.015,.014,c.gum,12)
 for(let j=0;j<6;j++)frame([0,0,0],Q(0,0,j*tau/6),()=>{
   box(0,.038,.466,.01,.009,.109,c.slate,.002)
   box(0,.043,.466,.005,.003,.08,ochre)
 })
 wire([[-.022,.018,.16],[-.045,.037,.226],[-.045,.031,.396]],.006,c.gum,6)
 for(let j=0;j<2;j++){
   const s=j===0?-1:1
   bone(16)
   tube([s*.04,-.039,.397],[s*.04,.04,.397],.013,.013,c.gum,8)
   tube([s*.04,.039,.397],[s*.04,.044,.397],.011,.009,c.brass,8)
   bone(28+j)
   frame([0,0,.079],Q(0,s*1.571),()=>{
      box(0,0,0,.175,.074,.024,c.night,.013,.003,c.edge)
      box(.002,.024,.013,.16,.011,.008,amber,.003)
      for(let k=0;k<5;k++)frame([-.055+.028*k,-.006,.014],Q(0,0,.216),()=>{
         box(0,0,0,.019,.04,.007,c.ink,.004)
         neon(()=>box(0,0,.005,.009,.029,.004,flare,.003))
      })
   })
 }
 bone(27)
 neon(()=>arc(0,0,0,.117,.009,flare,0,tau,20))
}

function insignia(f,role,F){
 const {bone,frame,box,plate,neon,loft}=f
 const flank=role==='flanker',support=role==='support'
 const hue=flank?0xff3f54:support?amber:teal
 for(let j=0;j<2;j++){
   const s=j?1:-1,r=F?.052:.06,depth=F?(role==='radio'?.053:.062):.078
   bone(4+j*3)
   frame([s*(F?.035:.034),F?-.129:-.15,F?-.009:-.012],Q(.072,0,s*(F?.267:.198)),()=>{
      loft([[-.036,r-.003,depth-.003,0,0,c.ink],[-.034,r+.004,depth+.005,0,0,c.gum],
       [-.028,r+.005,depth+.006],[.026,r+.005,depth+.006],
       [.032,r+.004,depth+.005,0,0,c.gum],[.035,r,depth,0,0,c.ink]],hue,14,.87)
      frame([s*(r+.005),0,0],Q(0,s*1.571),()=>{
         box(0,0,0,.055,.038,.01,c.night,.005,.002,c.edge)
         for(let k=0;k<3;k++)box(-.013+k*.013,0,.006,.008,.022,.005,k?hue:c.silver,.001)
      })
      for(const x of [-1,1])frame([0,0,x*(depth+.006)],Q(0,x<0?Math.PI:0),()=>{
         if(flank)for(const y of [-.015,.009]){
           plate([[-.029,y+.012],[0,y],[.029,y+.012],[.029,y+.001],[0,y-.012],[-.029,y+.001]],0,.004,c.white,0)
         }
         else box(0,0,0,.038,.015,.006,support?c.ink:ice,.002)
      })
   })
 }
 if(!flank)return
 // Tapered runner's pouch with two reflective chevrons on the outside.
 bone(10)
 frame([-.078,-.156,.013],Q(.021,-1.475,-.129),()=>{
   box(0,0,0,.132,.189,.051,c.night,.019,.004,c.edge)
   box(0,.051,.027,.126,.061,.014,c.red,.011,.003,c.coral)
   box(0,-.021,.026,.112,.086,.011,c.carbon,.009)
   for(const y of [-.044,-.013])neon(()=>{
     plate([[-.046,y+.026],[0,y+.004],[.046,y+.026],[.046,y+.013],[0,y-.012],[-.046,y+.013]],.034,.004,c.silver,0)
   })
 })
}
export function specialist(f,role,F){
 if(role!=='support'&&role!=='radio'&&role!=='flanker')return
 insignia(f,role,F)
 if(role==='radio')radio(f)
 if(role==='support')belt(f)
}
