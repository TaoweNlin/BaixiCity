import {Q,V,colors as c} from './forms.js'
import {anchorArmour,scope} from './captain.js'

// Soft goods remain the fitted workshop clothing. This layer holds the
// webbing, the breakaway shoulder shields and the radio, in joint space.
export function wear(f,rank,F,coat,role){
 const hood=coat===2
 const {box,tube,plate,frame,metal,neon,wire,bone,arc}=f
 const support=role==='support',heavy=rank!=='guard'||support,boss=rank==='boss'
 const shade=boss?c.shade:heavy?c.armor:c.blue
 const vent=boss||support?c.brass:c.silver
 const stripe=support?0xffab31:role==='radio'?0x24e7da:c.red
 function stamp(x,y,z,r,col=c.white){
   // Match the split ring and lightning on the pier's signal plates.
   arc(x,y,z,r,r*.205,col,-1.98,2.8,15)
   arc(x,y,z,r,r*.205,col,1.173,2.79,15)
   const v=(a,b)=>[x+a*r/86,y-b*r/86,z+.0012]
   f.strip([[v(-112,34),v(-112,34)],[v(-33,29),v(-35,-32)],[v(-8,2),v(0,-5)],
      [v(25,13),v(74,-64)],[v(74,-64),v(74,-64)]],c.coral)
 }
 function strap(points,width,color){
   for(let i=1;i<points.length;i++){
     const a=V(...points[i-1]),b=V(...points[i]),mid=a.clone().lerp(b,.5)
     const d=b.clone().sub(a)
     const q=Q().setFromUnitVectors(V(0,1,0),d.clone().normalize())
     frame(mid.toArray(),q,()=>{
       box(0,0,0,width,d.length()+.009,.013,color,.002,.001,c.edge)
       for(const s of [-1,1])box(s*(width*.5-.004),0,.007,.0018,d.length(),.001,s===1?c.slate:c.steel)
     })
   }
 }
 bone(2)
 const h=F?.135:boss?.189:.169,d=F?.143:boss?.173:heavy?.16:.148,k=F?.081:boss?.13:.103
 // Crossing sling, low-profile radio clip and identification patch.
 strap([[-k,-.089,d-.025],[-.052,-.018,d],[.031,.06,d-.012],[k,h-.019,d*.49],[k,h+.006,.009],[k,h-.008,-.05],[.026,.061,-.093],[-.079,-.081,-.088]],.047,c.carbon)
 frame([.03,.06,d-.003],Q(.227,.032,-.68),()=>{
   box(0,0,0,.06,.043,.017,c.steel,.003,.002,c.white)
   box(0,0,.009,.047,.033,.003,c.ink)
   box(0,.004,.013,.054,.005,.004,c.coral)
 })
 frame([-.068,-.051,d-.011],Q(-.067,-.28,-.75),()=>{
   box(0,0,0,.065,.071,.032,c.ink,.007,.002,c.slate)
   box(0,0,.018,.061,.052,.009,shade,.003)
   stamp(0,0,.025,.021)
 })
 if(heavy){
   const hx=F?.104:boss?.143:.122
   // Shoulder yoke and two load-bearing straps over the issued jacket.
   for(const s of [-1,1]){
     const x=s*hx*.818
     strap([[x*.8,-.075,d-.012],[x,.05,d-.021],[x,h-.034,d*.67],[x,h+.015,.024],[x,h+.005,-.044],[.8*x,.033,-.096]],.057,c.night)
     frame([x,h-.033,d*.7],Q(.514,s*.146,-s*.154),()=>{
        box(0,0,0,.065,.054,.026,c.slate,.009,.002,c.edge)
        box(0,.001,.014,.054,.042,.008,c.ink,.005)
        for(let i=-1;i<=1;i++)box(0,i*.011,.021,.042,.006,.003,i===-1?c.silver:c.red)
     })
   }
   // A slotted liner remains attached when the ceramic strike face
   // breaks away. The contacts sit under the plate rather than floating
   // over an unarmoured jacket.
   frame([0,.009,d-.021],Q(-.087),()=>{
     box(0,0,0,hx*1.72,h+.021,.036,c.gum,.019,.004,c.edge)
     for(const s of [-1,1]){
       box(s*hx*.62,0,.018,.019,h-.009,.014,c.carbon,.003)
       for(const y of [-.053,.051])box(s*hx*.62,y,.029,.026,.02,.01,c.steel,.005)
     }
     for(let i=0;i<5;i++)box(0,.041-.021*i,.021,.076,.009,.006,i===1?c.coral:c.slate,.002)
   })
   bone(25)
   const top=h-.025
   frame([0,0,d-.009],Q(-.087),()=>{
     const chest=[[-hx,-.086],[-hx,.041],[-hx*.68,top],[-.032,top-.011],[.032,top-.011],[hx*.68,top],[hx,.041],[hx,-.086],[hx*.52,-.116],[-hx*.52,-.116]]
     plate(chest,0,.053,c.carbon,.009,c.rubber,c.slate)
     const insert=[[-hx*.94,-.041],[-hx*.9,.031],[-hx*.59,top-.012],[0,top-.029],[hx*.59,top-.012],[hx*.9,.031],[hx*.94,-.041],[0,-.074]]
     plate(insert,.027,.023,boss?c.blue:c.armor,.004,c.night,c.edge)
     for(const s of [-1,1]){
       frame([s*hx*.533,.054,.043],Q(0,0,s*.251),()=>{
         box(0,0,0,.063,.02,.009,c.carbon,.005)
         box(0,0,.006,.047,.005,.003,boss?c.brass:c.silver)
       })
       frame([s*.067,-.061,.04],Q(0,s*.22,s*.025),()=>{
         box(0,-.007,0,.055,.09,.032,c.ink,.009,.002,c.blue)
         box(0,0,.016,.05,.08,.012,c.slate,.004)
         box(0,.021,.024,.052,.024,.009,c.carbon,.003)
         box(0,-.009,.029,.015,.058,.006,shade)
         box(0,-.017,.033,.012,.017,.003,c.steel)
       })
     }
     frame([0,.017,.047],Q(),()=>{
       plate([[-.042,-.025],[-.037,.025],[0,.052],[.037,.025],[.042,-.025],[0,-.054]],0,.018,boss?c.shade:c.night,.003,c.carbon,vent)
       stamp(0,0,.011,.026)
       neon(()=>box(0,-.038,.011,.023,.004,.002,support?0xffc840:c.coral))
     })
     for(let j=0;j<3;j++)box(0,-.048-.017*j,.043,.062,.009,.011,j===2?c.red:c.rubber)
   })
   bone(1)
   frame([0,.011,d-.003],Q(-.056),()=>{
     box(0,0,0,hx*1.91,.125,.041,c.carbon,.013,.004,c.slate)
     for(let j=0;j<3;j++){
       box(0,.037-.034*j,.025,hx*1.77,.029,.017,j===0?c.armor:c.night,.008,.002,c.slate)
       for(const s of [-1,1])box(s*hx*.68,.037-.034*j,.034,.017,.023,.007,c.rubber)
     }
     box(0,-.039,.036,.062,.031,.009,c.edge,.004)
     box(0,-.039,.041,.041,.019,.004,c.gum)
   })
 }
 // Left-ear transceiver, attached to the real head. No visor or mask.
 bone(3)
 const earX=F?.091:boss?.104:.095
 if(rank==='elite')scope(f,F)
 if(!boss)frame([earX,F?.028:.026,.014],Q(0,1.57,-.14),()=>{
   tube([0,0,-.017],[0,0,.013],.031,.031,c.night,12)
   tube([0,0,.013],[0,0,.019],.031,.026,vent,12)
   tube([0,0,.019],[0,0,.023],.023,.021,c.ink,12)
   neon(()=>arc(0,0,.024,.017,.004,c.coral,.55,4.69,14))
   wire([[0,.015,.006],[.011,.069,.007],[.028,.084,.006]],.004,c.carbon)
   if(heavy){
      wire([[0,-.007,.018],[-.018,-.05,.007],[-.073,-.066,-.025]],.003,c.slate)
      tube([-.073,-.066,-.025],[-.082,-.063,-.032],.006,.006,c.ink,7)
   }
 })
 bone(0)
 for(const sign of [-1,1]){
   if(!heavy&&sign<0)continue
   const size=F?.145:boss?.19:heavy?.177:.157
   frame([sign*size,F?.016:.029,-.015],Q(.071,sign*1.17,-sign*.064),()=>{
     box(0,0,0,.124,.122,.058,c.carbon,.014,.003,c.slate)
     box(0,-.008,.029,.114,.091,.013,c.blue,.008)
     box(0,.028,.036,.118,.038,.013,shade,.007,.002,c.edge)
     box(-.033,.007,.045,.022,.038,.006,c.gum)
     box(-.033,.016,.05,.022,.012,.003,c.steel)
     for(let i=0;i<3;i++)box(.01+i*.012,.025,.045,.006,.019,.002,c.coral)
   })
 }
 bone(2)
 const rear=F?-.078:boss?-.104:-.093
 const w=heavy?.254:.187
 frame([0,.021,rear],Q(0,Math.PI),()=>{
  box(0,0,.021,w,.232,heavy?.107:.079,c.carbon,.028,.006,c.edge)
  box(0,.006,.07,w-.019,.192,.037,shade,.028,.006,c.slate)
  plate([[-.068,-.023],[-.049,-.068],[.043,-.068],[.071,-.009],[.05,.079],[-.049,.076]],.092,.014,c.night,.004,c.slate,c.steel)
  stamp(0,.012,.1,.052)
  box(0,-.077,.09,.114,.012,.011,c.red)
  neon(()=>box(0,-.077,.096,.081,.006,.004,c.coral))
  for(const s of [-1,1])box(s*(w*.5-.018),.008,.073,.024,.198,.022,c.carbon,.004)
  tube([w*.35,.081,.044],[w*.35,.212,.044],.009,.006,c.ink,7)
 })
 // Distinct flank silhouettes. The two shields have independent joints
 // so their world transforms survive the instant the harness gives way.
 for(let j=0;j<2;j++){
   const s=j?1:-1
   bone(4+j*3)
   const sleeve=F?hood?.044:.046:boss?.062:heavy?.06:.053
   frame([s*(F?.026:.023),F?-.098:-.11,-.009],Q(.06,0,s*(F?.275:.212)),()=>{
     const r=sleeve
     if(!boss)frame([s*(r-.003),0,.006],Q(0,s*1.47),()=>{
       box(0,0,0,.059,.04,.015,c.shade,.006,.001,c.red)
       stamp(0,0,.008,.016)
     })
   })
   if(!heavy||boss)continue
   frame([s*.019,-.039,0],Q(.05,0,s*.319),()=>{
     f.loft([[-.072,F?.061:.074,F?.062:.085],[-.026,.083,.088],[.026,.085,.091],[.064,.064,.079]],c.rubber,14,.844)
     tube([s*.06,-.032,-.035],[s*.087,.04,-.023],.014,.014,c.slate,7)
     tube([s*.06,-.032,.035],[s*.087,.04,.023],.014,.014,c.edge,7)
   })
   bone(21+j)
   frame([s*.058,-.037,0],Q(.058,0,s*.12),()=>{
     f.loft([[-.066,.058,.082],[-.045,.074,.096],[.015,.073,.092],[.044,.053,.073]],c.gum,12,.817)
   })
   const reach=F?.11:.127
   frame([s*(F?.039:.049),-.014,0],Q(.028,0,s*.143),()=>{
      f.loft([[-.066,.072,.087,0,-s*.01],[-.005,.078,.107],[.053,.071,.09],[.075,.058,.071]],c.rubber,12,.835)
      const poly=[[-.124,-.068],[-.106,.057],[-.053,.113],[.046,.108],[.118,.049],[.109,-.051],[.009,-.102]]
      frame([s*.038,-.011,0],Q(0,s*1.57),()=>{
       plate(poly,.002,.092,c.night,.009,c.carbon,c.steel)
       frame([0,0,.047],Q(0,0,s*.07),()=>{
          plate([[-.119,-.025],[-.082,.073],[-.041,.105],[.051,.091],[.111,.043],[.109,-.05],[.012,-.088]],0,.025,boss?c.shade:c.armor,.007,c.ink,c.edge)
          box(0,.044,.013,.158,.021,.006,stripe,.003)
          tube([.003,-.013,.01],[.003,-.013,.019],.051,.049,c.carbon,18)
          stamp(.003,-.013,.02,.04)
          for(const edge of [-1,1]){
            const x=edge*.083
            tube([x,-.014,.012],[x,-.014,.02],.007,.006,c.steel,6)
            box(x,-.014,.021,.008,.002,.002,c.ink)
          }
          neon(()=>box(.006,.048,.018,.131,.005,.005,support?0xffd36e:c.coral))
       })
      })
      frame([0,.009,.104],Q(-.28,0,-s*.19),()=>{
        box(0,0,0,reach*.91,.122,.045,support?stripe:shade,.021,.004,c.steel)
        box(0,.001,.026,reach*.9-.015,.103,.013,c.carbon,.017)
        for(let j=0;j<2;j++)box(0,.028-.022*j,.036,reach*.88-.041,.012,.007,j===0?c.silver:stripe)
        box(0,-.025,.035,reach*.78-.041,.011,.003,c.gum,.002)
        for(let k=-1;k<=1;k++)box(.014*k,-.025,.038,.008,.005,.003,c.edge)
      })
   })
 }
 if(!boss)return
 anchorArmour(f,stamp)
 bone(2)
 for(const s of [-1,1]){
   // The anchor carrier's two outriggers are isolated from the hair and
   // cheek. Open negative spaces let his silhouette read from behind.
   frame([s*.173,.044,-.137],Q(-.363,s*.123,-s*.365),()=>{
     plate([[-.062,-.125],[-.071,.169],[-.025,.284],[.039,.255],[.061,.128],[.052,-.087]],0,.099,c.slate,.008,c.carbon,c.edge)
     plate([[-.046,.054],[-.053,.174],[-.023,.262],[.036,.242],[.041,.066]],.051,.018,c.shade,.003,c.rubber,c.brass)
     box(0,.225,.065,.076,.016,.009,c.brass)
     for(let k=0;k<3;k++)box(0,.096+.029*k,.065,.062,.017,.012,c.ink)
     neon(()=>box(0,.202,.067,.069,.008,.006,c.amber))
   })
 }
}
