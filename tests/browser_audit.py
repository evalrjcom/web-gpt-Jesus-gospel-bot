"""Run with Python, Playwright, and Chromium installed."""
import json
import os
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
s=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(Path(__file__).resolve().parents[1])))
Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=None if os.getenv('USE_PLAYWRIGHT_BROWSER') else which('chromium'))
 page=b.new_page(viewport=dict(width=320,height=750))
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 # Install the mock atomically: Playwright does not guarantee ordering between init scripts.
 page.add_init_script("""delete window.SpeechRecognition;
 window.webkitSpeechRecognition=class{constructor(){window.latest=this} start(){} abort(){this.onend?.()}};
 window.spoken=[];window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
 Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],cancel(){},speak(u){if(navigator.userActivation.isActive)spoken.push(u.text)}}});""")
 page.goto('http://127.0.0.1:'+str(s.server_port))
 damaged=json.loads((Path(__file__).resolve().parents[1]/'bible.json').read_text())
 damaged[0]['chapters'][0].pop(0)
 page.route('**/bible.json',lambda r:r.fulfill(json=damaged),times=1)
 page.evaluate("ask('Who is Jesus?')")
 assert 'could not load' in page.locator('article:last-child').inner_text()
 page.evaluate("Promise.all([ask('Who is Jesus?'),ask('How do I follow Jesus?')])")
 assert 'Matthew 16:16' in page.locator('article').nth(-3).inner_text()
 assert 'Luke 9:23' in page.locator('article:last-child').inner_text()
 assert page.evaluate("async()=>{const b=await loadBible();return topics.every(([,,...refs])=>refs.every(r=>lookup(b,r)))}")
 for q, expected in [('Psalm 23:1','shepherd'),('Read 1 John 1 : 9','forgive'),('Song of Solomon 2:1','rose'),('John 3:16 – 17','condemn'),('Bartimaeus','Mark 10:46'),('First John 1:9','1 John 1:9'),('1  John 1:9','1 John 1:9'),('John 1:1 and Q 2:3','Enter one'),('Fourth John 1:1','Enter one'),('What can I pray today?','Matthew 6:9'),('John 3:16—4:2','Enter one'),('John 3:16-','Enter one'),('4 John 1:1','Enter one'),('John 3:999','Enter one'),('John 1:0','Enter one'),('John 3:16 and John 1:1','Enter one')]:
  page.evaluate('q=>ask(q)',q)
  assert expected.lower() in page.locator('article:last-child').inner_text().lower(),q
 page.locator('#mic').click();page.evaluate('window.old=latest');page.locator('#mic').click();page.locator('#mic').click()
 page.evaluate('old.onend();old.onstart();old.onresult({results:[[{transcript:"stale"}]]})')
 assert page.locator('#mic').get_attribute('aria-pressed')=='true'
 page.evaluate('latest.onstart(); latest.onerror({error:"not-allowed"});latest.onend()')
 assert 'Allow microphone' in page.locator('#status').inner_text()
 page.evaluate("ask('x'.repeat(500))")
 assert page.evaluate('document.documentElement.scrollWidth<=document.documentElement.clientWidth')
 page.locator('#mic').click()
 page.evaluate('latest.onresult({results:[[{transcript:"First John chapter one verse nine"}]]})')
 assert page.input_value('#question')=='First John chapter one verse nine'
 page.fill('#question','First John chapter one verse eight through nine')
 page.press('#question','Enter')
 reply=page.locator('article:last-child')
 reply.locator('summary').click()
 assert '1 John 1:8-9' in reply.inner_text()
 reply.locator('.selected').first.wait_for()
 assert reply.locator('.selected').count()==2
 for event,count in [('The baptism of Jesus',3),('Feeding the five thousand',4),('The empty tomb',4)]:
  page.select_option('#event',event)
  page.locator('#compare').click()
  page.wait_for_function('(n)=>document.querySelectorAll("#accounts h3").length===n',arg=count)
  assert all(' — ' not in line and len(line)>40 for line in page.locator('#accounts section > p').all_text_contents())
 assert page.evaluate('document.documentElement.scrollWidth<=document.documentElement.clientWidth')
 page.evaluate('spoken.length=0')
 page.clock.install()
 page.locator('.read-aloud').last.click()
 assert page.evaluate('spoken.length')==1
 page.clock.fast_forward(8100)
 assert 'Audio did not play' in page.locator('#status').inner_text()
 page.locator('#dictate').click()
 assert page.locator('#question').evaluate('el=>document.activeElement===el')
 assert 'keyboard' in page.locator('#status').inner_text()
 page.locator('#mic').click()
 page.evaluate("dispatchEvent(new Event('pagehide')); latest.onstart()")
 assert page.locator('#mic').get_attribute('aria-pressed')=='false'
 assert 'Ready' in page.locator('#guideState').inner_text()
 page.evaluate("ask('Mark 1:9')")
 reply=page.locator('article:last-child')
 share=reply.get_by_role('link').get_attribute('href')
 reply.get_by_text('Compare this event').click()
 assert page.input_value('#event')=='The baptism of Jesus'
 page.goto(share)
 page.locator('#shared details[open] .selected').wait_for()
 assert 'Mark 1:9' in page.locator('#shared').inner_text()
 assert not errors,errors
 print('Browser audit passed: Scripture, source recovery, search, parallel accounts, voice lifecycle, and mobile layout.')
