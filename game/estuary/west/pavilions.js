// Four small, independently recognisable slopeside destinations. Wall lines
// and door tangents come from the same parcel data as the street contacts.
import {plan,pi,bar,samples,lineRun,signs,white,pale,carbon,ink,silver,porcelain,
         steel,orange,lemon,honey,cedar,foam} from './envelope.js'
import {portal,entry,mullions,screen,fins,sill,canopy} from './fronts.js'
import {badge,board} from './art.js'
import {steppedPlinth} from './hill.js'

const cream=0xfff0cd,mahogany=0x944127,scarlet=0xd72738,peach=0xff7753,jade=0x008263,
      fern=0x419336,leaf=0xb9d639,roast=0x894f31,sea=0x03696e,bronze=0xe79b52
const south=g=>g.sides.reduce((p,q)=>p.L*p.nz>q.L*q.nz?p:q)
const north=g=>g.sides.reduce((p,q)=>p.L*p.nz<q.L*q.nz?p:q)
const blend=(a,b,t)=>a+(b-a)*t
const between=(a,b,t)=>[blend(a[0],b[0],t),blend(a[1],b[1],t)]

// Tangent-plane shop window. Everything below head height stays against the
// shop-front collision line. Contents and the scalloped shade sit in front
// of the recessed curtain material, with independent frames and supports.
function concession(f,lod,key,x,w,fruit){
 const g=f.at(x,0,0),accent=fruit?scarlet:jade
 g.box(0,1.456,.091,w,2.849,.172,ink,'paint')
 g.box(0,.526,.214,w,.942,.128,fruit?peach:honey,lod?'paint':'wood')
 g.box(0,1.006,.226,w+.135,.092,.389,pale,'paint')
 g.box(0,2.713,.583,w+.157,.144,1.184,accent,'canvas',0,0,.18)
 g.box(0,2.481,1.117,w+.151,.284,.083,accent,'canvas')
 if(lod===2)return
 for(const s of signs){
    g.box(s*(w*.5-.046),1.524,.223,.118,2.935,.212,pale,'paint')
    bar(g,[s*(w*.5-.046),2.018,.125],[s*(w*.5-.046),2.561,1.154],.027,bronze)
 }
 const n=fruit?13:9
 for(let j=0;j<n;j++){
    const x=(j+.5-n*.5)*(w+.151)/n
    if(j%2===1){
      g.box(x,2.791,.58,(w+.151)/n,.052,1.172,cream,'canvas',0,0,.18)
      g.box(x,2.481,1.163,(w+.151)/n,.286,.026,cream,'canvas')
    }
    g.rod(x,2.351,1.122,(w+.151)/n*.462,.118,j%2?cream:accent,'canvas',pi*.5)
 }
 g.box(0,2.441,.264,w-.233,.036,.276,0xffdea7,'lit')
 if(lod)return
 const m=Math.round(w/.138)
 for(let j=0;j<m;j++)g.box((j+.5-m*.5)*(w-.182)/m,.529,.294,.049,.877,.048,fruit?mahogany:cedar,'wood')
 g.box(0,.143,.293,w-.235,.11,.078,carbon,'metal')
 g.box(0,1.726,.178,w-.187,.083,.169,honey,'wood')
 for(const s of signs)g.box(s*(w*.5-.18),1.776,.221,.051,1.494,.092,bronze,'metal')
 const cups=Math.max(4,Math.floor(w/.3))
 for(let j=0;j<cups;j++){
    const x=(j+.5-cups/2)*(w-.576)/cups
    const c=fruit?[scarlet,orange,lemon,leaf][j%4]:[jade,cream,honey][j%3]
    g.rod(x,1.908,.249,.086,.285,c,'coat')
    g.rod(x,1.948,.249,.09,.119,pale,'paint')
    g.rod(x,2.068,.249,.051,.054,c,'metal')
    if(fruit)g.rod(x,2.124,.249,.041,.062,pale,'metal')
 }
 // Crushed ice dispensers / covered tea caddies and the till.
 for(const j of [0,1,2]){
    const x=-w*.5+.407+j*.389,c=(fruit?[orange,scarlet,0xffb627]:[sea,fern,0xb19744])[j]
    g.rod(x,1.364,.244,.146,.353,c,'coat')
    g.rod(x,1.573,.244,.157,.064,silver,'metal')
    g.rod(x,1.161,.244,.149,.202,carbon,'metal')
    g.box(x,1.262,.381,.078,.114,.074,white,'paint')
    g.box(x,1.443,.381,.166,.044,.064,cream,'lit')
 }
 const slot=w*.5-.478
 g.box(slot,1.147,.233,.51,.186,.254,steel,'metal')
 g.box(slot,1.322,.221,.452,.241,.071,ink,'metal',-.124,0,-.178)
 g.box(slot,1.326,.253,.367,.159,.018,foam,'lit',-.124,0,-.178)
 if(w>3.25){
    g.box(.511,1.247,.258,.904,.392,.159,mahogany,'wood')
    board(g,key,.511,1.257,.344,.861,.218)
 }
}

