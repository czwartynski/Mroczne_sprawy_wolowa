# C: (kadr, start w źródle [s], tempo, długość [s], efekt)  | None = czerń
# efekty: b=uderzenie (wstrząs+zoom) f=błysk biały r=błysk czerwony s=powolny najazd
LONG=dict(name='dluga',
C=[('bank2',0.15,1,1.45,'b'),('dziura',.2,1.2,.2,'f'),('bank2',1.75,.75,1.8,''),
('sejf',0,.97,3.05,'b'),(None,0,1,.4,''),
('miasto',0,1,3.2,'s'),
('pociag',1.2,1,2.6,''),('peron',.6,1,2.6,''),
('p_zenek',.2,1,1.0,'b'),('p_lampa',.1,1,.42,'b'),('p_benek',.1,1,.42,'b'),('p_lewar',.1,1,.66,'b'),('p_stach',.2,1,.3,'b'),('p_halina',.0,.9,.85,'b'),
('warsztat',.2,1.4,.5,'b'),('kanal',.2,2,.2,''),('kosciol',.2,2,.2,''),('klub',.2,.9,1.35,'f'),('walka',0,1,1.25,'b'),('bar',.3,2,.17,''),('zima',.3,2,.2,''),('dzien',.3,2,.13,''),('bank',.9,2,.3,'r'),
(None,0,1,.25,''),
('cienie',.6,.9,2.5,''),('piwnica',0,1,2.4,''),(None,0,1,.75,''),
('dziura',0,1,.55,'b'),('skarb',.2,1,1.75,'b'),('sejf',2.4,1.5,.25,'r'),
('poscig',.1,1,1.15,'b'),('poscig2',.3,1,.45,''),('poscig',1.3,1.2,.3,'r'),('poscig2',1.0,.7,.95,''),('walka',1.0,1.2,.35,'b'),('poscig',1.8,1.3,.8,'f'),
('zareba',0,.88,6.25,'s'),
('odjazd',.3,.95,2.25,''),(None,0,1,1.15,''),
('klub',1.2,2,.1,'f'),('skarb',1,2,.14,''),('p_halina',.5,1,.24,'r'),('poscig2',1.2,1,.09,''),('p_zareba0',0,1,.0,''),('peron',2,1,.12,''),('zima',.5,1,.2,'f'),('bank',.4,1,.09,''),('p_zenek',.6,1,.3,'r'),
('swit',0,.45,4.2,'E')],
# (id głosu, czas, styl)  N=narrator duże, W=cytat
V=[('podnosnik',.12,'N'),('zniknelo',3.55,'N'),('naprawde',7.7,'N'),('pociag',10.75,'W'),('ludzi',15.3,'W'),('nikt',23.05,'W')],
T=[])
SHORT=dict(name='krotka',
C=[('sejf',0,1.1,1.65,'b'),('skarb',0,1,1.6,''),
('poscig',.3,1,.95,'b'),('klub',.3,1,.8,'f'),(None,0,1,.6,''),
('bank2',.3,1,2.0,'b'),
('peron',1,1,.85,''),('p_zenek',.3,1,.4,'b'),('p_lewar',.2,1,.2,'b'),('piwnica',.5,1.2,.7,''),('p_halina',.2,1,.28,'r'),('cienie',1.2,1,.85,''),('dziura',0,1.3,.25,'b'),('walka',.05,1,.62,'b'),
('poscig2',.4,1,.95,'f'),('zareba',2.8,1,1.25,''),(None,0,1,1.05,''),
('zima',.5,1,.1,'f'),('p_stach',.3,1,.16,''),('poscig',2,1,.22,'r'),('klub',1.5,1,.08,''),('bank',1,1,.18,'f'),
('swit',0,.6,3.4,'E')],
V=[('najwiekszy',.05,'N'),('warszawa',3.27,'N'),('krakow',4.24,'N'),('wolow',5.75,'B'),('polmiliona',7.7,'N')],T=[])
TRZY=dict(name='pietnastka',
C=[('bank3',0,1,2.55,'b'),(None,0,1,.3,''),
('poscig3',.1,1,.8,'b'),('p_zenek',.4,1,.45,'b'),('piwnica',.8,1.1,.95,''),('dziura',.1,1,.22,'b'),('skarb',.6,1,.95,'b'),('sejf',1.6,1.6,.3,'r'),('klub',.4,1,.62,'f'),('walka',.05,1,.75,'b'),
(None,0,1,.45,''),('cienie',1,.8,1.15,''),
('poscig',.5,1,.6,'b'),('poscig2',.5,1.2,.22,'r'),('poscig3',.7,1,.55,'f'),('peron',2,1,.12,''),('walka',1.02,1.2,.32,'b'),('zareba',3.3,1,.75,''),(None,0,1,.45,''),
('swit',0,.55,3.75,'E')],V=[('napad',.1,'N'),('jeden',2.9,'N')],T=[])
def start(E,name,nr=0):
    t=0;k=0
    for c in E['C']:
        if c[0]==name:
            if k==nr:return t
            k+=1
        t+=c[3]
z=start(LONG,'zareba');LONG['V']+=[('numery',z+.4,'W'),('czas',z+5.1,'W')]
o=start(LONG,'odjazd');LONG['V']+=[('tamci',o+.15,'N'),('aty',o+2.55,'B')]
e=start(LONG,'swit');LONG['V']+=[('historia',e+.25,'E')]
o=start(SHORT,'poscig2');SHORT['V']+=[('tamci',o+.15,'N'),('aty',o+2.45,'B')]
e=start(SHORT,'swit');SHORT['V']+=[('historia',e+.2,'E')]
e=start(TRZY,'swit');TRZY['V']+=[('dolacz',e+.08,'E')]
TXT={'napad':'Ten napad|wydarzył się|naprawdę...','jeden':'Jeden bank|jeden podnośnik|12,5 miliona','dolacz':'','podnosnik':'Ten bank|okradziono|podnośnikiem|samochodowym','zniknelo':'','naprawde':'To|wydarzyło się|naprawdę','pociag':'Ostatni pociąg|wyrzucił mnie na peron|jak niedopałek.','ludzi':'Do takiej roboty|potrzeba ludzi.','nikt':'Nikt nic nie mówił.|Lewar brzęknął raz|i wszyscy przestaliśmy|oddychać.','numery':'Numery banknotów|ma każda sklepowa.|Od Szczecina|po Przemyśl.','czas':'A ja mam czas.','tamci':'Prawdziwi|sprawcy|wpadli','aty':'A ty?','historia':'','najwiekszy':'Największy skok|na bank|w historii|Polski?','warszawa':'Nie Warszawa','krakow':'Nie Kraków','wolow':'Wołów','polmiliona':'Dwanaście i pół|miliona|jedna noc'}
KARTY={'p_lampa':('LAMPA','telewizory i plany'),'p_benek':('BENEK','taksówkarz'),'p_lewar':('LEWAR','ślusarz'),'p_stach':('STACH','rymarz'),'p_halina':('HALINA','śpiewa w barze')}
for E in(LONG,SHORT,TRZY): E['D']=sum(c[3] for c in E['C'])
if __name__=='__main__':
    for E in(LONG,SHORT,TRZY):
        t=0;print(E['name'],E['D'])
        for c in E['C']: print(round(t,2),c[0]);t+=c[3]
        print([(v[0],round(v[1],2)) for v in E['V']])
