// Draws SVG files to PNG: electron sheet.js '{"list":[[svg,png,w,h],...]}' (or {"sheet":out,"files":[...],"cell":300,"cols":6,"bg":"#fff"})
const {app,BrowserWindow,ipcMain}=require('electron'),path=require('path'),fs=require('fs'),job=fs.readFileSync(process.argv[process.argv.length-1],'utf8');app.dock&&app.dock.hide();
ipcMain.on('done',()=>app.exit(0));ipcMain.on('say',(e,s)=>{console.log(s);app.exit(1)});ipcMain.on('job',e=>{e.returnValue=job});
app.whenReady().then(()=>{const w=new BrowserWindow({show:false,webPreferences:{nodeIntegration:true,contextIsolation:false}});w.loadFile(path.join(__dirname,'sheet.html'))});
