// Two equal rail spans, one jib in work position and one raised. The
// A-frame stay, trolley and ladder remain articulated in the raised pose.
// Coordinates are local to the centre of each quay crane's two railways.
import {PI,turn,ink,mist,frost,blue,steel,azure,sea,sun,coral,light,pane,lattice,pipe} from './skin.js'
import {sign} from './livery.js'

const white=0xebf7f7,slate=0x164a74,amber=0xff9e12
function wheels(frame,lod,end,rail,color){
 // A shore crane travels parallel to the cope. Each bogie carries three
 // steel wheels on the same east/west track as the next portal.
 const s=-rail,z=0,x=0
 const p=frame.at(end*3.96,0,rail*6.455,PI*.5)
 p.box(x,.875,z,.956,.71,3.715,color,'paint')
 p.box(x,1.295,z,.969,.193,3.264,blue,'metal')
 if(lod===2){
    p.box(x,.347,z,.852,.398,3.147,steel,'metal')
    return
 }
 p.box(x,1.506,z,1.147,.238,1.755,mist,'metal')
 for(let i=-1;i<=1;i++){
   const o=z+i*1.257
   p.rod(x,.551,o,.42,1.024,ink,'metal',0,PI*.5)
   p.rod(x+s*.557,.551,o,.302,.107,steel,'metal',0,PI*.5)
   if(!lod){
     p.rod(x+s*.62,.551,o,.147,.068,mist,'metal',0,PI*.5)
     p.rod(x+s*.651,.551,o,.083,.059,sun,'metal',0,PI*.5)
     p.box(x+s*.48,1.072,o,.079,.186,.74,ink,'paint')
     p.box(x+s*.524,1.067,o,.031,.092,.632,light,'lit')
   }
 }
 if(!lod)for(const k of [-1,1]){
    p.box(x,.827,z+k*1.92,.671,.485,.147,steel,'metal')
    p.box(x,.82,z+k*2.026,.476,.278,.068,sun,'paint')
 }
}
function rail(p,lod,a,c,r=.038){
 const dist=Math.hypot(c[0]-a[0],c[1]-a[1],c[2]-a[2])
 const posts=Math.ceil(dist/(lod?3:1.78))
 for(const y of lod?[1.071]:[.544,1.071])
   p.line([a[0],a[1]+y,a[2]],[c[0],c[1]+y,c[2]],r,sun,'paint',true)
 for(let j=0;j<=posts;j++){
   const t=j/posts
   p.box(a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t+.546,a[2]+(c[2]-a[2])*t,r*2,1.077,r*2,white,'paint')
 }
}
function keeper(p,lod,y,z){
 const q=p.at(0,y,z)
 q.box(0,.316,0,2.15,.65,2.75,white,'paint')
 q.box(0,1.338,0,2.063,1.514,2.641,pane,'glass')
 q.box(0,2.155,0,2.398,.259,3,slate,'metal')
 q.box(0,2.297,0,2.182,.091,2.833,white,'paint')
 if(lod)return
 for(const s of [-1,1]){
   q.box(s*1.065,1.312,0,.097,1.445,.098,white,'paint')
   q.box(s*1.079,.195,0,.058,.12,2.488,sea,'lit')
   q.box(s*.768,2.384,.83,.298,.064,.448,sun,'lit')
   for(const k of [-1,1])q.box(s*1.023,1.338,k*1.317,.123,1.529,.123,white,'paint')
 }
 q.box(0,2.51,-.462,1.32,.442,.887,steel,'ribs')
 q.rod(.784,2.74,-.852,.054,.94,ink,'metal')
 q.rod(.784,3.21,-.852,.097,.121,coral,'neon')
}
function support(p,lod,color){
 for(const s of [-1,1]){
   const x=s*4
   const z=s*6.455
   // The lower ties span the gauge longitudinally. The centre is clear
   // for a 40-foot carrier, including its end-mounted sensor bars.
   p.box(0,1.708,z,8.64,.671,.867,slate,'metal')
   p.solid(0,z,11.75,1.23,2.11,-.03,'wharf.bogie')
   if(lod<2){
     p.box(0,1.76,z+s*.442,7.947,.122,.049,light,'lit')
     p.box(0,1.371,z,5.787,.263,.691,steel,'metal')
     p.box(0,1.173,z,5.64,.133,.748,sun,'paint')
     if(!lod){
       for(let j=-4;j<=4;j++)p.box(j*.53,1.379,z+s*.353,.196,.257,.024,sun,'paint',0,-.483)
       for(const dir of [-1,1]){
         p.rod(2.641*dir,1.683,z+s*.486,.12,.242,coral,'lit',PI/2)
         p.rod(2.641*dir,1.683,z+s*.43,.174,.218,ink,'metal',PI/2)
       }
     }
   }
   for(const t of [-1,1]){
      wheels(p,lod,s,t,color)
      p.solid(s*3.684,t*5.47,1.389,2.64,6.708,2.09,'wharf.leg')
      const a=[x,1.597,t*6.461],c=[s*2.431,16.452,t*3.456]
      p.line(a,c,.518,white,'paint',true)
      p.line([x,2.58,t*6.261],[x*.88,7.68,t*5.24],.567,color,'paint',true)
      if(lod<2){
         p.line([s*.527,1.972,6.435*t],[x*.925,6.118,5.421*t],.18,slate,'metal',true)
         p.box(x,2.491,t*6.37,1.273,.876,1.357,steel,'metal')
         p.box(x,2.882,t*6.37,1.35,.123,1.469,sun,'paint')
         const u=[s*3.708,10.136,t*4.842],v=[s*3.121,15.778,t*3.726]
         p.line(u,v,.094,sea,'metal',true)
      }
   }
   p.box(0,9.318,s*4.88,7.286,.732,1.105,color,'paint')
   p.line([s*3.239,9.498,4.687],[s*2.425,16.341,-3.645],.221,white,'paint',true)
   p.line([s*3.239,9.498,-4.687],[s*2.425,16.341,3.645],.202,white,'paint',true)
   if(lod<2){
     p.box(x,9.23,0,1.113,.24,11.324,steel,'grate')
     p.box(s*3.665,9.51,0,.257,.658,10.382,slate,'metal')
   }
   if(!lod)rail(p,lod,[s*4.55,9.343,-5.574],[s*4.55,9.343,5.574])
 }
 p.solid(-4.178,-3.034,1.628,1.67,16.962,0,'wharf.service')
 p.box(-4.178,1.41,-3.034,1.563,2.776,1.665,blue,'metal')
 p.box(0,16.572,0,6.421,1.184,10.944,white,'paint')
 p.box(0,16.921,0,6.56,.333,11.042,slate,'metal')
 if(lod<2){
    // A sealed lift on the inland leg; continuous path to the catwalk.
    p.box(-4.178,9.434,-3.034,1.42,15.01,1.362,blue,'ribs')
    p.box(-4.89,9.456,-3.034,.103,14.874,1.011,sea,'glass')
    p.box(-4.968,1.24,-3.034,.061,2.422,1.137,steel,'ribs')
    p.box(-4.996,2.517,-3.034,.158,.083,1.36,light,'lit')
    p.box(-5.017,1.31,-3.735,.146,.324,.154,sun,'paint')
    for(let k=0;k<=5;k++)p.box(-4.17,2.361+k*2.697,-3.034,1.607,.151,1.538,white,'metal')
    for(const y of [8.786,15.382])p.box(-4.15,y,-3.037,1.715,1.918,1.741,color,'paint')
 }
 if(!lod)for(const s of [-1,1]){
    for(let j=0;j<4;j++)p.box(s*(2.09+.351*j),9.39,5.447,.142,.592,.062,blue,'paint',0,.257)
    p.box(s*1.527,9.022,5.478,1.621,.131,.066,light,'lit')
    p.rod(s*2.71,15.886,s*2.643,.29,.205,steel,'metal')
    p.rod(s*2.71,15.754,s*2.643,.19,.061,0xffeaae,'neon')
 }
}

