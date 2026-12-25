# Buduje ludzie.bin z siatki bazowej MakeHuman (CC0): ciało, ubrania, buty, włosy, nakrycia głowy.
# python3 narzedzia/ludzie.py <katalog makehuman/data>   (potrzebne: numpy scipy trimesh embreex)
import sys, json, re, numpy as np
from scipy.spatial import cKDTree
import scipy.sparse as sp
D = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else 'ludzie.bin'
V0, F, grp, jv = [], {}, None, {}
for l in open(D + '/3dobjs/base.obj'):
    if l[:2] == 'v ': V0.append([float(q) for q in l.split()[1:4]])
    elif l[:2] == 'g ': grp = l.split()[1]
    elif l[:2] == 'f ' and 'joint' not in grp: F.setdefault(grp, []).append([int(q.split('/')[0]) - 1 for q in l.split()[1:]])
V0 = np.array(V0); NB = 13380
def tgt(n):
    d = np.zeros_like(V0)
    for l in open(f'{D}/targets/{n}.target'):
        if l[0] in '#\n': continue
        a = l.split(); d[int(a[0])] = [float(q) for q in a[1:4]]
    return d
M = 'macrodetails/'
def body(g, a, m, w): return V0 + tgt(M + f'caucasian-{g}-{a}') + tgt(M + f'universal-{g}-{a}-{m}muscle-{w}weight')
VAR = {'m': body('male', 'young', 'average', 'average') + .35 * tgt('head/head-age-incr'), 'mf': body('male', 'young', 'average', 'max') * .62 + body('male', 'old', 'average', 'max') * .38, 'mo': body('male', 'old', 'average', 'average'), 'w': body('female', 'young', 'average', 'average'), 'wo': body('female', 'old', 'average', 'max') * .5 + body('female', 'old', 'average', 'average') * .5}
FACE = ['head/head-square', 'head/head-oval', 'head/head-triangular', 'head/head-fat-incr', 'head/head-fat-decr', 'head/head-scale-vert-incr', 'nose/nose-hump-incr', 'nose/nose-scale-horiz-incr', 'nose/nose-scale-depth-incr', 'nose/nose-point-down', 'nose/nose-curve-concave', 'chin/chin-width-incr', 'chin/chin-prominent-incr', 'chin/chin-prominent-decr', 'chin/chin-jaw-drop-incr']
FD = [tgt(n) for n in FACE]
for k in ['bones-incr', 'volume-decr', 'volume-incr']: FD.append(tgt('cheek/l-cheek-' + k) + tgt('cheek/r-cheek-' + k))
# ---- szkielet
sk = json.load(open(D + '/rigs/default.mhskel')); J = sk['joints']; Bn = sk['bones']
jp = lambda V, n: V[J[n]].mean(0); hd = lambda V, b: jp(V, Bn[b]['head']); tl = lambda V, b: jp(V, Bn[b]['tail'])
BN = ['hips', 'chest', 'head', 'aR', 'fR', 'hR', 'aL', 'fL', 'hL', 'tR', 'sR', 'oR', 'tL', 'sL', 'oL']   # R: x<0
def bmap(b):
    s = b[-1]
    if re.match(r'root|pelvis|spine05|spine04', b): return {'hips': 1}
    if b == 'spine03': return {'hips': .4, 'chest': .6}
    if re.match(r'spine|breast|clavicle', b): return {'chest': 1}
    if b.startswith('shoulder'): return {'chest': .75, 'a' + s: .25}
    if b == 'neck01': return {'chest': .8, 'head': .2}
    if b == 'neck02': return {'chest': .4, 'head': .6}
    if b.startswith('upperarm'): return {'a' + s: 1}
    if b.startswith('lowerarm'): return {'f' + s: 1}
    if re.match('wrist|metacarpal|finger', b): return {'h' + s: 1}
    if b.startswith('upperleg'): return {'t' + s: 1}
    if b.startswith('lowerleg'): return {'s' + s: 1}
    if re.match('foot|toe', b): return {'o' + s: 1}
    return {'head': 1}
WT = json.load(open(D + '/rigs/default_weights.mhw'))['weights']; W = np.zeros((len(V0), len(BN)))
for b, L in WT.items():
    for t, k in bmap(b).items():
        for v, w in L: W[v, BN.index(t)] += w * k
W /= np.maximum(W.sum(1, keepdims=True), 1e-9); W[W.sum(1) == 0, 2] = 1
def rotTo(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def axr(ax, t):
    ax = ax / np.linalg.norm(ax); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
def pose(V, piesc=0):
    """ręce wzdłuż ciała, luźno zgięte palce; w metrach, stopy na 0"""
    V = V.copy(); O = V.copy(); T = {}
    for s, sx in (('L', 1), ('R', -1)):
        sh, el, wr = hd(O, 'upperarm01.' + s), hd(O, 'lowerarm01.' + s), hd(O, 'wrist.' + s)
        fat = max(0, (np.abs(O[:NB][(np.abs(O[:NB, 1] - hd(O, 'spine03')[1]) < .4) & (W[:NB, 3:9].sum(1) < .05)][:, 0]).max() - 1.55)) * .13
        R1 = rotTo(el - sh, np.array([sx * (.065 + fat), -1, -.05])); R2 = rotTo(wr - el, np.array([sx * (.04 + fat * .3), -1, .16])); el2 = sh + R1 @ (el - sh); wr2 = el2 + R2 @ (wr - el)
        T['a' + s] = (R1, sh, sh); T['f' + s] = (R2, el, el2)
        pal = np.cross(hd(O, 'finger3-1.' + s) - wr, hd(O, 'finger5-1.' + s) - hd(O, 'finger2-1.' + s)); pal /= np.linalg.norm(pal)
        mid = O[J[Bn['finger3-3.' + s]['tail']]].mean(0) - hd(O, 'finger3-1.' + s)
        T['h' + s] = (axr(np.array([0, 1, 0]), 0) @ R2, wr, wr2)
        for f in range(1, 6):
            par = T['h' + s]
            for p in range(1, 4):
                b = f'finger{f}-{p}.{s}'; h = hd(O, b); d = tl(O, b) - h; ax = np.cross(d, pal) if f > 1 else np.cross(d, hd(O, 'finger3-1.' + s) - h)
                if p == 1 and f > 1:      # palce razem, nie rozcapierzone
                    md = O[J[Bn['finger3-3.' + s]['tail']]].mean(0) - hd(O, 'finger3-1.' + s); fd = O[J[Bn[f'finger{f}-3.{s}']['tail']]].mean(0) - h; RA = rotTo(fd, fd / np.linalg.norm(fd) * .28 + md / np.linalg.norm(md) * .72)
                elif p == 1: RA = np.eye(3)
                ang = (.12 if f == 1 else [0, .38, .55, .4][p] * (.75 + .12 * f))
                if piesc: ang = [0, .35, .75, .7][p] if f == 1 else [0, 1.35, 1.65, 1.0][p]
                r = axr(ax, ang)
                # w stronę dłoni: wybierz znak, który zbliża do środka dłoni
                pc = O[[*J[Bn['metacarpal2.' + s]['tail']]]].mean(0) - pal * 0; c = (wr + hd(O, 'finger3-1.' + s)) / 2
                P = par[0] @ (RA @ r if p == 1 else r); T[b] = (P, h, par[2] + par[0] @ (h - par[1])); par = T[b]
        hp, kn, an = hd(O, 'upperleg01.' + s), hd(O, 'lowerleg01.' + s), hd(O, 'foot.' + s); L1 = np.linalg.norm(kn - hp); R1 = rotTo(kn - hp, np.array([sx * .02 * L1, -(hp[1] - kn[1]), kn[2] - hp[2]])); R2 = rotTo(an - kn, np.array([sx * .005, -(kn[1] - an[1]), an[2] - kn[2]])); kn2 = hp + R1 @ (kn - hp); an2 = kn2 + R2 @ (an - kn); yaw = tl(O, 'foot.' + s) - an; ay = np.arctan2(yaw[0], yaw[2]); T['t' + s] = (R1, hp, hp); T['s' + s] = (R2, kn, kn2); T['o' + s] = (axr(np.array([0., 1, 0]), sx * .1 - ay), an, an2)
    N = np.zeros_like(V); S = np.zeros(len(V))
    for b, L in WT.items():
        for t, k in bmap(b).items():
            for v, w in L:
                key = b if b in T else t
                q = T.get(key); p = O[v] if q is None else q[0] @ (O[v] - q[1]) + q[2]; N[v] += w * k * p; S[v] += w * k
    m = S > 0; V[m] = N[m] / S[m][:, None]
    def tr(p, key): q = T.get(key); return p if q is None else q[0] @ (p - q[1]) + q[2]
    jo = {'hips': (hd(O, 'upperleg01.L') + hd(O, 'upperleg01.R')) / 2, 'chest': hd(O, 'spine03'), 'head': hd(O, 'neck03')}
    for s in 'RL': jo.update({'a' + s: hd(O, 'upperarm01.' + s), 'f' + s: tr(hd(O, 'lowerarm01.' + s), 'a' + s), 'h' + s: tr(hd(O, 'wrist.' + s), 'f' + s), 't' + s: hd(O, 'upperleg01.' + s), 's' + s: tr(hd(O, 'lowerleg01.' + s), 't' + s), 'o' + s: tr(hd(O, 'foot.' + s), 's' + s)})
    y0 = V[:NB, 1].min(); f = lambda p: (p - [0, y0, 0]) / 10
    eye = [f(hd(O, 'eye.' + s)) for s in 'RL']; return f(V), np.array([f(jo[b]) for b in BN]), eye
tri = lambda fs: np.array([t for q in fs for t in ([q[0], q[1], q[2]], [q[0], q[2], q[3]]) if len(q) == 4])
BT = tri(F['body']);
def normals(P, T):
    n = np.zeros_like(P); c = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for i in range(3): np.add.at(n, T[:, i], c)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
def lap(T, n):
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); A = sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)).tocsr(); A.data[:] = 1; return sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
def smooth(P, T, it, lam=.6, fix=None):
    A = lap(T, len(P)); P = P.copy()
    for _ in range(it):
        Q = P + lam * (A @ P - P); P = Q if fix is None else np.where(fix[:, None], P, Q)
    return P
