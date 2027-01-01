from tps_live import *
file=out/'青岚_01与02枪械特效实机对照.html'
for size in [(1440,914),(390,844)]:
 with menu(str(file),size=size,suffix='',mobile=size[0]<600) as p:
    assert p.locator('nav button').count()==8
    def decoded():
        dims=p.evaluate("async()=>Promise.all(Array.from(document.images,async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight]}))")
        assert dims==[[1440,810],[1440,810]],dims
    for i in range(8):
        p.locator('nav button').nth(i).click()
        decoded()
    p.locator('nav button').first.click()
    decoded()
    p.locator('.mode button').last.click()
    assert p.locator('#handle').is_hidden()
    p.locator('.mode button').nth(1).click()
    assert p.locator('#handle').is_visible()
    box=p.locator('#range').bounding_box()
    p.mouse.move(box['x']+box['width']*.5,box['y']+box['height']*.5)
    p.mouse.down()
    p.mouse.move(box['x']+box['width']*.7,box['y']+box['height']*.5,steps=6)
    p.mouse.up()
    assert float(p.locator('#range').input_value())>620
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.screenshot(path=out/('对照页-'+str(size[0])+'.jpg'),type='jpeg',quality=93)
    print(size,box,flush=True)

