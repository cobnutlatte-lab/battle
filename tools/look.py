import sys
from playwright.sync_api import sync_playwright
from PIL import Image
import os;os.makedirs('shots',exist_ok=True);O='shots/L_'
which=sys.argv[1:] or ['w','p']
V={'w':(1280,720),'p':(390,844),'l':(844,390),'q':(720,800),'n':(1366,768)}
with sync_playwright() as p:
  b=p.chromium.launch()
  for n in which:
    er=[];g=b.new_page(viewport={'width':V[n][0],'height':V[n][1]});g.on('pageerror',lambda e:er.append(str(e)));g.on('console',lambda m:er.append(m.text) if m.type=='error' else None);S=[]
    def s(k):g.screenshot(path=f'{O}{n}_{k}.png');S.append(f'{O}{n}_{k}.png')
    try:
      g.goto('http://localhost:8148/index.html');g.wait_for_selector('#title .pl');g.wait_for_timeout(700);s('title')
      for m in(0,1):
        g.locator('#title .pl').nth(m).click();g.wait_for_timeout(900);c=g.locator('.card')
        c.nth(0 if m==0 else 6).click();
        if m:c.nth(1).click()
        g.wait_for_timeout(150);c.nth(4).hover();g.wait_for_timeout(250);s(f'sel{m}')
        c.nth(4).click();
        if m:c.nth(5).click()
        g.locator('#go').click();g.wait_for_timeout(1900);s(f'vs{m}')
        for i in range(400):
          if g.locator('.pl.go.big').is_visible():break
          g.evaluate("document.querySelector('#battle').click()");g.wait_for_timeout(40)
          if i in(14,24):s(f'idle{m}{i}')
        g.wait_for_timeout(600);s(f'cmd{m}');g.locator('.pl.go.big').click();g.wait_for_timeout(500);s(f'mv{m}')
        if m:
          g.locator('.mv').nth(1).click();g.wait_for_timeout(300);s('aim');g.locator('.aim').first.click();g.wait_for_timeout(700);s('act');[(g.evaluate("document.querySelector('#battle').click()"),g.wait_for_timeout(90)) for i in range(16)];s('act2')
        if not m:
          g.keyboard.press('Escape')
          g.locator('.slot .pl').nth(1).click();g.wait_for_timeout(200);s('party');g.locator('.row').nth(1).click();g.wait_for_timeout(200);s('detail');g.keyboard.press('Escape');g.keyboard.press('Escape');g.locator('.slot .pl').nth(3).click();g.get_by_text('항복하기').click()
          for i in range(100):
            if g.get_by_text('다시 하기').is_visible():break
            g.evaluate("document.querySelector('#battle').click()");g.wait_for_timeout(40)
          g.wait_for_timeout(400);s('end');g.get_by_text('처음으로').click();g.wait_for_timeout(1000)
    except Exception as e:print(n,'멈춤',str(e)[:400]);s('stop')
    print(n,er);w,h=V[n];cols=3 if w>h else 6;k=.5;T=[Image.open(x).convert('RGB') for x in S];sh=Image.new('RGB',(int(w*k)*cols,int(h*k)*(-(-len(T)//cols))))
    for i,x in enumerate(T):sh.paste(x.resize((int(w*k),int(h*k))),(i%cols*int(w*k),i//cols*int(h*k)))
    sh.save(f'{O}{n}.png');g.close()
