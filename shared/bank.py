"""Merge the checked chapter files into dist/bank.json.  usage: bank.py <bank_dir>"""
import json,sys,pathlib,subprocess
R=pathlib.Path(__file__).resolve().parent.parent; B=pathlib.Path(sys.argv[1])
NAMES={'52':'Headache & Migraine','53':'Seizures & Muscle','54':'Sleep & Anxiety','55':'Mood Disorders','56':'Psychotic Disorders','57':'ADHD & Narcolepsy','58':'Substance Use','59':'Eye','60':'Ear','61':'Skin'}
qs=[]
for f in sorted(B.glob('*.json')):
    try: qs+=json.loads(f.read_text())
    except Exception as e: print('skipped (incomplete)',f.name,e)
(R/'dist'/'bank.json').write_text('{"chapters":'+json.dumps([{'id':k,'name':v} for k,v in NAMES.items()])+',\n"questions":[\n'+',\n'.join(json.dumps(q) for q in qs)+'\n]}')
per={}
for q in qs: per[q['mk']]=per.get(q['mk'],0)+1
print(len(qs),per)