def border(T, n):
    from collections import Counter
    c = Counter(tuple(sorted(e)) for t in T for e in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0]))); b = np.zeros(n, bool)
    for e, k in c.items():
        if k == 1: b[list(e)] = 1
    return b
def sub(mask):
    t = BT[mask[BT].all(1)]; u = np.unique(t); m = -np.ones(len(V0), int); m[u] = range(len(u)); return u, m[t]
w = lambda *n: W[:, [BN.index(q) for q in n]].sum(1)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
P0 = {k: pose(V) for k, V in VAR.items()}; R0 = P0['m'][0]; inB = np.arange(len(V0)) < NB
# ---- które wierzchołki do czego (stałe dla wszystkich wariantów)
neckY = P0['m'][1][2][1]; yy = R0[:, 1]
HEAD = inB & ((w('head') > .45) | ((w('chest', 'head') > .9) & (yy > neckY - .13) & (np.abs(R0[:, 0]) < .1)))
MOUTHIN = np.zeros(len(V0), bool)
HAND = {s: inB & (w('h' + s) > .02) for s in 'RL'}
hipY = P0['m'][1][0][1]; ankle = P0['m'][1][11][1]
ARM = w('aR', 'fR', 'hR', 'aL', 'fL', 'hL')
TORSO = inB & (w('head') < .5) & (yy > hipY - .02) & (w('tL', 'tR') < .5) & (w('hR', 'hL') < .6) | inB & (ARM > .5) & (w('hR', 'hL') < .6)
LEGS = inB & (yy < hipY + .12) & (yy > ankle + .015) & (ARM < .1)
PARTS = {}      # nazwa -> dict(tri, per wariant pos, W, col)
def add(name, T, pos, Wt, col): PARTS[name] = dict(T=np.asarray(T), pos=pos, W=Wt, col=col)
def frame(k):
    P, Jn, E = P0[k]; e = (E[0] + E[1]) / 2; return P, dict(zip(BN, Jn)), E, e
# ---- głowa
import trimesh
hu, ht = sub(HEAD)
def headcol(k):
    """r,g,b mnożnik skóry + malowanie: usta, brwi, zarost, policzki; kanał włosów osobno"""
    P, Jn, E, e = frame(k); p = P[hu]; d = p - e; c = np.ones((len(p), 4)); c[:, 3] = 0
    m = d - [0, -.0695, 0]; z = d[:, 2]; front = z > .0; mc = MC[k]; mm = p - mc
    r = np.sqrt((mm[:, 0] / .0255) ** 2 + ((mm[:, 1] + .001 * 0) / .0098) ** 2); lip = (1 - ss(.72, 1.05, r)) * (mm[:, 2] > -.02); c[:, :3] = c[:, :3] * (1 - lip[:, None]) + lip[:, None] * ([.84, .5, .46] if k[0] == 'm' else [.86, .3, .27])
    for i, s in enumerate((-1, 1)):
        x = (p[:, 0] - E[i][0]) * s; by = p[:, 1] - e[1] - (.0215 if k[0] == 'm' else .0235) + np.abs(x - .003) * (.16 if k[0] == 'm' else .3) * (x > .003); th = (.0052 if k[0] == 'm' else .0032) * (1 - .6 * ss(.0, .025, x)); br = np.clip(1.25 - np.abs(by) / th, 0, 1) * ss(-.024, -.014, x) * (1 - ss(.018, .028, x)) * front; c[:, 3] = np.maximum(c[:, 3], br * .85)
        q = np.sqrt(((p[:, 0] - E[i][0]) / .021) ** 2 + ((p[:, 1] - e[1]) / .0135) ** 2); c[:, :3] *= (1 - .3 * (1 - ss(.6, 1.35, q))[:, None] * front[:, None] * [.8, 1, .95])
        q = np.sqrt(((p[:, 0] - E[i][0]) / .016) ** 2 + ((p[:, 1] - e[1]) / .0072) ** 2); c[:, :3] *= (1 - .45 * (1 - ss(.8, 1.15, q))[:, None] * (z > -.004)[:, None])
        q = np.linalg.norm(p - (E[i] + [s * .012, -.036, .012]), axis=1); c[:, :3] *= 1 + (1 - ss(.0, .03, q))[:, None] * [.06, -.07, -.06]
    q = np.linalg.norm(p - (mc + [0, .032, .018]), axis=1); c[:, :3] *= 1 + (1 - ss(0, .022, q))[:, None] * [.07, -.06, -.05]
    if k[0] == 'm':
        b = ss(-.045, -.06, d[:, 1]) * (1 - ss(-.118, -.15, d[:, 1])) * ss(-.055, -.02, z) * (1 - lip) * (1 - ss(.0, .006, .006 - np.abs(mm[:, 1])) * 0); c[:, :3] *= (1 - .2 * b[:, None] * [1.1, .85, .6]); c[:, 3] = np.maximum(c[:, 3], b * .13)
    return c
