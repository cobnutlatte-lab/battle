# 히든 짝 셋의 등장 장면 도트 그림(192×108 프레임을 가로로 이은 띠). ivy.py와 같은 도구(common.py)를 씀
#  dal_fx.png    달장난: 무당 방울이 세 번 흔들림 → 점괘 패가 뒤집혀 '大吉' → 달군 낙인 쇠가 내려와 '烙' 자국을 찍고 연기
#  yak_fx.png    약당: 어두운 약방(약장 서랍, 약탕기 김) → 반쪽 돌도장 둘이 양옆에서 들어와 맞물림 → 도장이 들리면 붉은 인장 '契'
#  bridge_fx.png 요도가와 철교: 밤 철교 위로 열차(갈색 차체, 불 켜진 창)가 지나감, 강물에 창빛 반사 → 호외 신문이 빙글 날아와 멈춤
# 프레임 번호는 같은 이름의 .json에 적음(ui.js BOSS_FX가 그 번호를 씀). 쓰는 법: python3 hidden3.py <출력 폴더>
import math, sys, json, random
sys.path.insert(0, '.')
from common import *
from PIL import Image
W, Hh = 192, 108
OUTD = sys.argv[1] if len(sys.argv) > 1 else '.'
BG = (6, 4, 10, 255)
BAY = [[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]
PAPER = ramp('#5a4c38','#8a7a5c','#b8a680','#d8caa4','#efe4c8','#fff8e4')
RED = ramp('#3a0a10','#6a1418','#9a1e22','#c0302c','#e0504a')
EMBER = ramp('#5a1a0a','#a03a10','#e07020','#ffb040','#fff0a0')
SMOKE = ramp('#2a2830','#45424c','#625e68','#86828c')

def vignette(c, cx=96, cy=54, rx=110, ry=70, k=1.0):
    px = c.px
    for y in range(Hh):
        for x in range(W):
            d = math.hypot((x-cx)/rx, (y-cy)/ry)*k
            r, g, b, a = px[x, y]
            if d > .7 and (d-.7)*40 > BAY[y%4][x%4]: px[x, y] = (r//2, g//2, b//2, 255)
            if d > .95 and (d-.95)*40 > BAY[y%4][x%4]: px[x, y] = (r//4, g//4, b//4, 255)
def mix(c1, c2, t): return tuple(int(c1[i]*(1-t)+c2[i]*t) for i in range(3))+(255,)
def ease(t): return 1-(1-t)**3
def paste(dst, layer, dx=0, dy=0):
    t = Image.new('RGBA', dst.size); t.paste(layer, (int(round(dx)), int(round(dy)))); dst.alpha_composite(t)   # 화면 밖으로 나가는 부분은 잘림
def glyph_on(c, ch, size, x0, y0, col, thr=120, mirror=False):
    g = glyph(ch, size, font='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', thr=thr)   # 작은 크기에선 고딕 굵은꼴이 획이 덜 뭉개짐
    for y in range(size):
        for x in range(size):
            if g[y][size-1-x if mirror else x]: c.put(x0+x, y0+y, col)
def save(name, frames, marks):
    strip = Image.new('RGBA', (W*len(frames), Hh))
    for i, f in enumerate(frames): strip.paste(f.convert('RGBA') if not isinstance(f, Image.Image) else f, (i*W, 0))
    strip.save(f'{OUTD}/{name}.png'); json.dump({'n': len(frames), **marks}, open(f'{OUTD}/{name}.json', 'w'))
    print(name, len(frames), marks)

# ───────────── 달장난 ─────────────
def bell_layer(ang, ribbon=0, spark=False):
    c = C(W, Hh)
    # 방울 다발: 위로 갈수록 좁아지는 층(무구 방울). 방울 하나는 6×6 둥근 종, 왼쪽 위가 밝음
    spots = [(94,22),(89,29),(99,29),(84,36),(94,36),(104,36),(87,43),(97,43),(106,43),(80,43)]
    for bx, by in spots:
        for y in range(6):
            w = [2,4,6,6,6,6][y]
            for x in range(bx+3-w//2, bx+3+(w+1)//2):
                t = (x-bx)/6 + y/8
                c.put(x, by+y, GOLD[5] if t < .35 else GOLD[4] if t < .7 else GOLD[3] if t < 1.0 else GOLD[2])
        c.put(bx+1, by+5, GOLD[1]); c.put(bx+2, by+5, GOLD[0]); c.put(bx+3, by+5, GOLD[0]); c.put(bx+4, by+5, GOLD[1])
        c.put(bx+1, by+1, GOLD[5])
    # 손잡이 위 쇠 받침과 나무 자루
    c.rect(89, 49, 103, 52, GOLD[2]); c.rect(89, 49, 103, 50, GOLD[4])
    for y in range(52, 80):
        for x in range(94, 99): c.put(x, y, WOOD[4] if x == 94 else WOOD[3] if x < 97 else WOOD[2])
    c.rect(93, 78, 100, 81, GOLD[3])
    L = c.im.rotate(ang, resample=Image.NEAREST, center=(96, 80))
    # 오방색 천: 자루 끝에 매달려 늘어짐. 흔들림과 반대로 늦게 따라옴(ribbon = 끝이 밀린 칸 수)
    r = C(W, Hh)
    cols = [('#c03a3a','#8a2424'),('#e0b030','#a07a18'),('#3a5ab0','#26387a'),('#e8e0d0','#a8a090'),('#3a8a50','#245a34')]
    for i, (a, b) in enumerate(cols):
        for y in range(80, 104 - (i % 2)*3):
            s = (y-80)/24
            x = 89 + i*3 + round(ribbon*s*s)
            c2 = H(a); c3 = H(b)
            r.put(x, y, c2); r.put(x+1, y, c3)
    r.im.alpha_composite(L)
    o = C(W, Hh); o.im = r.im; o.px = o.im.load(); o.outline()
    if spark:
        for sx, sy in ((72, 24), (118, 30), (110, 14)):
            for d in (-2, -1, 1, 2): o.put(sx+d, sy, GOLD[5]); o.put(sx, sy+d, GOLD[5])
            o.put(sx, sy, (255, 255, 255, 255))
    return o.im

def card(front, w=1.0):
    c = C(36, 58)
    if front:
        for y in range(58):
            for x in range(36):
                v = 4 if (x+y) % 17 else 3
                if x < 2 or y < 2: v = 5
                if x > 33 or y > 55: v = 2
                c.put(x, y, PAPER[v])
        for x in range(4, 32): c.put(x, 4, RED[3]); c.put(x, 53, RED[2])
        for y in range(4, 54): c.put(4, y, RED[3]); c.put(31, y, RED[2])
        glyph_on(c, '大', 18, 9, 9, RED[2]); glyph_on(c, '吉', 18, 9, 30, RED[2])
    else:
        for y in range(58):
            for x in range(36):
                col = RED[1]
                if (x+y) % 6 == 0 or (x-y) % 6 == 0: col = GOLD[1]
                if x < 2 or y < 2 or x > 33 or y > 55: col = GOLD[3] if (x < 2 or y < 2) else GOLD[1]
                c.put(x, y, col)
        for d in range(-3, 4): c.put(18+d, 29, GOLD[4]); c.put(18, 29+d, GOLD[4])
    c.outline()
    im = c.im
    if w < 1:
        nw = max(1, round(36*w)); im = im.resize((nw, 58), Image.NEAREST)
    return im

def dal_base():
    c = C(W, Hh, BG)
    # 어둠 속 희미한 촛불 빛
    for y in range(Hh):
        for x in range(W):
            d = math.hypot((x-96)/70, (y-56)/56)
            if d < 1:
                r, g, b, a = c.px[x, y]
                t = (1-d)*.35
                if t*40 > BAY[y%4][x%4]*.7: c.px[x, y] = mix((r, g, b), (60, 34, 30), t*1.6)
    vignette(c)
    return c.im

def brand_head(glow):
    c = C(30, 44)
    for y in range(0, 14):
        for x in range(13, 17): c.put(x, y, STEEL[2] if x < 15 else STEEL[1])
    for y in range(14, 44):
        for x in range(0, 30):
            edge = x < 3 or x > 26 or y > 40 or y < 17
            c.put(x, y, EMBER[min(4, 2+glow)] if y > 38 else STEEL[4] if (x < 3 or y < 17) else STEEL[1] if edge else STEEL[2])
    c.outline()
    return c.im

def brand_mark(c, heat):
    x0, y0 = 82, 50
    for y in range(30):
        for x in range(30):
            if x < 2 or y < 2 or x > 27 or y > 27:
                c.put(x0+x, y0+y, EMBER[heat] if heat > 0 and (x+y) % 3 else RED[0])
    glyph_on(c, '烙', 22, x0+4, y0+4, EMBER[heat] if heat > 1 else RED[0], thr=100)
    # 탄 자국 둘레(디더)
    for y in range(-3, 33):
        for x in range(-3, 33):
            if (x < 0 or y < 0 or x > 29 or y > 29) and BAY[(y0+y)%4][(x0+x)%4] < 5:
                p = c.get(x0+x, y0+y)
                if p and p[0] > 100: c.put(x0+x, y0+y, mix(p, (60, 30, 20), .45))

def smoke(c, t, ox=97, oy=50):
    random.seed(7)
    for k in range(4):
        ph = (t + k*.25) % 1
        cx = ox + math.sin(ph*6 + k)*5 + (k-1.5)*4; cy = oy - ph*40; rr = 3 + ph*6
        col = SMOKE[3-int(ph*3)]
        for y in range(int(cy-rr), int(cy+rr)+1):
            for x in range(int(cx-rr), int(cx+rr)+1):
                if math.hypot(x-cx, y-cy) <= rr and BAY[y%4][x%4] < (1-ph)*7:
                    p = c.get(x, y)
                    if p: c.put(x, y, mix(p, col, .6))

def build_dal():
    base = dal_base(); F = []; M = {}
    def frame(layers):
        im = base.copy()
        for L, dx, dy in layers: paste(im, L, dx, dy)
        return im
    M['flip'] = len(F)   # 방울 흔들기는 뺌(사용자 요청: 뒷부분만). bell_layer는 남겨 둠
    for w, front in ((1, 0), (.62, 0), (.28, 0), (.06, 0), (.28, 1), (.62, 1), (1, 1)):
        cd = card(front, w); F.append(frame([(cd, 96-cd.width//2, 24)]))
    M['hold'] = len(F)
    F.append(F[-1])
    M['drop'] = len(F)
    full = card(1)
    for y in (-30, -10, 12):
        F.append(frame([(full, 78, 24), (brand_head(0), 82, y)]))
    M['hit'] = len(F)
    im = frame([(full, 78, 24), (brand_head(2), 82, 37)])
    c = C(W, Hh); c.im = im; c.px = im.load()
    for a in range(0, 360, 30):
        for r in range(22, 34, 2):
            c.put(97+r*math.cos(math.radians(a)), 66+r*math.sin(math.radians(a))*.8, EMBER[4])
    F.append(im)
    M['mark'] = len(F)
    for i, heat in enumerate((3, 3, 2, 2, 1, 1)):
        im = frame([(full, 78, 24)]); c = C(W, Hh); c.im = im; c.px = im.load()
        brand_mark(c, heat); smoke(c, i/6); F.append(im)
    save('dal_fx', F, M)

# ───────────── 약당 ─────────────
STONE = ramp('#16241e','#243a30','#36523f','#4c6c54','#688c6c','#90b090')
CLAY = ramp('#20140e','#3a241a','#583a28','#7a5236','#9a6e4a')
def yak_base():
    c = C(W, Hh, BG)
    # 약장: 작은 서랍 8×4, 서랍마다 놋쇠 손잡이와 이름표
    for row in range(4):
        for col in range(8):
            x0 = 10+col*21; y0 = 6+row*17
            for y in range(y0, y0+16):
                for x in range(x0, x0+20):
                    v = WOOD[2]
                    if y == y0 or x == x0: v = WOOD[3]
                    if y == y0+15 or x == x0+19: v = WOOD[0]
                    c.put(x, y, v)
            c.rect(x0+6, y0+3, x0+14, y0+7, PAPER[1]); c.rect(x0+6, y0+3, x0+14, y0+4, PAPER[2])
            c.rect(x0+9, y0+10, x0+11, y0+12, GOLD[3]); c.put(x0+9, y0+10, GOLD[5])
    for y in range(74, Hh):
        for x in range(W): c.put(x, y, WOOD[3] if y == 74 else WOOD[1] if (x+y*3) % 29 else WOOD[0])
    # 약탕기와 밑불
    for y in range(84, 102):
        w = int(14 + 6*math.sin((y-84)/18*math.pi))
        for x in range(96-w, 96+w):
            t = (x-(96-w))/(2*w)
            c.put(x, y, CLAY[4] if t < .2 else CLAY[3] if t < .5 else CLAY[2] if t < .8 else CLAY[1])
    c.rect(86, 81, 106, 84, CLAY[3]); c.rect(93, 78, 99, 81, CLAY[2])
    for x in range(110, 120): c.put(x, 88-(x-110)//3, CLAY[2]); c.put(x, 89-(x-110)//3, CLAY[1])
    for x in range(78, 86): c.put(x, 92, WOOD[3])
    for x in range(84, 108): c.put(x, 102, EMBER[2] if x % 3 else EMBER[3]); c.put(x, 103, EMBER[1])
    vignette(c, cy=60, rx=100, ry=64)
    # 밑불이 약탕기 아래쪽을 비춤
    for y in range(96, 104):
        for x in range(80, 112):
            p = c.get(x, y)
            if p and BAY[y%4][x%4] < 6: c.put(x, y, mix(p, EMBER[2], .25))
    return c.im

def steam(c, t):
    for k in range(3):
        for y in range(18, 78):
            ph = (y/60 + t + k*.33) % 1
            x = 96 + (k-1)*6 + math.sin(y/7 + t*6.28 + k*2)*4
            a = (y-18)/60*(.9 if ph < .7 else .3)
            if a*22 > BAY[y%4][int(x)%4]:
                p = c.get(x, y)
                if p: c.put(x, y, mix(p, (220, 214, 206), .5)); c.put(x+1, y, mix(c.get(x+1, y) or p, (220, 214, 206), .25))

def seal_face():
    c = C(40, 40)
    for y in range(40):
        for x in range(40):
            v = 3 if (x*5+y*3) % 11 else 2
            if x < 2 or y < 2: v = 5
            if x > 37 or y > 37: v = 1
            c.put(x, y, STONE[v])
    for y in range(4, 36):
        for x in range(4, 36): c.put(x, y, STONE[1])
    glyph_on(c, '鶴', 32, 4, 4, STONE[4], thr=105, mirror=True)   # 두루미 학(사용자 지정)
    return c.im
def seam(y): return 20 + (2 if (y//5) % 2 else -2)
def halves():
    f = seal_face(); L = f.copy(); R = f.copy(); pl = L.load(); pr = R.load()
    for y in range(40):
        for x in range(40):
            if x >= seam(y): pl[x, y] = (0, 0, 0, 0)
            else: pr[x, y] = (0, 0, 0, 0)
    out = []
    for im in (L, R):
        c = C(40, 40); c.im = im; c.px = im.load()
        big = C(44, 44); big.im.alpha_composite(im, (2, 2)); big.outline(); out.append(big.im)
    return out
def hanji():
    # 도장을 찍을 한지 한 장: 미색 바탕에 닥나무 섬유 결(짧은 가로 획)과 살짝 들뜬 가장자리
    random.seed(11); c = C(64, 60)
    for y in range(60):
        for x in range(64):
            v = 4
            if (x*13+y*7) % 19 == 0: v = 3
            if x < 1 or y < 1: v = 5
            if x > 62 or y > 58: v = 2
            c.put(x, y, PAPER[v])
    for _ in range(40):
        x = random.randint(2, 58); y = random.randint(2, 57)
        for k in range(random.randint(2, 5)): c.put(x+k, y, PAPER[3])
    for x in range(64):
        if random.random() < .25: c.put(x, 0, (0, 0, 0, 0))
        if random.random() < .25: c.put(x, 59, (0, 0, 0, 0))
    c.outline((10, 8, 12, 255))
    return c.im
def impression():
    # 주문(朱文) 인영: 돌도장에서 튀어나온 글자와 테두리만 인주가 묻어 붉게 찍힘. 종이 결 때문에 군데군데 비고,
    # 인주가 덜 묻은 곳은 옅은 빨강, 많이 묻은 곳은 진한 빨강. 바탕(글자 사이)은 종이 그대로
    random.seed(5); c = C(44, 44); g = glyph('鶴', 34, font='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', thr=105)
    ink = lambda x, y: RED[3] if (x*5+y*3) % 7 else RED[2]
    for y in range(2, 42):
        for x in range(2, 42):
            edge = x < 4 or y < 4 or x > 39 or y > 39
            on = edge or (5 <= x < 39 and 5 <= y < 39 and g[y-5][x-5])
            if not on: continue
            r = random.random()
            if r < .08: continue                       # 종이 결 때문에 인주가 안 묻은 점
            col = ink(x, y)
            if r < .2: col = mix(RED[3], PAPER[4], .45)   # 덜 묻어 옅은 곳
            c.put(x, y, col)
    for y in range(2, 42):                             # 테두리 바깥쪽이 고르지 않게 번지거나 빠짐
        for x in (1, 42):
            if random.random() < .3: c.put(x, y, mix(RED[3], PAPER[4], .5))
    for x in range(2, 42):
        for y in (1, 42):
            if random.random() < .3: c.put(x, y, mix(RED[3], PAPER[4], .5))
    for x, y in ((10, 2), (11, 2), (41, 17), (41, 18), (25, 41), (2, 30)):
        c.put(x, y, (0, 0, 0, 0))
    return c.im

def build_yak():
    F = []; M = {}; sheet = hanji()
    def fr(t, layers):
        im = Image.new('RGBA', (W, Hh)); c = C(W, Hh); c.im = im; c.px = im.load(); paste(im, sheet, 64, 14)   # 도장 밑에 한지
        for L, dx, dy in layers: paste(im, L, dx, dy)
        return im
    Lh, Rh = halves()
    M['slide'] = len(F)
    for j in range(1, 8):
        d = 110*(1-ease(j/7))
        F.append(fr((3+j)/6, [(Lh, 74-d, 22), (Rh, 74+d, 22)]))
    M['join'] = len(F)
    im = fr(.2, [(Lh, 74, 22), (Rh, 74, 22)]); c = C(W, Hh); c.im = im; c.px = im.load()
    for y in range(24, 64):
        c.put(74+2+seam(y-24), y, GOLD[5]); c.put(74+1+seam(y-24), y, GOLD[4])
    for sx, sy in ((96, 18), (96, 68), (70, 44), (122, 44)):
        for d in (-3, -2, -1, 1, 2, 3): c.put(sx+d, sy, GOLD[5]); c.put(sx, sy+d, GOLD[5])
    F.append(im)
    M['press'] = len(F)
    F.append(fr(.35, [(Lh, 74, 23), (Rh, 74, 23)]))
    M['lift'] = len(F)
    imp = impression()
    for j, up in enumerate((4, 14, 30, 56, 90)):
        F.append(fr(.5+j/6, [(imp, 74, 22), (Lh, 74, 22-up), (Rh, 74, 22-up)]))
    M['seal'] = len(F)
    for j in range(3): F.append(fr(j/3, [(imp, 74, 22)]))
    save('yak_fx', F, M)

# ───────────── 요도가와 철교 ─────────────
NIGHT = ramp('#05060c','#090d1a','#0e1526','#152036')
MAROON = ramp('#220a0e','#3e1216','#5e1c20','#7e282a','#9a3a36')
LIT = ramp('#a86a28','#e0a050','#ffd88a','#fff4c8')
def bridge_base():
    c = C(W, Hh, BG)
    for y in range(58):
        for x in range(W):
            v = 3 if y > 50 else 2 if y > 38 else 1 if y > 18 else 0
            if v and (y % 4 == 0) and BAY[y%4][x%4] < 4: v -= 1
            c.put(x, y, NIGHT[v])
    random.seed(3); x = 0
    while x < W:
        w = random.randint(6, 16); h = random.randint(4, 14)
        for yy in range(56-h, 58):
            for xx in range(x, min(W, x+w)): c.put(xx, yy, NIGHT[0])
        for yy in range(56-h+2, 57, 3):
            for xx in range(x+1, min(W, x+w-1), 3):
                if random.random() < .22: c.put(xx, yy, LIT[0])
        x += w
    for y in range(58, Hh):
        for x in range(W):
            v = (9, 16, 26, 255) if (y+int(math.sin(x/9+y)*2)) % 5 else (16, 28, 42, 255)
            c.put(x, y, v)
            p = c.get(x, 57-(y-58)//2)
            if p and p[0] > 150 and y % 2: c.put(x, y, mix(v, p, .5))
    for px0 in (36, 148):
        for y in range(46, 74):
            for x in range(px0, px0+10): c.put(x, y, STEEL[2] if x == px0 else STEEL[1] if x < px0+7 else STEEL[0])
    return c.im
def truss(c):
    for x in range(W):
        for y in (10, 11): c.put(x, y, STEEL[3] if y == 10 else STEEL[2])
        for y in range(42, 47): c.put(x, y, STEEL[3] if y == 42 else STEEL[2] if y < 45 else STEEL[1])
    for k in range(-1, 9):
        x0 = k*24
        c.rect(x0, 11, x0+2, 42, STEEL[2]); c.rect(x0, 11, x0+1, 42, STEEL[3])
        c.line([(x0+2, 12), (x0+12, 41)], STEEL[2]); c.line([(x0+12, 41), (x0+22, 12)], STEEL[2])
        c.line([(x0+3, 12), (x0+13, 41)], STEEL[1]); c.line([(x0+13, 41), (x0+23, 12)], STEEL[1])
def train(c, x0):
    for car in range(4):
        cx = x0 + car*68
        for y in range(20, 41):
            for x in range(cx, cx+64):
                if y < 23: col = STEEL[2] if y == 20 else STEEL[1]
                else: col = MAROON[3] if y < 25 else MAROON[2] if y < 36 else MAROON[1]
                if car == 3 and x > cx+58 and y < 26: continue
                c.put(x, y, col)
        for wx in range(cx+4, cx+60, 9):
            door = (wx-cx) // 9 in (2, 5)
            for y in range(26, 36 if door else 33):
                for x in range(wx, wx+6):
                    c.put(x, y, LIT[3] if y < 28 else LIT[2] if y < 33 else LIT[1])
        c.rect(cx+64, 26, cx+68, 38, MAROON[0])
        if car == 3:
            c.rect(cx+61, 34, cx+64, 37, (255, 255, 240, 255))
            for k in range(1, 30):
                for d in range(-k//6, k//6+1):
                    p = c.get(cx+64+k, 35+d)
                    if p and BAY[(35+d)%4][(cx+k)%4] < 12-k*.35: c.put(cx+64+k, 35+d, mix(p, (255, 250, 220), .5))
        # 강물 반사: 창빛이 아래로 일렁이며 깨짐
        for wx in range(cx+4, cx+60, 9):
            for y in range(70, 100, 2):
                if (wx//9+y//2) % 3 == 0: continue
                for x in range(wx+((y//2) % 3)-1, wx+5):
                    if 0 <= x < W and c.get(x, y) and c.get(x, y)[1] < 80: c.put(x, y, mix(c.get(x, y), LIT[1], .5-(y-70)/80))
def newspaper():
    c = C(112, 78)
    for y in range(78):
        for x in range(112):
            v = 4 if (x+y*2) % 23 else 3
            if x in (55, 56): v = 2
            if x < 1 or y < 1: v = 5
            if x > 110 or y > 76: v = 1
            c.put(x, y, PAPER[v])
    c.rect(80, 6, 104, 52, RED[2]); c.rect(80, 6, 104, 7, RED[3])
    glyph_on(c, '號', 20, 82, 8, PAPER[5]); glyph_on(c, '外', 20, 82, 30, PAPER[5])
    for col in range(8):
        x = 70 - col*7 - (4 if col > 3 else 0)
        if x < 4: break
        for y in range(8, 72):
            if (y % 9) < 7 and not (col < 3 and y > 52): c.put(x, y, PAPER[1]); c.put(x+1, y, PAPER[2])
    for y in range(8, 32):
        for x in range(8, 40):
            c.put(x, y, PAPER[1] if BAY[y%4][x%4] < 6+((x-8)//4) % 4 else PAPER[3])
    for x in range(86, 106): c.put(x, 60, PAPER[1]); c.put(x, 64, PAPER[1]); c.put(x, 68, PAPER[1])
    c.outline()
    return c.im
def build_bridge():
    base = bridge_base(); F = []; M = {}
    def scene(tx=None, dim=0):
        im = base.copy(); c = C(W, Hh); c.im = im; c.px = im.load()
        if tx is not None: train(c, tx)
        truss(c)
        if dim:
            for y in range(Hh):
                for x in range(W):
                    if BAY[y%4][x%4] < dim: r, g, b, a = c.px[x, y]; c.px[x, y] = (r//2, g//2, b//2, 255)
        return im
    np_ = newspaper(); txs = list(range(-280, W+8, 24)); P0 = 6   # 열차 몇 칸째부터 신문이 날아오기 시작하는지
    def paper_at(im, j):
        t = ease(min(1, j/9)); s = .1+.9*t; ang = 720*(1-t)
        p = np_.resize((max(1, round(112*s)), max(1, round(78*s))), Image.NEAREST).rotate(ang, resample=Image.NEAREST, expand=True)
        cx = 168+(96-168)*t; cy = 14+(54-14)*t; paste(im, p, cx-p.width/2, cy-p.height/2)
    F.append(scene()); M['train'] = len(F); M['paper'] = len(F)+P0
    for i, tx in enumerate(txs):
        j = i-P0+1; im = scene(tx, dim=int(8*ease(min(1, max(0, j)/9))))
        if j > 0: paper_at(im, j)
        F.append(im)
    M['end'] = len(F); im = scene(dim=8); paper_at(im, 9); F.append(im)
    save('bridge_fx', F, M)

build_dal(); build_yak(); build_bridge()
