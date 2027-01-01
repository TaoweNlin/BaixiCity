"""Controller-level playthrough. Uses public movement, gun, camera and interaction controls."""
from raid_live import *
def author(p):
 p.evaluate((root/'qa'/'raid_route.js').read_text(encoding='utf8'))
def draw(p,n=2):
 for i in range(n): p.evaluate('()=>{qa.advance(0,{},true)}')
def save(p,name):
 draw(p,5);shot(p,name)
def run(p,label='pass',pics=True,limit=165):
 author(p)
 lines=[]
 last=None;idle=0;stage=''
 for j in range(150):
  x=p.evaluate('q=>routeTest.run(146,q)',pics)
  lines.append(x)
  print('%03d'%j,round(x['t'],2),x.get('stage'),x.get('kills'),x.get('shots'),[round(i,1) for i in x['spot']],x.get('cover','-'),x.get('m',{}).get('id','-') if x.get('m') else '-',x['health'],x['picture'],flush=True)
  if x['picture']:save(p,label+'-'+x['picture'])
  if x['prep']:until(p,"!st.loading",30)
  if x['mode']!='play' or x['t']>limit:break
  entry=(x.get('shots'),*map(round,x['spot']),x.get('stage'))
  if last==entry:idle+=1
  else:last=entry;idle=0
  if idle>5:break
 if p.evaluate("rd.mode==='fall'"):step(p,68)
 save(p,label+'-result')
 data=report(p,label+'-end')
 result=p.evaluate("""()=>({history:routeTest.hist,metrics:rr.game.run?.metrics,mode:rd.mode,stage:rr.game.stage?.id,receipt:rr.operation.settlement,clips:routeTest.clips})""")
 (out/(label+'.json')).write_text(json.dumps(dict(result,steps=lines,end=data),ensure_ascii=False,indent=1),encoding='utf8')
 print(result['receipt'] or result.get('metrics'),flush=True)
 return result
if __name__=='__main__':
 label=sys.argv[2] if len(sys.argv)>2 else 'pass'
 with check(sys.argv[1] if len(sys.argv)>1 else preview,size=(1440,810),suffix='#audit-raid') as p:
  boot(p)
  draw(p,5);shot(p,label+'-brief')
  deploy(p)
  result=run(p,label)
  print('result',result['mode'],flush=True)

