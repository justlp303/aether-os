const appInfo={ai:"Aether AI",files:"File Manager",mail:"Aether Mail",video:"Aether Video",music:"Aether Music",radio:"Aether Radio",browser:"Browser",notes:"Notes",calculator:"Calculator",calendar:"Calendar",tasks:"Tasks",settings:"Settings",system:"System Info",account:"Aether Account",admin:"Aether Admin",news:"Aether News"};
const win=document.querySelector("#app-window"),winTitle=document.querySelector("#window-name"),content=document.querySelector("#window-content");let current=null,aetherUser=null;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
function setAppIcon(icon,filename){icon.classList.add("has-image");const image=el("img","app-icon-image");image.src=filename;image.alt="";icon.replaceChildren(image);return icon;}
function panel(title,description){const p=el("section","app-panel");p.append(el("h2","",title),el("p","muted",description));return p}
function openApp(id){if(!appInfo[id])return;current=id;winTitle.textContent=appInfo[id];content.replaceChildren();win.hidden=false;
 if(id==="ai"){const f=el("iframe","ai-frame");f.title="Aether AI";f.src="https://aetherai32.netlify.app/";f.allow="clipboard-read; clipboard-write";content.append(f)}
 else if(id==="files")renderFiles();
 else if(id==="music")renderAetherMusic();
 else if(id==="radio")renderAetherRadio();
 else if(id==="notes")renderNotes();
 else if(id==="calculator")renderCalc();
 else if(id==="browser")renderBrowser();
 else if(id==="tasks")renderTasks();
 else if(id==="calendar")renderCalendar();
 else if(id==="settings")renderSettings();
 else if(id==="system")renderSystem();
 else if(id==="account")renderAccount();
 else if(id==="admin")renderAdmin();
 else if(id==="news")renderNews();
 else if(id==="mail"){renderMail()}else if(id==="video"){renderVideo()}
}
function closeApp(){win.hidden=true;content.replaceChildren();current=null}
document.querySelectorAll("[data-app]").forEach(b=>b.addEventListener("click",()=>openApp(b.dataset.app)));
const accountButton=document.querySelector("#account-button");if(accountButton)accountButton.addEventListener("click",()=>openApp("account"));
document.querySelector("#close-window").addEventListener("click",closeApp);
document.querySelector("#minimize-window").addEventListener("click",()=>win.hidden=true);
document.querySelector("#launcher").addEventListener("click",()=>win.hidden?openApp("files"):closeApp());
function updateClock(){const t=new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});document.querySelector("#clock").textContent=t;document.querySelector("#dock-time").textContent=t}updateClock();setInterval(updateClock,30000);
async function checkBackend(){const label=document.querySelector("#backend-status"),dot=document.querySelector("#backend-dot");try{const state=await AetherAPI.health();label.textContent=state.database==="connected"?"Backend connected":"Backend unavailable";dot.style.background=state.database==="connected"?"#70f0c0":"#ff7388";}catch{label.textContent="Backend offline";dot.style.background="#ff7388";}}checkBackend();setInterval(checkBackend,60000);
// Local browser storage is intentionally device-local, not a cloud account.
const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem("aether-"+k))??fallback}catch{return fallback}};
const write=(k,v)=>localStorage.setItem("aether-"+k,JSON.stringify(v));
// The browser stores file contents in IndexedDB after the user explicitly selects them.
const fileDB=()=>new Promise((resolve,reject)=>{const req=indexedDB.open("aether-file-vault",1);req.onupgradeneeded=()=>req.result.createObjectStore("files",{keyPath:"id",autoIncrement:true});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
async function fileOp(mode,op){const db=await fileDB();return new Promise((resolve,reject)=>{const tx=db.transaction("files",mode),req=op(tx.objectStore("files"));req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);tx.oncomplete=()=>db.close();tx.onerror=()=>reject(tx.error)})}
function cloudUpload(file,resourceType,onProgress){return new Promise(async(resolve,reject)=>{try{const signed=await AetherAPI.mediaSignature(resourceType);const data=new FormData();data.append("file",file);data.append("api_key",signed.apiKey);data.append("timestamp",signed.timestamp);data.append("folder",signed.folder);data.append("signature",signed.signature);const xhr=new XMLHttpRequest();xhr.open("POST","https://api.cloudinary.com/v1_1/"+signed.cloudName+"/"+resourceType+"/upload");xhr.upload.onprogress=e=>{if(e.lengthComputable&&onProgress)onProgress(Math.round(e.loaded/e.total*100))};xhr.onload=async()=>{let result={};try{result=JSON.parse(xhr.responseText)}catch{}if(xhr.status<200||xhr.status>=300)return reject(new Error(result.error?.message||"Cloud upload failed."));try{const saved=await AetherAPI.saveMedia(result);resolve(saved.asset)}catch(e){reject(e)}};xhr.onerror=()=>reject(new Error("Network error during upload."));xhr.send(data)}catch(e){reject(e)}})}
function renderFiles(){const p=panel("My Cloud Files","Files uploaded to your Aether account are stored in Cloudinary and available when you sign in on another device.");const toolbar=el("div","toolbar"),pick=el("input");pick.type="file";pick.multiple=true;pick.className="file-picker";const status=el("p","muted","Sign in to upload and view your cloud files.");toolbar.append(pick);const list=el("div","file-list"),viewer=el("section","file-viewer");p.append(toolbar,status,list,viewer);content.append(p);
async function refresh(){list.replaceChildren();try{const result=await AetherAPI.media();if(!result.assets.length){list.append(el("p","muted","Your cloud file library is empty."));return}result.assets.forEach(f=>{const row=el("div","file-row"),name=el("span","",f.original_filename||f.public_id),size=el("span","muted",formatBytes(Number(f.bytes)||0)),type=el("span","muted",f.resource_type),view=el("button","small-button","View"),open=el("button","small-button","Open"),remove=el("button","small-button","Delete");view.onclick=()=>{viewer.replaceChildren(el("h3","",name.textContent));if(f.resource_type==="image"){const img=el("img","file-preview");img.src=f.secure_url;viewer.append(img)}else if(f.resource_type==="video"){const v=el("video","file-preview");v.src=f.secure_url;v.controls=true;viewer.append(v)}else viewer.append(el("p","muted","Preview isn't available for this file type."))};open.onclick=()=>window.open(f.secure_url,"_blank","noopener,noreferrer");remove.onclick=async()=>{if(!confirm("Delete this cloud file permanently?"))return;remove.disabled=true;try{await AetherAPI.deleteMedia(f.id);viewer.replaceChildren();await refresh()}catch(e){status.textContent=e.message}finally{remove.disabled=false}};row.append(name,size,type,view,open,remove);list.append(row)})}catch(e){list.append(el("p","notice",e.message+" — sign in from the Account app first."))}}
pick.onchange=async()=>{const files=Array.from(pick.files);let failed=false;for(const file of files){const resourceType=file.type.startsWith("image/")?"image":file.type.startsWith("video/")?"video":"raw";status.textContent="Uploading "+file.name+"…";try{await cloudUpload(file,resourceType,n=>status.textContent="Uploading "+file.name+" — "+n+"%")}catch(e){status.textContent=e.message;failed=true;break}}pick.value="";if(!failed)status.textContent="Upload complete.";refresh()};refresh()}

function formatBytes(n){if(!Number.isFinite(n)||n<0)n=0;const units=["B","KB","MB","GB","TB"];let i=0;while(n>=1024&&i<units.length-1){n/=1024;i++}return (i===0?String(Math.round(n)):n.toFixed(1))+" "+units[i]}
function renderNotes(){const p=panel("Quick Notes","Autosaves on this device.");const ta=el("textarea","notes-area");ta.placeholder="Write something...";ta.value=read("notes","");ta.addEventListener("input",()=>write("notes",ta.value));p.append(ta,el("p","muted","Local autosave • not synced yet"));content.append(p)}
function calculateExpression(source){
 const input=source.replace(/×/g,"*").replace(/÷/g,"/").replace(/−/g,"-");
 if(!input.trim()||input.length>100)throw Error("Enter a shorter calculation.");
 const tokens=input.match(/\\s*(?:\\d+(?:\\.\\d*)?|\\.\\d+|[()+*/-])/gy)||[];
 let pos=0;
 const peek=()=>tokens[pos]?.trim();
 const take=()=>tokens[pos++]?.trim();
 function factor(){const t=peek();if(t==="+"){take();return factor()}if(t==="-"){take();return -factor()}if(t==="("){take();const v=expression();if(take()!==")")throw Error("Missing closing parenthesis.");return v}if(t&&/^(?:\\d+(?:\\.\\d*)?|\\.\\d+)$/.test(t)){take();return Number(t)}throw Error("Invalid calculation.")}
 function term(){let v=factor();while(peek()==="*"||peek()==="/"){const op=take(),n=factor();v=op==="*"?v*n:v/n}return v}
 function expression(){let v=term();while(peek()==="+"||peek()==="-"){const op=take(),n=term();v=op==="+"?v+n:v-n}return v}
 const result=expression();if(pos!==tokens.length||!Number.isFinite(result))throw Error("Invalid calculation.");return result;
}
function renderCalc(){const p=panel("Calculator","Basic arithmetic");const display=el("input","calc-display");display.readOnly=true;display.value="0";const grid=el("div","calc-grid");["7","8","9","÷","4","5","6","×","1","2","3","−","C","0",".","+","="].forEach(k=>{const b=el("button","calc-key",k);b.onclick=()=>{if(k==="C")display.value="0";else if(k==="="){try{display.value=String(calculateExpression(display.value))}catch{display.value="Error"}}else display.value=(display.value==="0"?"":display.value)+k};grid.append(b)});p.append(display,grid);content.append(p)}
function renderBrowser(){const p=panel("Browser","Search the web or enter a website. External sites may block embedding, so links open in a new tab.");const form=el("form","toolbar"),q=el("input");q.placeholder="Search or enter a URL";q.required=true;const go=el("button","primary-button","Go");form.append(q,go);form.onsubmit=e=>{e.preventDefault();let value=q.value.trim();if(!value)return;let url=/^https?:\/\//i.test(value)?value:/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(value)?"https://"+value:"https://www.google.com/search?q="+encodeURIComponent(value);window.open(url,"_blank","noopener,noreferrer")};p.append(form);content.append(p)}
function renderTasks(){const p=panel("Tasks","A small checklist saved locally.");const form=el("form","toolbar"),input=el("input");input.placeholder="Add a task";input.required=true;form.append(input,el("button","primary-button","Add"));const list=el("div","task-list");function refresh(){list.replaceChildren();read("tasks",[]).forEach((t,i)=>{const row=el("label","task-row"),cb=el("input");cb.type="checkbox";cb.checked=t.done;cb.onchange=()=>{const a=read("tasks",[]);a[i].done=cb.checked;write("tasks",a);refresh()};row.append(cb,el("span",t.done?"done":"",t.text));list.append(row)})}form.onsubmit=e=>{e.preventDefault();const a=read("tasks",[]);a.push({text:input.value,done:false});write("tasks",a);input.value="";refresh()};p.append(form,list);content.append(p);refresh()}
function renderCalendar(){const p=panel("Calendar","Your local date and time.");const d=new Date();p.append(el("h1","calendar-date",d.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric",year:"numeric"})),el("p","muted","A synced calendar with reminders will be added with account and notification services."));content.append(p)}
function renderSettings(){
 const p=panel("Settings","Personalize this browser workspace and manage your Aether account.");
 const layoutSection=el("section","app-panel appearance-settings"),layoutHeading=el("h3","","Desktop appearance"),layoutDescription=el("p","muted","Choose how your installed Aether OS desktop looks. Your choice is saved on this device.");
 const layoutLabel=el("label","setting-row","Desktop layout"),layoutSelect=el("select");
 [["classic","Aether Classic — original desktop"],["flow","Aether Flow — Seelen-inspired desktop"]].forEach(([v,n])=>{const o=el("option","",n);o.value=v;layoutSelect.append(o)});
 const installedMode=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
 layoutSelect.value=localStorage.getItem("aether-desktop-layout")==="flow"?"flow":"classic";
 const layoutStatus=el("p","muted",installedMode?"Default: Aether Classic. Changes restart the installed desktop.":"Install Aether OS to use the alternate desktop layouts.");
 layoutSelect.disabled=!installedMode;
 layoutSelect.onchange=()=>{localStorage.setItem("aether-desktop-layout",layoutSelect.value);layoutStatus.textContent=layoutSelect.value==="flow"?"Aether Flow selected. Restarting your desktop…":"Aether Classic selected. Restarting your desktop…";location.reload()};
 layoutLabel.append(layoutSelect);layoutSection.append(layoutHeading,layoutDescription,layoutLabel,layoutStatus);
 const label=el("label","setting-row","Accent glow"),select=el("select");
 [["purple","Violet"],["blue","Blue"],["pink","Pink"]].forEach(([v,n])=>{const o=el("option","",n);o.value=v;select.append(o)});
 select.value=read("accent","purple");select.onchange=()=>{write("accent",select.value);applyAccent()};label.append(select);
 const accountPanel=el("section","app-panel"),heading=el("h3","","Account recovery"),description=el("p","muted","Still signed in on this device? Set a new password here, then use it to sign in on your other device.");
 const recoveryForm=el("form","account-form"),newPassword=el("input"),confirmPassword=el("input"),savePassword=el("button","primary-button","Set new password"),recoveryStatus=el("p","muted","");
 newPassword.type=confirmPassword.type="password";newPassword.autocomplete=confirmPassword.autocomplete="new-password";newPassword.minLength=confirmPassword.minLength=10;newPassword.maxLength=confirmPassword.maxLength=72;newPassword.placeholder="New password (10–72 characters)";confirmPassword.placeholder="Confirm new password";newPassword.required=confirmPassword.required=true;savePassword.type="submit";
 recoveryForm.append(newPassword,confirmPassword,savePassword);
 recoveryForm.onsubmit=async e=>{e.preventDefault();if(newPassword.value!==confirmPassword.value){recoveryStatus.textContent="The passwords do not match.";return}if(newPassword.value.length<10||newPassword.value.length>72){recoveryStatus.textContent="Use 10–72 characters.";return}savePassword.disabled=true;recoveryStatus.textContent="Updating your password…";try{const response=await fetch("/api/auth/change-password",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:newPassword.value})});const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error||"Password could not be changed.");newPassword.value="";confirmPassword.value="";recoveryStatus.textContent="Password updated! You can now use your new password on your other device."}catch(err){recoveryStatus.textContent=err.message+" Make sure you're still signed in in the Account app."}finally{savePassword.disabled=false}};
 accountPanel.append(heading,description,recoveryForm,recoveryStatus);
 const reset=el("button","small-button","Clear local Aether data");reset.onclick=()=>{if(confirm("Clear notes, tasks, and file-name entries stored in this browser?")){["notes","tasks","files"].forEach(k=>localStorage.removeItem("aether-"+k));openApp("settings")}};
 p.append(layoutSection,label,accountPanel,reset,el("p","notice","Theme and app data currently save only in this browser profile."));content.append(p);
}
function applyAccent(){const a=read("accent","purple");document.documentElement.style.setProperty("--purple",a==="blue"?"#65d5ff":a==="pink"?"#f28bdb":"#a78bfa")}applyAccent();

function ensureAdminIcon(){
 if(document.querySelector('[data-app="admin"]'))return;
 const b=el("button","desktop-icon");b.dataset.app="admin";
 const icon=el("span","app-icon admin-icon");setAppIcon(icon,"crown-dock-1024.png");const label=el("span","","Aether Admin");
 b.append(icon,label);b.addEventListener("click",()=>openApp("admin"));
 document.querySelector(".desktop-icons").append(b);
}
function removeAdminIcon(){document.querySelector('[data-app="admin"]')?.remove();if(current==="admin")closeApp()}
function renderAdmin(){
 const p=panel("Aether Admin","Private admin console. You can inspect registered accounts, cloud uploads, Aether Video posts, synced workspace data, and Aether Mail. This is read-only; passwords and login tokens are never shown.");
 const status=el("p","muted","Loading accounts…"),layout=el("div","admin-layout"),users=el("div","admin-users"),detail=el("div","admin-detail","Select an account to inspect its Aether data.");
 layout.append(users,detail);p.append(status,layout,el("p","notice","Admin access is restricted by the server to the signed-in administrators justlp566, justlp303, land001, and land002. Account owners should tell users that admins can view their uploaded and synced content."));content.append(p);
 async function loadUsers(){try{const result=await AetherAPI.adminUsers();users.replaceChildren();status.textContent=result.users.length+" registered account(s).";if(!result.users.length)users.append(el("p","muted","No accounts yet."));result.users.forEach(u=>{const b=el("button","admin-user"),name=el("strong","",u.username),meta=el("span","muted",u.file_count+" files · "+u.post_count+" posts · "+u.mail_count+" messages");b.append(name,meta);b.onclick=()=>loadUser(u.id);users.append(b)})}catch(e){status.textContent=e.message;detail.textContent="Admin data could not be loaded."}}
 async function loadUser(id){detail.replaceChildren(el("p","muted","Loading account data…"));try{const d=await AetherAPI.adminUser(id);detail.replaceChildren();detail.append(el("h3","",d.user.username),el("p","muted","Joined "+new Date(d.user.created_at).toLocaleString()));
 const section=(heading)=>{detail.append(el("h4","admin-heading",heading))};
 section("Synced workspace");if(!d.state.length)detail.append(el("p","muted","No synced notes, tasks, or settings."));d.state.forEach(s=>{const card=el("article","admin-card");card.append(el("strong","",s.state_key+" · updated "+new Date(s.updated_at).toLocaleString()));const pre=el("pre","admin-pre",JSON.stringify(s.data,null,2));card.append(pre);detail.append(card)});
 section("Cloud files");if(!d.media.length)detail.append(el("p","muted","No cloud files."));d.media.forEach(f=>{const card=el("article","admin-card"),title=el("strong","",f.original_filename||f.resource_type),meta=el("p","muted",f.resource_type+" · "+formatBytes(Number(f.bytes)||0)+" · "+new Date(f.created_at).toLocaleString());card.append(title,meta);if(f.resource_type==="image"){const m=el("img","admin-preview");m.src=f.secure_url;m.alt=f.original_filename||"User uploaded image";card.append(m)}else if(f.resource_type==="video"){const m=el("video","admin-preview");m.src=f.secure_url;m.controls=true;card.append(m)}const a=el("a","admin-link","Open cloud file");a.href=f.secure_url;a.target="_blank";a.rel="noopener noreferrer";card.append(a);detail.append(card)});
 section("Aether Video posts");if(!d.posts.length)detail.append(el("p","muted","No posts."));d.posts.forEach(post=>{const card=el("article","admin-card");card.append(el("strong","",post.caption||"(No caption)"),el("p","muted",new Date(post.created_at).toLocaleString()));if(post.resource_type==="image"){const m=el("img","admin-preview");m.src=post.secure_url;m.alt="Post image";card.append(m)}else{const m=el("video","admin-preview");m.src=post.secure_url;m.controls=true;card.append(m)}detail.append(card)});
 section("Aether Mail");if(!d.messages.length)detail.append(el("p","muted","No messages."));d.messages.forEach(m=>{const card=el("article","admin-card");card.append(el("strong","",m.subject||"(No subject)"),el("p","muted","From "+m.sender+" to "+m.recipient+" · "+new Date(m.created_at).toLocaleString()),el("p","",m.body));detail.append(card)});
 }catch(e){detail.replaceChildren(el("p","notice",e.message))}}
 loadUsers();
}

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
 async function loggedIn(user){aetherUser=user;status.textContent="Signed in: "+user.username+".aether.mail";form.hidden=true;sync.hidden=false;signout.hidden=false;if(accountButton)accountButton.textContent=user.username;if(user.isAdmin)ensureAdminIcon();else removeAdminIcon();window.showAetherUpdates?.();}
 async function check(){try{const r=await AetherAPI.me();await loggedIn(r.user)}catch{}}
 form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;msg.textContent="Working…";try{const result=creating?await AetherAPI.signup(username.value,password.value):await AetherAPI.signin(username.value,password.value);await loggedIn(result.user);msg.textContent=creating?"Account created. Keep your login details safe.":"Signed in successfully.";}catch(err){msg.textContent=err.message}finally{submit.disabled=false}};
 sync.onclick=async()=>{sync.disabled=true;try{for(const k of ["notes","tasks","settings"])await AetherAPI.putState(k,read(k,k==="notes"?"":k==="tasks"?[]:{accent:read("accent","purple")}));msg.textContent="Your notes, tasks, and settings are synced to your account."}catch(e){msg.textContent=e.message}finally{sync.disabled=false}};
 signout.onclick=async()=>{try{await AetherAPI.signout();aetherUser=null;window.resetAetherUpdatesPrompt?.();form.hidden=false;sync.hidden=true;signout.hidden=true;removeAdminIcon();if(accountButton)accountButton.textContent="Account";status.textContent="Signed out.";msg.textContent="Local data remains on this browser."}catch(e){msg.textContent=e.message}};
 p.append(status,switcher,form,sync,signout,msg,el("p","muted","Use a unique password for Aether OS. Don't reuse your school or other account password."));content.append(p);check();
}

