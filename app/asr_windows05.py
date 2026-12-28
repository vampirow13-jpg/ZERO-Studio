"""Windows speech runtime selection. The default portable worker only requires in-box Windows UCRT."""
from pathlib import Path
import os,shutil,subprocess
VC_LINK='https://aka.ms/vc14/vc_redist.x64.exe'
class NativeLoadError(RuntimeError): pass
def dll_failure(n):
    return isinstance(n,int) and ((n&0xffffffff) in {0xc0000135,0xc0000139,0xc000007b,0xc000001d} or n in {126,127,193})
def guidance(n):
    return ('Windows не запустила локальный модуль субтитров (код 0x%08X). ' % (n&0xffffffff)+
    'Укажите путь к whisper-cli.exe в REDCON_WHISPER_CLI или добавьте папку с ним в PATH. '
    'Обычный монтаж по-прежнему доступен. Запасному модулю может потребоваться официальный Microsoft Visual C++ Redistributable x64: '
    +VC_LINK+'. Для автономного ПК можно заранее перенести установщик с сайта Microsoft. Не скачивайте отдельные DLL.')
def choices(root,vendor,override=None,windows=None):
    if windows is None:windows=os.name=='nt'
    if not windows or override:return [vendor] if vendor else []
    portable=Path(root)/'asr-portable'/'whisper-cli.exe'
    return ([[str(portable.resolve())]] if portable.is_file() else [])+([vendor] if vendor and (not portable.is_file() or vendor!=[str(portable.resolve())]) else [])
def model_arg(path,work,alias,windows=None):
    if windows is None:windows=os.name=='nt'
    if not windows or str(path).isascii():return str(path)
    # Upstream CLI uses narrow main(). Directory is passed to CreateProcessW as cwd;
    # non-ASCII argument paths are replaced by ASCII aliases inside that directory.
    target=Path(work)/alias
    try:os.link(path,target)
    except OSError:
        if shutil.disk_usage(work).free<Path(path).stat().st_size+16*1024**2:
            raise ValueError('Не хватает места, чтобы подготовить локальную модель. Освободите место в профиле ZERO.')
        shutil.copyfile(path,target)
    return alias
def infer(candidates,argv,job,work,runner):
    for i,prefix in enumerate(candidates):
        try:
            job['worker']=Path(prefix[0]).parent.name+'/'+Path(prefix[0]).name
            runner(prefix+argv,job,work,True);return
        except NativeLoadError:
            if i+1>=len(candidates):raise
            if job.get('_cancel'):raise InterruptedError('Cancelled')
    raise ValueError('Не найден локальный модуль распознавания. Распакуйте весь комплект ZERO.')
