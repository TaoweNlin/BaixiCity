from raid_cast import *
from raid_control import smoke_loadout,tall,low,objects,finish
if __name__=='__main__':
 with check(sys.argv[1] if len(sys.argv)>1 else preview,size=(1740,820),suffix='#audit-raid') as p:
  boot(p);author(p);lineup(p,'harbor')
  p.set_viewport_size({'width':1440,'height':810});step(p,2)
  strict=len(sys.argv)>2 and sys.argv[2]=='strict'
  smoke_loadout(p);tall(p,strict);low(p,strict);objects(p,strict);finish(p)

