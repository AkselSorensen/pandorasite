# « La nuit tient » : thème original de Kimetsu Pandora, composé et synthétisé ici. Aucun échantillon, aucune mélodie reprise.
# python theme.py → theme.wav   (pip install numpy scipy)
import numpy as np
from scipy.signal import lfilter, fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BPM=84; B=60/BPM; BAR=4*B; BARS=30; N=int((BARS*BAR+5)*SR); R=np.random.default_rng(7)
bus={k:np.zeros((2,N)) for k in ('sec','salle','peau')}
hz=lambda m:440*2**((m-69)/12)
def frappe(x,t,g=1,pan=0,wet=.4): put(x,t,g,pan,wet,'peau')
def put(x,t,g=1,pan=0,wet=.4,ou='sec'):
    i=int(t*SR); x=x[:max(0,N-i)]; l,r=np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4); s=np.stack([x*l,x*r])*g*1.4 if x.ndim==1 else x[:,:N-i]*g
    bus[ou][:,i:i+s.shape[1]]+=s*(1-wet*.5); bus['salle'][:,i:i+s.shape[1]]+=s*wet
def env(n,a,r): e=np.ones(n); a=min(int(a*SR),n//2); r=min(int(r*SR),n//2); e[:a]=np.sin(np.linspace(0,np.pi/2,a))**2; e[-r:]*=np.cos(np.linspace(0,np.pi/2,r))**2; return e
def band(x,lo,hi): return sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),x)
def low(x,f): return sosfilt(butter(2,f,'low',fs=SR,output='sos'),x)
def cordes(m,d,bright=2600,a=.12,r=.35,voix=6): # section de cordes : plusieurs archets désaccordés, large en stéréo
    n=int(d*SR); t=np.arange(n)/SR; out=np.zeros((2,n)); f=hz(m)
    for v in range(voix):
        vib=1+.0032*np.sin(2*np.pi*(5+.4*R.random())*t+R.random()*6)*np.clip(t*2,0,1); ph=2*np.pi*np.cumsum(f*(1+(R.random()-.5)*.009)*vib)/SR+R.random()*6; x=np.zeros(n)
        for h in range(1,int(min(34,9000/f))+1): x+=np.sin(ph*h)/h/(1+(h*f/bright)**2.2)
        p=(v/(voix-1)-.5)*1.5; out[0]+=x*np.cos((p+1)*np.pi/4); out[1]+=x*np.sin((p+1)*np.pi/4)
    return out/voix*env(n,a,r)
def choeur(m,d,a=.5,r=.7): # « ah » : harmoniques passées dans trois formants
    n=int(d*SR); t=np.arange(n)/SR; out=np.zeros((2,n)); f=hz(m)
    for v in range(6):
        ph=2*np.pi*np.cumsum(f*(1+(R.random()-.5)*.011)*(1+.005*np.sin(2*np.pi*(4.7+R.random())*t+R.random()*6)))/SR+R.random()*6; x=np.zeros(n)
        for h in range(1,int(min(30,5000/f))+1): q=h*f; x+=np.sin(ph*h)*(np.exp(-((q-720)/190)**2)+.55*np.exp(-((q-1150)/220)**2)+.22*np.exp(-((q-2700)/420)**2)+.10/h)
        p=(v/5-.5)*1.7; out[0]+=x*np.cos((p+1)*np.pi/4); out[1]+=x*np.sin((p+1)*np.pi/4)
    return out/6*env(n,a,r)
