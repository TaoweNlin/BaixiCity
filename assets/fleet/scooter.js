import {Batch,K,hp,pi,tau} from './surface.js';
import {s2Controls,s2Display,s2WindShield} from './cockpit/s2.js';
import {fender} from './axles.js';
import {seq,mix,cubic,mirrorPod,projectorUnit,lampAnchor,lightCassette} from './detail.js';
const {paint,accent,black,dark,slate,metal,rim,chrome,milk,front,marker,stop,turnL,turnR,rubber,warm,teal}=K;
export function scooter(b,glass,handle,variant){
 const far=b.far,frontFork=far?b:new Batch(false,false,b.detail);
 // Separate battery and saddle shells. Keep the rear tyre out of the battery
 // volume, and leave the volume forward of the saddle free for the knees.
 b.loft([[-.68,.123,.616,.71],[-.487,.166,.505,.722],[-.357,.167,.265,.711,.044],[-.18,.155,.193,.662,.042],[.025,.112,.211,.557,.043],[.111,.089,.255,.4]],slate,2);
 b.loft([[-.799,.093,.609,.68],[-.66,.16,.584,.741],[-.51,.179,.515,.737,.064],[-.26,.182,.453,.702],[-.09,.141,.531,.687],[.023,.109,.573,.675]],paint,2);
 if(!far)saddle(b);
 else b.loft([[-.663,.135,.72,.776,.022],[-.484,.165,.709,.801,.047],[-.31,.169,.70,.789,.042],[-.226,.158,.68,.772,.047],[-.13,.147,.673,.766,.04],[.012,.121,.652,.731,.031],[.068,.09,.629,.69,.019]],rubber,2);
 b.loft([[-.343,.09,.18,.255],[-.266,.15,.136,.324],[-.028,.139,.132,.337],[.099,.103,.129,.273],[.271,.128,.147,.312],[.377,.119,.203,.395],[.429,.113,.258,.529]],dark);
 // Fork crown and sculpted, forward pitched headlight surround.
 b.loft([[.304,.13,.205,.448,.039],[.352,.174,.259,.672,.048],[.406,.18,.325,.777,.048],[.493,.169,.543,.851,.046],[.562,.145,.637,.854,.032],[.632,.118,.675,.808,.032]],paint,2);
 b.loft([[.297,.107,.389,.689],[.351,.154,.46,.728],[.423,.133,.576,.753]],dark);
 b.loft([[.355,.096,.696,.76],[.427,.157,.714,.861],[.543,.141,.754,.903],[.611,.109,.787,.855]],milk);
 b.rod([0,.676,.454],[0,1.034,.48],.028,metal,10);
 if(!far){
  headlights(b,glass)
  lightCassette(b,glass,(u,v,d)=>[(u-.5)*.207,.616+.072*v,-.804-d+.012*(2*u-1)**2],{small:true,rows:3})
 }else{
 b.box(0,.646,-.801,.218,.094,.049,black,.019);
 b.box(0,.657,-.829,.188,.037,.012,stop);
 b.box(0,.743,.629,.225,.115,.025,black,.012);
 b.box(0,.751,.648,.182,.042,.014,front,.005);
 b.box(0,.705,.646,.099,.016,.012,marker);
 }
 if(far)handle.box(0,1.06,.452,.238,.109,.076,dark,.022,[.774,0,0]);
 else s2Display(handle)
 for(const s of [-1,1]){
  const X=x=>x*s,t=s===1?turnL:turnR;
  b.box(X(.164),.191,.111,.124,.054,.352,slate,.02);
  b.box(X(.164),.218,.111,.108,.012,.324,rubber);
  b.box(X(.222),.193,.094,.015,.02,.296,accent);
  b.rod([X(.100),.297,-.712],[X(.100),.308,-.16],.044,dark);
  b.rod([X(.102),.291,-.683],[X(.102),.619,-.503],.019,chrome);
  b.box(X(.090),.614,-.823,.048,.024,.019,t);
  frontFork.rod([X(.088),.294,.694],[X(.088),.889,.455],.019,chrome);
  frontFork.rod([X(.088),.298,.692],[X(.088),.524,.601],.03,dark);
  handle.wire([[0,1.002,.453],[X(.156),1.017,.445],[X(.209),1.048,.437],[X(.389),1.047,.413]],.015,metal);
  handle.rod([X(.265),1.047,.43],[X(.393),1.047,.411],.018,rubber,10);
  handle.rod([X(.24),1.047,.431],[X(.206),1.154,.476],.0075,metal);
  if(far)handle.box(X(.242),1.165,.478,.123,.059,.032,slate,.014,[.11,-s*.39,-s*.08])
  else mirrorPod(handle,s,[X(.209),1.137,.471],[X(.242),1.157,.479],{paint:K.graphite,scale:.531,sport:true})
  handle.box(X(.184),1.031,.455,.049,.024,.017,t);
  if(far){
   b.flank(X(.139),X(.184),[[.584,-.588],[.624,-.643],[.68,-.554],[.68,-.306],[.604,-.155],[.535,-.321],[.532,-.478]],dark)
   b.sideSign('cycle',X(.1856),.61,-.409,.219,.072)
   b.box(X(.176),.497,-.346,.032,.052,.251,accent)
   continue
  }
  // Tapered side shells occlude the battery mounts and the rear swingarm.
  b.flank(X(.113),X(.183),[[.335,-.36],[.252,-.276],[.248,-.116],[.286,-.056],[.421,-.083],[.518,-.206],[.561,-.368]],black);
  b.flank(X(.163),X(.193),[[.471,-.39],[.432,-.295],[.458,-.206],[.543,-.152],[.621,-.164],[.532,-.307],[.512,-.524]],accent);
  b.flank(X(.139),X(.184),[[.584,-.588],[.624,-.643],[.68,-.554],[.68,-.306],[.604,-.155],[.535,-.321],[.532,-.478]],dark);
  b.sideSign('cycle',X(.1856),.61,-.409,.219,.072);
  b.flank(X(.186),X(.194),[[.489,-.374],[.462,-.281],[.472,-.246],[.502,-.278],[.499,-.432]],dark);
  for(let j=0;j<3;j++)b.rod([X(.194),.481+j*.013,-.256+j*.019],[X(.198),.487+j*.013,-.274+j*.019],.0037,chrome,5);
  for(const [Y,Z] of [[.611,-.556],[.645,-.303],[.496,-.371],[.301,-.280],[.417,-.14]])b.rod([X(.179),Y,Z],[X(.194),Y,Z],.0068,metal,7);
  b.rod([X(.15),.265,-.11],[X(.178),.32,-.052],.014,metal);
  b.rod([X(.148),.286,-.101],[X(.156),.251,-.236],.009,slate);
  b.sideSign('battery',X(.186),.356,-.225,.164,.054);
  b.flank(X(.092),X(.116),[[.286,-.691],[.263,-.576],[.29,-.409],[.376,-.308],[.38,-.42],[.332,-.688]],metal);
  b.rod([X(.081),.303,-.686],[X(.124),.303,-.686],.066,slate,15);
  b.rod([X(.123),.303,-.686],[X(.132),.303,-.686],.023,chrome,8);
  frontFork.rod([X(.109),.294,.692],[X(.125),.294,.692],.023,metal,8);
  b.box(X(.091),.344,.596,.047,.077,.054,accent,.01,[.27,0,0]);
  b.box(X(.086),.348,-.779,.035,.072,.047,metal,.01);
  // Helical rear springs, sheathed fork links and brake plumbing.
  const coil=[],windings=b.high?113:37;
  for(let i=0;i<=windings;i++){
   const f=i/windings;
   coil.push([X(.107+.028*Math.cos(f*tau*6)),.371+.19*f,-.644+.102*f+.027*Math.sin(f*tau*6)])
  }
  b.wire(coil,.0065,accent,b.high?9:5);
  b.rod([X(.103),.342,-.653],[X(.103),.386,-.633],.031,black);
  b.rod([X(.104),.552,-.54],[X(.104),.598,-.515],.032,black);
  b.rod([X(.088),.513,.605],[X(.088),.544,.592],.035,accent);
  b.rod([X(.088),.568,.58],[X(.088),.876,.449],.023,slate);
  b.wire([[X(.091),.328,.59],[X(.099),.395,.562],[X(.092),.534,.521],[X(.078),.646,.491],[X(.052),.928,.461]],.005,dark);
  b.wire([[X(.105),.671,-.683],[X(.110),.611,-.711],[X(.103),.49,-.9],[X(.05),.394,-.96]],.011,slate);
  b.wire([[X(.166),.709,-.28],[X(.19),.724,-.49],[X(.17),.734,-.677],[X(.092),.715,-.755]],.014,chrome);
  b.wire([[X(.147),.74,-.113],[X(.165),.752,-.307],[X(.166),.76,-.48],[X(.132),.76,-.642]],.0045,metal,4);
  b.wire([[X(.176),.216,-.006],[X(.154),.264,-.019],[X(.15),.324,-.061]],.012,rim);
  for(let i=0;i<10;i++)b.box(X(.164),.226,.239-.028*i,.073,.003,.006,metal);
  // Recesses in the front fairing and rider-facing knee pads.
  b.flank(X(.139),X(.179),[[.418,.361],[.571,.374],[.706,.427],[.76,.513],[.711,.568],[.625,.551],[.457,.46]],slate);
  b.flank(X(.17),X(.182),[[.501,.417],[.557,.428],[.711,.488],[.682,.526]],accent);
  b.wire([[X(.184),.641,.423],[X(.184),.717,.452],[X(.157),.766,.516]],.006,marker,5);
  b.wire([[X(.13),.689,.593],[X(.125),.753,.617],[X(.134),.819,.558]],.011,milk);

  for(let i=0;i<4;i++)b.box(X(.156),.593-i*.012,.354,.04,.004,.018,black,0,[.016,s*.47,0]);
  b.wire([[X(.034),.764,.39],[X(.044),.818,.399],[X(.016),.851,.453]],.006,rubber);
  handle.wire([[X(.016),.851,.453],[X(.101),.906,.415],[X(.124),.982,.414],[X(.168),1.024,.442]],.006,rubber);
  handle.rod([X(.201),1.047,.444],[X(.262),1.047,.43],.028,dark,9);
  handle.rod([X(.259),1.047,.429],[X(.271),1.047,.428],.022,accent,10);
  handle.rod([X(.385),1.047,.412],[X(.395),1.047,.410],.02,metal,10);
  handle.wire(seq(b.high?21:9,t=>cubic([X(.22),1.042,.448],[X(.245),1.057,.492],[X(.292),1.052,.486],[X(.377),1.036,.47],t)),.0074,chrome,b.high?11:6);
  if(b.high){
   for(let j=0;j<11;j++){
    const x=.274+j*.00982,z=.43-(x-.265)*.149
    handle.rod([X(x),1.047,z],[X(x+.0042),1.047,z-.00063],.01857,K.tread,16)
   }
   handle.rod([X(.232),1.042,.465],[X(.232),1.059,.465],.0095,metal,9)
   for(let j=0;j<5;j++)frontFork.rod([X(.088),.479+j*.005,.618-j*.002],[X(.088),.482+j*.005,.617-j*.002],.031,K.graphite,17)
   b.wire(seq(19,t=>cubic([X(.128),.616,.357],[X(.133),.54,.279],[X(.146),.391,.271],[X(.142),.28,.323],t)),.0091,black,9)
  }
  s2Controls(handle,s)
  handle.rod([X(.228),1.079,.442],[X(.206),1.142,.47],.0097,black);
 }
 if(far){
  b.box(0,.454,-.98,.188,.108,.016,dark)
  b.endSign('private',0,.454,-.991,.178,.093,-1)
  fender(b,0,.692,.294,.327,.081,-.974,.903,paint)
  fender(b,0,-.686,.302,.329,.099,-1.035,1.29,dark)
  if(!variant)b.box(0,.814,-.782,.262,.178,.158,paint)
  b.face([[-.141,.829,.617],[.141,.829,.617],[.109,1.111,.619],[-.109,1.111,.619]],K.smoke)
 }else{

  handle.box(0,.972,.447,.104,.017,.072,metal,.006);
  handle.box(0,.998,.511,.157,.033,.014,marker,.005);
  b.box(0,.454,-.98,.188,.108,.016,dark,.006,[.2,0,0]);
  b.sticker('private',[[.088,.416,-.998],[-.088,.416,-.998],[-.088,.5,-.981],[.088,.5,-.981]]);
  b.loft([[-.848,.093,.686,.706],[-.724,.13,.704,.732],[-.665,.126,.711,.739]],slate);
  for(let j=0;j<3;j++)b.box(0,.732,-.713-.043*j,.194,.008,.017,metal);
  b.rod([0,.955,.466],[0,.838,.469],.036,rubber,12);
  b.rod([0,.867,.466],[0,.885,.466],.042,accent,12);
  b.box(0,.694,.303,.161,.067,.03,slate,.01,[.12,0,0]);
  b.box(0,.694,.284,.101,.027,.007,black);
  b.box(0,.833,.556,.162,.013,.019,accent);
  b.box(0,.803,.628,.124,.011,.017,metal);

  for(const s of [-1,1]){
   b.wire([[s*.082,.809,.527],[s*.108,.91,.594],[s*.096,.934,.593]],.006,dark);
   frontFork.wire([[s*.075,.536,.901],[s*.077,.594,.794],[s*.076,.601,.664]],.004,chrome)
  }
  s2WindShield(b,glass)
  b.rod([-.119,.844,.604],[.119,.844,.604],.006,accent);
  b.rod([-.082,.875,.587],[.082,.875,.587],.006,black);
  b.box(0,.608,-.837,.104,.009,.01,stop);
  frontFork.far=false;
  fender(frontFork,0,.692,.294,.327,.081,-.974,.903,paint);
  fender(b,0,-.686,.302,.329,.099,-1.035,1.29,dark);
  if(!variant){
   b.box(0,.814,-.782,.262,.178,.158,paint,.033);
   b.box(0,.888,-.782,.283,.045,.175,dark,.016);
   b.endSign('arrow',0,.826,-.862,.164,.039,-1);
   b.box(0,.768,-.869,.253,.018,.009,stop)
  }
 }
 return {axles:[{z:-.686,r:.302,w:.14},{z:.692,r:.294,w:.118,front:true}],steering:!far?frontFork.geometry():null}
}

