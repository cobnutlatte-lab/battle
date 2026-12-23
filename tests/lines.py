from playwright.sync_api import sync_playwright
from PIL import Image
O='/home/claude/work/li_'
SET="""TRAINERS.forEach(t=>t.lines={vs:'이 자리에서 결판을 내자, 물러서지 말고 덤벼 봐!',last:'아직 끝나지 않았어. 마지막까지 지켜봐 줘.',win:'좋은 승부였어. 다음에도 부탁할게.',lose:'졌네. 다음에는 절대로 지지 않을 거야.'})"""
with sync_playwright() as p:
  b=p.chromium.launch();S=[]
  for n,vp in(('w',(1280,720)),('l',(844,390)),('p',(390,844)),('q',(720,800))):
    for m in(0,1):
      er=[];g=b.new_page(viewport={'width':vp[0],'height':vp[1]});g.on('pageerror',lambda e:er.append(str(e)));g.goto('http://localhost:8148/index.html');g.evaluate(SET+";TRAINERS.forEach(t=>{t.party.splice(2);t.hidden=['과감']})");g.locator('#title .pl').nth(m).click();g.wait_for_timeout(700)
      g.locator('.card').nth(0).click()
      if m:g.locator('.card').nth(2).click()
      g.locator('#rand').click();g.wait_for_timeout(1300);foe=g.evaluate("[...document.querySelectorAll('.card')].filter(c=>c.dataset.s==='foe').map(c=>c.innerText.replace(/\\n/g,' '))");g.locator('#go').click();g.wait_for_timeout(1700);f=f'{O}{n}{m}.png';g.screenshot(path=f);S.append((f,vp));cut=0
      g.locator('#speed').click(force=True)
      for i in range(4000):
        if g.get_by_text('다시 하기').is_visible():break
        if not cut and g.locator('.cut').count():g.wait_for_timeout(250);f=f'{O}{n}{m}c.png';g.screenshot(path=f);S.append((f,vp));cut=1
        if g.locator('.pl.go.big').is_visible():
          g.locator('.pl.go.big').click();q=g.locator('.mv:not([aria-disabled=true])');q.nth(i%q.count()).click()
          if g.locator('.aim').count():g.locator('.aim').first.click()
        elif g.locator('.row').count():g.locator('.row[aria-disabled=false]').first.click()
        else:g.evaluate("document.querySelector('#battle').click()")
        g.wait_for_timeout(15)
      g.wait_for_timeout(400);f=f'{O}{n}{m}e.png';g.screenshot(path=f);S.append((f,vp));print(n,m,foe,er,flush=True);g.close()
  L=[x for x in S if x[1][0]>x[1][1]];P=[x for x in S if x[1][0]<=x[1][1]]
  A=Image.new('RGB',(1500,280*(-(-len(L)//3))));
  for i,(f,_) in enumerate(L):x=Image.open(f).convert('RGB');x.thumbnail((496,280));A.paste(x,(i%3*500,i//3*280))
  A.save(O+'L.png');A=Image.new('RGB',(1680,600*(-(-len(P)//6))))
  for i,(f,_) in enumerate(P):x=Image.open(f).convert('RGB');x.thumbnail((276,596));A.paste(x,(i%6*280,i//6*600))
  A.save(O+'P.png');b.close()
