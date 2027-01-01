import {seeded,PI,TAU} from '../../library/kit.js'
import {condenser} from '../../library/architecture.js'
import {ring,Skin} from '../shell.js'
import {survey,inside,colors,perimeter,page,milk,dark,green} from './model.js'
import {suite,wall,brickWall} from './glazing.js'
import {shopGlass,displayIndex} from './showroom.js'
import {rooftop} from './roof.js'
import {balustrade} from '../ribbon.js'
import {marque} from '../brand.js'
import {flag} from '../pennant.js'

function setback(b,lower,t,ink,lod,style,planted){
 const y=t.lo,top=lower.hi
 perimeter(b,lower,(q,L,j,a,c,u,v)=>{
    if(L<1.47)return
    const n=Math.max(1,Math.floor(L/3.687)),w=L/n
    for(let i=0;i<n;i++){
       const d=w*(i+.5),x=a[0]+d*u,z=a[1]+d*v
       if(inside(t,x+.535*v,z-.535*u))continue
       const offset=d-L*.5
       if(lod!==2){
          q.box(offset,y+.543,-.128,w+.034,.886,.067,0x68bedd,balustrade())
          q.box(offset,y+1.004,-.131,w+.044,.079,.103,ink.navy,'metal')
          q.box(offset-w*.5+.032,y+.523,-.135,.085,1,.096,ink.navy,'metal')
       }
       if(!planted||inside(t,x+1.24*v,z-1.24*u)||(i+j+style)%4===1)continue
       const c=seeded(j*453+i*7+style*27+1789)
       q.box(offset,y+.181,-.726,w*.956,.363,.732,ink.porcelain,'paint')
       for(let k=0;k<3;k++){
          const r=offset+(k-1)*w*.286
          q.put(lod===2?'globe':'frond',r,y+.55,-.715,w*.434,.78+c()*.27,.81,c.pick([0x84ba47,0x508647,0x389868,0xa7bb56]),'green',0,c()*PI)
          if(!lod){
            for(let l=0;l<4;l++)q.put('globe',r+(c()-.5)*.721,y+.911+c()*.27,-.41-c()*.44,.178,.146,.143,c.pick([0xfff1cb,0xff8576,0xff64ae,0xffc943]),'coat')
          }
       }
       if(!lod&&L>8.8&&i%3===1){
           q.rod(offset,y+.887,-.831,.078,1.74,0x773d34,'wood')
           q.put('frond',offset,y+1.725,-.799,1.51,1.26,1.23,0x7fbc57,'green')
       }
    }
 })
}
function porch(q,profile,w,H,ink,store,lod){
 if(H<2.7)return
 const {style,h,k}=profile
 const heavy=['crystal','gallery','terrace','veranda'].includes(k)
 const span=Math.min(w*.689,heavy?4.32:3.527),height=Math.min(3.004,H-.719),d=heavy?.74:.46
 q.box(0,height*.5,.076,span+.334,height+.031,.203,ink.navy,'metal')
 q.box(0,height*.492,.175,span,height*.966,.037,ink.glass,'glass')
 for(const sign of [-1,1]){
    q.box(sign*(span*.5+.118),height*.5,d*.445,.185,height,d,ink.porcelain,'tile')
    if(!lod){
       q.box(sign*.169,height*.476,.251,.041,.651,.071,0xffd097,'metal')
       q.box(sign*span*.376,height*.5,.204,.051,height,.076,ink.navy,'metal')
       q.box(sign*span*.25,height*.414,.237,span*.45,.054,.011,0xe2f1ed,'lit')
       if(heavy)q.box(sign*(span*.5+.117),height*.5,d*.998,.061,height*.863,.021,0xffe59c,'lit')
    }
 }
 q.box(0,height*.482,.224,.081,height*.964,.077,ink.navy,'metal')
 q.box(0,.036,.476,span+.831,.079,1.01,0xbcc8d8,'stone')
 const broad=heavy?1.32:.934
 if(store&&style%4===1){
    const n=11
    for(let j=0;j<n;j++){
      const f=(j+.5)/n-.5,dye=j%2===1?ink.accent:milk
      q.box(f*w,height+.064,broad,w/n+.008,.145,broad*2.142,dye,'canvas',0,0,.172)
      q.box(f*w,height-.23,broad*2,w/n,.197,.095,dye,'canvas')
      if(!lod)q.rod(f*w,height-.324,broad*2,w*.044, .099,dye,'canvas',PI*.5)
    }
 }else{
    q.box(0,height+.154,broad*.91,w,.224,broad*1.94,heavy?ink.porcelain:ink.accent,'coat')
    q.box(0,height+.021,broad*.889,w-.102,.079,broad*1.868,ink.navy,'metal')
    q.box(0,height+.032,broad*1.86,w-.041,.064,.091,ink.light,'lit')
    if(!lod)for(const sign of [-1,1])q.line([sign*w*.36,height+.167,broad*1.7],[sign*w*.36,height+.775,.042],.022,ink.navy,'metal')
 }
 const heightSign=Math.max(.424,Math.min(.557+.062*w,H-height-.316))
 const showAt=Math.min(height+.341+heightSign*.5,H-.028-heightSign*.5)
 if(h.use!=='住宅'||style%3===0)marque(q,h,w*.949,heightSign,showAt,.259)
 if(lod)return
 if(heavy||style%4===2){
    for(const sign of [-1,1]){
       const x=(w*.5+.251)*sign
       q.box(x,.31,.431,.649,.601,.625,ink.porcelain,'stone')
       q.box(x,.622,.431,.68,.096,.682,ink.navy,'metal')
       for(let i=0;i<7;i++)q.put('frond',x+Math.sin(i*3.97)*.173,.731+i*.072,.42+.117*Math.cos(i*2),.34,.36+.23*i/7,.41,i%2?0x64ac55:0x3b8765,'green',0,i,.16*i-.64)
    }
 }
}
function shopfront(b,profile,t,ink,s,lod,rng){
 const {h,k,style}=profile
 const plant=k==='shed'||k==='utility',home=k==='flats'&&h.use==='住宅'
 const market=!plant&&!home&&h.use!=='办公'
 const H=Math.min(t.hi,h.floors===1?t.hi:t.step)
 const low=Math.min(H*.18,home?.65:market?.328:.22)
 const cap=Math.max(low+.8,H-(market?.583:plant?.733:.437))
 const phase=profile.seed%377
 const wallColor=k==='villa'||home?ink.porcelain:ink.clad
 const hasDisplay=market||h.use==='办公'
 s.facing(t,0,low,plant?ink.navy:dark,'stone',0)
 if(hasDisplay){
   const panels=wall(t,0,low,cap,1,3.6,phase,displayIndex(h,profile.seed))
   s.merge(panels,0xffffff,shopGlass())
 }else if(plant)s.facing(t,low,cap-low,ink.porcelain,'ribs',0)
 else s.merge(wall(t,0,low,cap,1,3.154,phase),wallColor,suite('home',style))
 s.facing(t,cap,H-cap,h.use==='商业'?ink.navy:wallColor,'paint',0)
 const entrance=b.at(h.entry[0],0,h.entry[1],Math.atan2(...h.normal))
 const entryW=Math.min(plant?6.574:market?6.231:5.338,Math.max(2.71,Math.min(t.r.w,t.r.d)*.647))
 if(lod===2){
    entrance.box(0,H-.643,.484,entryW,.526,1.09,ink.accent,'paint')
    return
 }
 porch(entrance,profile,entryW,H,ink,market,lod)
 const dressed=h.zone==='NW'||h.zone==='BF'||h.zone==='DY'
 perimeter(b,t,(q,L,i,a,c,u,v)=>{
    if(L<1.064)return
    const mx=(h.entry[0]-a[0])*u+(h.entry[1]-a[1])*v-L*.5
    const side=Math.abs(-(h.entry[0]-a[0])*v+(h.entry[1]-a[1])*u)
    const main=side<.571&&Math.abs(mx)<L*.5+.793
    // Randomised framing is seeded by the plot, never by streaming order.
    const n=Math.max(1,Math.round(L/(plant?6.126:k==='campus'?3.181:3.704))),unit=L/n
    const a0=-L*.5
    q.box(0,low*.48,.086,L+.089,low*.96,.179,ink.navy,'stone')
    q.box(0,cap+.015,.103,L+.034,.121,.284,ink.navy,'metal')
    const reveal=style%3===1||home
    for(let j=0;j<n;j++){
       const x=a0+(j+.5)*unit
       const solid=!main||Math.abs(mx-x)>entryW*.5+unit*.311
       if(!main||Math.abs(mx-x+unit*.5)>entryW*.493){
          const w=Math.min(.391,unit*.147)*(reveal?1.439:.661)
          q.box(x-unit*.5,H*.5,.045,w,H,.246,reveal?ink.porcelain:ink.navy,'paint')
          if(!lod&&reveal)q.box(x-unit*.5,H*.46,.182,w*.682,H*.872,.101,ink.clad,'tile')
       }
       if(!solid||unit<1.2)continue
       if(plant){
         const p=unit*.807
         if(j%3===0&&L>7.83){
            q.box(x,cap*.5,.108,p,cap,.19,ink.navy,'metal')
            q.box(x,cap*.48,.203,p-.14,cap*.943,.093,0x819db9,'ribs')
            q.box(x,cap*.789,.267,p-.28,.481,.086,ink.glass,'glass')
            if(!lod)for(const sign of [-1,1]){
              q.box(x+sign*p*.47,.65,.331,.118,1.303,.23,0xffbe36,'paint')
              q.box(x+sign*p*.47,.73,.46,.128,.143,.043,dark,'paint')
            }
         }else{
            q.box(x,cap*.582,.117,p,.384*cap,.185,dark,'metal')
            q.box(x,cap*.582,.211,p-.132,.354*cap,.064,ink.glass,'glass')
         }
       }else if(hasDisplay&&L>2.18){
         const roll=cap-.346
         const styleType=style%5
         if(styleType!==2||dressed){
           const d=styleType===0?1.546:1.071
           const color=styleType===4?ink.wood:j%4===1&&style%2?ink.porcelain:ink.accent
           const p=unit-.07,slant=styleType===1||styleType===3?.242:0
           q.box(x,roll,d*.5,p,.119,d,color,slant?'canvas':'paint',0,0,slant)
           q.box(x,roll-.042-slant*d*.5,d-.018,p,.168,.059,color,'paint')
           if(!lod){
              q.box(x,roll-.097,d*.58,p*.91,.042,.074,ink.light,'lit')
              if(slant&&style%2===1)for(const d0 of [-.405,-.205,0,.205,.405])q.box(x+d0*p,roll+.067,d*.5,.09*p,.016,d*1.024,milk,'canvas',0,0,slant)
              if(j%4===0&&unit>1.7&&H>3.76&&i%2){
                 const blade=q.at(x,0,.483,PI*.5)
                 blade.box(0,3.105,0,1.215,1.079,.173,ink.navy,'metal')
                 for(const side of [-1,1]){
                    const face=blade.at(0,3.105,side*.114,side===1?0:PI)
                    face.box(0,0,0,1.053,.932,.08,color,'lit')
                    face.put('ring',0,0,.058,.582,.582,.857,milk,'lit')
                    face.box(0,.001,.065,.104,.527,.062,milk,'lit',0,.72)
                 }
              }
           }
         }
         if(!lod){
           q.box(x,1.468,.041,.071,Math.min(2.786,H-.26),.142,ink.navy,'metal')
           q.box(x,2.317,.091,unit-.093,.044,.178,ink.navy,'metal')
           if(market&&rng()<.27){
              q.box(x,.285,.398,unit*.653,.567,.671,ink.porcelain,'stone')
              for(let s=-1;s<=1;s++){
                 const X=x+s*unit*.21
                 q.put('frond',X,.691,.412,unit*.256,.517+rng()*.42,.726,rng.pick([0x319270,0x508e4e,0x8fbe46]),'green')
                 q.put('globe',X+.14,.924,.532,.222,.184,.237,ink.accent,'lit')
              }
           }
         }
       }
    }
    if(!lod&&plant&&L>12&&cap>3.984){
       for(const sign of [-1,1]){
          const u=sign*(L*.5-.417)
          q.rod(u,H*.5,.218,.071,H,ink.navy,'metal')
          for(let y=1;y<H;y+=1.91)q.rod(u,y,.218,.093,.062,ink.porcelain,'metal')
       }
    }
 })
}
function homeGallery(q,y,L,step,ink,lod,style,j,seed,tall){
 const canopy=style%4>1,col=canopy?ink.porcelain:ink.clad
 const lip=canopy?1.116:.879
 q.box(0,y+.046,lip*.47,L,.205,lip+.144,col,'paint')
 q.box(0,y+.927,lip,L,.098,.125,ink.navy,'metal')
 q.box(0,y+.516,lip,L-.097,.811,.064,canopy?ink.glass:0x8cc8e6,style%2===0?'glass':balustrade())
 if(!lod){
    const n=tall?2:3
    for(let k=0;k<=n;k++){
       const x=L*(k/n-.5)
       q.box(x,y+.547,lip,.06,.98,.068,ink.navy,'metal')
    }
    for(const sign of [-1,1])q.box(sign*L*.486,y+.469,lip*.44,.072,.951,lip*.967,col,'metal')
    if((seed+j)%3<1){
       q.box(0,y+.976,lip-.114,L*.832,.273,.371,ink.wood,'wood')
       for(let i=0;i<4;i++){
           const x=L*(i-1.5)*.192
           q.put('frond',x,y+1.239,lip-.112,.738,.438,.463,i%2?0x70aa49:0x5f9b5b,'green')
           if(i%2)q.put('globe',x+.059,y+1.397,lip-.064,.19,.158,.166,0xff7192,'paint')
       }
    }
 }
}
function facade(b,profile,t,ink,s,lod,start,end,n,first){
 const {k,style,h}=profile
 const home=k==='flats',campus=k==='campus'||k==='villa'||k==='utility'
 const crown=k==='crystal'||k==='spinnaker',hotel=k==='veranda'
 const tall=h.floors>7
 const key=home?'home':campus?'school':crown?'office':hotel?'hotel':'retail'
 const mainColor=home||campus||hotel?ink.porcelain:ink.glass
 const unit=home?3.134:campus?2.644:hotel?2.42:crown?1.883:2.064
 const mesh=wall(t,0,start,end,n,unit,profile.seed%791,first)
 s.merge(mesh,mainColor,suite(key,style))
 const vertical=k==='spinnaker'||style%6===2||style%6===4
 const salon=style%3===1
 const balcony=home||hotel
 const thick=campus||salon
 const levels=(end-start)/n
 if(lod===2){
   for(let i=0;i<n;i++){
      if(!vertical||i%3===0)s.facing(t,start+levels*i,Math.min(levels*.247,thick?.548:.21),vertical?ink.navy:ink.porcelain,'paint',.048)
   }
 }
 perimeter(b,t,(q,L,k0,a,c,u,v)=>{
    const slim=L<1.145
    const line=L>4.123
    const count=Math.max(1,Math.round(L/(vertical?3.83:home?3.744:4.192))),w=L/count
    const plate=vertical&&k0%3!==1||thick&&k0%2===1
    const H=end-start
    const core=(profile.seed%100+k0*13)%8
    if(lod!==2){
       for(let j=0;j<n;j++){
          const y=start+j*levels
          const how=thick?.34:vertical?.16:hotel?.32:.286
          const high=vertical&&j%3===2?.335:how
          const thickness=thick?.572:vertical?.216:hotel?.673:.461
          q.box(0,y+high*.34,.064,L+.056,high,thickness,vertical&&j%3!==2?ink.navy:ink.porcelain,'coat')
          if(!lod&&!slim&&line){
             q.box(0,y+high*.797,.062+thickness*.5,L,.041,.064,ink.navy,'metal')
             if(j%3===0&&vertical)q.box(0,y-.104,.13+thickness*.5,L,.049,.066,ink.light,'lit')
          }
       }
    }
    if(slim)return
    if(line){
       // Solid bathroom cores, stair towers, rain fins and sunshades alternate
       // with open window bays. Keep them between tiers at a fixed address.
       if(plate&&L>7.86&&(!crown||k0%2===1)){
          const dir=core>3?1:-1,shape=dir*L*(home?.253:core%3===1?.352:.281)
          const baseW=Math.min(L*(campus?.223:home?.125:.169),3.728)
          q.box(shape,start+H*.5,.082,baseW,H,.38,core%3===1?ink.wood:ink.clad,core%3===1?'wood':'paint')
          q.box(shape-dir*baseW*.384,start+H*.5,.301,baseW*.127,H,.167,crown?milk:ink.accent,'paint')
          if(!lod&&H>7)for(let i=-2;i<=2;i++)q.box(shape+baseW*.086*i,start+H*.5,.312,.048,H-.147,.114,ink.navy,'metal')
       }
       if(vertical||home||campus){
          for(let j=0;j<count;j++){
             const x=-L*.5+w*j
             if(lod===2&&j%2)continue
             const width=home?.213:crown?.277:campus?.187:.157
             q.box(x,start+H*.5,.163,width,H+.014,vertical?.687:.44,home?ink.porcelain:ink.clad,'paint')
             if(!lod&&vertical&&j%2===0)q.box(x,start+H*.5,.533,.079,H-.01,.098,crown?ink.light:ink.accent,crown?'lit':'metal')
          }
       }
       if(lod===2)return
       if((home||hotel||style%5===0)&&L>4.435&&n<=21){
          for(let j=0;j<count;j++){
             if(home&&j%3===1&&core%3===1)continue
             const T=q.at((j+.5)*w-L*.5,0,0)
             for(let m=0;m<n;m++){
                const y=start+m*levels
                if(y<2.928||(core+m+j)%5===0||!balcony&&((j+m)%3||m===1))continue
                homeGallery(T,y,w-.271,levels,ink,lod,style,m,j,tall)
             }
          }
       }else if(campus&&L>6){
          for(let i=1;i<n;i++){
             const y=start+i*levels
             q.box(0,y+.012,.372,L,.146,.894,ink.accent,'paint')
             q.box(0,y+.071,.834,L,.203,.092,ink.porcelain,'coat')
             if(!lod)for(let j=0;j<count;j++)q.line([w*(j+.5)-L*.5,y,.774],[w*(j+.5)-L*.5,y+.638,.043],.033,ink.navy,'metal')
          }
       }
       if(!lod&&L>6&&campus&&k0%3===0&&H>4.1){
          condenser(q,L*.5-.796,start+H*.537,.311,.934)
       }
    }
 },.269)
}
function factory(b,h,profile,t,ink,s,lod,lo,hi){
 const n=Math.max(1,Math.floor((hi-lo)/4.54))
 const pitch=(hi-lo)/n
 for(let i=0;i<n;i++){
    const cur=lo+pitch*i,V=cur+pitch
    s.facing(t,cur,pitch*.61,ink.clad,'ribs',0)
    s.facing(t,cur+pitch*.61,pitch*.34,ink.glass,'glass',0)
    s.facing(t,V-pitch*.05,pitch*.05,ink.navy,'paint',0)
 }
 if(lod===2)return
 perimeter(b,t,(q,L)=>{
    const n=Math.max(1,Math.round(L/5.61)),unit=L/n
    for(let j=0;j<n;j++)q.box(unit*j-L*.5,(lo+hi)*.5,.133,.251,hi-lo,.461,ink.navy,'metal')
    q.box(0,hi-.233,.129,L,.267,.529,ink.accent,'paint')
 },.75)
}
export function building(b,h,lod){
 const profile=survey(h),ink=colors(profile),s=page(b),{k,style,levels}=profile
 const rnd=seeded(profile.seed+531)
 const lobby=levels[0]
 if(k==='shed'){
   const y=Math.min(lobby.hi,4.727)
   shopfront(b,profile,{...lobby,step:y,hi:y},ink,s,lod,rnd)
   if(lobby.hi-y>.025)factory(b,h,profile,lobby,ink,s,lod,y,lobby.hi)
 }else{
   shopfront(b,profile,lobby,ink,s,lod,rnd)
   for(const t of levels){
     const cut=t.j===0?1:0
     if(t.qty>cut)facade(b,profile,t,ink,s,lod,t.lo+cut*t.step,t.hi,t.qty-cut,t.start+cut)
   }
 }
 for(let i=0;i<levels.length;i++){
    const t=levels[i],y=t.hi
    if(i<levels.length-1){
       const next=levels[i+1]
       s.cap(t,y,ink.porcelain,'stone')
       setback(b,t,next,ink,lod,style,k!=='crystal'&&style%4!==1)
    }
    const thick=style%2===1||i===0&&k!=='flats'
    const paint=i===0&&style%4===0?ink.accent:ink.porcelain
    const wh=thick?.493:.286
    const width=k==='shed'?.334:thick?.731:.52
    if(lod===2&&t.p.length>=16){
       s.facing(t,y-wh+.079,wh,paint,'paint',.116)
    }else{
       ring(b,t.p,y-wh+.079,wh,width,paint,'coat')
       if(lod!==2){
          ring(b,t.p,y-wh-.077,.137,width*.794,ink.navy,'metal')
          if(!lod)ring(b,t.p,y-wh+.123,.042,width+.065,ink.light,'lit')
          for(const hole of t.holes)ring(b,hole,y-.343,.397,.38,paint,'coat')
       }
    }
 }
 rooftop(b,h,profile,s,ink,lod)
 s.flush()
}
