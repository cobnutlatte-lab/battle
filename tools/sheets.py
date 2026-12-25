# 스프라이트 한 벌 = 파일 하나: assets/sprites/<키>.png 192x96, 왼쪽 앞모습·오른쪽 뒷모습. 게임 파일 수 한도(512개) 때문에 2026-12에 합침.
# 원본(front/·back/ 96x96)에서 만듦. 실행: python3 tools/sheets.py <원본 front·back 폴더가 든 곳> <출력 폴더>
import sys,os
from PIL import Image
src,out=sys.argv[1],sys.argv[2]; os.makedirs(out,exist_ok=True)
for f in sorted(os.listdir(os.path.join(src,'front'))):
    a=Image.open(os.path.join(src,'front',f)).convert('RGBA'); b=Image.open(os.path.join(src,'back',f)).convert('RGBA')
    s=Image.new('RGBA',(192,96),(0,0,0,0)); s.paste(a,(0,0)); s.paste(b,(96,0)); s.save(os.path.join(out,f))
print('ok')
