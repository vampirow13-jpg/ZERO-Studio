"""Lifetime guard for the Windows embedded desktop, executed by ZERO.exe."""
import os, sys, threading, subprocess
from pathlib import Path
def windows_job():
    import ctypes as C
    from ctypes import wintypes as W
    k=C.WinDLL('kernel32',use_last_error=True)
    # JOBOBJECT_EXTENDED_LIMIT_INFORMATION uses ABI-aligned SIZE_T and 64-bit I/O totals.
    class Basic(C.Structure):
        _fields_=[('ProcessTime',C.c_int64),('JobTime',C.c_int64),('Flags',W.DWORD),('MinWS',C.c_size_t),('MaxWS',C.c_size_t),('Active',W.DWORD),('Affinity',C.c_size_t),('Priority',W.DWORD),('Scheduling',W.DWORD)]
    class Extended(C.Structure):
        _fields_=[('Basic',Basic),('Io',C.c_uint64*6),('ProcessLimit',C.c_size_t),('JobLimit',C.c_size_t),('PeakProcess',C.c_size_t),('PeakJob',C.c_size_t)]
    k.CreateJobObjectW.argtypes=[W.LPVOID,W.LPCWSTR];k.CreateJobObjectW.restype=W.HANDLE
    k.SetInformationJobObject.argtypes=[W.HANDLE,C.c_int,W.LPVOID,W.DWORD];k.SetInformationJobObject.restype=W.BOOL
    k.GetCurrentProcess.restype=W.HANDLE
    k.AssignProcessToJobObject.argtypes=[W.HANDLE,W.HANDLE];k.AssignProcessToJobObject.restype=W.BOOL
    k.TerminateJobObject.argtypes=[W.HANDLE,W.UINT];k.TerminateJobObject.restype=W.BOOL
    j=k.CreateJobObjectW(None,None);lim=Extended();lim.Basic.Flags=0x2000 # JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
    if not j or not k.SetInformationJobObject(j,9,C.byref(lim),C.sizeof(lim)) or not k.AssignProcessToJobObject(j,k.GetCurrentProcess()):raise C.WinError(C.get_last_error())
    old=subprocess.Popen
    class QuietProcess(old):
        def __init__(self,*args,**kwargs):
            kwargs['creationflags']=kwargs.get('creationflags',0)|subprocess.CREATE_NO_WINDOW
            super().__init__(*args,**kwargs)
    subprocess.Popen=QuietProcess
    return lambda:k.TerminateJobObject(j,0)
def main():
    if sys.platform=='win32':stop=windows_job()
    else:stop=lambda:os._exit(0)  # Development GUI smoke only: no Linux distribution built.
    # Electron keeps stdin open for the entire GUI lifetime, including through window minimization.
    def parent_pipe():
        try:
            while sys.stdin.buffer.read(1):pass
        finally:stop()
    threading.Thread(target=parent_pipe,daemon=True).start()
    sys.path.insert(0,str(Path(__file__).resolve().parent))
    from app import main as server
    server()
if __name__=='__main__':main()
