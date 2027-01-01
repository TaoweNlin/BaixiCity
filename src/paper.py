from fabric import *
from xml.sax.saxutils import escape
import random
import numpy as np
ink='#162f51';deep='#09274c';blue='#136bdc';teal='#008f98';orange='#f96a32';paper='#f6fafc';grey='#516b86'
fills={'住宅':'#fbf8f0','商住':'#fff0d1','商业':'#ffd9b3','办公':'#d3ebff','文教':'#dce0ff','公共':'#f2e7ff','旅馆':'#e2e6ff','工业':'#dce9ef','交通':'#bdfff7','设施':'#d1dfe4'}
types={'住宅':'#f4b84f','商住':'#ff9462','商业':'#ff6943','办公':'#1e99ee','文教':'#9d81fc','公共':'#bf73d9','旅馆':'#7667d2','工业':'#6f92a9','交通':'#13bdc2','设施':'#76929c'}
def fmt(n):
 return ('%.2f'%n).rstrip('0').rstrip('.')
def xy(p):return fmt(p[0])+','+fmt(p[1])
def coords(pts):return ' '.join(map(xy,pts))
def pathstr(g):
 if type(g)==str:return g
 if not hasattr(g,'geom_type'):return 'M'+coords(g)
 if g.is_empty:return ''
 if g.geom_type=='Polygon':
  return ''.join(['M'+coords(q.coords[:-1])+'Z'for q in (g.exterior,*g.interiors)])
 if g.geom_type in ('LineString','LinearRing'):return 'M'+coords(g.coords)
 if hasattr(g,'geoms'):return ''.join(map(pathstr,g.geoms))
 return ''
def rng(seed):return random.Random(str(seed))
def shift(g,x,z):return af.translate(g,x,z)
def rrect(x,y,w,h,k=0):
 return roundbox(x,y,x+w,y+h,k) if k else box(x,y,x+w,y+h)
def block_fit(g):
 rec=g.minimum_rotated_rectangle
 p=list(rec.exterior.coords)
 q=[math.dist(a,b)for a,b in zip(p,p[1:3])]
 i=int(q[1]>q[0]);v=p[i];w=p[i+1]
 ang=(math.degrees(math.atan2(w[1]-v[1],w[0]-v[0]))+90)%180-90
 return (*rec.centroid.coords[0],max(q),min(q),ang)
def unit(v):
 l=math.hypot(*v) or 1.
 return v[0]/l,v[1]/l
def toward(a,b):return unit((b[0]-a[0],b[1]-a[1]))
def defns():
 defs=['''<defs><style>text{font-family:"Microsoft YaHei","Noto Sans CJK SC",sans-serif;font-variant-numeric:tabular-nums}path,polyline{stroke-linejoin:round;stroke-linecap:round}.num{font-family:"Bahnschrift","Arial",sans-serif;font-weight:700}.zone{text-anchor:middle;font-weight:700;letter-spacing:.5px}</style>''']
 for name,cols in {
  'lagoon':['#53dded','#12bade','#088bce'],
  'shallas':['#99f3ee','#40d4e1'],
  'pool':['#61dcfa','#1fb3db'],
  'glass':['#ccfbff','#63d1f5','#348bda'],
  'canopy':['#ffd549','#ff7d32','#ff535c'],
  'cover':['#fafbff','#d3e5f1'],
  'quick':['#0155b9','#004793'],
  'banner':['#143b79','#0867b3','#048dba']
 }.items():
  defs.append(f'<linearGradient id="{name}" x1="0%" y1="0%" x2="50%" y2="100%">'+''.join(f'<stop offset="{100*i/(len(cols)-1)}%" stop-color="{a}"/>'for i,a in enumerate(cols))+'</linearGradient>')
 for name,color,stroke,spacing,rot in [('pave','#e3ebec','#cfdce0',3.4,0),('terrazzo','#f8edde','#ecdaca',4.5,15),('plaza','#f5f4ec','#e6e1d8',2.2,0),('tile','#d7e5ec','#b6ccda',3,45),('work','#c4d3df','#b5c7d3',6,0),('field','#a8d16a','#86bc53',3.4,13),('lawn','#a9e1ad','#93d293',4,19),('sand','#ffe7ac','#ffd48b',3,-14),('pier','#f8d8ae','#e3b47e',1,0),('greenroof','#94d89a','#70c58d',3,-20),('new','#fcab52','#fa8443',4.3,33)]:
  z=spacing
  defs.append(f'<pattern id="{name}" width="{z}" height="{z}" patternUnits="userSpaceOnUse" patternTransform="rotate({rot})"><rect width="{z+.12}" height="{z+.12}" fill="{color}"/><path d="M0 0V{z}'+(''if name in ('greenroof','field','lawn','pier','sand')else f'M0 0H{z}')+f'" stroke="{stroke}" stroke-width=".26"/></pattern>')
 pal=[['#247765','#56b678','#9ade72','#d5f996'],['#236866','#39a780','#6ecb9c','#beef9f'],['#b95488','#fd84b4','#ffb3cf','#ffe4e8'],['#34587c','#2c9e93','#47c5ad','#98e4ad'],['#36827b','#69bd78','#a6db6b','#e3f8a8'],['#226f6a','#259884','#64ba6f','#82d892']]
 for n,(a,b,c,d)in enumerate(pal):
  rand=rng(n)
  def dots(x,y,r):
   pts=[]
   for j in range(20):
    ang=j*math.pi/10;w=r*rand.uniform(.85,1.09) if j%2==0 else r*rand.uniform(.79,.96)
    pts.append((x+w*math.cos(ang),y+w*math.sin(ang)))
   return 'M'+coords(pts)+'Z'
  if n==3:
   k=''.join(f'<path d="M0 0 Q.24 -.71 -.11 -1 Q-.34 -.7 0 0" fill="{c if j%3 else b}" stroke="{a}" stroke-width=".05" transform="rotate({45*j})"/>'for j in range(8))
  else:
   k=f'<path d="{dots(0,0,1)}" fill="{b}" stroke="{a}" stroke-width=".072"/><path d="{dots(-.1,-.12,.82)}" fill="{c}"/><path d="{dots(-.32,-.34,.44)}" fill="{d}"/><circle cx=".27" cy="-.39" r=".18" fill="{d}"/>'
  defs.append(f'<g id="tree{n}"><ellipse cx=".48" cy=".64" rx="1" ry=".9" fill="#16355d" opacity=".19"/>{k}</g>')
 defs.append('</defs>')
 return ''.join(defs)
