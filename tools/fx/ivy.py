# 히든 이비 등장 장면: 창고 쌍여닫이 문에 걸린 중국식 가로 자물쇠. 금속 다이얼 넷이 '順流流轉'에 맞춰지면 고리가 풀리고 자물쇠가 떨어진 뒤 문이 안쪽으로 열림
# 192×108 도트 그림을 프레임마다 그려 가로 띠(ivy_fx.png)로 저장. 빛은 왼쪽 위, 1칸 외곽선, 금속은 밝고 어두운 띠를 번갈아(반사)
import math,sys,json
sys.path.insert(0,'.')
from common import *
W,Hh=192,108
TARGET='順流流轉'
ROLL=['金','門','庫','鎖','開','關','藏','守']   # 돌아가는 동안 지나가는 글자(창고·자물쇠와 관련된 글자)
G={ch:glyph(ch,12,thr=125) for ch in set(TARGET+''.join(ROLL))}

def ring(c,part):
    # 문고리: 받침에서 늘어진 둥근 쇠고리. part='all'|'front'(아래쪽 앞 반원만)
    for cx in (81,113):
        for a in range(0,360,4):
            if part=='front' and not (20<a<160): continue
            for rr in (5.5,6.5):
                x=cx+rr*math.cos(math.radians(a)); y=41+rr*math.sin(math.radians(a))
                lit=math.cos(math.radians(a-225))
                c.put(x,y,STEEL[5] if lit>.6 else STEEL[3] if lit>-.2 else STEEL[1])
