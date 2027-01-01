import {Q,tau,bones,colors as c} from './forms.js'

const pi=Math.PI,steel=0x64758a,navy=0x263653,iron=0x243049,black=0x101723,ember=0xfd6746
const sides=[-1,1]
export function scope(f,F){
 const {bone,plate,box,tube,frame,neon,wire}=f
 const z=F?.124:.148
 bone(3)
 wire([[.096,.037,.019],[.103,.054,.068],[.086,.06,z-.018]],.007,c.slate,6)
 frame([F?.042:.048,F?.042:.045,z],Q(.017,.272,-.014),()=>{
   plate([[-.046,.021],[.04,.027],[.055,.01],[.049,-.008],[.015,-.023],[-.024,-.022],[-.047,.004]],0,.019,iron,.002,c.ink,c.steel)
   plate([[-.041,.015],[.033,.021],[.047,.009],[.042,-.003],[.013,-.017],[-.022,-.015]],.011,.006,c.optic,.001,c.shade)
   box(.043,.011,.014,.014,.02,.009,c.armor,.002)
   tube([.025,.001,.014],[.025,.001,.018],.008,.007,c.red,10)
   neon(()=>{
     plate([[-.035,.009],[.012,.01],[.025,.004],[-.018,-.003]],.015,.001,c.coral,0)
     tube([.025,.001,.018],[.025,.001,.019],.005,.004,ember,9)
   })
 })
}
export function anchorArmour(f,stamp){
 helmet(f,stamp)
 carrier(f,stamp)
 exoframe(f,stamp)
 greaves(f)
}
function helmet(f,stamp){
 const {bone,loft,tube,box,frame,plate,wire,neon,metal,strip,arc}=f
 bone(3)
 // A pressure shell around the graded head. The white queue comes out
 // of the notch at the rear. The real portrait, eyes and hair stay bound.
 loft([
    [-.109,.064,.073,.066,0,black],[-.084,.093,.104,.05,0,c.gum],
    [-.048,.127,.126,.039,0,c.night],[.006,.141,.142,.028,0,black],
    [.032,.148,.152,.021,0,c.carbon],[.087,.151,.158,.02,0,c.gum],
    [.157,.147,.149,.024,0,navy],[.184,.137,.143,.024,0,navy],
    [.226,.101,.101,.021,0,c.armor],[.247,.058,.06,.014,0,c.edge],[.251,.018,.01,.011,0,c.slate]
 ],c.blue,24,.781)
 // Layered crown. Short transverse raised lips catch backlight, while
 // the brow sweeps down at the bridge instead of crossing the eye slit.
 loft([
    [.087,.152,.16,.018,0,c.ink],[.103,.157,.166,.015,0,steel],
    [.123,.156,.167,.015,0,c.armor],[.161,.152,.164,.016,0,navy],
    [.206,.136,.143,.015,0,c.armor],[.224,.115,.116,.012,0,c.slate],
    [.241,.086,.083,.009,0,steel],[.255,.047,.046,.003,0,steel]
 ],navy,24,.769)
 const rim=[[-.159,.104,.047],[-.13,.123,.128],[-.084,.118,.174],[-.035,.106,.196],
   [0,.094,.203],[.035,.106,.196],[.084,.118,.174],[.13,.123,.128],[.159,.104,.047]]
 const stripe=(points,low,high,push,dye)=>strip(points.map(([x,y,z])=>[[x,y+low,z+push],[x,y+high,z+push]]),dye)
 stripe(rim,-.024,.004,.007,black)
 stripe(rim,-.012,-.006,.009,steel)
 stripe(rim,-.004,.004,.008,c.armor)
 const visor=[[-.163,.07,.044,.028],[-.14,.081,.128,.031],[-.102,.071,.169,.032],
   [-.055,.057,.192,.034],[-.022,.047,.2,.026],[0,.044,.204,.019],[.022,.047,.2,.026],
   [.055,.057,.192,.034],[.102,.071,.169,.032],[.14,.081,.128,.031],[.163,.07,.044,.028]]
 function sliver(lo,hi,push,dye,points=visor){
   strip(points.map(([x,y,z,h])=>[[x,y+lo*h,z+push],[x,y+hi*h,z+push]]),dye)
 }
 sliver(-1.29,1.08,-.004,black)
 sliver(-.99,.96,-.002,c.optic)
 sliver(-.57,.59,0,c.reflect)
 sliver(-.29,.32,.001,c.red)
 neon(()=>{
   for(const part of [visor.slice(1,5),visor.slice(6,-1)]){
      sliver(-.18,.172,.002,c.coral,part)
      sliver(-.072,.097,.003,c.amber,part)
   }
 })
 for(const s of sides){
   frame([s*.082,.066,.183],Q(0,s*.397,-.01),()=>{
     tube([0,0,-.009],[0,0,.007],.014,.013,c.shade,12)
     tube([0,0,.007],[0,0,.009],.011,.01,c.red,12)
     neon(()=>tube([0,0,.009],[0,0,.01],.007,.006,c.gold,12))
   })
   // Paired cheek rails, side disc, seals and a swept acoustic fin.
   frame([s*.104,-.007,.141],Q(.055,s*.676,-s*.11),()=>{
      plate([[-.052,.018],[-.012,.031],[.059,.051],[.063,-.018],[.014,-.066],[-.03,-.057]],0,.049,iron,.005,black,steel)
      frame([0,0,.027],Q(),()=>{
         plate([[-.049,.013],[.049,.035],[.047,-.007],[.004,-.044],[-.038,-.046]],0,.009,c.slate,.002,black,steel)
         box(.002,-.006,.007,.059,.011,.004,c.ink,.004)
         for(let j=0;j<3;j++)box(-.013+j*.014,-.006,.009,.007,.008,.003,j===0?c.coral:c.red)
      })
   })
   frame([s*.143,.074,.001],Q(0,s*1.571),()=>{
     tube([0,0,-.024],[0,0,.018],.081,.08,black,18)
     tube([0,0,.018],[0,0,.032],.072,.067,navy,18)
     tube([0,0,.032],[0,0,.036],.059,.058,steel,18)
     tube([0,0,.036],[0,0,.038],.051,.051,black,18)
     stamp(0,0,.04,.032)
     arc(0,0,.04,.049,.006,c.red,.73,3.6,18)
     for(let j=0;j<6;j++){
        const x=Math.cos(j*tau/6)*.062,y=Math.sin(j*tau/6)*.062
        tube([x,y,.032],[x,y,.036],.004,.004,c.silver,6)
     }
     frame([s*.008,.064,0],Q(-.18,0,-s*.084),()=>{
       const fin=[[s*-.061,-.004],[s*-.071,.04],[s*.034,.103],[s*.137,.144],[s*.123,.093],[s*.057,.013]]
       plate(fin,.007,.043,navy,.006,black,steel)
       const line=[[s*-.05,.027],[s*.009,.071],[s*.116,.131],[s*.087,.099],[s*.005,.046]]
       plate(line,.03,.006,c.red,.001,c.shade)
     })
   })
   // Centre channels and recessed forward vent banks.
   const seam=[[s*.045,.105,.197],[s*.049,.137,.18],[s*.051,.162,.17],[s*.044,.209,.145],[s*.036,.234,.102],[s*.031,.253,.055],[s*.027,.258,.006],[s*.026,.254,-.056],[s*.033,.22,-.099]]
   wire(seam,.0034,black,6)
   const bar=seam.slice(2,-1).map(([x,y,z])=>[x+s*.006,y+.001,z+.001])
   wire(bar,.002,steel,6)
   frame([s*.089,.172,.139],Q(-.403,s*.493,-s*.207),()=>{
      box(0,0,0,.061,.086,.028,iron,.011,.004,steel)
      for(let i=0;i<4;i++){
        box(0,.022-i*.014,.015,.039,.009,.004,black,.003)
        box(0,.024-i*.014,.017,.034,.002,.002,steel)
      }
   })
   wire([[s*.116,.017,.119],[s*.152,-.054,.074],[s*.137,-.099,.032],[s*.111,-.106,-.035]],.013,black,9)
 }
 // Centre ridge in profile, four independent mandible segments, flush
 // filter slots and chamfered respirator.
 frame([0,.132,.187],Q(-.298),()=>{
    plate([[-.039,.032],[0,.067],[.039,.032],[.025,-.023],[0,-.046],[-.025,-.023]],0,.031,c.armor,.006,c.ink,c.edge)
    stamp(0,.012,.017,.022)
 })
 plate([[-.091,.012],[-.034,.034],[0,.043],[.034,.034],[.091,.012],[.076,-.056],[.028,-.101],[-.028,-.101],[-.076,-.056]],.153,.069,c.gum,.009,black,c.slate)
 for(let j=0;j<4;j++){
   const w=.071-j*.009,y=.008-.023*j,z=.195-.006*j
   plate([[-w,y+.007],[0,y+.016],[w,y+.007],[w-.008,y-.007],[0,y-.001],[-w+.008,y-.007]],z,.016,j?navy:steel,.002,black,c.edge)
   for(const s of sides)frame([s*w*.59,y+.004,z+.009],Q(0,0,-s*.144),()=>{
     box(0,0,0,w*.47,.007,.003,black,.002)
     if(j===1)neon(()=>box(0,0,.002,w*.318,.003,.002,c.red))
   })
 }
 // Phase-dependent warning bar uses a separate mount. These remain
 // emissive inserts only; the inlaid visor glass survives a power loss.
 bone(19)
 neon(()=>{
    sliver(-.81,-.7,.002,c.red,visor.slice(1,-1))
    sliver(.68,.8,.002,ember,visor.slice(1,-1))
    for(const s of sides)frame([s*.145,.118,.1],Q(0,s*.7),()=>box(0,0,0,.054,.007,.016,c.amber))
 })
}
function carrier(f,stamp){
 const {bone,loft,tube,box,frame,plate,wire,neon,metal,strip,arc}=f
 bone(2)
 // Collar rides on the chest, independently of the helmet's aim.
 loft([[.134,.156,.129,.025],[.17,.176,.14,.022],[.21,.157,.126,.024],[.235,.137,.112,.02]],black,18,.82)
 loft([[.174,.176,.141,.022],[.185,.173,.14,.024],[.19,.169,.139,.024]],c.armor,18,.82)
 loft([[.189,.168,.139,.024],[.192,.166,.139,.025]],c.red,18,.82)
 for(const s of sides){
   frame([s*.127,.155,-.011],Q(.18,s*.38,-s*.165),()=>{
     plate([[-.047,-.048],[-.049,.043],[.007,.079],[.075,.071],[.088,-.054]],.037,.173,c.armor,.009,black,steel)
     box(0,.042,.13,.079,.014,.008,c.red,.006)
   })
   // Breastplate returns wrap the armholes. A stamped shoulder load bar
   // seats each detachable plate against its base and leaves a torn socket.
   frame([s*.144,.062,.105],Q(-.15,s*.614,-s*.162),()=>{
     box(0,.018,.016,.113,.186,.067,iron,.024,.008,steel)
     for(let j=0;j<3;j++)box(0,.043-j*.027,.051,.088,.017,.011,j===0?c.red:navy,.004,.002,c.edge)
     box(0,-.039,.063,.081,.015,.009,c.ink,.002)
   })
   tube([s*.117,.117,.038],[s*.24,.105,.013],.064,.07,black,12)
   tube([s*.196,.117,.032],[s*.212,.119,.029],.077,.077,steel,12)
 }
 bone(25)
 frame([0,.044,.174],Q(-.167),()=>{
   plate([[-.132,.062],[-.108,.116],[-.046,.121],[0,.105],[.046,.121],[.108,.116],[.132,.062],[.099,-.071],[0,-.117],[-.099,-.071]],0,.066,navy,.009,black,steel)
   for(const s of sides){
     frame([s*.068,.051,.046],Q(0,s*.171,s*.176),()=>{
       box(0,0,0,.119,.082,.028,c.armor,.014,.005,steel)
       box(0,.027,.016,.093,.009,.005,c.brass,.004)
       for(let j=0;j<3;j++)box(-.024+j*.025,.006,.017,.019,.008,.004,c.ink,.002)
     })
   }
   plate([[-.059,.044],[0,.075],[.059,.044],[.058,-.035],[0,-.081],[-.058,-.035]],.06,.021,c.gum,.003,c.ink,steel)
   stamp(0,.003,.073,.041)
   for(const s of sides)wire([[s*.013,-.079,.07],[s*.065,-.053,.068],[s*.101,-.019,.053]],.005,c.coral)
 })
 // Sliding abdomen scales leave the hips free to run and turn.
 bone(1)
 for(let i=0;i<3;i++){
   const z=.183-.011*i
   frame([0,.054-i*.052,z],Q(-.11),()=>{
     plate([[-.147,.028],[-.062,.047],[.062,.047],[.147,.028],[.122,-.024],[0,-.042],[-.122,-.024]],0,.036,i===2?c.rubber:navy,.005,black,c.slate)
     box(0,.008,.02,.172,.013,.009,black,.002)
     for(const s of sides)box(s*.095,.011,.022,.018,.022,.008,c.steel,.003)
   })
 }
 bone(0)
 loft([[-.036,.181,.159,.011],[-.021,.193,.17,.014],[.042,.192,.17,.014],[.058,.182,.166,.015]],black,20,.792)
 for(const side of sides){
   frame([side*.099,.012,-.145],Q(0,Math.PI-side*.337,.017),()=>{
     box(0,0,0,.122,.091,.053,iron,.011,.003,steel)
     box(0,.014,.029,.104,.046,.012,navy,.007,.002,c.edge)
     box(.01,-.002,.036,.019,.045,.008,c.gum)
     box(.01,-.017,.042,.022,.013,.004,steel)
   })
 }
 frame([0,.037,.177],Q(),()=>{
   box(0,0,0,.281,.084,.05,black,.019,.007,c.edge)
   box(0,.002,.03,.135,.069,.016,steel,.015,.005,c.silver)
   box(0,.002,.04,.102,.049,.009,c.gum,.007)
   for(let i=0;i<3;i++)box(-.022+i*.022,.004,.047,.011,.026,.007,c.red)
 })
 // Independent paired capacitor banks with bevelled end seals and bus
 // bars. The cable arcs run into the back harness, not through the elbows.
 bone(2)
 for(const s of sides){
   frame([s*.181,.071,-.212],Q(-.228,0,-s*.282),()=>{
      tube([0,-.194,0],[0,.161,0],.074,.073,c.gum,16)
      tube([0,-.174,0],[0,.154,0],.072,.072,iron,16)
      for(const y of [-.177,-.155,.121,.148]){
        tube([0,y,0],[0,y+.014,0],.078,.078,steel,16)
      }
      for(const h of [-1,1]){
        tube([0,h*.167,0],[0,h*.194,0],.068,.061,navy,16)
        tube([0,h*.192,0],[0,h*.198,0],.054,.054,c.red,16)
        tube([0,h*.198,0],[0,h*.204,0],.038,.038,c.gum,12)
      }
      for(let j=0;j<8;j++)frame([0,0,0],Q(0,j*pi/4),()=>{
         box(0,-.015,.071,.036,.268,.015,c.armor,.004,.003,c.edge)
         box(0,.006,.08,.019,.157,.007,c.ink,.005)
         neon(()=>box(0,.006,.085,.008,.127,.004,j%3?c.red:c.amber,.002))
         for(const h of [-1,1])box(0,.102*h,.08,.028,.012,.006,c.brass)
      })
   })
   wire([[s*.193,-.099,-.164],[s*.176,-.181,-.194],[s*.118,-.208,-.166],[s*.075,-.125,-.143]],.017,black,8)
   wire([[s*.177,-.099,-.146],[s*.151,-.162,-.17],[s*.119,-.176,-.163],[s*.077,-.136,-.143]],.009,c.red,8)
 }
 // Enlarged pauldron caps provide the boss silhouette on the skyline.
 // They leave on the same physics sockets as the two shoulder hit zones.
 for(let j=0;j<2;j++){
   const s=sides[j]
   bone(21+j)
   frame([s*.087,-.038,.001],Q(.051,0,-s*.13),()=>{
      loft([[-.07,.086,.085],[-.053,.106,.105],[-.008,.116,.117],[.046,.119,.119],[.073,.089,.091]],black,14,.818)
      loft([[-.036,.113,.116],[-.017,.119,.122]],iron,14,.818)
      for(const sign of sides)frame([s*.028,-.042,sign*.087],Q(.09,0,s*.31),()=>{
        box(0,0,0,.117,.09,.051,iron,.019,.004,steel)
        box(0,0,.026,.079,.049,.009,black,.009,.003,navy)
        for(const u of sides)tube([u*.021,0,.026],[u*.021,0,.035],.011,.01,steel,6)
      })
   })
   frame([s*.095,.046,-.01],Q(.016,0,-s*.281),()=>{
     loft([[-.052,.135,.145],[.012,.14,.162],[.059,.117,.132],[.087,.084,.098],[.107,.057,.065]],navy,12,.712)
     loft([[.047,.129,.146],[.064,.121,.138],[.066,.118,.132]],steel,12,.712)
     frame([0,.019,.132],Q(.25,0,.004),()=>{
       plate([[-.132,-.05],[-.099,.053],[.051,.065],[.124,.031],[.119,-.049],[.016,-.077]],.003,.045,iron,.007,black,steel)
       box(0,.006,.028,.164,.063,.017,c.gum,.013)
       for(let n=0;n<3;n++)box(0,.024-n*.019,.04,.131-n*.011,.011,.006,n===0?c.brass:c.red,.002)
     })
     frame([s*.131,0,0],Q(0,s*1.571),()=>{
       plate([[-.148,-.043],[-.087,.065],[.036,.081],[.136,.018],[.122,-.094],[.002,-.153],[-.114,-.106]],0,.051,navy,.009,black,steel)
       plate([[-.117,-.013],[-.063,.051],[.028,.061],[.116,.014],[.095,-.079],[.008,-.131],[-.077,-.087]],.026,.021,c.shade,.004,black,c.red)
       stamp(0,-.027,.039,.063)
       for(let n=0;n<3;n++)box(-.021+.021*n,.045,.038,.014,.009,.003,c.brass)
     })
   })
 }
 bone(20)
 neon(()=>{
   for(const s of sides){
     box(s*.083,.116,.228,.043,.007,.006,c.gold)
     for(let i=0;i<4;i++)box(s*.08,.028-i*.018,.22,.042,.009,.005,ember)
   }
 })
}
function greaves(f){
 const {bone,loft,tube,box,plate,frame,metal,wire}=f
 for(let j=0;j<2;j++){
   const s=sides[j],leg=10+j*3
   bone(leg)
   // Thigh holster and four textile loops, around the actual fitted cargo.
   for(const y of [-.167,-.262]){
      const r=y<-.2?.094:.101
      loft([[y-.019,r,r+.014,.003,s*.004],[y+.02,r+.001,r+.015,.003,s*.004]],black,14,.84)
      frame([s*r,y,.025],Q(0,s*1.48),()=>box(0,0,0,.067,.044,.018,steel,.004,.002))
   }
   frame([s*.098,-.222,.029],Q(.084,s*1.25),()=>{
      box(0,0,0,.113,.181,.052,c.night,.014,.004,c.slate)
      box(0,-.016,.029,.09,.128,.016,navy,.014,.002,c.slate)
      box(0,.042,.03,.111,.042,.029,black,.006)
      box(0,.033,.052,.024,.054,.007,steel,.003)
      for(let i=0;i<3;i++)box(-.02+.02*i,-.046,.041,.009,.024,.006,i===2?c.red:c.edge)
   })
   bone(leg+1)
   const dx=s*.02
   for(const y of [-.092,-.326]){
      loft([[y-.018,.08,.102,-.035,dx],[y+.018,.08,.102,-.035,dx]],black,16,.825)
   }
   frame([dx,-.021,.089],Q(.063),()=>{
     plate([[-.083,.034],[-.051,.09],[.023,.093],[.075,.055],[.084,-.007],[.044,-.091],[-.047,-.086]],0,.065,iron,.009,black,steel)
     plate([[-.063,.031],[-.037,.071],[.023,.073],[.065,.027],[.035,-.064],[-.032,-.061]],.036,.021,c.armor,.005,black,steel)
     box(0,.038,.047,.065,.019,.007,c.ink,.005)
     box(0,.037,.052,.044,.008,.003,c.coral)
     for(const d of sides)tube([d*.054,.014,.042],[d*.054,.014,.049],.008,.007,c.silver,6)
   })
   frame([dx,-.248,.039],Q(.173,0,-s*.044),()=>{
     plate([[-.079,.135],[-.037,.173],[.055,.156],[.077,.092],[.059,-.131],[.008,-.16],[-.046,-.102]],0,.046,navy,.007,black,steel)
     plate([[-.044,.093],[0,.119],[.051,.101],[.032,-.09],[.006,-.13],[-.029,-.082]],.026,.017,iron,.004,black,c.edge)
     box(0,.059,.039,.016,.081,.009,c.carbon,.004)
     box(0,.07,.045,.006,.039,.003,c.red)
     for(let n=0;n<3;n++)box(0,-.029-.013*n,.036,.039,.006,.006,c.slate)
   })
   // Boot armour is split at the player's original toe articulation,
   // preserving the shoe and ankle contact patch under the overlays.
   bone(leg+2)
   frame([s*.004,0,.006],Q(),()=>{
     loft([[-.085,.074,.098,.008],[-.048,.08,.108,.006],[.022,.073,.112,.012],[.063,.064,.087,-.006],[.096,.064,.07,-.005]],c.carbon,16,.68)
     loft([[.054,.068,.092,-.006],[.087,.07,.086,-.007],[.094,.066,.079,-.007],[.127,.064,.069,-.007],[.138,.06,.066,-.008]],iron,16,.655)
     loft([[.102,.068,.076,-.007],[.111,.069,.075,-.007]],black,16,.69)
     box(0,.007,.112,.093,.087,.046,black,.011,.003,navy)
     frame([0,.026,.118],Q(-.381),()=>{
       for(let n=0;n<3;n++){
         box(0,.024-n*.026,.019,.119,.02,.023,n===1?c.slate:iron,.004,.002,steel)
         for(const d of sides)box(d*.043,.024-n*.026,.032,.014,.013,.004,steel,.003)
       }
     })
     frame([s*.073,.006,0],Q(0,s*1.571),()=>{
       tube([0,0,-.015],[0,0,.013],.045,.043,steel,10)
       tube([0,0,.013],[0,0,.018],.036,.035,black,10)
       tube([0,0,.018],[0,0,.02],.021,.021,c.red,10)
       tube([0,0,.02],[0,0,.023],.014,.012,c.armor,6)
     })
   })
   bone(bones.length+j)
   frame([s*.008,0,.006],Q(),()=>{
      loft([[-.028,.077,.093,.002],[-.014,.08,.096,.004],[.017,.076,.095,.002],[.043,.068,.073,-.012],[.062,.059,.057,-.019]],iron,14,.727)
      loft([[-.034,.078,.095,.003],[-.016,.081,.097,.004]],black,14,.712)
      for(const h of sides)frame([h*.073,.001,-.014],Q(0,h*1.571,-.014),()=>{
        box(0,.006,0,.09,.047,.012,iron,.008,.002,steel)
        for(let k=0;k<3;k++)box(-.019+.019*k,.005,.009,.009,.019,.004,k===1?c.red:steel)
      })
      plate([[-.067,-.011],[-.059,.014],[.053,.019],[.066,-.011]],.093,.016,c.armor,.002,c.ink,c.edge)
      box(0,.004,.103,.066,.009,.005,c.red,.003)
   })
 }
}

