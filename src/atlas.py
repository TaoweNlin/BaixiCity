from roof import *
import pickle,re
from shapely import maximum_inscribed_circle
def source():
 return pickle.loads((root/'check/plandata.bin').read_bytes()),(root/'check/art.txt').read_text(encoding='utf8')
def pin(p,x,z,t,sz,c=deep):
 w=sum(1 if ord(l)>128 else .64 for l in t)*sz+sz*1.48
 p.rect(x-w*.5,z-sz*.87,w,sz*1.66,c,'white',sz*.09,sz*.76)
 p.txt(x,z+sz*.29,sz,t,'white','middle',700)
def ringnum(p,x,z,n,sz):
 p.dot(x,z,sz*.68,orange,'#fff',.091*sz)
 p.txt(x,z+sz*.34,sz,str(n),'white','middle',800)
def majorlabels(p):
 p.group('names')
 for x,z,t in [(-575,-533,'浅坂郊野'),(123,-527,'白鹭北岸'),(839,-535,'云港北岸'),(-527,-116,'白帆海岸'),(-58,-94,'霓湾'),(426,-119,'东屿 · 杏花里'),(847,-102,'旧港船坞')]:
  pin(p,x,z,t,22)
 for x,t in bridges.items():pin(p,x+48,-336,t,15,'#006eae')
 p.txt(170,-328,20,'云   渡   川','#02628b','middle',800,'#86edff')
 p.txt(330,133,18,'白   汐   湾','#006287','middle',700,'#a7fbff')
 p.txt(207,-8,15,'内 湾','#006e94','middle',700,'#9af9fa')
 for n,(x,z)in enumerate([(-610,-633),(-474,62),(-5,10),(121,-25),(392,-81),(515,-41),(218,-414),(820,-454),(684,-4),(851,65)],1):
  ringnum(p,x,z,n,16.5)
 for x,z,t in [(-380,-590,'上庭大道'),(660,-591,'上庭大道'),(-595,-420,'滨河北路'),(43,-431,'滨河北路'),(976,-420,'滨河北路'),(-400,-268,'滨河南路'),(478,-263,'滨河南路'),(838,-265,'滨河南路'),(-330,-165,'云海大道'),(230,-165,'云海大道'),(1014,-165,'云海大道')]:
  p.txt(x,z+4,11,t,'white','middle',700,'#30456a')
 p.end()
def floorlabels(p,d,region=None):
 p.group('numbers')
 for b in d.houses:
  if region is not None and not region.intersects(b.g):continue
  pos=maximum_inscribed_circle(b.g,tolerance=.34).coords[0]
  x,z=pos
  t=b.id
  size=4.36
  if region is not None and not region.covers(box(x-6.75,z-3.4,x+6.75,z+3.2)):continue
  p.rect(x-6.75,z-3.25,13.5,6.2,'#f8fbff',ink,.26,1.3)
  p.txt(x,z+1.36,size,t,deep,'middle',700,None,'class="num"')
 p.end()
def detailnames(p,d,zone):
 p.group('info')
 index=sh.STRtree([Point(maximum_inscribed_circle(b.g,tolerance=.35).coords[0]).buffer(7.8)for b in d.houses])
 seen=[]
 for r in d.ways:
  if r.k not in motor or r.g.length<48:continue
  for l in ls(zone.intersection(r.g)):
   if l.length<43:continue
   for k in range(max(1,round(l.length/400))):
    for frac in [.5,.29,.68,.19,.81,.4,.60]:
     t=l.length*(k+frac)/max(1,round(l.length/400))
     q=l.interpolate(t);x,z=q.coords[0]
     if zone.exterior.distance(q)<15 or min([q.distance(Point(i))for i in seen]or[200])<40:continue
     if any(math.hypot(x-a,z-b)<14 for a,b in d.junctions):continue
     ang=curveat(l,t);ang=ang-180 if ang>90 else ang+180 if ang<-90 else ang
     label=r.name.split(' · ')[0];sz=5.1
     anchor=af.rotate(rrect(x-len(label)*sz*.55,z-4,len(label)*sz*1.1,8),ang)
     if len(index.query(anchor,predicate='intersects')):continue
     p.loc(x,z,ang);pin(p,0,0,label,sz,'#344b69');p.end()
     seen.append((x,z));break
 p.end()
def paperhead(p,code,title,context):
 p.rect(0,0,1680,1188,'#fff')
 p.rect(0,0,1680,7,'url(#banner)')
 p.area('M48 26 H96 L78 65 H30 Z',blue)
 p.area('M76 53L95 30H118L91 65H66Z',orange)
 p.txt(130,58,31,title,deep,weight=800)
 p.txt(1636,36,17,'BAIXI    /    U R B A N    P L A N       •       '+code,blue,'end',750)
 p.txt(1636,61,16,context,grey,'end',600)
def frame(p,x,y,x0,z0,w,h,k,content):
 p.clip('frame',box(x,y,x+w*k,y+h*k))
 p.group('',f'transform="translate({x} {y}) scale({k}) translate({-x0} {-z0})"')
 p.add(content);p.end();p.end()
 p.rect(x,y,w*k,h*k,'none','#7192a7',.82)