def door_base():
    c=C(W,Hh,H('#0c0808'))
    # 문틀(위 들보와 양 기둥)
    for y in range(0,9):
        for x in range(W): c.put(x,y,WOOD[1] if y<7 else WOOD[0])
    for x in list(range(0,14))+list(range(178,W)):
        for y in range(9,Hh): c.put(x,y,WOOD[1] if (x%14)<11 else WOOD[0])
    for leaf,(x0,x1) in enumerate(((14,96),(96,178))):
        for x in range(x0,x1):
            k=(x-x0)%9
            for y in range(9,Hh):
                g=(x*7+y*13)%23
                col=WOOD[3]
                if k==0: col=WOOD[1]                       # 널빤지 이음매
                elif k==1: col=WOOD[4]                     # 이음매 옆 밝은 모서리(왼쪽 위 빛)
                elif k>=7: col=WOOD[2]                     # 널 오른쪽 그늘
                if g==0 and k not in(0,1): col=WOOD[2]     # 나뭇결
                c.put(x,y,col)
        # 쇠띠 두 줄과 징
        for yb in (22,90):
            for x in range(x0+1,x1-1):
                for y in range(yb,yb+5): c.put(x,y,STEEL[2] if y==yb else STEEL[1] if y==yb+4 else STEEL[3] if y==yb+1 else STEEL[2])
            for x in range(x0+5,x1-3,10):
                c.put(x,yb+1,STEEL[6]); c.put(x+1,yb+1,STEEL[4]); c.put(x,yb+2,STEEL[4]); c.put(x+1,yb+2,STEEL[1])
        # 문 가운데 쪽 테두리 그늘
        for y in range(9,Hh): c.put(x1-1 if leaf==0 else x0,y,WOOD[0])
    # 문고리 받침(고리는 ring()으로 따로 그림: 자물쇠 고리가 고리 사이를 꿰는 것처럼 앞뒤를 나눠 그리기 위해)
    for cx in (81,113): c.rect(cx-3,30,cx+3,35,STEEL[2]); c.rect(cx-3,30,cx+3,31,STEEL[4]); c.put(cx-2,32,STEEL[6])
    ring(c,'all')
    # 위쪽 등불이 비추는 빛과 가장자리 어둠(디더)
    B=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]
    px=c.px
    for y in range(Hh):
        for x in range(W):
            d=math.hypot((x-96)/110,(y-40)/80)
            r,g,b,a=px[x,y]
            if d>.75 and (d-.75)*40>B[y%4][x%4]: px[x,y]=(r//2,g//2,b//2,255)
            if d>1.0 and (d-1.0)*40>B[y%4][x%4]: px[x,y]=(r//4,g//4,b//4,255)
    return c

def lock_layer(rolls, shk=0, flash=-1, spark=0):
    """rolls: 다이얼마다 글자 띠 위치(float). shk: 고리가 올라간 칸 수. flash: 막 맞춰진 다이얼 번호"""
    c=C(W,Hh)
    bx0,bx1,by0,by1=62,130,48,70
    # 고리(강철 U자): 문고리 둘을 꿰고 몸통 위로
    sy=by0-shk
    for x in range(77,118):
        for y in range(sy-18,sy):
            inside=(83<=x<111 and y>=sy-12)
            if inside: continue
            if (x<83 or x>=111) or y<sy-12:
                t=(x-78)/37
                col=STEEL[6] if (x in(78,79) or y==sy-17) else STEEL[4] if x<83 else STEEL[2] if x>=111 else STEEL[4]
                if y==sy-18 or x==77 or x==117: col=STEEL[2]
                c.put(x,y,col)
    # 몸통(황동, 가로로 긴 상자) + 양 끝 마개
    for y in range(by0,by1):
        v=(y-by0)/(by1-by0)
        idx=4 if v<.12 else 3 if v<.45 else 2 if v<.8 else 1
        if .12<=v<.2: idx=5
        for x in range(bx0,bx1): c.put(x,y,GOLD[idx])
    for ex in (bx0-4,bx1):
        for y in range(by0-2,by1+2):
            v=(y-by0+2)/(by1-by0+4)
            idx=4 if v<.15 else 3 if v<.5 else 1 if v>.85 else 2
            for x in range(ex,ex+4): c.put(x,y,GOLD[idx] if x!=ex+3 else GOLD[max(0,idx-1)])
    # 몸통 무늬(눌러 새긴 선)
    for x in range(bx0+1,bx1-1,1):
        if x%3==0: c.put(x,by1-3,GOLD[1])
    # 다이얼 네 개: 강철 원통 링. 몸통보다 위아래로 조금 튀어나옴
    for k in range(4):
        dx=bx0+5+k*15; ww=12
        t=rolls[k]
        for r in range(-9,10):
            y=(by0+by1)//2+r
            ang=math.asin(max(-1,min(1,r/9.6)))
            v=t*14+ang/(math.pi/2)*10      # 원통이라 위아래로 갈수록 글자가 눌려 보임
            ci=math.floor((v+7)/14); ly=(v+7)-ci*14
            rg=STEEL
            base=7-int(abs(r)/9*5)          # 가운데가 밝고 위아래로 어두워짐
            if r==-4 or r==-5: base=7 if abs(r)<6 else base     # 위쪽 반사 띠
            if abs(r)>=8: base=1
            for x in range(dx,dx+ww):
                col=rg[max(1,min(6,base-(1 if x in(dx,dx+ww-1) else 0)))]
                if x==dx: col=rg[max(0,base-3)]
                if x==dx+ww-1: col=rg[max(0,base-2)]
                gl=None
                seq=ROLL+[TARGET[k]]
                ch=seq[ci % len(seq)] if ci>=0 else seq[0]
                gx=x-dx; gy=int(ly)-1
                if 0<=gy<12 and 0<=gx<12 and abs(r)<8:
                    if G[ch][gy][gx]: col=rg[0] if abs(r)<5 else rg[1]
                c.put(x,y,col)
            if r==-9 or r==9:
                for x in range(dx,dx+ww): c.put(x,y,STEEL[0])
        if flash==k:
            cx=dx+ww//2; cy=(by0+by1)//2-10
            for d in range(-3,4): c.put(cx+d,cy,STEEL[7]); c.put(cx,cy+d,STEEL[7])
    # 다이얼 사이 가는 금 테
    for k in range(5):
        x=bx0+3+k*15
        for y in range(by0+1,by1-1): c.put(x,y,GOLD[5] if y<by0+5 else GOLD[2])
    # 반짝임(보석 스타일 십자)
    if spark:
        for (sx,sy2) in ((bx0+2,by0+2),(bx1-6,by0+3)):
            if spark%2: 
                for d in (-2,-1,1,2): c.put(sx+d,sy2,GOLD[5]); c.put(sx,sy2+d,GOLD[5])
                c.put(sx,sy2,STEEL[7])
    c.outline()
    if shk<3: ring(c,'front')   # 고리가 문고리를 꿰고 있음
    return c

def compose(base, lock=None, dy=0, rot=0, open_=0):
    im=base.im.copy()
    if open_>0:
        im=open_doors(base, open_)
    if lock is not None:
        L=lock.im
        if rot: L=L.rotate(rot,resample=Image.NEAREST,center=(96,60))
        im.alpha_composite(L,(0,int(dy)))
    return im

def open_doors(base, th):
    """문짝이 안쪽으로 열림: 경첩(바깥쪽) 기준으로 폭이 줄고, 안쪽 모서리가 멀어지며 낮아짐. 안은 어둡고 바닥에 따뜻한 빛"""
    out=Image.new('RGBA',(W,Hh),(0,0,0,255)); po=out.load(); src=base.im.load()
    # 창고 안: 어둠 + 문 사이로 들어가는 빛줄기
    for y in range(9,Hh):
        for x in range(14,178):
            d=abs(x-96)/82; f=max(0,(y-30)/78)
            v=int(14+30*f*(1-d)*min(1,th*1.6))
            po[x,y]=(v+6,int(v*.75)+4,int(v*.55)+6,255)
    for y in range(Hh):
        for x in range(W):
            if not (14<=x<178 and y>=9): po[x,y]=src[x,y]
    s=math.sin(th); co=math.cos(th)
    for leaf in (0,1):
        hx=14 if leaf==0 else 178; Wl=82
        ex=hx+(Wl*co if leaf==0 else -Wl*co)
        n=int(abs(ex-hx))+1
        for i in range(n):
            u=i/max(1,n-1)                       # 0=경첩, 1=안쪽 모서리
            sx=hx+i if leaf==0 else hx-1-i
            scale=1/(1+.9*s*u)                    # 멀어질수록 작아짐
            top=58-(58-9)*scale; bot=58+(Hh-58)*scale
            su=hx+u*Wl if leaf==0 else hx-1-u*Wl
            dark=1-.55*s*u-.2*s
            for y in range(int(top),min(Hh,int(bot)+1)):
                vy=(y-58)/scale+58
                r,g,b,a=src[int(min(177,max(14,su))),int(min(Hh-1,max(9,vy)))]
                po[int(sx),y]=(int(r*dark),int(g*dark),int(b*dark),255)
            if i==n-1:
                for y in range(int(top),min(Hh,int(bot)+1)): po[int(sx),y]=(10,8,10,255)
    return out

def ease(t): return 1-(1-t)**3
frames=[]; marks={}
base=door_base()
start=[0.0,1.3,2.6,3.9]
rolls=start[:]
for i in range(5): frames.append(compose(base,lock_layer(rolls,spark=i)))
for k in range(4):
    tgt=len(ROLL)+8*len(ROLL)+len(ROLL)  # 몇 바퀴 돌고 목표 글자(띠 끝)에 멈춤
    tgt=len(ROLL)*2  # 띠 길이(ROLL+목표)에서 목표 위치: 두 바퀴째의 마지막 칸
    s0=rolls[k]; s1=(len(ROLL)+1)*2-1
    marks.setdefault('roll',[]).append(len(frames))
    for j in range(1,8):
        rolls[k]=s0+(s1-s0)*ease(j/7); frames.append(compose(base,lock_layer(rolls)))
    marks.setdefault('click',[]).append(len(frames)); frames.append(compose(base,lock_layer(rolls,flash=k)))
marks['pop']=len(frames)
for shk in (2,5,6,6): frames.append(compose(base,lock_layer(rolls,shk=shk,spark=1)))
L=lock_layer(rolls,shk=6)
marks['fall']=len(frames)
for j,(dy,rt) in enumerate(((2,-3),(6,-7),(14,-12),(26,-18),(44,-24),(70,-30),(110,-36))): frames.append(compose(base,L,dy=dy,rot=rt))
marks['open']=len(frames)
for j in range(1,13): frames.append(compose(base,None,open_=math.radians(80)*ease(j/12)))
strip=Image.new('RGBA',(W*len(frames),Hh))
for i,f in enumerate(frames): strip.paste(f,(i*W,0))
strip.save('ivy_fx.png'); json.dump({'n':len(frames),'w':W,'h':Hh,**marks},open('ivy_fx.json','w'))
print(len(frames),marks)
# 확인용 모음
idx=[0,6,13,29,33,35,38,42,46,52,56]
sheet=Image.new('RGBA',(W*4,Hh*3),(255,255,255,255))
for n,i in enumerate(idx[:12]):
    if i<len(frames): sheet.paste(frames[i],((n%4)*W,(n//4)*Hh))
sheet.resize((W*8,Hh*6),Image.NEAREST).save('ivy_sheet.png')
