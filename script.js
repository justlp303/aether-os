const appInfo={ai:"Aether AI",files:"File Manager",mail:"Aether Mail",video:"Aether Video",browser:"Browser",notes:"Notes",calculator:"Calculator",calendar:"Calendar",tasks:"Tasks",settings:"Settings",system:"System Info",account:"Aether Account"};
const win=document.querySelector("#app-window"),winTitle=document.querySelector("#window-name"),content=document.querySelector("#window-content");let current=null;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
function panel(title,description){const p=el("section","app-panel");p.append(el("h2","",title),el("p","muted",description));return p}
function openApp(id){if(!appInfo[id])return;current=id;winTitle.textContent=appInfo[id];content.replaceChildren();win.hidden=false;
 if(id==="ai"){const f=el("iframe","ai-frame");f.title="Aether AI";f.src="https://aetherai32.netlify.app/";f.allow="clipboard-read; clipboard-write";content.append(f)}
 else if(id==="files")renderFiles();
 else if(id==="notes")renderNotes();
 else if(id==="calculator")renderCalc();
 else if(id==="browser")renderBrowser();
 else if(id==="tasks")renderTasks();
 else if(id==="calendar")renderCalendar();
 else if(id==="settings")renderSettings();
 else if(id==="system")renderSystem();
 else if(id==="account")renderAccount();
 else if(id==="mail"||id==="video"){const p=panel(id==="mail"?"Aether Mail":"Aether Video",id==="mail"?"Your account mail app is planned around your Aether OS identity.":"A community video library and upload service will be connected to the secure backend.");p.append(el("div","notice","Backend connection is not configured yet. This window is a UI preview; it does not claim to send mail or upload videos."));content.append(p)}
}
function closeApp(){win.hidden=true;content.replaceChildren();current=null}
document.querySelectorAll("[data-app]").forEach(b=>b.addEventListener("click",()=>openApp(b.dataset.app)));
document.querySelector("#close-window").addEventListener("click",closeApp);
document.querySelector("#minimize-window").addEventListener("click",()=>win.hidden=true);
document.querySelector("#launcher").addEventListener("click",()=>win.hidden?openApp("files"):closeApp());
function updateClock(){const t=new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});document.querySelector("#clock").textContent=t;document.querySelector("#dock-time").textContent=t}updateClock();setInterval(updateClock,30000);
// Local browser storage is intentionally device-local, not a cloud account.
const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem("aether-"+k))??fallback}catch{return fallback}};
const write=(k,v)=>localStorage.setItem("aether-"+k,JSON.stringify(v));
function renderFiles(){const p=panel("My Files","Files you choose here stay in this browser until you download or remove them.");const actions=el("div","toolbar"),pick=el("input");pick.type="file";pick.multiple=true;pick.className="file-picker";actions.append(pick);const list=el("div","file-list");function refresh(){list.replaceChildren();const files=read("files",[]);if(!files.length)list.append(el("p","muted","No saved file entries yet. Choose files above to add them."));files.forEach((f,i)=>{const row=el("div","file-row"),name=el("span","",f.name),del=el("button","small-button","Remove");del.onclick=()=>{const a=read("files",[]);a.splice(i,1);write("files",a);refresh()};row.append(name,el("span","muted",f.size),del);list.append(row)})}pick.onchange=()=>{const a=read("files",[]);Array.from(pick.files).forEach(f=>a.push({name:f.name,size:formatBytes(f.size),added:new Date().toISOString()}));write("files",a);refresh();pick.value=""};p.append(actions,list,el("p","notice","This starter stores file names only. Real file contents, synced folders, and private cloud storage require backend storage."));content.append(p);refresh()}
function formatBytes(n){return n<1024?n+" B":(n/1024).toFixed(1)+" KB"}
function renderNotes(){const p=panel("Quick Notes","Autosaves on this device.");const ta=el("textarea","notes-area");ta.placeholder="Write something...";ta.value=read("notes","");ta.addEventListener("input",()=>write("notes",ta.value));p.append(ta,el("p","muted","Local autosave • not synced yet"));content.append(p)}
function renderCalc(){const p=panel("Calculator","Basic arithmetic");const display=el("input","calc-display");display.readOnly=true;display.value="0";const grid=el("div","calc-grid");["7","8","9","÷","4","5","6","×","1","2","3","−","C","0",".","+","="].forEach(k=>{const b=el("button","calc-key",k);b.onclick=()=>{if(k==="C")display.value="";else if(k==="="){try{const exp=display.value.replace(/×/g,"*").replace(/÷/g,"/").replace(/−/g,"-");if(!/^[0-9+*/().\s-]+$/.test(exp))throw Error();const result=Function('"use strict";return ('+exp+')')();display.value=Number.isFinite(result)?String(result):"Error"}catch{display.value="Error"}}else display.value=(display.value==="0"?"":display.value)+k};grid.append(b)});p.append(display,grid);content.append(p)}
function renderBrowser(){const p=panel("Browser","Search the web or enter a website. External sites may block embedding, so links open in a new tab.");const form=el("form","toolbar"),q=el("input");q.placeholder="Search or enter a URL";q.required=true;const go=el("button","primary-button","Go");form.append(q,go);form.onsubmit=e=>{e.preventDefault();let value=q.value.trim();if(!value)return;let url=/^https?:\/\//i.test(value)?value:/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(value)?"https://"+value:"https://www.google.com/search?q="+encodeURIComponent(value);window.open(url,"_blank","noopener,noreferrer")};p.append(form);content.append(p)}
function renderTasks(){const p=panel("Tasks","A small checklist saved locally.");const form=el("form","toolbar"),input=el("input");input.placeholder="Add a task";input.required=true;form.append(input,el("button","primary-button","Add"));const list=el("div","task-list");function refresh(){list.replaceChildren();read("tasks",[]).forEach((t,i)=>{const row=el("label","task-row"),cb=el("input");cb.type="checkbox";cb.checked=t.done;cb.onchange=()=>{const a=read("tasks",[]);a[i].done=cb.checked;write("tasks",a);refresh()};row.append(cb,el("span",t.done?"done":"",t.text));list.append(row)})}form.onsubmit=e=>{e.preventDefault();const a=read("tasks",[]);a.push({text:input.value,done:false});write("tasks",a);input.value="";refresh()};p.append(form,list);content.append(p);refresh()}
function renderCalendar(){const p=panel("Calendar","Your local date and time.");const d=new Date();p.append(el("h1","calendar-date",d.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric",year:"numeric"})),el("p","muted","A synced calendar with reminders will be added with account and notification services."));content.append(p)}
function renderSettings(){const p=panel("Settings","Personalize this browser workspace.");const label=el("label","setting-row","Accent glow");const select=el("select");[["purple","Violet"],["blue","Blue"],["pink","Pink"]].forEach(([v,n])=>{const o=el("option","",n);o.value=v;select.append(o)});select.value=read("accent","purple");select.onchange=()=>{write("accent",select.value);applyAccent()};label.append(select);const reset=el("button","small-button","Clear local Aether data");reset.onclick=()=>{if(confirm("Clear notes, tasks, and file-name entries stored in this browser?")){["notes","tasks","files"].forEach(k=>localStorage.removeItem("aether-"+k));openApp("settings")}};p.append(label,reset,el("p","notice","Theme and app data currently save only in this browser profile."));content.append(p)}
function applyAccent(){const a=read("accent","purple");document.documentElement.style.setProperty("--purple",a==="blue"?"#65d5ff":a==="pink"?"#f28bdb":"#a78bfa")}applyAccent();
function renderSystem(){const p=panel("System Information","Aether OS browser edition");[["Platform",navigator.platform],["Browser",navigator.userAgent],["Language",navigator.language],["Screen",screen.width+" × "+screen.height],["Storage","Browser local storage"]].forEach(([k,v])=>{const row=el("div","info-row");row.append(el("b","",k),el("span","",v));p.append(row)});p.append(el("p","notice","This is a web desktop, not an operating system installed on your computer. It cannot manage hardware or replace your system settings."));content.append(p)}

function renderAccount(){
 const p=panel("Aether Account","Sign in to enable account-backed features and cross-device sync.");
 const status=el("p","notice",window.AetherBackend&&AetherBackend.isConfigured()?"Backend configured.":"Supabase setup is still needed. See supabase/SETUP.md.");
 const form=el("form","account-form"),mode=el("div","toolbar");
 const signIn=el("button","small-button","Sign in"),signUp=el("button","small-button","Create account");
 signIn.type=signUp.type="button";mode.append(signIn,signUp);
 const username=el("input");username.placeholder="Username (for new accounts)";username.autocomplete="username";username.pattern="[a-zA-Z0-9_]{3,24}";
 const email=el("input");email.type="email";email.placeholder="Email for account verification";email.autocomplete="email";email.required=true;
 const password=el("input");password.type="password";password.placeholder="Password";password.autocomplete="current-password";password.required=true;password.minLength=8;
 const submit=el("button","primary-button","Sign in");submit.type="submit";
 const message=el("p","muted","Aether Mail username format: username.aether.mail. Sign-up still needs a real email for Supabase verification.");
 let creating=false;
 function setMode(next){creating=next;username.hidden=!creating;username.required=creating;submit.textContent=creating?"Create account":"Sign in";password.autocomplete=creating?"new-password":"current-password";}
 signIn.onclick=()=>setMode(false);signUp.onclick=()=>setMode(true);setMode(false);
 form.append(username,email,password,submit);
 const sync=el("button","primary-button","Sync local Notes + Tasks to cloud");sync.type="button";sync.hidden=true;
 const logout=el("button","small-button","Sign out");logout.type="button";logout.hidden=true;
 async function refresh(){
  if(!window.AetherBackend||!AetherBackend.isConfigured())return;
  try{const {data}=await AetherBackend.getSession();if(data.session){
   const profile=await AetherBackend.getProfile();if(profile.error)throw profile.error;
   status.textContent="Signed in as "+profile.data.username+".aether.mail";
   form.hidden=true;sync.hidden=false;logout.hidden=false;
  }}catch(e){message.textContent=e.message;}
 }
 form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;message.textContent="Connecting…";
  try{
   if(!window.AetherBackend||!AetherBackend.isConfigured())throw new Error("Configure Supabase in supabase/config.js and run supabase/schema.sql first.");
   if(creating){const result=await AetherBackend.signUp({email:email.value,password:password.value,username:username.value});if(result.error)throw result.error;message.textContent="Account created. Check your email if confirmation is enabled, then sign in.";setMode(false);}
   else{const result=await AetherBackend.signIn(email.value,password.value);if(result.error)throw result.error;await refresh();}
  }catch(err){message.textContent=err.message||"Could not complete account request."}
  finally{submit.disabled=false;}
 };
 sync.onclick=async()=>{sync.disabled=true;message.textContent="Syncing your local data…";try{
  await AetherBackend.saveAppState("notes",read("notes",""));
  await AetherBackend.saveAppState("tasks",read("tasks",[]));
  await AetherBackend.saveAppState("settings",{accent:read("accent","purple")});
  message.textContent="Notes, tasks, and settings saved to your account.";
 }catch(err){message.textContent=err.message||"Sync failed."}finally{sync.disabled=false;}};
 logout.onclick=async()=>{try{const r=await AetherBackend.signOut();if(r.error)throw r.error;form.hidden=false;sync.hidden=true;logout.hidden=true;status.textContent="Signed out.";message.textContent="Your browser-local data remains on this device."}catch(err){message.textContent=err.message}};
 p.append(status,mode,form,sync,logout,message,el("p","muted","Account authentication uses Supabase. Do not use your school or personal password from another service here."));
 content.append(p);refresh();
}
