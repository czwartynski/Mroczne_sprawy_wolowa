import numpy as np,subprocess,sys,os,re
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from edl import *
W,H=1080,1920;FPS=30
AN=lambda s:ImageFont.truetype('font/Anton.ttf',s);CP=lambda s:ImageFont.truetype('font/CP.ttf',s)
KR=(236,228,210);RED=(214,40,32);ZL=(255,196,84)
def warstwa(lines,cy,shadow=1,al=1,rot=0,sc=1):
    """lines: [(tekst,font,kolor,odstęp)] wyśrodkowane; zwraca RGBA"""
    im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im);LH=lambda f:f.size*(1.34 if 'Anton' in f.path else 1.2);h=sum(LH(f)+g for _,f,_,g in lines);y=cy-h/2
    for t,f,c,g in lines:
        w=d.textlength(t,font=f);x=(W-w)/2;b=f.getbbox(t);
        d.text((x,y),t,font=f,fill=c+(255,),stroke_width=max(3,f.size//22),stroke_fill=(8,8,10,235));y+=LH(f)+g
    if shadow:
        s=im.split()[3].filter(ImageFilter.GaussianBlur(16)).point(lambda v:int(v*.75));b=Image.new('RGBA',(W,H),(0,0,0,0));b.putalpha(s);im=Image.alpha_composite(b,im)
    if sc!=1:
        q=im.resize((int(W*sc),int(H*sc)),Image.BILINEAR);n=Image.new('RGBA',(W,H),(0,0,0,0));n.paste(q,((W-q.width)//2,int(cy-cy*sc)));im=n
    if al<1:im.putalpha(im.split()[3].point(lambda v:int(v*al)))
    return im
def dopas(t,mx,s,F=AN):
    d=ImageDraw.Draw(Image.new('L',(4,4)))
    while d.textlength(t,font=F(s))>mx:s-=4
    return F(s)
# krzywa: rozjaśnienie cieni pod telefon, lekki kontrast
x=np.linspace(0,1,256);y=x**.74;y=y*.86+.14*(y*y*(3-2*y))*1.0;KRZ=(np.clip(y*1.04,0,1)*255).astype(np.uint8)
def klatka(nm,i):
    d='klatki/'+nm;n=NL.setdefault(nm,len([f for f in os.listdir(d) if f.endswith('.jpg')]) if os.path.isdir(d) else 0)
    if not n:return None
    im=Image.open(f'{d}/{max(0,min(n-1,int(i))):04d}.jpg').convert('RGB')
    return im if im.size==(W,H) else im.resize((W,H),Image.LANCZOS)
NL={}
def render(E,out,only=None):
    cl=[];t=0
    for c in E['C']:cl.append((t,)+c);t+=c[3]
    F=round(E['D']*FPS);R=np.random.default_rng(3);z=np.linspace(0,1,1)
    yy,xx=np.mgrid[0:H,0:W];vig=(1-.30*np.clip(((xx/W-.5)**2*1.3+(yy/H-.5)**2*1.5)*2,0,1)).astype(np.float32)[...,None]
    grad=np.ones((H,1,1),np.float32);kr=np.arange(H)/H;grad[:,0,0]=1-.38*np.exp(-((kr-.70)/.10)**2)
    ziarno=[R.normal(0,4.5,(H//2,W//2)).repeat(2,0).repeat(2,1)[...,None].astype(np.float32) for _ in range(5)]
    dl={k:len(np.load(f'vo/{k}.npy'))/48000 for k,_,_ in E['V']}
    p=None
    if only is None:
        p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',E['name']+'.wav','-c:v','libx264','-preset','fast','-crf','20','-maxrate','7500k','-bufsize','12M','-pix_fmt','yuv420p','-profile:v','high','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-vf','scale=out_color_matrix=bt709','-c:a','aac','-b:a','256k','-af','volume=-1.6dB,alimiter=limit=0.75:level=false','-ar','48000','-movflags','+faststart','-shortest',out],stdin=subprocess.PIPE)
    sw=start(E,'swit');cache={}
    for f in (range(F) if only is None else [round(q*FPS) for q in only]):
        T=f/FPS;c=next(q for q in reversed(cl) if q[0]<=T+1e-6 and q[4]>0);t0,nm,s,v,d,fx=c;u=T-t0
        im=klatka(nm,(s+u*v)*FPS) if nm else None
        zoom=1;dx=dy=0
        if im is not None:
            if 'b' in fx:
                a=np.exp(-u*11);zoom+=.13*a+.03*u;dx=int(R.normal(0,16)*a);dy=int(R.normal(0,16)*a)
            if 's' in fx:zoom+=.05*u/d
            if 'E' in fx:zoom+=.04*u/d
            if nm in('poscig','poscig2','poscig3'):zoom+=.05;dx+=int(R.normal(0,5));dy+=int(R.normal(0,6))
            if zoom>1.001 or dx or dy:
                zoom=max(zoom,1+2*max(abs(dx)/W,abs(dy)/H));w,h=W/zoom,H/zoom;l=(W-w)/2+dx/zoom;o=(H-h)/2+dy/zoom;l=min(max(l,0),W-w);o=min(max(o,0),H-h);im=im.resize((W,H),Image.BILINEAR,(l,o,l+w,o+h))
            a=KRZ[np.asarray(im)].astype(np.float32)
            if 'b' in fx and u<.13:  # rozszczepienie barw przy uderzeniu
                k=int(14*(1-u/.13));a=np.stack([np.roll(a[...,0],k,1),a[...,1],np.roll(a[...,2],-k,1)],2)
            if 'E' in fx:a*=.42*np.array([.95,.9,1.0],np.float32)
            a=a*vig*(grad if 'E' not in fx else 1)+ziarno[f%5]
            if 'f' in fx and u<.1:a=a+(255-a)*(.75*(1-u/.1))
            if 'r' in fx:a=a.mean(2,keepdims=True)*np.array([1.5,.22,.18],np.float32)
        else:a=np.zeros((H,W,3),np.float32)
        fr=Image.fromarray(np.clip(a,0,255).astype(np.uint8)).convert('RGBA')
        L=[]
        # --- napisy pod głos
        for k,t1,st in E['V']:
            D=dl[k];
            if not(t1-.13<=T<t1+D+(.35 if st!='B' else .5)):continue
            if any(t2>t1 and T>=t2-.13 for _,t2,_ in E['V']) or(E is LONG and nm=='sejf' and t0<10):continue
            cz=[q for q in TXT[k].split('|') if q];
            if not cz or(k=='ludzi' and nm in KARTY):continue
            wg=np.array([len(q)+3 for q in cz],float) if k!='jeden' else np.array([11,16,24.]);kon=np.cumsum(wg)/wg.sum()*D;i=min(int(np.searchsorted(kon,max(0,T-t1),'right')),len(cz)-1);od=0 if i==0 else kon[i-1];uu=T-t1-od+(.13 if i==0 else 0)
            pop=1+.16*np.exp(-uu*16)
            if st=='N':
                tx=cz[i].upper();hot=i==len(cz)-1 or 'PODNOŚNIK' in tx or 'WYDARZYŁO' in tx;L.append(warstwa([(tx,dopas(tx,900,150),ZL if hot else KR,0)],1270,sc=round(pop,2)))
            elif st=='B':
                tx=cz[0].upper();L.append(warstwa([(tx,dopas(tx,960,360),RED if k=='aty' else KR,0)]+([('1962',AN(120),ZL,0)] if k=='wolow' else []),900,sc=round(pop,2)))
            else:L.append(warstwa([(cz[i],dopas(cz[i],900,70,CP),KR,0)],1290))
        # --- plansze
        nz=start(E,'miasto') if E is LONG else None
        if E is LONG:
            if nm=='sejf' and t0<10:
                q=min(1,max(0,(u-.15)/2.3));q=1-(1-q)**3;kw=int(12531000*q) if q<1 else 12531000;L.append(warstwa([(f'{kw:,}'.replace(',',' ')+' ZŁ',AN(150),ZL,6),('zniknęło jednej nocy',CP(54),KR,0)],1270))
            if nm=='miasto':L.append(warstwa([('19 sierpnia 1962',CP(62),KR,0),('WOŁÓW',AN(210),KR,0)],560,al=min(1,u/.35)))
            if nm in KARTY and 15<t0<18.6:L.append(warstwa([(KARTY[nm][0],AN(230),KR,0),(KARTY[nm][1],CP(62),ZL,0)],1400,sc=round(1+.2*np.exp(-u*22),2)))
            w=start(E,'warsztat')
            if w<=T<start(E,'klub'):L.append(warstwa([('JEDNO MIASTO',AN(150),KR,0)],1270))
            if nm=='klub' and t0<30 and u>.1:L.append(warstwa([('SIEDEM SPOSOBÓW',AN(136),KR,0),('NA BANK',AN(136),ZL,0)],1290))
            if start(E,'walka')<=T<start(E,'walka')+1.7:L.append(warstwa([('SZEŚĆ ZAKOŃCZEŃ',AN(140),KR,0)],1290))
            ps=start(E,'poscig')
            if ps+.35<=T<start(E,'zareba'):L.append(warstwa([('MIASTO',AN(150),KR,0),('PAMIĘTA',AN(150),RED,0)],1290) )
        if 'E' in fx:
            a1=1 if u>.0 else 0;pop=1+.18*np.exp(-u*12)
            L.append(warstwa(([('DOŁĄCZ DO GRY',AN(116),RED,0)] if E is TRZY else [])+[(q,AN(168 if E is TRZY else 210),k,0) for q,k in(('NAPISZ',KR),('WŁASNĄ',KR),('HISTORIĘ',ZL))],615 if E is TRZY else 590,sc=round(pop,2)))
            if u>1.15:L.append(warstwa([('SEKRETY WOŁOWA',AN(116),KR,10),('gra 3D noir w przeglądarce',CP(50),KR,14),('sekrety-wolowa.pl',CP(70),ZL,0)],1215,al=min(1,(u-1.15)/.3)))
            if u>1.6:L.append(warstwa([('Inspirowane prawdziwym napadem z 1962 r.',CP(32),(170,164,150),0),('Postacie i zdarzenia w grze są zmyślone.',CP(32),(170,164,150),0)],1460,al=min(1,(u-1.6)/.4)))
        for q in L:fr=Image.alpha_composite(fr,q)
        fr=fr.convert('RGB')
        if p:p.stdin.write(fr.tobytes())
        else:fr.resize((360,640)).save(f'pod_{E["name"]}_{f:04d}.jpg')
    if p:p.stdin.close();p.wait()
if __name__=='__main__':
    E={'dluga':LONG,'krotka':SHORT,'pietnastka':TRZY}[sys.argv[1]]
    render(E,f'{E["name"]}.mp4',[float(q) for q in sys.argv[2:]] or None)
