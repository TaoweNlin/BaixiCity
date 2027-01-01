// CPU replay of QA captures from qa/index-ranges21.js. No device required.
// node qa/index-range-estimate.mjs output/playwright/plateMatch
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {cookTree} from '../assets/foliage/botany.js'
import {indexRangeBounds} from '@arcforge2/streaming/index-ranges'

const dir=process.argv[2]??'output/playwright/plateMatch'
const samples=readdirSync(dir).filter(name=>/^ranges-.*\.json$/.test(name))
const cache=new Map()
function bounds(g,triangles){
  if(triangles===2048)return indexRangeBounds(g)
  const data=g.attributes.position.array,indices=g.index.array
  const step=3*triangles,dst=new Float32Array(8*Math.ceil(indices.length/step))
  for(let k=0,i=0;k<indices.length;k+=step,i+=8){
    dst.fill(Infinity,i,i+3);dst.fill(-Infinity,i+4,i+7)
    for(let j=k;j<Math.min(k+step,indices.length);j++){
      for(let c=0;c<3;c++){
        const v=data[indices[j]*3+c]
        dst[i+c]=Math.min(v,dst[i+c]);dst[i+c+4]=Math.max(v,dst[i+c+4])
      }
    }
  }
  return dst
}
function lookup(row,stride){
  const tag=row.name+'/'+stride
  if(cache.has(tag))return cache.get(tag)
  const [part,kind,seed,lod]=row.name.split(/[./]/)
  const mesh=cookTree(kind,+seed,+lod)[part==='branch'?'bark':'leaves']
  assert.equal(mesh.index.count,row.total)
  const boxes=bounds(mesh,stride)
  cache.set(tag,boxes)
  return boxes
}
function support(planes,offset,pose,idx,pad){
  const a=[],p=idx*28,m=p+12
  for(let j=offset;j<offset+24;j+=4){
    const x=planes[j],y=planes[j+1],z=planes[j+2],w=planes[j+3]
    const d=i=>x*pose[m+i]+y*pose[m+i+1]+z*pose[m+i+2]+w*pose[m+i+3]
    const u=d(0),v=d(4),t=d(8)
    const q=i=>u*pose[p+i]+v*pose[p+4+i]+t*pose[p+8+i]
    a.push([q(0),q(1),q(2),q(3)+d(12)+pad*Math.hypot(x,y,z)])
  }
  return a
}
function scan(boxes,planes,total,stride){
  let start=Infinity,end=0,exact=0,maxGap=0,sum=0
  const gaps=[],parts=[]
  outer:for(let j=0;j<boxes.length;j+=8){
    for(const [x,y,z,w] of planes){
      if(x*boxes[j+(x<0?0:4)]+y*boxes[j+(y<0?1:5)]+z*boxes[j+(z<0?2:6)]+w<0)continue outer
    }
    const a=(j/8)*stride,b=Math.min(total,a+stride)
    if(end&&end<a){gaps.push(a-end);maxGap=Math.max(maxGap,a-end);sum+=a-end}
    start=Math.min(start,a);end=b;exact+=b-a;parts.push([a,b])
  }
  return {start,end,exact,maxGap,gaps,sum,parts}
}
function quarters(runs,total,stride,K){
 if(runs.length>K)return plan(runs,1)
 const q=Math.floor(K/runs.length)
 let used=0
 for(const r of runs)for(let i=0;i<q;i++){
   const cap=Math.ceil(total/stride)
   const lo=Math.floor(cap*i/q)*stride,hi=Math.floor(cap*(i+1)/q)*stride
   const clipped=r.parts.filter(([a,b])=>a>=lo&&b<=hi)
   if(clipped.length)used+=clipped.at(-1)[1]-clipped[0][0]
 }
 return used
}
function verify(v,runs,label){
  // Compare true GPU output to an independent, CPU-transformed support test.
  const expected=Array.from({length:v.n},()=>[])
  let last=-1,cursor=0
  for(let j=0;j<20;j+=5){
    const [count,n,first,base,start]=v.commands.slice(j,j+5)
    if(!count||!n)continue
    assert.ok(first>=v.first&&first+count<=v.first+v.count&&base===0&&count%3===0&&first%3===0,label)
    for(let i=0;i<n;i++){
      const slot=start+i-v.baseInstance
      assert.ok(slot>=last&&slot<v.n&&(slot!==last||first>=cursor),label)
      expected[slot].push([first/3,(first+count)/3])
      last=slot;cursor=first+count
    }
  }
  if(v.n>4){
    for(const ranges of expected)assert.deepEqual(ranges,[[v.first/3,(v.first+v.count)/3]])
  }else{
    assert.equal(runs.length,v.n,label)
    for(let k=0;k<runs.length;k++)for(const [a,b] of runs[k].parts){
      assert.ok(expected[k].some(([lo,hi])=>a>=lo&&b<=hi),label+' missing '+a+'..'+b+' in '+k)
    }
  }
}
function plan(rows,k){
  const n=rows.length
  if(!n)return 0
  if(n>k){
    // Split out the first K-1 instances and keep a shared far range.
    const middle=rows.slice(k-1)
    const shared=Math.max(...middle.map(r=>r.end))-Math.min(...middle.map(r=>r.start))
    return middle.length*shared+rows.slice(0,k-1).reduce((s,r)=>s+r.end-r.start,0)
  }
  const total=rows.reduce((s,r)=>s+r.end-r.start,0)
  return total-rows.flatMap(r=>r.gaps).sort((a,b)=>b-a).slice(0,k-n).reduce((a,b)=>a+b,0)
}
function evaluate(data,stride){
  const result=[],byLayer=[0,0,0,0]
  let mismatch=0,before=0,all=0,single=0,two=0,four=0,eight=0,exact=0,solo=0,large=0,split=0,q4=0,q6=0,q8=0
  let checked=0,instances=0,actual=0
  for(const row of data.rows){
    if(!row.name||!/^crown\/|^branch\//.test(row.name))continue
    for(const v of row.views){
      const triangles=v.n*v.count/3
      all+=triangles
      if(v.commands&&stride===2048){
        checked++;instances+=v.n;actual+=triangles
        for(let j=0;j<20;j+=5)actual-=v.commands[j]*v.commands[j+1]/3
        if(v.n>32)verify(v,[],row.name+'/'+v.layer)
      }
      if(!(row.mask&(1<<v.layer))||v.n>32)continue
      const box=lookup(row,stride),runs=[]
      for(let i=0;i<v.n;i++){
        const p=support(data.planes,24*v.layer,v.poses,i,row.padding)
        const r=scan(box,p,row.total/3,stride)
        if(r.end>r.start)runs.push(r)
      }
      if(v.commands&&stride===2048)verify(v,runs,row.name+'/'+v.layer)
      const a=plan(runs,1),b=plan(runs,2),c=plan(runs,4),d=plan(runs,8)
      const best=runs.reduce((total,r)=>total+r.exact,0)
      const indiv=plan(runs,Math.max(1,Math.min(runs.length,4)))
      solo+=triangles-indiv
      if(row.total>=60000*3){
        large+=triangles-indiv
        split+=triangles-c
        q4+=triangles-quarters(runs,row.total/3,stride,4)
        q6+=triangles-quarters(runs,row.total/3,stride,6)
        q8+=triangles-quarters(runs,row.total/3,stride,8)
      }
      if(stride===2048&&a!==triangles)mismatch+=Math.abs(a-triangles)
      before+=triangles;single+=a;two+=b;four+=c;eight+=d;exact+=best
      byLayer[v.layer]+=triangles-c
      result.push([row.name,v.layer,v.n,triangles,triangles-a,triangles-b,triangles-c,triangles-d,triangles-best])
    }
  }
  if(process.env.DETAIL&&stride===+process.env.DETAIL)console.log(result.filter(r=>r[6]>0).sort((a,b)=>b[6]-a[6]).slice(0,14))
  if(stride===2048&&checked){
    assert.equal(actual,data.savings.reduce((a,b)=>a+b,0))
    assert.equal(actual,q4)
  }
  return {stride,batches:result.length,all,before,one:before-single,solo,large,split,q4,q6,q8,two:before-two,four:before-four,eight:before-eight,ideal:before-exact,byLayer,mismatch,checked,instances,actual}
}
for(const name of samples){
  const data=JSON.parse(readFileSync(join(dir,name)))
  if(!data?.rows?.length)continue
  console.log(name)
  for(const stride of process.env.VERIFY?[2048]:[2048,512,256,128])console.log(JSON.stringify(evaluate(data,stride)))
}
