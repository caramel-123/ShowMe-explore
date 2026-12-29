// npx electron art.js — draws the front and back of the shirt, laid flat, from the logo's own measurements
const {app,BrowserWindow,ipcMain}=require('electron'),path=require('path');app.dock&&app.dock.hide();ipcMain.on('say',(e,s)=>console.log(s));ipcMain.on('done',()=>app.exit(0));ipcMain.on('fail',()=>app.exit(1));
app.whenReady().then(()=>new BrowserWindow({show:false,webPreferences:{nodeIntegration:true,contextIsolation:false}}).loadFile(path.join(__dirname,'art.html')));
