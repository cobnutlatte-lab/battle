# 픽셀아트 그리기 도구: 낮은 해상도(1칸=도트 1개)에서 안티에일리어싱 없이 그림
from PIL import Image, ImageDraw, ImageFont
def H(s): s=s.lstrip('#'); return tuple(int(s[i:i+2],16) for i in (0,2,4))+(255,)
def ramp(*c): return [H(x) for x in c]
OUT=H('#1a1424')
GOLD=ramp('#4e2f10','#7a4c16','#a8701f','#d69a32','#f2c75a','#fff0b0')
STEEL=ramp('#14161e','#262b38','#3c4456','#5a6478','#808ca0','#aeb9c8','#dfe6ee','#ffffff')
WOOD=ramp('#1c0e0c','#341814','#4e221a','#6a2e20','#86402a','#a45a38')
class C:
    def __init__(s,w,h,bg=(0,0,0,0)): s.im=Image.new('RGBA',(w,h),bg); s.px=s.im.load(); s.w=w; s.h=h
    def put(s,x,y,c):
        x=int(x); y=int(y)
        if 0<=x<s.w and 0<=y<s.h and c is not None: s.px[x,y]=c
    def get(s,x,y): return s.px[int(x),int(y)] if 0<=x<s.w and 0<=y<s.h else None
    def rect(s,x0,y0,x1,y1,c):
        for y in range(int(y0),int(y1)):
            for x in range(int(x0),int(x1)): s.put(x,y,c)
    def poly(s,pts,c): ImageDraw.Draw(s.im).polygon([(round(x),round(y)) for x,y in pts],fill=c)
    def line(s,pts,c): ImageDraw.Draw(s.im).line([(round(x),round(y)) for x,y in pts],fill=c,width=1)
    def outline(s,c=OUT,alpha_only=True):
        # 불투명한 덩어리 바깥쪽 1칸에 외곽선
        src=s.im.copy(); p=src.load()
        for y in range(s.h):
            for x in range(s.w):
                if p[x,y][3]==0 and any(0<=x+dx<s.w and 0<=y+dy<s.h and p[x+dx,y+dy][3]>0 for dx,dy in((1,0),(-1,0),(0,1),(0,-1))): s.px[x,y]=c
def glyph(ch,size,font='/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc',thr=120):
    f=ImageFont.truetype(font,size*8,index=2)
    im=Image.new('L',(size*10,size*10),0); ImageDraw.Draw(im).text((size,size),ch,font=f,fill=255)
    im=im.crop(im.getbbox()).resize((size,size),Image.BOX)
    return [[im.getpixel((x,y))>thr for x in range(size)] for y in range(size)]
