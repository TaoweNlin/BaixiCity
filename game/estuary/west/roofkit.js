import {ellipse,pi,tau,samples,bar,lineRun,foam,white,pale,porcelain,steel,ink,carbon,lemon,orange,rose,cedar,
  deep,honey,turquoise} from './envelope.js'

// Vary the blade angle along a real cornice. The rear pivot touches the
// slab, and a thin metal rail links the tips to the next bay's bracket.
export function louvers(f,lod,x,y,width,h,col,depth=.829,mod=.88,angle=.663){
 if(lod===2)return
 const n=Math.max(2,Math.round(width/mod/(lod?1.4:1)))
 const ends=[]
 for(let i=0;i<=n;i++){
    const t=i/n,xx=x+width*(t-.5),a=angle*(.814+.507*Math.sin(t*tau+.72))
    const q=f.at(xx,y,.157,a)
    q.box(0,0,depth*.5,.093,h,depth,col,'paint')
    if(!lod){
      q.box(0,0,depth+.018,.097,h,.054,white,'metal')
      for(const m of [-1,1])f.box(xx,y+m*(h*.5-.17),.111,.086,.096,.231,steel,'metal')
    }
    ends.push([xx+Math.sin(a)*depth,y-h*.397,.15+Math.cos(a)*depth])
 }
 if(!lod)lineRun(f,ends,.027,silverRail)
}
const silverRail=0xadc9db
export function garden(g,x,y,z,rx,rz,col=pale,count=11){
 const n=g.lod===2?8:g.lod?12:22
 const basin=ellipse(x,z,rx,rz,n),lo=ellipse(x,z,rx*.94,rz*.94,n)
 g.sweep(lo,y,basin,y+.273,col,'ceramic')
 g.cap(basin,y+.273,0x63863b,'green')
 const bed=ellipse(x,z,rx*.81,rz*.815,n)
 g.sweep(bed,y+.271,bed,y+.471,0x44884b,'green')
 g.cap(bed,y+.471,0x6ca43b,'green')
 if(g.lod===2)return
 for(let j=0;j<count;j+=(g.lod?2:1)){
   const t=(j+.5)/count*tau,w=.77+.18*Math.sin(j*1.11)
   const f=g.b.at(x+.69*rx*Math.cos(t),y+.399,z+.71*rz*Math.sin(t),-t)
   f.put('globe',0,.083,0,.77*w,.544*w,.668*w,j%2?0x71a535:0x49894f,'green')
   if(g.lod)continue
   f.put('globe',-.124,.197,.104,.524,.54,.516,0x87bd44,'green')
   f.put('globe',.137,.23,-.018,.508,.401,.412,j%3?0x4ea961:0xf88398,'green')
 }
}
export function solar(b,lod,x,y,z,w,d,ny=3,yaw=0){
 const p=b.at(x,y,z,yaw)
 for(let j=0;j<ny;j++){
   const D=d/ny-.12,t=p.at(0,0,d*((j+.5)/ny-.5)),rise=.19*D
   t.box(0,.228+rise*.5,0,w,.113,D,deep,'glass',0,0,.182)
   if(lod===2)continue
   for(const s of [-1,1]){
      t.box(0,.204+rise*(.5-s*.468),s*D*.486,w+.036,.121,.062,silverRail,'metal')
      for(const u of [-1,1])t.box(w*.407*u,.091+rise*(.251-s*.164),s*D*.354,.13,.219+rise*(.49-s*.33),.125,carbon,'metal')
   }
   if(!lod){
     const nx=Math.ceil(w/1.538)
     for(let i=0;i<=nx;i++)t.box(w*(i/nx-.5),.237+rise*.5,0,.061,.122,D,silverRail,'metal',0,0,.182)
     for(let i=0;i<2;i++)t.box(0,.284+rise*(.5-.214*(i-.5)),(i-.5)*D*.213,w,.017,.018,steel,'metal')
   }
 }
}

// A cantilevered corrugated canopy. The underside and three boundary
// ribbons are closed separately so both ground and aerial views are valid.
export function vault(g,{x,z,y,w,d,rise=1.62,skew=0,lanes=5,colours=[pale,turquoise],curve=0,lean=0}){
 const high=!g.lod,ny=g.lod===2?3:g.lod?6:12
 const roof=g.mat('paint'),frame=g.mat('metal')
 function p(u,v,dh=0){
    const a=u-.5,c=.5-v
    return [x+w*a+curve*Math.cos(pi*a)*Math.cos(c*pi),y+rise*Math.sin(pi*v)+skew*a+lean*c+dh,z+d*c]
 }
 for(let i=0;i<lanes;i++){
    const a=i/lanes,c=(i+1)/lanes,col=colours[i%colours.length]
    roof.grid(1,ny,(u,v)=>p(a+u*(c-a),v),col)
    if(g.lod<2)roof.grid(1,ny,(u,v)=>p(a+u*(c-a),v,-.137),porcelain,true)
    for(const q of [0,1]){
      const lo=q?c:a,hi=q?a:c
      frame.face(p(lo,q,-.22),p(hi,q,-.22),p(hi,q,.038),p(lo,q,.038),white)
    }
 }
 for(const q of [0,1]){
   const side=(t,y)=>p(q,q?t:1-t,y)
   for(let j=0;j<ny;j++){
     const lo=j/ny,hi=(j+1)/ny
     frame.face(side(lo,-.232),side(hi,-.232),side(hi,.051),side(lo,.051),white)
   }
 }
 if(g.lod===2){
   for(const u of [.14,.86])for(const v of [.117,.883]){
     const a=p(u,v,-.024)
     bar(g.b,[a[0],y-.97,a[2]],a,.157,steel)
   }
   return
 }
 for(let i=0;i<=lanes;i++){
    const u=i/lanes
    lineRun(g.b,samples(ny,v=>p(u,v,.033)),.053,white)
    if(high){
       lineRun(g.b,samples(ny,v=>p(u,v,-.293)),.042,silverRail)
       for(let j=0;j<ny;j+=2)bar(g.b,p(u,j/ny,-.291),p(u,(j+1)/ny,-.081),.027,steel)
    }
 }
 for(const v of [.126,.874]){
    for(const u of [.14,.5,.86]){
      const [a,b,c]=p(u,v,-.094)
      const pt=[a,y-.95,c]
      bar(g.b,pt,[a,b,c],.103,carbon)
      if(high){
        for(const s of [-1,1])bar(g.b,[a,y-.317,c],p(u+.099*s,v,-.157),.048,porcelain)
      }
    }
 }
}

// A hollow three-dimensional emblem: spokes, rim, bearing, dust cap.
export function wheel(b,lod,x,y,z,r,col){
 const f=b.at(x,y,z)
 f.rod(0,0,0,r,.24,col,'paint',pi/2,0,!lod)
 f.rod(0,0,.122,r*.636,.081,white,'paint',pi/2,0,!lod)
 if(lod===2)return
 f.rod(0,0,.182,r*.327,.084,carbon,'metal',pi/2)
 f.rod(0,0,.229,r*.166,.053,lemon,'metal',pi/2)
 if(!lod){
    f.put('ring',0,0,.126,1.743*r,1.743*r,1.103*r,white,'metal')
    for(let i=0;i<8;i++){
       const t=i*pi*.25
       f.box(Math.cos(t)*r*.458,Math.sin(t)*r*.458,.162,.231*r,.087*r,.073,col,'paint',0,t)
    }
 }
}