class Pen:
 def __init__(self):self.v=[]
 def add(self,s):self.v.append(s)
 def group(self,tag='',extra=''):
  prop=f'id="{tag}"'if tag else ''
  self.add(f'<g {prop} {extra}>')
 def end(self):self.add('</g>')
 def txt(self,x,y,size,t,c=ink,align='start',weight=600,halo=None,extras=''):
  edge=f'paint-order="stroke" stroke="{halo}" stroke-width="{fmt(size*.24)}" stroke-linejoin="round"'if halo else ''
  self.add(f'<text x="{fmt(x)}" y="{fmt(y)}" font-size="{fmt(size)}" fill="{c}" font-weight="{weight}" text-anchor="{align}" {edge} {extras}>{escape(str(t))}</text>')
 def area(self,g,fill='none',edge=None,w=1,a=''):
  d=pathstr(g)
  if not d:return
  ed=f' stroke="{edge}" stroke-width="{fmt(w)}"'if edge else ''
  self.add(f'<path d="{d}" fill="{fill}" fill-rule="evenodd"{ed} {a}/>')
 def line(self,g,c,w=1,dash=None,a=''):
  if dash:a+=f' stroke-dasharray="{dash}"'
  self.area(g,'none',c,w,a)
 def dot(self,x,z,r,c,e=None,w=1,a=''):
  ed=f' stroke="{e}" stroke-width="{fmt(w)}"'if e else ''
  self.add(f'<circle cx="{fmt(x)}" cy="{fmt(z)}" r="{fmt(r)}" fill="{c}"{ed} {a}/>')
 def rect(self,x,y,w,h,c,e=None,sw=.5,k=0,a=''):
  ed=f' stroke="{e}" stroke-width="{fmt(sw)}"'if e else ''
  self.add(f'<rect x="{fmt(x)}" y="{fmt(y)}" width="{fmt(w)}" height="{fmt(h)}" rx="{fmt(k)}" fill="{c}"{ed} {a}/>')
 def clip(self,key,g):
  self.add(f'<defs><clipPath id="clip{key}"><path d="{pathstr(g)}" clip-rule="evenodd" fill-rule="evenodd"/></clipPath></defs><g clip-path="url(#clip{key})">')
 def loc(self,x,z,angle=0,scale=1,tag=''):self.group(tag,f'transform="translate({fmt(x)} {fmt(z)}) rotate({fmt(angle)}) scale({round(scale,4)})"')
 def save(self,name,w,h,view=None,defs=True):
  view=view or ('0 0 '+fmt(w)+' '+fmt(h))
  st=f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{w}" height="{h}" viewBox="{view}">'+(defns() if defs else '')+''.join(self.v)+'</svg>'
  Path(name).write_text(st,encoding='utf8')