function exoframe(f,stamp){
 const {bone,loft,box,plate,tube,frame,wire,neon}=f
 // Segmented flank cradle, anchored at the lower spine so that the
 // breastplate stays independently mobile in a turn or struck reaction.
 bone(1)
 loft([[-.111,.188,.161,.012],[-.068,.203,.169,.013],[.04,.219,.168,.019],[.077,.195,.146,.012]],iron,18,.814)
 for(const s of sides){
   frame([s*.171,-.016,-.036],Q(0,s*1.286,-s*.055),()=>{
     plate([[-.116,-.108],[-.127,.09],[-.058,.157],[.095,.124],[.111,.066],[.077,-.082]],0,.088,black,.009,iron,steel)
     for(let i=0;i<3;i++)box(0,.073-i*.052,.048,.196,.046,.022,i===0?navy:iron,.009,.003,steel)
     box(0,-.074,.055,.14,.022,.012,c.red,.003)
     for(let j=-1;j<=1;j++)box(j*.029,.073,.062,.022,.018,.006,c.ink)
   })
   wire([[s*.117,.086,.141],[s*.196,.071,.116],[s*.21,.034,.043],[s*.182,-.032,-.032]],.019,black,9)
 }
 bone(0)
 for(const s of sides){
   frame([s*.17,-.028,.076],Q(.11,s*.859,s*.106),()=>{
     box(0,0,0,.143,.158,.061,iron,.026,.005,steel)
     box(0,-.006,.035,.119,.116,.018,navy,.018,.003,c.edge)
     box(0,.029,.045,.092,.018,.006,black,.002)
     for(let j=0;j<3;j++)box(-.017+.016*j,.029,.05,.008,.01,.003,j?c.brass:c.red)
     box(0,-.035,.046,.086,.03,.009,black,.004)
     box(0,-.034,.052,.044,.017,.007,c.slate,.002)
   })
 }
 for(let j=0;j<2;j++){
    const s=sides[j],arm=4+j*3,leg=10+j*3
    bone(arm)
    // Upper sleeve liner and dual yoke rails stay visible after the
    // shoulder breaks away, exposing the socket instead of an empty gap.
    frame([s*.033,-.051,0],Q(.047,0,s*.314),()=>{
      loft([[-.09,.087,.093],[-.063,.094,.099],[-.031,.105,.11],[.029,.126,.117],[.078,.103,.091]],iron,16,.814)
      for(const sign of sides){
        tube([s*.071,.037,sign*.064],[s*.067,-.071,sign*.043],.023,.018,black,8)
        tube([s*.071,.021,sign*.064],[s*.069,-.047,sign*.049],.024,.02,steel,8)
      }
      frame([s*.084,-.043,0],Q(0,s*1.57),()=>{
        tube([0,0,-.01],[0,0,.019],.051,.046,black,12)
        tube([0,0,.019],[0,0,.024],.037,.034,c.slate,10)
        tube([0,0,.024],[0,0,.026],.017,.016,c.red,8)
      })
    })
    bone(arm+1)
    // The forearm takes the load through a broad bracer and a short
    // wrist ring. All knuckles still articulate on the city hand.
    frame([s*.041,-.128,.013],Q(-.103,0,s*.32),()=>{
       loft([[-.115,.051,.053],[-.094,.066,.06],[-.051,.079,.071],[.041,.088,.087],[.082,.076,.07]],iron,14,.812)
       for(const y of [-.1,.052]){
         const r=y<0?.063:.087
         loft([[y-.014,r,r],[y+.013,r+.005,r+.002]],black,14,.797)
         loft([[y+.006,r+.005,r+.003],[y+.013,r+.006,r+.004]],steel,14,.795)
       }
       frame([s*.071,-.017,.009],Q(0,s*1.55,-s*.164),()=>{
         plate([[-.047,-.067],[-.062,.031],[-.028,.089],[.034,.078],[.054,.027],[.039,-.07]],0,.029,navy,.005,black,c.slate)
         stamp(0,.013,.016,.031)
         box(0,-.039,.018,.056,.012,.009,black,.002)
         neon(()=>box(0,-.039,.024,.044,.004,.004,c.coral))
       })
    })
    bone(leg)
    frame([s*.012,-.175,.008],Q(.057,-s*.009,s*.009),()=>{
       loft([[-.124,.087,.094],[-.095,.107,.102],[.076,.114,.116],[.122,.096,.101]],iron,16,.832)
       frame([0,.003,.092],Q(-.06,s*.138),()=>{
          plate([[-.089,-.057],[-.097,.085],[-.056,.123],[.067,.116],[.102,.069],[.071,-.095],[.017,-.119],[-.044,-.094]],0,.052,navy,.007,black,steel)
          plate([[-.071,-.04],[-.074,.075],[.065,.07],[.061,-.044],[.016,-.091]],.027,.023,iron,.004,black,c.slate)
          for(let k=0;k<3;k++){
            box(0,.039-k*.018,.041,.089,.01,.006,black,.003)
            box(0,.04-k*.018,.044,.069,.003,.004,k?c.edge:c.red)
          }
          for(const d of sides)tube([d*.063,.088,.025],[d*.063,.088,.03],.008,.008,c.steel,8)
       })
    })
    bone(leg+1)
    frame([s*.02,-.205,-.032],Q(.089,0,s*.039),()=>{
      loft([[-.177,.066,.083],[-.148,.079,.091],[.017,.093,.101],[.092,.095,.103],[.137,.079,.091]],iron,16,.864)
      frame([0,-.017,-.087],Q(0,Math.PI),()=>{
        box(0,0,0,.107,.229,.03,navy,.017,.004,c.slate)
        for(let k=0;k<3;k++)box(0,.041-.028*k,.017,.087,.018,.009,k===2?c.red:steel,.004)
      })
      for(const d of sides)frame([d*.084,-.014,0],Q(0,d*1.57),()=>{
        box(0,0,0,.085,.217,.028,iron,.012,.003,steel)
        box(0,.022,.015,.021,.114,.007,black,.004)
        box(0,.039,.021,.009,.054,.005,c.slate)
      })
    })
 }
}
