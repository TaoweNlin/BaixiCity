// Shore-to-ship electricity. Two vented converter sets flank a cable
// handling skid. Every moving drum retains a clear service aisle.
import {PI,turn,Pad,pipe,ink,steel,blue,sea,azure,mist,frost,light,sun} from './skin.js'
import {sign} from './livery.js'
const deep=0x124365,phase=0xed5339,stem=0x168c99,solar=0x205589
function voltage(q,x,y,z,r){
 const pad=new Pad()
 const pt=(u,v,d=0)=>[x+u*r,y+v*r,z+d*r]
 for(const [size,color,o]of [[1,ink,0],[.846,sun,.017]]){
    const k=pad.bucket(color,'paint'),j=k.p.length/3
    k.p.push(...pt(-size*.514,-size*.397,o),...pt(size*.514,-size*.397,o),...pt(0,size*.52,o))
    k.uv.push(0,0,1,0,.5,1)
    k.ix.push(j,j+1,j+2)
 }
 pad.face(pt(.026,.269,.032),pt(-.113,-.032,.032),pt(-.026,-.045,.032),pt(.085,.266,.032),ink)
 pad.face(pt(-.109,-.033,.032),pt(.033,-.036,.032),pt(.117,.048,.032),pt(-.067,.047,.032),ink)
 pad.face(pt(.021,.046,.032),pt(-.071,-.263,.032),pt(-.039,-.277,.032),pt(.109,.045,.032),ink)
 pad.commit(q)
}
function roof(p,lod,w){
 p.box(0,2.851,0,w+.19,.177,3.682,ink,'metal')
 p.box(0,2.97,0,w+.32,.175,3.821,frost,'paint')
 p.box(0,3.132,-.869,w-.323,.128,1.228,steel,'grate',0,0,-.13)
 p.box(0,3.314,-.111,w+.451,.152,3.83,blue,'metal',0,0,-.13)
 for(const side of [-1,1]){
    p.box(side*(w*.5+.163),3.434,-.111,.146,.163,3.85,sea,'paint',0,0,-.13)
    p.box(0,3.434+side*.238,-.111+1.86*side,w+.449,.166,.091,mist,'metal',0,0,-.13)
    p.box(0,2.915,1.917*side,w-.232,.103,.057,light,'lit')
 }
 if(lod===2)return
 const n=5
 const pitch=(w-.061)/n
 for(let j=0;j<n;j++)for(const s of [-1,1]){
    const x=(j-2)*pitch
    p.box(x,3.416+.116*s,-.118+.914*s,pitch-.053,.062,1.757,solar,'glass',0,0,-.13)
    if(!lod){
       for(let k=-2;k<=2;k++)p.box(x+k*.163,3.459+.116*s,-.124+.914*s,.011,.025,1.731,mist,'metal',0,0,-.13)
    }
 }
 for(let j=0;j<6;j++)p.box((j-2.5)*pitch,3.452,-.119,.037,.053,3.618,steel,'metal',0,0,-.13)
}
function converter(p,lod,w,trim){
 p.solid(0,0,w,3.61,3.632,0,'yard.transformer')
 if(lod===2){
    p.box(0,1.431,0,w,2.862,3.51,frost,'paint')
    p.box(0,3.121,-.105,w+.43,.443,3.85,solar,'glass',0,0,-.13)
    for(const s of [-1,1])p.box(-.939*s,1.693,1.783*s,2.799,1.921,.134,deep,'grate')
    return
 }
 p.box(0,.217,0,w+.029,.356,3.621,steel,'concrete')
 p.box(0,.492,0,w+.093,.198,3.676,deep,'metal')
 p.box(0,1.688,0,w-.111,2.296,3.483,frost,'paint')
 roof(p,lod,w)
 for(const s of [-1,1]){
    const q=p.at(0,0,0,s>0?0:PI)
    q.box(-.969,1.651,1.763,2.751,1.844,.143,deep,'grate')
    q.box(1.466,1.651,1.758,1.52,2.102,.115,trim,'paint')
    if(lod===2)continue
    q.box(1.623,1.761,1.843,1.019,.778,.069,frost,'paint')
    voltage(q,1.623,1.762,1.884,.712)
    q.box(.865,1.436,1.893,.117,.51,.11,ink,'rubber')
    q.box(1.518,2.391,1.858,.913,.167,.115,blue,'grate')
    for(let i=0;i<3;i++)q.box(1.262+i*.269,2.385,1.917,.151,.081,.053,[light,sun,mist][i],'lit')
    const n=lod?6:14
    for(let i=0;i<n;i++)q.box(-.969,.835+1.636*i/(n-1),1.854,2.694,.958/n,.142,steel,'metal',0,0,.324)
    for(const x of [-1.411,-.543])q.box(x,1.646,1.945,.081,1.809,.063,mist,'metal')
    if(!lod)for(const x of [-2.421,.527,2.369]){
       q.box(x,1.666,1.783,.089,2.145,.132,mist,'metal')
       for(const y of [.831,1.238,2.106,2.543])q.rod(x,y,1.859,.024,.071,steel,'metal',PI/2)
    }
    const end=p.at(s*w*.5,0,0,PI/2*s)
    end.box(0,1.658,0,3.322,1.963,.18,trim,'metal')
    sign(end,'marine',0,1.831,.101,2.773,.72)
    for(const x of [-.847,0,.847])end.box(x,1.015,.071,.535,.091,.068,light,'lit')
 }
}

