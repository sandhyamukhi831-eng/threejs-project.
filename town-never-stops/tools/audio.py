import numpy as np, scipy.io.wavfile as w, json
from scipy.signal import butter, lfilter, resample_poly
sr,v=w.read('voice.wav'); v=v.astype(float)/32768
L=[a for a,b in json.load(open('words.json'))['lines']]
END=2483/30; N=int(END*sr); bed=np.zeros(N); fx=np.zeros(N); rng=np.random.default_rng(3)
T_dark=L[17]+.45; T_back=L[22]-.15; T_bend=L[26]-.1; T_pull=L[32]+.75; T_on=L[33]+.15
def put(buf,t,sig,g=1.0):
    i=int(t*sr)
    if i>=N or i<0: return
    s=sig[:N-i]; buf[i:i+len(s)]+=s*g
tt=lambda d:np.arange(int(d*sr))/sr
hz=lambda m:440*2**((m-69)/12)
def pluck(m,d=.35):
    t=tt(d);f=hz(m);return (np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)*np.exp(-t*9)+.12*np.sin(6*np.pi*f*t)*np.exp(-t*16))*np.exp(-t*9)*np.minimum(1,t*300)
def pad(ms,d):
    t=tt(d);s=sum(np.sin(2*np.pi*hz(m)*t)+.3*np.sin(2*np.pi*hz(m)*2.003*t) for m in ms)/len(ms)
    return s*np.minimum(1,t/1.2)*np.minimum(1,(d-t)/1.2)
def noise(d,lo,hi):
    b,a=butter(2,[lo/(sr/2),hi/(sr/2)],'band');return lfilter(b,a,rng.standard_normal(int(d*sr)))
for i in np.arange(T_dark+1.6,T_back-.5,1.05):
    for off in (0,.22): put(fx,i+off,np.sin(2*np.pi*55*tt(.25))*np.exp(-tt(.25)*18),.45)
# running footsteps, quickening in the dark, fading as people slow
def step(): return noise(.07,90,900)*np.exp(-tt(.07)*60)
t=0
while t<T_on+4:
    g=.5 if t<T_dark else .65 if t<T_on else .5*max(0,1-(t-T_on-1)/3)
    if not (T_back<t<T_bend) and g>0: put(fx,t+rng.random()*.02,step(),g*(.6+.4*rng.random()))
    t+=.19 if t<T_dark else .13 if t<T_on else .19+(t-T_on)*.08
def whoosh(d,up=True):
    s=noise(d,200,3500);e=np.sin(np.pi*np.linspace(0,1,len(s))**(1.6 if up else .6));return s*e
t=tt(1.5);put(fx,T_dark,np.sin(2*np.pi*np.cumsum(420*np.exp(-t*2.6)+30)/sr)*np.exp(-t*1.7),.8)  # power down
put(fx,L[11]+1.35,noise(.3,60,500)*np.exp(-tt(.3)*14),1.6)          # fall
for x in (L[9],L[24]-.4,L[33]): put(fx,x,whoosh(.7),.25)
put(fx,T_back-.3,whoosh(.8),.3)
for x in (L[27]+.2,L[28]+.3): put(fx,x,noise(.6,300,1500)*(1+np.sin(2*np.pi*23*tt(.6)))*np.exp(-tt(.6)*4),.35)  # creak
put(fx,T_pull+.15,noise(.3,80,2500)*np.exp(-tt(.3)*20),2)          # clunk
t=tt(2.2);put(fx,T_on-.45,np.sin(2*np.pi*np.cumsum(80+700*np.minimum(1,t/.5)**2)/sr)*np.minimum(1,t*3)*np.exp(-np.maximum(0,t-.5)*4),.3)
for i,m in enumerate([72,76,79,84,88]): put(fx,T_on+i*.07,pluck(m,1.8),.5)
put(fx,L[37]+1.1,pluck(88,1.2),.4);put(fx,L[37]+1.25,pluck(91,1.4),.4)
# mix: the supplied track, looped with a 3 s crossfade, ducked under the voice and hushed while the town is dark
_,m=w.read('bgm.wav'); m=m.astype(float)/32768
X=3*sr
while len(m)<N:
    k=np.linspace(0,1,X)[:,None]
    m=np.concatenate([m[:-X],m[-X:]*np.cos(k*np.pi/2)+m[:X]*np.sin(k*np.pi/2),m[X:]])
m=m[:N]
vo=np.zeros(N); vo[:min(N,len(v))]=v[:N]
rms=lambda x:np.sqrt(np.mean(x[np.abs(x)>.01]**2))
m*=rms(vo)/rms(m)*10**(-13/20)
b,a=butter(1,4/(sr/2)); env=np.clip(lfilter(b,a,np.abs(vo))*14,0,1)
t=np.arange(N)/sr
hush=np.interp(t,[0,T_dark,T_dark+.5,T_on-.3,T_on+.3,END],[1,1,.45,.45,1.35,1.35])
m*=(hush*(1-.35*env))[:,None]
fx*=.16*(1-.3*env)
mix=m+(vo*.95+fx)[:,None]
mix*=(np.minimum(1,t/.3)*np.minimum(1,(END-t)/1.2))[:,None]
mix=np.tanh(mix*1.05)
w.write('mix.wav',sr,(mix*32000).astype(np.int16))
