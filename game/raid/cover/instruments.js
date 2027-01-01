import {Vector3} from 'three'
import {wallPoint} from '@arcforge2/gameplay'
import {clamp} from '@arcforge2/core'
import {t} from '../../client/locale/index.js'
import {put} from '../panel.js'

export const indicators=String.raw`<aside class="r-contact" hidden><i></i><div><kbd></kbd><b></b></div></aside>
 <aside class="r-rail" hidden>
   <svg width="100%" height="100%" aria-hidden="true"><line/></svg>
   <div><b></b><i></i><small></small></div>
 </aside>
 <div class="r-cover-block" hidden><span></span><b></b></div>
 <canvas class="r-probes" hidden></canvas>`
export const drillKeys=String.raw`<aside class="r-drill" hidden>
   <strong><kbd>F7</kbd> 下一练习点</strong><span><kbd>F8</kbd> 动作检查</span>
 </aside>`
const label={approach:'贴靠',settle:'落位',slide:'沿墙移动',brake:'收步',reverse:'转向',
  guard:'高位戒备',crouch:'单膝蹲靠',over:'上探',left:'左侧探身',right:'右侧探身',
  blind:'盲射',retract:'收枪',rush:'转移',exit:'脱离',corner:'绕角'}
const obstacle={middle:'靠近墙端',arc:'转回射界',sealed:'此侧封闭',blocked:'路线受阻',barrel:'枪身受阻',muzzle:'枪口受阻',sight:'视线受阻',behind:'目标过近'}
export function meter({find,game,cam}){
 const tag=find('.r-contact'),warn=find('.r-cover-block'),help=find('.r-drill'),probe=find('.r-probes')
 const {raid,a,tps}=game,s=tps.state,v=new Vector3()
 const rail=find('.r-rail'),line=rail.querySelector('line'),goal=rail.lastElementChild
 const off=()=>v.z>=1||v.z<0||!Number.isFinite(v.x+v.y+v.z)
 function route(r){
   rail.hidden=!r||(r.phase==='hold'&&r.elapsed<.06)
   if(rail.hidden)return
   const moving=r.phase==='move',right=r.dir>0
   const label=({far:'距离较远',sealed:'对侧封闭',blocked:'路线受阻',occupied:'路线有人'})[r.reason]
   const describe=label||(moving?'移向':'长按到')+(right?'右端':'左端')
   put(goal.firstElementChild,describe+'　'+r.remaining.toFixed(1)+' m')
   put(goal.lastElementChild,label?'':moving?'再按取消':'途中可取消')
   goal.children[1].style.transform='scaleX('+clamp(r.progress,0,1)+')'
   rail.dataset.stage=label?'blocked':moving?'move':'hold'
   // Project the two ends of the actual straight rail, including when
   // looking along it. Keep a readable edge marker outside the lens.
   // Reserve the upper map and lower health / weapon strips even when
   // a close shoulder lens projects the entire rail below the frame.
   const inset=clamp(6500/innerWidth,10,23)
   const bottom=innerWidth<=810?clamp(100-19300/innerHeight,40,70):73
   v.set(a.x,a.y+.91,a.z).project(cam)
   const x0=off()?(right?4:96):clamp(50+50*v.x,4,96)
   const y0=off()?bottom:clamp(50-50*v.y,34,bottom)
   v.set(r.anchor.x,a.y+.91,r.anchor.z).project(cam)
   const x1=off()?(right?100-inset:inset):clamp(50+50*v.x,inset,100-inset)
   const y1=off()?y0:clamp(50-50*v.y,34,bottom)
   line.setAttribute('x1',x0+'%');line.setAttribute('y1',y0+'%')
   line.setAttribute('x2',x1+'%');line.setAttribute('y2',y1+'%')
   goal.style.left=x1+'%';goal.style.top=y1+'%'
 }
 let debug
 function pointer(goal,key,text,top=.89){
   const p=goal.anchor
   v.set(p.x,a.y+Math.min(1.31,top),p.z).project(cam)
   if(v.z<0||v.z>=1||Math.abs(v.y)>.81||Math.abs(v.x)>.91)return
   tag.hidden=false
   tag.style.left=(50+50*v.x)+'%'
   tag.style.top=clamp(50-50*v.y,20,69)+'%'
   tag.dataset.near=key==='空格'?'yes':'no'
   const panel=tag.lastElementChild
   put(panel.firstElementChild,key);put(panel.lastElementChild,text)
 }
 return function refresh(){
   const q=raid.state,mode=q.practice,c=raid.cover?.held,offer=raid.cover?.offer
   tag.hidden=true;help.hidden=!mode||!!s.scope||!!s.sighted||!!s.held
   probe.hidden=!mode?.diagnostics
   route(q.mode==='play'?c?.cross:null)
   const blocked=s.obstruction||(c?.auto?null:c?.stopReason)
   warn.hidden=!c||!blocked||!s.held&&!s.sighted
   if(!warn.hidden){
     const behindWall=blocked==='sight'&&c.port==='side'&&s.shoulder!==c.side
     put(warn.lastElementChild,behindWall?'墙体遮挡':obstacle[blocked]||'射界受阻')
   }
   if(!s.traversal&&!q.station&&!c?.cross&&!s.sighted&&!s.held&&s.reload<0&&s.swap<0&&!s.downed&&!q.interact&&!q.boss?.charging&&q.mode==='play'){
     const near=raid.cover?.near
     if(c&&offer&&c.mode==='post'&&Math.abs(c.slide)<.42&&c.weight>.98){
       const turn=offer.kind==='corner'
       if(turn){
         const p=wallPoint(c.face,offer.exitSide*c.span,.023)
         pointer({anchor:p},'E',offer.exitSide>0?'右绕':'左绕',c.low?1.22:1.45)
       }else pointer(offer.end,'E','转移 '+Math.round(offer.length)+' m',offer.end.height+.198)
     }else if(near&&!c)pointer(near,'空格',s.sprint>.55?'滑入':near.low?'蹲靠':'贴靠',near.low?1.224:1.3)
   }
   if(!probe.hidden){
     debug??=inspect(probe,game,cam)
     debug()
   }
 }
}

