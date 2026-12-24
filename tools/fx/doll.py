# 오수환·오유영 등장 장면: 어둠 속 탁자 위 인형의 집(3/4 시점). 앞판이 왼쪽 경첩을 축으로 앞으로 열리며 1층 거실과 계단 없는 2층이 드러남
# 192×108 도트, 빛은 왼쪽 위 조명. 띠 그림(doll_fx.png)과 프레임 정보(doll_fx.json)를 저장
import math,sys,json
sys.path.insert(0,'.')
from common import *
W,Hh=192,108
CREAM=ramp('#5a4a3a','#8a7458','#b89c78','#d8c098','#efdcb4','#fbf0d6')
RED=ramp('#2a0e0c','#4a1612','#6e2218','#923022','#b8463a','#d86a52')
PLUM=ramp('#1a1222','#2a1e36','#3c2c4c','#52406a','#6c5888')
GRN=ramp('#14261a','#22402a','#33603a','#4e8a48')
YEL=ramp('#7a5a10','#c89a1a','#f2cc30','#fff07a')
TAB=ramp('#0e0806','#1c100a','#2a1a10','#3a2616','#4e3420')
FX,FY,FW,FH=70,42,54,46           # 앞면(바깥) 왼쪽 위, 폭, 높이
DX,DY=16,-9                       # 깊이 방향(오른쪽 위로)
B=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]

