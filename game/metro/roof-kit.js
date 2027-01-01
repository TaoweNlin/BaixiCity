import {seed,min,max,sin,cos} from './region.js'
import {profiles} from './profiles.js'

// Service equipment sits in the usable footprint of the highest address.
// A narrow roof receives a low riser. Its skyline is the building itself.
function project(b,p,signals){
 const {x:X,z:Z,y:Y,c,s}=p
 const spot=(x,y,z)=>[X+c*x+s*z,Y+y,Z-s*x+c*z]
 function box(x,y,z,w,h,d,t,id=0,tan=0){
    b.member(X+c*x+s*z,Y+y,Z-s*x+c*z,w,h,d,c*cos(tan)+s*sin(tan),c*sin(tan)-s*cos(tan),t,id)
 }
 function tube(a,d,width,t){b.stroke(spot(...a),spot(...d),s,c,width,width,t)}
 function beacon(x,y,z){
    box(x,y,z,.357,.416,.387,0xff351a,1)
    signals?.push([...spot(x,y+.198,z),0xff3117,.646,.587])
 }
 return {box,beacon,tube}
}
const light=0xc0c8c4,blue=0x3b5265,cap=0x677b83,steel=0x627180,shadow=0x202a36
const larch=0xaa8055,white=0xe5d8c1,concrete=0x929a93
const finish=[0xb6b5a8,0x60868a,0x9e8674,0x738782,0xb3b7b5,0x939b9e]
const gardens=[0x416449,0x69804b,0x82934d,0x4a7757]
export function roofType(q,p,purpose){
 const {stock,form}=q
 if(!stock||q.name||min(p.w,p.d)<8.37||q.h<19.5)return ''
 const roll=(q.design>>>11)%100
 const size=min(p.w,p.d)
 if(form==='campanile')return 'lantern'
 if(form==='pergola')return 'visor'
 if(stock==='hotel'&&q.h>69&&p.w>12.4&&p.d>10.2&&(roll<77||form==='garden'))return 'lido'
 if((stock==='brick'||stock==='mill')&&roll<73)return size>=12.27?'tank':'chimney'
 if(stock==='homes'&&(roll<58||purpose==='basic'))return size>12.3&&roll<46?'yard':'service'
 if((stock==='masonry'||stock==='glass')&&roll<33&&size>13.28&&q.h>96)return 'fins'
 if(form==='oval'||form==='prism'||form==='kite'||form==='windward')return 'visor'
 if((purpose==='basic'&&roll<77)||(purpose==='utility'&&roll<58))return roll%3===0?'bank':'service'
 return ''
}
// The same equipment can be emitted by resident and streamed batches.
// No additional geometry is attached a second time in the close layer.
export function roofKit(b,q,p,signals,kind){
 const r=seed(q.design^0xd51ca72)
 const {box,beacon,tube}=project(b,p,signals)
 const margin=min(.949,(q.capInset??.94)*1.062)
 const w=p.w*margin,d=p.d*margin,L=min(w,d),side=q.design%2?1:-1
 const [,,,,frame,sill]=profiles[q.skinCode]
 const tint=r.pick(finish)
 const riser=(x,z,a,c,H,color=tint)=>{
    box(x,.223,z,a+.279,.451,c+.284,shadow)
    box(x,H*.5+.219,z,a,H,c,color,4)
    box(x,H+.273,z,a+.298,.226,c+.328,cap)
 }
 function mast(x,z,h,y,heavy=false){
    const W=heavy?.304:.157
    box(x,y+h*.5,z,W,h,W,steel)
    if(heavy)for(let j of [-1,1]){
       box(x+j*.326,y+h*.693,z,.109,h*.268,.338,light)
       box(x+j*.198,y+h*.723,z,.376,.11,.149,steel)
    }
    beacon(x,y+h,z)
 }
 if(kind==='tank'){
    // Braced header water tank, maintenance gallery and two downpipes.
    const X=-w*.132*side,Z=-d*.104,R=min(3.94,L*.192)
    const Y=1.811+r()*1.791,H=R*(1.319+r()*.662)
    const color=r.pick([0xbf8d65,0x826451,0x526e72,0x7d8f96])
    for(const t of [-1,1]){
       const z=Z+t*R*.568
       for(const v of [-1,1]){
          const x=X+v*R*.719
          box(x,Y*.5,z,.218,Y,.218,blue)
          tube([x,.176,z],[X-v*R*.719,Y-.129,z],.125,blue)
       }
    }
    box(X,Y,Z,2.3*R,.281,2.182*R,blue)
    box(X,Y+.511*H,Z,2*R,H,2*R,color,2)
    for(const v of [.113,.838])box(X,Y+v*H,Z,2.067*R,.161,2.067*R,shadow,2)
    box(X,Y+H+.133,Z,R*2.026,.306,R*2.026,steel,2)
    box(X,Y+H+.421,Z,R*1.571,.317,R*1.571,cap,2)
    box(X+R*.724,Y+H+.71,Z,.394,.933,.433,blue,2)
    for(let j of [0,.315]){
       const x=X-R*1.041
       box(x,(H+Y)*.44,Z+j,.189,.923*(H+Y),.197,light)
       box(x+R*.11,(H+Y)*.903,Z+j,R*.299,.197,.194,light)
    }
    riser(w*.243*side,d*.223,min(5.81,w*.203),min(4.55,d*.244),2.877,steel)
    if(q.h>108)mast(w*.24*side,d*.221,4.688,3.219)
 }else if(kind==='chimney'){
    riser(0,0,w*.492,d*.34,1.431,frame)
    for(let j of [-1,1]){
       const x=w*.152*j,H=j===side?4.379:3.166
       box(x,1.43+H*.5,0,.935,H,.937,frame)
       box(x,H+1.42,0,1.268,.32,1.283,light)
       box(x,H+1.635,0,.851,.158,.87,shadow)
    }
 }else if(kind==='visor'||kind==='lantern'){
    const slim=kind==='visor'
    const X=slim?side*w*.107:0,Z=slim?-d*.074:0
    const a=w*(slim?.421:.549),c=d*(slim?.422:.557)
    const H=slim?1.332+r()*1.12:min(6.64,L*.306)
    riser(X,Z,a,c,H,slim?tint:frame)
    if(slim){
       box(X,H+.416,Z,a*1.195,.194,c*1.182,sill)
       box(-side*w*.249,.876,d*.132,w*.134,1.783,d*.409,cap,4)
       for(const j of [-1,0,1])box(-side*w*.249,1.838,d*(.131+.12*j),w*.111,.176,d*.093,shadow)
    }else{
       for(const j of [-1,1])for(const e of [-1,1])box(j*a*.487,H*.611,e*c*.488,.453,H+.31,.457,sill)
       box(X,H+.541,Z,a*1.084,.41,c*1.084,sill)
       box(X,H+.756+H*.153,Z,a*.77,.311*H,c*.773,0x52847f,4)
       box(X,H*1.3+1.071,Z,a*.617,.651,c*.621,0x688d87)
    }
    if(!slim||q.h>144)mast(X,Z,slim?2.725:6.841,slim?H+.415:H*1.3+1.264)
 }else if(kind==='fins'){
    // Lift overruns inside an architectural screen with stepped ends.
    const H=min(L*.756,q.h*.054,14.321)
    const length=w*.571
    riser(0,0,length*.754,d*.353,H*.589,steel)
    for(let j of [-1,1]){
       const z=j*d*.216
       box(0,H*.229,z,length,.311,d*.093,shadow)
       box(0,H*.596,z,length,.395,d*.093,shadow)
       const n=max(5,Math.round(length/1.861))
       for(let k=0;k<=n;k++){
          const x=length*(k/n-.5)
          const h=H*(1.036-.38*Math.abs(k/n-.353))
          box(x,h*.5,z,min(.642,length/(2*n)),h,d*.074,k%3===1?sill:frame)
       }
       box(0,.232,z,length+.529,.511,d*.151,frame)
    }
    mast(-length*.112,.013*d,H*.544+3.7,H*.616)
 }else if(kind==='yard'||kind==='lido'){
    // Accessible residential roofs have a laundry shade and planters.
    // Hotels keep a raised pool and a slim pale coping facing the sea.
    const pool=kind==='lido',Z=-d*.201
    riser(-side*w*.159,Z,min(8.14,w*.368),d*.256,2.76,pool?frame:light)
    box(-side*w*.159,1.643,Z+d*.129,min(5.,w*.243),2.141,.186,0x385165)
    const X=side*w*.211
    for(const sign of [-1,1]){
       box(X+sign*w*.096,1.462,Z,.182,2.924,d*.278,larch)
       box(X,2.869,Z+d*.123*sign,w*.246,.167,.188,larch)
    }
    box(X,3.016,Z,.268*w,.134,.357*d,pool?white:0x77999a)
    const v=d*.17,u=side*w*.046
    if(pool){
       const a=w*.537,c=d*.264
       box(u,.289,v,a+.65,.587,c+.671,white)
       box(u,.593,v,a,.082,c,0x51979d)
       box(u-.044*a,.653,v+.271*c,a*.779,.034,c*.042,0x9be1d6)
       for(const t of [-1,1])box(u-.371*a,.831,v+c*t*.394,.093,.579,.092,light)
    }else{
       for(let j=0;j<4;j++){
          const x=w*(j*.134-.223)
          box(x,.364,v,w*.113,.631,d*.223,concrete)
          box(x,.699,v,w*.098,.216+r()*.528,d*.218,r.pick(gardens))
       }
       box(-w*.04,1.813,v-d*.169,w*.657,.126,.123,steel)
       for(const j of [-1,1])box(-w*.04+j*w*.316,.927,v-d*.169,.117,1.865,.117,steel)
    }
    for(const t of [-1,1]){
       box(w*.344*t,.467,v,w*.057,.95,d*.409,cap)
       box(w*.344*t,1.061,v,w*.064,.471,d*.413,r.pick(gardens))
    }
    if(q.h>133)mast(-side*w*.217,Z,1.802,3.08)
 }else{
    const bank=kind==='bank',z=-d*(bank?.229:.163),x=w*.133*side
    const a=min(12,w*(bank?.683:.396)),c=min(6.31,d*(bank?.184:.313))
    const H=bank?1.369:1.636+min(1.526,q.h*.009)
    riser(bank?0:x,z,a,c,H,tint)
    const n=bank?min(5,Math.floor(w/2.859)):2,L0=min(3.143,w*.649/n)
    for(let j=0;j<n;j++){
       const t=bank?L0*(j-(n-1)*.5):-side*w*.217
       const Z=bank?d*.131:d*(.079+.231*(j-.5))
       const u=bank?L0*.884:min(w*.178,d*.186)
       const v=bank?.373*d:d*.189
       box(t,.598,Z,u,1.211,min(v,bank?u*1.41:3.69),cap)
       box(t,1.261,Z,u*.866,.123,min(v,bank?u*1.31:3.31)*.862,shadow)
       if(!bank||j%2===0)box(t,1.384,Z,u*.496,.157,min(v*.78,u*.496),steel,2)
    }
    for(const t of [-1,1])box(x+t*.243,.307,.129*d,.197,.421,.397*d,light)
    if(q.h>119||q.h>52&&(q.seed&3)===0)mast(x,z,3.063+r()*min(8.73,q.h*.023),H+.379,q.h>164)
 }
}
