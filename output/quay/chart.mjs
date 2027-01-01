import {writeFileSync} from 'node:fs'
import {markers,spawns,lanes,makeSolids} from '../../game/raid/quay/plan.js'
import {battalions,zoneTitles} from '../../game/raid/mission.js'
const list=makeSolids(),ink='#07172b',paper='#e7f6ff',ice='#9fb8c9',sea='#3adfc5',gold='#ffd056',coral='#ff655b',blue='#6bb7f5',violet='#dca0fc'
const out=[],S=12.62,X=s=>+(69+s*S).toFixed(3),Y=r=>+(428+r*S).toFixed(3)
const add=s=>out.push(s)
function line(a,b,c,d,color,w=1,attr=''){add('<line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'" stroke="'+color+'" stroke-width="'+w+'" '+attr+'/>')}
function rect(x,y,w,h,color,r=0,attrs=''){add('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+color+'" rx="'+r+'" '+attrs+'/>')}
function type(x,y,s,h=20,c=paper,b=700,align='start',attrs=''){add('<text x="'+x+'" y="'+y+'" font-size="'+h+'" font-weight="'+b+'" fill="'+c+'" text-anchor="'+align+'" '+attrs+'>'+s+'</text>')}
function circ(x,y,r,c,attrs=''){add('<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" '+attrs+'/>')}
function path(pts,c,w,fill='none',attrs=''){add('<path d="M'+pts.map(v=>v.join(' ')).join(' L')+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+fill+'" '+attrs+'/>')}
function diamond(x,y,r,c){path([[x-r,y],[x,y-r],[x+r,y],[x,y+r],[x-r,y]],ink,2,c)}
function actor(x,y,rank,wave){
 const col=rank==='boss'?coral:rank==='elite'?violet:'#fa866a',r=rank==='boss'?14:8
 if(rank==='boss'){
    circ(x,y,18,'none','stroke="'+coral+'" stroke-width="2" stroke-dasharray="18 7"')
    const v=[]
    for(let j=0;j<11;j++){
      const t=j*Math.PI/5,d=j%2?6:15
      v.push([x+Math.sin(t)*d,y-Math.cos(t)*d])
    }
    path(v,ink,1.7,col);return
 }
 const points=[[x-r-2,y],[x+r,y-r],[x+r-2,y],[x+r,y+r],[x-r-2,y]]
 path(points,ink,5,ink)
 path(points,col,2.1,wave?ink:col)
}
const label=(s,r,t,c,dx=14,dy=-16)=>{
 const x=X(s),y=Y(r),wide=t.length*17+21
 line(x,y,x+dx,y+dy,c,1.9)
 const left=dx>0?x+dx:x+dx-wide
 rect(left,y+dy-13,wide,26,ink,5,'stroke="'+c+'" stroke-width="1.3"')
 type(left+wide*.5,y+dy+6,t,16,c,700,'middle')
}
add('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1840 880" width="1840" height="880" font-family="Segoe UI, Microsoft YaHei, sans-serif" stroke-linejoin="round"><defs><pattern id="print" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(33)"><rect width="3" height="8" fill="#040c1f" fill-opacity=".3"/></pattern></defs>')
rect(0,0,1840,880,ink)
rect(0,0,1840,4,sea)
rect(0,100,1840,594,'#0a263d')
for(let j=0;j<76;j++)line(j*25,101,j*25,693,'#11334a',1)
for(let j=0;j<26;j++)line(0,101+j*25,1840,101+j*25,'#11334a',1)
rect(40,26,120,49,sea,7)
type(100,61,'B-07',31,ink,900,'middle')
type(185,63,'断讯泊位',40)
type(391,62,'白汐市    /    旧港岸桥货场',24,ice,500)
type(1785,48,'122 × 32 m',28,paper,700,'end')
type(1785,75,'实机坐标    ·    战斗平面图',17,sea,500,'end')
for(const [s,end,num,title,sub,c] of [[0,38,'01',zoneTitles[0],'突破防线',sea],[38,80,'02',zoneTitles[1],'接入调度终端',gold],[80,122,'03',zoneTitles[2],'击败锚王并取回航行记录',coral]]){
 const left=X(s)+3,w=X(end)-left-3
 rect(left,121,w,64,'#102f4b',5)
 rect(left,184,w,3,c)
 type(left+18,163,num,32,c,800)
 type(left+79,161,title,24)
 type(left+w-16,160,sub,18,ice,500,'end')
 const n=battalions[Number(num)-1].map(k=>k.length)
 type(left,665,'第 1 波   '+n[0]+' 人      /      第 2 波   '+n[1]+' 人',18,ice,600)
}
rect(X(0),Y(-18.6),S*122,.96*S,'#497086')
rect(X(1.16),Y(-18.01),3.68*S,2.31*S,'#a4b7c2')
rect(X(0),Y(-16),S*122,32*S,'#243e54',1,'stroke="#7493ab" stroke-width="3"')
rect(X(38),Y(-16),S*42,32*S,'#233049')
for(let s=2;s<122;s+=2)line(X(s),Y(-16),X(s),Y(16),s%10?'#2e475d':'#3c5468',s%10?.7:1.3)
for(let r=-14;r<16;r+=2)line(X(0),Y(r),X(122),Y(r),r?'#2e475d':'#3c5468',1)
for(const t of [-1,1]){
 const v=[[123.54,-12.44],[123.38,9.56],[124.36,14.32],[126.07,17.27],[128.2,19.5],[130.33,17.27],[132.04,14.32],[133.02,9.56],[132.86,-12.44],[131.62,-15.13],[124.78,-15.13],[123.54,-12.44]]
 if(t>0)path(v.map(([s,r])=>[X(s),Y(r)]),'#84afc3',2.7,'#1a4260')
 for(const r of [10.62-.699,10.62+.699])line(X(88.41),Y(t*r),X(119.43),Y(t*r),'#4b6175',2.1)
}
rect(X(124.65),Y(-12.14),7.11*S,7.97*S,'#4485a9',9)
rect(X(124.65),Y(-2.08),7.11*S,5.69*S,'#895749',3)
for(let i=0;i<3;i++)rect(X(124.71),Y(8.1+i*1.411),S*5.94,S*1.177,'#6b8899',4)
type(X(128.15),Y(-8.5),'汐鹭号',21,paper,700,'middle')
type(X(128.15),Y(-6.82),'BX-071',15,paper,600,'middle')
for(const r of [4.32,6.1])circ(X(102.04),Y(-.293),r*S,'none','stroke="#69829b" stroke-width="1.6"')
for(const lane of lanes.flat())path(lane.map(p=>[X(p.s),Y(p.r)]),sea,2.8,'none','stroke-dasharray="10 7" opacity=".93"')
for(const b of list){
 const x=X(b.s),y=Y(b.r),w=b.w*S,d=b.d*S
 if(b.kind==='barrel'){
    circ(x,y,6.33,coral,'stroke="#421c26" stroke-width="1.65"')
    circ(x,y,1.92,paper)
 }else if(b.kind==='gate'){
    line(x,y-d/2,x,y+d/2,gold,5,'stroke-dasharray="10 5"')
    label(b.s,b.r,'闸 '+(b.gateIndex+1),gold,-14,b.gateIndex?-28:-106)
 }else{
   const c={crate:'#e59b5a',low:gold,high:blue,wall:'#53738d'}[b.kind]
   rect(x-w*.5,y-d*.5,w,d,c,1.8,'stroke="#0b203b" stroke-width="1.1"')
   if(b.kind==='high')rect(x-w*.5,y-d*.5,w,d,'url(#print)',1.8)
   if(b.kind==='crate'){
     line(x-w*.39,y-d*.39,x+w*.39,y+d*.39,ink,1.5)
     line(x+w*.39,y-d*.39,x-w*.39,y+d*.39,ink,1.5)
   }
 }
}
for(const [zone,pairs] of battalions.entries())for(const [n,squad] of pairs.entries()){
 for(const [i,rank] of squad){
   const p=i<0?markers.boss:spawns[zone][i]
   actor(X(p.s),Y(p.r),rank,n)
 }
}
for(const p of markers.checkpoints){
 circ(X(p.s),Y(p.r),10.5,sea,'stroke="#06233a" stroke-width="2"')
 path([[X(p.s)-3,Y(p.r)-5],[X(p.s)+4,Y(p.r)],[X(p.s)-3,Y(p.r)+5]],ink,2.7)
}
for(const [p,t,dx,dy] of [[markers.terminal,'中控',-19,31],[markers.exit,'航行记录',-10,-14]]){
 diamond(X(p.s),Y(p.r),10.3,paper);label(p.s,p.r,t,paper,dx,dy)
}
label(114,0,'锚王',coral,-10,-33)
label(3,0,'进入',sea,15,49)
type(1701,164,'东  →',22,ice,600,'middle')
for(const [i,t]of ['半身掩体','高掩体','易碎木箱','易燃桶','重生点','任务目标','侧翼路线'].entries()){
 const x=83+i*244,y=739
 if(i<=2)rect(x-16,y-10,32,20,[gold,blue,'#e59b5a'][i],3)
 if(i===1)rect(x-16,y-10,32,20,'url(#print)',3)
 if(i===2)path([[x-7,y-7],[x+7,y+7]],ink,2)
 if(i===3)circ(x,y,9,coral)
 if(i===4)circ(x,y,11,sea)
 if(i===5)diamond(x,y,12,paper)
 if(i===6)line(x-20,y,x+20,y,sea,3,'stroke-dasharray="8 4"')
 type(x+34,y+7,t,20,paper,600)
}
line(60,784,1783,784,'#27455d',1.5)
for(const [i,[rank,wave,t]] of [['guard',0,'断潮枪手'],['elite',0,'精英'],['boss',0,'首领'],['guard',1,'第二波增援']].entries()){
 const x=83+i*244,y=826
 actor(x,y,rank,wave);type(x+34,y+7,t,19,ice,600)
}
const start=1511
for(const j of [0,1])rect(start+j*S*10,820,S*10,7,j?ice:sea)
for(const j of [0,1,2])type(start+j*S*10,809,(j*10)+(j===2?' m':''),16,ice,500,'middle')
add('</svg>')
writeFileSync(new URL('quay-plan.svg',import.meta.url),out.join('\n'))

