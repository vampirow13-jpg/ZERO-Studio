"""Per-profile keyboard map. An action identifier and a physical chord are inert data."""
import json, re, uuid, os
def handle(h,key,q,state,body,binary,validate):
    if key!='/api/zero/keymap/profile':return False
    f=state.root/'shortcuts.zero.json'
    with state.lock:
        if h.command=='POST':
            if len(body)>28000:raise ValueError('Набор сочетаний слишком велик')
            obj=json.loads(body)
            if not isinstance(obj,dict) or obj.get('version')!=1 or not isinstance(obj.get('bindings'),dict) or len(obj['bindings'])>180:raise ValueError('Неверный формат клавиш ZERO')
            seen=set()
            for k,v in obj['bindings'].items():
                if not isinstance(k,str) or not re.fullmatch(r'[a-zA-Z][A-Za-z0-9_.-]{0,64}',k) or not isinstance(v,str) or len(v)>55:raise ValueError('Некорректная запись клавиш')
                if v and (not re.fullmatch(r'(?:Ctrl\+)?(?:Alt\+)?(?:Shift\+)?(?:Key[A-Z]|Digit[0-9]|F(?:[1-9]|1[0-9]|2[0-4])|Arrow(?:Left|Right|Up|Down)|Space|Enter|Escape|Home|End|PageUp|PageDown|Delete|Backspace|Equal|Minus|BracketLeft|BracketRight|Slash|Backslash|Comma|Period|Semicolon|Quote|Backquote|Insert|Numpad(?:Add|Subtract|[0-9]))',v) or v in seen):raise ValueError('Некорректное или повторяющееся сочетание')
                if v:seen.add(v)
            tmp=f.with_suffix('.'+uuid.uuid4().hex+'.tmp');tmp.write_text(json.dumps({'version':1,'bindings':obj['bindings']},ensure_ascii=False),'utf8');os.replace(tmp,f)
        h.sendb(f.read_bytes() if f.is_file() else b'{"version":1,"bindings":{}}')
    return True