def table():
    c=C(W,Hh,H('#06040a'))
    for y in range(Hh):
        for x in range(W):
            if y>=78:
                g=(x//14+y*3)%5; k=3 if y<81 else 2
                col=TAB[k] if g else TAB[k-1]
                if y==78: col=TAB[4]
                c.put(x,y,col)
    # 위에서 떨어지는 조명(원뿔) + 탁자 위 빛 웅덩이
    px=c.px
    for y in range(Hh):
        for x in range(W):
            r,g,b,a=px[x,y]
            if y>=78: d=math.hypot((x-100)/62,(y-88)/14)
            else: d=abs(x-100)/(20+y*.5)+.25
            lit=max(0,1-d)
            if lit*16>B[y%4][x%4]*.6: px[x,y]=(min(255,r+int(40*lit)),min(255,g+int(28*lit)),min(255,b+int(14*lit)),255)
    return c

def exterior_tex():
    # 앞판 바깥면 텍스처(FW×FH): 크림색 판자 벽, 창 넷, 초록 문, 창 아래 개나리 화분
    t=C(FW,FH)
    for y in range(FH):
        for x in range(FW):
            col=CREAM[4] if y%4 else CREAM[3]
            if y%4==1: col=CREAM[5]
            t.put(x,y,col)
    for y in (21,22,23): 
        for x in range(FW): t.put(x,y,CREAM[2] if y!=21 else CREAM[5])   # 층 사이 띠
    for (wx,wy) in ((7,5),(35,5),(7,28),(35,28)):
        if wy==28 and 20<wx<34: continue
        for y in range(wy,wy+11):
            for x in range(wx,wx+12):
                edge=x in(wx,wx+11) or y in(wy,wy+10)
                col=CREAM[5] if edge else YEL[2] if (y-wy)<5 else YEL[1]
                if not edge and (x==wx+6 or y==wy+5): col=CREAM[5]
                if not edge and x==wx+1 and y<wy+5: col=YEL[3]
                t.put(x,y,col)
        for x in range(wx-1,wx+13): t.put(x,wy+11,CREAM[1])   # 창턱 그림자
        if wy==5:
            for x in range(wx,wx+12): t.put(x,wy+12,RED[2])        # 화분
            for x in range(wx,wx+12,2): t.put(x,wy+11,YEL[2 if x%4 else 3])
    # 문
    for y in range(29,FH):
        for x in range(22,32):
            col=GRN[2] if x<30 else GRN[1]
            if x==22 or y==29: col=CREAM[5]
            if x==30 and y==38: col=YEL[3]
            t.put(x,y,col)
    for y in range(FH):
        t.put(0,y,CREAM[5]); t.put(FW-1,y,CREAM[1])
    return t

def interior(c):
    # 집 안: 뒷벽(앞면을 깊이만큼 민 자리), 왼쪽 안벽, 바닥들
    bx,by=FX+DX,FY+DY
    mid=FY+22
    # 뒷벽 1층: 따뜻한 벽지 + 소파 + 액자 + 스탠드 불빛 / 2층: 짙은 보라 벽지 + 작은 문 셋(문틈 불빛)
    for y in range(by,by+FH):
        for x in range(bx,bx+FW):
            if y<by+23:
                col=PLUM[2] if (x//3)%2 else PLUM[3]
            else:
                col=CREAM[3] if (x//3)%2 else CREAM[4]
            c.put(x,y,col)
    for i in range(3):   # 2층 작은 방문들
        x0=bx+7+i*16
        for y in range(by+6,by+21):
            for x in range(x0,x0+8):
                col=PLUM[1] if x<x0+7 else PLUM[0]
                if y==by+6 or x==x0: col=PLUM[4]
                c.put(x,y,col)
        for x in range(x0+1,x0+7): c.put(x,by+21,YEL[3])   # 문틈으로 새는 빛
        c.put(x0+6,by+14,YEL[2])
    for y in range(by+33,by+40):   # 소파
        for x in range(bx+8,bx+30):
            c.put(x,y,RED[3] if y<by+35 else RED[2])
    for y in range(by+27,by+33):   # 액자(사진)
        for x in range(bx+14,bx+22): c.put(x,y,GOLD[3] if x in(bx+14,bx+21) or y in(by+27,by+32) else CREAM[5])
    for y in range(by+28,by+45): c.put(bx+31,y,STEEL[2])   # 스탠드
    for y in range(by+25,by+29):
        for x in range(bx+28,bx+35): c.put(x,y,YEL[3] if y<by+27 else YEL[2])
    # 바닥(1층·2층) 윗면: 앞 모서리에서 뒤 모서리까지 평행사변형
    for (yf,colA,colB) in ((FY+FH,TAB[4],TAB[3]),(mid+1,PLUM[1],PLUM[0])):
        for s in range(0,17):
            f=s/16; ox=FX+DX*f; oy=yf+DY*f
            for x in range(FW):
                c.put(ox+x,oy,colA if (x+s)%6 else colB)
    # 1층 바닥 깔개
    for s in range(3,12):
        f=s/16
        for x in range(14,40): c.put(FX+DX*f+x,FY+FH+DY*f,RED[2] if (x+s)%4 else RED[1])
    # 왼쪽 안벽(앞 왼쪽 모서리 ~ 뒤 왼쪽 모서리)
    for s in range(0,17):
        f=s/16
        for y in range(FH):
            yy=FY+DY*f+y
            col=(PLUM[1] if y<23 else CREAM[2]) if s%3 else (PLUM[0] if y<23 else CREAM[1])
            c.put(FX+DX*f,yy,col)
    # 2층 바닥 두께(앞 모서리)
    for x in range(FW): c.put(FX+x,mid+1,CREAM[1]); c.put(FX+x,mid+2,CREAM[0])

def shell(c):
    # 오른쪽 옆벽(그늘 쪽), 지붕, 굴뚝, 바닥 받침
    for s in range(0,17):
        f=s/16; x=FX+FW+DX*f
        for y in range(FH):
            yy=FY+DY*f+y
            col=CREAM[2] if y%4 else CREAM[1]
            if 8<=y<16 and 5<=s<=11: col=YEL[1] if s not in(5,11) and y not in(8,15) else CREAM[4]
            c.put(x,yy,col)
    # 지붕: 앞쪽 경사면(빛 받는 면)과 오른쪽 박공
    rh=16
    for i in range(0,rh+1):
        f=i/rh
        y0=FY-1-int(rh*f*.9)
        ox=FX-4+int(DX*.5*f); 
        for x in range(ox,ox+FW+8):
            row=(rh-i)
            col=RED[4] if row%3 else RED[2]
            if (x+row*2)%7==0 and row%3: col=RED[3]
            if i==rh: col=RED[5]
            c.put(x,y0+int(DY*.5*f),col)
    # 박공(오른쪽 세모)
    ax,ay=FX+FW+4+DX*.5,FY-1-rh*.9+DY*.5
    for s in range(0,17):
        f=s/16; bx=FX+FW+4+DX*f; byy=FY-1+DY*f
        top=ay+abs(f-.5)/.5*(byy-ay-(DY*(f-.5)))*0
        # 박공 면: 바닥선(byy)에서 꼭대기선까지
        peak=ay+(byy-ay)*(abs(f-.5)/.5) if True else 0
        for y in range(int(peak),int(byy)+1): c.put(bx-4,y,CREAM[1] if (y+s)%4 else CREAM[0])
    # 굴뚝
    for y in range(int(ay)-6,int(ay)+6):
        for x in range(FX+12,FX+18): c.put(x,y,RED[1] if x>FX+15 else RED[3])
    # 받침
    for x in range(FX-3,FX+FW+DX+3):
        for y in range(FY+FH,FY+FH+3): c.put(x,y,TAB[1] if y>FY+FH else TAB[2])

def panel(c,tex,th):
    # 앞판: 왼쪽 모서리(경첩)를 축으로 앞으로 돌아 열림. th=0 닫힘. 90° 넘으면 안쪽 면(나무)이 보임
    s,co=math.sin(th),math.cos(th)
    fx=FX+FW*co-FW*s*.57; fy=FW*s*.32
    if abs(fx-FX)<1: 
        for y in range(FH): c.put(FX,FY+y,CREAM[1])
        return
    n=int(abs(fx-FX))
    inner=co<0
    for i in range(n+1):
        u=i/n; x=FX+(fx-FX)*u if not inner else FX+(fx-FX)*u
        top=FY+fy*u
        for y in range(FH):
            if inner:   # 앞판 안쪽 면: 방 안과 같은 벽지(위층 보라, 아래층 크림)
                col=(PLUM[2] if (int(u*FW)//3)%2 else PLUM[3]) if y<23 else (CREAM[2] if (int(u*FW)//3)%2 else CREAM[3])
                if y in(22,23): col=CREAM[1]
                if i==0 or i==n or y in(0,FH-1): col=TAB[2]
            else:
                col=tex.get(min(FW-1,int(u*FW)),y)
                k=1-.45*s
                col=(int(col[0]*k),int(col[1]*k),int(col[2]*k),255)
            c.put(x,top+y,col)

def pot(c):
    # 집 왼쪽 탁자 위 개나리 화분(우리집 정원의 개나리)
    for y in range(80,88):
        for x in range(46+(y-80)//3,58-(y-80)//3): c.put(x,y,RED[3] if x<52 else RED[2])
    for i,(x,y) in enumerate(((52,79),(49,74),(55,73),(46,70),(58,69),(51,67),(44,65),(60,64),(53,62),(48,61))):
        c.line([(52,80),(x,y)],TAB[4])
        for dx,dy in ((0,0),(1,0),(0,1),(-1,0),(0,-1)):
            c.put(x+dx,y+dy,YEL[3] if (dx+dy+i)%2 else YEL[2])
def frame(th, flick=0):
    c=table(); h=C(W,Hh)
    interior(h); shell(h); pot(h); panel(h,TEX,th)
    if flick:
        for y in range(FY+DY+25,FY+DY+29):
            for x in range(FX+DX+28,FX+DX+35): h.put(x,y,YEL[3])
    h.outline()
    c.im.alpha_composite(h.im); return c.im
TEX=exterior_tex()
frames=[]; marks={}
for i in range(4): frames.append(frame(0))
marks['open']=len(frames)
for j in range(1,15):
    t=j/14; e=t*t*(3-2*t); frames.append(frame(math.radians(104)*e))
marks['hold']=len(frames)
for j in range(4): frames.append(frame(math.radians(104),flick=j%2))
strip=Image.new('RGBA',(W*len(frames),Hh))
for i,f in enumerate(frames): strip.paste(f,(i*W,0))
strip.save('doll_fx.png'); json.dump({'n':len(frames),'w':W,'h':Hh,**marks},open('doll_fx.json','w'))
sheet=Image.new('RGBA',(W*4,Hh*2))
for n,i in enumerate((0,6,9,12,14,17,19,21)):
    sheet.paste(frames[min(i,len(frames)-1)],((n%4)*W,(n//4)*Hh))
sheet.resize((W*8,Hh*4),Image.NEAREST).save('doll_sheet.png'); print(len(frames),marks)
