from playwright.sync_api import sync_playwright
import os;os.makedirs('shots',exist_ok=True);O='shots/'
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
  for n,vp,m,c in(('A',(1280,720),2,(6,7)),('B',(720,800),2,(3,2)),('C',(390,844),1,(2,)),('D',(1280,720),1,(5,)),('E',(390,844),2,(7,6)),('F',(844,390),2,(0,3)),('G',(1000,900),1,(4,))):
    err=[];bad=0;st=0;over=set();pg=b.new_page(viewport={'width':vp[0],'height':vp[1]});pg.set_default_timeout(15000);pg.on('pageerror',lambda e:err.append(str(e)));pg.goto('file://'+os.path.abspath('index.html'))
    pg.locator('#title .pl').nth(m-1).click();pg.wait_for_timeout(600);cnt=pg.locator('.card').count();pg.screenshot(path=O+n+'_1.png')
    for i in c:pg.locator('.card').nth(i).click()
    pg.locator('#rand').click();pg.wait_for_timeout(1300);pg.locator('#go').click();pg.wait_for_timeout(600);pg.locator('#speed').click()
    for i in range(12000):
      if pg.get_by_text('다시 하기').is_visible():break
      if pg.locator('.pl.go.big').is_visible():
        pg.wait_for_timeout(300);bad+=pg.evaluate("[...document.querySelectorAll('.mon .sp')].filter(e=>{const t=getComputedStyle(e).transform;return t!=='none'&&t!=='matrix(1, 0, 0, 1, 0, 0)'}).length")
        if st==0:
          pg.screenshot(path=O+n+'_2.png');pg.get_by_text('포켓몬',exact=True).click();pg.wait_for_timeout(80);pg.screenshot(path=O+n+'_3.png');pg.locator('.row').nth(3).click();pg.wait_for_timeout(80);pg.screenshot(path=O+n+'_4.png');pg.locator('#undo').click();pg.locator('#undo').click()
        pg.locator('.pl.go.big').click();pg.wait_for_timeout(60)
        if st in(0,3):pg.wait_for_timeout(300);pg.screenshot(path=O+f'{n}_5{st}.png')
        for t in pg.evaluate("[...document.querySelectorAll('.nothing')].filter(e=>{const c=[...e.children];return c.length>1&&c[0].getBoundingClientRect().left+(()=>{const r=document.createRange();r.selectNodeContents(c[0]);return r.getBoundingClientRect().width})()>c[c.length-1].getBoundingClientRect().left+1}).map(e=>e.textContent)"):over.add(t)
        q=pg.locator('.mv:not([aria-disabled=true])');
        if q.count():q.nth((st*3+1)%q.count()).click()
        st+=1
        if pg.locator('.aim').count():pg.locator('.aim').first.click()
      elif pg.locator('.row').count():
        q=pg.locator('.row[aria-disabled=false]')
        if q.count():q.first.click()
      else:
        if pg.evaluate("document.querySelector('#line p').scrollHeight>42"):over.add(pg.locator('#line p').inner_text())
        pg.evaluate("document.querySelector('#battle').click()")
      pg.wait_for_timeout(12)
    print(n,vp,m,'카드',cnt,'턴',st,'끝',pg.get_by_text('다시 하기').is_visible(),'어긋남',bad,'겹침',over,'오류',err,flush=True);pg.close()
