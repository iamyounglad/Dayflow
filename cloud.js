/* DAYFLOW secure cloud sync. Local records remain usable without internet. */
(()=>{
'use strict';
const SUPABASE_URL='https://ldpzftapeyblvrxpmzgu.supabase.co';
const SUPABASE_KEY='sb_publishable_llsPRa53MTUiBch3fy1S9g_bCAR-jlO';
const SESSION_KEY='dayflowAuthSession';
const $=id=>document.getElementById(id);
let session=null, syncing=false, timer=null, lastRemoteAt=null;
const message=(s)=>{if($('cloudMessage'))$('cloudMessage').textContent=s};
const status=(title,detail,badge)=>{if($('cloudState'))$('cloudState').textContent=title;if($('cloudDetail'))$('cloudDetail').textContent=detail;if($('cloudBadge'))$('cloudBadge').textContent=badge};
const online=()=>navigator.onLine;
const readSession=()=>{try{session=JSON.parse(localStorage.getItem(SESSION_KEY)||'null')}catch{session=null}};
const storeSession=s=>{session=s; if(s)localStorage.setItem(SESSION_KEY,JSON.stringify(s));else localStorage.removeItem(SESSION_KEY);paintAuth()};
async function api(path,opts={},token){
 const headers={'apikey':SUPABASE_KEY,'Content-Type':'application/json',...(opts.headers||{})};
 if(token)headers.Authorization='Bearer '+token;
 const res=await fetch(SUPABASE_URL+path,{...opts,headers});
 const body=await res.text();let data=null;try{data=body?JSON.parse(body):null}catch{data=body}
 if(!res.ok)throw new Error(data?.msg||data?.message||data?.error_description||data?.hint||('Cloud request failed ('+res.status+')'));
 return data;
}
async function accessToken(){
 if(!session?.access_token)throw new Error('Please sign in again.');
 if(session.expires_at&&Date.now()<session.expires_at-60000)return session.access_token;
 if(!session.refresh_token)throw new Error('Your session expired. Please sign in again.');
 const fresh=await api('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:session.refresh_token})});
 storeSession({...fresh,expires_at:Date.now()+(fresh.expires_in||3600)*1000});
 return session.access_token;
}
function paintAuth(){
 const signed=!!session?.access_token;
 if($('authForms'))$('authForms').hidden=signed;
 if($('signedIn'))$('signedIn').hidden=!signed;
 if($('cloudUser'))$('cloudUser').textContent=session?.user?.email||'';
 if(signed){status(online()?'Account connected':'Offline — changes saved locally',online()?'Cloud sync is available.':'Reconnect to sync pending changes.',online()?'ONLINE':'QUEUED')}
 else status(online()?'Offline storage ready':'No internet connection','Sign in to turn on secure cloud sync.','LOCAL');
}
function normalize(data){const base={tasks:[],bookings:[],transactions:[],notes:[],packages:[],checks:[false,false,false,false,false],deleted:{}};return {...base,...(data||{}),deleted:{...(data?.deleted||{})},tasks:Array.isArray(data?.tasks)?data.tasks:[],bookings:Array.isArray(data?.bookings)?data.bookings:[],transactions:Array.isArray(data?.transactions)?data.transactions:[],notes:Array.isArray(data?.notes)?data.notes:[],packages:Array.isArray(data?.packages)?data.packages:[],checks:Array.isArray(data?.checks)?data.checks:base.checks};}
function mergeData(remote,local){
 const out=normalize(remote),mine=normalize(local);
 for(const key of ['tasks','bookings','transactions','notes','packages']){
  const map=new Map((out[key]||[]).map(x=>[String(x.id),x]));
  for(const x of mine[key]||[])map.set(String(x.id),x);
  out[key]=Array.from(map.values());
 }
 out.deleted={...(out.deleted||{})};
 for(const key of ['tasks','bookings','transactions','notes','packages']){
  out.deleted[key]=Array.from(new Set([...(out.deleted[key]||[]),...(mine.deleted?.[key]||[])].map(String)));
  const gone=new Set(out.deleted[key]);
  out[key]=out[key].filter(x=>!gone.has(String(x.id)));
 }
 out.checks=mine.checks||out.checks;
 return out;
}
async function getRemote(token){
 const rows=await api('/rest/v1/dayflow_data?select=data,revision,updated_at&user_id=eq.'+encodeURIComponent(session.user.id),{},token);
 return Array.isArray(rows)&&rows.length?rows[0]:null;
}
async function putRemote(data,token,revision){
 const row={user_id:session.user.id,data,revision,updated_at:new Date().toISOString()};
 await api('/rest/v1/dayflow_data?on_conflict=user_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(row)},token);
 lastRemoteAt=row.updated_at;
}
async function syncNow(){
 if(syncing)return; if(!session?.access_token){paintAuth();return}
 if(!online()){status('Offline — changes saved locally','Your changes will sync after internet returns.','QUEUED');return}
 syncing=true;status('Syncing your records…','Checking cloud changes before updating.','SYNC');
 try{
  const token=await accessToken(),remote=await getRemote(token);
  const merged=remote?mergeData(remote.data,db):normalize(db);
  db=merged;localStorage.setItem('dayflowData',JSON.stringify(db));render();
  await putRemote(db,token,(remote?.revision||0)+1);
  status('All caught up','Your records are saved on this device and in your private cloud account.','SYNCED');
  message('Last successful sync: '+new Date().toLocaleString());
 }catch(e){
  status('Sync needs attention','Your local records are safe. '+e.message,'PENDING');
  message('Cloud sync paused: '+e.message);
 }finally{syncing=false}
}
window.dayflowQueueSync=()=>{
 if(!session?.access_token||!online())return;
 clearTimeout(timer);timer=setTimeout(syncNow,1300);
};
async function signIn(){
 const email=$('cloudEmail').value.trim(),password=$('cloudPassword').value;
 if(!email||!password)return message('Enter your email and password.');
 message('Signing in…');
 try{const s=await api('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})});
 storeSession({...s,expires_at:Date.now()+(s.expires_in||3600)*1000});message('Signed in. Preparing your records…');await syncNow();}
 catch(e){message(e.message)}
}
async function signUp(){
 const email=$('cloudEmail').value.trim(),password=$('cloudPassword').value;
 if(!email||!password)return message('Enter your email and password.');
 if(password.length<8)return message('Use a password with at least 8 characters.');
 message('Creating your private DAYFLOW account…');
 try{const s=await api('/auth/v1/signup',{method:'POST',body:JSON.stringify({email,password})});
 if(s?.access_token){storeSession({...s,expires_at:Date.now()+(s.expires_in||3600)*1000});message('Account created. Syncing your records…');await syncNow();}
 else message('Account created. Check your email to confirm it, then sign in here.');}
 catch(e){message(e.message)}
}
function signOut(){if(!confirm('Sign out of DAYFLOW cloud sync? Your records will remain on this device.'))return;storeSession(null);message('Signed out. Your local records are unchanged.');}
function onOnline(){paintAuth();if(session?.access_token)syncNow()}
function onOffline(){paintAuth();status('Offline — changes saved locally','DAYFLOW will sync when your connection returns.','QUEUED')}
if($('cloudSignIn'))$('cloudSignIn').addEventListener('click',signIn);
if($('cloudSignUp'))$('cloudSignUp').addEventListener('click',signUp);
if($('cloudSignOut'))$('cloudSignOut').addEventListener('click',signOut);
if($('cloudSyncNow'))$('cloudSyncNow').addEventListener('click',syncNow);
window.addEventListener('online',onOnline);window.addEventListener('offline',onOffline);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&session?.access_token&&online())syncNow()});
readSession();paintAuth();
if(session?.access_token&&online())setTimeout(syncNow,500);
})();