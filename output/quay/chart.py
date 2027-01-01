"""Run python output/quay/chart.py to rebuild the tactical SVG and PNG.
Reads game data through the chart script. No game page or WebGPU renderer.
"""
from pathlib import Path
from subprocess import run
import sys
from playwright.sync_api import sync_playwright

here = Path(__file__).resolve().parent
sys.path.insert(0,str(here.parents[1]/'qa'))
from safe_page import offline_page

def export():
    run(['node','--no-maglev','chart.mjs'],cwd=here,check=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome',headless=True,args=[
            '--disable-gpu','--mute-audio','--disable-background-networking','--no-first-run'])
        try:
            page = offline_page(browser,offline=True,viewport={'width':1840,'height':880},device_scale_factor=1)
            page.goto((here/'quay-plan.svg').as_uri())
            page.evaluate('document.fonts.ready')
            page.screenshot(path=str(here/'quay-plan.png'),type='png')
        finally:
            browser.close()

if __name__=='__main__':
    export()

