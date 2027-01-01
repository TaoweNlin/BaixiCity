"""Inspect both sides of the actual held item and transition at close range."""
from raid_drills import *
def inspect_hands(p,tag,movie=False):
 folder=out/tag
 folder.mkdir(parents=True,exist_ok=True)
 boot(p);drill(p,0);key(p,'Space',82)
 def take(id,*views):
   for lens in views:
    p.evaluate("k=>{coach.watch(k);coach.watch(k)}",lens)
    shot(p,tag+'/'+id+'-'+lens,96)
   p.evaluate("coach.watch('play')")
 def film(id,n,act,views):
   last=0
   for i in n:
    task(p,'go('+str(i-last)+','+act+')')
    take(id+str(i).zfill(2),*views)
    last=i
 take('a','bend','low','handLow','leftLow','leg','knee')
 turn_guard(p,0)
 film('b',[4,7,9,12,15,17,19,22,25,30,42,60],'{}',['bend','bside','low'])
 take('c','leg','handLow','leftLow')
 turn_guard(p,54)
 film('d',[6,12,16,18,21,27,31,34,38,43,46,49,57,63,70,78],'{side:1}',['bend','boot'])
 task(p,'go(41)')
 take('e','bend','low','leg')
 task(p,'routeTest.ads(true);go(45)')
 take('f','bend','handLow','leftLow','play')
 task(p,'routeTest.ads(false);go(58)')
 drill(p,1);key(p,'Space',83)
 take('g','standing','waist','glove','grip','reverseGrip','play')
 turn_guard(p,0)
 film('h',[3,6,8,9,10,12,14,16,17,19,24,32,44,54],'{}',['standing','waist'])
 take('i','glove','grip','reverseGrip','play')
 turn_guard(p,0)
 film('j',[1,3,5,7,9,11,12,13,14,15,16,17,18,20,26,46],'{}',['waist','glove'])
 task(p,'routeTest.ads(true);go(96)')
 take('k','glove','grip','reverseGrip','standing','play')
 cross_edge(p,0)
 film('n',[4,8,11,15,18,21,24,27,31,35,39,44,56,61,72,82,91,95,100,112,120],'{}',['standing'])
 take('o','glove','grip','reverseGrip','standing','play')
 task(p,'routeTest.ads(false);go(52)')
 assertjs(p,"!qa.look.native.errors.length")
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else release,size=(936,848),suffix='#audit-raid') as p:
  inspect_hands(p,sys.argv[2] if len(sys.argv)>2 else 'grasp')
