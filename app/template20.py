"""Local template library. Only the edit is saved. Media stay in the content store."""
import json
import os
import re
import time
import uuid
from pathlib import Path

def _bad_number(_):
    raise ValueError('Некорректное число в шаблоне')

def _read(raw):
    return json.loads(raw,parse_constant=_bad_number)

def _bytes(value):
    return json.dumps(value,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()

def _write(path,data):
    tmp=path.parent/(uuid.uuid4().hex+'.tmp')
    try:
        with tmp.open('xb') as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp,path)
    finally:
        tmp.unlink(missing_ok=True)

def _meta(file):
    with file.open('rb') as f:
        line=f.readline(4096)
    row=_read(line)
    if not isinstance(row,dict) or row.get('id')!=file.stem:raise ValueError('Повреждены данные шаблона')
    return row

def _library(folder):
    rows=[]
    for f in folder.glob('*.zedit'):
        if not re.fullmatch('[0-9a-f]{32}',f.stem):continue
        try:rows.append(_meta(f))
        except (ValueError,OSError):continue
    fav=folder/'favorites.json'
    try:stars=_read(fav.read_bytes()) if fav.is_file() else []
    except (OSError,ValueError):stars=[]
    return {'items':sorted(rows,key=lambda a:a.get('date',0),reverse=True),'favorites':stars if isinstance(stars,list) else []}

def _save(p,folder,state,validate):
    p=validate(p)
    info=p.get('template05')
    if not isinstance(info,dict) or info.get('version')!=1:raise ValueError('Нужен шаблон ZERO')
    slots=info.get('slots')
    edits={c['id'] for c in p['clips'] if c.get('asset') or c.get('kind')=='text'}
    if not isinstance(slots,list) or not slots or len(slots)>len(edits) or any(not isinstance(s,str) or s not in edits for s in slots):
        raise ValueError('Выберите заменяемые места')
    missing=[a for a in p['assets'] if a['id'] not in state.paths or not Path(state.paths[a['id']]).is_file()]
    if missing:raise ValueError('Не найден исходник '+str(missing[0].get('name',''))[:100])
    visual={a['id'] for a in p['assets'] if a.get('kind') in ('image','video')}
    pick=min((c for c in p['clips'] if c.get('asset') in visual and not c.get('audioOnly05')),default=None,key=lambda c:c['start'])
    name=str(info.get('name') or p.get('name') or 'ZERO').strip()[:120] or 'ZERO'
    info['name']=name
    ident=uuid.uuid4().hex
    end=max([c['start']+c['duration'] for c in p['clips']]+[0])
    row=dict(id=ident,name=name,width=p['width'],height=p['height'],date=int(time.time()*1000),duration=end,slots=len(slots),poster=pick['asset'] if pick else None,offset=(pick.get('in',0)+min(750,pick['duration']*.40)*float(pick.get('speed') or 1)) if pick and state.registry[pick['asset']]['kind']=='video' else 0)
    _write(folder/(ident+'.zedit'),_bytes(row)+b'\n'+_bytes(p))
    return row

def handle(h,key,q,state,body,binary,validate):
    if not key.startswith('/api/zero/template20/'):return False
    action=key.rsplit('/',1)[-1]
    folder=state.root/'edit-templates20'
    get=h.command in ('GET','HEAD')
    req={} if get else _read(body)
    if not isinstance(req,dict):raise ValueError('Ожидается объект')
    with state.lock:
        if not get:folder.mkdir(exist_ok=True)
        if action=='list' and get:
            result=_library(folder)
        elif action=='save' and not get:
            result=_save(req,folder,state,validate)
        elif action=='stars' and not get:
            items=req.get('favorites')
            if not isinstance(items,list) or len(items)>256 or any(not isinstance(i,str) or not re.fullmatch(r'sb-\d{1,3}-\d{1,3}',i) for i in items):
                raise ValueError('Недопустимый шаблон в избранном')
            _write(folder/'favorites.json',_bytes(list(dict.fromkeys(items))))
            result={'ok':True}
        elif (action=='open' and get) or (action=='remove' and not get):
            ident=q.get('id',[''])[0] if get else req.get('id')
            if not isinstance(ident,str) or not re.fullmatch('[0-9a-f]{32}',ident):raise ValueError('Неверный шаблон')
            file=folder/(ident+'.zedit')
            if not file.is_file():raise ValueError('Шаблон уже удалён')
            _meta(file)
            if get:
                if file.stat().st_size>16*1024**2+4096:raise ValueError('Слишком большой шаблон')
                result=validate(_read(file.read_bytes().partition(b'\n')[2]))
                missing=[str(a.get('name','')) for a in result['assets'] if a['id'] not in state.paths or not Path(state.paths[a['id']]).is_file()]
                if missing:raise ValueError('Не найден исходник '+missing[0][:120])
            else:
                if req.get('confirmed') is not True:raise ValueError('Подтвердите удаление шаблона')
                file.unlink()
                result={'ok':True}
        else:return False
    h.sendb(_bytes(result))
    return True
