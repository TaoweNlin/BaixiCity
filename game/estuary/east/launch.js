// White Tide 072. Twin demi-hulls on a transversal rail cradle, not a boat
// floating over paving. The rising keels meet the bunks at the same stations.
import {PI,turn,Pad,mix,seq,rounded,pipe,ink,steel,blue,pane,sea,azure,sun,
        frost,mist,light,shell,coral} from './skin.js'
import {sign} from './livery.js'

const chine=0x0a5ac6,shield=0x0b2c48,amber=0xff7c2e
const waterline=.472
const station=(z,k)=>{
 const t=(z+9.86)/20.24
 const a=t**3.21,r=t**5.4
 const centre=1.955-.284*r
 const beam=1.201*(1-.899*r-.062*(1-t)**5)
 const keel=1.229+.714*r+.03*(1-t)**7
 const sheer=3.017+.652*a+.099*(1-t)**5
 return {z,beam,centre,keel,sheer}
}
function dryRail(b,lod){
 b.box(0,.102,0,1.96,.183,36.982,steel,'concrete')
 b.box(0,.238,0,.668,.133,36.923,blue,'metal')
 b.box(0,.329,0,.321,.086,36.901,mist,'metal')
 for(const z of [-17.3,17.21]){
    b.solid(0,z,.875,.773,.841,0,'yard.stop')
    if(lod===2){
       b.box(0,.592,z,.78,.45,.404,sun,'metal')
       continue
    }
    b.box(0,.539,z,.816,.465,.315,sun,'paint')
    b.box(0,.77,z,.842,.184,.545,ink,'rubber')
    for(const x of [-.344,.344])b.box(x,.426,z,.165,.43,.751,sea,'metal')
 }
 for(const x of [-.714,.714])b.box(x,.222,0,.189,.071,36.214,sun,'paint')
 if(!lod){
   for(let i=-19;i<=19;i++){
     const z=i*.913
     b.box(0,.206,z,1.811,.053,.158,0x738391,'metal')
     for(const x of[-.457,.457]){
        b.box(x,.241,z,.268,.104,.178,mist,'metal')
        b.rod(x,.321,z,.055,.061,steel,'metal')
     }
   }
 }
}
function cradle(b,lod){
 for(const s of [-1,1]){
    b.box(s*1.961,.87,.068,.751,.493,13.421,0x197393,'metal')
    b.box(s*1.961,1.11,.068,.942,.134,13.437,blue,'rubber')
    if(lod===2)continue
    for(let j=-2;j<=2;j++){
       const z=j*2.794,{centre,beam,keel}=station(z)
       const x=centre*s,h=keel-.97
       b.box(x,.97+h*.5,z,beam*.61,h+.054,.612,ink,'rubber')
       for(const side of [-1,1]){
          b.line([x+side*beam*.324,1.025,z],[x+side*beam*.632,keel+.379,z],.211,mist,'metal',true)
          b.line([x+side*beam*.36,keel+.146,z],[x+side*beam*.612,keel+.433,z],.111,blue,'rubber',true)
       }
    }
 }
 for(const z of [-5.482,5.482]){
   b.box(0,.921,z,16.512,.472,.768,amber,'metal')
   // The hull already owns the central 6.6 m contact, so only the
   // exposed arms of the cross carriage need separate collision boxes.
   for(const s of [-1,1])b.solid(s*5.88,z,4.755,.885,.651,.619,'yard.cradle')
   if(lod>1)continue
   for(const x of [-8,8]){
     b.box(x,.893,z,.948,.604,2.812,steel,'paint')
     b.box(x,1.246,z,1.112,.123,2.967,sea,'paint')
     for(const k of [-1,1]){
       b.rod(x,.649,z+k*.794,.289,1.041,blue,'metal',0,PI/2,true)
       if(!lod)b.rod(x+Math.sign(x)*.532,.649,z+k*.794,.143,.078,mist,'metal',0,PI/2)
     }
     b.box(x,.981,z+1.414,.693,.254,.091,sun,'lit')
   }
   for(const sign of [-1,1]){
     b.box(4.671*sign,.735,z,6.234,.123,.873,steel,'metal')
     b.box(4.671*sign,1.185,z,6.413,.109,.902,mist,'metal')
     if(!lod)for(let j=0;j<12;j++){
       b.box(sign*(3.17+j*.32),.938,z+.41,.122,.386,.037,ink,'paint',0,-.507)
       b.box(sign*(3.17+j*.32),.938,z-.41,.122,.386,.037,ink,'paint',0,-.507)
     }
   }
 }
}
function stem(pad,s,lod){
 const n=lod===0?32:lod===1?18:9
 const stations=seq(n,t=>station(mix(-9.86,10.38,t)))
 const rails=[[0,.093],[.19,.528],[.446,.858],[.48,.89],[.723,.983],[.756,.997],[.93,1],[1,.981]]
 const colors=[shield,blue,light,chine,amber,frost,shield]
 const indices=lod===2?[0,2,4,6,7]:rails.map((_,i)=>i)
 function row(r,side){
   const [a,w]=rails[r]
   return stations.map(({z,beam,centre,keel,sheer})=>[s*centre+side*w*beam,mix(keel,sheer,a),z])
 }
 for(const k of [-1,1]){
   for(let j=1;j<indices.length;j++){
      const a=indices[j-1],b=indices[j]
      pad.strip(row(a,k),row(b,k),colors[b-1],'coat',k>0)
   }
 }
 pad.strip(row(0,-1),row(0,1),ink,'rubber',true)
 pad.strip(row(7,-1),row(7,1),mist,'metal')
 for(const j of [0,n]){
   for(let k=1;k<indices.length;k++){
      const lo=indices[k-1],hi=indices[k]
      const left=row(lo,-1)[j],right=row(lo,1)[j],l=row(hi,-1)[j],r=row(hi,1)[j]
      pad.grid([[left,right],[l,r]],colors[hi-1],'coat',{flip:j===0})
   }
 }
}
function spine(pad,lod){
 const n=lod===0?25:lod===1?14:7
 const rows=seq(n,t=>{
    const z=mix(-9.66,7.79,t)
    const w=2.813-.34*Math.pow(t,5)-.411*Math.pow(1-t,8)
    const y=3.077+.389*Math.pow(t,4)
    return {y,z,w}
 })
 const rail=(k,h)=>rows.map(({y,z,w})=>[k*w,y+h,z])
 pad.strip(rail(-1,0),rail(1,0),shell,'paint')
 pad.strip(rail(-1,-.483),rail(1,-.483),steel,'metal',true)
 for(const side of [-1,1])pad.strip(rail(side,-.483),rail(side,0),frost,'paint',side>0)
 for(const j of[0,n]){
    const {w,y,z}=rows[j]
    pad.grid([[[-w,y-.483,z],[w,y-.483,z]],[[-w,y,z],[w,y,z]]],frost,'paint',{flip:j===0})
 }
}
// Wrapped superstructure. A slightly raked screen, split forward brow and
// solid coamings at either side of the deck.
function pilothouse(p,pad,lod){
 const n=lod===2?1:4
 const rim=(w,d,cz,r,y)=>rounded(0,cz,w,d,r,n).map(([x,z])=>[x,y,z])
 const base=rim(4.579,9.97,-.43,.691,3.031)
 const lip=rim(4.481,9.28,-.45,.849,3.979)
 const glass=rim(4.293,8.841,-.47,.903,4.107)
 const visor=rim(4.733,9.417,-.47,1.021,5.273)
 const roof=rim(4.946,9.681,-.47,1.074,5.433)
 const over=rim(4.712,9.433,-.466,1.054,5.631)
 const span=(a,b,c,m)=>pad.grid([[...a,a[0]],[...b,b[0]]],c,m,{wrap:true})
 span(base,lip,frost,'coat');span(lip,glass,shield,'rubber')
 span(glass,visor,0x155478,'glass');span(visor,roof,amber,'coat')
 span(roof,over,frost,'paint')
 pad.cap(over.map(([x,y,z])=>[x,z]),5.631,frost,'coat')
 if(lod>1)return
 for(const s of [-1,1]){
    for(let j=-2;j<=2;j++){
       const z=-.47+1.492*j
       p.line([s*2.138,4.091,z],[s*2.394,5.324,z+.087*j],.055,shield,'metal',true)
    }
    p.box(2.281*s,3.759,-.526,.086,.202,8.112,azure,'paint')
    sign(p,'cat',2.335*s,3.61,-.638,3.26,.697,s*PI/2)
    p.rod(2.166*s,5.682,.319,.131,.137,s===1?coral:light,'neon')
    for(const k of[-1,1]){
       const z=-.47+k*4.419
       p.line([.814*s,4.05,z],[.926*s,5.35,z+.316*k],.062,shield,'metal',true)
    }
    if(!lod){
       const side=p.at(2.273*s,3.643,2.575,s*PI/2)
       side.box(0,0,.04,1.222,.422,.109,shell,'paint')
       side.box(.314,.044,.104,.211,.094,.056,steel,'metal')
       side.box(0,.184,.105,1.09,.024,.079,blue,'metal')
       const stern=p.at(.728*s,4.443,-4.996,PI)
       stern.box(0,0,.059,.976,.728,.161,pane,'glass')
       stern.box(.304,0,.182,.08,.476,.066,frost,'metal')
    }
 }
 p.box(0,5.784,-2.404,2.448,.323,1.963,mist,'ribs')
 p.box(0,5.957,-2.404,2.61,.083,2.114,frost,'metal')
 p.rod(0,6.007,.687,.332,.757,steel,'metal')
 p.rod(0,6.514,.687,.564,.41,frost,'paint',0,0,!lod)
 p.box(0,6.878,.687,2.832,.258,.567,blue,'coat')
 p.box(0,7.029,.687,2.948,.099,.598,frost,'paint')
 p.rod(0,7.236,.687,.048,.431,steel,'metal')
 p.rod(0,7.485,.687,.078,.164,sun,'neon')
 if(!lod){
   for(const s of[-1,1]){
      p.line([s*1.522,5.635,.687],[s*.621,6.849,.687],.047,mist,'metal')
      p.line([1.683*s,5.634,-2.592],[1.773*s,6.915,-2.831],.044,steel,'metal')
      p.box(1.24*s,6.856,.961,.289,.155,.062,0xffdf74,'lit')
      p.box(.641*s,5.716,2.349,1.123,.158,.653,pane,'glass')
      p.rod(.726*s,6.119,-2.571,.439,.276,blue,'grate')
   }
 }
}

