// npx electron render.js '{"W":1920,"H":1080,"fps":60,"n":8,"out":"film.mp4"}'   or with "stills":[1,2,3],"cols":3
const {app,BrowserWindow,ipcMain}=require('electron'),path=require('path');const job=process.argv.find(a=>a.startsWith('{'));
app.disableHardwareAcceleration=()=>{};app.commandLine.appendSwitch('disable-renderer-backgrounding');app.dock&&app.dock.hide();
ipcMain.on('say',(e,s)=>console.log(s));ipcMain.on('done',()=>app.exit(0));ipcMain.on('fail',()=>app.exit(1));
app.whenReady().then(()=>{const w=new BrowserWindow({show:false,width:400,height:300,webPreferences:{nodeIntegration:true,contextIsolation:false,backgroundThrottling:false}});w.webContents.on('console-message',(e)=>console.log('page:',e.message||e));w.loadFile(path.join(__dirname,'page.html'),{hash:encodeURIComponent(job)})});