def legend(p,x,y,scale=1):
 p.loc(x,y,0,scale)
 for j,(name,c)in enumerate(types.items()):
  a=j*94;p.rect(a,0,20,16,c,k=3);p.txt(a+28,14,15,name,ink,weight=600)
 p.end()
def scale(p,x,y,k,n):
 w=n*k
 for j in range(4):p.rect(x+j*w/4,y,w/4,7,ink if j%2==0 else 'white',ink,.72)
 for a,t in ((0,'0'),(.5,str(n//2)),(1,str(n)+' m')):p.txt(x+w*a,y-6,13,t,ink,'middle',600,paper)
def compass(p,x,y):
 p.txt(x,y,15,'N',ink,'middle',800,'#fff')
 p.area(f'M{x} {y+6} l-10 28 10 -6 10 6 Z',ink,'white',1.3)
 p.area(f'M{x} {y+10}v16l6 4 Z','white')
def master(d,art):
 p=Pen()
 paperhead(p,'01','白汐市    /    云渡两岸总平面','首期  1,950 × 780 m      •      长 1.95 km      •      A3   1∶5,000')
 p.rect(36,83,1608,45,'#eaf6fc',k=6)
 for i,(t,n)in enumerate([('两岸分片','07'),('建筑 / 栋',str(len(d.houses))),('规划面积 / ha','152.10'),('车行中心线 / km','22.70'),('车行跨江桥 / 座','04'),('内湾步桥 / 座','02')]):
  x=56+i*268;p.txt(x,113,16,t,grey)
  p.txt(x+218,116,25,n,blue,'end',800)
 u=Pen();majorlabels(u)
 frame(p,36,141,-830,-710,2010,870,.8,art+''.join(u.v))
 p.rect(60,152.2,1560,624,'none',ink,1,0,'stroke-dasharray="9 6"')
 compass(p,1624,163);scale(p,1410,812,.8,200)
 p.txt(46,866,16,'橙点按下列地标编号索引    /    建筑色边表示主要用途    /    蓝白线为高架轻轨建议走向',grey)
 p.txt(1636,866,16,'世界坐标 X −800 至 1150    Z −696 至 84     ·     北向上',grey,'end')
 keys=[('浅坂','梯田与坡地住区'),('海棠市集','白帆渡口与双厅'),('霓湾街口','轻轨与商业广场'),('橙翼广场','虎鲸百货与双桥'),('杏花夜集','花街与音乐现场'),('旧海关钟楼','步行街与海风广场'),('炉光美术馆','艺术水庭与河阶'),('云港北岸','海洋研究与航校'),('东屿修船所','船台与空中廊道'),('白浪客运站','巴士环与客运码头')]
 for j,(a,b)in enumerate(keys):
  x=44+j%5*322;y=886+(j//5)*85
  p.rect(x,y,298,72,'#f1f6f9',k=6);ringnum(p,x+29,y+32,j+1,16.5)
  p.txt(x+56,y+29,19,a,ink,weight=700);p.txt(x+56,y+54,16,b,grey)
 legend(p,48,1070,1.1)
 p.txt(1638,1087,17,'红色小三角为入口    /    岸线以南泊位为衔接示意',grey,'end')
 p.line([(39,1121),(1640,1121)],'#adc2d4',1.1)
 p.txt(47,1157,17,'上庭大道与云海大道控制东西交通，北侧顺坡落台，南侧沿内湾组织连续商业与公共岸线。',ink)
 p.txt(1640,1157,16,'游戏场景规划    /    建筑及道路设计底图',blue,'end',700)
 return p
areas=[('浅坂郊野','茶园露台与山景旅居','QS'),('白鹭北岸西','柳汀广场与艺术学校','BL'),('白鹭北岸东','炉光美术馆与双帆塔','BL'),('云港北岸','航海学院与科研港','YG'),('白帆海岸','水产中心与运动学院','BF'),('霓湾','换乘广场与内湾百货','NW'),('东屿 · 杏花里','映潮桥、夜集与钟楼','DY'),('旧港船坞','观景廊与白浪客站','JG')]
def regional(d,art,n):
 p=Pen();x0=[-800,-292,115,565][n%4];z0=-713 if n<4 else -294
 k=8/3;w=585;h=380;reg=box(x0,z0,x0+w,z0+h)
 title,desc,key=areas[n]
 paperhead(p,'%02d'%(n+2),title+'    /    '+desc,'分区索引    '+key+'     •     A3   1∶1,500    /    北向上')
 u=Pen();floorlabels(u,d,reg);detailnames(u,d,reg)
 frame(p,60,79,x0,z0,w,h,k,art+''.join(u.v))
 compass(p,1651,104);scale(p,1465,1158,k,50)
 p.txt(61,1125,15,'图框 X '+str(x0)+' 至 '+str(x0+w)+' m      Z '+str(z0)+' 至 '+str(z0+h)+' m     /     建筑编号与可查询图册一致，相邻图页共用接边。',grey)
 legend(p,61,1147,.98)
 p.txt(1352,1161,15,'红色小三角为主要入口',ink,'end',600)
 return p
if __name__=='__main__':
 d,art=source()
 p=master(d,art);p.save(root/'plates/01.svg',1680,1188)
 for n in range(8):regional(d,art,n).save(root/'plates'/('%02d.svg'%(n+2)),1680,1188)