function guardrails(p,lod,s){
 const n=lod===0?18:8
 const top=seq(n,t=>{
   const {z,sheer,centre,beam}=station(mix(-9.565,9.958,t))
   return [s*(centre+.674*beam),sheer+1.014,z]
 })
 const lower=top.map(([x,y,z])=>[x,y-.537,z])
 for(let i=0;i<=n;i++){
    const [x,y,z]=top[i]
    p.rod(x,y-.539,z,.038,1.078,mist,'metal')
    if(!lod)p.rod(x,y-1.001,z,.075,.122,blue,'rubber')
 }
 pipe(p,top,.056,frost,'metal',true)
 if(!lod)pipe(p,lower,.03,steel,'metal',true)
 const prow=top[n]
 p.line(prow,[s*1.553,3.631,10.307],.049,mist,'metal')
 const bumper=seq(n,t=>{
   const {z,centre,beam,sheer}=station(mix(-9.655,9.977,t))
   return [s*(centre+beam),sheer-.191,z]
 })
 pipe(p,bumper,.1,shield,'rubber',true)
 const stern=p.at(s*2.022,2.119,-9.86,PI)
 stern.rod(0,0,.087,.472,.213,0x092142,'rubber',PI*.5,0,true)
 stern.rod(0,0,.232,.355,.137,steel,'metal',PI*.5,0,true)
 stern.rod(0,0,.319,.24,.093,ink,'grate',PI*.5,0,true)
 if(!lod){
    for(const z of [-7.79,-5.981,6.48]){
      const h=station(z).sheer
      p.rod(s*2.254,h+.137,z,.111,.297,steel,'metal')
      p.rod(s*2.254,h+.295,z,.176,.074,mist,'metal')
    }
    for(const z of [-4.274,-2.481,1.246]){
      p.line([s*3.186,3.7,z],[s*3.237,2.842,z],.023,blue,'rubber')
      p.rod(s*3.214,2.548,z,.151,.74,amber,'rubber')
      p.rod(s*3.214,2.703,z,.159,.078,frost,'paint')
    }
    p.rod(s*.81,3.439,-7.662,.441,.642,steel,'metal',0,0,true)
    p.rod(s*.81,3.797,-7.664,.53,.123,frost,'metal',0,0,true)
 }
}
function hydrocat(p,lod){
 const pad=new Pad()
 cradle(p,lod)
 for(const s of [-1,1])stem(pad,s,lod)
 spine(pad,lod)
 pilothouse(p,pad,lod)
 if(lod<2){
    for(const s of [-1,1])guardrails(p,lod,s)
    p.box(0,3.483,5.739,1.356,.334,1.237,white,'metal')
    p.box(0,3.673,5.739,1.127,.081,1.093,pane,'glass')
    p.box(0,3.176,-6.172,3.821,.129,.91,amber,'grate')
 }
 pad.commit(p)
}
const white=frost
export function slip(b,item,lod){
 const p=b.at(item.x,0,item.z)
 dryRail(p,lod)
 if(item.name.endsWith('西轨'))hydrocat(p.at(8,0,0),lod)
}
