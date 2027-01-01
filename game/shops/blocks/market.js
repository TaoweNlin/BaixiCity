import * as T from 'three';
import {seeded,PI} from '../../library/kit.js';
import {steel,dark,pale,light} from './skin.js';

let sheet;
function art(){
 const surface=document.createElement('canvas');surface.width=2048;surface.height=1024;
 const c=surface.getContext('2d'),r=seeded(1711);
 const f=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
 const dot=(x,y,r,k)=>{c.beginPath();c.arc(x,y,r,0,PI*2);c.fillStyle=k;c.fill()};
 const txt=(v,x,y,d,k,w)=>{c.font='900 '+d+'px "Microsoft YaHei",Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=k;c.fillText(v,x,y,w)};
 const path=(k,...p)=>{c.fillStyle=k;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()};
 const grad=(y,d,a,b)=>{const g=c.createLinearGradient(0,y,0,y+d);g.addColorStop(0,a);g.addColorStop(1,b);return g};
 const milk='#fff3cf',leaf='#18513e',green='#297557',ink='#172d35',gold='#ffba36';
 const colors=['#d09835','#2a847b','#be4e2a','#773e36','#429654','#134a65','#db785a','#39795e','#d87d1d'];
 const goods=['柚子茶','薄荷','山泉','牛乳','冰饮','可可','蜜桃','绿茶','麦片'];
 const fruit=['#ea8c27','#a3b531','#eb583c','#c2b646','#64a651','#efa528'];
 function pack(x,y,w,h,id,mode){
  const col=colors[id%colors.length],shade=grad(y,h,col,'#563428');
  c.save();c.translate(x,y);c.scale(w/42,h/74);
  if(mode===0){
   f(12,0,16,7,ink);f(14,2,12,3,milk);
   path(col,11,7,29,7,37,19,37,66,34,71,8,71,5,66,5,19);
   f(5,23,32,32,id%2?'#dcaf56':milk);
   dot(21,32,7,col);txt(goods[id],21,47,9,ink,30);
   f(8,20,3,41,'#fff7');f(6,65,29,3,'#25170842')
  }else{
   path(col,1,2,40,2,38,45,41,68,2,68,4,41);
   f(2,2,38,5,milk);f(1,64,40,3,milk);
   f(5,13,33,17,ink);txt(mode===1?['海盐','芝香','烘焙','坚果'][id%4]:goods[id],21,22,11,milk,30);
   dot(22,44,11,'#eab45e');dot(19,42,8,'#f7d77d');dot(24,49,3,ink);
   f(4,9,2,49,'#fff4')
  }
  c.restore()
 }
 function fruitBin(x,y,w,h,id){
  f(x,y,w,h,'#6c4226');
  for(let k=0;k<19;k++){
   const a=x+13+k%7*(w-24)/6,b=y+16+(k/7|0)*12+r()*9;
   dot(a,b,9+r()*5,fruit[id%6]);dot(a-4,b-5,3,'#fff9');f(a,b-11,4,6,leaf)
  }
  f(x,y+h-12,w,12,'#ad6735');f(x+3,y+h-9,w-6,3,'#daa057')
 }
 function aisle(i){
  f(0,0,512,512,grad(0,512,'#82776a','#b89a72'));
  for(let e=1;e<8;e++){
   const y=141-145*Math.exp(-e*.39);
   f(0,y,512,3,'#534d49');
   for(let j=0;j<3;j++)f(26+j*164+(e-1)*3,y+2,121-e*8,14-e,'#fff8dc')
  }
  for(let j=0;j<7;j++)path('#54473b',j*94-36,0,j*94-31,0,256+(j-3)*53,139,254+(j-3)*53,139);
  const title=['本地鲜果','气泡冷饮','严选零食','鲜烤面包','结账区','每日生鲜'][i];
  f(0,135,512,351,i===1?'#23333e':'#493d32');
  f(0,121,512,55,i%2?leaf:'#9a4c2a');f(0,172,512,4,gold);
  txt(title,246,148,32,milk,291);
  for(const s of [-1,1]){f(243+s*175-31,147,62,3,gold);dot(241+s*209,148,7,gold)}
  for(let j=0;j<4;j++){
   const y=183+74*j;
   if(i===0){
    for(let k=0;k<4;k++)fruitBin(13+k*122,y+1,118,63,(j+k)%6)
   }else for(let a=0;a<14;a++){
    if(a!==0&&a!==13&&r()<.046)continue;
    const id=(Math.floor(a/3)+j*3+i)%9,h=48+id%3*5+r()*5;
    pack(14+a*34,y+66-h,33,h,id,i===1||i===5?0:1)
   }
   f(8,y+62,496,13,'#745947');f(8,y+62,496,4,'#d0b994');
   for(let k=0;k<5;k++){
    f(26+96*k,y+62,49,12,k===2?gold:milk);txt('¥ '+[8,5,9,12,6][(k+j)%5]+'.50',51+96*k,y+68,10,ink,44)
   }
  }
  if(i===1||i===5)for(const x of [0,169,333,496]){
    f(x,177,14,309,ink);f(x+2,177,3,304,'#c4fcff');
    f(x+8,275,4,134,'#9db5b7')
  }
  f(0,481,512,32,'#474641');f(11,491,489,2,'#889096');
  if(i===4||i===5){
   f(142,383,236,129,grad(383,129,'#e5d4b1','#978261'));
   for(let k=0;k<3;k++)f(141,398+k*39,238,3,'#684f46');
   for(const s of [-1,1]){
     const x=255+s*186;
     f(x-74,265,148,231,leaf);
     f(x-74,260,148,18,'#efad41');
     for(let k=0;k<4;k++){
      for(let j=0;j<5;j++)pack(x-69+j*28,283+k*49,26,45,(i+j+k)%9,k%2);
      f(x-68,325+k*48,139,6,milk)
     }
   }
  }
 }
 for(let i=0;i<8;i++){
  c.save();c.translate(i%4*512,(i>>2)*512);c.beginPath();c.rect(0,0,512,512);c.clip();
  if(i<6)aisle(i);
  else{
   f(0,0,512,512,i===6?'#583e26':'#14383e');
   for(let j=0;j<4;j++){
    const y=j*128;
    if(i===6){
      for(let z=0;z<3;z++)fruitBin(9+z*165,y+16,161,84,(j+z)%6);
    }else{
      for(let k=0;k<11;k++)pack(9+k*45,y+18,42,82,(j*3+(k/4|0))%9,j%2)
    }
    f(5,y+100,501,18,'#a57442');f(8,y+102,496,4,milk);
    for(let k=0;k<3;k++){
     f(33+161*k,y+101,91,21,k===j?gold:milk);
     txt('¥ '+[3.5,7.8,8.5,12][(k+j)%4],78+161*k,y+111,17,ink,81)
    }
   }
  }
  c.restore()
 }
 const map=new T.CanvasTexture(surface);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.name='街屋 / 生鲜店陈列';return map
}
function marketPrint(){
 if(sheet)return sheet;
 const m=sheet=new T.MeshBasicMaterial({map:art()});m.name='街屋 / 纵深陈列';
 return m
}
export function marketView(p,id,x,y,z,w,h,depth=1){
 p.plane(x,y,z,w,h,new T.Color(id,depth,1),marketPrint())
}
export function produce(p,x,w,i,c){
 const depth=(i+Math.floor(c.seed*.527))%6;
 const h=depth%2===0?.924:1.072;
 marketView(p,depth,x,1.503,-.918,w+.142,2.973);
 if(c.lod)return;
 p.box(x,2.74,-.434,w-.123,.049,.163,light,'lit');
 p.box(x,2.804,-.417,w-.091,.058,.239,steel,'metal');
 if(i%3===1){
   p.box(x,2.363,-.245,.732,.702,.096,c.base,'metal');
   return
 }
 const count=Math.max(1,Math.round(w/1.569));
 for(let k=0;k<count;k++){
  const a=x+((k+.5)/count-.5)*w;
  p.box(a,.206+h*.5,-.411,w/count-.039,h,.426,c.base,'paint');
  marketView(p,(k+i)%2?6:7,a,.206+h*.5,-.193,w/count-.086,h-.067,0);
  p.box(a,.196+h,-.416,w/count-.046,.062,.478,pale,'metal')
 }
}