MC = {}
for k in VAR:      # środek ust: najgłębsza szczelina między wargami = pozycje kości oris
    V = VAR[k]; y0 = pose(V)[0][:NB, 1].min() * 0; a = (V[J[Bn['oris05']['tail']]].mean(0) + V[J[Bn['oris01']['tail']]].mean(0)) / 2 if 1 else 0
    e10 = (hd(V, 'eye.L') + hd(V, 'eye.R')) / 2; MC[k] = frame(k)[3] + (a - e10) / 10; MC[k][0] = 0
def clamp4(X):
    X = X.copy(); s = np.sort(X, 1)[:, -4][:, None]; X[X < s] = 0; return X / X.sum(1, keepdims=True)
add('head', ht, {k: P0[k][0][hu] for k in VAR}, W[hu], {k: headcol(k) for k in VAR})
# przesunięcia twarzy (w układzie po pozie: głowa się nie obraca)
FACED = [d[hu] / 10 for d in FD]
# ---- oczy
def eye(k):
    P, Jn, E, e = frame(k); pos, T, col = [], [], []
    rings = [0, .17, .2, .44, .49, .54, .8, 1.15, 1.5]
    for E1 in E:
        o = len(pos); ec = E1.copy(); r = .0122
        for a in rings:
            for j in range(16):
                t = j / 16 * 2 * np.pi; pos.append(ec + r * np.array([np.sin(a) * np.cos(t), np.sin(a) * np.sin(t), np.cos(a) * (1.04 if a < .52 else 1)])); cie = 1 - .62 * ss(.1, .42, np.sin(a) * np.sin(t)); col.append([q_ * cie for q_ in ([.012, .01, .01] if a < .18 else [.2, .17, .12] if a < .3 else [.13, .11, .08] if a < .46 else [.05, .045, .04] if a < .5 else [.4, .37, .34] if a < 1 else [.36, .24, .21])] + [0])
        for i in range(len(rings) - 1):
            for j in range(16): A, B = o + i * 16 + j, o + i * 16 + (j + 1) % 16; T += [[A, A + 16, B], [B, A + 16, B + 16]]
    return np.array(pos), np.array(T), np.array(col)
q = {k: eye(k) for k in VAR}; Wh = np.zeros((len(q['m'][0]), len(BN))); Wh[:, 2] = 1; add('eyes', q['m'][1], {k: q[k][0] for k in VAR}, Wh, {k: q[k][2] for k in VAR})
# ---- dłonie
for s in 'RL':
    u, t = sub(HAND[s]); c = np.ones((len(u), 4)); c[:, 3] = 0; add('hand' + s, t, {k: P0[k][0][u] for k in VAR}, W[u], {k: c for k in VAR})
PF = {k: pose(V, 1)[0] for k, V in VAR.items()}      # zaciśnięta pięść: do bójki, broni i kierownicy
for s in 'RL':
    u, t = sub(HAND[s]); c = np.ones((len(u), 4)); c[:, 3] = 0; add('fist' + s, t, {k: PF[k][u] for k in VAR}, W[u], {k: c for k in VAR})
# ---- nogi (skóra, dla spódnic)
u, t = sub(LEGS | (inB & (w('oR', 'oL') > .3) & (yy > .05))); c = np.ones((len(u), 4)); c[:, 3] = 0; add('legs', t, {k: P0[k][0][u] for k in VAR}, W[u], {k: c for k in VAR})
# ---- spodnie
lu, lt = sub(LEGS); lb = border(lt, len(lu))
def trousers(k):
    P, Jn, E, e = frame(k); p = smooth(P[lu], lt, 10); n = normals(p, lt); p = p + n * .014
    for s in 'RL':
        a, b, c = Jn['t' + s], Jn['s' + s], Jn['o' + s]; m = W[lu][:, [BN.index('t' + s), BN.index('s' + s), BN.index('o' + s)]].sum(1) > .5; y = p[m, 1]; kn = b[1]
        f = np.clip((y - c[1]) / (kn - c[1]), 0, 1.0)[:, None]; ctr = c * (1 - f) + b * f; ctr[:, 2] += .012 * (1 - f[:, 0]) + .0 ; d = p[m] - ctr; d[:, 1] = 0; r = np.linalg.norm(d, axis=1); want = .083 - .006 * (1 - f[:, 0]); low = 1 - ss(kn - .02, kn + .16, y); ang = np.arctan2(d[:, 0], d[:, 2]); crease = 1 + .1 * np.exp(-(ang / .22) ** 2) + .05 * np.exp(-((np.abs(ang) - np.pi) / .25) ** 2)
        r2 = r * (1 - low) + np.maximum(want * crease, r * .98) * low; p[m] = ctr * [1, 0, 1] + d / np.maximum(r, 1e-6)[:, None] * r2[:, None] + np.outer(y, [0, 1, 0])
        brk = np.exp(-((y - c[1] - .06) / .03) ** 2) * .006 * np.sin(y * 260 + ang * 2); p[m] += (d / np.maximum(r, 1e-6)[:, None]) * brk[:, None]; p[m, 1] -= .05 * (1 - f[:, 0]) ** 2
    return p
add('trousers', lt, {k: trousers(k) for k in VAR}, W[lu], {k: np.c_[np.ones((len(lu), 3)), np.zeros(len(lu))] for k in VAR})
# ---- góra płaszcza / marynarki
tu, tt = sub(TORSO); tb = border(tt, len(tu)); Wt = smooth(W[tu], tt, 6)
def top(k):
    P, Jn, E, e = frame(k); raw = P[tu]; p = smooth(raw, tt, 70 if k[0] == 'm' else 55); p = np.where((ARM[tu] > .5)[:, None], smooth(raw, tt, 14), p); p = smooth(p, tt, 4); arm = W[tu][:, [BN.index(q) for q in ('aR', 'aL', 'fR', 'fL', 'hR', 'hL')]].sum(1); n = normals(p, tt)
    gap = np.maximum(0, ((raw - p) * n).sum(1)); gap = lap(tt, len(p)) @ gap; p = p + n * (.016 + (gap * (.45 if k[0] == 'm' else .45) + .007) * (1 - arm))[:, None]
    H_ = Jn['hips'][1]; y = p[:, 1] - H_; m = (n[:, 2] > .25) & (arm < .35) & (y > .12) & (y < .47) & (np.abs(p[:, 0]) < .17)      # gładki przód zamiast anatomii
    X, Y = p[m, 0] / .17, (y[m] - .3) / .17; G_ = np.stack([X ** (2 * a) * Y ** b for a in range(3) for b in range(3 if k[0] == 'm' else 5)], 1); z = p[m, 2]; co = np.linalg.lstsq(G_, z, rcond=None)[0]; bl = np.minimum(ss(.12, .18, y[m]) * (1 - ss(.4, .47, y[m])), 1 - ss(.125, .17, np.abs(p[m, 0]))); p[m, 2] = z + (G_ @ co + .006 - z) * bl
    for s in 'RL':                                           # rękawy: równa rura, fałdy w łokciu
        a, b, c = Jn['a' + s], Jn['f' + s], Jn['h' + s]; m = W[tu][:, [BN.index('a' + s), BN.index('f' + s), BN.index('h' + s)]].sum(1) > .75; q = p[m]
        for A, B, r0, r1 in ((a, b, .06, .053), (b, c, .053, .044)):
            ax = B - A; L = np.linalg.norm(ax); ax /= L; h = (q - A) @ ax; f = h / L; use = (f > (.1 if A is a else 0)) & (f <= (1 if A is a else 1.4)); C = A + np.outer(h, ax); d = q - C; r = np.linalg.norm(d, axis=1); want = r0 + (r1 - r0) * np.clip(f, 0, 1); want *= .84 if k[0] == 'w' else 1; an = np.arctan2(d[:, 0], d[:, 2]); el = np.linalg.norm(q - b, axis=1); want = want + .0045 * np.exp(-(el / .075) ** 2) * np.sin((q[:, 1]) * 175 + an * 1.7) + .0015 * np.sin(q[:, 1] * 80 + an * 2)
            k2 = np.clip((f - .1) / .3, 0, 1) if A is a else 1; r2 = np.maximum(r * (1 - k2) + want * k2, r * .7); q = np.where(use[:, None], C + d / np.maximum(r, 1e-6)[:, None] * r2[:, None], q)
        p[m] = q
    sh = np.exp(-((p[:, 1] - Jn['aL'][1] - .03) / .05) ** 2) * ss(.1, .17, np.abs(p[:, 0])) * (1 - ss(.2, .25, np.abs(p[:, 0]))); p[:, 1] += sh * (.012 if k[0] == 'm' else .004)      # poduszki ramion
    return p
