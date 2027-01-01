// The east approach is marked by a pair of ceramic sails that rise from
// the two long faces of the tower. Every floor uses the same six survey
// corners. The upper decks step inward towards an oblique equipment roof.
import {PI,Pad,seq,mix,lerp,add,offset,boundary,entryEdge,windowGlass,
        frost,mist,steel,ink,blue,sea,light,sun,coral} from './skin.js'
import {portal} from './lobby.js'
import {sign} from './livery.js'
import {sheet} from './gallery.js'

const shadow=0x214368,pearl=0xf2f2e8,ice=0xcceaf2,beam=0x598099,turq=0x1298aa
const base=7.32,step=3.941,levels=14,top=base+step*levels
const crown=(x,z)=>68.177+.268*x-.066*z
function projection([x,z],t){
 const a=.962-.137*t-.069*t*t+.029*Math.sin(PI*t)
 const c=.956-.116*t+.035*Math.sin(PI*t)
 return [x*a+.871*t-1.217*Math.sin(PI*t),z*c+.247*t+.235*Math.sin(PI*t)*x/17.5]
}
const stepAt=(loop,t)=>loop.map(p=>projection(p,t))
function sample(edge,u,y,d=0){
 const t=Math.max(0,Math.min(1,(y-base)/(top-base)))
 const L=projection(edge.a,t),R=projection(edge.c,t)
 const q=add(lerp(L,R,u),edge.off,d)
 return [q[0],y,q[1]]
}
function head(edge,u,d=0){
 const v=lerp(projection(edge.a,1),projection(edge.c,1),u)
 const [x,z]=add(v,edge.off,d)
 return [x,crown(...v),z]
}

function lobby(b,h,pad,loop,lod){
 const axes=boundary(loop)
 const inner=offset(loop,-2.347)
 for(const [j,r] of axes.entries()){
    const {a,c,l,yaw}=r
    const point=([x,z],y)=>[x,y,z]
    const next=(j+1)%axes.length
    const q=b.at(a[0],0,a[1],yaw)
    if(l>18&&lod!==2){
       // True recessed lobby wall. The vertical arrays behind the glazing
       // are separated from the outer glass by a clear installation bay.
       const A=inner[j],C=inner[next]
       pad.face(point(a,.288),point(c,.288),point(c,5.241),point(a,5.241),frost,sheet)
       pad.face(point(A,.209),point(C,.209),point(C,5.332),point(A,5.332),shadow,'paint')
       pad.face(point(a,.234),point(c,.234),point(C,.234),point(A,.234),mist,'tile')
       pad.face(point(A,5.211),point(C,5.211),point(c,5.211),point(a,5.211),pearl,'paint')
       pad.face(point(a,.211),point(A,.211),point(A,5.252),point(a,5.252),ice,'paint')
       pad.face(point(C,.211),point(c,.211),point(c,5.252),point(C,5.252),ice,'paint')
       for(const t of [-1,1]){
          const rack=q.at(l*.5+t*5.137,0,0)
          rack.box(0,2.201,-1.499,3.567,3.846,.769,blue,'grate')
          rack.box(0,.441,-1.351,3.674,.301,1.16,frost,'metal')
          for(let n=-2;n<=2;n++){
             rack.box(n*.678,2.38,-1.074,.55,3.359,.181,beam,'ribs')
             rack.box(n*.678+.218,2.377,-.995,.042,3.22,.049,light,'lit')
             if(lod)continue
             for(let i=0;i<13;i++){
                rack.box(n*.678,1.02+i*.22,-.976,.33,.115,.037,ink,'rubber')
                rack.box(n*.678-.1,1.023+i*.22,-.939,.061,.051,.039,(i+n)%4?light:sun,'lit')
             }
          }
       }
       q.box(l*.5,2.669,-1.743,5.496,2.379,.521,pearl,'stone')
       sign(q,'marine',l*.5,2.827,-1.458,5.071,1.19)
       q.box(l*.5,4.982,-1.117,l-2.914,.111,.526,0xfff0bc,'lit')
       q.box(l*.5,1.044,-1.146,4.822,1.471,.639,frost,'paint')
       q.box(l*.5,1.361,-.798,4.718,.127,.073,turq,'paint')
    }else pad.grid([[point(a,.179),point(c,.179)],[point(a,5.341),point(c,5.341)]],0x89b2ce,windowGlass(),{
       uv:(i,k)=>[i*Math.max(1,Math.round(l/2.62)),k]
    })
    const spans=lod===2?1:Math.ceil(l/2.655)
    for(let i=0;i<spans;i++){
       const x=i*l/spans
       const X=a[0]+x*r.u,Z=a[1]+x*r.v
       if(Math.hypot(X+h.x-h.entry[0],Z+h.z-h.entry[1])<2.5)continue
       q.box(x,2.707,.075,i?.119:.263,5.384,.184,pearl,'metal')
       if(!lod)q.box(x,.641,.136,.227,1.254,.272,mist,'stone')
    }
    if(lod<2&&l>13){
       q.box(l*.5,4.856,.227,l-.014,.087,.372,steel,'metal')
       q.box(l*.5,4.812,.401,l-.028,.049,.083,light,'lit')
    }
 }
 pad.slab(loop,.006,.281,mist,'stone')
 pad.slab(loop,5.229,1.908,blue,'ribs')
 pad.ledge(loop,5.158,.189,.411,pearl,'metal')
 pad.slab(offset(loop,.68),6.897,.435,frost,'metal')
 if(lod<2){
    pad.ledge(loop,6.787,.111,.649,sea,'paint')
    pad.ledge(loop,6.671,.079,.552,light,'lit')
 }
 const t=entryEdge(h,loop),front=b.at(t.q[0],0,t.q[1],t.yaw)
 portal(front,lod,4.022,null,sea,{h:3.194,canopy:1.934})
 front.box(0,4.641,.151,4.873,1.036,.411,shadow,'metal')
 sign(front,'blade',0,4.64,.375,4.548,.941)
 for(const r of axes){
    if(r.l<18)continue
    const q=b.at((r.a[0]+r.c[0])*.5,0,(r.a[1]+r.c[1])*.5,r.yaw)
    sign(q,'blade',0,6.003,.065,6.114,1.392)
    if(lod===2)continue
    for(const side of [-1,1]){
       const n=Math.floor((r.l*.5-3.863)/.511)
       for(let j=0;j<n;j++)q.box(side*(3.621+j*.512),5.977,.178,.113,1.012,.312,j%5?mist:sun,'metal',side*.434)
    }
 }
}