function saddle(b){
 const stations=[[-.673,.067,.729,.753],[-.651,.127,.711,.781],[-.539,.157,.707,.803],
  [-.429,.165,.697,.801],[-.266,.159,.684,.779],[-.135,.148,.673,.766],[-.04,.136,.655,.751],
  [.032,.101,.637,.719],[.068,.054,.642,.678]]
 const shape=[]
 for(let i=0;i<stations.length-1;i++){
  const p=stations[i],q=stations[i+1],a=stations[Math.max(0,i-1)],z=stations[Math.min(stations.length-1,i+2)]
  for(let j=0;j<(b.high?6:3);j++){
   const t=j/(b.high?6:3)
   shape.push(p.map((v,k)=>{
    const u=q[k],h0=(u-a[k])*.43,h1=(z[k]-v)*.43
    return mix(v,u,t*t*(3-2*t))+t*(1-t)*(h0*(1-t)-h1*t)
   }))
  }
 }
 shape.push(stations.at(-1))
 const loop=shape.map(([z,x,y,top])=>seq(b.high?36:16,t=>{
  const a=t*tau,c=Math.cos(a),s=Math.sin(a)
  return [x*Math.sign(c)*Math.abs(c)**.584,mix(y,top,.5+.5*Math.sign(s)*Math.abs(s)**.595),z]
 }))
 b.grid(loop,K.vinyl)
 for(const ring of [loop[0],loop.at(-1)])b.face(ring.slice(0,-1),K.vinyl)
 for(const sign of [-1,1]){
  b.wire(shape.map(([z,x,y,top])=>[sign*x*.96,mix(y,top,.746),z]),.0033,slate,b.high?7:4)
  if(b.high)for(let k=0;k<21;k++){
   const section=f=>{
    const [z,x,y,top]=shape[f]
    return [sign*x*.965,mix(y,top,.713),z]
   }
   const v=section(2*k+2),w=section(2*k+3)
   b.rod(v,w,.00092,metal,4)
  }
 }
}

