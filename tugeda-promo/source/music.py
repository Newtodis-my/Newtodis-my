import numpy as np, wave
R=48000; D=18.2; N=int(R*D); L=np.zeros(N); Rr=np.zeros(N); rng=np.random.default_rng(4)
def add(x,t,g=1,pan=0):
    i=int(t*R); 
    if i>=N: return
    x=x[:N-i]; L[i:i+len(x)]+=x*g*np.sqrt((1-pan)/2)*1.41; Rr[i:i+len(x)]+=x*g*np.sqrt((1+pan)/2)*1.41
T=lambda d: np.arange(int(R*d))/R
f=lambda m: 440*2**((m-69)/12)
def lp(x,c):
    X=np.fft.rfft(x); w=np.fft.rfftfreq(len(x),1/R); return np.fft.irfft(X/(1+(w/c)**4)**.5,len(x))
def hp(x,c):
    X=np.fft.rfft(x); w=np.fft.rfftfreq(len(x),1/R); return np.fft.irfft(X*(w/c)**2/(1+(w/c)**4)**.5,len(x))
def kick(): t=T(.32); return np.sin(2*np.pi*(48*t+ 7*(1-np.exp(-t*34))))*np.exp(-t*11)+.25*np.exp(-t*500)
def clap():
    t=T(.22); n=hp(rng.normal(size=len(t)),1100); e=sum(np.where(t>=d,np.exp(-(t-d)*k),0) for d,k in((0,190),(.011,190),(.023,24))); return lp(n*e,7500)*.32
def hat(d=.05): t=T(d*4); return hp(rng.normal(size=len(t)),7500)*np.exp(-t/d*2.2)*.2
def bass(m,d): t=T(d); a=2*np.pi*f(m)*t; return np.tanh(1.7*(np.sin(a)+.35*np.sin(2*a)*np.exp(-t*9)))*np.minimum(1,t/.004)*np.exp(-t*3.2)*np.minimum(1,(d-t)/.02)
def mar(m): t=T(.6); a=2*np.pi*f(m)*t; return (np.sin(a)*np.exp(-t*8)+.35*np.sin(3.93*a)*np.exp(-t*26)+.12*np.sin(9.2*a)*np.exp(-t*60))*np.minimum(1,t/.002)
def stab(ms):
    t=T(.3); x=sum(np.sin(2*np.pi*f(m)*t)+.4*np.sin(4*np.pi*f(m)*t)+.2*np.sin(6*np.pi*f(m)*t) for m in ms); return x*np.exp(-t*12)*np.minimum(1,t/.003)/len(ms)
def whoosh(d,up=True):
    t=T(d); n=rng.normal(size=len(t)); out=np.zeros(len(t)); k=8
    for j in range(k):
        c=(j+.5)/k; e=np.exp(-((t/d-c)/.1)**2); q=c if up else 1-c; out+=lp(hp(n,300+2500*q),700+5200*q)*e
    return out*np.sin(np.pi*t/d)**1.5*.4
def popp(m): t=T(.12); return np.sin(2*np.pi*(f(m)*t+ f(m)*.05*(1-np.exp(-t*60))*3))*np.exp(-t*34)
B=.5; chords=[(48,[60,64,67,71]),(45,[60,64,67,69]),(41,[60,65,69,72]),(43,[59,62,67,74])]
# opening: bubbles, then the drop on 1.0 s
for i,tt in enumerate(np.linspace(.12,.95,11)): add(popp(66+i*2),tt,.3,(-1)**i*.4)
add(whoosh(1.0),.05,.7)
mel=[79,None,76,79,None,81,79,76, 74,None,76,72,None,69,72,None, 81,None,79,77,None,76,77,79, 74,None,79,83,None,81,79,None]
for b in range(2,33):
    t=b*B; bar=((b-2)//4)%4; root,ch=chords[bar]; fin=t>=16.0
    if fin: continue
    drop = 14.5<=t<15.0
    if not drop: add(kick(),t,.85)
    if b%2: add(clap(),t,.8,.05)
    for h in range(4):
        if not drop: add(hat(.03 if h%2 else .05),t+h*B/4+(.012 if h%2 else 0),.5 if h==2 else .24,.25)
    if not drop:
        add(bass(root-12+(12 if False else 0),.24),t,.55); add(bass(root,.16),t+.375,.4)
        add(stab(ch),t+.25,.34,-.2)
    step=((b-2)*2)%32
    for h in range(2):
        m=mel[step+h]
        if m and t>=2.0: add(mar(m),t+h*.25,.34,.18); add(mar(m),t+h*.25+.1875*2,.09,-.6)
# picture sync
for i in range(6): add(whoosh(.36),3.5+i*.5-.2,.55,(-1)**i*.3); add(popp(72+[0,4,7,9,12,14][i]),3.5+i*.5+.02,.4)
for a,g in((6.35,.9),(8.7,.9),(10.95,.9),(14.7,1.1)): add(whoosh(.75),a,g)
for i in range(5): add(popp(72+[0,2,4,7,9][i]),7.35+i*.09,.35,(-1)**i*.3)
for t in (11.65,12.35): add(popp(84),t,.35)
for i in range(5): add(kick(),15.4+i*.1,.35); add(popp(67+i*3),15.4+i*.1,.3,(i-2)*.25)
for m in (36,48): add(bass(m,1.6),16.0,.5)
add(kick(),16.0,1); add(clap(),16.0,.9)
for i,m in enumerate((60,64,67,72,76,79,84)): add(mar(m),16.0+i*.055,.42,(i-3)*.2)
# small room
x=np.stack([L,Rr]); n=int(.9*R); ir=rng.normal(size=(2,n))*np.exp(-np.arange(n)/R*7); ir/=np.sqrt((ir**2).sum(1,keepdims=True)); M=N+n
wet=np.fft.irfft(np.fft.rfft(hp(x[0]+x[1],250),M)*np.fft.rfft(ir,M,axis=1),M,axis=1)[:,:N]
x=np.tanh((x+.09*wet)*.95); d=17.2; x=x[:,:int(d*R)]; x[:,-int(.35*R):]*=np.linspace(1,0,int(.35*R)); x*=.89/np.abs(x).max()
w=wave.open('music.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((x.T*32767).astype('<i2').tobytes()); print('peak',np.abs(x).max(),'rms',np.sqrt((x**2).mean()))