function renderMail(){const p=panel("Aether Mail","Internal messages between Aether OS accounts. Your address is username.aether.mail.");const form=el("form","account-form"),to=el("input"),subject=el("input"),body=el("textarea"),send=el("button","primary-button","Send Aether Mail"),status=el("p","muted","");to.placeholder="Recipient username or username.aether.mail";to.required=true;subject.placeholder="Subject";body.placeholder="Write your message…";body.required=true;body.rows=5;send.type="submit";form.append(to,subject,body,send);const messages=el("div","file-list");async function refresh(){messages.replaceChildren();try{const result=await AetherAPI.mailbox();if(!result.messages.length){messages.append(el("p","muted","Your inbox is empty."));return}result.messages.forEach(m=>{const card=el("article","file-row"),title=el("strong","",m.subject||"(No subject)"),who=el("span","muted",(m.sender===m.recipient?"From ":"From ")+m.sender+" • to "+m.recipient),text=el("p","",m.body),date=el("span","muted",new Date(m.created_at).toLocaleString());card.append(title,who,text,date);messages.append(card)})}catch(e){messages.append(el("p","notice",e.message+" — sign in from the Account app first."))}}form.onsubmit=async e=>{e.preventDefault();send.disabled=true;try{await AetherAPI.sendMail(to.value,subject.value,body.value);status.textContent="Message sent.";body.value="";refresh()}catch(e){status.textContent=e.message}finally{send.disabled=false}};p.append(form,status,el("h3","","Mailbox"),messages);content.append(p);refresh()}
function renderVideo(){const p=panel("Aether Video","Share videos and images with your Aether community. Uploads are stored in your cloud library.");const form=el("form","account-form"),file=el("input"),caption=el("textarea"),submit=el("button","primary-button","Upload & Publish"),status=el("p","muted","Sign in to publish posts.");file.type="file";file.accept="image/*,video/*";file.required=true;caption.placeholder="Write a caption…";caption.rows=3;submit.type="submit";form.append(file,caption,submit);const feed=el("div","file-list");form.onsubmit=async e=>{e.preventDefault();const chosen=file.files[0];if(!chosen)return;submit.disabled=true;try{const type=chosen.type.startsWith("image/")?"image":chosen.type.startsWith("video/")?"video":null;if(!type)throw Error("Choose an image or video.");const asset=await cloudUpload(chosen,type,n=>status.textContent="Uploading… "+n+"%");await AetherAPI.publishPost(asset.id,caption.value);caption.value="";file.value="";status.textContent="Published to Aether Video.";await refresh()}catch(err){status.textContent=err.message}finally{submit.disabled=false}};async function refresh(){feed.replaceChildren();try{const result=await AetherAPI.posts();if(!result.posts.length){feed.append(el("p","muted","No posts yet. Upload an image or video to start the feed."));return}result.posts.forEach(post=>{const card=el("article","file-row"),head=el("strong","",post.username+" • "+new Date(post.created_at).toLocaleString()),media=post.resource_type==="image"?el("img","file-preview"):el("video","file-preview");media.src=post.secure_url;if(media.tagName==="VIDEO")media.controls=true;card.append(head,media,el("p","",post.caption||""));feed.append(card)})}catch(e){feed.append(el("p","notice",e.message+" — sign in from the Account app first."))}}p.append(form,status,el("h3","","Community feed"),feed);content.append(p);refresh()}


