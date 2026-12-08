import pathlib,re
R=pathlib.Path(__file__).resolve().parent.parent;E=R/'engine';S=R/'shared'
css=(E/'shell.css').read_text()+'\n'+(E/'css_zz_a11y.css').read_text()
css=re.sub(r'((?<![\w-])font(?:-size)?\s*:)([^;{}]+)',lambda m:m[1]+re.sub(r'(?<![\w.])(\d*\.?\d+)px',r'calc(\1px*var(--ts,1))',m[2]),css)
js='\n'.join((p).read_text() for p in [S/'data.js',S/'core.js',E/'qengine.js',E/'mock.js',S/'app.js'])
out=(S/'template.html').read_text().replace('/*CSS*/',css).replace('/*BOOT*/',(E/'a11yboot.html').read_text().replace('__PREFIX__','pharm1:')).replace('/*APP*/',js)
(R/'dist'/'index.html').write_text(out);print(len(out))
