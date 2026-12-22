from playwright.sync_api import sync_playwright
import time
with sync_playwright() as p:
  b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':720});err=[];pg.on('pageerror',lambda e:err.append(str(e)))
  pg.goto('http://localhost:8152/index.html');pg.wait_for_selector('#title .pl');pg.wait_for_timeout(600)
  K=lambda k,w=120:(pg.keyboard.press(k),pg.wait_for_timeout(w))
  K('ArrowDown');K('Enter',1200)
  # 카드에서 Enter 두 번(나, 상대) → 승부 시작 버튼까지 방향키
  K('ArrowDown');K('Enter',300);K('ArrowRight');K('Enter',300)
  for i in range(8):K('ArrowDown',60)
  foc=pg.evaluate("document.activeElement.id||document.activeElement.textContent.slice(0,10)");K('Enter',1500)
  print('승부 시작 전 포커스',foc,'| 화면',pg.evaluate("['title','select','battle'].filter(i=>!document.getElementById(i).hidden).join()"))
  t=time.time();turns=0
  while time.time()-t<200:
    if pg.get_by_text('다시 하기').is_visible():break
    K('Enter',150);K('Enter',150)
    turns+=1
  print('키보드만으로 끝까지',pg.get_by_text('다시 하기').is_visible(),'Enter 횟수',turns*2,'오류',err)
