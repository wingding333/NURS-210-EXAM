"""End-to-end test with an in-memory stand-in for the page's db / user / sample capabilities."""
import pathlib,zipfile,json
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).resolve().parent.parent; L=pathlib.Path('/tmp/libs/node_modules')
FAKE=r"""
(()=>{const D=new Map(JSON.parse(sessionStorage.getItem('fakedb')||'[]')),subs=[];const persist=()=>sessionStorage.setItem('fakedb',JSON.stringify([...D]));
const snap=p=>({id:p.split('/').pop(),exists:D.has(p),data:()=>D.get(p)});
const list=c=>{const docs=[...D.keys()].filter(k=>k.startsWith(c+'/')&&k.slice(c.length+1).indexOf('/')<0).map(snap);return{docs}};
const fire=()=>{persist();subs.forEach(([c,f])=>f(list(c)))};
const db={doc:p=>({set:async d=>{D.set(p,d);fire()},get:async()=>snap(p),delete:async()=>{D.delete(p);fire()}}),
 collection:c=>{const q={limit:()=>q,onSnapshot:f=>{subs.push([c,f]);setTimeout(()=>f(list(c)),10);return()=>{}}};return q}};
let n=0;const T=(t,c)=>[t,c,'Because of this client data.'];
const sample=()=>{};sample.json=async(p)=>{if(p.startsWith('Audit'))return{bad:[0]};const words=['alpha','bravo','charlie','delta','echo','foxtrot','golf','hotel','india','juliet','kilo','lima','mike','november','oscar'];
 return [0,1,2,3,4].map(i=>{const w=words[n++%words.length],base={stem:`${w}${w} ${w}scenario ${w}client ${w}finding <img src=x onerror="window.XSS=1">`,fx:w+'fact',st:'s',src:'deck S1'};
 if(i===1)return{...base,fmt:'sata',o:[T('a1',1),T('a2',1),T('a3',0),T('a4',0),T('a5',0)]};
 if(i===2)return{...base,fmt:'mx',cols:['Expected','Report'],rows:[['r1',0,'rat'],['r2',1,'rat']]};
 if(i===3)return{...base,fmt:'cloze',s:'Give {0} now.',b:[[T('x',1),T('y',0),T('z',0)]]};
 if(i===4)return{...base,fmt:'bow',c:[T('c1',1),T('c2',0),T('c3',0),T('c4',0)],a:[T('a1',1),T('a2',1),T('a3',0),T('a4',0),T('a5',0)],m:[T('m1',1),T('m2',1),T('m3',0),T('m4',0),T('m5',0)]};
 return{...base,fmt:'mc',o:[T('o1',1),T('o2',0),T('o3',0),T('o4',0)]}})};
const user={can:async()=>!window.READONLY,id:async()=>'u1',profiles:async ids=>Object.fromEntries(ids.map(i=>[i,{name:'Tester'}]))};
window.claude={use:async n=>({db,user,sample})[n]||null};})();
"""
pptx=pathlib.Path('/tmp/t.pptx')
with zipfile.ZipFile(pptx,'w') as z:
    for i in (1,2): z.writestr(f'ppt/slides/slide{i}.xml',f'<p:sld xmlns:a="a" xmlns:p="p"><a:p><a:r><a:t>Slide {i} text about a drug class and the nursing actions that go with its use.</a:t></a:r></a:p></p:sld>')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pdfpg=b.new_page();pdfpg.set_content('<p>Pharmacology page about loop diuretics, potassium monitoring, daily weights and ototoxicity warnings for clients.</p>');pdfpg.pdf(path='/tmp/t.pdf');pdfpg.close()
    for w,h,scheme in [(1512,860,'light'),(390,844,'dark')]:
        pg=b.new_page(viewport={'width':w,'height':h},color_scheme=scheme);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        def cdn(route):
            u=route.request.url
            f={'pdf.min.js':L/'pdfjs-dist/build/pdf.min.js','pdf.worker.min.js':L/'pdfjs-dist/build/pdf.worker.min.js','jszip.min.js':L/'jszip/dist/jszip.min.js'}[u.split('/')[-1]]
            route.fulfill(body=f.read_text(),content_type='application/javascript')
        pg.route('**/cdnjs.cloudflare.com/**',cdn);pg.add_init_script(FAKE);pg.goto((R/'dist/index.html').as_uri()+'#build')
        pg.wait_for_selector("text=Add chapter >> visible=true");pg.wait_for_function("[...document.querySelectorAll('button')].some(b=>b.textContent==='Add chapter'&&!b.disabled)")
        pg.fill('#chn','12');pg.fill('#chname','Diuretics');pg.click('text=Add chapter');pg.wait_for_selector('#srcch option[value="12"]',state='attached')
        pg.select_option('#srcch','12');pg.set_input_files('#files',['/tmp/t.pdf',str(pptx)]);pg.click('text=Add source');pg.wait_for_function("SOURCES.length===2")
        pg.wait_for_timeout(600);txt=pg.evaluate("sourceText('12')");assert 'ototoxicity' in txt and '[Slide 2]' in txt,txt
        pg.select_option('#gencount','10');pg.click('button:has-text("Generate")');pg.wait_for_function("!GEN&&RAW.length>0",timeout=20000)
        print('log',pg.evaluate("LOG[0]"),'| saved',pg.evaluate("RAW.length"))
        pg.screenshot(path=str(R/f'dist/build_{w}.png'))
        pg.evaluate("location.hash='mock'");pg.wait_for_timeout(500);pg.screenshot(path=str(R/f'dist/home_{w}.png'))
        pg.click('.mk-card:has-text("Diuretics")');steps=0;fmts=set()
        while pg.locator('#mkq .sub').count():
            f=pg.evaluate("MKX.find(x=>x.id===MKS.list[MKS.i]).fmt");fmts.add(f)
            if f in('mc','sata'):pg.locator('#mkq .opt').first.click()
            elif f=='mx':
                for r in pg.locator('#mkq .mxt tr[data-r]').all(): r.locator('.cell').first.click()
            elif f=='cloze':pg.locator('#mkq select').first.select_option(index=1)
            elif f=='bow':
                for k,c in (('a',2),('c',1),('m',2)):
                    for i in range(c):pg.locator(f'#mkq .opt[data-k={k}]').nth(i).click()
            pg.click('#mkq .sub');assert pg.locator('#mkq .rorat').count()>0
            if steps==0:pg.screenshot(path=str(R/f'dist/q_{w}.png'))
            pg.click('#mkq .pager .primary');steps+=1
        assert pg.locator('.mk-score').count()==1 and pg.locator('.mk-rev').count()==steps
        pg.evaluate("location.hash='bank'");pg.wait_for_timeout(500);n=pg.evaluate("RAW.length")
        pg.locator('details').first.locator('summary').click();d=pg.locator('details').first.locator('button');d.click();d.click();pg.wait_for_function(f"RAW.length==={n-1}")
        pg.wait_for_timeout(400);pg.click('text=/^Copy \\d+ shown$/');pack=pg.input_value('#pack');assert json.loads(pack)['questions']
        pg.fill('#pack',pack);pg.click('text=Import pasted pack');pg.wait_for_timeout(500);assert pg.evaluate("RAW.length")==n-1,'import duplicated'
        pg.select_option('#contrast','hcy');pg.select_option('#tsize','150');pg.wait_for_timeout(300);pg.screenshot(path=str(R/f'dist/hc_{w}.png'))
        over=[]
        for v in ('mock','build','bank'):
            pg.evaluate(f"location.hash='{v}'");pg.wait_for_timeout(250);over.append(pg.evaluate("Math.max(document.documentElement.scrollWidth-innerWidth,main.scrollWidth-main.clientWidth)"))
        xss=pg.evaluate("!!window.XSS");print(w,'answered',steps,sorted(fmts),'errors',errs,'overflow@150%',over,'xss',xss);assert not errs and not xss
        pg.evaluate("sessionStorage.clear();localStorage.clear()");pg.close()
    b.close()
