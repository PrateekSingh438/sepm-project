import fs from 'node:fs';
import path from 'node:path';
import {performance} from 'node:perf_hooks';
import {rolePages,lookupEndpoints} from '../frontend/src/config/pages.js';
const base=process.env.SMOKE_API_URL||'http://127.0.0.1:5000/api';
const accounts={ADMIN:'admin',WARDEN:'warden',STUDENT:'asha',MESS_MANAGER:'mess',SECURITY:'security',MAINTENANCE:'maintenance'};
const checks=[];
async function check(role,url,token,expected=200){const start=performance.now();try{const r=await fetch(base+url,{headers:token?{Authorization:'Bearer '+token}:{}});const body=await r.json();checks.push({id:'HTTP'+String(checks.length+1).padStart(3,'0'),role,url,expected,status:r.status,passed:r.status===expected&&body.success===(expected===200),durationMs:Number((performance.now()-start).toFixed(2)),records:Array.isArray(body.data)?body.data.length:body.data?.items?.length??null});}catch(e){checks.push({role,url,expected,passed:false,error:e.message});}}
await check('PUBLIC','/health');await check('PUBLIC','/ready');await check('PUBLIC','/users',null,401);
for(const[role,key]of Object.entries(accounts)){
 const r=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:key+'@hostel.test',password:'password'})});
 const data=await r.json();if(r.status!==200)throw new Error('Demo login failed for '+role);const token=data.data.token;
 await check(role,'/auth/me',token);
 for(const url of new Set(rolePages[role].map(p=>p.endpoint)))await check(role,url,token);
 const sources=new Set(rolePages[role].flatMap(p=>[...p.fields,...(p.filters||[]),...(p.actions||[]).flatMap(a=>a.fields)]).map(f=>f.source));
 for(const source of sources)if(lookupEndpoints[source])await check(role,lookupEndpoints[source],token);
 if(role!=='ADMIN')await check(role,'/users',token,403);
}
const ui=await fetch(process.env.SMOKE_UI_URL||'http://127.0.0.1:5173');const html=await ui.text();checks.push({id:'HTTP-UI',role:'PUBLIC',url:'frontend shell',expected:200,status:ui.status,passed:ui.status===200&&html.includes('id="root"')});
const result={executedAt:new Date().toISOString(),scope:'Live local HTTP and role-configured endpoints; no browser interactions',total:checks.length,passed:checks.filter(c=>c.passed).length,failed:checks.filter(c=>!c.passed).length,maxApiMs:Math.max(...checks.map(c=>c.durationMs||0)),checks};
const out=process.argv[2]||'smoke-results.json';fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(result,null,2));console.log(JSON.stringify({total:result.total,passed:result.passed,failed:result.failed,maxApiMs:result.maxApiMs}));if(result.failed)process.exitCode=1;
