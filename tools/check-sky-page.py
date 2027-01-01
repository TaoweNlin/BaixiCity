"""Open the offline comparison independently from the game."""
import sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'qa'))
from verify_ui import check
with check(Path(sys.argv[1]).resolve(),size=(1440,950))as page:
    assert page.locator('nav button').count()==6
    for i in range(6):
        page.locator('nav button').nth(i).click()
        sizes=page.evaluate('async()=>await Promise.all([...document.images].map(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight]}))')
        assert sizes==[[1920,1080],[1920,1080]],sizes
    page.locator('nav button').first.click()
    for pos in ('100','50','0'):
        page.locator(f'[data-x="{pos}"]').click()
        assert page.locator('#compare').input_value()==pos
    page.locator('[data-x="50"]').click()
    page.locator('#compare').focus()
    page.keyboard.press('ArrowRight')
    assert page.locator('#compare').input_value()=='50.1'
    page.screenshot(path=root/'work'/'compare-page.png')
    print('6 matched camera pairs, 12 full-resolution frames, all controls and offline mode verified')
