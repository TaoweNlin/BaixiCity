// Garments on the shared dress form. Every fastening is sampled back
// onto its parent panel, including when the wearer bends or sits.
import {V,Q,TAU,pm,blend,ease,ramp,gauss,paintTone,navy,dark,gold,linen,cream,
 woven,ink,metal,leather,resin,stretch,rubber} from './tailor.js'
import {form,patch,strip,line,band} from './form.js'
const c='chest'
function point(q){return [q.x,q.y,q.z]}
function button(b,q,r=.006,cap=gold,rim=0x523133){
 const tilt=Q(-.073,.213*Math.sign(q.x))
 b.oval(q.bone,rim,point(q),[r,r,.0026],tilt,leather,.873,b.size(9,6),4)
 if(b.full)b.oval(q.bone,cap,[q.x,q.y,q.z+.0024],[r*.689,r*.689,.0021],tilt,metal,.88,8,4)
}
function highNeck(b,colour){
 return form(b,[
  [1.366,.088,.071,-.003],[1.392,.076,.072,-.004],[1.427,.065,.064,-.004],
  [1.451,.062,.061,-.004],[1.456,.049,.049,-.004]
 ],{color:colour,material:stretch,node:c,n:b.size(21,13),steps:1,
    shape:q=>{q.y-=.0135*Math.max(0,q.cos)**3}})
}
export function raincoat(parts,g,low){
 const {body:b,trim:t}=parts,p=b.p
 const wool=p.pants,coat=p.coat,shadow=0x926039,chocolate=0x543638,lining=0xf5d9ae
 const neck=highNeck(b,wool)
 const chest=(u,v)=>g.xy((u-.5)*(.007+.146*v),ease(1.189,1.416,v),.0041)
 patch(b,wool,b.size(9,5),b.size(13,6),chest,stretch)
 if(b.full){
    for(const a of [-.53,0,.53]){
       line(t,blend(wool,chocolate,.481),8,u=>neck.fit(a+u*.057,ease(1.411,1.447,u),.00088),.00102,ink)
    }
 }
 const slash=(s,u,v)=>{
    const shoulder=ramp(.772,.988,v)
    const cut=.0125*gauss(v-.846,.043)
    const reach=.016+.049*v+.017*Math.sin(v*Math.PI)+cut-.026*shoulder
    const mid=-.037*(1.-v)+s*(.007+.047*v)
    const x=mid+s*u*reach
    const y=ease(1.139,1.397,v)+u*(.006+.022*gauss(v-.766,.164))
    const lift=.0086+.0073*Math.sin(Math.PI*u)+.004*(s>0?1:0)
    const point=g.xy(x,y,lift)
    point.ink=blend(coat,lining,.277+.23*Math.sin(Math.PI*u))
    return point
 }
 for(const s of pm){
   // The short rain flap spans the shoulder rather than ending at the
   // collar. Front and back flaps share the same dart and sleeve line.
   const rain=(u,v)=>{
      const a=s*ease(.739+.19*v,1.629,u)
      const y=ease(1.243+.012*u,1.378-.004*u,v)
      const q=g.fit(a,y,.0086+.0039*(1.-v))
      q.ink=paintTone(coat,1.038+.048*u)
      return q
   }
   patch(b,coat,b.size(8,4),b.size(8,4),rain,woven,s<0)
   patch(b,coat,b.size(6,3),b.size(19,9),(u,v)=>slash(s,u,v),woven,s<0)
   const pocket=(u,v)=>{
      const a=s*(.557+.411*u)
      const y=.951-.034*u+.037*v
      return g.fit(a,y,.00494+.004*Math.sin(v*Math.PI))
   }
   patch(b,blend(coat,lining,.283),b.size(9,4),3,pocket,woven,s<0)
   for(let j=0;j<(b.full?3:2);j++){
      const y=1.212-.091*j
      const pos=g.xy(s*.058,y,.0137)
      button(b,pos,.0073,0xbd8552,chocolate)
   }
   if(!b.full)continue
   line(t,shadow,14,u=>rain(u,.0),.00142,ink)
   line(t,lining,14,u=>rain(u,.038),.00097,ink)
   line(t,shadow,21,v=>slash(s,.012,v),.00132,ink)
   line(t,lining,21,v=>slash(s,.918,v),.00131,woven)
   line(t,shadow,13,u=>pocket(u,.0),.00108,ink,3)
   line(t,lining,13,u=>pocket(u,.886),.00081,ink,3)
   const side=(u,v)=>g.fit(s*(1.418+.108*u),1.031+.069*v,.00864)
   patch(b,coat,2,3,side,woven,s<0)
   const seam=(z,v)=>g.fit(s*(z+.078*Math.sin(v*4.051)),ease(low+.012,1.307,v),.00112)
   for(const z of [1.14,2.413])line(t,blend(shadow,coat,.487),22,f=>seam(z,f),.00104,ink,3)
 }
 const cape=(u,v)=>{
   const a=1.523+3.237*u
   const drop=.037*Math.sin(u*Math.PI)
   const y=ease(1.249-drop,1.38-.012*Math.sin(Math.PI*u),v)
   return g.fit(a,y,.011+.006*(1.-v))
 }
 patch(b,blend(coat,lining,.147),b.size(17,9),b.size(7,4),cape,woven)
 if(b.full){
   line(t,shadow,22,u=>cape(u,.009),.00138,ink)
   line(t,lining,22,u=>cape(u,.053),.00112,woven)
   line(t,shadow,18,v=>g.fit(3.14159,ease(low+.024,1.227,v),.00146),.00106,woven)
   line(t,shadow,18,v=>g.xy(-.036-.006*Math.sin(v*5.119),ease(low+.004,1.142,v),.00206),.0012,woven)
   line(t,lining,38,u=>g.fit(u*TAU,low+.011,.00131),.0011,woven)
 }
 band(b,g,1.045,1.088,blend(coat,shadow,.381),woven,{lift:.0064,n:b.size(31,16)})
 const clasp=g.xy(.003,1.066,.0148)
 b.box(clasp.bone,gold,point(clasp),[.034,.024,.0047],null,metal,.331,b.size(11,6),5)
 b.box(clasp.bone,shadow,[clasp.x,clasp.y,clasp.z+.0037],[.027,.017,.0046],null,leather,.341,9,4)
 if(b.full){
   b.box(clasp.bone,gold,[clasp.x-.014,clasp.y,clasp.z+.0077],[.017,.0021,.0022],null,metal,.446,7,4)
   const tail=(u,v)=>{
      const y=1.031+.033*v+.017*u
      return g.fit(.292+.573*u,y,.0116+.008*gauss(u-.386,.271))
   }
   patch(b,blend(coat,shadow,.343),9,2,tail,woven)
   for(let i=0;i<3;i++){
      const q=tail(.22+.214*i,.46)
      q.z+=.0014
      t.oval(q.bone,shadow,point(q),[.0026,.0028,.00173],null,leather,1,6,3,0)
   }
 }
 // A tucked silk square has one visible tail over the lighter storm flap.
 const scarf=form(b,[
   [1.37,.068,.066,-.002],[1.382,.083,.075,-.001],
   [1.397,.085,.082,-.003],[1.416,.078,.078,-.003],[1.424,.067,.061,-.003]
 ],{node:c,color:p.accent,n:b.size(23,12),steps:1,material:woven,
   shape:q=>{
      q.y+=.0084*q.sin-.011*gauss(q.x-.029,.039)*Math.max(0,q.cos)
      q.c=paintTone(p.accent,.964+.146*Math.sin(q.a*3.16+q.y*56))
   }})
 b.oval(c,0x891f30,[.044,1.373,.098],[.026,.023,.018],Q(-.21,.486,.216),woven,.742,b.size(11,7),6)
 const silk=(u,v)=>{
   const x=ease(.086,.043,v)+(.047-.017*v)*(u-.5)
   const y=ease(1.263+.036*u,1.38,v)
   const q=g.xy(x,y,.0248+.004*Math.sin(u*5.57))
   q.ink=blend(p.accent,0xdd583f,u*.69)
   return q
 }
 patch(b,p.accent,5,b.size(9,6),silk,woven)
 if(b.full){
   line(t,0xe2ae6d,24,a=>scarf.fit(a*TAU,1.416,.00106),.0016,ink)
   for(const v of [.063,.113])line(t,cream,8,u=>silk(u,v),.00124,ink)
 }
}
export function sailorTop(parts,g,low){
 const {body:b,trim:t}=parts,p=b.p
 const white=0xfff5df,accent=p.accent,marine=blend(navy,p.coat,.544)
 const neck=highNeck(b,marine)
 band(b,neck,1.435,1.44,white,stretch,{n:b.size(24,11),lift:.00191})
 const bib=(u,v)=>{
    const q=g.xy((u-.5)*(.01+.151*v-.037*ramp(.893,1.,v)),1.243+v*.163,.0045)
    q.ink=paintTone(marine,.927+.11*u)
    return q
 }
 patch(b,marine,b.size(9,5),b.size(11,6),bib,stretch)
 // The sailor collar lies over both the blouse and the rear yoke.
 const back=(u,v)=>{
    const a=3.14159+(u-.5)*2.056
    const y=ease(1.198-.018*Math.cos(a),1.399-.013*Math.abs(Math.sin(a)),v)
    const q=g.fit(a,y,.0086+.013*(1.-v))
    q.ink=paintTone(white,.914+.076*u)
    return q
 }
 patch(b,white,b.size(17,8),b.size(11,6),back,woven)
 const wing=(s,u,v)=>{
   const x=s*(.008+.051*v+u*(.013+.074*v))
   const y=1.251+.152*v+.008*u-.045*u*v
   const q=g.xy(x,y,.0126+.0069*Math.sin(Math.PI*u))
   q.ink=blend(white,linen,.32*u)
   return q
 }
 const knotPoint=g.xy(0,1.27,.032)
 b.oval(c,0xf2ad42,point(knotPoint),[.017,.015,.014],Q(-.131),woven,.703,b.size(11,8),5)
 for(const s of pm){
   patch(b,white,b.size(9,5),b.size(13,7),(u,v)=>wing(s,u,v),woven,s<0)
   const tail=(u,v)=>{
     const x=s*(.007+.018*u+.051*(1.-v)+.006*s*v)
     const y=ease(1.176+u*.023+s*.019,1.272,v)
     const q=g.xy(x,y,.022+.006*Math.sin(u*Math.PI))
     q.ink=paintTone(accent,.946+.136*u)
     return q
   }
   patch(b,accent,4,b.size(8,5),tail,woven,s<0)
   if(!b.full)continue
   line(t,blend(white,marine,.341),12,v=>wing(s,.0,v),.00113,woven)
   for(const u of [.729,.883])line(t,marine,15,v=>wing(s,u,.02+.97*v),.00248,woven)
   line(t,white,6,f=>tail(f,.096),.00129,woven)
   line(t,marine,14,v=>back(s>0?.026:.974,v),.00262,woven)
   line(t,marine,14,v=>back(s>0?.071:.929,v),.00173,woven)
   line(t,marine,16,f=>g.fit(s*(.741+.029*Math.sin(f*3.712)),ease(1.011,1.289,f),.0017),.00121,woven)
 }
 band(b,g,low+.001,low+.041,marine,stretch,{lift:.0034})
 if(b.full){
    for(const a of [.067,.113])line(t,marine,21,u=>back(u,a),.00231,woven)
    for(const h of [.011,.026])line(t,white,36,u=>g.fit(u*TAU,low+h,.00473),.00139,woven)
    const badge=back(.5,.494)
    const a=(x,y)=>[badge.x+x,badge.y+y,badge.z-.006]
    b.box(badge.bone,accent,a(0,0),[.011,.011,.0026],Q(.06,0,.785),metal,.271,8,4)
    for(const s of pm)t.line(badge.bone,p.coat,[a(.024*s,-.008),a(.042*s,.007),a(.049*s,.004)],.00208,ink)
 }
}
export function campShirt(parts,g,low){
 const {body:b,trim:t}=parts,p=b.p
 const paper=0xe7e4cd,pine=p.coat,thread=0x96b7a0
 const fold=blend(pine,navy,.376)
 form(b,[
    [1.372,.097,.083,-.001],[1.391,.081,.074,-.001],
    [1.419,.067,.062,-.002],[1.431,.062,.058,-.003]
 ],{node:c,material:stretch,color:paper,n:b.size(21,11),steps:1,
    shape:q=>{q.y-=.026*Math.max(0,q.cos)**3}})
 const shirt=(u,v)=>{
   const width=.078+.014*Math.cos(v*TAU)-.013*v-.029*ramp(.821,1.,v)
   const x=(u-.5)*2*width
   const y=ease(low+.026,1.379+.017*(2*u-1)**2,v)
   const q=g.xy(x,y,.005)
   q.ink=paintTone(paper,.969+.068*Math.cos(6.2*u+.44*v))
   return q
 }
 patch(b,paper,b.size(13,6),b.size(25,12),shirt,stretch)
 patch(b,fold,b.size(13,6),2,(u,v)=>{
   const q=shirt(u,.968+.032*v)
   q.ink=fold;q.z+=.00206;return q
 },stretch)
 const tape=(s,u,v)=>{
   const x=s*(.071+.014*Math.cos(TAU*v)-.013*v+.026*u)
   const y=ease(low+.018,1.386,v)
   const q=g.xy(x,y,.009+.0067*Math.sin(Math.PI*u))
   q.ink=blend(fold,pine,u*.859)
   return q
 }
 for(const s of pm){
    patch(b,fold,4,b.size(22,9),(u,v)=>tape(s,u,v),woven,s<0)
    const chest=(u,v)=>{
       const x=s*(.041+.047*u+.049*(1.-v)+.013*u*v)
       const y=ease(1.293+.051*u,1.403-.016*u,v)
       const q=g.xy(x,y,.0163+.007*Math.sin(Math.PI*u))
       q.ink=blend(pine,thread,.146*u+.227*v)
       return q
    }
    patch(b,pine,5,b.size(9,5),chest,woven,s<0)
    const pocket=(u,v)=>{
       const a=s*ease(.539,1.116,u)
       const y=ease(1.159+.017*Math.abs(2*u-1),1.268,v)
       return g.fit(a,y,.008+.006*Math.sin(u*Math.PI))
    }
    patch(b,blend(pine,fold,.222),b.size(7,4),b.size(6,3),pocket,woven,s<0)
    const flap=(u,v)=>{
       const q=pocket(u,.778+.28*v)
       q.z+=.0062
       q.x+=s*.004
       return q
    }
    patch(b,blend(pine,thread,.114),b.size(7,4),2,flap,woven,s<0)
    if(!b.full)continue
    line(t,thread,12,u=>flap(u,.052),.00099,ink,3)
    line(t,thread,14,t=>chest(.924,t),.00102,woven)
    line(t,thread,12,u=>chest(u,.041),.00103,woven)
    line(t,thread,18,v=>tape(s,.823,v),.00086,woven)
    line(t,fold,18,v=>tape(s,.136,v),.00146,ink)
    button(b,flap(.537,.273),.00553,0xa98e60,navy)
    if(s>0){
       const patchPos=pocket(.284,.936)
       patchPos.z+=.0086
       b.box(patchPos.bone,0xd78a3f,point(patchPos),[.004,.031,.004],Q(-.091,.463),leather,.547,8,4)
       t.box(patchPos.bone,0xedd98f,[patchPos.x,patchPos.y+.022,patchPos.z+.006],[.004,.007,.003],Q(.05,.364),metal,.434,7,3)
    }
 }
 if(!b.full)return
 for(let i=0;i<4;i++)button(b,tape(-1,.46,.069+i*.203),.00588,0xb79b6a,0x1c342f)
 // The sun and breakwater are stitched through the flexible undershirt.
 const label=(x,y)=>{
   const q=g.xy(x,1.242+y,.0077)
   return q
 }
 const sun=label(.007,.034)
 t.oval(sun.bone,0xef9d48,point(sun),[.023,.023,.001],Q(.162),ink,1,14,6,0)
 for(let i=0;i<4;i++){
   line(t,i===0?navy:fold,16,u=>{
       const q=label((u-.5)*(.107-i*.016),.019-.0113*i+.007*Math.sin(7.9*u+.421*i))
       q.z+=.0031
       return q
   },.0034-.00026*i,ink)
 }
 for(const s of pm){
    line(t,thread,17,v=>g.fit(s*2.46,ease(low+.011,1.31,v),.00113),.00093,woven)
 }
 line(t,fold,22,u=>g.fit(ease(1.474,4.808,u),1.311-.021*Math.sin(u*Math.PI),.00227),.00187,woven)
}


