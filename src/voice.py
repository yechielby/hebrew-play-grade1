# אורז את ההקלטות narration/mp3/<id>.mp3 לקבצים audio/<קבוצה>.js:  python src/voice.py
import base64,hashlib,json,sys
from pathlib import Path
R=Path(__file__).resolve().parent.parent; A=R/'audio'; A.mkdir(exist_ok=True)
G={}; miss=[]; H=hashlib.md5()
for x in json.loads((R/'narration/lines.json').read_text(encoding='utf8')):
    f=R/'narration/mp3'/(x['id']+'.mp3')
    if not f.is_file() or f.stat().st_size<400: miss.append(x); continue
    d=f.read_bytes(); H.update(d); G.setdefault(x['group'],{})[x['id']]=base64.b64encode(d).decode()
for g,c in G.items(): (A/(g+'.js')).write_text('Object.assign(window.VO=window.VO||{},'+json.dumps(c,separators=(',',':'))+')')
(A/'index.json').write_text(json.dumps({'v':H.hexdigest()[:8],'groups':{g:' '.join(c) for g,c in G.items()}}))
print(sum(map(len,G.values())),'clips,',sum(f.stat().st_size for f in A.iterdir())//1024,'KB; missing:',len(miss))
for x in miss: print('  ',x['id'],x['text'])
sys.exit(bool(miss))
