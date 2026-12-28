"""Maintenance of local ZERO-generated files. No recursive deletion of project paths."""
import re, time, os, json, uuid
from pathlib import Path

def safe(directory):
    directory=Path(directory)
    if directory.is_symlink() or getattr(directory,'is_junction',lambda:False)() or directory.absolute()!=directory.resolve():
        raise ValueError('Папка перенаправлена: '+str(directory))
    return directory

def inventory(root,pattern,until=None):
    if not root.exists():return
    safe(root)
    for f in root.iterdir():
        if re.fullmatch(pattern,f.name) and not f.is_symlink() and f.is_file() and (until is None or f.stat().st_mtime<until):
            yield f

def maintenance(state,root,idx,db,req,get):
    from home05 import folder13,_atomic,idok,require_local
    cache=[]
    # Only artifacts produced by studio_media and the local audio tools.
    age=time.time()-86400
    cache.extend(inventory(state.cache_home/'previews-v1',r'[0-9a-f]{64}-(?:(?:strip|poster)\.jpg|wave[0-9]*\.json)'))
    cache.extend(inventory(state.cache_home/'proxies-v1',r'[0-9a-f]{64}\.(?:mp4|png|m4a)'))
    for key in ('previews-v1','proxies-v1'):
        cache.extend(inventory(state.cache_home/key,r'[0-9a-f]{32}\.(?:jpg|json|mp4|png|m4a)',age))
    cache.extend(inventory(state.tmp/'loudness05',r'[a-f0-9]{64}-\d+-\d+\.json'))
    cache.extend(inventory(state.tmp/'audio04-auditions',r'[a-f0-9]{32}\.wav',age))
    cache.extend(inventory(state.tmp/'sound-kits',r'[\w-]+-[a-f0-9]{14}\.(?:zip|partial)',age))
    cache.extend(inventory(state.tmp,r'[a-f0-9]{32}(?:\.[a-zA-Z0-9.]{1,16})?',time.time()-86400))
    stamps={i:v['updated'] for i,v in idx.items()}
    if get:return dict(bytes=sum(x.stat().st_size for x in cache),versions=stamps,external=sum((root/i/'location13.json').is_file() for i in idx if idok(i)))
    if req.get('confirm') not in ('cache','УДАЛИТЬ ВСЕ'):raise ValueError('Требуется подтверждение')
    if any(j['status'] in ('queued','running') for j in state.jobs.values()):raise ValueError('Дождитесь завершения экспорта')
    delete=req['confirm']=='УДАЛИТЬ ВСЕ'
    staged=[];dirs=[]
    if delete:
        if not stamps or stamps!=req.get('versions'):raise ValueError('Список проектов изменился. Откройте очистку заново.')
        safe(root)
        for ident in idx:
            if not idok(ident):raise ValueError('Неверный ID проекта')
            base=safe(root/ident);d=safe(folder13(root,ident))
            if not d.is_dir():raise ValueError('Папка проекта не найдена')
            if d!=base:
                safe(d/'.zero13');safe(base/'location13.json')
                staged.extend([base/'location13.json',d/'.zero13'])
            staged.extend(inventory(d,r'(?:[0-9]{15,22}\.json|project\.zero|journal\.zero|cover\.jpg)'))
            staged.extend(inventory(d/'cache',r'[a-f0-9]{64}\.[a-zA-Z0-9]{1,12}|[a-f0-9]{32}\.tmp'))
            dirs.extend([d/'cache',d,base])
        staged.extend(inventory(state.root,r'(?:autosave\.redcon|actions06\.zero|session-active\.zero)'))
        moved=[]
        try:
            for f in dict.fromkeys(staged):
                require_local(f)
                target=f.with_name('.zero-delete-'+uuid.uuid4().hex)
                os.replace(f,target);moved.append((f,target))
            _atomic(db,{})
        except Exception:
            for f,target in reversed(moved):os.replace(target,f)
            raise
        cache.extend(x[1] for x in moved)
        state.previous_unclosed=False
    count=failed=0
    for f in cache:
        try:
            size=f.stat().st_size;f.unlink();count+=size
        except FileNotFoundError:pass
        except OSError:failed+=1
    for folder in dict.fromkeys(dirs):
        try:folder.rmdir()
        except OSError:pass
    return dict(bytes=count,failed=failed,removed=len(idx) if delete else 0)