TOP = {k: top(k) for k in VAR}; add('top', tt, TOP, Wt, {k: np.c_[np.ones((len(tu), 3)), np.zeros(len(tu))] for k in VAR})
# ---- pomocnicze: promień tułowia w kierunku kąta na wysokości y
def radial(k, ys, A, extra=0, legs=True, hull=True):
    P, Jn, E, e = frame(k); arm = ARM[tu] > .3; Q = [TOP[k][~arm]]
    if legs: Q.append(PARTS['trousers']['pos'][k])
    Q = np.concatenate(Q); cz = Jn['hips'][2]; out = np.zeros((len(ys), len(A)))
    for i, y in enumerate(ys):
        q = Q[np.abs(Q[:, 1] - y) < .022]; q = q[np.abs(q[:, 0]) < .34]; X = np.c_[q[:, 0], q[:, 2] - cz]; dirs = np.c_[np.sin(A), np.cos(A)]; sup = (X @ dirs.T).max(0)
        # z funkcji podparcia do promienia otoczki
        da = A[1] - A[0]; cs = np.cos(A[:, None] - A[None]); r = np.where(cs > .2, sup[None] / np.maximum(cs, .2), 9).min(1); out[i] = r
    return out, cz
NA = 48; A = np.arange(NA) / NA * 2 * np.pi
def ringT(nr, na, o=0, flip=False):
    T = []
    for i in range(nr - 1):
        for j in range(na): a, b = o + i * na + j, o + i * na + (j + 1) % na; T += [[a, a + na, b], [b, a + na, b + na]]
    T = np.array(T); return T[:, ::-1] if flip else T
def skirt(k, y0, y1, nr, flare, fold, name):
    P, Jn, E, e = frame(k); H = Jn['hips'][1]; ys = H + np.linspace(y0, y1, nr); r, cz = radial(k, ys, A); r = r + .006; r[0] -= .014
    for i in range(1, nr):
        lo = r[i - 1] * (1.0 if ys[i] < H else .97); r[i] = np.where(ys[i] < H - .06, np.maximum(r[i - 1] * .4 + r[i] * .6, r[i - 1] + 0), r[i])
    r[1:-1] = (r[:-2] + r[1:-1] * 2 + r[2:]) / 4; t = np.linspace(0, 1, nr)[:, None]; open_ = .012 * t * np.exp(-((A[None] - .12) / .1) ** 2)
    r = r + flare * t ** 1.4 + fold * t * (np.sin(A * 9 + 1 + t * 2) * .55 + np.sin(A * 5 + 2.2) * .7) * (.4 + .6 * np.abs(np.sin(A))) + open_
    x = np.sin(A)[None] * r; z = np.cos(A)[None] * r + cz; pos = np.stack([x, np.repeat(ys[:, None], NA, 1) + .004 * t * np.sin(A * 3), z], -1).reshape(-1, 3)
    inner = pos[-NA:] * 1; inner = inner + [0, .05, 0]; ic = np.array([0, 0, cz]); inner[:, [0, 2]] = ic[[0, 2]] + (inner[:, [0, 2]] - ic[[0, 2]]) * .93
    pos = np.concatenate([pos, inner]); w_ = np.zeros((len(pos), len(BN))); Y = pos[:, 1]; f = ss(H + .0, H - .24, Y) * .95 if y1 < -.2 else ss(H + .02, H - .2, Y) * .4; sL = ss(-.075, .075, pos[:, 0]); w_[:, BN.index('tL')] = f * sL; w_[:, BN.index('tR')] = f * (1 - sL); ch = ss(H + .06, H + .2, Y); w_[:, 1] = ch * (1 - f); w_[:, 0] = 1 - w_.sum(1)
    c = np.ones((len(pos), 4)); c[:, 3] = 0; c[-NA:, :3] = .35; return pos, w_, c
for nm, y0, y1, nr, fl, fo in (('coatS', .16, -.13, 9, .012, .003), ('coatL', .16, -.5, 17, .04, .012), ('dress', .16, -.4, 15, .045, .016)):
    q = {k: skirt(k, y0, y1, nr, fl, fo, nm) for k in VAR}; add(nm, ringT(nr + 1, NA), {k: q[k][0] for k in VAR}, q['m'][1], {k: q[k][2] for k in VAR})
def belt(k):
    P, Jn, E, e = frame(k); H = Jn['hips'][1]; ys = H + np.array([.158, .158, .135, .112, .112]); r, cz = radial(k, ys, A); r = r.max(0)[None] + np.array([.004, .011, .013, .011, .004])[:, None] + .003 * np.exp(-((A - .0) / .1) ** 2)[None]; pos = np.stack([np.sin(A) * r, np.repeat(ys[:, None], NA, 1), np.cos(A) * r + cz], -1).reshape(-1, 3)
    w_ = np.zeros((len(pos), len(BN))); ch = ss(H + .06, H + .2, pos[:, 1]); w_[:, 1] = ch; w_[:, 0] = 1 - ch; c = np.ones((len(pos), 4)); c[:, 3] = 0; bk = np.minimum(np.abs(A - .0), 2 * np.pi - np.abs(A)) < .13; c[np.tile(bk, 5), :3] = [3.2, 2.7, 1.7]; return pos, w_, c
q = {k: belt(k) for k in VAR}; add('belt', ringT(5, NA), {k: q[k][0] for k in VAR}, q['m'][1], {k: q[k][2] for k in VAR})
# ---- płaty na piersi: koszula, krawat, klapy, guziki, kieszenie
def frontz(k):
    p = TOP[k]; m = (p[:, 2] > frame(k)[1]['chest'][2] - .02) & (ARM[tu] < .5); t = cKDTree(p[m][:, :2]); q = p[m]
    def f(xy, off):
        xy = np.asarray(xy, float); d, i = t.query(xy, 6); g = 1 / (d + .003) ** 2; z = (q[i, 2] * g).sum(1) / g.sum(1); return np.c_[xy, z + off]
    return f
