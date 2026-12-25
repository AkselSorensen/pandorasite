# Blasons (kamon) de Kimetsu Pandora : formes construites par géométrie, une seule encre, même anneau, mêmes jours de 5 unités.
import math, cv2, numpy as np
from shapely.geometry import Polygon, Point, LineString, box, MultiPolygon
from shapely.ops import unary_union as U
from shapely.affinity import rotate as rot, translate as tr, scale as sc
J=5.0; O=(0,0)
def C(r,x=0,y=0): return Point(x,y).buffer(r,64)
def bez(*p,n=40):
    out=[]
    for k in range((len(p)-1)//3):
        a,b,c,d=[np.array(q,float) for q in p[k*3:k*3+4]]
        for i in range(n): t=i/n; out.append(tuple((1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d))
    out.append(p[-1]); return out
def shape(*p): return Polygon(bez(*p)).buffer(0)
def turn(s,n,a0=0): return U([rot(s,a0+i*360/n,origin=O) for i in range(n)])
def ribbon(pts,w): # largeur variable le long d'une courbe
    L,R=[],[]; n=len(pts)
    for i,(x,y) in enumerate(pts):
        a=pts[max(0,i-1)]; b=pts[min(n-1,i+1)]; dx,dy=b[0]-a[0],b[1]-a[1]; d=math.hypot(dx,dy) or 1; h=w(i/(n-1))/2; L.append((x-dy/d*h,y+dx/d*h)); R.append((x+dy/d*h,y-dx/d*h))
    return Polygon(L+R[::-1]).buffer(0)
def spiral(r0,r1,a0,a1,n=70): return [((r0+(r1-r0)*t)*math.cos(math.radians(a0+(a1-a0)*t)),(r0+(r1-r0)*t)*math.sin(math.radians(a0+(a1-a0)*t))) for t in [i/(n-1) for i in range(n)]]
RING=C(100)-C(91.5); IN=C(84)
def stack(*layers): # chaque couche se détache de la précédente par un jour
    acc=Polygon()
    for l in layers: acc=U([acc-l.buffer(J*.8,join_style=2 if l.geom_type!='x' else 1),l])
    return acc
K={}
# y vers le bas, comme en SVG
# Eau : trois vagues d'écume qui se poursuivent
def wave():
    body=ribbon(spiral(80,30,200,20),lambda t:4+34*math.sin(math.pi*min(1,t*.62+.05))**1.1); curl=ribbon(spiral(30,9,20,-190),lambda t:30*(1-t)**.8+3); foam=U([C(6.4,*p) for p in [(41,22),(50,10),(35,34)]])
    return body,curl,foam
sc_=[]
for row in range(-1,5):
    for col in range(-3,4):
        x=col*74+(37 if row%2 else 0); y=-62+row*44+34; big=C(43,x,y); s=U([big-C(34,x,y),C(27,x,y)-C(18.5,x,y),C(11,x,y)]); sc_.append((big,s))
sea=Polygon()
for big,s in sc_: sea=U([sea-big.buffer(4.5),s])
K['eau']=sea&IN
# Foudre : trois éclairs autour d'un centre
b=Polygon([(-5,-82),(23,-74),(9,-44),(27,-41),(-7,-6),(1,-33),(-19,-36)])
bolt=Polygon([(6,-54),(26,-54),(12,-14),(30,-14),(-10,54),(0,6),(-22,6)]); K['foudre']=U([sc(tr(bolt,-4,0),.92,.92,origin=O),U([rot(C(10,0,-73)-C(4.4,0,-73),i*45+22.5,origin=O) for i in range(8)])])
# Flammes : cinq langues qui tournent
f=shape((-3,-14),(-36,-30),(-30,-62),(4,-84),(0,-66),(28,-58),(24,-30),(21,-20),(8,-14),(-3,-14))
core=shape((1,-24),(-12,-34),(-8,-50),(5,-59),(4,-49),(14,-46),(12,-34),(10,-28),(5,-24),(1,-24))
K['flammes']=U([turn(f-core.buffer(0),5) if False else Polygon()]);
fl=[]
for i in range(5): fl.append(rot(f,i*72,origin=O))
acc=Polygon()
for i,x in enumerate(fl): acc=U([acc-x.buffer(J*.7),x-(fl[0].buffer(J*.7) if i==4 else Polygon())])
K['flammes']=(acc-turn(core,5)-C(13))|C(8)
# Vent : trois rafales enroulées
g=[]
for i in range(3):
    a=i*120
    g.append(ribbon(spiral(80,22,a,a+215),lambda t:3+15*math.sin(math.pi*t**.7))); g.append(ribbon(spiral(62,30,a+18,a+120),lambda t:2+7*math.sin(math.pi*t)))
    x,y=(22*math.cos(math.radians(a+215)),22*math.sin(math.radians(a+215)))
fo=shape((0,76),(-46,76),(-64,44),(-52,12),(-46,-2),(-40,-10),(-36,-22),(-30,-10),(-28,-2),(-22,2),(-30,-34),(-12,-60),(12,-82),(8,-60),(16,-48),(28,-36),(34,-30),(40,-34),(40,-46),(58,-22),(66,8),(58,36),(50,64),(28,76),(0,76)); fi=shape((2,64),(-26,64),(-34,42),(-22,24),(-14,12),(-6,4),(-4,-16),(12,-4),(16,8),(16,18),(20,16),(23,12),(24,6),(36,24),(36,64),(2,64)); fj=shape((2,56),(-10,56),(-14,44),(-8,35),(-3,28),(0,22),(2,14),(8,24),(16,32),(16,42),(16,52),(10,56),(2,56)); K['flammes']=tr(U([fo-fi,fj]),-1,3)
K['vent']=(U(g)|U([C(8.5,24*math.cos(math.radians(a+212)),24*math.sin(math.radians(a+212))) for a in (0,120,240)]))&IN
# Pierre : carapace, trois faces taillées
H=lambda r:Polygon([(r*math.cos(math.radians(60*i-90)),r*math.sin(math.radians(60*i-90))) for i in range(6)])
rh=Polygon([(0,0),(58*math.cos(math.radians(-150)),58*math.sin(math.radians(-150))),(0,-58),(58*math.cos(math.radians(-30)),58*math.sin(math.radians(-30)))])
face=rh.buffer(-2.6,join_style=2); face=face-(rh.buffer(-10,join_style=2)-rh.buffer(-14.5,join_style=2))
K['pierre']=U([H(83)-H(70),turn(face,3)])
# Brume : bancs superposés
rows=[(-56,-34,40),(-36,-62,18),(-16,-22,74),(4,-78,30),(24,-40,64),(44,-58,20),(62,-14,40)]
K['brume']=U([LineString([(a,y),(b,y)]).buffer(7,32) for y,a,b in rows]+[LineString([(38,-36),(58,-36)]).buffer(7,32),LineString([(-62,-16),(-46,-16)]).buffer(7,32),LineString([(50,4),(72,4)]).buffer(7,32),LineString([(40,44),(48,44)]).buffer(7,32)])&IN
# Insecte : papillon
up=shape((6,-8),(14,-44),(46,-74),(72,-54),(84,-40),(74,-8),(46,2),(30,8),(14,4),(6,-8)); lo=shape((6,4),(22,8),(50,10),(56,30),(60,50),(40,70),(26,58),(14,46),(8,24),(6,4))
ups=up-(C(11,53,-36)-C(5,53,-36))-shape((14,-10),(22,-26),(30,-36),(38,-42),(34,-26),(26,-14),(14,-10)); los=lo-(C(8,38,38)-C(3.6,38,38)); los=los-ups.buffer(J*.8)
wing=U([ups,los]); body=U([LineString([(0,-14),(0,44)]).buffer(4.4),C(7,0,-20)]); ant=ribbon(bez((2,-26),(4,-46),(14,-62),(26,-68)),lambda t:3.4)|C(4.4,27,-68)
w2=U([wing,ant]); K['insecte']=U([w2,sc(w2,-1,1,origin=O),body])
# Sang : disque lacéré
cl=[ribbon([(-70+140*t+dx,(-52+104*t)*1.0+dy-22*math.sin(math.pi*t)) for t in [i/60 for i in range(61)]],lambda t:15*math.sin(math.pi*t)**.7+.2) for dx,dy in ((22,-26),(0,4),(-24,33))]
drop=lambda x,y,r:U([C(r,x,y),Polygon([(x-r*.93,y-r*.36),(x,y-r*2.3),(x+r*.93,y-r*.36)])])
goutte=shape((0,-80),(6,-46),(54,-10),(54,28),(54,58),(30,76),(0,76),(-30,76),(-54,58),(-54,28),(-54,-10),(-6,-46),(0,-80)); gr=[ribbon([(-66+132*t,y+34*t-14*math.sin(math.pi*t)) for t in [i/60 for i in range(61)]],lambda t:12*math.sin(math.pi*t)**.6+.2) for y in (-26,2,30)]; K['sang']=goutte-U(gr)
# Rareté : quatre losanges, du plus vide au plus plein
D=lambda r:Polygon([(0,-r),(r*1.0,0),(0,r),(-r*1.0,0)])
K['rarete']=U([tr(D(35)-D(28),0,42),tr(D(35)-D(20.5),-42,0),tr(D(35)-D(11),42,0),tr(D(35),0,-42)])
# Deux sabres croisés
def sword():
    arc=lambda t:(-3+9*math.sin(math.pi*t*.9),-78+108*t)
    blade=ribbon([arc(i/50) for i in range(51)],lambda t:10.5*min(1,t*7+.05)); grip=box(-5.2,38,5.2,80); cuts=U([rot(box(-9,-1.1,9,1.1),28).__class__(tr(rot(box(-9,-1.2,9,1.2),28,origin=O),0,y).exterior) for y in (47,56,65,74)]); g=sc(C(1),13,4.2); g=tr(g,0,33); return U([blade,(grip-cuts),g])
s1=rot(sword(),38,origin=O); s2=sc(s1,-1,1,origin=O); K['duel']=U([s1-s2.buffer(J*.8),s2])
# Parchemin
sheet=box(-38,-52,38,52); lines=U([box(-24,y-2.4,x,y+2.4) for y,x in ((-30,24),(-15,12),(0,24),(15,4),(30,18))]); rod=lambda y:U([LineString([(-52,y),(52,y)]).buffer(8.4),box(-64,y-4,64,y+4)])
K['quete']=U([(sheet-lines)-U([rod(-58),rod(58)]).buffer(J*.8),rod(-58),rod(58)])
# Crocs
m=shape((-66,-10),(-40,-34),(40,-34),(66,-10),(48,34),(24,48),(0,48),(-24,48),(-48,34),(-66,-10)); teeth=U([Polygon([(x-w,-36),(x+w,-36),(x+(2 if x>0 else -2 if x<0 else 0),-36+h+18)]) for x,w,h in ((-37,11,40),(37,11,40),(-13,10,16),(13,10,16))]+[Polygon([(x-w,52),(x+w,52),(x,52-h)]) for x,w,h in ((-23,10,34),(23,10,34),(0,9,20))])
K['croc']=C(78)-(m-teeth.buffer(0))
# Pioche et marteau croisés
haft=box(-4.6,-52,4.6,80); head=ribbon([(-52+104*t,-46-17*math.sin(math.pi*t)) for t in [i/50 for i in range(51)]],lambda t:19*math.sin(math.pi*t)**.6+.3); pick=U([haft-head.buffer(J*.7),head,box(-8,-72,8,-66)]) ; ham=U([haft-box(-29,-74,29,-42).buffer(J*.7),box(-27,-74,20,-44),box(24,-70,30,-48)])
p1=rot(pick,-40,origin=(0,6)); p2=rot(ham,40,origin=(0,6)); K['forge']=U([p1-p2.buffer(J*.8),p2])
# Pièce trouée : un cours qui monte, un qui descend
ar=Polygon([(-47,30),(-47,-4),(-60,-4),(-38,-34),(-16.5,-4),(-29,-4),(-29,30)]); K['bourse']=C(80)-box(-13,-20,13,20)-ar-rot(ar,180,origin=O)
# Deux carpes qui tournent
sp=spiral(50,50,-62,62); body=ribbon(sp,lambda t:3+34*math.sin(math.pi*min(1,(1-t)*.80+.17))**1.0*(1 if t<.98 else .8)); 
tail=Polygon([(50*math.cos(math.radians(-60)),50*math.sin(math.radians(-60))),(4,-68),(14,-50),(8,-32)]).buffer(1.6)
hx,hy=50*math.cos(math.radians(50)),50*math.sin(math.radians(50)); eye=C(3.8,hx+6,hy-2); gill=ribbon([(50*math.cos(math.radians(30))+18*t,50*math.sin(math.radians(30))+18*t*.55-4) for t in (-1,-.5,0,.5,1)],lambda t:3.6)
scales=U([C(7,(50+o)*math.cos(math.radians(a)),(50+o)*math.sin(math.radians(a)))-C(4.4,(50+o)*math.cos(math.radians(a))+1.5,(50+o)*math.sin(math.radians(a))+2.6) for a,o in ((-22,0),(-6,-7),(-6,7),(10,0))])
fin=shape((66,-22),(84,-20),(82,-2),(68,6),(70,-4),(68,-12),(66,-22)); fish=U([body,tail,fin])-eye-gill-scales; K['peche']=turn(fish,2)&IN
# Coffre
lid=shape((-60,-8),(-60,-52),(-34,-58),(0,-58),(34,-58),(60,-52),(60,-8))&box(-60,-58,60,-8); base=box(-60,-1,60,54); band=lambda x:box(x-2.4,-60,x+2.4,56); lock=U([box(-13,-18,13,20)]); key=U([C(4.6,0,-3),box(-2,-3,2,11)])
K['coffre']=U([(U([lid,base])-U([band(-36),band(-24),band(36),band(24)])-lock.buffer(J*.8)),lock-key])
# Faux et lance croisées
manche=box(-4.4,-60,4.4,82); faux_=U([box(-4.4,-66,4.4,82),ribbon(bez((-7,-62),(16,-80),(50,-70),(66,-30)),lambda t:22*(1-t)**.8+.4)]); fer=shape((0,-90),(7,-74),(12,-62),(6,-44),(3,-41),(-3,-41),(-6,-44),(-12,-62),(-7,-74),(0,-90))-LineString([(0,-74),(0,-52)]).buffer(1.5); lance_=U([box(-4,-40,4,82),fer,box(-12,-37,12,-31)])
a1=tr(rot(lance_,-40,origin=O),-2,0); a2=tr(rot(faux_,34,origin=O),-4,2); K['classe']=U([a1-a2.buffer(J*.8),a2])&C(85)
# Haori
h=Polygon([(0,-60),(18,-60),(82,-40),(76,18),(46,14),(44,0),(48,64),(0,64)]); h=h-Polygon([(0,-62),(13,-62),(3,-20),(3,66),(0,66)])-ribbon([(20,-62),(9,-16),(9,66)],lambda t:3.4)-box(-1,46,60,50)-LineString([(43,-46),(45,2)]).buffer(1.8)-U([Polygon([(x,62),(x+5.5,53),(x+11,62)]) for x in (12,23,34)])-ribbon([(69,-46),(65,18)],lambda t:3.4)
K['tenue']=U([h,sc(h,-1,1,origin=O)]); K['tenue']=tr(K['tenue'],0,-1)
# Masque de renard
f=shape((0,-34),(-10,-38),(-18,-40),(-24,-38),(-34,-58),(-46,-74),(-60,-82),(-64,-56),(-64,-34),(-56,-10),(-54,16),(-34,40),(-18,56),(-10,72),(-4,76),(0,76))
f=f-shape((-52,-62),(-42,-52),(-36,-42),(-32,-34),(-40,-32),(-46,-26),(-50,-20),(-55,-34),(-55,-48),(-52,-62))-shape((-44,-6),(-34,-14),(-20,-8),(-9,10),(-22,12),(-36,8),(-44,-6))-U([ribbon([(-46+a,18+b),(-34+a,24+b),(-22+a,26+b)],lambda t:4.2*(1-t)+.6) for a,b in ((0,2),(6,13),(13,24))])
f=f-shape((0,-28),(-7,-20),(-7,-8),(0,2)); f=f-shape((0,52),(-5,53),(-9,56),(-8,60),(-5,65),(-2,66),(0,66))
K['masque']=tr(U([f,sc(f,-1,1,origin=O),box(-.6,4,.6,50)]),0,2)
# Emblème du serveur, retracé
im=cv2.imread(__file__.replace('kamon.py','embleme.webp'),cv2.IMREAD_UNCHANGED)[:,:,3]; im=cv2.GaussianBlur(cv2.resize(im,None,fx=6,fy=6,interpolation=cv2.INTER_CUBIC),(0,0),5); _,th=cv2.threshold(im,127,255,0); cs,hi=cv2.findContours(th,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); pol=Polygon()
for c,h in zip(cs,hi[0]):
    if len(c)>60: q=Polygon(c[:,0,:].astype(float)).buffer(0); pol=pol-q if h[3]>=0 else pol|q
x0,y0,x1,y1=pol.bounds; k=146/max(x1-x0,y1-y0); K['escouade']=sc(tr(pol,-(x0+x1)/2,-(y0+y1)/2),k,k,origin=O)
def path(g):
    gs=g.geoms if hasattr(g,'geoms') else [g]; o=''
    for p in gs:
        if p.geom_type!='Polygon' or p.area<4: continue
        for r in [p.exterior,*p.interiors]: o+='M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in r.simplify(.22).coords[:-1])+'Z'
    return o
if __name__=='__main__':
    out='<svg xmlns="http://www.w3.org/2000/svg" hidden>'
    prev='<body style="margin:0;background:#16070d;color:#f6ece6;display:grid;grid-template-columns:repeat(5,230px);gap:14px;padding:14px">'
    for n,g in K.items():
        d=path(U([RING,g])); out+=f'<symbol id="k-{n}" viewBox="-101 -101 202 202"><path fill-rule="evenodd" d="{d}"/></symbol>'; prev+=f'<svg viewBox="-101 -101 202 202" fill="currentColor"><path fill-rule="evenodd" d="{d}"/></svg>'
    prev+=''.join(f'<svg width=44 viewBox="-101 -101 202 202" fill="currentColor"><path fill-rule="evenodd" d="{path(U([RING,g]))}"/></svg>' for g in K.values())
    open('kamon.svg','w').write(out+'</svg>'); open('kamon.html','w').write(prev); print(len(out))
