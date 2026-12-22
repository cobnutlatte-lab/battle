from playwright.sync_api import sync_playwright
import time
def run(pg,log):
  err=[];pg.on('pageerror',lambda e:err.append('예외 '+str(e)));pg.on('console',lambda m:err.append('콘솔 '+m.text) if m.type=='error' else None)
  pg.goto('http://localhost:8152/index.html');pg.wait_for_selector('#title .pl');pg.wait_for_timeout(500)
  # 옵션 토글 3개
  for i in range(pg.locator('#title .pl').count()):
    t=pg.locator('#title .pl').nth(i).inner_text()
    if '소리' in t: pg.locator('#title .pl').nth(i).click();pg.wait_for_timeout(100);pg.locator('#title .pl').nth(i).click()
  # 1대1 → 선택 → 탭 전환 → 카드 연타 → 무작위 → 뒤로(Esc) → 다시
  pg.locator('#title .pl').nth(0).click();pg.wait_for_timeout(600)
  tabs=pg.locator('#tabs .bt')
  for i in range(tabs.count()): tabs.nth(i).click();pg.wait_for_timeout(60)
  tabs.nth(0).click()
  c=pg.locator('.card')
  for i in range(6): c.nth(i%3).click();pg.wait_for_timeout(30)
  pg.keyboard.press('Escape');pg.wait_for_timeout(1200)
  log.append('Esc 후 화면: '+pg.evaluate("[...document.querySelectorAll('section,#title,#select')].filter(e=>!e.hidden&&e.offsetParent!==null).map(e=>e.id).join(',')"))
  pg.locator('#title .pl').nth(0).click();pg.wait_for_timeout(600);pg.screenshot(path='/tmp/flow_re.png');log.append(pg.evaluate("(()=>{const c=document.querySelector('.card');const r=c.getBoundingClientRect();return [r.x,r.y,r.width,r.height,['title','select'].map(i=>document.getElementById(i).hidden)]})()"));pg.locator('.card').nth(0).click();pg.locator('#rand').click();pg.locator('#rand').click();pg.wait_for_timeout(1500);pg.locator('#go').click();pg.wait_for_timeout(6000)
  # 전투 중 창 크기 바꾸기, 일시정지 열고 옵션 토글, 계속
  pg.set_viewport_size({'width':900,'height':900});pg.wait_for_timeout(400);pg.set_viewport_size({'width':1280,'height':720});pg.wait_for_timeout(400)
  pg.locator('#top .bt').first.click();pg.wait_for_timeout(300)
  for b in pg.locator('#pause [data-k]').all(): b.click();pg.wait_for_timeout(50);
  for b in pg.locator('#pause [data-k]').all(): b.click();pg.wait_for_timeout(50);
  pg.locator('[data-g=go]').click();pg.wait_for_timeout(300)
  # 끝까지 진행
  t0=time.time()
  while time.time()-t0<240:
    if pg.get_by_text('다시 하기').is_visible():break
    if pg.locator('.pl.go.big').is_visible():
      pg.locator('.pl.go.big').click();pg.wait_for_timeout(60);q=pg.locator('.mv:not([aria-disabled=true])')
      if q.count():q.nth(0).click();pg.wait_for_timeout(40);
      if q.count() and q.nth(0).is_visible():q.nth(0).click()
      if pg.locator('.aim').count():pg.locator('.aim').first.click()
    elif pg.locator('.row').count():
      q=pg.locator('.row[aria-disabled=false]')
      if q.count():q.first.click()
    else: pg.evaluate("document.querySelector('#battle').click()")
    pg.wait_for_timeout(15)
  log.append('결과 화면 도달: '+str(pg.get_by_text('다시 하기').is_visible()))
  pg.get_by_text('다시 하기').click();pg.wait_for_timeout(1500)
  log.append('다시 하기 후: '+pg.evaluate("[...document.querySelectorAll('#title,#select,#battle')].filter(e=>!e.hidden).map(e=>e.id).join(',')"))
  return err
with sync_playwright() as p:
  b=p.chromium.launch()
  for name,opt in [('PC',{'viewport':{'width':1280,'height':720}}),('폰',{'viewport':{'width':390,'height':844},'has_touch':True,'is_mobile':True,'device_scale_factor':3})]:
    ctx=b.new_context(**opt);pg=ctx.new_page();log=[];e=run(pg,log);print(name,log,'오류',e[:8]);ctx.close()