def koto(m,d=3.2,dur=.996): # corde pincée (Karplus-Strong), avec l'attaque de l'ongle
    f=hz(m); P=int(SR/f-.5); n=int(d*SR); ex=np.zeros(n); b=R.uniform(-1,1,P); b=np.convolve(b,[.25,.5,.25],'same')-np.roll(b,P//5)*.55; ex[:P]=b; a=np.zeros(P+2); a[0]=1; a[P]=-.5*dur; a[P+1]=-.5*dur; x=lfilter([1],a,ex); c=R.normal(0,1,900)*np.exp(-np.arange(900)/130); x[:900]+=band(c,1800,6000)*.5; return x/np.abs(x).max()*env(n,.001,.5)
def flute(m,d,prev=None): # shakuhachi : souffle, glissé d'arrivée, vibrato qui s'ouvre
    n=int(d*SR); t=np.arange(n)/SR; g=np.exp(-t*16)*((prev-m) if prev else -1.2); f=hz(m+g+.18*np.sin(2*np.pi*5.1*t)*np.clip(t*1.4-.35,0,1)); ph=2*np.pi*np.cumsum(f)/SR; x=np.sin(ph)+.34*np.sin(2*ph)+.16*np.sin(3*ph)+.05*np.sin(4*ph); br=band(R.normal(0,1,n),max(300,hz(m)*.9),min(9000,hz(m)*3.4)); return (x*.8+br*(.22+.9*np.exp(-t*20)))*env(n,.05,.16)
def taiko(f=62,d=1.7,dur=1): n=int(d*SR); t=np.arange(n)/SR; ph=2*np.pi*np.cumsum(f*(1+1.5*np.exp(-t*30)))/SR; x=np.sin(ph)*np.exp(-t*3.4)+.45*np.sin(ph*1.59)*np.exp(-t*7)+.25*np.sin(ph*2.3)*np.exp(-t*11); return np.tanh((x+low(R.normal(0,1,n),1500)*np.exp(-t*46)*2.2*dur)*1.5)
def bord(): n=int(.22*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*870*t)*np.exp(-t*60)+band(R.normal(0,1,n),900,5200)*np.exp(-t*70)*1.6)
def souffle(d,up=True): n=int(d*SR); t=np.linspace(0,1,n); e=t**3 if up else (1-t)**4; return np.stack([band(R.normal(0,1,n),2500,13000) for _ in 'ab'])*e
T=lambda bar,beat=0:(bar*4+beat)*B
# Harmonie, un accord par mesure. Ré mineur, avec un la majeur qui tire vers le retour.
AC={'Dm':(38,(62,65,69)),'Bb':(34,(62,65,70)),'C':(36,(60,64,67)),'Gm':(31,(58,62,67)),'F':(41,(60,65,69)),'A':(33,(61,64,69)),'Asus':(33,(62,64,69))}
G=['Dm','Dm','Bb','Asus']+['Dm','Bb','F','C','Gm','Bb','Asus','A']+['Dm','C','Bb','F','Gm','Dm','Asus','A']+['Bb','C','Dm','F','Gm','Bb','A','A']+['Dm','Dm']
# Mélodie : (temps depuis le début de la section, hauteur, durée)
M1=[(0,69,1.5),(1.5,74,.5),(2,72,2),(4,70,1.5),(5.5,69,.5),(6,65,2),(8,67,1),(9,69,1),(10,72,2),(12,67,3.5),(16,70,1.5),(17.5,74,.5),(18,77,2),(20,76,1),(21,74,1),(22,70,2),(24,74,3),(27,76,1),(28,73,4)]
M2=[(0,74,3),(3,77,1),(4,76,2),(6,72,2),(8,74,1.5),(9.5,77,.5),(10,82,2),(12,81,3),(15,77,1),(16,79,2),(18,77,1),(19,74,1),(20,77,3),(23,81,1),(24,79,2),(26,76,2),(28,81,4)]
M3=[(0,82,2),(2,81,1),(3,77,1),(4,79,3),(7,76,1),(8,81,2),(10,77,2),(12,84,3),(15,81,1),(16,82,2),(18,79,2),(20,77,1),(21,79,1),(22,82,2),(24,81,4),(28,85,3.6)]
# Ouverture : vent et koto seuls
put(np.stack([low(band(R.normal(0,1,int(14*SR)),180,900),700)*(1+.6*np.sin(np.linspace(0,9,int(14*SR))+k)) for k in (0,1.3)])*env(int(14*SR),3,5),0,.10)
for b,m,g in [(0,50,.5),(0,62,.5),(1.5,69,.42),(2.25,70,.36),(3,69,.4),(4,65,.42),(5.5,62,.36),(6,64,.38),(7,57,.4),(8,46,.45),(8,70,.42),(9,69,.36),(9.5,65,.34),(10.5,62,.4),(12,45,.45),(12,69,.44),(13,74,.38),(13.5,76,.36),(14,69,.4),(15,64,.36),(15.5,62,.34)]: put(koto(m,4),T(0,b),g*.55,R.uniform(-.4,.4),.6)
frappe(taiko(52,2.4),T(2),.35,0,.7); frappe(taiko(52,2.4),T(3,2),.4,0,.7); put(souffle(BAR),T(3),.10,0,.5)
for i,name in enumerate(G):
    bass,ch=AC[name]; sec=0 if i<4 else 1 if i<12 else 2 if i<20 else 3 if i<28 else 4
    if sec in (1,2,3):
        lv={1:.09,2:.12,3:.16}[sec]
        for m in ch: put(cordes(m,BAR+.3,1500+500*sec,.35,.5),T(i),lv,0,.55)
        put(cordes(bass+12 if bass<36 else bass,BAR+.25,900,.15,.4),T(i),.15,0,.35); put(cordes(bass,BAR+.25,600,.15,.4,3),T(i),.09,0,.25)
    if sec==1:
        for k,b in enumerate((0,1,1.5,2.5,3,3.5)): put(koto((ch*2)[k]+(12 if k>2 else 0),2.4),T(i,b),.17,.5 if k%2 else -.5,.5)
        frappe(taiko(56),T(i),.42,0,.5); 
        if i%2: frappe(taiko(66),T(i,2.5),.24,.3,.5); frappe(taiko(66),T(i,3),.30,-.3,.5)
    if sec in (2,3): # ostinato des cordes graves et tambours de guerre
        for k in range(8): put(cordes((bass+12 if bass<36 else bass)+(12 if k in (3,6) else 0)+(7 if k==5 else 0),B*.42,2600,.012,.09,4),T(i,k*.5),.22 if k%4==0 else .15,0,.3)
        for b,f,g in ((0,54,.66),(.75,70,.26),(1.5,62,.40),(2,54,.50),(2.75,70,.28),(3.25,78,.26),(3.5,66,.40)): frappe(taiko(f+R.uniform(-1,1),1.5),T(i,b)+R.uniform(0,.006),g*(2.1 if sec==3 else 1.75),R.uniform(-.35,.35),.38)
        for b in (1,3,3.75) if sec==2 else (.5,1,1.75,2.5,3,3.75): frappe(bord(),T(i,b),.17,.45 if b%1 else -.45,.45)
        for m in (ch[0],ch[2],ch[1]+12)if sec==3 else (ch[0],ch[2]): put(choeur(m,BAR+.5),T(i),.17 if sec==2 else .23,0,.7)
