from pathlib import Path
import json,hashlib
R=Path(__file__).resolve().parents[1]; rows=[]
for file,prefix in [('content/manifest.json','content'),('studio_content/catalog.json','studio_content'),('typefaces/manifest.json','typefaces')]:
    for x in json.loads((R/file).read_text('utf-8')):
        r={'id':prefix+':'+x['id'],'path':prefix+'/'+(x.get('path') or x['id']+'/regular.ttf'),'name':x.get('title') or x.get('ru') or x['name'],'author':x['author'],'license':x['license'],'source':x.get('source') or x['url'],'sha256':x['sha256'],'group':x.get('category') or x.get('group') or 'font','collectionType':dict(content='archive-procedural',studio_content='studio-curated',typefaces='typeface')[prefix]}
        assert hashlib.sha256((R/r['path']).read_bytes()).hexdigest()==r['sha256']
        rows.append(r)
f=R/'assets'/'manifest.json';f.parent.mkdir(exist_ok=True);f.write_text(json.dumps(rows,ensure_ascii=False,indent=1),encoding='utf-8',newline='\n');print(len(rows),'verified')
