import {V,Q,TAU,pm,blend,ease,gauss,ramp,paintTone,cream,gold,linen,navy,dark,woven,metal,ink,lens,stretch,shell,leather,rubber,resin,face} from './tailor.js'
import {form,patch,strip,line,welt,band} from './form.js'
import {raincoat,sailorTop,campShirt,training} from './wardrobe.js'
const chest='chest',spine='spine',hip='hip'
const sections=[
 // y, half-width, front depth, offset Z, squareness
 [.854,.177,.124,-.005,.864],[.861,.177,.124,-.005,.862],[.884,.173,.123,-.005,.869],
 [.934,.169,.121,-.006,.884],[.967,.159,.114,-.006,.914],
 [1.005,.149,.111,-.004,.891],[1.062,.132,.097,-.004,.957],
 [1.109,.127,.093,-.003,.99],[1.151,.13,.095,-.003,.991],[1.213,.14,.099,-.004,.977],
 [1.249,.144,.107,.004,.966],[1.293,.151,.115,.007,.931],[1.328,.155,.112,.002,.939],
 [1.356,.163,.102,-.004,.914],[1.371,.171,.089,-.006,.987],
 [1.382,.162,.082,-.008,.996],[1.397,.124,.068,-.008,.966],
 [1.412,.082,.061,-.007,.968],[1.42,.062,.054,-.004,.994]
]
function bind(q){
 if(q.y<1.064)return [hip,spine,ramp(.934,1.063,q.y)]
 if(q.y<1.233)return [spine,chest,ramp(1.071,1.227,q.y)]
 const s=q.sin>=0?1:-1
 return [chest,'collar'+s,.654*ramp(1.311,1.403,q.y)*Math.abs(q.sin)]
}
function base(b){
 const p=b.p,w=p.width,fem=p.feminine
 const jacket=(p.courier||p.passenger)&&!p.runner
 const coat=jacket?1.:0.
 const low=p.trench?.809:p.sailor?.991:p.field?.91:p.runner?.956:p.clerk?.957:jacket?(p.feminine&&p.passenger?.976:.938):.864
 const formal=p.commuter&&!p.runner
 const series=sections.filter(([y])=>y>low+.011)
 series.unshift([low,formal?.171:.16,formal?.125:.112,-.005,.926],[low+.006,formal?.173:.167,formal?.126:.117,-.006,.927])
 const outline=series.map(([y,x,z,d,g])=>{
   const waist=gauss(y-1.109,.129)
   const span=gauss(y-1.207,.21)
   const top=ramp(1.305,1.389,y)
   const jacketLift=coat*(p.sailor?.009*span+.011*waist:.014*span+.016*waist)
   const male=(fem?0:.0185)*waist
   const extra=p.trench?.005+.029*(1.-ramp(.789,1.044,y)):formal?.008*(1.-ramp(.9,1.03,y)):0
   const shape=ease((x+male+jacketLift+extra)*w,x*(p.shoulder/.179),top)
   const depth=z+(male+jacketLift)*.655+(fem?-.006:.004)*span+extra
   return [y,shape,depth,d,0,g]
 })
 const garment=form(b,outline,{
   color:p.coat,node:bind,material:p.runner?stretch:jacket&&!p.field&&!p.sailor?shell:woven,
   n:b.size(42,24,10),steps:b.size(2,1,1),
   shape:q=>{
    const front=Math.max(0,q.cos),back=Math.max(0,-q.cos)
    if(p.trench&&q.y<1.042){
      const weight=ramp(1.042,.889,q.y)*(.536+.458*front-.449*back)
      const left=ramp(-.447,.447,q.sin)
      q.bone=[hip,'hipHem1',left*weight,'hipHem-1',(1.-left)*weight]
      q.y-=.024*back+.006*gauss(q.x,.058)
      q.z+=.013*front*ramp(.956,.811,q.y)
    }else if(formal&&q.y<.954){
      const s=q.sin>0?1:-1
      q.bone=[hip,'hipHem'+s,ramp(.954,.86,q.y)*(.119+.78*Math.abs(q.sin))]
    }
    const side=Math.abs(q.sin)
    const waist=gauss(q.y-1.084,.096)
    const pos=Math.abs(q.x)
    const chestRise=(fem?.018:.009)*gauss(q.y-1.285,.055)*gauss(pos-.054,.049)
    const sag=(q.y-low)*38.+q.sin*3.85
    const pleat=Math.cos(sag+.174*Math.sin(7*q.a))*.0046*waist
    const gathering=.0051*Math.sin(q.a*9.+q.y*3.1)*gauss(q.y-low-.046,.051)
    const hollow=gauss(pos-.11,.021)*gauss(q.y-1.221,.058)
    const trap=.0064*gauss(pos-.089,.046)*gauss(q.y-1.338,.054)
    q.z+=chestRise*front-trap*back+q.cos*(pleat+gathering)
    q.x+=q.sin*(pleat*.284+gathering)
    q.y-=.0102*side**2*ramp(1.32,1.41,q.y)
    q.y+=.004*gauss(q.y-low-.042,.036)*Math.sin(6.*q.a+q.y*2.2)
    const yoke=ramp(1.29,1.296,q.y-.028*side)
    if(p.courier&&!p.runner)q.c=blend(p.coat,navy,yoke)
    if(p.passenger&&!p.runner&&!p.sailor&&!p.field)q.c=blend(p.coat,p.accent,yoke*.251)
    if(jacket&&!p.field&&!p.sailor)q.c=blend(q.c,p.courier?navy:blend(p.coat,navy,.294),1-ramp(low+.028,low+.047,q.y))
    if(p.field)q.c=blend(p.coat,0x25403d,.171*side+.131*back)
    if(p.sailor){
      q.c=blend(p.coat,cream,ramp(1.321,1.381,q.y))
      const bib=ramp(1.35,1.395,q.y)*ramp(.082,.047,pos)*front
      q.c=blend(q.c,blend(navy,p.coat,.544),bib)
      q.z-=.007*bib
    }
    if(p.field){
      const inset=ramp(1.323,1.364,q.y)*ramp(.079,.051,pos)*front
      q.c=blend(q.c,0xe7e4cd,inset)
      q.z-=.0064*inset
    }
    if(p.clerk){
       const folded=ramp(.13,.491,front)*(1.-ramp(.976,1.06,q.y))
       q.c=blend(q.c,blend(p.accent,dark,.548),folded)
    }
    if(p.runner)q.c=blend(q.c,navy,1.-ramp(low+.021,low+.057,q.y))
    // Bias folds converge from the armhole toward the waist seam.
    const pull=gauss(q.y-1.07-.68*(pos-.097),.023)-.613*gauss(q.y-1.101-.69*(pos-.098),.019)
    const dart=gauss(pos-.082-.031*(q.y-1.192),.029)*gauss(q.y-1.171,.188)
    const ripple=gauss(q.y-1.278+.362*pos,.027)*gauss(pos-.102,.047)
    q.z+=q.cos*(.0041*pull-.00285*dart-.00413*ripple)
    q.c=paintTone(q.c,1.-.106*side+.048*front+pleat*9.+.057*pull-.026*dart)
    q.grain=.034+.179*hollow+.084*gauss(pos,.008)*back+.053*gauss(q.y-low,.015)+.107*ripple
   }})
 const neckX=fem?.0439:.0518
 form(b,[
   [1.372,.076,.062,-.002],[1.401,.061,.054,-.002],[1.432,neckX+.004,.049,-.002],
   [1.466,neckX,.045,-.001],[1.504,neckX+.001,.047,-.002],[1.553,neckX+.014,.056,-.002]
 ],{material:face,n:b.size(22,13,7),steps:1,node:q=>[chest,'head',ramp(1.415,1.513,q.y)],color:p.skin,
    shape:q=>{q.c=blend(p.skin,p.flush,.199+.384*ramp(1.45,1.516,q.y))}})
 return {garment,low}
}
function neckband(b,coat,formal=false){
 const neck=b.p.feminine?.045:.052
 const collar=form(b,[
    [1.384,.078,.071,-.002],[1.405,neck+.015,.061,-.002],
    [1.433,neck+.011,.058,-.003],[1.444,neck+.009,.058,-.004],
    [1.447,neck+.004,.053,-.004]
 ],{node:chest,color:coat,n:b.size(26,14,9),steps:1,material:woven,
    shape:q=>{q.y-=.017*ramp(1.412,1.443,q.y)*Math.max(0,q.cos)**4}})
 if(b.full){
   welt(b,collar,1.441,blend(coat,formal?gold:navy,.119),.00103,woven)
 }
}
function inset(piece,x,y,offset,base){
 const p=piece.xy(x,y,offset)
 p.edge=.176;p.grain=.0
 if(base)p.bone=base
 return p
}
// Pressed yoke, folded collar and separate shoulder blades follow the same
// curved last. The tip is lifted just clear of the layer beneath.
function collar({body:b,trim:t},form,base=cream,distance=.0053){
 neckband(b,base,true)
 const paint=blend(base,0x736570,.543)
 for(const s of pm){
   const panel=(u,v)=>{
     const x=ease(.035+.028*u,.005+.044*u,v)
     const y=ease(1.332+.044*u,1.419-.016*u,v)
     const l=distance+.0046*Math.sin(Math.PI*u)+.0026*(1-v)
     const q=inset(form,s*x,y,l,chest)
     q.ink=blend(base,paint,.341*u)
     return q
   }
   patch(b,base,b.size(5,3),b.size(6,3),panel,woven,s<0)
   if(b.full){
     const edge=(u,v)=>{const q=panel(u,v);q.z+=.00114;return q}
     line(t,paint,11,v=>edge(.0,v),.00139,ink)
     line(t,paint,8,u=>edge(u,.0),.00137,ink)
     line(t,blend(base,cream,.216),8,u=>panel(u,.046),.00086,ink,3)
   }
 }
}
function badge(b,pos,color,pin){
 const x=pos.x,y=pos.y,z=pos.z,k=pos.bone
 const tilt=Q(-.121,.23*Math.sign(x),-.071)
 b.box(k,pin,[x,y,z],[.027,.011,.0031],tilt,metal,.346,b.size(11,8,6),b.size(5,4,3))
 if(!b.full)return
 b.box(k,color,[x,y,z+.0034],[.0237,.0089,.0017],tilt,resin,.373,9,4)
 for(let i=0;i<2;i++)b.box(k,cream,[x+.003,y+.0031-i*.0052,z+.0051],[.012-i*.003,.00088,.0006],tilt,ink,.347,7,3)
 b.oval(k,pin,[x-.015,y,z+.006],[.0033,.0033,.0013],null,metal,.945,8,4)
}
function business(parts,g,low){
 const {body:b,trim:t}=parts,p=b.p
 const shirt=blend(0xfefcf2,p.coat,.033)
 // V-shaped opening and reverse-facing lapel.
 patch(b,shirt,b.size(11,7,3),b.size(20,9,5),(u,v)=>{
    const y=ease(1.096,1.415,v),w=.0011+.077*v**.938-.037*ramp(.84,1.,v)
    return inset(g,(2*u-1.)*w,y,.00371)
 },woven)
 const lapel=blend(p.coat,0xd1d2df,.091)
 for(const s of pm){
    const cut=(i,y)=>{
       const v=ramp(1.077,1.379,y)
       const constant=Math.max(0,(y-1.099)/.301)
       const seam=.0031+.0661*constant
       const notch=.026*ramp(1.328,1.348,y)*(1.-ramp(1.348,1.371,y))
       const span=.009+.0311*v+notch-.021*ramp(1.363,1.397,y)
       const bend=.0071*Math.sin(Math.PI*i)*v
       return inset(g,s*(seam+i*span),y,.00672+bend)
    }
    patch(b,lapel,b.size(5,3,2),b.size(24,10,5),(u,v)=>cut(s>0?u:1.-u,ease(1.095,1.39,v)),woven)
    if(!b.full)continue
    line(b,blend(p.coat,cream,.246),24,f=>cut(.935,ease(1.113,1.38,f)),.00087,woven)
    line(b,blend(p.coat,dark,.381),17,f=>cut(.0,ease(1.111,1.387,f)),.00107,ink)
    // Side darts and pocket flaps.
    line(b,blend(p.coat,navy,.296),19,f=>g.fit(s*(.784+.141*Math.sin(f*2.34)),ease(.91,1.337,f),.00119),.00096,ink)
    patch(b,blend(p.coat,navy,.29),11,2,(u,v)=>inset(g,s*ease(.072,.142,s>0?u:1-u),.979-.012*u+.014*v,.0049),woven)
    line(b,blend(p.coat,cream,.21),10,f=>inset(g,s*ease(.072,.142,f),.993-.012*(s>0?f:1-f),.00541),.00079,woven)
    line(b,blend(p.coat,navy,.21),17,f=>g.fit(s*2.582,ease(.891,1.353,f),.00118),.00116,woven)
 }
 const tie=p.feminine?blend(p.accent,0x9b2439,.931):blend(p.coat,0x133747,.438)
 patch(b,tie,b.size(5,3,2),b.size(18,8,4),(u,v)=>{
    const y=ease(1.122,1.386,v),w=(.0146+.0037*Math.sin(v*Math.PI))*(.044+.956*ramp(.0,.18,v))
    const point=inset(g,(2*u-1)*w,y,.0084+.0041*Math.sin(Math.PI*u))
    point.ink=paintTone(tie,1.12-.239*Math.sin(1.917*Math.PI*u))
    return point
 },woven)
 b.oval(chest,tie,[.0,1.379,.093],[.0162,.019,.011],Q(-.314),shell,.603,b.size(12,8,6),b.size(7,4,3))
 collar(parts,g,shirt,.011)
 if(b.full){
   for(let j=0;j<3;j++){
     const h=1.195+j*.034
     line(t,blend(tie,cream,.236),7,f=>inset(g,.027*(f-.5),h+.011*f,.01367),.00134,ink)
   }
   const p0=inset(g,0,1.257,.0151)
   b.box(p0.bone,gold,[p0.x,p0.y,p0.z],[.019,.0021,.00197],Q(-.128,.0,.014),metal,.413,9,4)
   const p1=inset(g,.088,1.297,.011)
   badge(t,p1,p.shade,gold)
   for(let i=0;i<3;i++){
     const a=inset(g,-.011,1.103-.084*i,.0033)
     b.oval(a.bone,i===0?gold:0x352535,[a.x,a.y,a.z],[.00617,.00617,.00241],null,metal,.913,11,5)
     t.oval(a.bone,dark,[a.x,a.y,a.z+.00213],[.00361,.00361,.0011],null,ink,1,8,4)
   }
   line(b,blend(p.coat,dark,.464),16,f=>inset(g,-.02-.016*gauss(f,.337),ease(low+.009,1.11,f),.00171),.00121,ink)
   line(b,blend(p.coat,dark,.32),26,f=>g.fit(Math.PI,ease(low+.009,1.391,f),.0017),.00117,woven)
 }
}

