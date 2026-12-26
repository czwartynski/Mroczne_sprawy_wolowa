# Lektor i Wrona: Supertonic 3 (sherpa-onnx, model z wydań k2-fsa/sherpa-onnx). Kapitan: Piper, jak w grze.
import os,sys,subprocess,glob,numpy as np,wave
from piper import PiperVoice,SynthesisConfig
HZ=22050;os.makedirs('vo',exist_ok=True)
G={'narrator':('darkman',1.14,.90),'wrona':('darkman',1.0,.96),'kapitan':('mc_speech',1.16,.88)}
L={'podnosnik':('narrator','Ten bank okradziono podnośnikiem!'),
'zniknelo':('narrator','Zniknęło dwanaście i pół miliona.'),
'naprawde':('narrator','To wydarzyło się naprawdę.'),
'pociag':('wrona','Ostatni pociąg wyrzucił mnie na peron jak niedopałek.'),
'ludzi':('wrona','Do takiej roboty potrzeba ludzi.'),
'nikt':('wrona','Nikt nic nie mówił. Lewar brzęknął raz i wszyscy przestaliśmy oddychać.'),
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
GL={'narrator':(9,.86),'wrona':(6,.9)}  # numer głosu 0-9 (5-9 męskie), tempo
import soundfile as sf
sys.path.insert(0,'..')
from st3 import mow
M=None
for k,(g,t) in L.items():
    if g in GL:
        x,sr=sf.read('aty.flac',dtype='float32') if k=='aty' else mow(t,GL[g][0],GL[g][1]);w=1  # aty.flac: wycięte z dłuższego zdania, bo samo „A ty?” model czyta z angielska
    else:
        n,te,w=G[g];sr=HZ
        M=M or PiperVoice.load(glob.glob(f'../../tts/*{n}*/*.onnx')[0])
        x=np.concatenate([np.r_[c.audio_float_array,np.zeros(int(HZ*.25),np.float32)] for c in M.synthesize(t,SynthesisConfig(length_scale=te*w,normalize_audio=False))]).astype(np.float32)
        i=np.flatnonzero(abs(x)>.012*abs(x).max());x=x[max(0,i[0]-600):i[-1]+1800]
    y=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-af',f'asetrate={int(sr*w)},aresample=48000,highpass=65,equalizer=f=140:t=q:w=1:g=2.5,equalizer=f=3200:t=q:w=1:g=2,acompressor=threshold=-22dB:ratio=2.5:attack=5:release=90','-f','f32le','-'],input=x.tobytes(),capture_output=True,check=True).stdout
    y=np.frombuffer(y,np.float32);y=y/abs(y).max()*.85;np.save(f'vo/{k}.npy',y);sf.write(f'vo/{k}.wav',y,48000)
    old=len(np.load(f'vo_stary/{k}.npy'))/48000 if os.path.exists(f'vo_stary/{k}.npy') else 0
    print(k,round(len(y)/48000,2),'było',round(old,2))
