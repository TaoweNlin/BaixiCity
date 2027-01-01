// Immutable commands only. The pose, previous pose, lights, masks and
// garment streams are still evaluated and uploaded on every frame.
const pageSize=32, minSize=12
const stride=11

function matches(snapshot,list,lo,hi,depth){
  if(snapshot.length!==(hi-lo)*stride)return false
  for(let i=lo,t=0;i<hi;i++,t+=stride){
    const p=list[i],g=p.g
    if(snapshot[t]!==g||snapshot[t+1]!==p.group||snapshot[t+2]!==p.addr||
       snapshot[t+3]!==p.first||snapshot[t+4]!==p.drawCount||snapshot[t+5]!==p.drawIndex||
       snapshot[t+6]!==g.pos)return false
    // Depth uses only position and the immutable skin channel. A different
    // resident geometry owns different immutable index/skin bindings.
    if(!depth&&(snapshot[t+7]!==p.state||snapshot[t+8]!==g.norm||
                snapshot[t+9]!==g.oldPos||snapshot[t+10]!==g.oldNorm))return false
  }
  return true
}
function capture(out,list,lo,hi){
  out.length=(hi-lo)*stride
  for(let i=lo,t=0;i<hi;i++,t+=stride){
    const p=list[i],g=p.g
    out[t]=g;out[t+1]=p.group;out[t+2]=p.addr;out[t+3]=p.first
    out[t+4]=p.drawCount;out[t+5]=p.drawIndex;out[t+6]=g.pos
    out[t+7]=p.state;out[t+8]=g.norm;out[t+9]=g.oldPos;out[t+10]=g.oldNorm
  }
}

export function actorPages(device,options,book){
  book.pageDrawsTotal=book.pageReusedTotal=book.nearDrawsTotal=book.nearReusedTotal=0
  if(options.fastSubmit===false||options.commandPages===false||!device.createRenderBundleEncoder)return null
  const motion=options.motion===true,colors=[options.colorFormat||'rgba16float']
  if(motion)colors.push('rg16float')
  const descriptor=depth=>({label:depth?'actor/depth page':'actor/forward page',
    colorFormats:depth?[]:colors,depthStencilFormat:'depth32float',sampleCount:1})
  const color=descriptor(false),shadow=descriptor(true),pending=[],banks=[]
  // Bindings alternate between two storage banks so the previous pose stays
  // readable. Record only after seeing the exact sequence twice for that bank.
  // A turn may insert a single mesh before an otherwise unchanged street.
  // Locate pages at their stable pose row. Validate every immutable input
  // before replaying one, and splice new commands at their exact draw order.
  function sparse(view,pass,commands,issue){
    const {list,depth,near}=commands,n=list.length
    const old=view.pages,next=view.alternate??(view.alternate=[])
    let start=0,lo=0
    next.length=0
    while(lo<n){
      const id=list[lo].addr
      let part=old[id]
      let hi=lo+(part?.size??0)
      if(part&&hi<=n&&matches(part.refs,list,lo,hi,depth||near)){
        if(start<lo)issue(pass,commands,start,lo)
        if(!part.bundle){
          const e=device.createRenderBundleEncoder(depth?shadow:color)
          issue(e,commands,lo,hi)
          part.bundle=e.finish()
          book.bundleRecorded++
        }else{
          book.bundleReused++
          book.bundleDraws+=part.size
          book.pageReusedTotal+=part.size
          if(near)book.nearReusedTotal+=part.size
        }
        pending.push(part.bundle)
        next[id]=part
        start=hi
      }else{
        if(pending.length){pass.executeBundles(pending);pending.length=0}
        hi=Math.min(n,lo+20)
        for(let j=lo+1,stop=Math.min(n,hi+3);j<stop;j++){
          const anchor=old[list[j].addr]
          if(!anchor||j+anchor.size>n)continue
          if(anchor.refs[0]===list[j].g&&anchor.refs[(anchor.size-1)*stride]===list[j+anchor.size-1].g){hi=j;break}
        }
        if(hi-lo>=5){
          if(!part)part={refs:[]}
          part.bundle=null;part.size=hi-lo
          capture(part.refs,list,lo,hi)
          next[id]=part
        }
      }
      lo=hi
    }
    if(pending.length){pass.executeBundles(pending);pending.length=0}
    if(start<n)issue(pass,commands,start,n)
    old.length=0
    view.pages=next;view.alternate=old
  }
  function submit(pass,commands,issue){
    const {list,depth,near,index,camera,batch}=commands
    const n=list.length
    book.pageDrawsTotal+=n
    if(near)book.nearDrawsTotal+=n
    if(n<minSize||!pass.executeBundles){
      issue(pass,commands,0,n)
      return
    }
    // Keep a separate bank for the near pass. It uses colour formats and
    // immutable position/skin bindings, but never a cascade index proxy.
    const bank=(motion?5*(book.frames&1):0)+(near?4:depth?index+1:0)
    let view=banks[bank]
    if(!view||view.camera!==camera||view.batch!==batch)banks[bank]=view={camera,batch,pages:[]}
    if(options.stableRows)return sparse(view,pass,commands,issue)
    const pages=view.pages
    let start=0,block=0
    for(let lo=0;lo<n;lo+=pageSize,block++){
      const hi=Math.min(lo+pageSize,n)
      const part=pages[block]??(pages[block]={refs:[],bundle:null})
      if(hi-lo<minSize||!matches(part.refs,list,lo,hi,depth||near)){
        part.bundle=null
        if(hi-lo>=minSize)capture(part.refs,list,lo,hi)
        else part.refs.length=0
        // executeBundles resets render state. issue() always starts by
        // rebinding every required group, pipeline and vertex/index input.
        if(pending.length){pass.executeBundles(pending);pending.length=0}
        continue
      }
      if(start<lo)issue(pass,commands,start,lo)
      if(!part.bundle){
        const encoder=device.createRenderBundleEncoder(depth?shadow:color)
        issue(encoder,commands,lo,hi)
        part.bundle=encoder.finish()
        book.bundleRecorded++
      }else{
        book.bundleReused++
        book.bundleDraws+=hi-lo
        book.pageReusedTotal+=hi-lo
        if(near)book.nearReusedTotal+=hi-lo
      }
      pending.push(part.bundle)
      start=hi
    }
    pages.length=block
    if(pending.length){pass.executeBundles(pending);pending.length=0}
    if(start<n)issue(pass,commands,start,n)
  }
  return {submit,clear(){banks.length=pending.length=0}}
}
