/* DAY secure cloud sync. Local records remain usable without internet. */
(()=>{
'use strict';
const SUPABASE_URL='https://ldpzftapeyblvrxpmzgu.supabase.co';
const SUPABASE_KEY='sb_publishable_llsPRa53MTUiBch3fy1S9g_bCAR-jlO';
const authRedirectUrl=()=>location.origin+location.pathname;
const SESSION_KEY='dayflowAuthSession';
const BASE_KEY='dayflowSyncBase';
const $=id=>document.getElementById(id);
let session=null, syncing=false, timer=null, lastRemoteAt=null;
const message=(s)=>{if($('cloudMessage'))$('cloudMessage').textContent=s};
const status=(title,detail,badge)=>{if($('cloudState'))$('cloudState').textContent=title;if($('cloudDetail'))$('cloudDetail').textContent=detail;if($('cloudBadge'))$('cloudBadge').textContent=badge};
const online=()=>navigator.onLine;
const readSession=()=>{try{session=JSON.parse(localStorage.getItem(SESSION_KEY)||'null')}catch{session=null}};
const LOCAL_OWNER_KEY='dayflowLocalOwner';
const storeSession=s=>{const owner=localStorage.getItem(LOCAL_OWNER_KEY),nextOwner=s?.user?.id;if(nextOwner&&owner&&owner!==nextOwner){db={tasks:[],bookings:[],transactions:[],notes:[],packages:[],projects:[],checks:[false,false,false,false,false],deleted:{}};localStorage.setItem('dayflowData',JSON.stringify(db));localStorage.removeItem(BASE_KEY);if(typeof render==='function')render();message('Switched account. Loaded a clean private workspace for this user.');}if(nextOwner)localStorage.setItem(LOCAL_OWNER_KEY,nextOwner);session=s;if(s)localStorage.setItem(SESSION_KEY,JSON.stringify(s));else localStorage.removeItem(SESSION_KEY);paintAuth();if(s?.access_token)window.dispatchEvent(new Event('dayflow-authenticated'))};
async function api(path,opts={},token){
 const headers={'apikey':SUPABASE_KEY,'Content-Type':'application/json',...(opts.headers||{})};
 if(token)headers.Authorization='Bearer '+token;
 const res=await fetch(SUPABASE_URL+path,{...opts,headers});
 const body=await res.text();let data=null;try{data=body?JSON.parse(body):null}catch{data=body}
 if(!res.ok)throw new Error(data?.msg||data?.message||data?.error_description||data?.error||data?.hint||('Cloud request failed ('+res.status+')'));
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
function normalize(data){const base={tasks:[],bookings:[],transactions:[],notes:[],packages:[],projects:[],checks:[false,false,false,false,false],deleted:{}};return {...base,...(data||{}),deleted:{...(data?.deleted||{})},tasks:Array.isArray(data?.tasks)?data.tasks:[],bookings:Array.isArray(data?.bookings)?data.bookings:[],transactions:Array.isArray(data?.transactions)?data.transactions:[],notes:Array.isArray(data?.notes)?data.notes:[],packages:Array.isArray(data?.packages)?data.packages:[],projects:Array.isArray(data?.projects)?data.projects:[],checks:Array.isArray(data?.checks)?data.checks:base.checks};}
function same(a,b){return JSON.stringify(a??null)===JSON.stringify(b??null)}
function mergeData(remote,local,base){
 const out=normalize(remote),mine=normalize(local),prior=base?normalize(base):null,conflicts=[];
 for(const key of ['tasks','bookings','transactions','notes','packages','projects']){
  const rm=new Map(out[key].map(x=>[String(x.id),x])), lm=new Map(mine[key].map(x=>[String(x.id),x]));
  const bm=new Map((prior?.[key]||[]).map(x=>[String(x.id),x]));
  const ids=new Set([...rm.keys(),...lm.keys(),...bm.keys()]);
  const merged=[];
  for(const id of ids){
   const r=rm.get(id),l=lm.get(id),b=bm.get(id);
   if(!prior){
    // On first connection, never overwrite an existing cloud record with an
    // untracked local copy. New local-only records are still uploaded.
    if(r)merged.push(r);else if(l)merged.push(l);
    continue;
   }
   const lc=!same(l,b), rc=!same(r,b);
   if(lc&&rc&&!same(l,r)){
    if(r)merged.push(r);
    conflicts.push(key+':'+id);
   }else if(lc){if(l)merged.push(l)}
   else if(rc){if(r)merged.push(r)}
   else if(r||l){merged.push(r??l)}
  }
  out[key]=merged;
 }
 // Deletions are tombstoned and win over stale copies on any device.
 out.deleted={...(out.deleted||{})};
 for(const key of ['tasks','bookings','transactions','notes','packages','projects']){
  out.deleted[key]=Array.from(new Set([...(out.deleted[key]||[]),...(mine.deleted?.[key]||[])].map(String)));
  const gone=new Set(out.deleted[key]);
  out[key]=out[key].filter(x=>!gone.has(String(x.id)));
 }
 if(prior){
  const localChecksChanged=!same(mine.checks,prior.checks),remoteChecksChanged=!same(normalize(remote).checks,prior.checks);
  out.checks=localChecksChanged&&!remoteChecksChanged?mine.checks:normalize(remote).checks;
  if(localChecksChanged&&remoteChecksChanged&&!same(mine.checks,normalize(remote).checks))conflicts.push('checklist');
 }else out.checks=remote?normalize(remote).checks:mine.checks;
 return {data:out,conflicts};
}
async function getRemote(token){
 const rows=await api('/rest/v1/dayflow_data?select=data,revision,updated_at&user_id=eq.'+encodeURIComponent(session.user.id),{},token);
 return Array.isArray(rows)&&rows.length?rows[0]:null;
}
async function putRemote(data,token,revision){
 const next=await api('/rest/v1/rpc/dayflow_sync_write',{method:'POST',body:JSON.stringify({p_data:data,p_expected_revision:revision||0})},token);
 lastRemoteAt=new Date().toISOString();
 return Number(next);
}
async function syncNow(){
 if(syncing)return; if(!session?.access_token){paintAuth();return}
 if(!online()){status('Offline — changes saved locally','Your changes will sync after internet returns.','QUEUED');return}
 syncing=true;status('Syncing your records…','Comparing this device with your cloud copy.','SYNC');
 try{
  const token=await accessToken(),remote=await getRemote(token);
  let base=null;try{base=JSON.parse(localStorage.getItem(BASE_KEY)||'null')}catch{base=null}
  const result=mergeData(remote?.data||null,db,base);
  db=result.data;localStorage.setItem('dayflowData',JSON.stringify(db));render();
  await putRemote(db,token,remote?.revision||0);
  localStorage.setItem(BASE_KEY,JSON.stringify(db));
  if(session?.user?.id)localStorage.setItem(LOCAL_OWNER_KEY,session.user.id);
  if(result.conflicts.length){
   status('Sync completed — review conflicts','Some records changed on both devices. Cloud versions were kept to prevent silent overwrites.','REVIEW');
   message('Potential conflicts: '+result.conflicts.slice(0,8).join(', ')+(result.conflicts.length>8?'…':'')+'. Compare the devices before editing those records again.');
  }else{
   status('All caught up','Your records are saved on this device and in your private cloud account.','SYNCED');
   message('Last successful sync: '+new Date().toLocaleString());
  }
 }catch(e){
  status('Sync needs attention','Your local records are safe. '+e.message,'PENDING');
  message('Cloud sync paused: '+e.message+(String(e.message).includes('DAY_SYNC_CONFLICT')?' Another device saved first. Tap Sync now to compare the latest cloud copy.':''));
 }finally{syncing=false}
}
window.dayflowAuth={async signIn(email,password){email=String(email||'').trim();if(!email||!password)throw new Error('Enter your email and password.');message('Signing in…');const s=await api('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})});if(s?.user&&!s.user.email_confirmed_at&&!s.user.confirmed_at){storeSession(null);throw new Error('Your email is not verified yet. Open the confirmation email, then sign in again.');}storeSession({...s,expires_at:Date.now()+(s.expires_in||3600)*1000});message('Signed in.');Promise.resolve().then(()=>syncNow()).catch(()=>{});return 'Signed in successfully.';},async createAccount(email,password){email=String(email||'').trim();if(!email)throw new Error('Enter your email address first.');if(!password||password.length<8)throw new Error('Use a password with at least 8 characters.');message('Creating your private DAY account…');const s=await api('/auth/v1/signup?redirect_to='+encodeURIComponent(authRedirectUrl()),{method:'POST',body:JSON.stringify({email,password})});if(s?.access_token&&s?.user&&(s.user.email_confirmed_at||s.user.confirmed_at)){storeSession({...s,expires_at:Date.now()+(s.expires_in||3600)*1000});message('Account created.');Promise.resolve().then(()=>syncNow()).catch(()=>{});return 'Account created. Your private workspace is ready.';}storeSession(null);return 'Account created. Check your email to confirm it, then sign in here.';},async resetPassword(email){if(!email)throw new Error('Enter your email address first.');await api('/auth/v1/recover?redirect_to='+encodeURIComponent(authRedirectUrl()),{method:'POST',body:JSON.stringify({email})});return 'Password reset email sent. Check your inbox and spam folder.'},async resendVerification(email){if(!email)throw new Error('Enter your email address first.');await api('/auth/v1/resend',{method:'POST',body:JSON.stringify({type:'signup',email})});return 'Verification email requested. Check your inbox and spam folder.'}};
window.dayflowQueueSync=()=>{
 if(!session?.access_token||!online())return;
 clearTimeout(timer);timer=setTimeout(syncNow,1300);
};
async function signIn(){
 const email=$('cloudEmail').value.trim(),password=$('cloudPassword').value;
 if(!email||!password)return message('Enter your email and password.');
 message('Signing in…');
 try{const s=await api('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})});
 if(s?.user&&!s.user.email_confirmed_at&&!s.user.confirmed_at){storeSession(null);message('Your email is not verified yet. Open the confirmation email, then sign in again. You can use Resend verification if needed.');return;}
 storeSession({...s,expires_at:Date.now()+(s.expires_in||3600)*1000});message('Signed in. Preparing your records…');await syncNow();}
 catch(e){message(e.message)}
}
async function signUp(){
 const email=$('cloudEmail').value.trim(),password=$('cloudPassword').value;
 if(!email||!password)return message('Enter your email and password.');
 if(password.length<8)return message('Use a password with at least 8 characters.');
 message('Creating your private DAY account…');
 try{const s=await api('/auth/v1/signup?redirect_to='+encodeURIComponent(authRedirectUrl()),{method:'POST',body:JSON.stringify({email,password})});
 if(s?.access_token&&s?.user&&(s.user.email_confirmed_at||s.user.confirmed_at)){storeSession({...s,expires_at:Date.now()+(s.expires_in||3600)*1000});message('Account created and email verified. Syncing your records…');await syncNow();}
 else{storeSession(null);message('Account created. Check your email to confirm it, then sign in here.');}}
 catch(e){message(e.message)}
}
function signOut(){if(!confirm('Sign out of DAY cloud sync? Your records will remain saved on this device and in your private cloud account.'))return;storeSession(null);$('authGate').hidden=false;$('.app').classList.add('auth-locked');gateSet('signin');$('gatePassword').value='';$('gateMessage').textContent='Signed out. Sign in to reopen your private workspace.';message('Signed out. Your local records remain on this device.');}
function onOnline(){paintAuth();if(session?.access_token)syncNow()}
function onOffline(){paintAuth();status('Offline — changes saved locally','DAY will sync when your connection returns.','QUEUED')}
if($('cloudSignIn'))$('cloudSignIn').addEventListener('click',signIn);
if($('cloudSignUp'))$('cloudSignUp').addEventListener('click',signUp);
if($('cloudSignOut'))$('cloudSignOut').addEventListener('click',signOut);
if($('cloudSyncNow'))$('cloudSyncNow').addEventListener('click',syncNow);
window.addEventListener('online',onOnline);window.addEventListener('offline',onOffline);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&session?.access_token&&online())syncNow()});
// Handle Supabase verification and recovery callbacks without treating a reset link as normal sign-in.
async function finishRecovery(accessToken){
 const gate=$('authGate'),side=gate?.querySelector('.auth-form-side');
 if(!gate||!side){message('Password recovery opened. Please request a new reset link and open it in DAY.');return}
 gate.hidden=false;$('.app')?.classList.add('auth-locked');
 const original=side.innerHTML;
 side.innerHTML='<h2>Choose a new password</h2><p class="muted">Your reset link is verified. Set a new password to finish recovery.</p><form id="dayflowRecoveryForm"><label>New password<input id="dayflowNewPassword" type="password" autocomplete="new-password" minlength="8" required placeholder="At least 8 characters"></label><label>Confirm new password<input id="dayflowConfirmPassword" type="password" autocomplete="new-password" minlength="8" required placeholder="Repeat your password"></label><button class="primary" type="submit">Update password</button></form><div class="auth-message" id="dayflowRecoveryMessage" aria-live="polite"></div><div class="auth-switch"><button id="dayflowRecoveryBack" type="button">Back to sign in</button></div>';
 return new Promise(resolve=>{
  $('dayflowRecoveryBack').onclick=()=>{side.innerHTML=original;resolve(false)};
  $('dayflowRecoveryForm').onsubmit=async e=>{
   e.preventDefault();const a=$('dayflowNewPassword').value,b=$('dayflowConfirmPassword').value,msg=$('dayflowRecoveryMessage');
   if(a.length<8){msg.textContent='Use at least 8 characters.';return}
   if(a!==b){msg.textContent='Passwords do not match. Please try again.';return}
   msg.textContent='Updating password securely…';
   try{await api('/auth/v1/user',{method:'PUT',body:JSON.stringify({password:a})},accessToken);side.innerHTML=original;message('Password updated successfully. Please sign in with your new password.');resolve(true)}
   catch(err){msg.textContent='Could not update password: '+err.message}
  };
 });
}
async function handleAuthReturn(){
 const q=new URLSearchParams(location.search),h=new URLSearchParams(location.hash.replace(/^#/ ,''));
 const tokenHash=q.get('token_hash'),type=q.get('type')||h.get('type');
 if(tokenHash&&type){
  try{const verified=await api('/auth/v1/verify',{method:'POST',body:JSON.stringify({token_hash:tokenHash,type})});
   if(verified?.access_token){
    if(type==='recovery'){await finishRecovery(verified.access_token);storeSession(null);}
    else{storeSession({...verified,expires_at:Date.now()+(verified.expires_in||3600)*1000});message('Email verified. Your DAY account is ready.');}
   }else message('Email link accepted. Return to sign in to continue.');
  }catch(e){message('Email link could not be confirmed: '+e.message+'. You can request a fresh verification email.');}
  history.replaceState({},document.title,location.pathname);
 }else if(h.get('access_token')){
  const expires=Number(h.get('expires_in')||3600);
  const pending={access_token:h.get('access_token'),refresh_token:h.get('refresh_token')||'',token_type:h.get('token_type')||'bearer',expires_at:Date.now()+expires*1000};
  try{
   const user=await api('/auth/v1/user',{},pending.access_token);
   if(type==='recovery'){await finishRecovery(pending.access_token);storeSession(null);}
   else{storeSession({...pending,user});message('Email link confirmed. Signing you in…');}
  }catch(e){message('Link accepted, but session setup needs a sign-in: '+e.message)}
  history.replaceState({},document.title,location.pathname);
 }else if(q.get('error_description')){message(decodeURIComponent(q.get('error_description').replace(/\\+/g,' ')));history.replaceState({},document.title,location.pathname)}
}
readSession();paintAuth();
const authCallbackPending=new URLSearchParams(location.search).has('token_hash')||new URLSearchParams(location.search).has('error_description')||new URLSearchParams(location.hash.replace(/^#/ ,'' )).has('access_token');
handleAuthReturn();
if(session?.access_token&&!authCallbackPending){
 const savedOwner=localStorage.getItem(LOCAL_OWNER_KEY);
 if(session.user?.id&&savedOwner&&savedOwner!==session.user.id){
  storeSession(null);message('Saved account does not match this device workspace. Please sign in again.');
 }else{
  // Restore the authenticated workspace immediately on reload. Previously, a
  // saved online session started sync but did not unlock the app shell until a
  // later auth event, leaving returning users stuck on the sign-in screen.
  window.dispatchEvent(new Event('dayflow-authenticated'));
  if(online())setTimeout(syncNow,500);
 }
}
})();