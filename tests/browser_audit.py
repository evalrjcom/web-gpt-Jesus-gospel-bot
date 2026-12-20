"""Run with Python, Playwright, and Chromium installed."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
s=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(Path(__file__).resolve().parents[1])))
Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=which('chromium'))
 page=b.new_page(viewport=dict(width=320,height=750))
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.add_init_script("""window.SpeechRecognition=class{constructor(){window.latest=this} start(){} abort(){this.onend?.()}};""")
 page.goto('http://127.0.0.1:'+str(s.server_port))
 page.route('**/bible.json',lambda r:r.fulfill(json={'invalid':True}),times=1)
 page.evaluate("ask('Who is Jesus?')")
 assert 'could not load' in page.locator('article:last-child').inner_text()
 page.evaluate("Promise.all([ask('Who is Jesus?'),ask('How do I follow Jesus?')])")
 assert 'Matthew 16:16' in page.locator('article').nth(-3).inner_text()
 assert 'Luke 9:23' in page.locator('article:last-child').inner_text()
 assert page.evaluate("async()=>{const b=await loadBible();return topics.every(([,,...refs])=>refs.every(r=>lookup(b,r)))}")
 for q, expected in [('Psalm 23:1','shepherd'),('Read 1 John 1 : 9','forgive'),('Song of Solomon 2:1','rose'),('John 3:16 – 17','condemn'),('Bartimaeus','Mark 10:46'),('John 3:16—4:2','Enter one'),('John 3:16-','Enter one'),('4 John 1:1','Enter one'),('John 3:999','Enter one'),('John 1:0','Enter one'),('John 3:16 and John 1:1','Enter one')]:
  page.evaluate('q=>ask(q)',q)
  assert expected in page.locator('article:last-child').inner_text(),q
 page.locator('#mic').click();page.evaluate('window.old=latest');page.locator('#mic').click();page.locator('#mic').click()
 page.evaluate('old.onend();old.onstart();old.onresult({results:[[{transcript:"stale"}]]})')
 assert page.locator('#mic').get_attribute('aria-pressed')=='true'
 page.evaluate('latest.onstart(); latest.onerror({error:"not-allowed"});latest.onend()')
 assert 'denied' in page.locator('#status').inner_text()
 page.evaluate("ask('x'.repeat(500))")
 assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
 assert not errors,errors
 print('Passed browser checks for download recovery, concurrent turns, every curated citation, 11 passage/search cases, stale microphone events, permission denial, and 320px layout.')