// Short-sleeved technical jersey. The two side panels taper above the
// belt to free the waist. The fastening follows the sternum through turns.
export function training({body:b,trim:t},g,low){
 const p=b.p,mesh=blend(p.coat,navy,.622)
 const neck=form(b,[
   [1.372,.09,.074,-.003],[1.391,.084,.07,-.004],
   [1.413,.064,.063,-.003],[1.426,.059,.054,-.004]
 ],{node:c,color:mesh,material:stretch,n:b.size(21,13),steps:1,
   shape:q=>{q.y-=.028*Math.max(0,q.cos)**3}})
 const section=(u,v)=>{
    const angle=(u-.5)*2.612
    const y=1.254+.018*v+.061*Math.abs(Math.sin(angle))**1.55
    return g.fit(angle,y,.00361)
 }
 patch(b,p.accent,b.size(24,12),2,section,stretch)
 const seam=(u,v)=>{
   const x=(u-.5)*.013
   const y=1.219+.167*v
   return g.xy(x,y,.00727)
 }
 patch(b,mesh,2,b.size(14,7),seam,stretch)
 const pull=seam(.5,.773)
 b.box(c,0x7b8490,point(pull),[.0047,.0112,.0024],Q(-.087),metal,.537,7,4)
 for(const s of pm){
    const inset=(u,v)=>{
       const a=s*(.928+.361*v+.126*Math.sin(v*Math.PI)+.947*u)
       const y=ease(low+.016,1.361,v)
       return g.fit(a,y,.00194)
    }
    patch(b,mesh,b.size(8,4),b.size(14,7),inset,stretch,s<0)
    if(b.full){
       line(t,p.accent,17,v=>inset(.019,v),.00173,ink)
       line(t,blend(p.accent,navy,.328),17,v=>inset(.979,v),.00134,woven)
       line(t,blend(mesh,navy,.438),13,u=>g.fit(s*ease(1.121,.62,u),1.319+.088*u,.00231),.00207,woven)
       line(t,mesh,13,u=>g.fit(Math.PI+s*ease(.147,1.173,u),1.276+.072*u,.00333),.00253,stretch)
    }
 }
 const stripe=(x,y,z=0)=>{
    const q=g.xy(x,y,.00423+z,-1)
    return q
 }
 patch(b,p.accent,6,2,(u,v)=>stripe((u-.5)*.057,1.295+.021*v),resin,true)
 if(!b.full)return
 line(t,cream,24,u=>section(u,.297),.00104,woven)
 line(t,p.accent,21,u=>neck.fit(u*TAU,1.419,.00158),.00156,ink)
 for(let i=0;i<3;i++){
   const x=.054+i*.013
   const y=1.314+i*.004
   patch(t,cream,2,2,(u,v)=>g.xy(x+.008*u+.005*v,y+.015*v,.00491),ink)
 }
 band(b,g,low+.006,low+.033,navy,rubber,{lift:.00294,n:26})
 const bandEdge=u=>g.fit(u*TAU,low+.026,.00377)
 line(t,blend(p.accent,mesh,.436),28,bandEdge,.00165,ink)
}