function reel(p,lod,side){
 if(lod===2){
    p.box(0,.41,0,2.274,.649,2.742,blue,'metal')
    p.rod(0,1.606,0,1.085,1.715,side===1?phase:ink,'rubber',0,PI/2)
    return
 }
 p.box(0,.389,0,2.294,.339,2.821,blue,'metal')
 p.rod(0,1.613,0,1.012,1.439,side===1?phase:ink,'rubber',0,PI/2,!lod)
 for(const s of [-1,1]){
    p.rod(s*.718,1.609,0,1.095,.109,side===1?blue:sea,'paint',0,PI/2,!lod)
    p.rod(s*.872,1.609,0,.319,.335,mist,'metal',0,PI/2)
    p.box(s*.883,1.083,0,.272,1.226,.56,steel,'metal')
    p.rod(s*1.051,1.608,0,.208,.131,sun,'metal',0,PI/2)
    if(lod===2)continue
    for(const j of [-1,1])p.line([s*.882,.521,j*.863],[s*.887,1.568,j*.123],.127,mist,'metal',true)
    if(!lod){
      for(let k=0;k<7;k++){
         const t=k*turn/7
         p.line([s*.79,1.609+Math.sin(t)*.413,Math.cos(t)*.413],[s*.79,1.609+Math.sin(t)*1.052,Math.cos(t)*1.052],.052,steel,'metal',true)
      }
    }
 }
 if(lod===2)return
 p.rod(0,.751,1.189,.154,1.814,mist,'metal',0,PI/2,!lod)
 for(const x of [-.765,.765])p.box(x,.627,1.167,.174,.444,.397,sun,'metal')
 if(!lod)for(let k=0;k<10;k++)p.rod(k*.133-.596,1.609,0,1.019,.047,side===1?0xc9372c:steel,'rubber',0,PI/2,true)
 pipe(p,[[.498,1.177,.869],[.487,.958,1.174],[.451,.836,1.518],[.423,.434,1.728],[.316,.183,1.915],[.151,.142,1.967],[-.539,.142,1.967]],.059,side===1?phase:ink,'rubber')
 // Connector rests on its sealed parking socket, clear of the route.
 p.box(-.759,.107,1.967,.598,.151,.478,steel,'metal')
 p.rod(-.658,.205,1.967,.119,.418,blue,'rubber',0,PI/2)
 p.rod(-.819,.213,1.967,.157,.097,sun,'metal',0,PI/2)
 if(!lod)p.box(-.602,.353,1.967,.247,.082,.112,mist,'metal')
}
function protective(p,lod){
 p.box(0,.092,0,1.583,.146,.354,ink,'rubber')
 for(const s of [-1,1]){
   p.rod(s*.638,.583,0,.082,.982,sun,'paint')
   if(lod)continue
   p.rod(s*.638,.624,0,.088,.166,ink,'paint')
   p.rod(s*.638,.173,0,.118,.141,mist,'metal')
 }
 p.rod(0,1.071,0,.086,1.417,sun,'paint',0,PI/2)
 p.rod(0,1.071,0,.088,.657,ink,'metal',0,PI/2)
}
export function shorePower(b,lod){
 const p=b.at(709,0,76)
 // The cable bay door faces the water. Low amber guards are independent
 // of the high-voltage plinth and do not gate the adjacent footway.
 for(const s of [-1,1]){
    converter(p.at(s*5.847,0,0),lod,5.415,s>0?azure:stem)
    reel(p.at(s*1.414,0,-.194),lod,s)
 }
 p.solid(0,0,5.308,3.022,2.696,0,'yard.reels')
 p.box(0,.133,-.196,5.441,.227,3.267,steel,'metal')
 p.box(0,1.485,-1.723,5.281,2.839,.151,deep,'grate')
 p.box(0,2.91,-1.698,5.372,.164,.393,sun,'paint')
 if(lod<2){
    sign(p,'marine',0,1.974,-1.825,4.347,1.11,PI)
    p.box(0,.827,-1.813,4.45,.122,.061,light,'lit')
    for(const s of [-1,1]){
       const x=s*7.413
       for(const side of [-1,1]){
          protective(p.at(x,0,2.445*side),lod)
       }
    }
 }
 for(const s of [-1,1])for(const t of [-1,1])p.solid(s*7.413,t*2.445,1.498,.224,1.153,0,'yard.guard')
 if(lod===2)for(const s of [-1,1])for(const t of [-1,1])p.box(s*7.413,.79,2.444*t,1.437,.497,.117,sun,'metal')
}
