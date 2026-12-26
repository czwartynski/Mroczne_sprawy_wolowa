import numpy as np,sys,wave
from scipy.signal import butter,sosfilt,fftconvolve
from edl import *
SR=48000
def tm(d):return np.arange(int(d*SR))/SR
def bp(x,lo,hi,o=2):
    return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def lp(x,f,o=2):return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def hp(x,f,o=2):return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def hz(m):return 440*2**((m-69)/12)
def make(E):
    R=np.random.default_rng(7);N=int((E['D']+.3)*SR)
    bus={k:np.zeros((N,2)) for k in('mus','sfx','vo')}
    def add(b,t,x,g=1,pan=0):
        i=int(t*SR)
        if i<0:x=x[-i:];i=0
        x=x[:max(0,N-i)]
        if len(x):bus[b][i:i+len(x),0]+=x*g*min(1,1-pan);bus[b][i:i+len(x),1]+=x*g*min(1,1+pan)
    n=lambda d:R.standard_normal(int(d*SR))
    # --- instrumenty
    def boom(d=1.8):
        t=tm(d);f=34+70*np.exp(-t*16);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*2.6)
        k=n(d)*np.exp(-t*24);return np.tanh(1.8*x)+.5*lp(k,2600)+.12*lp(n(d),700)*np.exp(-t*4)
    def tom(f=90,d=.4):
        t=tm(d);return np.sin(2*np.pi*np.cumsum(f*(1+.8*np.exp(-t*40)))/SR)*np.exp(-t*11)+.25*bp(n(d),300,3000)*np.exp(-t*45)
    def bas(m,d=.7):
        t=tm(d);f=hz(m);return (np.sin(2*np.pi*f*t)+.5*np.sin(4*np.pi*f*t)*np.exp(-t*6)+.22*np.sin(6*np.pi*f*t)*np.exp(-t*12)+.15*bp(n(d),500,1800)*np.exp(-t*90))*np.exp(-t*3.2)*np.minimum(1,t*250)
    def pian(ns,d=3.5,v=1):
        t=tm(d);x=0*t
        for m in ns:
            f=hz(m)
            for h,a in((1,1),(2.001,.5),(3.004,.28),(4.01,.14),(5.02,.07)):x=x+a*np.sin(2*np.pi*f*h*t+R.random())*np.exp(-t*(1.1+h*.5))
        return x*np.minimum(1,t*300)/len(ns)*v
    def trab(m,d=1.2):  # trąbka z tłumikiem
        t=tm(d);f=hz(m)*(1+.006*np.sin(2*np.pi*5.3*t)*np.minimum(1,t*2));p=2*np.pi*np.cumsum(f)/SR
        x=sum(np.sin(p*h)/h**.8 for h in range(1,9));e=np.minimum(1,t*14)*np.minimum(1,(d-t)*6);return bp(x,500,2400)*e
    def mio(d=.25):
        t=tm(d);return hp(n(d),4500)*np.exp(-t*22)*np.minimum(1,t*400)
    def serce():
        t=tm(.9);a=np.sin(2*np.pi*52*t)*np.exp(-t*20)*np.minimum(1,t*90);k=int(.24*SR);b=np.zeros_like(a);b[k:]=a[:-k]*.7;return a+b
    def riser(d):
        t=tm(d);q=(t/d);x=0*t;w=n(d);m=int(.05*SR)
        for a in range(0,len(t),m):
            s=w[a:a+m];x[a:a+m]=s
        x=hp(x,900)*q**3*.5;f=hz(50)*(1+q**2);p=2*np.pi*np.cumsum(f)/SR
        return x+.35*q**2*(np.sin(p)+np.sin(p*1.06)+np.sin(p*1.5))
    def brzek():
        t=tm(2.4);x=sum(a*np.sin(2*np.pi*f*t)*np.exp(-t*k) for f,a,k in((820,1,3),(1377,.7,4),(2210,.6,5),(3390,.45,7),(4710,.3,9)));return x+.6*hp(n(2.4),2500)*np.exp(-t*60)
    def dron(d,ms,v=1):
        t=tm(d);x=sum(np.sin(2*np.pi*hz(m)*t*(1+q))+.4*np.sin(4*np.pi*hz(m)*t*(1-q)) for m in ms for q in(.0,.003))
        return lp(x,900)*np.minimum(1,np.minimum(t*1.5,(d-t)*6))*v/len(ms)
    def syrena(d):
        t=tm(d);f=np.where((t%1.1)<.55,435,581);p=2*np.pi*np.cumsum(f)/SR;return bp(sum(np.sin(p*h)/h for h in(1,2,3,4,5)),350,2600)
    def silnik(d,f0,f1):
        t=tm(d);f=f0+(f1-f0)*t/d+5*np.sin(t*9);p=np.cumsum(f)/SR;return np.tanh(2*lp((p%1)*2-1+.5*((p*.5)%1*2-1)+.3*n(d),700))
    def sapanie(d,r0=5,r1=2.5):
        t=tm(d);r=np.cumsum(r0+(r1-r0)*t/d)/SR;return bp(n(d),180,1900)*np.exp(-((r%1))*4.5)+.4*lp(n(d),160)
    def gwizd(d=1.1):
        t=tm(d);e=np.minimum(1,t*12)*np.minimum(1,(d-t)*5);return (sum(np.sin(2*np.pi*f*t*(1+.004*np.sin(30*t))) for f in(587,740,880))+.6*bp(n(d),600,3000))*e/3
    # --- oś
    cl=[];t=0
    for c in E['C']:cl.append((t,)+c);t+=c[3]
    ST=lambda nm,k=0:start(E,nm,k)
    dwor={'bank2','bank','miasto','pociag','peron','odjazd','p_zenek','p_lampa','p_benek','p_lewar','p_stach','p_halina','walka','cienie','poscig','poscig2','poscig3','bank3','swit'}
    rain=bp(R.standard_normal((N,)),500,7000);rain2=bp(R.standard_normal((N,)),500,7000);env=np.zeros(N)
    for (t,nm,s,v,d,fx) in cl:
        a,b=int(t*SR),int((t+d)*SR);g=.05 if nm in dwor else(.012 if nm else 0)
        if nm=='swit':g=.03
        env[a:b]=g
    env=np.convolve(env,np.ones(960)/960,'same');bus['sfx'][:,0]+=rain*env;bus['sfx'][:,1]+=rain2*env
    kad=0
    for (t,nm,s,v,d,fx) in cl:  # akcent na każdym cięciu, siła nierówna
        if not nm or d<=0:continue
        if 'b' in fx:add('sfx',t,boom(1.3 if d<1 else 2),.62 if d<.7 else .85)
        elif 'f' in fx or 'r' in fx:add('sfx',t,tom(120+R.random()*60),.6);add('sfx',t,mio(),.36);add('sfx',t,brzek()[:int(.25*SR)],.08)
        elif d<.4:add('sfx',t,tom(80+R.random()*90),.5,R.uniform(-.4,.4))
        if nm in('poscig','poscig2','poscig3'):
            add('sfx',t,silnik(d,70+R.random()*30,130),.17);add('sfx',t,lp(n(d),1200),.05)
            add('sfx',t,syrena(d),.10 if nm=='poscig' else .07,R.uniform(-.5,.5))
        if nm=='walka' and d>.5:
            for q in(.05,.42,.84,1.2):
                if q<d+.1:
                    tt=tm(.25);add('sfx',t+q+.12,(lp(n(.25),900)*np.exp(-tt*28)*1.4+tom(70,.25)),.75)
        if nm=='zima' or nm=='dzien':add('sfx',t,mio(.2),.3)
    def puls(t0,t1,seq,g=.5):
        i=0;t=t0
        while t<t1:
            stp,f,v=seq[i%len(seq)];add('mus',t,tom(f,.35),g*v,R.uniform(-.3,.3));t+=stp;i+=1
    P1=[(.19,72,1),(.095,110,.5),(.285,84,.8),(.19,72,.9),(.38,130,.6),(.095,96,.5),(.095,96,.7),(.19,60,1)]
    if E is LONG:
        m=ST('miasto')
        add('mus',0,dron(3.6,[26,38,45,53]),.17);add('mus',0,pian([38,50,53,57,64]),.4)
        add('sfx',1.0,riser(.45),.3)
        s=ST('sejf');add('mus',s,dron(3.05,[26,38,44,50]),.16)
        for k in range(26):  # licznik: coraz szybciej
            q=(k/26)**.6*2.5;tt=tm(.03);add('sfx',s+.2+q,hp(n(.03),2500)*np.exp(-tt*160),.35)
        add('sfx',s+2.0,riser(1.05),.4)
        add('mus',m,pian([33,45,52,55,60],4.5),.55);add('mus',m,dron(3.2,[33,45,52]),.1);add('mus',m+1.9,pian([69,76],2.5),.12)
        a=ST('pociag');add('sfx',a-.5,gwizd(1.3),.10,.4);add('sfx',a,sapanie(5.0,4.2,1.5)*np.linspace(1,.1,int(5*SR)),.17,.2)
        for k,(q,mm) in enumerate([(0,38),(.6,41),(1.2,45),(1.8,44),(2.4,43),(3.0,45),(3.6,47),(4.3,49)]):add('mus',a+q,bas(mm,.8),.42);(k%2) and add('mus',a+q,mio(.3),.09)
        add('mus',a+.05,pian([53,57,60,64],3),.22);add('mus',a+2.4,pian([53,59,62,65],3),.22);add('mus',a+3.5,trab(69,.5),.07);add('mus',a+4.0,trab(68,1.1),.07)
        w=ST('warsztat');kl=ST('klub');wa=ST('walka')
        puls(w,kl,P1,.5)
        for k in range(5):  # Kaskada: na chwilę swing
            add('mus',kl+k*.27,bas([36,43,40,43,36][k],.3),.5)
            if k%2:add('mus',kl+k*.27,pian([60,64,67,70],.4),.45);add('mus',kl+k*.27,mio(.15),.25)
        add('mus',kl+.1,trab(76,.4),.12);add('mus',kl+.55,trab(79,.3),.12);add('mus',kl+.85,trab(75,.45),.12)
        puls(wa+.1,ST('bank')+.3,P1[::-1],.55)
        c=ST('cienie');
        for q in(.1,1.15,2.15,3.0,3.75,4.35):add('mus',c+q,serce(),1.0)
        add('mus',c,dron(4.9,[26,27]),.09);add('sfx',ST('piwnica')+.02,brzek(),.17,.2)
        dz=ST('dziura',1);tt=tm(1.6)
        for q in range(14):add('sfx',dz+.05+R.random()*1.0,tom(140+R.random()*300,.12),.22,R.uniform(-.7,.7))
        add('sfx',dz,lp(n(1.6),500)*np.exp(-tt*3),.5);sk=ST('skarb');add('mus',sk,pian([38,45,50,54,57,61],3),.6)
        add('sfx',sk+.9,riser(1.1),.4)
        ch=ST('poscig');za=ST('zareba');puls(ch,za,P1,.75);
        for q,mm in[(0,38),(.38,38),(.76,41),(1.14,38),(1.6,37),(1.9,38),(2.28,44),(2.66,43),(3.04,38),(3.5,50)]:add('mus',ch+q,bas(mm-0,.4),.5)
        add('sfx',za-.02,brzek(),.05)
        for k in range(6):  # zegar w ciszy
            tt=tm(.05);add('sfx',za+.3+k,bp(n(.05),1500,5000)*np.exp(-tt*120),.35);add('sfx',za+.8+k,bp(n(.05),900,3000)*np.exp(-tt*120),.22)
        add('mus',za,dron(6.2,[26,33]),.07);add('mus',za+5.0,pian([26,38,41],3),.5)
        od=ST('odjazd');add('sfx',od,sapanie(2.2,1.5,4),.2);add('sfx',od+.1,gwizd(.9),.09);add('mus',od,pian([33,45,48,52],2.6),.5)
        f=od+2.25+1.15;add('sfx',f-1.0,serce(),.9);sw=ST('swit');puls(f,sw,[(.1,90,1),(.14,130,.8),(.24,70,1)],.6)
    elif E is TRZY:
        add('mus',0,dron(2.55,[26,38,45,53]),.17);add('mus',0,pian([38,50,53,57,64]),.5);add('sfx',1.5,riser(1.05),.45)
        p=ST('poscig3');puls(p,ST('piwnica'),P1,.65);add('sfx',ST('piwnica')+.25,brzek(),.15,.2)
        for q,mm in[(0,38),(.38,41),(.8,45),(1.25,44)]:add('mus',p+q,bas(mm,.45),.5)
        s=ST('skarb');add('mus',s,pian([38,45,50,57,61],2),.5);kl=ST('klub')
        for k in range(2):add('mus',kl+k*.27,bas([36,43][k],.3),.5)
        add('mus',kl+.05,trab(76,.25),.12);add('mus',kl+.32,trab(79,.3),.12);puls(ST('walka'),ST('walka')+.7,P1[::-1],.6)
        c=ST('cienie');add('sfx',c-.42,serce(),.9);add('mus',c+.15,serce(),1.);add('mus',c+.75,serce(),1.)
        z=ST('zareba');puls(ST('poscig'),z,P1,.8);tt=tm(.05)
        for k in(.1,.5):add('sfx',z+k,bp(n(.05),1500,5000)*np.exp(-tt*120),.4)
        add('mus',z,dron(.75,[26,33]),.1);sw=ST('swit');add('sfx',sw-.4,riser(.4),.4)
    else:
        add('mus',0,dron(3.3,[26,38,45,53]),.17);add('mus',0,pian([38,50,53,57,64]),.45)
        for q in(.3,.62,.9,1.2,1.42):add('sfx',q,brzek()[:int(.06*SR)],.12)
        add('sfx',1.9,riser(1.35),.45);p=ST('poscig');puls(p,p+.95,P1,.6)
        kl=ST('klub')
        for k in range(3):add('mus',kl+k*.27,bas([36,43,40][k],.3),.5)
        add('mus',kl+.05,trab(76,.3),.12);add('mus',kl+.4,trab(79,.35),.12)
        b=ST('bank2');add('mus',b,pian([26,38,45,50,53,57],3.5),.75);add('mus',b,dron(2,[26,38]),.13)
        a=ST('peron')
        for q,mm in[(0,38),(.42,41),(.84,45),(1.2,44),(1.42,43)]:add('mus',a+q,bas(mm,.5),.5)
        add('sfx',ST('piwnica')+.2,brzek(),.15);c=ST('cienie');add('mus',c,serce(),1.);add('mus',c+.5,serce(),.8)
        d=ST('dziura');puls(d,ST('zareba'),P1,.75);z=ST('zareba')
        for k in(.25,.75):
            tt=tm(.05);add('sfx',z+k,bp(n(.05),1500,5000)*np.exp(-tt*120),.4)
        add('mus',z,dron(1.25,[26,33]),.1);add('sfx',z+1.3,serce(),.9);f=ST('zima');sw=ST('swit');puls(f,sw,[(.1,90,1),(.14,130,.8)],.6)
    r=min(E['D']-sw,4.5);add('sfx',sw,boom(2.5),1.);add('mus',sw,pian([26,38,45,50,53,57,64],r),.8);add('mus',sw,dron(r,[26,38,45]),.12);add('mus',sw+1.1,trab(69,.6),.07);add('mus',sw+1.7,trab(65,1.3),.07)
    # pogłos
    ir=np.stack([hp(R.standard_normal(int(1.9*SR)),200)*np.exp(-tm(1.9)*3.4) for _ in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
    for (k,t,st) in E['V']:
        x=np.load(f'vo/{k}.npy').astype(float);ak=x[abs(x)>.02];x=np.tanh(x*(.19/np.sqrt((ak**2).mean())));add('vo',t,x,1.12 if st in'BE' else 1)
    wet=np.stack([fftconvolve(bus['mus'][:,c]*.35+bus['sfx'][:,c]*.18+bus['vo'][:,c]*.10,ir[:,c])[:N] for c in(0,1)],1)
    # przyciszanie tła pod głosem; pełna cisza w czerni
    e=np.convolve(np.abs(bus['vo'][:,0]),np.ones(7200)/7200,'same');du=1/(1+5.5*e)
    mix=(bus['mus']*.9+bus['sfx']*.85+wet*.8)*du[:,None]+bus['vo']*.95
    tlo=bus['mus']*.9*du[:,None]+bus['sfx']*.85*du[:,None]+wet*.8*du[:,None]
    for (k,t,st) in E['V']:
        i=int(t*SR);j=i+len(np.load(f'vo/{k}.npy'));f=lambda q:20*np.log10(np.sqrt((bp(q[i:j,0],300,3500)**2).mean())+1e-9);print(k,'glos-tlo dB',round(f(bus['vo'])-f(tlo),1))
    g=np.ones(N)
    for (t,nm,s,v,d,fx) in cl:
        if not nm and d>=.4:
            a,b=int((t+.0)*SR),int((t+d)*SR);g[a:b]=.35
    g=np.convolve(g,np.ones(1200)/1200,'same');vo=bus['vo']*.95;mix=(mix-vo)*g[:,None]+vo
    k=int(.35*SR);D=int(E['D']*SR);mix=mix[:D];mix[-k:]*=np.linspace(1,0,k)[:,None]
    mix=np.tanh(mix*1.25)*.92
    w=wave.open(E['name']+'.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((mix*32000).astype('<i2').tobytes());w.close()
    print(E['name'],len(mix)/SR,'peak',abs(mix).max())
for E in(LONG,SHORT,TRZY):make(E)
