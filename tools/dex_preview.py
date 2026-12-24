# 도감 미리보기: 뱃지를 전부 얻고 모든 상대를 만난 기록을 브라우저에 잠깐 넣어서 도감 화면을 찍음(게임 기록은 건드리지 않는 새 브라우저에서 찍음)
# 쓰는 법: 게임 폴더에서 python3 -m http.server 8148 을 켜 둔 뒤  python3 tools/dex_preview.py [저장할 폴더]
# 새 뱃지·히든을 넣은 뒤 도감이 어떻게 보이는지 확인할 때 씀. 넓은 화면(1280×720)과 세로 화면(390×844)에서 전적 탭·뱃지 탭을 각각 저장함
import sys,json
from playwright.sync_api import sync_playwright
out=(sys.argv[1] if len(sys.argv)>1 else '.').rstrip('/')
JS="""() => { const me = {}, met = {}, badge = {}; const ids = TRAINERS.map(t => t.id);
  TRAINERS.filter(t => !t.secret).forEach((t,i) => { const vs = {}; ids.forEach((o,j) => { if (o!==t.id) vs[o] = {w:(i+j)%4+1, l:(i*j)%3, d:0}; });
    me[t.id] = {1:{w:5+i%7,l:3+i%4,d:0}, 2:{w:4+i%5,l:2+i%6,d:i%2}, vs}; });
  ids.forEach(id => met[id] = 1);
  BADGES.forEach((b,i) => badge[b.id] = {at: Date.now()-i*86400000, by: TRAINERS.find(t => !t.secret).id, mate: ''});
  localStorage.setItem('duel-rec', JSON.stringify({me, met, badge})); }"""
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
  for n,vp in (('wide',(1280,720)),('tall',(390,844))):
    pg=b.new_page(viewport={'width':vp[0],'height':vp[1]});pg.goto('http://localhost:8148/index.html');pg.wait_for_timeout(600)
    pg.evaluate(JS);pg.reload();pg.wait_for_timeout(800)
    pg.locator('#title .pl',has_text='도감').first.click();pg.wait_for_timeout(1200)
    pg.screenshot(path=f'{out}/dex_rec_{n}.png');pg.locator('#dextabs >> text=뱃지').first.click();pg.wait_for_timeout(900)
    pg.screenshot(path=f'{out}/dex_badge_{n}.png');print('저장',f'{out}/dex_rec_{n}.png',f'{out}/dex_badge_{n}.png')
  b.close()
