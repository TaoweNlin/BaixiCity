import * as T from 'three'
import {both,PI,X,Z,bolt,slats,bevelRect,tube,stamped,swatch,waveMark,label,
  ink,graphite,iron,slate,orange,gold,ice,alloy,steel,rubber} from '../craft/assembly.js'

const rail=0xe69a35,iron2=0x364957,cream=0xdcd4c1
function railings(q,span,base=0,y=0){
 for(const h of [.32,.687,1.139])q.cylinder(0,y+h,base,.037,span,h>1?rail:iron,'metal',X)
 for(let k=-span*.5;k<=span*.5+.005;k+=span/Math.ceil(span/1.37)){
   q.cylinder(k,y+.595,base,.039,1.15,rail,'metal')
   q.box(k,y+.153,base,.132,.31,.132,iron2,'metal')
 }
}
function flood(b,x,y,z,span=1.553){
 b.box(x,y,z,span+.155,.182,.417,ink,'metal',.031)
 for(const k of both)b.box(x,y-.103,z+.081*k,span,.082,.098,0xffe7bb,'neon')
}
function controlRoom(b,light,solid){
 const office=b.at(8.885,4.221,9.163,PI)
 office.box(0,1.631,0,5.235,3.357,4.687,0xb7b8ad,'metal',.083)
 office.box(0,3.326,0,5.91,.369,5.39,iron,'metal',.045)
 office.box(0,.381,0,5.33,.819,4.957,iron2,'paint')
 for(const x of [-1.514,0,1.514]){
    office.box(x,1.948,2.351,1.425,1.829,.142,ink,'rubber',.033)
    office.box(x,1.949,2.451,1.31,1.649,.069,x?0x408897:0x377e96,'screen')
    office.box(x,2.465,2.499,1.06,.059,.02,0xb4dfdf,'led')
    office.box(x,1.29,2.513,1.081,.295,.04,0x2f5367,'paint')
    office.box(x,1.503,2.53,.417,.245,.025,0x548a94,'led')
    for(const k of both)office.box(x+k*.737,1.949,2.49,.09,2.11,.192,slate,'metal')
 }
 flood(office,0,3.093,2.584,2.31)
 office.box(0,-.044,2.713,5.749,.184,1.82,iron2,'metal')
 railings(office,5.75,3.517,.049)
 slats(office,-1.5,.398,2.483,.98,.528)
 for(const k of both){
   office.box(k*2.739,.065,1.17,.453,.532,5.17,graphite,'metal')
   office.box(k*2.52,-2.028,1.496,.318,4.145,.421,iron,'metal')
 }
 light(8.67,5.934,6.371,0xa4faff,8,5,'showcase',PI)
 // The open, grated staircase runs along the office's east face.
 const steps=19,top=4.255
 for(let k=0;k<3;k++)solid(8.704,5.393-1.136*k,1.374,1.157,(3+k*3)*top/steps+.113,'gallery.stair.'+k)
 b.box(8.651,4.134,-1.34,1.616,.227,1.337,graphite,'metal')
 for(let k=0;k<steps;k++){
    const d=5.77-k*.356,h=(k+1)*top/steps
    b.box(8.704,h,d,1.167,.109,.394,steel,'metal')
    b.box(8.704,h+.035,d+.201,1.164,.033,.035,k%3?alloy:gold,'paint')
    if(k%3===0)for(const s of both)b.cylinder(8.704+s*.622,h+.554,d,.031,1.165,rail,'paint')
 }
 for(const s of both){
    const x=8.704+s*.622
    b.line([x,.07,5.947],[x,4.059,-.639],.11,iron2,'metal',true)
    for(const n of [.53,1.146])b.line([x,.204+n,5.890],[x,4.217+n,-.669],.041,rail)
 }
}
function banner(parent,b,z,map){
 const x=-9.189
 b.cylinder(x,8.429,z,.049,1.938,iron,'metal',X)
 b.cylinder(-10.39,8.429,z,.074,2.453,steel,'metal',X)
 const geometry=new T.PlaneGeometry(1.548,4.04,12,24)
 const p=geometry.attributes.position
 for(let i=0;i<p.count;i++){
   const u=p.getX(i),v=p.getY(i)
   p.setZ(i,(.071+.077*Math.cos(u*7.4+.07*v))*(.51-.24*v)+.086*Math.sin(2.8*v+z+u))
 }
 geometry.computeVertexNormals()
 const m=new T.MeshStandardMaterial({map,roughness:.799,side:T.DoubleSide})
 const piece=new T.Mesh(geometry,m)
 piece.position.set(x,6.378,z);piece.rotation.y=PI-.39;piece.castShadow=true
 parent.add(piece)
}
function streamers(scene,b){
 const map=swatch(356,960,(g,w,h)=>{
   g.fillStyle='#ffedcc';g.fillRect(0,0,w,h)
   g.fillStyle='#ea6020';g.fillRect(0,0,w,37);g.fillRect(0,h-84,w,84)
   waveMark(g,w*.5,411,251,'#eb651a')
   for(let j=0;j<3;j++)for(let i=0;i<4;i++)waveMark(g,i*164+(j%2?0:-80),892-j*68,186,'#e45c13')
   label(g,'B X   /   0 4',w*.5,499,33,'#bb4b19','center',850)
   for(const x of [13,341])g.fillRect(x,60,2,791)
 },'Day shift pennants')
 for(const z of [-6.22,3.11,8.274])banner(scene,b,z,map)
}
function utility(q,x,y,z){
 bevelRect(q,x,y,z,.724,.878,.309,.059,iron,'metal')
 bevelRect(q,x,y,z+.176,.673,.813,.137,.051,0xc2bbab)
 q.box(x-.063,y+.097,z+.265,.347,.176,.072,ink,'rubber',.014)
 q.box(x-.053,y+.127,z+.303,.24,.052,.011,ice,'neon')
 for(const s of both)bolt(q,x+.264*s,y-.317,z+.261,.032)
 q.box(x+.277,y+.179,z+.255,.096,.116,.106,orange,'paint')
}
export function hall(scene,b,solid,light){
 solid(0,-14.854,24,.56,13,'dock-back')
 solid(0,15.84,24,.4,13,'dock-end')
 b.box(0,5.73,-15.993,24.378,11.46,.425,iron2,'metal')
 b.box(0,10.756,-14.974,24.2,.346,2.117,iron2,'metal')
 for(const side of both)b.box(11.79*side,5.321,-14.851,.457,10.995,2.494,iron2,'metal')
 for(const s of both)b.box(7.57*s,5.562,15.84,9.226,11.321,.425,iron2,'metal')
 b.box(0,8.146,15.84,6.161,5.397,.425,iron2,'metal')
 // Left of the aisle is the service wall. The harbour elevation opens
 // above the loading apron, with a clear clerestory and a roof monitor.
 for(const s of both){
   const x=s*11.781
   solid(x,0,.503,32,12.041,'dispatch.wall.'+s)
   b.box(x,2.048,.67,.464,4.12,30.113,0x434e58,'metal')
   if(s===1)b.box(x,7.933,.689,.467,7.731,30.13,0x75818a,'metal')
   if(s===1){
     for(let z=-13.69;z<15;z+=.688)b.box(s*11.471,6.764,z,.181,5.66,.053,0x465769,'metal')
   }
   const frame=b.at(s*11.224,0,.23,-s*PI/2)
   frame.box(0,4.042,1.294,27.27,.312,3.74,graphite,'metal')
   frame.box(0,4.212,2.994,27.277,.231,.168,iron,'metal')
   frame.box(0,4.124,2.965,27.24,.051,.237,gold,'paint')
   railings(frame,26.94,2.917,4.271)
   for(let i=0;i<11;i++){
     const z=-12.71+i*2.531
     frame.box(z,3.684,1.031,.164,.509,3.821,iron2,'metal')
     frame.line([z,2.267,.167],[z,3.86,2.813],.076,graphite,'metal',true)
     if(i%2===1){
       flood(frame,z,3.862,2.641,1.31)
       light(s*8.41,3.68,s*z+.23,0xffd191,12.2,5.7)
     }
   }
   for(let i=0;i<7;i++){
      const z=-13.26+i*4.309
      const beam=b.at(s*10.992,0,z,-s*PI/2)
      beam.box(0,5.285,0,.44,10.531,.621,iron2,'metal')
      for(const k of both)beam.box(0,5.285,.34*k,.735,10.56,.106,graphite,'metal')
      for(let p=0;p<3;p++){
        const y=3.48+p*2.581
        beam.box(0,y,.4,.863,.482,.105,slate,'metal')
        for(const j of both)bolt(beam,.298*j,y,.473,.061,alloy,false)
      }
      beam.line([0,7.142,.34],[0,10.013,3.672],.143,slate,'metal',true)
      for(const j of both)beam.line([j*.178,7.094,.34],[j*.178,10.054,3.668],.053,graphite,'metal',true)
      if(i%2===0){
        utility(beam,0,5.504,.581)
        for(const offset of [-.147,.115]){
          tube(beam,[[offset,5.17,.669],[offset,4.911,.691],[offset-.271,4.797,.606],[offset-.268,4.111,.608]],.039,offset<0?ink:orange)
        }
      }
      if(s<0){
        b.box(-11.99,6.457,z+.023,.209,5.156,.232,cream,'metal')
        b.line([-11.997,4.253,z+.031],[-11.997,8.536,z+1.38],.077,iron,'metal',true)
      }
      if(s===1){
        b.box(0,10.33,z,22.688,.326,.277,ink,'metal')
        b.box(0,9.897,z,22.283,.172,.226,iron,'metal')
        for(let x=-10.3;x<10.6;x+=1.36)b.line([x,9.897,z],[x+.673,10.433,z],.055,iron,'metal',true)
      }
   }
   for(let j=0;j<3;j++){
      const x=s*(9.843-j*.374),y=8.15+j*.253
      b.cylinder(x,y,0,.13,26.481,j===0?orange:alloy,'metal',Z)
      for(let z=-12.285;z<13.262;z+=2.619)b.cylinder(x,y,z,.164,.091,graphite,'rubber',Z)
   }
 }
 b.box(5.778,10.78,0,12.83,.289,28.3,slate,'metal')
 // Long strip of exposed laminated skylights and steel mullions.
 for(const x of [-11.68,-8.983,-6.191,-3.401,-.61]){
   b.box(x,10.672,0,.209,.347,28.52,iron,'metal')
   b.box(x,10.472,0,.273,.083,28.533,steel,'metal')
 }
 for(let i=0;i<22;i++){
    const z=-13.236+i*1.28
    b.box(-6.13,10.671,z,11.347,.116,.114,iron,'metal')
    if(i%4===0)b.box(-6.18,10.621,z,11.367,.288,.312,cream,'metal')
 }
 // Secondary luminous strips echo the receiving lane.
 for(const z of [-11.33,-6.51,4.33,9.22]){
   for(const x of [-4.82,4.82]){
     flood(b,x,8.869,z,3.98)
     for(const t of both)b.line([x+t*1.736,8.889,z],[x+t*1.736,10.73,z],.024,rubber)
     light(x,8.636,z,x>0?0xffdfb7:0xd6f5ff,27.4,10.6)
   }
 }
 for(let x=-11.6;x<=11.6;x+=1.222){
    b.box(x,5.289,-15.661,.153,10.42,.26,0x526371,'metal')
    b.box(x,2.183,-15.482,1.082,4.181,.109,steel,'metal')
 }
 for(const d of [-6,0,6]){
    const q=b.at(d,0,-15.24)
    bevelRect(q,0,2.423,.014,5.567,5.105,.681,.447,graphite,'metal',.039)
    bevelRect(q,0,2.401,.316,5.118,4.72,.42,.404,orange,'paint',.048)
    q.box(0,2.076,.531,4.517,4.11,.151,iron,'metal')
    for(let i=0;i<14;i++)q.box(0,i*.286+.109,.596,4.482,.243,.062,0x566574,'metal')
    flood(q,0,5.24,.336)
    const sign=swatch(640,165,(g,w,h)=>{
       g.fillStyle='#173148';g.fillRect(0,0,w,h)
       label(g,d===0?'INBOUND':'BX  /  0'+(d>0?2:3),w*.5,h*.52,89,'#ffde99')
    })
    stamped(scene,sign,d,4.481,-14.63,3.152,.632,0)
 }
 controlRoom(b,light,solid)
 streamers(scene,b)
}