def patch(polyL, polyR, n):
    """siatka między dwiema krzywymi (te same liczby punktów)"""
    return np.array([a + (b - a) * t for a, b in zip(polyL, polyR) for t in np.linspace(0, 1, n)])
def cloth(k):
    P, Jn, E, e = frame(k); f = frontz(k); H = Jn['hips'][1]; ny = Jn['head'][1] - (.012 if k[0] == 'm' else .05); wy = H + .2; o = {}; g = lambda y: wy + (ny - wy) * y; hw = .062 if k[0] == 'm' else .055
    T = np.linspace(0, 1, 12)
    def mesh(L, R, n, off, th=.0):
        g0 = patch(np.array(L), np.array(R), n); u = np.tile(np.linspace(-1, 1, n), len(L)); p = f(g0, 0); p = p.reshape(len(L), n, 3);
        for _ in range(3): p[1:-1, :, 2] = (p[:-2, :, 2] + p[2:, :, 2] + 2 * p[1:-1, :, 2]) / 4
        p = p.reshape(-1, 3); p[:, 2] += off + th * (1 - np.abs(u) ** 4); i = np.arange(len(L) - 1)[:, None] * n + np.arange(n - 1); a = i.ravel(); return p, np.concatenate([np.c_[a, a + 1, a + n], np.c_[a + 1, a + n + 1, a + n]])
    v = lambda t: np.maximum(hw * t ** .9, .001)
    o['shirt'] = mesh([[-v(t) - .006, g(t)] for t in T], [[v(t) + .006, g(t)] for t in T], 7, .0085)
    tw = lambda t: .013 + .013 * (1 - t) ** .8; o['tie'] = mesh([[-tw(t), g(t)] for t in T], [[tw(t), g(t)] for t in T], 5, .0115, .006)
    kn = [[-.017, .8], [-.021, .845], [-.018, .885]]; o['knot'] = mesh([[x, g(t)] for x, t in kn], [[-x, g(t)] for x, t in kn], 5, .0145, .011)
    for s in (-1, 1):
        wd = lambda t: .012 + .075 * np.sin(np.clip(t * 1.12, 0, 1) * np.pi * .55) * (1 if t < .74 else 1 - (t - .74) * 1.15)
        o['lapel' + 'RL'[s > 0]] = mesh([[s * (v(t) - .002), g(t)] for t in T], [[s * (v(t) + wd(t)), g(t) + (.012 if .7 < t < .8 else 0)] for t in T], 6, .0115, .007)
        o['pocket' + 'RL'[s > 0]] = mesh([[s * .085, H + y] for y in (.075, .062, .035)], [[s * .165, H + .012 + y] for y in (.075, .062, .035)], 6, .026, .004)
    return o
cl = {k: cloth(k) for k in VAR}
def nearW(p, k, tors=0): d, i = cKDTree(TOP[k]).query(p, 4); g = 1 / (d + .004); X = (Wt[i] * g[..., None]).sum(1); X[:, [BN.index(q) for q in ('aR', 'aL', 'fR', 'fL', 'hR', 'hL')]] *= 0 if tors else .2; X[:, 0] += 1e-6; return X / X.sum(1, keepdims=True)
def two(T): return np.asarray(T)
for nm in cl['m']:
    t = cl['m'][nm][1]; p = cl['m'][nm][0]; c_ = normals(p, t)[:, 2].mean(); t = t if c_ > 0 else t[:, ::-1]; add(nm, t, {k: cl[k][nm][0] for k in VAR}, nearW(p, 'm', 1), {k: np.c_[np.ones((len(p), 3)), np.zeros(len(p))] for k in VAR})
def buttons(k):
    f = frontz(k); H = frame(k)[1]['hips'][1]; pos, T = [], []; r_, cz = radial(k, H + np.array([.185, .06, -.03, -.13]), A)
    for i, dy in enumerate((.185, .06, -.03, -.13)):
        for x in (.0, ):
            j = 1; z = cz + r_[i][j] + .013 + (.022 if dy < 0 else 0); o = len(pos); c = np.array([.018, H + dy, z]); pos.append(c + [0, 0, .004]); pos += [c + np.array([np.cos(a) * .0115, np.sin(a) * .0115, .002 if q else -.004]) for q in (1, 0) for a in np.arange(10) / 10 * 2 * np.pi]
            T += [[o, o + 1 + j, o + 1 + (j + 1) % 10] for j in range(10)] + [t for j in range(10) for t in ([o + 1 + j, o + 11 + j, o + 1 + (j + 1) % 10], [o + 1 + (j + 1) % 10, o + 11 + j, o + 11 + (j + 1) % 10])]
    pos = np.array(pos); return pos, np.array(T)
q = {k: buttons(k) for k in VAR}; p = q['m'][0]; w_ = np.zeros((len(p), len(BN))); w_[:, 0] = 1; w_[:21, 1] = .5; w_[:21, 0] = .5; add('buttons', q['m'][1], {k: q[k][0] for k in VAR}, w_, {k: np.c_[np.ones((len(p), 3)), np.zeros(len(p))] for k in VAR})
# ---- kołnierz płaszcza (postawiony), kołnierzyk koszuli, szalik
def neckring(k, prof, y_, tilt, gap=0, n=32, tap=0):
    P, Jn, E, e = frame(k); hp = P[hu]; yb = Jn['head'][1] + y_; q = hp[np.abs(hp[:, 1] - yb) < .02]; cx, cz = 0, (q[:, 2].min() + q[:, 2].max()) / 2; rx, rz = np.abs(q[:, 0]).max(), (q[:, 2].max() - q[:, 2].min()) / 2; a = np.linspace(gap, 2 * np.pi - gap, n) if gap else np.arange(n) / n * 2 * np.pi; pos = []
    for dr, dy in prof: s, c = np.sin(a), np.cos(a); front = ((c + 1) / 2) ** 1.5; q_ = 1 - tap * front - (.42 * (1 - front) * (1 - .8 * s ** 2) if tap > .4 else 0); pos.append(np.c_[s * (rx + dr * q_ + .004 * front), yb + (dy * (q_ if dy > 0 else 1) if tap < .4 else np.where((dr > .03) & (dy < .04), .045 * q_ + (dy - .045) * (1 - .62 * s ** 2), dy * (q_ if dy > 0 else 1)) + .012 * s ** 2) - tilt * front, cz + c * (rz + dr * (1 - tap * .5 * front)) + tilt * .22 * front])
    return np.concatenate(pos)
def ringTo(nr, n, closed):
    T = ringT(nr, n)
    return T if closed else np.array([t for t in T if max(t % n) - min(t % n) < n - 1])
def nk(name, prof, y_, tilt, gap, n=32, hw=.35, tap=0):
    pos = {k: neckring(k, prof, y_, tilt, gap, n, tap) for k in VAR}; p = pos['m']; t = ringTo(len(prof), n, not gap); w_ = np.zeros((len(p), len(BN))); w_[:, 2] = hw * ss(p[:, 1].min(), p[:, 1].max(), p[:, 1]); w_[:, 1] = 1 - w_[:, 2]; add(name, t, pos, w_, {k: np.c_[np.ones((len(p), 3)), np.zeros(len(p))] for k in VAR})