p=None
for b,m,d in M1: put(flute(m,d*B*1.02,p),T(4,b),.19,-.12,.6); p=m
for sec,mel,g in ((12,M2,.40),(20,M3,.47)):
    for b,m,d in mel: put(cordes(m,d*B+.12,3600,.07,.2,8),T(sec,b),g,0,.45); put(cordes(m-12,d*B+.12,2400,.07,.2,6),T(sec,b),g*.8,0,.45); put(koto(m,2.2),T(sec,b),.24,.3,.5)
for b,m,d in M3: put(flute(m,d*B,None),T(20,b),.13,.2,.7)
for bar in (12,20): put(souffle(BAR),T(bar-1),.17,0,.4); put(souffle(4,False),T(bar),.20,0,.6); frappe(taiko(38,3.2),T(bar),1.7,0,.6)
for k in range(12): frappe(taiko(60+k,.8),T(11,1+k*.25),.12+.03*k,R.uniform(-.4,.4),.45); frappe(taiko(60+k,.8),T(19,1+k*.25),.14+.03*k,R.uniform(-.4,.4),.45)
# Fin : un coup, le chœur s'éteint, le koto reste seul et ramène au début
frappe(taiko(38,4),T(28),1.9,0,.7); put(souffle(5,False),T(28),.16,0,.7)
for m in (50,57,62,65,69): put(choeur(m,BAR*1.5,.05,3),T(28),.12,0,.8); put(cordes(m,BAR*1.3,1500,.03,2.6),T(28),.13,0,.7)
for b,m in ((2,69),(3,70),(4,69),(5,65),(6,62),(7,57)): put(koto(m,4),T(28,b),.25,R.uniform(-.3,.3),.7)
# Salle : une réverbération de temple, puis mise à niveau
L=int(3.4*SR); t=np.arange(L)/SR; ir=np.stack([low(R.normal(0,1,L),5200)*np.exp(-t*2.0)*np.clip(t*60,0,1) for _ in 'ab']); ir/=np.sqrt((ir**2).sum(1,keepdims=True)); wet=np.stack([fftconvolve(np.pad(bus['salle'][k],(int(.022*SR),0))[:N],ir[k])[:N] for k in (0,1)])
hp=butter(2,28,'high',fs=SR,output='sos'); clair=lambda x,g=1.1:x+g*sosfilt(butter(1,650,'high',fs=SR,output='sos'),x)-.35*sosfilt(butter(1,110,'low',fs=SR,output='sos'),x) # présence, pour les petits haut-parleurs
creux=np.abs(bus['peau']).max(0); creux=lfilter([1-np.exp(-1/(.09*SR))],[1,-np.exp(-1/(.09*SR))],creux); creux=1/(1+1.5*creux/np.percentile(creux,99)) # les nappes s'effacent sous les tambours
mix=sosfilt(hp,clair(bus['sec']+wet*.62)*creux+clair(bus['peau'],.5)*.42); mix/=np.percentile(np.abs(mix),99.93); mix=np.tanh(mix*1.2)/np.tanh(1.2)*.84; f=int(3*SR); mix[:,-f:]*=np.linspace(1,0,f)**2; mix[:,:2000]*=np.linspace(0,1,2000)
wavfile.write('theme.wav',SR,(mix.T*32767).astype(np.int16)); print('durée',round(N/SR,1),'s')