function renderNews(){
 const p=panel("Aether News","Official announcements, release notes, and updates from Aether Works.");
 const feed=el("div","news-feed"),status=el("p","muted","Loading announcements…");
 p.append(status);
 if(aetherUser?.isAdmin){
  const composer=el("section","news-composer"),heading=el("h3","","Publish an announcement");
  const title=el("input"),category=el("select"),summary=el("input"),body=el("textarea"),pinLabel=el("label","news-pin"),pin=el("input"),publish=el("button","primary-button","Publish to Aether News"),composerStatus=el("p","muted","");
  title.placeholder="Announcement title";title.maxLength=120;title.required=true;
  [["Announcement","Announcement"],["Release","Release notes"],["Maintenance","Maintenance"],["Community","Community"]].forEach(([v,t])=>{const o=el("option","",t);o.value=v;category.append(o)});
  summary.placeholder="Short summary";summary.maxLength=240;
  body.placeholder="Write the full announcement…";body.rows=5;body.maxLength=5000;body.required=true;
  pin.type="checkbox";pinLabel.append(pin,document.createTextNode(" Pin this announcement"));
  publish.type="button";
  publish.onclick=async()=>{if(!title.value.trim()||!body.value.trim()){composerStatus.textContent="Add a title and announcement text.";return}publish.disabled=true;composerStatus.textContent="Publishing…";try{await AetherAPI.publishNews({title:title.value,category:category.value,summary:summary.value,body:body.value,pinned:pin.checked});title.value="";summary.value="";body.value="";pin.checked=false;composerStatus.textContent="Announcement published.";await refresh()}catch(e){composerStatus.textContent=e.message}finally{publish.disabled=false}};
  composer.append(heading,title,category,summary,body,pinLabel,publish,composerStatus);p.append(composer);
 }
 p.append(el("h3","news-section-title","Latest from Aether Works"),feed);content.append(p);
 async function refresh(){feed.replaceChildren();try{const result=await AetherAPI.news();status.textContent=result.posts.length+" announcement(s)";if(!result.posts.length){feed.append(el("p","muted","No announcements yet."));return}
 result.posts.forEach(post=>{const card=el("article",post.pinned?"news-card news-card-pinned":"news-card"),meta=el("div","news-meta",(post.category||"Announcement")+" · "+new Date(post.created_at).toLocaleDateString()+" · "+(post.author_name||"Aether Works")),title=el("h3","",post.title),summary=el("p","news-summary",post.summary||""),body=el("p","news-body",post.body),actions=el("div","news-actions"),copy=el("button","small-button","Copy announcement");
 if(post.pinned)card.append(el("span","news-featured","FEATURED"));
 copy.onclick=()=>{const text=post.title+"\n\n"+(post.summary?post.summary+"\n\n":"")+post.body+"\n\n— "+(post.author_name||"Aether Works");if(navigator.clipboard?.writeText){navigator.clipboard.writeText(text).then(()=>{copy.textContent="Copied!"}).catch(()=>{copy.textContent="Copy unavailable"})}else{copy.textContent="Copy unavailable"}};
 actions.append(copy);card.append(meta,title);if(post.summary)card.append(summary);card.append(body,actions);feed.append(card)});
 }catch(e){status.textContent=e.message;feed.append(el("p","notice","Sign in to view Aether News. "+e.message))}}
 refresh();
}

// Restore the existing HttpOnly server session on every page load; never store passwords or tokens in browser storage.
(async function restoreAetherSession(){try{const result=await AetherAPI.me();aetherUser=result.user;if(accountButton)accountButton.textContent=result.user.username;if(result.user.isAdmin)ensureAdminIcon();window.showAetherUpdates?.()}catch{aetherUser=null;if(accountButton)accountButton.textContent="Account"}})();