function plinth(g,h,colour,span,top){
 steppedPlinth(g,h,top,span,porcelain)
 g.lip(.018,.119,.098,silver,'stone')
 g.lip(top-.147,top+.071,.164,colour,'paint')
 if(g.lod===0)g.lip(top-.222,top-.184,.144,cream,'lit')
}

// A pair of hollow aluminium leaves, pitched up along the spine. The leaf
// bases meet the central stem, while folded hems catch the late sun.
function petiole(g,x,y,z,size,angle,rise,outer,inner){
 const c=Math.cos(angle),s=Math.sin(angle)
 const n=g.lod===2?5:10
 const pt=(u,v,h=0)=>{
   const r=size*u,b=.278*size*v*(.012+Math.sin(pi*u)**.81)
   return [x+r*c-b*s,y+rise*u+.128*size*Math.sin(pi*u)-size*.087*Math.abs(v)*Math.sin(pi*u)+h,z+r*s+b*c]
 }
 const paint=g.mat('coat')
 for(let j=0;j<n;j++){
   const a=j/n,b=(j+1)/n
   for(const k of signs){
     const v=k>0?k:0,w=k>0?0:k
     paint.face(pt(a,v),pt(b,v),pt(b,w),pt(a,w),k===1?outer:inner)
     paint.face(pt(a,w,-.057),pt(b,w,-.057),pt(b,v,-.057),pt(a,v,-.057),fern)
     paint.face(pt(a,k),pt(b,k),pt(b,k,-.057),pt(a,k,-.057),leaf)
   }
 }
 if(g.lod===2)return
 lineRun(g.b,samples(n,u=>pt(u,0,.01)),.019,cream,'paint')
 if(!g.lod)for(const k of signs)for(let i=1;i<5;i++){
    const u=.105+.137*i
    lineRun(g.b,samples(3,t=>pt(u+t*.14,k*t*.88,.01)),.012,leaf,'paint')
 }
}

