# Reflow the actual live panels without taking a second renderer or duplicating world data.
p.emulate_media(reduced_motion='reduce')
for _ in range(6):
    if not run('qa.state.panel'):break
    key('Escape',25)
if run('qa.state.photo'):key('Escape',50)
ck('!qa.state.panel&&!qa.state.photo')
records=[]
js="""async lang=>{
 const q=qa,stage=document.getElementById('stage'),$=s=>stage.querySelector(s),each=s=>[...stage.querySelectorAll(s)]
 const src=document.documentElement,frames=[]
 const box=e=>e.getBoundingClientRect()
 const visible=e=>e.checkVisibility({visibilityProperty:true,opacityProperty:true})&&box(e).height>0&&box(e).width>0
 const text=e=>e.dataset.action||e.dataset.do||e.id||e.className?.toString().slice(0,24)||e.tagName
 const rect=b=>[b.left,b.top,b.width,b.height].map(x=>Math.round(x))
 const btn=k=>{const x=each('[data-action="'+k+'"]').find(visible)||$('[data-action="'+k+'"]'); if(!x)throw Error('cannot locate '+k+' on '+stage.dataset.page); x.click()}
 const tick=async()=>{for(const a of stage.getAnimations({subtree:true}))if(Number.isFinite(a.effect?.getComputedTiming().endTime))try{a.finish()}catch{};await new Promise(requestAnimationFrame)}
 async function examine(name){
   await tick()
   const issues=[],root=$('#modal:not([hidden])')||$('#view:not([hidden])')||$('#atlas:not([hidden])')||$('#photo:not([hidden])')||$('#hud')
   for(const e of [...root.querySelectorAll('button,input[type=range],a[href]')].filter(visible)){
      if(e.disabled)continue
      const b=box(e),x=b.x+b.width/2,y=b.y+b.height/2
      const scroll=e.closest('.tourgrid,.prefrows,#points,.p-panel,.panelbody,.songs,.photowall,.mapinfo')
      if(scroll){
        const clip=box(scroll)
        if(y<clip.top+2||y>clip.bottom-2)continue
      }
      const found=document.elementFromPoint(x,y)
      if(!e.contains(found))issues.push([text(e),'covered',text(found?.closest('button')||found||document.body),rect(b)])
      else if(b.left< -2||b.right>innerWidth+2||b.top< -2||b.bottom>innerHeight+2)issues.push([text(e),'outside',rect(b)])
      const short=e.scrollWidth-e.clientWidth
      if(short>6&&!e.matches('.depthHit,.storyTab,.prefitem,.orbitItem,.hand,.orb,.actBtn,.miniMap,.machine,.lookitem,.closetButton,.tourpick,.spindle,.target,.trackbox,.trailbox,.thumb,.mainbtn,.flightkey,.anglebtn'))issues.push([text(e),'overflow',short])
   }
   const gap=(a,b)=>{const x=root.querySelector(a),y=root.querySelector(b)
     if(!x||!y||!visible(x)||!visible(y))return
     const m=box(x),n=box(y)
     if(Math.min(m.right,n.right)-Math.max(m.left,n.left)>5&&Math.min(m.bottom,n.bottom)-Math.max(m.top,n.top)>3)issues.push([a,'overlap',b,rect(m),rect(n)])
   }
   gap('.ruleLine','.actionsJob')
   gap('.lookacts','.anglepick')
   gap('.characterInfo','.sampleAccess')
   gap('#pc-report','.lenscontrols')
   gap('.p-hint','.pc-extra')
   gap('.velocity','.touchActions')
   gap('.joystick','.velocity')
   gap('.joystick','.trail')
   gap('#bx-frame-rate','#tools')
   gap('.archiveOps','.storyTray')
   gap('.archiveOps','.recordKey')
   gap('.storyText h1','.storyStamp')
   gap('.actionsJob','.storyTray')
   const han=lang==='en'?(root.innerText.match(/[\u3400-\u9fff]+/g)||[]):[]
   frames.push({name,w:innerWidth,h:innerHeight,lang,issues,han})
 }
 q.command('settings')
 btn('pref:0')
 if((src.lang==='en')!==(lang==='en'))btn('opt:lang:'+(lang==='en'?1:0))
 if(lang==='en'&&!q.pref.uiLarge)btn('opt:large:1')
 if(lang==='zh'&&q.pref.uiLarge)btn('opt:large:0')
 for(let i=0;i<6;i++){btn('pref:'+i);await examine('options'+i)}
 btn('back')
 q.command('help')
 await examine('home')
 btn('overview');await examine('dial')
 for(const i of [3,7,8]){btn('dial:'+i);await examine('dial'+i)}
 btn('back')
 for(const id of ['garage','style','album','music','explore','board']){
    btn(id);await examine(id)
    if(id==='board'){
       for(let j=1;j<4;j++){btn('pick:'+j);await examine('board'+j)}
       btn('saveDesk');await examine('save');btn('dismiss')
    }
    if(id==='garage'){btn('auto:2');await examine('zx')}
    if(id==='explore'){btn('tabTour:2');await examine('places')}
    btn('back')
 }
 btn('map');await tick();await examine('map')
 $('#guide-tab').click();await examine('points')
 q.command('close')
 btn('continue')
 q.command('photo');await examine('photo')
 $('#pc-settings').click();await examine('kit')
 q.command('close')
 await examine('world')
 return frames
}"""
sizes=[(844,390),(568,320),(390,844),(360,640),(1024,768)] if mobile else [(1600,900),(1280,720),(1024,768),(2560,1080),(1280,960)]
for u,v in sizes:
    size(u,v)
    for lang in ['zh','en']:
        batch=run(js,lang)
        records+=batch
        (dest/'geometry.json').write_text(json.dumps(records,indent=2,ensure_ascii=False),'utf-8')
        print(u,v,lang,len(batch),'flags',sum(len(x['issues']) for x in batch),'untranslated',sum(len(x['han']) for x in batch),flush=True)
ck('!qa.state.panel&&!qa.state.photo')