function spreader(p,lod,y,z,color){
 const cabin=p.at(0,y,z)
 cabin.box(0,.171,0,6.321,.342,2.61,amber,'paint')
 cabin.box(0,.534,0,4.722,.388,1.932,slate,'metal')
 cabin.box(0,.824,0,3.255,.331,.846,color,'paint')
 if(lod===2)return
 for(const s of [-1,1]){
   cabin.box(s*2.99,.063,0,.456,.392,2.773,ink,'metal')
   cabin.box(s*3.184,.084,0,.132,.184,2.719,sun,'lit')
   for(const t of [-1,1]){
      cabin.rod(s*3.091,-.114,t*1.141,.114,.236,steel,'metal')
      cabin.rod(s*1.472,.749,t*.761,.274,.186,white,'metal',PI*.5)
      if(!lod)cabin.box(s*3.127,.34,t*.935,.149,.101,.324,coral,'lit')
   }
 }
 if(!lod){
    for(let j=-5;j<=5;j++)cabin.box(.485*j,.206,1.327,.175,.295,.061,ink,'paint',0,-.582)
    for(const s of[-1,1])cabin.rod(s*1.82,.958,0,.116,.249,sun,'neon')
 }
}
function boom(p,lod,rot,color){
 const hinge=8.421,yy=18.47,reach=28.32
 const u=p.at(0,yy,hinge)
 // Rotate every jib chord and cross-frame around the same two pin centres.
 const c=Math.cos(rot),s=Math.sin(rot)
 const q=(x,y,z)=>[x,yy+c*y+s*z,hinge+c*z-s*y]
 for(const side of [-1,1]){
   const x=side*1.746
   p.line(q(x,0,0),q(x,0,reach),.438,color,'paint',true)
   p.line(q(x,1.813,0),q(x,1.813,reach),.146,white,'metal',true)
   p.line(q(x,0,reach),q(x,1.813,reach),.152,color,'paint',true)
   if(lod<2){
     lattice(p,q(x,.344,0),q(x,.344,reach),q(x,1.81,0),q(x,1.81,reach),22,.093,white,'paint')
     p.line(q(x,-.461,0),q(x,-.461,reach),.066,steel,'metal',true)
     p.line(q(x+side*.462,.059,0),q(x+side*.462,.059,reach),.047,sun,'lit',true)
     p.rod(x,yy,hinge,.589,1.262,blue,'metal',0,PI*.5,!lod)
     p.rod(side*2.415,yy,hinge,.324,.143,white,'metal',0,PI*.5)
     if(!lod){
       for(let j=0;j<=12;j++){
         const d=reach*j/12
         p.line(q(x,1.858,d),q(x,2.792,d),.038,steel,'metal',true)
       }
       p.line(q(x,2.792,0),q(x,2.792,reach),.038,steel,'metal',true)
       p.line(q(x,2.278,0),q(x,2.278,reach),.028,steel,'metal',true)
     }
   }
   // Twin pairs of variable-angle forestays.
   for(const d of [reach*.47,reach*.939]){
      p.line([side*2.003,33.28,4.844],q(x,1.817,d),lod===2?.089:.072,blue,'metal',true)
      if(!lod)p.line([side*2.271,33.28,4.844],q(x+side*.271,1.817,d),.057,steel,'metal')
   }
 }
 p.line(q(-2,.0,reach),q(2,.0,reach),.397,white,'paint',true)
 p.line(q(-2,1.813,reach),q(2,1.813,reach),.142,white,'paint',true)
 if(lod<2){
    for(let i=0;i<=10;i++)p.line(q(-1.726,1.884,reach*i/10),q(1.726,1.884,reach*i/10),.096,white,'metal',true)
    lattice(p,q(-1.726,1.75,0),q(-1.726,1.75,reach),q(1.726,1.75,0),q(1.726,1.75,reach),12,.061,steel,'metal')
    for(const side of[-1,1]){
       p.line(q(side*1.796,1.25,reach),q(side*1.796,1.789,reach),.082,coral,'neon',true)
       p.line(q(side*1.734,-.14,reach-.221),q(side*1.734,-.14,reach+.217),.153,light,'lit',true)
    }
 }
 // Working jib parks seaward. The raised crane's trolley is inside the saddle.
 const parked=rot>.01
 const trolley=parked?7.041:hinge+18.776
 const y=parked?15.67:13.03
 p.box(0,17.68,trolley,4.11,.567,3.863,steel,'metal')
 p.box(0,17.126,trolley,3.818,.543,3.17,blue,'grate')
 for(const side of[-1,1])for(const t of[-1,1]){
    const top=[side*1.503,17.172,trolley+t*1.378],low=[side*1.478,y+.759,trolley+t*.744]
    p.line(top,low,.092,steel,'metal',true)
    if(!lod){
      p.line([side*1.228,17.172,trolley+t*1.378],[side*1.22,y+.759,trolley+t*.744],.053,blue,'metal')
      p.rod(side*1.931,17.875,trolley+t*1.126,.27,.306,slate,'metal',0,PI/2,true)
    }
 }
 spreader(p,lod,y,trolley,color)
 if(lod<2){
    p.box(-2.774,16.969,trolley,1.99,.275,3.72,color,'paint')
    for(const dx of [-.879,.879])for(const dz of [-1.102,1.102]){
      const x=-2.882+dx
      p.box(x,16.556,trolley+dz,.176,.795,.183,steel,'metal')
      if(!lod)p.line([x,16.224,trolley+dz],[x+dx*.076,16.842,trolley+dz*.259],.055,white,'metal',true)
    }
    keeper(p.at(-2.88,0,0),lod,13.926,trolley)
 }
}
export function gantry(b,item,lod){
 const p=b.at(item.x,0,item.z)
 const west=item.name==='岸桥一号机',color=west?0x086bcb:0x059ca7
 support(p,lod,color)
 p.box(0,17.763,-1.884,5.97,1.14,20.47,white,'paint')
 p.box(0,18.793,-1.878,5.608,1.066,20.49,color,'paint')
 p.box(0,20.186,-8.846,5.724,3.17,6.417,white,'paint')
 p.box(0,21.958,-8.847,5.953,.458,6.743,slate,'metal')
 for(const s of [-1,1]){
   p.line([s*2.41,18.745,-4.551],[s*2.071,33.256,4.869],.363,white,'paint',true)
   p.line([s*2.322,18.745,5.412],[s*2.071,33.256,4.869],.457,color,'paint',true)
   p.line([s*2.085,33.256,4.869],[s*2.617,21.849,-11.379],.091,steel,'metal',true)
   if(s>0)p.box(0,32.959,4.81,4.817,.682,1.27,white,'paint')
   if(lod===2)continue
   p.line([s*2.362,24.262,-1.012],[s*2.264,24.262,5.102],.164,slate,'metal',true)
   p.line([s*2.238,29.391,2.042],[s*2.113,29.391,4.947],.132,slate,'metal',true)
   p.box(s*2.938,20.275,-8.901,.181,1.773,5.46,blue,'ribs')
   sign(p,'freight',s*3.041,20.285,-8.921,3.339,1.614,s*PI/2)
   p.rod(s*2.065,33.248,4.833,.609,.984,steel,'metal',0,PI/2,!lod)
   p.rod(s*2.609,33.246,4.833,.283,.11,sun,'paint',0,PI/2)
   p.box(s*3.396,17.611,-1.8,.894,.215,20.408,blue,'grate')
   if(!lod){
     rail(p,lod,[s*3.728,17.715,-11.89],[s*3.728,17.715,8.193])
     rail(p,lod,[s*2.924,22.18,-11.83],[s*2.924,22.18,-5.87])
     p.rod(s*2.622,22.592,-11.413,.427,1.232,sun,'metal',0,PI/2,true)
     p.line([s*2.34,33.215,4.814],[s*2.895,22.372,-11.35],.053,steel,'metal')
     for(let j=0;j<12;j++)p.box(s*3.361,17.737,-11.26+j*1.668,.346,.031,.149,sun,'lit')
   }
 }
 if(lod===2)p.box(0,34.45,4.86,.26,2.218,.26,coral,'lit')
 if(lod<2){
    p.box(0,20.28,-12.103,4.874,2.056,.204,blue,'paint')
    sign(p,west?'hoist1':'hoist2',0,20.29,-12.221,4.742,1.972,PI)
    p.box(0,33.22,5.533,3.745,1.278,.154,blue,'paint')
    sign(p,west?'hoist1':'hoist2',0,33.221,5.632,3.582,1.226)
    p.box(0,33.993,4.811,4.967,.248,2.215,slate,'grate')
    p.rod(0,34.637,4.858,.11,1.203,steel,'metal')
    p.rod(0,35.378,4.858,.19,.449,coral,'neon')
    if(!lod){
      p.box(0,22.612,-8.684,3.145,.91,3.862,steel,'ribs')
      for(const x of [-.72,.72])for(const z of [-9.457,-7.843]){
        p.rod(x,23.105,z,.622,.143,ink,'grate',0,0,true)
        p.rod(x,23.187,z,.184,.121,mist,'metal')
      }
      lattice(p,[-2.374,19.424,5.431],[-2.062,32.932,4.883],[2.374,19.424,5.431],[2.062,32.932,4.883],5,.103,mist,'metal')
      for(let j=0;j<11;j++){
         p.rod(-2.97,19.337+j*.459,4.226,.046,.668,mist,'metal',0,PI*.5)
      }
      for(const x of [-3.287,-2.653])p.rod(x,21.672,4.229,.05,4.974,steel,'metal')
      p.box(-2.84,24.044,4.246,1.29,.135,2.491,slate,'grate')
      rail(p,lod,[-3.452,24.118,3.064],[-3.452,24.118,5.486])
    }
 }
 boom(p,lod,west?0:.425,color)
}
