from pathlib import Path
import sys
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'qa'))
from verify_ui import check
with check(Path(sys.argv[1]).resolve(),size=(1440,945)) as page:
 assert page.locator('nav button').count()==9
 for i in range(9):
    page.locator('nav button').nth(i).click()
    sizes=page.evaluate('async()=>await Promise.all([...document.images].map(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight]}))')
    assert sizes==[[1920,1080],[1920,1080]],sizes
 page.locator('nav button').first.click()
 for pos in ('100','50','0'):
    page.locator(f'[data-p="{pos}"]').click()
    assert page.locator('#split').input_value()==pos
 page.locator('#zoom').click()
 assert page.locator('#zoom').get_attribute('aria-pressed')=='true'
 page.locator('#zoom').click()
 page.locator('[data-p="50"]').click()
 page.locator('#split').focus()
 page.keyboard.press('ArrowRight')
 assert page.locator('#split').input_value()=='50.1'
 page.screenshot(path=root/'check'/'compare183.png')
 page.set_viewport_size({'width':396,'height':741})
 page.locator('nav button').last.click()
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 page.screenshot(path=root/'work'/'compare183-mobile.png')
 print('9 pairs decoded, split, zoom, arrow keys and mobile view checked')