function apple(g,h){
 const {lod,b}=g
 plinth(g,h,scarlet,1.676,3.084)
 g.deck(3.083,.194,.742,cream)
 g.lip(3.171,3.319,.803,scarlet)
 if(lod<2)g.lip(3.136,3.165,.794,lemon,'lit',.54)
 const edge=g.rim(.788),coat=g.mat('coat'),n=lod===2?3:lod?6:10
 for(let i=0;i<edge.length;i++){
    const a=edge[i],c=edge[(i+1)%edge.length],length=g.sides[i].L
    const count=Math.max(1,Math.round(length/(lod===2?3.15:lod?1.622:1.114)))
    // A raised shoulder, then a shallow dimple. Each panel is tangent to
    // the surveyed eave, including both short sides and all corner arcs.
    const point=(u,v,off=0)=>{
       const [x,z]=between(a,c,u),r=Math.cos(v*pi*.5)
       const lobe=Math.cos(2*Math.atan2(z,x)+.113)*Math.sin(pi*r)
       const height=3.306+1.424*Math.sin(v*pi*.5)+.138*lobe-.232*Math.exp(-r*r*19)
       return [r*x,height+off,r*z]
    }
    coat.grid(count,n,point,(j,k)=>[0xae162f,0xdb2636,0xe73739,0xfb4e37,0xff6244][Math.min(4,Math.floor(k*5/n))])
    if(lod===2)continue
    for(let j=0;j<count;j++){
       if(length<1.012&&i%2)continue
       lineRun(b,samples(n,v=>point(j/count,v*.899,.015)),.018,0xff7961,'coat')
    }
 }
 bar(b,[0,4.297,0],[.057,4.752,.056],.162,roast,'wood')
 bar(b,[.057,4.72,.056],[-.362,5.287,.061],.128,mahogany,'wood')
 petiole(g,-.063,4.846,.052,3.062,.416,.227,0x72bc3b,0x439744)
 petiole(g,-.083,4.836,.084,2.038,3.848,.285,leaf,fern)
 portal(g,null,scarlet,2.325,1.384,3.023,cream)
 const face=south(g).f
 concession(face,lod,'apple',1.267,4.118,true)
 screen(face,lod,'apple',1.29,3.242,.979,3.864,.906,cream)
 if(lod<2){
    fins(face,lod,-2.013,1.712,1.054,2.723,.238,cedar,.214)
    for(const q of g.sides){
       if(q.L<4.294||q.nz>.82)continue
       if(q.nx>.9)screen(q.f,lod,'apple',-.311,2.587,.24,3.734,.902,cream)
       else fins(q.f,lod,0,1.958,q.L*.713,1.977,.196,honey,.289)
    }
 }
}

// Build a continuous floating roof over a convex room. A cutaway between
// the shading canopy and the clerestory exposes the underside from below.
function shell(g,{over,thick,profile,top,soffit,rim,folds,highlight}){
 const lip=g.rim(over),shade=g.mat('paint'),roof=g.mat('coat')
 const {lod}=g,n=lod===2?2:lod?4:8
 for(let i=0;i<lip.length;i++){
   const a=lip[i],c=lip[(i+1)%lip.length]
   const m=Math.max(1,Math.ceil(g.sides[i].L/(lod===2?3.3:lod?1.932:.916)))
   const point=(u,v,dy=0)=>{
      const [X,Z]=between(a,c,u),x=X*(1-v),z=Z*(1-v)
      return [x,profile(x,z)+dy,z]
   }
   const tint=typeof top==='function'?top(g.sides[i],i):top
   roof.grid(m,n,point,tint)
   if(lod<2)shade.grid(m,Math.max(1,Math.round(n/3)),(u,v)=>point(u,v*.249,-thick),soffit,true)
   for(let j=0;j<m;j++){
     const lo=j/m,hi=(j+1)/m
     shade.face(point(lo,0,-thick),point(hi,0,-thick),point(hi,0),point(lo,0),rim)
     if(lod<2&&highlight)shade.face(point(lo,-.001,-thick*.731),point(hi,-.001,-thick*.731),
        point(hi,-.001,-thick*.545),point(lo,-.001,-thick*.545),highlight)
     if(!lod&&folds&&(m>1||!(i%2)))lineRun(g.b,samples(n,t=>point(lo,t*.95,.016)),.017,folds,'metal')
   }
   const inner=(v,y)=>{const [x,z]=between(g.loop[i],g.loop[(i+1)%lip.length],v);return [x,y??profile(x,z)-thick+.03,z]}
   const base=3.149
   for(let j=0;j<m;j++){
     const lo=j/m,hi=(j+1)/m
     shade.face(inner(lo,base),inner(hi,base),inner(hi),inner(lo),carbon)
   }
 }
}

