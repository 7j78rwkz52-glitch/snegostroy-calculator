from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 for w,h in [(390,844),(320,568),(375,667),(430,932),(1100,840)]:
  p=b.new_page(viewport=dict(width=w,height=h),is_mobile=w<600,has_touch=True)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  p.on('request',lambda r:errors.append(r.url) if not r.url.startswith('file:') else None)
  p.set_default_timeout(2000)
  p.goto(Path(os.getenv('ENTRY','index.html')).resolve().as_uri())
  p.screenshot(path='../view'+str(w)+'.png')
  print(w,errors,p.inner_text('#result'))
  assert not errors and p.locator('input:visible').count()==3
  assert p.evaluate('document.documentElement.scrollWidth===innerWidth && document.querySelector("#noun").getBoundingClientRect().bottom<innerHeight')
  assert p.inner_text('#count')=='136'
  p.tap('[data-for="l"][data-sign="1"]')
  assert p.inner_text('#count')!='136'
  for k,v in zip('lwh',['2.4','1,92','0,6']):p.fill('#'+k,v)
  assert p.inner_text('#count')=='170'
  p.tap('summary')
  p.fill('#r','15')
  p.tap('#door')
  assert p.inner_text('#count')=='184'
  p.check('[value="240"]')
  assert p.inner_text('#count')=='345'
  p.tap('#window')
  assert p.inner_text('#count')=='340'
  p.select_option('[id="1-wall"]','0')
  assert p.is_hidden('#result') and 'Пересечение' in p.inner_text('#error')
  p.fill('[id="1-x"]','0,6')
  assert p.is_visible('#result') and not errors
  p.close()
 b.close()
