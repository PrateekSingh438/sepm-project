import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const temp=path.join(root,'tmp'),cluster=path.join(temp,'postgres'),stateFile=path.join(temp,'demo-processes.json');
if(!cluster.startsWith(root+path.sep))throw new Error('Demo database must stay inside the project.');
fs.mkdirSync(temp,{recursive:true});
function run(file,args,options={}){const result=spawnSync(file,args,{cwd:root,env:process.env,windowsHide:true,encoding:'utf8',stdio:'inherit',...options});if(result.error)throw result.error;if(result.status!==0)throw new Error(path.basename(file)+' failed ('+result.status+')');return result.stdout?.trim();}
function pgBin(){const base='C:/Program Files/PostgreSQL';const candidates=fs.existsSync(base)?fs.readdirSync(base).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true})).map(v=>path.join(base,v,'bin')):[];const found=candidates.find(p=>fs.existsSync(path.join(p,'pg_ctl.exe')));if(!found)throw new Error('Install PostgreSQL first or use the manual README setup.');return found;}
function born(pid){return execFileSync('powershell.exe',['-NoProfile','-Command','(Get-Process -Id '+Number(pid)+').StartTime.ToUniversalTime().Ticks.ToString()'],{windowsHide:true,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();}
function npm(args,cwd){run(process.env.ComSpec||'cmd.exe',['/d','/s','/c','npm.cmd '+args.join(' ')],{cwd});}
function stopWeb(){if(!fs.existsSync(stateFile))return;const state=JSON.parse(fs.readFileSync(stateFile,'utf8'));for(const entry of state.processes){try{if(born(entry.pid)===entry.born)process.kill(entry.pid);}catch{}}}
if(process.argv.includes('--stop')){
 stopWeb();
 if(process.argv.includes('--stop-db'))run(path.join(pgBin(),'pg_ctl.exe'),['-D',cluster,'-w','stop']);
 console.log('Stopped matching demo web processes.'+(process.argv.includes('--stop-db')?' Database stopped.':' Local database retained; add --stop-db to stop it.'));
}else{
 if(process.platform!=='win32')throw new Error('This optional launcher is for Windows; use README setup on other systems.');
 const pg=pgBin(),ctl=path.join(pg,'pg_ctl.exe');
 if(!fs.existsSync(path.join(cluster,'PG_VERSION')))run(path.join(pg,'initdb.exe'),['-D',cluster,'-U','hostel_dev','-A','trust','--encoding=UTF8','--locale=C']);
 const status=spawnSync(path.join(pg,'psql.exe'),['-h','127.0.0.1','-p','55432','-U','hostel_dev','-d','postgres','-tAc','SELECT 1'],{windowsHide:true,stdio:'ignore'});
 if(status.status!==0)run(ctl,['-D',cluster,'-l',path.join(temp,'postgres.log'),'-o','-p 55432 -h 127.0.0.1','-w','start']);
 for(const name of ['hostel_endsem','hostel_endsem_test']){
  const found=run(path.join(pg,'psql.exe'),['-h','127.0.0.1','-p','55432','-U','hostel_dev','-d','postgres','-tAc',`SELECT 1 FROM pg_database WHERE datname='${name}'`],{stdio:['ignore','pipe','inherit']});
  if(!found)run(path.join(pg,'createdb.exe'),['-h','127.0.0.1','-p','55432','-U','hostel_dev',name]);
 }
 const local=path.join(root,'backend','.env.local');
 if(!fs.existsSync(local))fs.writeFileSync(local,'PORT=5000\nHOST=127.0.0.1\nDATABASE_URL=postgres://hostel_dev@127.0.0.1:55432/hostel_endsem\nDATABASE_URL_TEST=postgres://hostel_dev@127.0.0.1:55432/hostel_endsem_test\nJWT_SECRET='+crypto.randomBytes(32).toString('hex')+'\nJWT_EXPIRES_IN=8h\n');
 Object.assign(process.env,{DATABASE_URL:'postgres://hostel_dev@127.0.0.1:55432/hostel_endsem',DATABASE_URL_TEST:'postgres://hostel_dev@127.0.0.1:55432/hostel_endsem_test',PORT:'5000',HOST:'127.0.0.1',npm_config_cache:path.join(temp,'npm-cache')});
 for(const folder of ['backend','frontend'])if(!fs.existsSync(path.join(root,folder,'node_modules')))npm(['ci'],path.join(root,folder));
 for(const task of ['db:setup','db:setup:test','db:seed'])npm(['run',task],path.join(root,'backend'));
 if(fs.existsSync(stateFile)){
  const old=JSON.parse(fs.readFileSync(stateFile,'utf8'));
  if(old.processes.some(entry=>{try{return born(entry.pid)===entry.born;}catch{return false;}}))throw new Error('Demo processes already running. Open http://127.0.0.1:5173 or run this launcher with --stop first.');
 }
 const children=[];
 function launch(label,args,cwd){const output=fs.openSync(path.join(temp,'demo-'+label+'.log'),'w'),error=fs.openSync(path.join(temp,'demo-'+label+'-error.log'),'w');const child=spawn(process.execPath,args,{cwd,env:process.env,detached:true,windowsHide:true,stdio:['ignore',output,error]});fs.closeSync(output);fs.closeSync(error);children.push(child);const entry={pid:child.pid,born:born(child.pid)};child.unref();return entry;}
 const processes=[launch('api',[path.join(root,'backend','src','server.js')],path.join(root,'backend')),launch('web',[path.join(root,'frontend','node_modules','vite','bin','vite.js'),'--host','127.0.0.1','--port','5173','--strictPort'],path.join(root,'frontend'))];
 fs.writeFileSync(stateFile,JSON.stringify({processes},null,2));
 let ready=false;
 for(let i=0;i<20;i++){try{if(children.some(c=>c.exitCode!==null))throw new Error('A demo process exited');const api=await fetch('http://127.0.0.1:5000/api/ready'),web=await fetch('http://127.0.0.1:5173');if(api.ok&&web.ok){ready=true;break;}}catch{}await new Promise(resolve=>setTimeout(resolve,500));}
 if(!ready){stopWeb();throw new Error('Demo did not become ready; inspect tmp/demo-*-error.log.');}
 console.log('HostelDesk ready: http://127.0.0.1:5173');
 console.log('Sample accounts: admin, warden, asha, mess, security, maintenance @hostel.test; password: password');
}