function dawn(g,h){
 const {lod,b}=g
 plinth(g,h,sea,1.381,3.207)
 const spine=(x,z)=>x*.984808-z*.173648
 const profile=(x,z)=>{
    const u=spine(x,z),v=x*.173648+z*.984808
    return 3.873+.143*Math.cos(u*.61)+.838*Math.exp(-.186*(v-.215*u)**2)+.34*Math.sin(.48*u-.192*v)
 }
 // Two leaf planes with contrasting tints and a sinuous glass ridge.
 shell(g,{over:1.129,thick:.233,profile,
    top:s=>s.nz+.235*s.nx>-.04?0x7abc75:0x389e83,
    soffit:honey,rim:cream,folds:cream,highlight:leaf})
 const ridge=(u,v,dy=0)=>{
    const X=(u-.5)*12.586,Z=(v-.5)*1.479+.215*X
    const x=.984808*X+.173648*Z,z=-.173648*X+.984808*Z
    return [x,profile(x,z)+.123+dy+.093*Math.sin(pi*v),z]
 }
 const n=lod===2?8:lod?12:24
 g.mat('glass').grid(n,4,ridge,0x79dfd1,true)
 const strip=g.mat('paint')
 for(const v of [0,1]){
   for(let j=0;j<n;j++)strip.face(ridge(j/n,v),ridge((j+1)/n,v),ridge((j+1)/n,v,-.314),ridge(j/n,v,-.314),cream)
   lineRun(b,samples(n,u=>ridge(u,v,.023)),.054,pale,'paint')
 }
 if(lod<2)for(let j=0;j<=9;j++)lineRun(b,samples(4,v=>ridge(j/9,v,.015)),.027,white)
 portal(g,null,jade,2.442,1.294,3.074,cream)
 const q=south(g)
 concession(q.f,lod,'dawn',-2.099,1.872,false)
 badge(entry(g),'dawn',0,3.533,1.273,2.891,.678,pale)
 if(lod<2){
    fins(q.f,lod,2.451,1.738,1.035,2.688,.166,honey,.218,-1)
    const F=north(g).f
    screen(F,lod,'dawn',0,2.604,.222,2.673,.637,pale)
    for(const s of signs)fins(F,lod,s*2.282,1.996,1.558,2.311,.194,cedar,.221,s)
 }
}

function hide(g,h){
 const {lod}=g
 plinth(g,h,sea,2.158,3.229)
 // Feather-like standing seams open towards the pond. The crown is folded
 // in two, so the far silhouette remains readable from the tea terraces.
 const profile=(x,z)=>{
   const u=x*.938-z*.346,v=x*.346+z*.938
   return 3.889+.0153*v*v+.062*u+.193*Math.cos(.61*u)*Math.sin(.51*v)
 }
 shell(g,{over:1.004,thick:.269,profile,top:(s,i)=>Math.abs(s.nx)>.928?0x61adaf:[0xe5f5eb,pale,white][i%3],
   rim:sea,soffit:honey,folds:steel,highlight:foam})
 portal(g,null,sea,2.344,1.765,3.094,pale)
 badge(entry(g),'bird',0,3.578,1.729,3.427,.817,cream)
 if(lod===2)return
 for(let i=0;i<g.sides.length;i++){
    const s=g.sides[i]
    if(s.dist<2.079)continue
    const x=s.L*.5
    s.f.box(-x,1.88,.112,.114,2.844,.217,honey,'wood')
    if(s.nz>.74){
       s.f.box(0,1.188,.147,s.L+.036,.133,.32,cedar,'wood')
       if(!lod)bar(s.f,[0,.737,.101],[0,1.119,.288],.033,silver)
    }else{
       const qty=lod?1:3
       for(let j=0;j<qty;j++)s.f.box(((j+.5)/qty-.5)*s.L,2.006,.163,.099,2.37,.253,i%2?cedar:honey,'wood',.38)
    }
 }
 for(const s of signs){
    const at=entry(g).at(1.528*s,0,-.096,s*.193)
    at.box(0,1.747,.206,.463,1.894,.17,sea,'paint')
    for(let j=0;j<6;j++)at.box(-.049,2.126-j*.147,.299,.241-.022*(j%3),.059,.027,cream,'paint')
    at.rod(0,2.427,.307,.096,.045,leaf,'coat',pi*.5)
 }
}

