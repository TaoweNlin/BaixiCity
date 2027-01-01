from snap import *
import fitz
import subprocess
from pypdf import PdfReader
def print_document(pg):
 doc=fitz.open()
 images=[]
 html=base/'check/print.html'
 html.write_text('<!doctype html><meta charset=utf-8><style>@page{size:420mm 297mm;margin:0}html,body,svg{margin:0;display:block;width:420mm;height:297mm;overflow:hidden;print-color-adjust:exact}</style>',encoding='utf8')
 pg.goto(html.as_uri())
 for i in range(1,10):
  f=base/'plates'/('%02d.svg'%i)
  if i in [1,2,4,7,8,9]:screen(pg,f,3360)
  pg.goto(html.as_uri())
  pg.evaluate('s=>{document.body.innerHTML=s}',f.read_text(encoding='utf8'))
  pg.emulate_media(media='print')
  pg.evaluate('document.fonts.ready')
  title=pg.evaluate("document.querySelector('text').textContent")
  payload=pg.pdf(prefer_css_page_size=True,print_background=True,scale=1,page_ranges='1')
  part=fitz.open(stream=payload,filetype='pdf')
  assert part.page_count==1 and abs(part[0].rect.width/72*25.4-420)<.5
  doc.insert_pdf(part)
  images.append([1,title,i]);print(i,title,len(payload),flush=True)
 doc.set_toc(images)
 doc.set_metadata(dict(title='白汐市 · 云渡两岸 ｜ 首期总平面与逐栋索引',author='Baixi City'))
 out=base/'白汐市_云渡两岸_逐栋平面.pdf'
 doc.save(out,garbage=4,deflate=True)
 doc.close()
 assert len(PdfReader(out).pages)==9
 print('size',out.stat().st_size)
 for n in [1,3,7,9]:
  subprocess.run(['pdftoppm','-singlefile','-f',str(n),'-scale-to','1050','-png',str(out),str(base/'check'/('pdf%d'%n))],check=True)
renders(print_document)
