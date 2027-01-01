import {BufferGeometry,Float32BufferAttribute} from 'three'
import {drawOnce} from '../../library/kit.js'

const tileW=512,tileH=256,cols=4,rows=7
const navy='#10253c',dark='#061327',ice='#e4f6fc',chalk='#fff8df',teal='#32eee1',amber='#ffb535',red='#ff443e',azure='#0b67ab',sea='#097e8c'
const pi=Math.PI
const legend=[
 ['berth','B-07','白汐港','BAIXI   /   EAST  TERMINAL',navy,teal],
 ['apron','01','装卸平台','FREIGHT  /  CHECKPOINT',azure,teal],
 ['hall','02','转运仓','CUSTOMS  /  TRANSFER',red,chalk],
 ['dock','03','外泊位','OUTER  BERTH  /  07',navy,amber],
 ['warning','!','当心吊物','MOVING  EQUIPMENT',amber,dark],
 ['clear','↗','保持畅通','KEEP  CLEAR',sea,ice],
 ['fuel','fire'],['crate','parcel'],
 ['rule','break'],['scan','screen'],['radio','VDR','航行记录','BX-071  /  RECORDER',amber,dark],
 ['ship','汐鹭号','BX-071','BAIXI  /  COASTAL  SERVICE',navy,ice],
 ['gang','断潮','07','BREAKWATER  /  UNIT',dark,red],
 ['tag','barcode'],['cold','C','冷藏货物','COLD  CHAIN  /  18°',sea,ice],
 ['isolate','!','高压危险','ISOLATE  BEFORE  OPENING',amber,dark],
 ['ramp','B','上岸通道','LINK  BRIDGE',navy,teal],
 ['gate','↓','门禁区域','RESTRICTED  /  ENTRY',navy,amber],
 ['one','A','电力控制','SHORE  POWER  /  01',azure,chalk],
 ['terminal','↳','门禁中控','ACCESS  /  CONTROL',dark,teal],
 ['shut','signal'],['goods','07','白汐物流','BAIXI   CARGO   /   07',azure,ice],
 ['rescue','+','应急救生','RESCUE  /  LIFE  RING',sea,chalk],
 ['noentry','×','临时封锁','SEAL  /  B-07',red,ice],
 ['uplink','RF','信号中继','UPLINK  /  R-12',navy,teal],
 ['winch','↑','货柜吊升','HOIST   /   08',amber,navy],
 ['hoist','08','起重作业','TRAVEL  LIFT   /   24 T',azure,ice],
 ['access','»','应急通道','SERVICE  LANE',dark,amber]
]
const indices=Object.fromEntries(legend.map(([name],i)=>[name,i]))
function atlas(g){
 const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const polygon=(c,...v)=>{g.fillStyle=c;g.beginPath();g.moveTo(...v[0]);for(let i=1;i<v.length;i++)g.lineTo(...v[i]);g.closePath();g.fill()}
 function type(text,x,y,size,width,col=ice,weight=800,align='left'){
    g.font=weight+' '+size+'px "Segoe UI","Microsoft YaHei",sans-serif'
    g.textBaseline='middle';g.fillStyle=col;g.textAlign=align;g.fillText(text,x,y,width)
 }
 function line(x,y,x2,y2,w,c){
   g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke()
 }
 function arc(x,y,r,a,b,w,c){
   g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(x,y,r,a,b);g.stroke()
 }
 function broken(x,y,s){
   g.save();g.translate(x,y);g.scale(s,s)
   arc(0,0,77,-.82,1.98,18,ice);arc(0,0,77,2.32,5.11,18,ice)
   polygon(red,[-112,34],[-35,-32],[0,-5],[74,-64],[25,13],[-8,2],[-33,29])
   polygon(ice,[62,-64],[123,-86],[81,-42])
   g.restore()
 }
 function cylinder(x,y){
  polygon(chalk,[x-89,y],[x,y-89],[x+89,y],[x,y+89])
  polygon(red,[x-83,y],[x,y-83],[x+83,y],[x,y+83])
  polygon(chalk,[x-40,y+9],[x-27,y-23],[x-19,y-8],[x-6,y-52],[x+24,y-17],[x+29,y-25],[x+39,y+9],[x+27,y+26],[x-22,y+28])
  polygon(red,[x-15,y+14],[x+4,y-7],[x+13,y+14],[x+7,y+24],[x-6,y+24])
  box(x-35,y+31,70,6,chalk)
 }
 function bars(x,y,w,h){
   for(let j=0;j<w-9;){
      const d=2+(j*97%5)
      box(x+j,y,d,h*(j%8?.88:1),navy);j+=d+2+(j%3)
   }
 }
 for(let k=0;k<legend.length;k++){
   const [id,code,title,sub,back,fg]=legend[k]
   g.save();g.translate(k%cols*tileW,Math.floor(k/cols)*tileH)
   box(0,0,tileW,tileH,back||navy)
   if(code==='break'){
     box(0,0,512,256,dark);broken(131,128,1.048)
     type('断潮',265,105,89,204,ice)
     type('CUT   THE    TIDE',269,178,19,211,red)
     for(let j=0;j<4;j++)polygon(red,[425+j*13,212],[433+j*13,212],[443+j*13,198],[435+j*13,198])
   }else if(code==='signal'){
     box(0,0,512,256,dark);box(5,5,502,8,red);box(5,243,502,8,red)
     for(let j=0;j<9;j++)box(35,23+j*24,442,1,'#611f38')
     broken(113,127,.7)
     type('SIGNAL LOST',214,73,35,259,red);type('通讯中断',210,146,57,255,ice)
     type('07 /  VDR   —   OFFLINE',215,204,18,232,red)
   }else if(code==='fire'){
     box(0,0,512,256,'#ad302b');cylinder(123,127)
     type('易 燃',242,91,67,221,chalk)
     box(242,143,213,3,ice);type('CLASS  3',242,169,20,213,chalk)
     type('FLAMMABLE',242,198,20,213,chalk)
   }else if(code==='barcode'||code==='parcel'){
     box(0,0,512,256,'#e8e2d2')
     box(21,21,470,43,navy);type(code==='barcode'?'B X  /  4 7 1 0    2 1 G 1':'T R A N S I T    /   B X - 0 7 1',32,44,23,440,ice)
     type(code==='barcode'?'PORT    07':'上  方   ↑  ↑',28,115,59,300,navy)
     bars(27,168,232,54)
     type('FREIGHT     |     88-A',270,184,19,201,navy)
     type('BAIXI         /   SEA LINE',270,213,16,201,navy)
     for(let j=0;j<13;j++)for(let i=0;i<12;i++)if((i*47+j*i*13+j*53)%31<17)box(377+i*7,75+j*6,7,6,navy)
   }else if(code==='screen'){
     box(0,0,512,256,dark)
     for(let j=23;j<500;j+=17)box(j,14,1,221,'#143252')
     for(let j=20;j<235;j+=17)box(17,j,470,1,'#143252')
     box(25,22,30,29,teal);type('BX-071  /  VDR   NETWORK',69,37,23,395,ice)
     for(let j=0;j<3;j++)arc(131,149,25+j*21,0,pi*2,2,'#54abb1')
     line(53,149,209,149,2,'#37a9c9');line(131,69,131,224,2,'#37a9c9')
     polygon('#16656d',[131,149],[185,108],[199,150])
     box(158,137,10,10,teal);box(89,172,10,10,red)
     type('02    /    03',248,99,39,197,teal)
     for(let j=0;j<6;j++)box(247,141+j*13,j===3?130:181+j%3*17,j===5?8:3,j===5?red:'#8db9c5')
   }else{
     const ink=back===amber?dark:ice,lead=back===red?navy:fg
     box(18,16,473,4,ink);box(18,236,473,4,ink)
     type(code,105,113,code.length>2?63:110,153,lead,900,'center')
     line(198,45,198,177,3,ink)
     type(title,221,112,75,241,ink,800)
     type(sub,29,207,22,395,ink,700)
     for(let j=0;j<3;j++)polygon(lead,[430+j*15,218],[439+j*15,218],[449+j*15,191],[440+j*15,191])
   }
   g.restore()
 }
}
const planes=new Map()
export function plate(b,id,x,y,z,w,h,yaw=0,tilt=0,tint=0xffffff){
 if(!Object.hasOwn(indices,id))throw Error('Unknown berth plate '+id)
 let shape=planes.get(id)
 if(!shape){
   const k=indices[id]
   const uv=(u,v)=>[(k%cols+(6+u*(tileW-12))/tileW)/cols,1-(Math.floor(k/cols)+(6+(1-v)*(tileH-12))/tileH)/rows]
   shape=new BufferGeometry()
   shape.name='quay/nameplate/'+id
   const xyz=[],st=[],idx=[],cuts=id==='fuel'?8:1
   for(let j=0;j<=cuts;j++){
     const u=j/cuts,axis=u-.5,phi=axis*w/.331
     for(let i=0;i<2;i++){
        if(cuts===1)xyz.push(axis,i-.5,0)
        else xyz.push(.331*Math.sin(phi)/w,i-.5,.331*(Math.cos(phi)-1))
        st.push(...uv(u,i))
     }
     const a=j*2
     if(j<cuts)idx.push(a,a+2,a+3,a,a+3,a+1)
   }
   shape.setAttribute('position',new Float32BufferAttribute(xyz,3))
   shape.setAttribute('uv',new Float32BufferAttribute(st,2))
   shape.setIndex(idx);shape.computeVertexNormals();planes.set(id,shape)
 }
 const mat=drawOnce('quay/Freight festival and blackout',cols*tileW,rows*tileH,atlas,{unlit:false})
 b.put(shape,x,y,z,w,h,1,tint,mat,tilt,yaw,0)
}