function cafe(parts,g){
 const {body:b,trim:t}=parts,p=b.p,moss=p.accent
 collar(parts,g,blend(p.coat,cream,.632))
 const darkGreen=blend(moss,0x0c2031,.315)
 const ribbon=p.feminine?0xc45042:0x317a77
 const y=1.378
 const knot=g.xy(0,y,.023)
 b.box(chest,ribbon,[0,y,knot.z],[.013,.014,.009],Q(-.42),shell,.54,10,5)
 for(const s of pm){
   const bow=(u,v)=>{
     const x=s*(.006+.048*u-.0043*(2.*v-1.)**2)
     const dy=(v-.5)*(.023+.023*u)
     const h=y+dy+.00171*Math.cos(u*TAU)
     const fold=.0052*Math.cos(TAU*v*1.411)*gauss(u-.407,.284)
     const q=g.xy(x,h,.0167+.0076*u+fold)
     q.ink=paintTone(ribbon,.914+26*fold+.094*Math.sin(v*5.7))
     return q
   }
   patch(b,ribbon,b.size(8,4),b.size(6,3),bow,woven,s<0)
   if(b.full){
     const crease=blend(ribbon,navy,.377)
     line(t,crease,9,u=>bow(u*.823,.374+.094*u),.00101,woven)
     line(t,blend(ribbon,cream,.261),8,u=>bow(.944,u),.00087,woven)
   }
   const strap=(u,v)=>{
     const x=ease(.081,.1,v)+(u-.5)*.023
     const y=ease(1.231,1.397,v)
     const q=inset(g,s*x,y,.0079+.004*gauss(y-1.387,.028))
     return q
   }
   patch(b,moss,4,b.size(16,8),(u,v)=>strap(s===1?u:1-u,v),woven)
   const rear=(u,v)=>{
      const x=ease(-s*.095,s*.096,v)+(1.-u-.5)*.0216
      return g.xy(x,ease(1.058,1.383,v),.00781+(s===1?.00241:.0),-1)
   }
   patch(b,moss,4,b.size(17,8),rear,woven)
   const shoulder=(u,v)=>{
      const a=strap(u,1),z=rear(s>0?1.-u:u,1)
      const high=ease(a.y,z.y,v)+.0181*Math.sin(Math.PI*v)**.764
      return {x:ease(a.x,z.x,v),y:high,z:ease(a.z,z.z,v),bone:chest}
   }
   patch(b,moss,4,b.size(9,5),shoulder,woven,s<0)
   if(b.full)line(t,blend(moss,cream,.179),11,v=>shoulder(.147,v),.00108,woven)
   if(b.full){
     const pos=strap(.5,.491)
     b.box(pos.bone,gold,[pos.x,pos.y,pos.z],[.014,.011,.003],Q(-.247,s*.423),metal,.336,10,5)
     b.box(pos.bone,darkGreen,[pos.x,pos.y,pos.z+.0027],[.009,.005,.002],Q(-.247,s*.423),leather,.33,8,4)
     line(b,blend(moss,cream,.231),14,f=>strap(.18,f),.00077,woven)
   }
 }
 const top=(u,v)=>{
   const y=ease(1.037,1.287,v)
   const edge=.701+.527*(1.-ramp(.022,.683,v))
   const a=(2*u-1.)*edge
   const q=g.fit(a,y,.0041+.00417*v)
   q.y-=.0071*Math.cos(a*3.)*ramp(.732,1.,v)
   q.z+=.0114*(1.-Math.cos(a*4.))*gauss(y-1.143,.052)
   q.grain=.113*(1.-Math.cos(8.*a))
   return q
 }
 patch(b,moss,b.size(19,9),b.size(14,8),top,woven)
 band(b,g,1.049,1.083,darkGreen,woven,{lift:.0066})
 const hem=(u,v)=>{
   const a=(u*2.-1.)*(1.406-.216*v)
   const y=ease(.782,1.064,v)
   const q=g.fit(a,Math.max(.961,y),.00428)
   if(y<.961){
     const f=ramp(.961,.748,y)
     q.x*=1.+.176*f
     q.z+=.023*f+.019*ramp(.961,.904,y)
   }
   const panel=Math.sin(a*11.+v*.471)*(.0099-.0062*v)
   const val=gauss(y-.956,.063)
   q.x+=Math.sin(a)*(.009-.004*v)-Math.sin(a)*.012*ramp(.861,.971,y)*val
   q.z+=.0132+panel
   q.y=y+.0116*Math.sin(5.43*a)*(1-v)
   const s=a>=0?1:-1
   const pick=ramp(1.061,1.004,y),out=ramp(.743,1.396,Math.abs(a))
   q.bone=[spine,'lap0',pick*(1.-out),'lap'+s,pick*out]
   q.grain=.141*(1.+Math.sin(11*a+.934))
   return q
 }
 patch(b,darkGreen,b.size(24,12),b.size(15,7),hem,woven)
 if(b.full){
   line(b,blend(moss,cream,.318),20,u=>top(u,.969),.0012,ink)
   line(b,blend(moss,cream,.084),23,u=>hem(u,.045),.0014,woven)
   const logo=top(.741,.793)
   badge(t,logo,moss,0xceaf74)
   for(const s of pm){
     line(b,blend(moss,cream,.173),17,f=>top(s>0?.967:.033,f),.00108,woven)
   }
   const a=top(.29,.731)
   b.oval(a.bone,0xe4d4a3,[a.x,a.y,a.z+.0051],[.0166,.0166,.0031],Q(.095,-.263),leather,.974,14,6)
   for(const s of pm)t.oval(a.bone,moss,[a.x+s*.0041,a.y,a.z+.0076+s*.00094],[.004,.0097,.00126],Q(.09,-.263,-.36),ink,.966,8,4,0)
   const pocket=(u,v)=>{
      const q=hem(.367+.27*u,.386+.349*v)
      q.z+=.006+.0074*Math.sin(u*Math.PI)*v;return q
   }
   patch(b,blend(moss,darkGreen,.114),11,5,pocket,woven)
   line(b,cream,10,u=>pocket(u,.926),.00104,ink)
   const tool=pocket(.816,1)
   b.box(tool.bone,0xe18844,[tool.x,tool.y+.016,tool.z],[.0042,.018,.0021],Q(-.019,.0,.073),shell,.394,9,4)
   b.box(tool.bone,gold,[tool.x,tool.y+.031,tool.z],[.0045,.003,.0023],Q(-.019,.0,.073),metal,.391,8,4)
   for(const s of pm)b.oval(spine,darkGreen,[s*.042,1.061,-.135],[.037,.029,.02],Q(0,0,s*.198),woven,.723,13,7)
   b.box(spine,moss,[0,1.061,-.147],[.022,.018,.012],null,woven,.539)
 }
}
function hood(parts,g,low){
 const {body:b,trim:t}=parts,p=b.p
 const work=p.courier,m=p.accent,base=work?navy:blend(p.coat,navy,.254)
 const zip=blend(m,dark,.91)
 const high=work?1.451:1.429
 const neck=form(b,[
   [1.356,.089,.069,-.005],[1.378,.098,.082,-.003],[1.396,.089,.081,-.006],
   [high-.013,.082,.077,-.005],[high,.08,.074,-.006],[high+.003,.066,.066,-.007]
 ],{node:chest,material:work?shell:woven,n:b.size(24,12),steps:1,color:base,
    shape:q=>{q.y-=.021*gauss(2*Math.sin(.5*q.a),.731);q.grain=.129*gauss(q.y-high,.011)}})
 if(!work){
   const c='chest'
   form(b,[
    [1.175,.011,.005,-.116],[1.198,.063,.012,-.123],[1.252,.104,.027,-.132],
    [1.299,.124,.045,-.142],[1.364,.136,.065,-.111],[1.404,.108,.068,-.063],
    [1.426,.091,.074,-.048],[1.436,.079,.063,-.042]
   ],{node:c,color:blend(p.coat,m,.231),material:woven,n:b.size(24,12),steps:b.size(2,1),
      shape:q=>{q.y-=.021*gauss(q.x,.062);q.z+=.0079*Math.sin(5*q.a+q.y*3.)}})
   for(const s of pm){
     const a=g.xy(s*.036,1.375,.0231)
     const end=g.xy(s*.047,1.243,.0187)
     const path=[[a.x,a.y,a.z],[s*.041,1.337,.146],[s*.048,1.298,.153],[end.x,end.y,end.z+.023]]
     b.path(c,cream,path,.00256,woven,b.size(16,7),5)
     b.box(c,gold,[end.x,end.y,end.z+.023],[.0037,.009,.0039],Q(.144,0,.147*s),metal,.689)
   }
 }
 if(b.full)welt(b,neck,high-.005,work?m:cream,.00171,work?resin:woven)
 const track=(u,v)=>{
    const y=ease(low+.006,1.403,v)
    return inset(g,(u-.5)*.016,y,.0034)
 }
 patch(b,zip,3,b.size(33,13),track,rubber)
 if(b.full)band(b,g,low+.004,low+.034,base,stretch,{lift:.0057,n:45})
 if(b.full){
   line(b,blend(zip,cream,.329),20,f=>track(.55,f),.00166,metal)
   const zipTop=track(.5,.946)
   b.box(chest,0x8e9ba8,[zipTop.x,zipTop.y,zipTop.z+.005],[.00591,.014,.004],Q(-.219),metal,.431,8,4)
   for(let j=0;j<3;j++)welt(b,g,low+.007+j*.012,blend(base,cream,.058),.00117,stretch,0,TAU,.0064)
 }
 for(const s of pm){
    const lineAt=u=>{
      const q=g.fit(s*(.477+.608*u),low+.053+u*.108,.0046)
      q.grain=.118;return q
    }
    line(b,base,b.size(13,6),lineAt,.00644,leather,6)
    if(b.full){
      line(b,blend(zip,cream,.158),12,u=>{const q=lineAt(u);q.z+=.004;return q},.00176,metal)
      if(work){
        const seam=u=>g.fit(s*(.091+1.071*u),1.268+.026*u,.0057)
        line(b,m,12,seam,.0047,resin)
        line(b,cream,12,u=>g.fit(s*(.091+1.071*u),1.251+.026*u,.00598),.00183,woven)
      }
    }
 }
}
export function uniform(parts){
 const b=parts.body,p=b.p
 const {garment:g,low}=base(b)
 if(p.trench)raincoat(parts,g,low)
 else if(p.sailor)sailorTop(parts,g,low)
 else if(p.field)campShirt(parts,g,low)
 else if(p.runner)training(parts,g,low)
 else if(p.commuter)business(parts,g,low)
 else if(p.clerk)cafe(parts,g)
 else hood(parts,g,low)
 return g
}
