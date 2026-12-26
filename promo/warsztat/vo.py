import os,sys,subprocess,glob,numpy as np,wave
from piper import PiperVoice,SynthesisConfig
HZ=22050;os.makedirs('vo',exist_ok=True)
G={'narrator':('darkman',1.14,.90),'wrona':('darkman',1.0,.96),'kapitan':('mc_speech',1.16,.88)}
L={'podnosnik':('narrator','Ten bank okradziono podnośnikiem samochodowym.'),
'zniknelo':('narrator','Zniknęło dwanaście i pół miliona.'),
'naprawde':('narrator','To wydarzyło się naprawdę.'),
'pociag':('wrona','Ostatni pociąg wyrzucił mnie na peron, jak niedopałek.'),
'ludzi':('wrona','Do takiej roboty potrzeba ludzi.'),
'nikt':('wrona','Nikt nic nie mówił. Lewar brzęknął raz, i wszyscy przestaliśmy oddychać.'),
'numery':('kapitan','Numery banknotów ma każda sklepowa. Od Szczecina po Przemyśl.'),
'czas':('kapitan','A ja mam czas.'),
'tamci':('narrator','Prawdziwi sprawcy wpadli.'),
'aty':('narrator','A ty?'),
'historia':('narrator','Napisz własną historię.'),
'najwiekszy':('narrator','Największy skok na bank w historii Polski?'),
'warszawa':('narrator','Nie Warszawa.'),'krakow':('narrator','Nie Kraków.'),'wolow':('narrator','Wołów.'),
'napad':('narrator','Ten napad wydarzył się naprawdę.'),
'jeden':('narrator','Jeden bank. Jeden podnośnik. Dwanaście i pół miliona.'),
'dolacz':('narrator','Dołącz do gry. Napisz własną historię.'),
'polmiliona':('narrator','Dwanaście i pół miliona. Jedna noc.')}
M={}
for k,(g,t) in L.items():
    n,te,w=G[g]
    if n not in M: M[n]=PiperVoice.load(glob.glob(f'../../tts/*{n}*/*.onnx')[0])
    x=np.concatenate([np.r_[c.audio_float_array,np.zeros(int(HZ*.25),np.float32)] for c in M[n].synthesize(t,SynthesisConfig(length_scale=te*w,normalize_audio=False))]).astype(np.float32)
    i=np.flatnonzero(abs(x)>.012*abs(x).max());x=x[max(0,i[0]-600):i[-1]+1800]
    y=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(HZ),'-ac','1','-i','-','-af',f'asetrate={int(HZ*w)},aresample=48000,highpass=70,equalizer=f=140:t=q:w=1:g=4,equalizer=f=3200:t=q:w=1:g=3,acompressor=threshold=-22dB:ratio=3:attack=5:release=90','-f','f32le','-'],input=x.tobytes(),capture_output=True,check=True).stdout
    y=np.frombuffer(y,np.float32);y=y/abs(y).max()*.85;np.save(f'vo/{k}.npy',y);print(k,round(len(y)/48000,2))