function listen(g){
 const {lod,b}=g
 const a=south(g),c=north(g)
 g.wall(0,.306,porcelain,'stone')
 g.windows(.306,4.179,1,1.976)
 g.windows(4.178,8.063,1,1.521)
 mullions(g,.265,4.143,1.976,.199,honey)
 mullions(g,4.237,8.022,1.521,.172,pale)
 sill(g,3.838,.372,.91,sea,cream)
 g.deck(7.96,.293,.846,cream,'paint',pale)
 g.lip(8.108,8.31,.884,sea)
 g.lip(8.306,8.398,.863,bronze)
 const skylight=(u,v,dy=0)=>{
   const X=(u-.5)*21.072,Z=(v-.5)*(5.561+1.667*Math.sin(u*pi))
   const x=X*.998628+Z*.052336,z=Z*.998628-X*.052336
   return [x,8.287+dy+Math.sin(v*pi)**.81*(.883+.517*Math.sin(u*pi)),z]
 }
 const count=lod===2?8:lod?14:26
 g.mat('glass').grid(count,8,skylight,0x67bdc9,true)
 for(const end of [0,1]){
   for(let j=0;j<8;j++){
      const a=skylight(end,j/8),c=skylight(end,(j+1)/8)
      const low=p=>[p[0],8.252,p[2]]
      if(end)g.mat().face(low(c),low(a),a,c,sea)
      else g.mat().face(low(a),low(c),c,a,sea)
   }
 }
 for(let i=0;i<=12;i+=lod===2?3:1)lineRun(b,samples(8,t=>skylight(i/12,t,.012)),.069,white,'paint')
 if(lod<2)for(let j=1;j<=5;j++)lineRun(b,samples(16,u=>skylight(u,j/6,.009)),.033,silver)
 // A suspended slatted gallery on the stage side, not an inaccessible
 // collision deck. Sunlit cinnamon shutters open over the glazing.
 for(const s of [a,c])for(let j=0;j<(s===a?4:6);j++){
   const n=s===a?4:6,w=s.L/n,x=w*(j+.5-n/2)
   const fill=s===c&&j===3
   if(lod===2&&j%2)continue
   if(fill||s===a&&j%2===1){
      fins(s.f,lod,x,6.098,w*.716,3.673,.452,cedar,.288,j%2?1:-1)
   }else{
      s.f.box(x-w*.408,6.071,.124,.288,3.751,.349,cedar,'wood')
      if(lod<2)for(let k=0;k<3;k++)s.f.box(x,7.562-k*.167,.212,w-.084,.092,.396,honey,'wood',0,0,-.174)
   }
 }
 portal(g,null,sea,3.768,1.893,3.417,cream)
 badge(entry(g),'listen',0,4.076,1.861,4.248,1.032,cream)
 canopy(a.f,lod,-3.658,4.092,8.821,1.485,sea,cream,.418)
 concession(a.f,lod,'listen',-3.664,5.522,false)
 screen(c.f,lod,'listen',-.886,4.147,1.085,4.619,1.117,cream)
 if(lod===0)for(const s of g.sides){
   if(s.L>2.35)continue
   s.f.box(0,2.19,.128,.096,3.359,.244,honey,'wood',.36)
 }
}

const shops=new Map([['林檎气泡屋',apple],['晨露茶亭',dawn],['浅坂观鸟站',hide],['听泉咖啡',listen]])
export function pavilions(b,h,lod){
 const draw=shops.get(h.name)
 if(!draw)return false
 const g=plan(b,h,lod)
 draw(g,h)
 g.close()
 return true
}
