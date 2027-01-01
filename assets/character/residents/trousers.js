import {V,Q,pm,blend,ease,ramp,gauss,ink,metal,cream,gold,navy,dark,leather,rubber,stretch,woven,resin,shell,paintTone} from './tailor.js'
import {form,patch,line,band,welt} from './form.js'
const cuts=[
 // y, anatomical side radius, sagittal radius, longitudinal centre
 [.122,.029,.032,-.014],[.156,.032,.035,-.014],[.19,.035,.039,-.012],
 [.229,.038,.043,-.011],[.274,.044,.051,-.018],[.334,.052,.058,-.021],
 [.378,.055,.063,-.017],[.422,.048,.058,-.014],[.468,.044,.051,-.003],
 [.49,.044,.051,.003],[.508,.047,.055,.007],[.522,.049,.058,.01],
 [.539,.048,.056,.005],[.564,.051,.058,.003],[.604,.057,.065,.005],
 [.663,.063,.073,.006],[.722,.069,.078,.006],[.793,.075,.088,.003],
 [.824,.078,.09,.002],[.862,.082,.095,-.003],[.914,.081,.097,-.008],
 [.953,.074,.084,-.013],[.978,.063,.074,-.01],[.997,.055,.067,-.008]
]
const joint=(p,s)=>{
 const f='foot'+s,k='knee'+s,t='thigh'+s
 if(p.y<.227)return [f,k,ramp(.082,.204,p.y)]
 if(p.y<.594)return [k,t,ramp(.452,.583,p.y-.012*p.cos)]
 return [t,'hip',ramp(.821,.991,p.y)]
}
function leg(b,s,cropped){
 const p=b.p,work=p.courier&&!p.runner,formal=p.commuter&&!p.runner
 const short=p.clerk||p.feminine&&formal
 const rise=cropped?.129:short?.211:work?.157:p.field?.184:.167
 const easeFabric=cropped?.00187:work?.01761:formal?.0123:p.field?.0187:.0138
 const colour=cropped?blend(p.pants,0x18213d,.598):p.pants
 const outerColour=p.runner||p.sailor?p.coat:blend(p.pants,0x868da1,.228)
 const width=p.feminine?.99:1.056
 const rows=cuts.filter(line=>line[0]>rise+.013)
 rows.unshift([rise,.036,.04,-.013],[rise+.007,.039,.044,-.013])
 const pants=rows.map(([y,w,d,z])=>{
    const extra=easeFabric*(1.-.443*ramp(.72,.962,y))
    const notch=work?-.003*gauss(y-.194,.029):0
    const arch=1.-.086*gauss(y-.491,.081)*Number(formal)
    const x=s*(p.hip+.0038*gauss(y-.534,.102))
    return [y,(w*width+extra+notch)*arch,d*width+extra,z,x,.926]
 })
 const g=form(b,pants,{node:q=>joint(q,s),color:colour,material:cropped?stretch:work?shell:woven,
    n:b.size(20,10,7),steps:1,
    shape:q=>{
      const inside=q.sin*s<0
      const fold=ramp(.059,.237,q.y)
      const knee=gauss(q.y-.513,.076)
      const cuff=gauss(q.y-rise-.041,.072)
      const pressed=gauss(Math.abs(q.sin),.129)*Math.max(0,q.cos)
      const fit=.0051*Math.sin(6*q.a+2.9*q.y)+.0025*Math.sin(4*q.a-7.1*q.y)
      const tension=(cropped?.0008:.0038)*Math.sin(63.4*q.y+q.sin*2.642+s*.491)*knee
      const squeeze=.0073*gauss(q.y-.525+.017*q.sin,.0126)*Math.max(0,-q.cos)
      q.z+=q.cos*(fit*cuff+.741*tension-squeeze)+pressed*(formal?.00357:.00053)
      q.x+=q.sin*(fit*cuff+tension-.73*squeeze)
      if(q.y>.836&&inside)q.x=s*Math.max(.00029,s*q.x)
      if(!cropped&&(formal||p.clerk)){
        const tucked=formal?ramp(.786,.887,q.y):ramp(.851,.965,q.y)
        q.x*=1.-.17*tucked
        q.z*=1.-.215*tucked
      }
      q.y+=.00346*cuff*Math.sin(2*q.a+s*.43)+.00521*knee*q.sin
      const base=1.-.078*Number(inside)+.036*pressed+.11*fold+.057*q.cos
      const hem=p.runner?.679:p.sailor?.702:.736
      const hide=cropped?ramp(hem+.012,hem+.092,q.y):0
      q.c=paintTone(hide?blend(colour,outerColour,hide):colour,base)
      if(hide){
         q.x=q.cx+(q.x-q.cx)*(1.-.124*hide)
         q.z*=1.-.132*hide
      }
      q.grain=.22*gauss(q.y-rise-.029,.025)+squeeze*24.
    }})
 if(!cropped){
   band(b,g,rise+.002,rise+(work?.039:.021),blend(colour,dark,.271),work?stretch:woven)
   if(b.full){
     welt(b,g,rise+.021,blend(colour,cream,.079),.00118,woven)
     if(work)welt(b,g,rise+.036,blend(p.accent,dark,.469),.0016,shell)
   }
 }
 if(!b.small){
  line(b,blend(colour,cream,.057),b.size(23,12),f=>g.fit(s*(1.592+.098*Math.sin(4.1*f)),ease(rise+.028,.892,f),.00105),.00104,woven)
 }
 if(work){
   const slot=g.fit(s*1.57,.723,.0)
   const node='thigh'+s
   b.box(node,blend(p.pants,navy,.523),[slot.x,slot.y,slot.z],[.014,.083,.064],Q(.053,0,-.092*s),shell,.418,b.size(14,8,6),b.size(8,4,3))
   b.box(node,0x33394c,[slot.x+s*.011,.776,slot.z],[.009,.027,.063],Q(.063,0,-.033*s),rubber,.364,12,5)
   if(b.full){
     b.box(node,p.accent,[slot.x+s*.019,.772,slot.z-.033],[.002,.007,.015],Q(.058),resin,.471,9,4)
     band(b,g,.591,.609,0x293149,leather)
     band(b,g,.293,.307,0xa7b3a9,shell,{a:-1.05,z:1.05})
   }
 }
 if(cropped){
   const dye=outerColour
   const extra=p.runner?.016:p.sailor?.031:.019
   const lower=p.runner?.679:p.sailor?.702:.736
   const outer=form(b,[
     [lower,.068+extra,.077+extra,.007,s*p.hip,.846],
     [lower+.009,.069+extra,.079+extra,.006,s*p.hip,.82],
     [.787,.076+extra,.089+extra,.004,s*p.hip,.866],
     [.842,.081+extra,.103+extra,-.003,s*p.hip,.937],
     [.884,.082+extra,.104+extra,-.004,s*p.hip,.982],[.936,.08,.087,-.004,s*p.hip,.916]],
    {node:q=>joint(q,s),color:dye,n:b.size(20,10,7),steps:1,material:p.runner?shell:woven,
     shape:q=>{
       q.y+=.0128*q.sin*s*gauss(q.y-lower,.066)
       if(p.sailor){
          const pleat=(.0056*Math.sin(8*q.a+.391)+.0037*Math.cos(5*q.a+.64))*ramp(.922,lower,q.y)
          q.x+=q.sin*pleat
          q.z+=q.cos*pleat
          q.grain=.164-.153*Math.sin(8*q.a+.391)
          q.c=paintTone(dye,.974+18*pleat)
       }
       if(q.sin*s<0)q.x=s*Math.max(.00071,s*q.x)
     }})
   band(b,outer,lower+.007,lower+.027,blend(dye,cream,.108),p.runner?stretch:woven)
   if(b.full){
     welt(b,outer,lower+.013,p.runner?p.accent:p.sailor?cream:blend(dye,cream,.32),.00127,ink)
     line(b,blend(dye,cream,.227),9,f=>outer.fit(s*1.58,ease(lower+.027,.892,f),.00162),.00139,ink)
     if(p.runner){
        const panel=(u,v)=>{
           const a=s*(1.228+.633*u+.057*v)
           return outer.fit(a,ease(lower+.018,.884,v),.0024)
        }
        patch(b,blend(dye,navy,.719),5,8,panel,stretch,s<0)
        line(b,p.accent,9,u=>panel(.246,u),.0019,ink)
        const tag=(u,v)=>g.fit(s*ease(.853,1.711,u),.296+.018*u+.009*v,.00141)
        patch(b,0x99b5bd,6,2,tag,resin,s<0)
        line(b,blend(colour,cream,.088),12,u=>g.fit(s*(1.311-.376*Math.sin(u*Math.PI)),ease(.344,.66,u),.0014),.00113,woven)
     }
   }
 }
}
export function trousers({body:b}){
 const p=b.p,crop=p.runner||p.feminine&&p.passenger
 for(const s of pm)leg(b,s,crop)
 const w=(p.feminine?.987:1.017)*p.width**.37
 const color=crop?(p.runner||p.sailor)?p.coat:blend(p.pants,0x868da1,.227):p.pants
 const extent=crop?.016:.0
 const seat=form(b,[
    [.839,.145+extent,.072,-.016],[.877,.164+extent,.105+extent,-.013],
    [.913,.169+extent,.116+extent,-.009],[.949,.159+extent,.11+extent,-.007],
    [.993,.151,.104,-.003],[1.029,.14,.097,.001],[1.077,.125,.086,.0]
 ].map(([y,x,z,d])=>[y,w*x,z,d,0,.866]),{
   node:q=>{
     const thigh='thigh'+(q.sin>=0?1:-1),k=(1.-ramp(.819,.962,q.y))*(.163+.588*Math.abs(q.sin))
     return ['hip',thigh,k,'spine',.559*ramp(.957,1.08,q.y)]
   },color,n:b.size(32,19,9),steps:1,
   shape:q=>{
     const depth=1.-ramp(.843,.943,q.y)
     const tucked=p.runner?ramp(.866,.977,q.y):p.commuter?ramp(.791,.879,q.y):p.clerk?ramp(.869,.967,q.y):0
     q.x*=1.-.186*tucked
     q.z*=1.-.278*tucked
     q.y+=.041*depth*Math.max(0,1.-Math.abs(q.sin)*1.6)
     q.z-=.008*gauss(q.x,.023)*Math.max(0,q.cos)
     q.grain=.117*ramp(.974,1.012,q.y)
   }})
 if(!b.small&&!(p.commuter||p.clerk||p.runner||p.courier)){
   band(b,seat,.974,1.006,blend(p.pants,dark,.47),leather)
   if(b.full)welt(b,seat,.978,blend(p.pants,cream,.074),.00134,ink)
 }
}
