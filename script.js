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
 const p=panel("Aether Account","Create an Aether identity or sign in to sync your workspace.");
 const status=el("p","notice","Aether usernames use the internal address username.aether.mail. This is not external email.");
 const form=el("form","account-form"),switcher=el("div","toolbar"),signIn=el("button","small-button","Sign in"),signUp=el("button","small-button","Create account");
 signIn.type=signUp.type="button";switcher.append(signIn,signUp);
 const username=el("input");username.placeholder="Username";username.autocomplete="username";username.required=true;
 const password=el("input");password.type="password";password.placeholder="Password (10+ characters)";password.autocomplete="current-password";password.required=true;password.minLength=10;
 const submit=el("button","primary-button","Sign in");submit.type="submit";const msg=el("p","muted","");
 let creating=false;function mode(v){creating=v;submit.textContent=v?"Create account":"Sign in";password.autocomplete=v?"new-password":"current-password";password.minLength=v?10:1;}
 signIn.onclick=()=>mode(false);signUp.onclick=()=>mode(true);mode(false);form.append(username,password,submit);
 const sync=el("button","primary-button","Sync Notes, Tasks & Settings");sync.type="button";sync.hidden=true;
 const signout=el("button","small-button","Sign out");signout.type="button";signout.hidden=true;
 async function loggedIn(user){status.textContent="Signed in: "+user.username+".aether.mail";form.hidden=true;sync.hidden=false;signout.hidden=false;}
 async function check(){try{const r=await AetherAPI.me();await loggedIn(r.user)}catch{}}
 form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;msg.textContent="Working…";try{const result=creating?await AetherAPI.signup(username.value,password.value):await AetherAPI.signin(username.value,password.value);await loggedIn(result.user);msg.textContent=creating?"Account created. Keep your login details safe.":"Signed in successfully.";}catch(err){msg.textContent=err.message}finally{submit.disabled=false}};
 sync.onclick=async()=>{sync.disabled=true;try{for(const k of ["notes","tasks","settings"])await AetherAPI.putState(k,read(k,k==="notes"?"":k==="tasks"?[]:{accent:read("accent","purple")}));msg.textContent="Your notes, tasks, and settings are synced to your account."}catch(e){msg.textContent=e.message}finally{sync.disabled=false}};
 signout.onclick=async()=>{try{await AetherAPI.signout();form.hidden=false;sync.hidden=true;signout.hidden=true;status.textContent="Signed out.";msg.textContent="Local data remains on this browser."}catch(e){msg.textContent=e.message}};
 p.append(status,switcher,form,sync,signout,msg,el("p","muted","Use a unique password for Aether OS. Don't reuse your school or other account password."));content.append(p);check();
}
