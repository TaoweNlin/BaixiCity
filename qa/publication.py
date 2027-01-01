"""Smoke-test the static site, optionally including a real WebGPU launch.

Run through qa/safe.mjs. No persistent browser profile or pointer lock.
"""
import argparse
import contextlib
import http.server
import json
import threading
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright
from safe_page import offline_page

root = Path(__file__).resolve().parents[1]
cli = argparse.ArgumentParser()
cli.add_argument('--url', help='Check a deployed site instead of a local _site build')
cli.add_argument('--game', action='store_true', help='Also wait for a real WebGPU launch')
cli.add_argument('--all-films', action='store_true')
cli.add_argument('--out', type=Path, default=root / 'output' / 'publication')
opts = cli.parse_args()
opts.out.mkdir(exist_ok=True, parents=True)

class Preview(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(root / '_site'), **kwargs)

    def log_message(self, *_args):
        pass

    def do_GET(self):
        if not self.path.startswith('/BaixiCity/'):
            self.send_error(404)
            return
        self.path = self.path[len('/BaixiCity'):]
        with contextlib.suppress(BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            super().do_GET()

@contextlib.contextmanager
def location():
    if opts.url:
        yield opts.url.rstrip('/') + '/'
        return
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Preview) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield 'http://127.0.0.1:%d/BaixiCity/' % server.server_port
        finally:
            server.shutdown()

def capture(p, tag):
    p.wait_for_timeout(260)
    p.screenshot(path=opts.out / (tag + '.jpg'), type='jpeg', quality=92, timeout=35000)

def check():
    with location() as url, sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', headless=True,
          args=['--mute-audio','--disable-background-networking','--disable-features=Translate','--no-first-run'])
        failures=[]
        seen=[]
        try:
            p = offline_page(browser, viewport={'width':1536,'height':864}, device_scale_factor=1)
            p.set_default_timeout(24000)
            p.on('pageerror',lambda e:failures.append(str(e)[:250]))
            p.on('response',lambda r:failures.append([r.url[:160],r.status]) if r.status>=400 and not r.url.endswith('/favicon.ico') else None)
            p.on('request',lambda r:seen.append(r.url[:190]) if r.url.startswith(('http:','https:')) else None)
            p.goto(url,wait_until='domcontentloaded',timeout=90000)
            p.locator('.film').first.wait_for()
            p.evaluate('Promise.all([...document.querySelectorAll(".art img,h1 img")].map(im=>im.decode()))')
            p.wait_for_timeout(1000)
            assert p.locator('html').get_attribute('lang')=='en'
            assert not any('/play/' in u or '.mp4' in u for u in seen),seen
            capture(p,'desktop')
            p.locator('button[data-light="day"]').click()
            p.wait_for_timeout(900)
            capture(p,'day')
            p.locator('button[data-light="night"]').click()
            p.evaluate("localStorage.setItem('baixi.city.preferences.1',JSON.stringify({fov:69,parallax:true}))")
            p.locator('#locale').click()
            assert p.locator('html').get_attribute('lang')=='zh-CN'
            p.reload(wait_until='domcontentloaded',timeout=90000)
            p.wait_for_function("document.documentElement.lang==='zh-CN'")
            p.wait_for_timeout(810)
            capture(p,'chinese')
            p.locator('#locale').click()
            assert p.evaluate("JSON.parse(localStorage.getItem('baixi.city.preferences.1'))") == {'parallax':True,'fov':69,'language':'en'}
            p.evaluate('localStorage.clear()')
            p.locator('#trailer').click()
            p.wait_for_function('player.currentTime > 0.08',timeout=75000)
            capture(p,'films')
            clips=[]
            video=p.locator('video')
            for index in range(p.locator('.film').count() if opts.all_films else 1):
                if index:
                    p.locator('.film').nth(index).click()
                    p.wait_for_function("player.readyState>=2&&player.currentTime>0.05",timeout=75000)
                clips.append(video.evaluate('e=>[e.currentSrc.split("/").pop(),e.duration,e.videoWidth,e.videoHeight]'))
                video.evaluate('e=>e.pause()')
                assert clips[-1][1]>7 and clips[-1][2]>=1280
            print('Video playback',clips,flush=True)
            p.locator('nav a[href="#gallery"]').click()
            p.locator('#more').click()
            assert p.locator('.tile').count()==26
            p.locator('.filters [data-group="ui"]').click()
            assert p.locator('.tile').count()>=5
            p.locator('.filters [data-group="all"]').click()
            p.evaluate('document.querySelector("#gallery").scrollIntoView()')
            p.evaluate('Promise.all([...document.querySelectorAll(".tile img")].map(im=>im.decode()))')
            capture(p,'gallery')
            p.locator('.tile').first.click()
            p.locator('#full').evaluate('e=>e.decode()')
            p.keyboard.press('ArrowLeft')
            assert '26 / 26' in p.locator('#counter').inner_text()
            p.locator('#next').click()
            p.locator('#full').evaluate('e=>e.decode()')
            capture(p,'viewer')
            p.keyboard.press('Escape')
            assert not p.locator('dialog').is_visible()
            p.evaluate('document.querySelector("#engine").scrollIntoView()')
            capture(p,'technology')
            for w,h in [(320,640),(390,844),(750,982),(1024,720),(1366,768)]:
                p.set_viewport_size({'width':w,'height':h})
                p.evaluate('window.scrollTo(0,0)')
                assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),(w,'overflow')
                capture(p,'width-'+str(w))
                if w==390:
                    p.evaluate('document.querySelector("#films").scrollIntoView()')
                    capture(p,'mobile-films')
            assert not failures,failures
            assert all(urlsplit(u).netloc==urlsplit(url).netloc for u in seen)
            print('Site OK',url,'requests',len(seen),flush=True)
            if opts.game:
                p.set_viewport_size({'width':1440,'height':810})
                p.evaluate('window.scrollTo(0,0)')
                dest=p.locator('.play').get_attribute('href')
                assert dest=='play/'
                initial=len(seen)
                p.locator('.play').click(timeout=150000)
                p.wait_for_url('**/play/',wait_until='domcontentloaded',timeout=180000)
                p.wait_for_selector('body[data-ready=yes],body[data-error]',state='attached',timeout=245000)
                assert not p.evaluate('document.body.dataset.error'),p.locator('body').inner_text()[-330:]
                p.keyboard.press('Shift')
                p.wait_for_timeout(2100)
                data=p.evaluate("""()=>({title:document.title,language:document.documentElement.lang,api:document.body.dataset.api,district:document.querySelector('#district')?.innerText,
                  pointer:typeof Element.prototype.requestPointerLock,ready:document.body.dataset.ready})""")
                print('Game',data,'requests',seen[initial:][:5],flush=True)
                assert data['language']=='en' and data['api']=='webgpu' and 'Xinghua Lane' in data['district'] and data['pointer']=='undefined'
                assert not any(not u.startswith(url+'play/') and not u.endswith('/favicon.ico') for u in seen[initial:])
                capture(p,'live-city')
            assert not failures,failures
            (opts.out/'result.json').write_text(json.dumps({'url':url,'videos':clips,'errors':failures,'game':data if opts.game else None},indent=2),'utf-8')
        finally:
            browser.close()

if __name__=='__main__':
    check()
