"""Launch the bundled localhost editor in a dedicated Chromium app window where available."""
import os, shutil, subprocess, sys, webbrowser
from pathlib import Path
def candidates(platform=sys.platform):
    if platform.startswith('win'):
        bases=[Path(os.environ[k]) for k in ('ProgramFiles(x86)','ProgramFiles','LOCALAPPDATA') if os.environ.get(k)]
        return [root/name for name in ('Microsoft/Edge/Application/msedge.exe','Google/Chrome/Application/chrome.exe') for root in bases]
    if platform=='darwin':
        bases=[Path('/Applications'),Path.home()/'Applications']
        return [root/(app+'.app')/'Contents/MacOS'/app for app in ('Google Chrome','Microsoft Edge','Chromium') for root in bases]
    return [Path(x) for x in (shutil.which(n) for n in ('chromium','chromium-browser','google-chrome','microsoft-edge')) if x]
def launch(url,root,ordinary=False):
    if not ordinary:
        for exe in candidates():
            if not exe.is_file():continue
            try:
                subprocess.Popen([str(exe),'--app='+url,'--user-data-dir='+str(Path(root)/'editor-window'),'--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-sync','--window-size=1440,900'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,stdin=subprocess.DEVNULL)
                return 'app-window'
            except OSError:continue
    webbrowser.open(url);return 'browser'
