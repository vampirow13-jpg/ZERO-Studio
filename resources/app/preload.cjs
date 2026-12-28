'use strict';
// Sandbox bridge. The renderer sees action+opaque IDs, never filesystem or IPC primitives.
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('zeroDesktop',Object.freeze({
 cache20:clean=>ipcRenderer.invoke('zero:cache20',clean===true),
 access17:(kind,value)=>ipcRenderer.invoke('zero:access17',kind,value),
 cancelPublish07:()=>ipcRenderer.invoke('zero:cancelPublish07'),
 creator08:(id,client,secret)=>ipcRenderer.invoke('zero:creator08',id,client,secret),
 publish06:(id,options)=>ipcRenderer.invoke('zero:publish06',id,options),
 key06:key=>ipcRenderer.invoke('zero:key06',key),agent06:q=>ipcRenderer.invoke('zero:agent06',q),cancelAgent08:()=>ipcRenderer.invoke('zero:cancelAgent08'),
 switch06:(edit,project,id,steps)=>ipcRenderer.invoke('zero:switch06',edit,project,id,steps),
 receive06:fn=>ipcRenderer.on('zero:session06',(_,p,id,steps)=>fn(p,id,steps)),
 producer06:()=>ipcRenderer.invoke('zero:producer06'),
 pickProject13:()=>ipcRenderer.invoke('zero:pick-project13'),
 storageInfo:()=>ipcRenderer.invoke('zero:storage-info'),chooseStorage:kind=>ipcRenderer.invoke('zero:storage-pick',kind),saveStorage:change=>ipcRenderer.invoke('zero:storage-save',change),
 showProject:id=>ipcRenderer.invoke('zero:project',id),showMedia:id=>ipcRenderer.invoke('zero:media',id),
 chooseExportFolder:()=>ipcRenderer.invoke('zero:pick-export'),exportFolderSpace:token=>ipcRenderer.invoke('zero:folder-space',token),saveExport:(id,name,token)=>ipcRenderer.invoke('zero:save-export',id,name,token),
 openExport:id=>ipcRenderer.invoke('zero:open-export',id),showExport:id=>ipcRenderer.invoke('zero:show-export',id)
}));