function sail(pad,r,lod,sense){
 // A single unbroken bent plate. The UV-free back face and the trim
 // returns meet the service ties at every second floor.
 const n=[36,20,10][lod]
 function path(lateral,depth){
    return seq(n,t=>{
       const y=base+(top-base)*t
       const x=.067+.781*t**2.38
       const u=x+lateral*(.099-.064*t+.019*Math.sin(PI*t))
       const k=sense<0?1-u:u
       const h=head(r,k)
       const v=mix(y,h[1]-.692,t**4)
       return sample(r,k,v,depth+.254*Math.sin(t*PI))
    })
 }
 const frontA=path(0,1.013),frontB=path(1,1.013)
 const backA=path(0,.339),backB=path(1,.339)
 const flip=sense>0
 pad.strip(frontA,frontB,pearl,'coat',flip)
 pad.strip(backB,backA,beam,'metal',flip)
 pad.strip(backA,frontA,ice,'paint',flip)
 pad.strip(frontB,backB,shadow,'paint',flip)
 const cap=i=>{
    const q=[frontA[i],frontB[i],backB[i],backA[i]]
    if((i===0)===(sense>0))q.reverse()
    pad.face(...q,pearl,'metal')
 }
 cap(0);cap(n)
 if(lod<2){
   pad.strip(path(.681,1.046),path(.798,1.046),turq,'paint',flip)
   pad.strip(path(.812,1.054),path(.871,1.054),light,'lit',flip)
 }
}
function glazing(b,pad,loop,lod){
 const faces=boundary(loop)
 for(const [j,r] of faces.entries()){
    const n=lod===2?4:levels
    const width=Math.round(r.l/2.711)
    const rows=seq(n,t=>[sample(r,0,base+(top-base)*t),sample(r,1,base+(top-base)*t)])
    const tint=r.l>18?0x75c5df:0xa9d9e9
    pad.grid(rows,tint,windowGlass(),{uv:(i,k)=>[i*width,k*levels/n]})
    const v=lod===2?1:Math.max(2,Math.ceil(r.l/3.274))
    const A=seq(v,t=>sample(r,t,top)),B=seq(v,t=>head(r,t))
    pad.grid([A,B],0x22658c,'glass')
    const line=(u,d)=>seq(n,t=>sample(r,u,base+(top-base)*t,d))
    for(let m=0;m<v;m++){
       const end=m===0,at=m/v
       const w=(end?.207:lod?.079:.061)/r.l
       const depth=end?.308:.161
       const L=line(at-w,depth),R=line(at+w,depth)
       pad.strip(L,R,end?ice:mist,'metal',true)
       pad.strip([L.at(-1),R.at(-1)],[head(r,at-w,depth),head(r,at+w,depth)],end?frost:steel,'metal')
       if(!lod||end){
          const inside=line(at-w,.008)
          pad.strip(inside,L,beam,'metal',true)
          pad.strip(R,line(at+w,.008),end?frost:steel,'metal',true)
       }
       if(!lod&&!end){
          pad.strip(line(at-w*.248,.187),line(at+w*.248,.187),0xe2f5fc,'paint',true)
       }
    }
    if(r.l>18){
       sail(pad,r,lod,r.a[1]>0?1:-1)
       if(lod<2){
          for(let i=1;i<levels;i+=2){
             const t=i/levels
             const u=.067+.781*t**2.38+.5*(.099-.064*t+.019*Math.sin(PI*t))
             const k=r.a[1]>0?u:1-u
             const y=mix(base+t*(top-base),head(r,k)[1]-.692,t**4)
             b.line(sample(r,k,y,.063),sample(r,k,y,.951+.254*Math.sin(t*PI)),.095,steel,'metal',true)
          }
       }
    }
 }
 for(let j=1;j<=levels;j++){
    if(lod===2&&j!==5&&j!==10&&j!==levels)continue
    const t=j/levels,r=stepAt(loop,t),y=base+step*j
    const strong=j===5||j===10||j===levels
    pad.ledge(r,y-.157,strong?.314:.161,strong?.461:.204,strong?frost:beam,'metal')
    if(strong&&lod<2){
       pad.ledge(r,y-.344,.146,.411,blue,'metal')
       pad.ledge(r,y-.201,.061,.478,light,'lit')
    }
    if(!lod&&!strong)pad.ledge(r,y+.006,.064,.197,mist,'metal')
 }
 // Trussed heat exchangers nest against the river and service chamfers.
 for(const r of faces){
    if(r.l<8||r.l>15)continue
    for(const mid of [4.5,9.5]){
       const y=base+step*mid
       const L=sample(r,.084,y,.078),R=sample(r,.916,y,.078)
       const len=Math.hypot(R[0]-L[0],R[2]-L[2])
       const q=b.at((L[0]+R[0])*.5,y,(L[2]+R[2])*.5,Math.atan2(L[2]-R[2],R[0]-L[0]))
       q.box(0,0,0,len,1.572,.323,blue,'grate')
       if(lod===2)continue
       for(const s of [-1,1])q.box(s*(len*.5-.079),0,.206,.164,1.796,.366,pearl,'metal')
       for(let k=-2;k<=2;k++)q.box(0,.308*k,.223,len-.279,.114,.236,k===0?turq:steel,'metal',0,0,.193)
       if(!lod){
          q.box(0,-.837,.312,len,.151,.517,frost,'paint')
          q.box(0,-.876,.567,len-.132,.061,.067,light,'lit')
          for(let k=-2;k<=2;k++)q.box(k*len*.183,0,.344,.067,1.574,.092,ice,'metal')
       }
    }
 }
}
function roof(b,pad,loop,lod){
 const baseLoop=stepAt(loop,1),lip=offset(baseLoop,.487)
 const upper=(x,z)=>crown(x,z)+.331
 pad.cap(lip,upper,ice,'metal')
 for(const [j,r] of boundary(lip).entries()){
    const ends=[r.a,r.c]
    const edge=dy=>ends.map(([x,z])=>[x,crown(x,z)+dy,z])
    const lower=[baseLoop[j],baseLoop[(j+1)%baseLoop.length]].map(([x,z])=>[x,crown(x,z)-.35,z])
    pad.strip(lower,edge(-.351),beam,'metal')
    pad.strip(edge(-.351),edge(.116),pearl,'coat')
    pad.strip(edge(.116),edge(.332),turq,'metal')
    if(lod===0){
       const low=edge(.093).map(p=>[p[0]+r.off[0]*.028,p[1],p[2]+r.off[1]*.028])
       pad.strip(low,low.map(v=>[v[0],v[1]+.061,v[2]]),light,'lit')
    }
 }
 const inner=offset(baseLoop,-.582)
 for(const r of boundary(inner)){
    const ends=[r.a,r.c]
    const pt=y=>ends.map(([x,z])=>[x,upper(x,z)+y,z])
    pad.strip(pt(.011),pt(.394),beam,'metal')
    if(lod<2){
       b.line(...pt(.407),.052,frost,'metal',true)
       const n=Math.ceil(r.l/2.86)
       for(let i=0;i<n;i++){
          const [x,z]=lerp(r.a,r.c,i/n)
          b.box(x,upper(x,z)+.314,z,.092,.632,.093,steel,'metal')
       }
    }
 }
 // Photovoltaic skins are laid directly on the canted roof datum.
 for(let k=-2;k<=2;k++)for(const s of [-1,1]){
    const x=k*3.171+.66,z=2.683*s
    const face=(u,v,dy)=>[x+u,upper(x+u,z+v)+dy,z+v]
    pad.face(face(-1.531,1.926,.092),face(1.531,1.926,.092),face(1.531,-1.926,.092),face(-1.531,-1.926,.092),0x23547b,'glass')
    if(lod===0)for(let j=-3;j<=3;j++)b.line(face(j*.413,-1.899,.111),face(j*.413,1.899,.111),.022,mist,'metal',true)
 }
 const tip=baseLoop.reduce((best,p)=>p[0]>best[0]?p:best)
 const [x,z]=tip
 b.rod(x,72.483,z,.103,1.224,steel,'metal')
 b.rod(x,73.213,z,.163,.319,coral,'neon')
}
export function windTower(b,h,lod,loop){
 const pad=new Pad()
 lobby(b,h,pad,loop,lod)
 glazing(b,pad,loop,lod)
 roof(b,pad,loop,lod)
 pad.commit(b)
}