nk('collar', [(.012, -.05), (.018, -.02), (.02, .02), (.026, .045), (.032, .048), (.037, .04), (.043, .005), (.054, -.03), (.066, -.055)], -.022, .085, .3, 36, .1, .5)
nk('collarUp', [(.012, -.055), (.016, -.01), (.02, .03), (.026, .056), (.033, .058), (.037, .04), (.044, .0), (.054, -.035), (.064, -.06)], -.012, .095, .34, 36, .15, .55)
nk('shirtC', [(.003, -.03), (.004, .0), (.005, .013), (.007, .0155), (.009, .001), (.011, -.016)], -.018, .052, .09, 32, .2, .25)
nk('scarf', [(.004, .03), (.02, .04), (.026, .022), (.03, .0), (.025, -.02), (.01, -.03)], -.02, .06, 0, 32, .3)
nk('dressC', [(.003, .0), (.012, -.012), (.03, -.03), (.055, -.05)], -.03, .06, 0, 32, .1)
# ---- but
def shoe(k, s, heel):
    P, Jn, E, e = frame(k); u = np.where(inB & (w('o' + s) > .5) & (yy < .09))[0]; q = P[u]; z0, z1 = q[:, 2].min() - .012, q[:, 2].max() + (.022 if not heel else .012); a = Jn['o' + s]; x0 = (q[:, 0].min() + q[:, 0].max()) / 2; W_ = (q[:, 0].max() - q[:, 0].min()) / 2 + .003; n = 20; pos, T = [], []
    S = [(0, .02, .05), (.01, .5, .072), (.06, .68, .094), (.16, .72, .108), (.27, .7, .112), (.36, .72, .1), (.46, .82, .078), (.58, .96, .064), (.7, 1, .056), (.82, .94, .05), (.91, .78, .044), (.97, .5, .036), (1, .03, .024)]
    if heel: S = [(t, wd * (.92 if t < .8 else .8), min(h, .05 + .0 * t) if t > .35 else h * .85) for t, wd, h in S]
    lift = lambda t: (.045 * (1 - ss(.25, .62, t))) if heel else (.0 + .012 * ss(.8, 1, t))
    for t, wd, h in S:
        zc = z0 + (z1 - z0) * t; xc = x0 * .7 + a[0] * .3 + (np.sign(a[0]) * -.004 * np.sin(t * 3));
        for j in range(n):
            an = j / n * 2 * np.pi; cx, sy = np.sin(an), np.cos(an); y = (max(sy, 0) ** .8) * h if sy > 0 else 0; X = np.sign(cx) * abs(cx) ** (.7 if sy > 0 else .45) * W_ * wd; welt = .004 if sy <= 0.05 else 0; pos.append([xc + X * (1 + welt / W_), y + lift(t) + (.0 if sy > 0 else -.0) + .001, zc])
    for i in range(len(S) - 1):
        for j in range(n): A_, B_ = i * n + j, i * n + (j + 1) % n; T += [[A_, B_, A_ + n], [B_, B_ + n, A_ + n]]
    pos = np.array(pos); return pos, np.array(T)
for hl in (0, 1):
    for s in 'RL':
        q = {k: shoe(k, s, hl) for k in VAR}; p = q['m'][0]; w_ = np.zeros((len(p), len(BN))); w_[:, BN.index('o' + s)] = 1; t = q['m'][1]; add(('heel' if hl else 'shoe') + s, t, {k: q[k][0] for k in VAR}, w_, {k: np.c_[np.ones((len(p), 3)), np.zeros(len(p))] for k in VAR})
def heels(k):
    pos, T = [], []
    for s in 'RL':
        a = frame(k)[1]['o' + s]; q = PARTS['heel' + s]['pos'][k]; z = q[:, 2].min() + .022; x = q[:, 0].mean(); o = len(pos)
        for y, r in ((.05, .022), (.02, .011), (0, .011)): pos += [[x + np.sin(t) * r, y, z + np.cos(t) * r] for t in np.arange(8) / 8 * 2 * np.pi]
        T += (ringT(3, 8) + o).tolist()
    return np.array(pos), np.array(T)
q = {k: heels(k) for k in VAR}; p = q['m'][0]; w_ = np.zeros((len(p), len(BN))); w_[:24, BN.index('oR')] = 1; w_[24:, BN.index('oL')] = 1; add('stilts', q['m'][1], {k: q[k][0] for k in VAR}, w_, {k: np.c_[np.ones((len(p), 3)), np.zeros(len(p))] for k in VAR})
# ---- włosy: skóra głowy odsunięta od czaszki
def scalp(k, thick, side, name):
    P, Jn, E, e = frame(k); p = P[hu]; c = np.array([0, e[1] + .02, e[2] - .085]); d = p - c; ph = np.degrees(np.abs(np.arctan2(d[:, 0], d[:, 2]))); xs = [0, 28, 48, 62, 74, 88, 100, 125, 180]; ln = np.interp(ph, xs, [.062, .064, .058, .03, .0, -.008, -.02, -.07, -.085] if k[0] == 'm' else [.06, .058, .05, .024, .0, -.012, -.03, -.075, -.09]); y = p[:, 1] - e[1]; ear = (np.abs(p[:, 0]) > .064) & (y < .008) & (y > -.065) & (d[:, 2] < .03) & (d[:, 2] > -.026); return y - ln, ear
EAR = {}
for k in VAR:
    P, Jn, E, e = frame(k); p = P[hu]; m = np.abs(p[:, 1] - e[1] - .06) < .01; EAR[k] = np.abs(p[m][:, 0]).max() + .001
H0, ear0 = scalp('m', 0, 0, ''); HV = (H0 > -.014) & ~ear0; hm = np.zeros(len(V0), bool); hm[hu[HV]] = 1; su, st = sub(hm); idx = np.searchsorted(hu, su)
def hair(k, th, part):
    P, Jn, E, e = frame(k); p = P[su]; h = scalp(k, 0, 0, '')[0][idx]; n = normals(P[hu], ht)[idx]; t = ss(-.012, .022, h); y = p[:, 1] - e[1]; fr = ss(-.04, .06, p[:, 2] - e[2] + .06); an = np.arctan2(p[:, 0], p[:, 2] - e[2] + .085)
    str_ = np.sin(an * 38 + y * 60) * .0011 + np.sin(p[:, 0] * 420 + p[:, 2] * 130) * .0009; vol = th * (.55 + .75 * ss(.03, .1, y)) + fr * ss(.05, .09, y) * th * .7; q = p + n * ((vol + str_) * t - .0015 * (1 - t))[:, None]
    if part: q += n * ((np.sin(y * 95 + an * 2.5) * .5 + .5) * .007 * t * (1 - ss(.07, .1, y)))[:, None]; pl = np.exp(-((p[:, 0] - .03) / .004) ** 2) * ss(.06, .1, y) * fr; q -= n * (pl * .006)[:, None]
    else: pl = np.exp(-((p[:, 0] - .035) / .003) ** 2) * ss(.06, .09, y) * fr; q -= n * (pl * .005)[:, None]
    c = np.ones((len(q), 4)); c[:, :3] = (.82 + .3 * (np.sin(an * 38 + y * 60) * .5 + .5) * t + .1 * t)[:, None]; c[:, 3] = 0; c[:, 3] = -(1 - ss(-.004, .01, h)); return q, c
for nm, th, pt in (('hairM', .011, 0), ('hairW', .02, 1), ('chusta', .017, 0)):
    if nm == 'chusta': break
    q = {k: hair(k, th, pt) for k in VAR}; add(nm, st, {k: q[k][0] for k in VAR}, W[su], {k: q[k][1] for k in VAR})
