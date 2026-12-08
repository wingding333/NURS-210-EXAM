"""Serve dist/ over http, load the prebuilt bank, and play every question."""
import pathlib,subprocess,sys,time,re
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).resolve().parent.parent
FAKE=re.search(r'FAKE=r"""(.*?)"""',(R/'shared/test.py').read_text(),re.S).group(1)
srv=subprocess.Popen([sys.executable,'-m','http.server','8765','-d',str(R/'dist')],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for w,h,s in [(1512,860,'light'),(390,844,'dark')]:
        pg=b.new_page(viewport={'width':w,'height':h},color_scheme=s);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.add_init_script(FAKE)
        pg.goto('http://127.0.0.1:8765/index.html#mock');pg.wait_for_function("MKX.length>0",timeout=15000);pg.wait_for_timeout(400)
        pg.screenshot(path=str(R/f'dist/bank_{w}.png'))
        bad=pg.evaluate("""()=>{const bad=[];const d=document.createElement('div');document.body.appendChild(d);for(const q of MKX){try{renderQ(q,d,{})}catch(e){bad.push(q.id+' '+e.message)}}d.remove();return bad}""")
        over=pg.evaluate("Math.max(document.documentElement.scrollWidth-innerWidth,main.scrollWidth-main.clientWidth)")
        print(w,'questions',pg.evaluate("MKX.length"),'renderfail',bad[:5],'overflow',over,'errors',errs[:3]);pg.close()
    b.close()
finally: srv.kill()
