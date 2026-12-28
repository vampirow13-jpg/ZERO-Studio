"""Declared local endpoints. No dynamic imports from a request or filesystem paths from clients."""
from importlib import import_module
ROUTES={'visual':'visual05','keymap':'keyprefs05','settings':'settings05','home':'home05','reverse':'reverse05','dsp':'dsp05','export':'export05','caption':'captions05','transform':'transform05','speed':'speed05','effects':'effects05','media':'media05','covers':'covers05','audio':'audio05','player':'player05'}
ROUTES.update(template20='template20',text='text05',still15='frames15',speech15='speech15')
def dispatch(h,key,q,state,body,binary,validate):
    route=key[10:].split('/',1)[0]
    name=ROUTES.get(route)
    if not name:return False
    try:mod=import_module(name)
    except ModuleNotFoundError as e:
        if e.name==name:return False
        raise
    return mod.handle(h,key,q,state,body,binary,validate)