def bob(k, th=.026, scarf=0):
    """fala wokół karku (kobiety) albo chusta"""
    P, Jn, E, e = frame(k); hp = P[hu]; n = 40; a0 = np.radians(70 if not scarf else 48); an = np.linspace(a0, 2 * np.pi - a0, n); ys = np.array([.085, .06, .03, 0, -.03, -.06, -.085, -.1, -.105]) if not scarf else np.array([.118, .1, .075, .04, 0, -.04, -.08, -.115, -.14]); pos = []; cz = e[2] - .085
    for i, y in enumerate(ys):
        q = hp[np.abs(hp[:, 1] - e[1] - max(y, -.055)) < .012]; X = np.c_[q[:, 0], q[:, 2] - cz]; r = (X @ np.c_[np.sin(an), np.cos(an)].T).max(0); r = np.minimum(r, .108); ed = ss(0, .35, np.minimum(an - a0, 2 * np.pi - a0 - an)); wv = np.sin(y * 85 + an * 1.5) * .004 * (not scarf); curl = -.02 * ss(-.08, -.106, y) if not scarf else -.012 * ss(-.1, -.14, y); top_ = -.016 * ss(.05, .09, y) if not scarf else 0; rr = r + (th if not scarf else .012) * (.35 + .65 * ed) + wv + curl + top_ + np.sin(an * 40 + i * .4) * .0012 * (not scarf); pos.append(np.c_[np.sin(an) * rr, np.full(n, e[1] + y), cz + np.cos(an) * rr])
    p = np.concatenate(pos); c = np.ones((len(p), 4)); c[:, :3] = (.8 + .35 * (np.sin(np.tile(an, len(ys)) * 40 + np.repeat(ys, n) * 50) * .5 + .5))[:, None] if not scarf else 1; c[:, 3] = 0; return p, c