function inspect(canvas,game,cam){
 const g=canvas.getContext('2d')
 const {raid,a,tps}=game,{state:s}=tps
 const v=new Vector3(),n=new Vector3()
 const pt=(p,y=p.y)=>{
   v.set(p.x,y,p.z).project(cam)
   return v.z>1||v.z<0?null:[(1+v.x)*canvas.width*.5,(1-v.y)*canvas.height*.5]
 }
 const line=(a,b,col,w=2)=>{
   if(!a||!b)return
   g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke()
 }
 const ring=(p,c,r=4)=>{
   if(!p)return
   g.beginPath();g.arc(...p,r,0,Math.PI*2);g.fillStyle=c;g.fill();g.strokeStyle='#08182d';g.lineWidth=1.25;g.stroke()
 }
 const safe='#5afce9',lateral='#ffc560',red='#ff625e'
 const hero=(p)=>pt(n.copy(p).applyMatrix4(game.hero.root.matrixWorld))
 return ()=>{
    if(canvas.width!==innerWidth||canvas.height!==innerHeight){canvas.width=innerWidth;canvas.height=innerHeight}
    g.clearRect(0,0,canvas.width,canvas.height)
    const cover=raid.cover,c=cover.held,f=c?.face||cover.near?.face
    if(f){
      const y=a.y+Math.min(f.height,1.621)
      for(const d of [-1,1]){
        const end=wallPoint(f,d*f.span)
        line(pt(end,a.y),pt(end,y),safe,2)
        ring(pt(end,y),lateral)
      }
      line(pt(wallPoint(f,-f.span),y),pt(wallPoint(f,f.span),y),safe)
      const u=c?.along||cover.near?.along||0
      line(pt(wallPoint(f,u),a.y+.1),pt(wallPoint(f,u,.86),a.y+.1),lateral)
    }
    const route=cover.path?.path||cover.offer?.path||cover.offer?.curve
    if(route){
     let p=pt(a,a.y+.15)
     for(let i=cover.path?.index??0;i<route.length;i++){
       const next=pt(route[i],a.y+.15)
       line(p,next,lateral,3);ring(next,lateral,3);p=next
     }
    }
    const body=game.hero.pose
    for(const k of [body.left,body.right]){
     const u=hero(k.hip),t=hero(k.knee),p=hero(k.ankle)
     line(u,t,safe);line(t,p,safe);ring(t,safe,3);ring(p,lateral)
    }
    if(s.coverLine){
     const muzzle=hero(s.coverLine.muzzle)
     line(hero(s.coverLine.stock),muzzle,s.blocked?red:lateral,2.6)
     ring(muzzle,s.blocked?red:lateral)
     if(c?.preview)line(muzzle,pt(c.preview),s.blocked?red:safe,1.5)
    }
    const y=Math.max(170,canvas.height*.245)
    const u=Math.max(.78,Math.min(1.17,canvas.height/840))
    g.save();g.translate(Math.max(16,canvas.width*.025),y);g.scale(u,u)
    g.fillStyle='#071727e8';g.fillRect(0,0,226,158)
    g.fillStyle=safe;g.fillRect(0,0,3,158)
    g.font='bold 13px "Microsoft YaHei"';g.fillText(t('动作检查   /   COVER'),15,23)
    const gate=s.trigger?.phase
    const gateText=({ready:'可开火',wait:'等待就绪',blocked:'受阻',rest:'待命',inactive:'未激活'})[gate]||
      (s.blocked?'受阻':c&&!c.ready?'收枪':'待命')
    const values=[['接触面',f?f.key.replace('quay.',''):'—'],['当前动作',label[c?.state]||'自由移动'],
      ['墙端距离',c?Math.max(0,c.edge).toFixed(2)+' m':'—'],['切向速度',c?c.slide.toFixed(2)+' m/s':'—'],
      ['探出进度',Math.round(100*(c?.exposure||0))+' %'],['射界',gateText]]
    for(let j=0;j<values.length;j++){
      const y=46+19*j
      g.font='12px "Microsoft YaHei"';g.fillStyle='#a6bacb';g.fillText(t(values[j][0]),15,y)
      g.fillStyle=j===5&&(s.blocked||gate==='blocked')?red:'#f6f8ff';g.font='bold 13px "Microsoft YaHei"';g.fillText(t(values[j][1]),97,y)
    }
    g.restore()
 }
}