function headlights(b,g){
 const n=b.high?31:14
 const panel=(u,v,d)=>[u*.118,.74+.06*v+.004*(1-u*u),.632+.017*(1-u*u)-.013*v*v+d]
 const ledge=(t,k,d)=>{
  const q=Math.cos(t*tau),r=Math.sin(t*tau)
  return panel(Math.sign(q)*Math.abs(q)**.586*k,Math.sign(r)*Math.abs(r)**.656*k,d)
 }
 b.grid(seq(n*2,t=>[[1.12,-.026],[1.09,.003],[1.04,.011],[.998,.014],[.938,.011],[.915,.003],[.804,-.004],[0,-.003]].map(([k,d])=>ledge(t,k,d))),K.graphite)
 b.wire(seq(n*2,t=>ledge(t,1.047,.012)),.0034,metal,6)
 b.wire(seq(n,t=>ledge(.527+.441*t,.817,.016)),.0045,K.guide,b.high?8:5)
 b.wire(seq(n,t=>panel(.716*(2*t-1),.812,.016)),.0031,marker,6)
 for(const s of [-1,1]){
  const eye=(u,v,d)=>panel(.397*s+.297*u,.532*v,d)
  projectorUnit(b,g,eye,{back:.0,scale:.673})
  lampAnchor(b,s,eye(0,0,.056))
 }
 g.grid(seq(n*2,t=>seq(b.high?9:5,v=>ledge(t,v,.012+.047*(1-v*v)))),K.cover)
}