q = {k: bob(k) for k in VAR}; p = q['m'][0]; t = ringTo(9, 40, 0); t = np.array([[a if a // 40 == a // 40 else a for a in x] for x in t]); w_ = np.zeros((len(p), len(BN))); w_[:, 2] = 1; add('bob', two(t), {k: q[k][0] for k in VAR}, w_, {k: q[k][1] for k in VAR})
# ---- nakrycia głowy
def hatbase(k):
    P, Jn, E, e = frame(k); hp = P[hu]; q = hp[np.abs(hp[:, 1] - e[1] - .062) < .01]; return np.abs(q[:, 0]).max() + .01, (q[:, 2].max() - q[:, 2].min()) / 2 + .01, (q[:, 2].max() + q[:, 2].min()) / 2, e[1] + .05, hp[:, 1].max()
def lathe(k, prof, n=40, mod=None):
    rx, rz, cz, y0, top_ = hatbase(k); a = np.arange(n) / n * 2 * np.pi; pos = []; cr = top_ - y0
    for s, dr, dy in prof:
        x, z, y = np.sin(a) * (rx * s + dr), np.cos(a) * (rz * s + dr), np.full(n, float(dy if abs(dy) < .5 else dy));
        if mod: x, y, z = mod(s, dr, dy, a, x, y, z, cr)
        pos.append(np.c_[x, y0 + y, cz + z])
    return np.concatenate(pos)
def fed(s, dr, dy, a, x, y, z, cr):
    if dr > .012: b = dr / .06; y = y + b * (.02 * np.abs(np.sin(a)) ** 2 - .016 * ss(.2, 1, np.cos(a)) + .012 * ss(.3, 1, -np.cos(a)))
    if dy > .05: f = ss(.0, 1, np.cos(a)); y = y + .014 * f * (dy > .09) ; x = x * (1 - .34 * f * ss(.035, .1, dy));
    if s < .72 and dy > .05: y = y - .026 * np.exp(-(x / .026) ** 2) * (1 - .3 * np.cos(a))
    return x, y - .1 * z * .35, z
def cap(s, dr, dy, a, x, y, z, cr): return x, y + .22 * z * (1 if dy > .03 else .1), z + .004
def flat(s, dr, dy, a, x, y, z, cr): f = ss(-.2, 1, np.cos(a)); return x, y - .025 * f * (dy > .03) + .004 * np.sin(a * 5), z + .02 * f * (dy > .02)
HATS = {'fedora': ([(1, .066, .003), (1, .07, -.001), (1, .056, -.004), (1, .036, -.004), (1, .02, -.004), (1, .0, -.006), (1, .003, .002), (1, .004, .03), (.975, .003, .058), (.93, .002, .08), (.86, 0, .096), (.76, 0, .103), (.6, 0, .102), (.4, 0, .099), (.2, 0, .097), (.02, 0, .096)], fed), 'mo': ([(1, .001, -.01), (1, .005, -.008), (1, .006, .03), (1.05, .012, .045), (1.17, .022, .062), (1.2, .022, .07), (1.12, .015, .078), (.8, .0, .083), (.4, 0, .085), (.02, 0, .085)], cap), 'kaszkiet': ([(1, .0, -.008), (1, .005, -.006), (1, .008, .012), (1.06, .016, .03), (1.1, .018, .045), (1.04, .012, .06), (.85, .004, .072), (.55, 0, .079), (.25, 0, .082), (.02, 0, .082)], flat)}
def hatW(n): w_ = np.zeros((n, len(BN))); w_[:, 2] = 1; return w_
for nm, (pr, fn) in HATS.items():
    pos = {k: lathe(k, pr, 40, fn) for k in VAR}; t = ringT(len(pr), 40, flip=True); p = pos['m']; add(nm, t, pos, hatW(len(p)), {k: np.c_[np.ones((len(p), 3)), np.zeros(len(p))] for k in VAR})
def band(k, lo, hi, dr, fn=None):
    return lathe(k, [(1, .001, lo), (1, dr, lo), (1, dr + .001, (lo + hi) / 2), (.99, dr, hi), (.985, .001, hi)], 40, fn)
for nm, a_ in (('bandF', (-.002, .032, .0075, fed)), ('bandM', (-.004, .026, .0095, cap))):
    pos = {k: band(k, *a_) for k in VAR}; add(nm, ringT(5, 40, flip=True), pos, hatW(200), {k: np.c_[np.ones((200, 3)), np.zeros(200)] for k in VAR})
def visor(k, L, dy, drop, wide):
    rx, rz, cz, y0, _ = hatbase(k); a = np.linspace(-wide, wide, 17); pos = []
    for i, u in enumerate((0, .33, .66, 1, 1, .5, 0)):
        pr = np.cos(a / wide * np.pi / 2) ** .6; l = L * u * pr; pos.append(np.c_[np.sin(a) * (rx + .003 + l * .55), y0 + dy - drop * u * pr - (.0035 if i > 3 else 0) - .012 * u * np.sin(a) ** 2, cz + np.cos(a) * (rz + .003) + l])
    return np.concatenate(pos)
for nm, a_ in (('visorM', (.052, .002, .026, 1.15)), ('visorK', (.05, .012, .02, 1.1))):
    pos = {k: visor(k, *a_) for k in VAR}; add(nm, two(ringTo(7, 17, 0)), pos, hatW(119), {k: np.c_[np.ones((119, 3)), np.zeros(119)] for k in VAR})
def badge(k):
    rx, rz, cz, y0, _ = hatbase(k); c = np.array([0, y0 + .052, cz + rz + .026]); a = np.arange(12) / 12 * 2 * np.pi; r = np.where(np.arange(12) % 2, .011, .017); return np.concatenate([[c + [0, 0, .006]], c + np.c_[np.sin(a) * r, np.cos(a) * r, np.zeros(12)]])
add('badge', two(np.array([[0, 1 + j, 1 + (j + 1) % 12] for j in range(12)])), {k: badge(k) for k in VAR}, hatW(13), {k: np.c_[np.ones((13, 3)), np.zeros(13)] for k in VAR})
def kerch(k):
    P, Jn, E, e = frame(k); p, c = hair(k, .014, 0); return p, c
# chusta: czepiec + pas pod brodą
def scarfcap(k, m=17, n=44):
    P, Jn, E, e = frame(k); c = e + np.array([0, -.015, -.07]); u = lambda v: v / np.linalg.norm(v, axis=1)[:, None]; H_ = P[hu] - c; r = np.linalg.norm(H_, axis=1); T_ = cKDTree(u(H_)); ps = np.arange(n) / n * 2 * np.pi; D = []; ex = []
    for i in range(m):
        s = max(i - 1, 0) / (m - 2); a0 = np.radians(66 + 12 * np.cos(ps * 2 + np.pi) - 6 * np.cos(ps)); a = a0 + (np.pi - .02 - a0) * s; D.append(np.c_[np.sin(a) * np.sin(ps), np.sin(a) * np.cos(ps), np.cos(a)]); ex.append(np.full(n, -.004 if i == 0 else .013) + .003 * np.sin(ps * 9 + s * 7) * np.sin(s * np.pi))
    D = np.concatenate(D); ex = np.concatenate(ex); env = np.array([np.quantile(r[i], .9) for i in T_.query(D, 50)[1]]); env = np.minimum(env, .165); t_ = cKDTree(D); env = env[t_.query(D, 20)[1]].mean(1); return c + D * (env + ex)[:, None]
pos = {k: scarfcap(k) for k in VAR}; wi = cKDTree(P0['m'][0][hu]).query(pos['m'])[1]; add('chusta', two(ringT(17, 44)), pos, W[hu][wi], {k: np.c_[np.ones((17 * 44, 3)), np.zeros(17 * 44)] for k in VAR})
def must(k):
    c = MC[k]; P = P0[k][0][hu]; t = cKDTree(P[P[:, 2] > c[2] - .02][:, :2]); Q = P[P[:, 2] > c[2] - .02]; pos = []
    for i, dy in enumerate((.0195, .0165, .0125, .0085)):
        for x in np.linspace(-1, 1, 15): X = x * (.0215 + i * .003); Y = c[1] + dy - .006 * abs(x) ** 2 * (i > 0) - .004 * abs(x); dd, j = t.query([X, Y], 4); pos.append([X, Y, Q[j, 2].mean() + (.009 if i in (1, 2) else .002) * (1 - abs(x) ** 6) + .0006 * (int(x * 14) % 2)])
    return np.array(pos)
i = np.arange(3)[:, None] * 15 + np.arange(14); a = i.ravel(); t = np.concatenate([np.c_[a, a + 15, a + 1], np.c_[a + 1, a + 15, a + 16]]); add('must', t, {k: must(k) for k in VAR}, hatW(60), {k: np.c_[np.ones((60, 3)), np.zeros(60)] for k in VAR})
# ---- zacienienie (AO) liczone promieniami na typowym zestawie, osobno mężczyzna i kobieta
rng = np.random.default_rng(1)
def ao(k, occ, names, rays=48, R=.35):
    P, T, o = [], [], 0
    for n in occ: P.append(PARTS[n]['pos'][k]); T.append(PARTS[n]['T'] + o); o += len(P[-1])
    m = trimesh.Trimesh(np.concatenate(P), np.concatenate(T), process=False); from trimesh.ray.ray_pyembree import RayMeshIntersector as RI; ri = RI(m)
    for n in names:
        p = PARTS[n]['pos'][k]; nr = normals(p, PARTS[n]['T']); d = rng.normal(size=(rays, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; acc = np.zeros(len(p))
        for v in d:
            s = np.sign(nr @ v); s[s == 0] = 1; dv = v[None] * s[:, None]; q = p + nr * .004 + dv * .002; loc, ir, _ = ri.intersects_location(q, dv, multiple_hits=False); far = np.linalg.norm(loc - q[ir], axis=1); h = np.zeros(len(p)); h[ir] = np.clip(1 - far / R, 0, 1); acc += h
        a_ = 1 - .82 * np.clip(acc / rays * 1.25, 0, 1); PARTS[n].setdefault('ao', {})[k] = np.maximum(a_, .72 if n in ('shirt', 'tie', 'knot', 'shirtC', 'lapelR', 'lapelL', 'pocketR', 'pocketL', 'handR', 'handL', 'fistR', 'fistL', 'must') else .22)
man = ['head', 'eyes', 'handR', 'handL', 'trousers', 'top', 'coatL', 'belt', 'shirt', 'tie', 'lapelR', 'lapelL', 'collar', 'shirtC', 'shoeR', 'shoeL', 'hairM']; wom = ['head', 'eyes', 'handR', 'handL', 'legs', 'top', 'dress', 'belt', 'dressC', 'heelR', 'heelL', 'hairW']
for k in VAR: ao(k, man if k[0] == 'm' else wom, list(PARTS))
if __name__ == '__main__':
    KV = list(VAR); head, buf = {'bones': BN, 'var': KV, 'face': len(FACED), 'parts': {}, 'joints': {k: P0[k][1].round(5).ravel().tolist() for k in KV}}, []; off = 0
    def put(a):
        global off; b = a.tobytes(); b += b'\0' * (-len(b) % 4); buf.append(b); o = off; off += len(b); return o
    for n, q in PARTS.items():
        nv = len(q['pos']['m']); T = q['T'].astype('<u2'); w4 = clamp4(q['W'] + 1e-12); ix = np.argsort(-w4, 1)[:, :4]; wv = np.take_along_axis(w4, ix, 1); wv = np.round(wv / wv.sum(1, keepdims=True) * 255); wv[:, 0] += 255 - wv.sum(1)
        g = {'n': nv, 't': len(T), 'T': put(T), 'si': put(ix.astype('u1')), 'sw': put(wv.astype('u1')), 'p': {}, 'c': {}}
        for k in KV:
            only = {'hairW': 'w', 'bob': 'w', 'dress': 'w', 'heelR': 'w', 'heelL': 'w', 'stilts': 'w', 'dressC': 'w', 'legs': 'w', 'must': 'm', 'mo': 'm', 'bandM': 'm', 'visorM': 'm', 'badge': 'm', 'hairM': 'm', 'tie': 'm', 'knot': 'm'}.get(n)
            if only and k[0] != only: continue
            c = q['col'][k].copy(); c[:, :3] *= q['ao'][k][:, None] if n != 'eyes' else 1; g['p'][k] = put(np.round(q['pos'][k] * 16000).astype('<i2')); g['c'][k] = put(np.c_[np.clip(c[:, :3] * 80, 0, 255), np.clip(c[:, 3] * 127 + 127, 0, 255)].round().astype('u1'))
        head['parts'][n] = g
    head['faceO'] = [put(np.round(d * 60000).clip(-32767, 32767).astype('<i2')) for d in FACED]
    h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 4); open(OUT, 'wb').write(len(h).to_bytes(4, 'little') + h + b''.join(buf)); print({n: (len(q['pos']['m']), len(q['T'])) for n, q in PARTS.items()}); print('bajtów', off)
