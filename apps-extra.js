/* Aether OS extra apps: Chat, Run, Chess, and Hub. */
(()=>{
const $=s=>document.querySelector(s), root=$("#window-content"), win=$("#app-window"), title=$("#window-name");
const h=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const api=async(path,opts={})=>{const r=await fetch("/api"+path,{credentials:"same-origin",headers:{"Content-Type":"application/json",...(opts.headers||{})},...opts});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"Request failed");return d};
const style=h("style");style.textContent=`
.extra-app{height:100%;min-height:420px;color:#eef0ff;padding:4px}.extra-app button:focus-visible,.extra-app input:focus-visible{outline:2px solid #9d8cff;outline-offset:2px}.extra-app .extra-head{padding:5px 2px 10px}.extra-app h2{letter-spacing:.2px}.chat-users,.chat-main,.game-shell,.chess-shell,.hub-shell{box-shadow:0 12px 35px #0005}.chat-user:hover,.extra-btn:hover{filter:brightness(1.15)}.extra-btn{transition:filter .15s,transform .15s}.extra-btn:active{transform:translateY(1px)}.extra-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px}.extra-head h2{margin:0;font-size:22px}.extra-muted{color:#a8aecb;font-size:12px}.extra-input,.extra-app input,.extra-app textarea{background:#0b1027;color:#f4f3ff;border:1px solid #ffffff20;border-radius:10px;padding:11px;min-width:0}.extra-btn{background:linear-gradient(135deg,#795cf3,#4b8bea);color:white;border:0;border-radius:10px;padding:10px 14px;cursor:pointer;font-weight:700}.extra-btn:disabled{opacity:.5}.chat-layout{display:grid;grid-template-columns:190px 1fr;gap:12px;height:440px}.chat-users,.chat-main,.game-shell,.chess-shell,.hub-shell{background:#090e24;border:1px solid #ffffff18;border-radius:14px;padding:12px;min-width:0}.chat-users{overflow:auto}.chat-user{display:block;width:100%;text-align:left;padding:10px;border:0;border-radius:9px;background:#ffffff08;color:#eee;margin:3px 0;cursor:pointer}.chat-user.active{background:#765df044}.chat-main{display:flex;flex-direction:column;min-height:0}.chat-log{flex:1;overflow:auto;display:flex;flex-direction:column;gap:8px;padding:4px}.chat-bubble{max-width:82%;padding:9px 12px;border-radius:12px;background:#ffffff12;overflow-wrap:anywhere}.chat-bubble.mine{align-self:flex-end;background:#765df055}.chat-compose{display:flex;gap:8px;margin-top:10px}.chat-compose input{flex:1}.chat-message-image{display:block;max-width:min(260px,100%);max-height:240px;object-fit:contain;border-radius:10px;margin-top:8px;cursor:pointer}.chat-image-preview{display:flex;align-items:center;gap:8px;margin-top:8px}.chat-image-thumb{max-width:100px;max-height:90px;object-fit:cover;border-radius:8px}.chat-attach{background:#4c5f83}.updates-wrap{display:grid;gap:14px}.updates-intro{color:#c8cbea;margin:0}.updates-section{display:grid;gap:9px}.updates-section h3{margin:0;font-size:16px}.update-card{background:#ffffff09;border:1px solid #ffffff18;border-radius:12px;padding:12px;display:grid;gap:6px}.update-card p{margin:0;color:#b8bfdc;font-size:13px;line-height:1.45}.update-state{font-size:10px;letter-spacing:.1em;font-weight:800;color:#9ee0c4}.updates-section:last-of-type .update-state{color:#e9c28b}.updates-foot{color:#969fbe;font-size:12px;margin:0}.game-shell{display:flex;flex-direction:column;align-items:center;gap:10px}.paper-game{background:#efe2c2;border-color:#c8ad7c;color:#4c3b29;box-shadow:0 12px 35px #6b4b2520}.paper-canvas{border:2px solid #8e7049;border-radius:5px;background:#f5e9c9;box-shadow:0 5px 0 #b99c6c,0 10px 22px #654b2522;touch-action:none}.paper-status{color:#6d5639;font-family:Georgia,serif}.paper-controls{gap:8px}.paper-control,.paper-restart{background:#e4d0a6;color:#4c3b29;border:1px solid #9b7b4d;border-radius:5px;box-shadow:0 3px 0 #9b7b4d;font-family:Georgia,serif}.paper-control:active,.paper-restart:active{transform:translateY(2px);box-shadow:0 1px 0 #9b7b4d}.paper-control{min-width:52px;touch-action:none}.paper-restart{background:#f5e9c9}.game-canvas{width:100%;max-width:820px;aspect-ratio:16/9;background:#090e24;border:1px solid #ffffff20;border-radius:12px;display:block;touch-action:none}.game-controls{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.chess-shell{display:grid;grid-template-columns:minmax(0,480px) minmax(150px,1fr);gap:16px;align-items:start;min-width:0}.chess-board{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));grid-template-rows:repeat(8,minmax(0,1fr));width:min(100%,480px);aspect-ratio:1/1;height:auto;min-width:0;justify-self:center;align-self:start;border:4px solid #3b3760;border-radius:8px;overflow:hidden;box-sizing:border-box}.chess-square{width:100%;height:100%;min-width:0;min-height:0;aspect-ratio:1/1;box-sizing:border-box;border:0;display:grid;place-items:center;font-size:clamp(20px,4vw,42px);line-height:1;cursor:pointer;color:#16172a;padding:0;overflow:hidden}.chess-square.light{background:#d9d8e9}.chess-square.dark{background:#77749c}.chess-square.selected{outline:4px solid #8b70ff;outline-offset:-4px}.chess-square.hint:after{content:"";width:22%;height:22%;border-radius:50%;background:#4039a9aa}.chess-info{display:flex;flex-direction:column;gap:10px}.hub-canvas{width:100%;height:380px;background:radial-gradient(ellipse at 50% 30%,#24205a,#090d22 70%);border-radius:12px;display:block;touch-action:none}.hub-controls{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.extra-status{min-height:18px;color:#a9d9ff;font-size:12px}@media(max-width:650px){.chat-layout{grid-template-columns:115px 1fr;height:460px}.chess-shell{grid-template-columns:minmax(0,1fr)}.chess-board{width:min(100%,440px)}.chess-info{width:100%}.hub-canvas{height:300px}.paper-controls{width:100%}.paper-control{flex:1}.paper-restart{flex:1}}
`;document.head.append(style);
let activeCleanup=null;function registerCleanup(fn){activeCleanup=fn}function stopActive(){if(activeCleanup){const fn=activeCleanup;activeCleanup=null;try{fn()}catch(e){console.warn("App cleanup",e)}}}
const baseOpen=window.openApp;
window.openApp=function(id){stopActive();if(!["chat","run","chess","hub","updates"].includes(id))return baseOpen(id);win.hidden=false;title.textContent=({chat:"Aether Chat",run:"Aether Run",chess:"Aether Chess",hub:"3D Hub",updates:"Aether Updates"})[id];root.replaceChildren();({chat:renderChat,run:renderRun,chess:renderChess,hub:renderHub,updates:renderUpdates})[id]()};
document.querySelector("#close-window").addEventListener("click",stopActive);function addIcon(id,label,glyph){if(document.querySelector('[data-app="'+id+'"]'))return;const b=h("button","desktop-icon");b.dataset.app=id;const icon=h("span","app-icon "+id+"-icon");const files={run:"person-running-dock-1024.png",hub:"cube-dock-1024.png",updates:"newspaper-dock-1024.png",chat:"chat-dock.svg",chess:"chess-dock.svg"};if(files[id])setAppIcon(icon,files[id]);else icon.textContent=glyph;b.append(icon,h("span","",label));b.onclick=()=>window.openApp(id);$(".desktop-icons").append(b)}
addIcon("chat","Aether Chat","☏");addIcon("run","Aether Run","➤");addIcon("chess","Chess","♞");addIcon("hub","3D Hub","◇");addIcon("updates","Aether Updates","✦");
let updatePrompted=false;window.showAetherUpdates=()=>{if(updatePrompted)return;updatePrompted=true;window.openApp("updates")};window.resetAetherUpdatesPrompt=()=>{updatePrompted=false};api("/auth/me").then(()=>window.showAetherUpdates()).catch(()=>{});
function shell(head,sub){const p=h("section","extra-app"),top=h("div","extra-head");top.append(h("div","", ""));top.firstChild.append(h("h2","",head),h("p","extra-muted",sub));p.append(top);root.append(p);return p}
async function renderChat(){
const p=shell("Aether Chat","Direct messages and group conversations.");
const layout=h("div","chat-layout"),users=h("div","chat-users"),main=h("div","chat-main"),log=h("div","chat-log"),form=h("form","chat-compose"),input=h("input");
input.placeholder="Write a message…";input.maxLength=2000;
const send=h("button","extra-btn","Send"),attach=h("button","extra-btn chat-attach","＋ Image"),file=h("input");
file.type="file";file.accept="image/*";file.hidden=true;
const preview=h("div","chat-image-preview"),status=h("div","extra-status","Loading conversations…");
let selected=null,chosenFile=null;
const directHeading=h("div","extra-muted","DIRECT MESSAGES"),groupHeading=h("div","extra-muted","GROUP CHATS");
const groupTools=h("div","chat-compose"),createGroup=h("button","extra-btn","＋ New group");
createGroup.type="button";groupTools.append(createGroup);
users.append(directHeading,groupHeading,groupTools);
form.append(input,attach,send);main.append(log,form,preview,file);layout.append(users,main);p.append(layout,status);
attach.type="button";attach.onclick=()=>file.click();
file.onchange=()=>{chosenFile=file.files&&file.files[0]||null;preview.replaceChildren();if(chosenFile){if(!chosenFile.type.startsWith("image/")){chosenFile=null;status.textContent="Choose an image file.";file.value="";return}if(chosenFile.size>8*1024*1024){chosenFile=null;status.textContent="Images must be 8 MB or smaller.";file.value="";return}const img=h("img","chat-image-thumb");img.alt="Image ready to send";img.src=URL.createObjectURL(chosenFile);preview.append(img);const remove=h("button","small-button","Remove image");remove.type="button";remove.onclick=()=>{URL.revokeObjectURL(img.src);chosenFile=null;file.value="";preview.replaceChildren()};preview.append(remove);status.textContent="Image ready to send."}};
async function uploadChatImage(image){
const signed=await api("/media/signature",{method:"POST",body:JSON.stringify({resourceType:"image"})});
const data=new FormData();data.append("file",image);data.append("api_key",signed.apiKey);data.append("timestamp",signed.timestamp);data.append("folder",signed.folder);data.append("signature",signed.signature);
const result=await new Promise((resolve,reject)=>{const xhr=new XMLHttpRequest();xhr.open("POST","https://api.cloudinary.com/v1_1/"+signed.cloudName+"/image/upload");xhr.onload=()=>{let value={};try{value=JSON.parse(xhr.responseText)}catch{}if(xhr.status<200||xhr.status>=300)return reject(Error(value.error?.message||"Image upload failed."));resolve(value)};xhr.onerror=()=>reject(Error("Network error while uploading image."));xhr.send(data)});
const saved=await api("/media",{method:"POST",body:JSON.stringify(result)});return saved.asset;
}
function choose(item,button){selected=item;users.querySelectorAll("button[data-conversation]").forEach(b=>b.classList.toggle("active",b===button));loadMessages()}
async function loadUsers(){
try{
const [d,g]=await Promise.all([api("/chat/users"),api("/chat/groups")]);
users.replaceChildren(directHeading,groupHeading,groupTools);
d.users.forEach(u=>{const b=h("button","chat-user",u.username);b.dataset.conversation="direct";b.onclick=()=>choose({type:"direct",username:u.username},b);users.insertBefore(b,groupHeading)});
g.groups.forEach(group=>{const b=h("button","chat-user",group.name+" · "+group.member_count);b.dataset.conversation="group";b.onclick=()=>choose({type:"group",id:group.id,name:group.name},b);users.append(b)});
if(!d.users.length)users.insertBefore(h("p","extra-muted","No other Aether accounts yet."),groupHeading);
if(!g.groups.length)users.append(h("p","extra-muted","No group chats yet."));
if(!selected){const first=users.querySelector('button[data-conversation]');if(first)first.click();else status.textContent="Create a group or wait for another Aether account."}
}catch(e){status.textContent=e.message+" — sign in first."}
}
async function loadMessages(){
if(!selected)return;
try{
const route=selected.type==="group"?"/chat/groups/"+encodeURIComponent(selected.id):"/chat/"+encodeURIComponent(selected.username);
const d=await api(route);log.replaceChildren();
d.messages.forEach(m=>{const b=h("div","chat-bubble"+(m.mine?" mine":""));b.append(h("strong","",m.mine?"You":(m.sender||selected.username)));if(m.body)b.append(h("div","",m.body));if(m.image_url){const img=h("img","chat-message-image");img.src=m.image_url;img.alt="Image shared in chat";img.loading="lazy";img.addEventListener("click",()=>window.open(m.image_url,"_blank","noopener,noreferrer"));b.append(img)}b.append(h("small","extra-muted",new Date(m.created_at).toLocaleString()));log.append(b)});
log.scrollTop=log.scrollHeight;
}catch(e){status.textContent=e.message}
}
createGroup.onclick=async()=>{
const name=window.prompt("What should this group be called?");if(!name||!name.trim())return;
const members=window.prompt("Enter the Aether usernames to add, separated by commas:");if(!members||!members.trim())return;
try{const d=await api("/chat/groups",{method:"POST",body:JSON.stringify({name:name.trim(),members:members.split(",").map(x=>x.trim()).filter(Boolean)})});selected={type:"group",id:d.group.id,name:d.group.name};status.textContent="Group created!";await loadUsers();const buttons=[...users.querySelectorAll('button[data-conversation="group"]')];const b=buttons.find(x=>x.textContent.startsWith(d.group.name+" · "));if(b)b.click();else loadMessages()}catch(e){status.textContent=e.message}
};
form.onsubmit=async e=>{
e.preventDefault();if(!selected){status.textContent="Choose a conversation first.";return}
const body=input.value.trim();if(!body&&!chosenFile)return;send.disabled=true;attach.disabled=true;
try{let imageAssetId=null;if(chosenFile){status.textContent="Uploading image…";const asset=await uploadChatImage(chosenFile);imageAssetId=asset.id}
const route=selected.type==="group"?"/chat/groups/"+encodeURIComponent(selected.id):"/chat/"+encodeURIComponent(selected.username);
await api(route,{method:"POST",body:JSON.stringify({body,imageAssetId})});input.value="";
if(chosenFile&&preview.querySelector("img"))URL.revokeObjectURL(preview.querySelector("img").src);
chosenFile=null;file.value="";preview.replaceChildren();status.textContent="Message sent.";await loadMessages()
}catch(e){status.textContent=e.message}finally{send.disabled=false;attach.disabled=false}
};
await loadUsers();
const refresh=setInterval(()=>{if(win.hidden||title.textContent!=="Aether Chat"){clearInterval(refresh);return}if(selected)loadMessages()},3500);
registerCleanup(()=>{clearInterval(refresh);const img=preview.querySelector("img");if(img&&img.src.startsWith("blob:"))URL.revokeObjectURL(img.src)});
}
function renderUpdates(){
const p=shell("Aether Works Update Center","Everything we've shipped, what's new, and what is taking longer.");
const wrap=h("div","updates-wrap"),intro=h("p","updates-intro","Welcome back to Aether OS! Here's the development bulletin.");
const live=h("section","updates-section"),delayed=h("section","updates-section");
live.append(h("h3","","Recently built and available"));
delayed.append(h("h3","","Still in progress / delayed"));
const shipped=[

["First-person and third-person views","Switch camera modes, with smoother mouse look and camera-relative movement."],
["Medieval village environment","A village plaza with paths, buildings, market areas, trees, and gathering spots."],
["Full 3D Zone rebuild","Rebuilds the medieval village from the imported GLB pack, placing the buildings along both sides of the street and distributing every remaining prop into market, garden, and outer-lane lots."],
["Village lighting and street polish","Brighter natural daylight, warmer fill lighting, and improved readability for imported building materials."],
["Open spawn plaza and prop cleanup","Removed placeholder crate and fence clutter from spawn; relocated imported props to the outer village lanes so the central plaza stays open."],
["Aether Chess","Legal moves, check/checkmate, draws, promotion, and fixes for the chess rules library and board sizing."],
["Aether Run paper world","A paper-and-ink visual style for the platform adventure."]
];
const inProgress=[
["Aether Group Chat","Group conversations with multiple Aether accounts, shared message history, and image sharing are committed and waiting for the live deployment."],
["Aether Hub multiplayer fix","Distinct join positions and clearer multiplayer connection status are committed; verify players can see one another after the live deployment."],
["Aether Run relaxed update","Wider platforms, gentler jumps, no spike hazards, and checkpoints. The code is pushed and waiting for the next live deployment."],
["Chat image sharing","Attach images to direct messages. The code and database migration are pushed and waiting for the live deployment."],
["Medieval GLB village pack","The uploaded GLB pack and EvonX rigged avatar are committed; the Hub loads them after deployment and needs live testing."],
["Avatar animation testing","The Hub uses animation clips embedded in the EvonX GLB when available; verify movement and emotes after deployment."],
["Timekeeper outfit and birthday event","Wearable pieces, the birthday decorations, and the five-day Ultra event remain planned work."]
];
function item(list,data,state){const card=h("article","update-card"),badge=h("span","update-state",state);card.append(badge,h("strong","",data[0]),h("p","",data[1]));list.append(card)}
shipped.forEach(x=>item(live,x,"BUILT"));
inProgress.forEach(x=>item(delayed,x,"IN PROGRESS"));
const foot=h("p","updates-foot","We'll keep this page as the Aether Works development log. Statuses will change as features are actually deployed.");
wrap.append(intro,live,delayed,foot);p.append(wrap);
}
function renderRun(){
const p=shell("Aether Run","Precision platforming · reach the portal, collect shards, and beat your time.");
const box=h("div","game-shell paper-game"),canvas=h("canvas","game-canvas paper-canvas"),status=h("div","extra-status paper-status","A / D or ← / → move · Space / W / ↑ jump · S / ↓ / Shift slide · R restart"),controls=h("div","game-controls paper-controls");
canvas.width=960;canvas.height=540;canvas.setAttribute("aria-label","Aether Run precision platform game");
const left=h("button","extra-btn paper-control","◀"),right=h("button","extra-btn paper-control","▶"),jump=h("button","extra-btn paper-control","JUMP"),slide=h("button","extra-btn paper-control","SLIDE"),restart=h("button","extra-btn paper-restart","Restart");
left.setAttribute("aria-label","Move left");right.setAttribute("aria-label","Move right");jump.setAttribute("aria-label","Jump");slide.setAttribute("aria-label","Slide");
controls.append(left,right,jump,slide,restart);box.append(canvas,status,controls);p.append(box);
const c=canvas.getContext("2d");let keys={},player,cam=0,won=false,stopped=false,raf=0,last=0,jumpBuffer=0,coyote=0,wallSide=0,checkpointIndex=0,shards=0,startTime=performance.now(),finishTime=0;
const platforms=[
{x:0,y:490,w:430},{x:480,y:455,w:170},{x:700,y:420,w:160},{x:920,y:470,w:240},
{x:1220,y:430,w:150},{x:1430,y:390,w:170},{x:1650,y:450,w:220},{x:1930,y:410,w:160},
{x:2140,y:470,w:210},{x:2390,y:425,w:150},{x:2600,y:385,w:170},{x:2830,y:445,w:220},
{x:3100,y:400,w:180},{x:3330,y:460,w:220},{x:3600,y:420,w:220},{x:3860,y:470,w:320}
];
const walls=[{x:860,y:300,w:28,h:120},{x:1575,y:275,w:28,h:115},{x:2540,y:270,w:28,h:115},{x:3280,y:290,w:28,h:130}];
const hazards=[{x:350,y:468,w:52,h:22},{x:770,y:398,w:50,h:22},{x:1050,y:448,w:60,h:22},{x:1480,y:368,w:55,h:22},{x:1770,y:428,w:58,h:22},{x:2220,y:448,w:55,h:22},{x:2680,y:363,w:55,h:22},{x:3170,y:378,w:55,h:22},{x:3690,y:398,w:55,h:22}];
const moving=[{x:650,y:400,w:90,h:15,base:400,range:48,speed:1.3,phase:0},{x:1320,y:365,w:95,h:15,base:365,range:55,speed:1.1,phase:2},{x:2360,y:360,w:95,h:15,base:360,range:52,speed:1.25,phase:4}];
const checkpoints=[{x:65,y:420},{x:970,y:400},{x:1990,y:340},{x:3150,y:330}],goal=4100;
const coins=[{x:540,y:400},{x:755,y:365},{x:990,y:410},{x:1260,y:375},{x:1510,y:335},{x:1730,y:390},{x:2180,y:410},{x:2430,y:375},{x:2660,y:335},{x:2900,y:400},{x:3370,y:415},{x:3650,y:375}].map(a=>({...a,taken:false}));
function spawn(){const cp=checkpoints[checkpointIndex];player={x:cp.x,y:cp.y,vx:0,vy:0,w:25,h:42,on:false,sliding:false,face:1,wall:0};jumpBuffer=0;coyote=0;wallSide=0}
function reset(){checkpointIndex=0;coins.forEach(a=>a.taken=false);shards=0;cam=0;won=false;finishTime=0;startTime=performance.now();spawn();status.textContent="Reach the portal · shards "+shards+"/"+coins.length}
reset();
function press(k){keys[k]=true;if(k===" "||k==="w"||k==="arrowup")jumpBuffer=.18}
function release(k){keys[k]=false}
restart.onclick=reset;
const down=e=>{const k=e.key.toLowerCase();if([" ","arrowup","arrowleft","arrowright"].includes(k))e.preventDefault();press(k);if(k==="r")reset()};
const up=e=>release(e.key.toLowerCase()),clearKeys=()=>{keys={}};
window.addEventListener("keydown",down);window.addEventListener("keyup",up);window.addEventListener("blur",clearKeys);
function bindHold(btn,k){const start=e=>{e.preventDefault();btn.setPointerCapture?.(e.pointerId);press(k)},end=e=>{e.preventDefault();release(k)};btn.addEventListener("pointerdown",start);btn.addEventListener("pointerup",end);btn.addEventListener("pointercancel",end);btn.addEventListener("lostpointercapture",end);return()=>{btn.removeEventListener("pointerdown",start);btn.removeEventListener("pointerup",end);btn.removeEventListener("pointercancel",end);btn.removeEventListener("lostpointercapture",end)}}
const unbind=[bindHold(left,"arrowleft"),bindHold(right,"arrowright"),bindHold(jump," "),bindHold(slide,"shift")];
function hit(a,b){return a.x+a.w>b.x&&a.x<b.x+b.w&&a.y+a.h>b.y&&a.y<b.y+b.h}
function drawBackground(){
c.fillStyle="#f5e9c9";c.fillRect(0,0,960,540);
for(let i=0;i<100;i++){const x=(i*137-cam*.18)%960,y=(i*83)%540;c.fillStyle=i%3?"rgba(110,82,48,.055)":"rgba(255,255,255,.32)";c.fillRect((x+960)%960,y,1.5,1.5)}
c.fillStyle="rgba(132,105,67,.10)";for(let i=0;i<12;i++){const x=((i*180-cam*.3)%1100+1100)%1100;c.beginPath();c.arc(x,160+(i%3)*38,32+(i%4)*10,0,Math.PI*2);c.fill()}
c.fillStyle="#9a754b";c.font="bold 17px Georgia";c.fillText("AETHER RUN  /  THE SHATTERED TRAIL",24,32);
c.fillStyle="#765c3e";c.font="bold 14px system-ui";c.fillText("SHARDS "+shards+" / "+coins.length,790,32);
}
function frame(t){
if(stopped)return;raf=requestAnimationFrame(frame);const dt=Math.min(.033,(t-last)/1000||.016);last=t;
moving.forEach(m=>m.y=m.base+Math.sin(t*.001*m.speed+m.phase)*m.range);
drawBackground();
if(!won){
const leftHeld=keys.a||keys.arrowleft,rightHeld=keys.d||keys.arrowright,dir=(rightHeld?1:0)-(leftHeld?1:0),sliding=!!(keys.s||keys.arrowdown||keys.shift);
if(dir)player.face=dir;
player.sliding=sliding&&player.on;
const targetW=player.sliding?38:25,targetH=player.sliding?24:42;
if(player.h!==targetH){const bottom=player.y+player.h;player.h=targetH;player.w=targetW;player.y=bottom-player.h}
const accel=player.on?34:22,max=player.sliding?7.2:6.4;
player.vx+=dir*accel*dt;player.vx*=dir?Math.pow(.91,dt*60):Math.pow(player.on?.78:.985,dt*60);player.vx=Math.max(-max,Math.min(max,player.vx));
if(player.on)coyote=.13;else coyote=Math.max(0,coyote-dt);
jumpBuffer=Math.max(0,jumpBuffer-dt);
if(jumpBuffer>0&&(coyote>0||player.wall)){
player.vy=-11.8;
if(player.wall){player.vx=-player.wall*7.5;player.face=-player.wall}
player.on=false;coyote=0;player.wall=0;jumpBuffer=0;
}
player.vy=Math.min(13,player.vy+31*dt);
const oldX=player.x,oldY=player.y;player.x+=player.vx*60*dt;player.wall=0;
const solids=platforms.concat(moving);
for(const pl of solids){
const vertical=player.y+player.h>pl.y+4&&player.y<pl.y+55;
if(vertical&&oldX+player.w<=pl.x&&player.x+player.w>pl.x){player.x=pl.x-player.w;player.vx=0;player.wall=1}
else if(vertical&&oldX>=pl.x+pl.w&&player.x<pl.x+pl.w){player.x=pl.x+pl.w;player.vx=0;player.wall=-1}
}
for(const w of walls){const rect={x:w.x,y:w.y,w:w.w,h:w.h};if(hit(player,rect)){if(oldX+player.w<=w.x){player.x=w.x-player.w;player.vx=0;player.wall=1}else if(oldX>=w.x+w.w){player.x=w.x+w.w;player.vx=0;player.wall=-1}else if(oldY+player.h<=w.y){player.y=w.y-player.h;player.vy=0}}}
player.y+=player.vy*60*dt;player.on=false;
for(const pl of solids){if(player.x+player.w>pl.x&&player.x<pl.x+pl.w&&oldY+player.h<=pl.y+4&&player.y+player.h>=pl.y&&player.vy>=0){player.y=pl.y-player.h;player.vy=0;player.on=true}}
for(const hz of hazards){if(hit(player,hz)){spawn();status.textContent="Watch the spikes — checkpoint restored."}}
if(player.y>650){spawn();status.textContent="Try that jump again — checkpoint restored."}
for(const cp of checkpoints){if(player.x>=cp.x&&checkpoints.indexOf(cp)>checkpointIndex){checkpointIndex=checkpoints.indexOf(cp);status.textContent="Checkpoint saved · shard hunt "+shards+"/"+coins.length}}
coins.forEach(coin=>{if(!coin.taken&&hit(player,{x:coin.x-9,y:coin.y-9,w:18,h:18})){coin.taken=true;shards++;status.textContent="Shard collected! "+shards+"/"+coins.length}});
if(player.x+player.w>goal){won=true;finishTime=(performance.now()-startTime)/1000;status.textContent="Portal reached! "+finishTime.toFixed(2)+"s · "+shards+"/"+coins.length+" shards · press Restart to race again."}
cam=Math.max(0,Math.min(goal-650,player.x-280));
}
c.save();c.translate(-cam,0);
platforms.forEach((pl,i)=>{c.fillStyle=i%2?"#d5bd8d":"#e4cea0";c.strokeStyle="#725638";c.lineWidth=3;c.beginPath();c.rect(pl.x,pl.y,pl.w,50);c.fill();c.stroke();c.strokeStyle="#fff4d5";c.lineWidth=3;c.beginPath();c.moveTo(pl.x+5,pl.y+7);c.lineTo(pl.x+pl.w-5,pl.y+7);c.stroke()});
moving.forEach(pl=>{c.fillStyle="#a9b9a5";c.strokeStyle="#4c675d";c.lineWidth=3;c.fillRect(pl.x,pl.y,pl.w,15);c.strokeRect(pl.x,pl.y,pl.w,15)});
walls.forEach(w=>{c.fillStyle="#b28b60";c.strokeStyle="#725638";c.lineWidth=3;c.fillRect(w.x,w.y,w.w,w.h);c.strokeRect(w.x,w.y,w.w,w.h)});
hazards.forEach(hz=>{c.fillStyle="#b84c48";c.strokeStyle="#6e3430";c.lineWidth=2;c.beginPath();for(let x=0;x<hz.w;x+=18){c.moveTo(hz.x+x,hz.y+hz.h);c.lineTo(hz.x+x+9,hz.y);c.lineTo(hz.x+x+18,hz.y+hz.h)}c.closePath();c.fill();c.stroke()});
checkpoints.forEach((cp,i)=>{c.strokeStyle="#594a39";c.lineWidth=4;c.beginPath();c.moveTo(cp.x,cp.y+40);c.lineTo(cp.x,cp.y-28);c.stroke();c.fillStyle=i<=checkpointIndex?"#6f9b7b":"#b79b6b";c.beginPath();c.moveTo(cp.x,cp.y-27);c.lineTo(cp.x+26,cp.y-17);c.lineTo(cp.x,cp.y-7);c.fill()});
coins.forEach(coin=>{if(coin.taken)return;c.fillStyle="#e2b74d";c.strokeStyle="#76542e";c.lineWidth=2;c.beginPath();c.arc(coin.x,coin.y,9,0,Math.PI*2);c.fill();c.stroke();c.fillStyle="#fff1b9";c.fillRect(coin.x-2,coin.y-5,3,10)});
c.fillStyle="#d9a84e";c.strokeStyle="#76542e";c.lineWidth=4;c.beginPath();c.ellipse(goal+4,438,17,49,0,0,Math.PI*2);c.fill();c.stroke();c.fillStyle="#fff0bd";c.beginPath();c.ellipse(goal+4,438,8,39,0,0,Math.PI*2);c.fill();
c.fillStyle="#fff8e8";c.strokeStyle="#574b3a";c.lineWidth=3;c.beginPath();c.roundRect(player.x,player.y,player.w,player.h,player.sliding?9:5);c.fill();c.stroke();
c.fillStyle="#83a9a0";c.fillRect(player.x+4,player.y+player.h*.45,player.w-8,player.h*.48);c.strokeStyle="#574b3a";c.lineWidth=2;c.beginPath();c.moveTo(player.x+player.w*.35,player.y+player.h*.5);c.lineTo(player.x+player.w*.35,player.y+player.h*.62);c.stroke();
c.fillStyle="#554737";c.beginPath();c.arc(player.x+(player.face>0?player.w*.68:player.w*.32),player.y+player.h*.23,2,0,Math.PI*2);c.fill();
c.restore();
if(!won){c.fillStyle="rgba(62,49,32,.16)";c.fillRect(20,48,180,7);c.fillStyle="#8b7755";c.fillRect(20,48,180*Math.min(1,player.x/goal),7)}
else{c.fillStyle="rgba(61,48,31,.10)";c.fillRect(0,0,960,540);c.fillStyle="#765c3e";c.font="bold 30px Georgia";c.fillText("TRAIL COMPLETE",350,270);c.font="16px system-ui";c.fillText("Time "+finishTime.toFixed(2)+"s  ·  Shards "+shards+"/"+coins.length,370,300)}
}
raf=requestAnimationFrame(frame);
registerCleanup(()=>{stopped=true;cancelAnimationFrame(raf);window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",clearKeys);unbind.forEach(fn=>fn());keys={}})
}
function renderChess(){const p=shell("Aether Chess","Full-rule two-player chess · legal moves, check, checkmate, draws and promotion.");const wrap=h("div","chess-shell"),board=h("div","chess-board"),info=h("div","chess-info"),turn=h("h3","","Loading chess…"),message=h("p","extra-muted","Preparing the chess rules engine."),reset=h("button","extra-btn","New game");wrap.append(board,info);info.append(turn,message,reset);p.append(wrap);let game=null,selected=null,targets=[];const glyph={wk:"♔",wq:"♕",wr:"♖",wb:"♗",wn:"♘",wp:"♙",bk:"♚",bq:"♛",br:"♜",bb:"♝",bn:"♞",bp:"♟"};function stateText(){if(game.in_checkmate())return (game.turn()==="w"?"Black":"White")+" wins by checkmate.";if(game.in_draw())return "Draw — "+(game.in_stalemate()?"stalemate":game.in_threefold_repetition()?"threefold repetition":game.insufficient_material()?"insufficient material":"draw rule")+".";
if(game.in_check())return (game.turn()==="w"?"White":"Black")+" is in check.";return (game.turn()==="w"?"White":"Black")+" to move."}function draw(){board.replaceChildren();const rows=game.board();for(let r=0;r<8;r++)for(let c=0;c<8;c++){const sqName="abcdefgh"[c]+(8-r),piece=rows[r][c],button=h("button","chess-square "+((r+c)%2?"dark":"light"),piece?glyph[piece.color+piece.type]:"");button.setAttribute("aria-label",sqName+(piece?" "+piece.color+" "+piece.type:" empty"));if(selected===sqName)button.classList.add("selected");if(targets.includes(sqName))button.classList.add("hint");button.onclick=()=>click(sqName);board.append(button)}turn.textContent=stateText();reset.disabled=false}function click(square){if(!game||game.game_over())return;if(selected&&targets.includes(square)){let promotion="q";if((game.get(selected).type==="p")&&(square.endsWith("8")||square.endsWith("1"))){const choice=(prompt("Promote to queen, rook, bishop, or knight? (q/r/b/n)","q")||"q").toLowerCase();promotion=["q","r","b","n"].includes(choice)?choice:"q"}const result=game.move({from:selected,to:square,promotion});selected=null;targets=[];if(result)message.textContent=(result.san||"Move made.")+(result.flags.includes("e")?" · en passant":result.flags.includes("k")||result.flags.includes("q")?" · castling":"");draw();return}const piece=game.get(square);if(piece&&piece.color===game.turn()){selected=square;targets=game.moves({square,verbose:true}).map(m=>m.to);message.textContent=targets.length?"Choose a highlighted destination.":"That piece has no legal moves.";draw()}else{selected=null;targets=[];message.textContent="Select one of the side-to-move pieces.";draw()}}function fresh(){game=new window.Chess();selected=null;targets=[];message.textContent="White moves first. Select a piece to see legal moves.";draw()}reset.onclick=fresh;const load=()=>new Promise((resolve,reject)=>{if(window.Chess)return resolve();const sc=document.createElement("script");sc.src="https://cdn.jsdelivr.net/npm/chess.js@0.10.3/chess.min.js";sc.onload=()=>window.Chess?resolve():reject(Error("Chess rules engine did not initialize."));sc.onerror=()=>reject(Error("Could not load the chess rules engine. Check your connection."));document.head.append(sc)});load().then(fresh).catch(e=>{turn.textContent="Chess unavailable";message.textContent=e.message;reset.disabled=true})}
function renderHub(){
const p=shell("Aether Hub","Medieval village plaza · WASD to move · C to crouch · use the emote buttons.");
const box=h("div","hub-shell"),canvas=h("div","hub-canvas"),controls=h("div","hub-controls"),status=h("div","extra-status","Loading village…"),tag=h("input");
tag.value="Player";tag.maxLength=18;tag.style.width="112px";
const crouchBtn=h("button","extra-btn","Crouch"),waveBtn=h("button","extra-btn","Wave"),danceBtn=h("button","extra-btn","Dance"),viewBtn=h("button","extra-btn","Switch to Third Person");
controls.append(h("span","extra-muted","Name"),tag,crouchBtn,waveBtn,danceBtn,viewBtn,status);box.append(canvas,controls);p.append(box);
let stopped=false;
const load=()=>new Promise((resolve,reject)=>{if(window.THREE)return resolve();const sc=document.createElement("script");sc.src="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js";sc.onload=resolve;sc.onerror=()=>reject(Error("3D engine could not load."));document.head.append(sc)});
load().then(async()=>{
const mods=await Promise.all([
import("https://esm.sh/three@0.160.0/examples/jsm/loaders/GLTFLoader.js"),
import("https://esm.sh/three@0.160.0/examples/jsm/utils/SkeletonUtils.js"),
import("https://esm.sh/jszip@3.10.1")
]);
const GLTFLoader=mods[0].GLTFLoader,cloneSkeleton=mods[1].clone,JSZip=mods[2].default,gltfLoader=new GLTFLoader();
let avatarTemplate=null,avatarClips=[];
try{const avatar=await Promise.race([new Promise((resolve,reject)=>gltfLoader.load("/evonx-blank-rigged.glb",resolve,undefined,reject)),new Promise((_,reject)=>setTimeout(()=>reject(Error("Avatar load timed out; using fallback character.")),10000))]);avatarTemplate=avatar.scene;avatarClips=avatar.animations||[];}catch(e){console.warn("Avatar load failed; continuing with fallback character",e)}

if(stopped)return;
const T=window.THREE,scene=new T.Scene();scene.background=new T.Color(0x9bc6df);scene.fog=new T.Fog(0x9bc6df,42,105);
const camera=new T.PerspectiveCamera(58,1,.1,180);camera.position.set(0,12,20);
const renderer=new T.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.NoToneMapping;renderer.toneMappingExposure=1;renderer.outputColorSpace=T.SRGBColorSpace;canvas.replaceChildren(renderer.domElement);renderer.domElement.style.width="100%";renderer.domElement.style.height="440px";renderer.domElement.style.display="block";renderer.domElement.tabIndex=0;
scene.add(new T.HemisphereLight(0xe8f5ff,0xb4a27c,4.2));
const sun=new T.DirectionalLight(0xfff4df,3.6);sun.position.set(-22,38,18);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-52;sun.shadow.camera.right=52;sun.shadow.camera.top=52;sun.shadow.camera.bottom=-52;sun.shadow.bias=-0.00015;sun.shadow.normalBias=0.035;sun.shadow.radius=5;scene.add(sun);
const fill=new T.DirectionalLight(0xe1edff,2.0);fill.position.set(24,18,-24);scene.add(fill);
scene.add(new T.AmbientLight(0xffffff,0.9));
const mat=(color,roughness=.9)=>new T.MeshStandardMaterial({color,roughness});
const wood=mat(0x79502e),darkWood=mat(0x4b3022),plaster=mat(0xe5cda0),cream=mat(0xf1dfb8),roof=mat(0x743b32),roof2=mat(0x57342c),stone=mat(0x898477),darkStone=mat(0x5c5b55),grass=mat(0x6d9450),leaf=mat(0x477b42),leaf2=mat(0x71964c),metal=mat(0x454b4c),water=mat(0x4d9fb0);
function mesh(geo,material,parent,x,y,z,rx=0,ry=0,rz=0){const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
const ground=mesh(new T.PlaneGeometry(120,120),grass,scene,0,-.12,0,-Math.PI/2);
function path(x,z,w,d){mesh(new T.BoxGeometry(w,.12,d),stone,scene,x,-.02,z);for(let i=0;i<Math.max(1,Math.floor(w*d/3));i++){const px=x+(Math.random()-.5)*w*.86,pz=z+(Math.random()-.5)*d*.86;mesh(new T.BoxGeometry(.48,.035,.38),i%2?darkStone:cream,scene,px,.06,pz,0,Math.random()*Math.PI,0)}}
const villageHouseGroups=[];
function house(x,z,s=1,wall=plaster,roofMat=roof){
const g=new T.Group();g.position.set(x,0,z);scene.add(g);villageHouseGroups.push(g);
mesh(new T.BoxGeometry(4*s,2.55*s,3.5*s),wall,g,0,1.3*s,0);
mesh(new T.ConeGeometry(2.85*s,1.9*s,4),roofMat,g,0,3.45*s,0,0,Math.PI/4,0);
mesh(new T.BoxGeometry(.78*s,1.45*s,.12*s),darkWood,g,0,.73*s,1.81*s);
mesh(new T.BoxGeometry(.92*s,.13*s,.18*s),wood,g,0,1.5*s,1.82*s);
for(const wx of [-1.25,1.25]){mesh(new T.BoxGeometry(.66*s,.72*s,.12*s),wood,g,wx,1.55*s,1.82*s);mesh(new T.BoxGeometry(.48*s,.55*s,.08*s),water,g,wx,1.55*s,1.9*s)}
mesh(new T.BoxGeometry(.55*s,1.2*s,.58*s),stone,g,1.25*s,3.4*s,-.8*s);
return g;
}
function tree(x,z,s=1){const g=new T.Group();g.position.set(x,0,z);scene.add(g);mesh(new T.CylinderGeometry(.18*s,.28*s,1.7*s,7),wood,g,0,.8*s,0);mesh(new T.IcosahedronGeometry(1.05*s,1),leaf,g,0,2*s,0);mesh(new T.IcosahedronGeometry(.72*s,1),leaf2,g,.42*s,2.35*s,.08*s)}
function bench(x,z,rot=0){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rot;scene.add(g);mesh(new T.BoxGeometry(1.8,.16,.55),wood,g,0,.65,0);mesh(new T.BoxGeometry(1.8,.55,.13),darkWood,g,0,.98,-.2);for(const xx of [-.68,.68])mesh(new T.BoxGeometry(.13,.65,.13),darkWood,g,xx,.32,0)}
function well(x,z){const g=new T.Group();g.position.set(x,0,z);scene.add(g);mesh(new T.CylinderGeometry(.8,.9,.75,12),stone,g,0,.4,0);mesh(new T.CylinderGeometry(.63,.63,.12,16),water,g,0,.81,0);for(const xx of [-.75,.75])mesh(new T.BoxGeometry(.13,1.5,.13),darkWood,g,xx,1.5,0);mesh(new T.BoxGeometry(1.8,.14,.16),wood,g,0,2.25,0);mesh(new T.ConeGeometry(1.15,.65,4),roof,g,0,2.7,0,0,Math.PI/4,0)}
function stall(x,z,cloth=0xb64e3d){const g=new T.Group();g.position.set(x,0,z);scene.add(g);for(const xx of [-.9,.9])for(const zz of [-.55,.55])mesh(new T.CylinderGeometry(.07,.07,2.2,6),wood,g,xx,1.1,zz);mesh(new T.BoxGeometry(2.2,.16,1.5),wood,g,0,1.15,0);mesh(new T.BoxGeometry(2.45,.16,1.8),mat(cloth),g,0,2.25,0);for(let i=0;i<5;i++)mesh(new T.BoxGeometry(.45,.08,1.82),mat(i%2?0xe9d7b2:cloth),g,-.8+i*.4,2.13,0)}
function tower(x,z){const g=new T.Group();g.position.set(x,0,z);scene.add(g);mesh(new T.BoxGeometry(2.2,5.8,2.2),stone,g,0,2.9,0);mesh(new T.ConeGeometry(1.8,2.4,4),roof2,g,0,7,0,0,Math.PI/4,0);mesh(new T.BoxGeometry(.45,1,.12),darkWood,g,0,4.7,1.13)}
function gazebo(x,z){const g=new T.Group();g.position.set(x,0,z);scene.add(g);for(let i=0;i<6;i++){const a=i*Math.PI/3;mesh(new T.CylinderGeometry(.09,.12,2.7,7),wood,g,Math.cos(a)*2,1.35,Math.sin(a)*2)}mesh(new T.ConeGeometry(2.6,1.5,6),roof,g,0,3.35,0)}
function bonfire(x,z){const g=new T.Group();g.position.set(x,0,z);scene.add(g);mesh(new T.CylinderGeometry(.75,.85,.22,10),darkStone,g,0,.12,0);for(let i=0;i<6;i++){const a=i*Math.PI/3;mesh(new T.CylinderGeometry(.1,.12,1.35,6),wood,g,Math.cos(a)*.28,.38,Math.sin(a)*.28,Math.PI/2,0,a)}mesh(new T.ConeGeometry(.38,1.15,7),mat(0xff9b36,.6),g,0,.9,0)}
// Village green, paths and central square.
path(0,1,7,58);path(0,-2,48,5);path(-14,1,4,30);path(14,1,4,30);path(0,17,40,4);
// Side lanes connect both rows of homes back into the central market street.
path(-25,-8,4,44);path(25,-8,4,44);path(0,-27,54,4);path(0,29,54,4);
mesh(new T.BoxGeometry(15,.14,13),mat(0xb4a88d),scene,0,-.01,0);
well(0,0);stall(-5,-1,0x9f443b);stall(5,-1,0x426b9b);bench(-3,4,.2);bench(3,4,-.2);
// Homes and village services.
house(-12,-10,1.1);house(-12,0,.9,cream,roof2);house(-12,10,1,plaster,roof);
house(12,-10,1.05,cream,roof2);house(12,0,.95);house(12,10,1.1,plaster,roof2);
const inn=house(-7,-17,1.3,cream,roof2);inn.userData.kind="Inn";
house(7,-17,1.25,plaster,roof);
const smith=house(7,17,1.2,cream,roof);mesh(new T.BoxGeometry(.8,1.5,.8),metal,smith,1.8,1.2,-.5);
house(-7,17,1.2);tower(0,22);
gazebo(-19,-8);bonfire(-19,-4);bench(-16,-4,Math.PI/2);
for(let i=0;i<8;i++){tree(-23+i*6,-23,1+(i%3)*.12);tree(-23+i*6,23,.9+(i%2)*.2)}
for(let i=0;i<7;i++){tree(-24,-17+i*5,.85);tree(24,-17+i*5,1)}
// Keep the player spawn and central plaza open; no placeholder crate piles or fence blocks.
const portal=new T.Mesh(new T.TorusGeometry(1.1,.1,10,40),new T.MeshStandardMaterial({color:0x8a7bff,emissive:0x3322aa}));portal.position.set(0,2.5,-23);scene.add(portal);
// Player and multiplayer representations.
function setAvatarState(player,state){
const actions=player.userData.avatarActions;if(!actions)return;
const names=Object.keys(actions),key=names.find(k=>state==="idle"?/idle|stand/i.test(k):state==="walk"?/walk|run/i.test(k):state==="crouch"?/crouch/i.test(k):state==="wave"?/wave/i.test(k):state==="dance"?/dance|victory/i.test(k):false)||names.find(k=>/idle|stand/i.test(k))||names[0];
if(!key||player.userData.activeAvatarAction===key)return;
const next=actions[key];next.reset().fadeIn(.18).play();const old=actions[player.userData.activeAvatarAction];if(old&&old!==next)old.fadeOut(.18);player.userData.activeAvatarAction=key;
}
function addTVHead(g){
const shell=new T.Group();shell.position.y=1.92;g.add(shell);
const frame=new T.Mesh(new T.BoxGeometry(.88,.72,.62),new T.MeshStandardMaterial({color:0x101020,metalness:.72,roughness:.25}));shell.add(frame);
const screen=new T.Mesh(new T.BoxGeometry(.73,.53,.035),new T.MeshStandardMaterial({color:0x170d36,emissive:0x3810a0,emissiveIntensity:.85,roughness:.28}));screen.position.set(0,0,-.326);shell.add(screen);
const eyeWhite=new T.Mesh(new T.SphereGeometry(.18,20,16),new T.MeshStandardMaterial({color:0xf1eaff,emissive:0x4c25aa,emissiveIntensity:.32}));eyeWhite.scale.set(1.25,.82,.22);eyeWhite.position.set(0,0,-.36);shell.add(eyeWhite);
const pupil=new T.Group();pupil.position.set(0,0,-.405);shell.add(pupil);
const iris=new T.Mesh(new T.SphereGeometry(.082,18,14),new T.MeshStandardMaterial({color:0x9d55ff,emissive:0x762cff,emissiveIntensity:1.1}));iris.scale.set(1,.95,.48);pupil.add(iris);
const core=new T.Mesh(new T.SphereGeometry(.035,14,12),new T.MeshBasicMaterial({color:0x17052e}));core.position.z=-.035;pupil.add(core);
const antennaMat=new T.MeshStandardMaterial({color:0x24213b,metalness:.7,roughness:.3}),tipMat=new T.MeshStandardMaterial({color:0xa95cff,emissive:0x762cff,emissiveIntensity:1.5});
for(const side of [-1,1]){const stem=new T.Mesh(new T.CylinderGeometry(.018,.025,.34,8),antennaMat);stem.position.set(side*.25,.51,0);stem.rotation.z=side*.24;shell.add(stem);const tip=new T.Mesh(new T.BoxGeometry(.13,.13,.13),tipMat);tip.position.set(side*.29,.68,0);shell.add(tip)}
const buttonMat=new T.MeshStandardMaterial({color:0x7651bd,emissive:0x32106a,emissiveIntensity:.5});
for(let j=0;j<2;j++){const b=new T.Mesh(new T.BoxGeometry(.055,.055,.025),buttonMat);b.position.set(.39,.18-j*.14,-.18);shell.add(b)}
g.userData.tvPupil=pupil;
}
function addAdminSet(g){
const silver=new T.MeshStandardMaterial({color:0xcbd5e8,metalness:.88,roughness:.2}),bright=new T.MeshStandardMaterial({color:0xf4f7ff,metalness:.8,roughness:.16}),violet=new T.MeshStandardMaterial({color:0x9b82ff,metalness:.55,roughness:.25,emissive:0x34206f,emissiveIntensity:.55});
const armor=new T.Group();g.add(armor);
const chest=new T.Mesh(new T.BoxGeometry(.78,.68,.24),silver);chest.position.set(0,1.12,-.31);armor.add(chest);
const crest=new T.Mesh(new T.BoxGeometry(.2,.42,.035),violet);crest.position.set(0,1.14,-.45);armor.add(crest);
for(const side of [-1,1]){
const shoulder=new T.Mesh(new T.SphereGeometry(.25,12,10),bright);shoulder.scale.set(1.25,.72,1);shoulder.position.set(side*.48,1.48,0);armor.add(shoulder);
const wing=new T.Group();wing.position.set(side*.48,1.42,.28);wing.rotation.z=side*-.22;armor.add(wing);
for(let i=0;i<5;i++){const feather=new T.Mesh(new T.BoxGeometry(.16,.72-i*.07,.12),i%2?bright:silver);feather.position.set(side*(.18+i*.13),.22+i*.12,.02);feather.rotation.z=side*-.48;wing.add(feather)}
const bracer=new T.Mesh(new T.BoxGeometry(.2,.48,.2),silver);bracer.position.set(side*.43,.75,-.02);armor.add(bracer);
const dagger=new T.Mesh(new T.ConeGeometry(.075,.55,5),bright);dagger.position.set(side*.48,.48,-.05);dagger.rotation.x=Math.PI;armor.add(dagger);
}
const halo=new T.Mesh(new T.TorusGeometry(.38,.045,8,32),bright);halo.position.y=2.23;halo.rotation.x=Math.PI/2;armor.add(halo);
for(let i=0;i<3;i++){const shard=new T.Mesh(new T.OctahedronGeometry(.09),violet);shard.position.set((i-1)*.18,2.23,.02);armor.add(shard)}
}
const makePlayer=(color,labelText,username="")=>{const g=new T.Group(),body=new T.Mesh(new T.CapsuleGeometry(.32,.78,4,8),mat(color)),head=new T.Mesh(new T.SphereGeometry(.27,16,12),mat(0xf1d9bd));body.position.y=.95;head.position.y=1.72;body.castShadow=head.castShadow=true;g.add(body,head);
if(avatarTemplate){
const avatar=cloneSkeleton(avatarTemplate),bounds=new T.Box3().setFromObject(avatar),size=bounds.getSize(new T.Vector3());
avatar.scale.setScalar(1.8/Math.max(.01,size.y));const fitted=new T.Box3().setFromObject(avatar);avatar.position.y-=fitted.min.y;
avatar.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});g.add(avatar);body.visible=false;head.visible=false;
const mixer=new T.AnimationMixer(avatar),actions={};avatarClips.forEach((clip,i)=>{actions[clip.name||("animation"+i)]=mixer.clipAction(clip)});
g.userData.avatar=avatar;g.userData.mixer=mixer;g.userData.avatarActions=actions;if(Object.keys(actions).length)setAvatarState(g,"idle");
}
const ring=new T.Mesh(new T.TorusGeometry(.43,.035,8,24),mat(color));ring.rotation.x=Math.PI/2;ring.position.y=.07;g.add(ring);const labelCanvas=document.createElement("canvas");labelCanvas.width=512;labelCanvas.height=128;const labelContext=labelCanvas.getContext("2d");const labelTexture=new T.CanvasTexture(labelCanvas);labelTexture.colorSpace=T.SRGBColorSpace;const labelSprite=new T.Sprite(new T.SpriteMaterial({map:labelTexture,transparent:true,depthTest:false}));labelSprite.scale.set(3.35,.84,1);labelSprite.position.y=2.65;g.add(labelSprite);scene.add(g);g.userData.body=body;g.userData.head=head;g.userData.username=username;if(["land001","justlp566"].includes(username))addTVHead(g);if(username==="justlp001")addAdminSet(g);g.userData.labelCanvas=labelCanvas;g.userData.labelContext=labelContext;g.userData.labelTexture=labelTexture;g.userData.labelSprite=labelSprite;setPlayerLabel(g,labelText||"Player");return g};
function setPlayerLabel(player,text){const label=String(text||"Player").replace(/[<>]/g,"").slice(0,18)||"Player";const ctx=player.userData.labelContext;if(!ctx)return;ctx.clearRect(0,0,512,128);ctx.fillStyle="rgba(10,12,32,.86)";ctx.fillRect(12,12,488,104);ctx.strokeStyle="rgba(164,139,255,.95)";ctx.lineWidth=5;ctx.strokeRect(14,14,484,100);ctx.fillStyle="#ffffff";ctx.font="bold 42px system-ui,sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(label,256,66,450);player.userData.label=label;player.userData.labelTexture.needsUpdate=true}
let signedIn={user:{username:"player"}};try{signedIn=await Promise.race([api("/auth/me"),new Promise((_,reject)=>setTimeout(()=>reject(Error("Sign-in check timed out; joining with guest identity.")),8000))]);}catch(e){console.warn("Hub sign-in lookup failed",e)}const me=makePlayer(0x63d9c5,tag.value,signedIn?.user?.username||"player"),remote=new Map();tag.addEventListener("input",()=>setPlayerLabel(me,tag.value));let x=0,z=6,keys={},last=0,crouching=false,emote="",emoteUntil=0,firstPerson=true,heading=0,cameraYaw=0,targetCameraYaw=0,cameraPitch=0,targetCameraPitch=0;
const resize=()=>{const w=Math.max(280,canvas.clientWidth),hh=440;camera.aspect=w/hh;camera.updateProjectionMatrix();renderer.setSize(w,hh,false)};resize();
const onDown=e=>{keys[e.key.toLowerCase()]=true;if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(e.key.toLowerCase()))e.preventDefault();if(e.key.toLowerCase()==="c")crouching=true},onUp=e=>{keys[e.key.toLowerCase()]=false;if(e.key.toLowerCase()==="c")crouching=false};
window.addEventListener("keydown",onDown);window.addEventListener("keyup",onUp);renderer.domElement.addEventListener("pointerdown",()=>{renderer.domElement.focus();if(document.pointerLockElement!==renderer.domElement&&renderer.domElement.requestPointerLock)renderer.domElement.requestPointerLock()});const onMouseLook=e=>{if(document.pointerLockElement!==renderer.domElement)return;targetCameraYaw-=e.movementX*.0022;targetCameraPitch=Math.max(-1.25,Math.min(1.25,targetCameraPitch-e.movementY*.0022))};document.addEventListener("mousemove",onMouseLook);
crouchBtn.onclick=()=>{crouching=!crouching;crouchBtn.textContent=crouching?"Stand":"Crouch"};
waveBtn.onclick=()=>{emote="wave";emoteUntil=performance.now()+1300};
danceBtn.onclick=()=>{emote="dance";emoteUntil=performance.now()+2200};
viewBtn.onclick=()=>{firstPerson=!firstPerson;viewBtn.textContent=firstPerson?"Switch to Third Person":"Switch to First Person";me.visible=!firstPerson;};
me.visible=false;
let spawnAssigned=false;
function assignSpawn(username){
let hash=0;for(let i=0;i<username.length;i++)hash=(hash*31+username.charCodeAt(i))>>>0;
const slot=hash%16,angle=slot*Math.PI/8;
return {x:Math.cos(angle)*5.2,z:6+Math.sin(angle)*5.2};
}
async function sync(){
if(stopped||win.hidden||title.textContent!=="3D Hub")return;
try{
await api("/hub/presence",{method:"POST",body:JSON.stringify({x,z,displayName:tag.value,yaw:cameraYaw,pitch:cameraPitch})});
const d=await api("/hub/presence");
if(!spawnAssigned){const spawn=assignSpawn(d.you||"player");x=spawn.x;z=spawn.z;me.position.set(x,0,z);spawnAssigned=true}
const seen=new Set();
d.players.filter(a=>a.username!==d.you).forEach(a=>{
seen.add(a.username);const displayName=a.display_name||a.username;
if(!remote.has(a.username)){const player=makePlayer(0xe6a35c,displayName,a.username);player.position.set(Number(a.x),0,Number(a.z));player.userData.targetX=Number(a.x);player.userData.targetZ=Number(a.z);player.userData.targetYaw=Number(a.yaw)||0;player.userData.targetPitch=Number(a.pitch)||0;remote.set(a.username,player)}
const m=remote.get(a.username);m.userData.targetX=Number(a.x);m.userData.targetZ=Number(a.z);m.userData.targetYaw=Number(a.yaw)||0;m.userData.targetPitch=Number(a.pitch)||0;
if(m.userData.label!==displayName)setPlayerLabel(m,displayName);
});
for(const [k,m] of remote)if(!seen.has(k)){scene.remove(m);m.userData.labelTexture.dispose();remote.delete(k)}
status.textContent=remote.size?remote.size+" other player(s) connected in this village":"Connected · waiting for other players to join the 3D Hub";
}catch(e){status.textContent="Multiplayer connection issue: "+e.message}
if(!stopped)setTimeout(sync,900);
}
sync();
(async()=>{
try{
const response=await fetch("/aether-medieval-village-glb-import.zip");if(!response.ok)throw Error("Village archive download failed.");
const archive=await JSZip.loadAsync(await response.arrayBuffer());
const entries=Object.values(archive.files).filter(f=>!f.dir&&f.name.toLowerCase().endsWith(".glb"));
let added=0,buildingCount=0,propCount=0,houseCount=0;
const houseSlots=[
{x:-12,z:-10,rot:Math.PI/2},{x:-12,z:0,rot:Math.PI/2},{x:-12,z:10,rot:Math.PI/2},
{x:12,z:-10,rot:-Math.PI/2},{x:12,z:0,rot:-Math.PI/2},{x:12,z:10,rot:-Math.PI/2}
];
const serviceSlots=[
{match:/inn|tavern/,x:-7,z:-17,rot:Math.PI},
{match:/blacksmith|smithy|smith/,x:7,z:17,rot:0},

{match:/mill|sawmill/,x:-22,z:17,rot:0},
{match:/bell.?tower|tower/,x:0,z:22,rot:0},
{match:/stable/,x:22,z:17,rot:0},
{match:/shop/,x:7,z:-17,rot:Math.PI}
];
const propSlots=[
[-43,-32],[-43,-22],[-43,-12],[-43,-2],[-43,8],[-43,18],[-43,28],
[43,-32],[43,-22],[43,-12],[43,-2],[43,8],[43,18],[43,28],
[-34,-42],[-23,-42],[-12,-42],[0,-42],[12,-42],[23,-42],[34,-42],
[-34,42],[-23,42],[-12,42],[0,42],[12,42],[23,42],[34,42],
[-20,-37],[-10,-38],[10,-38],[20,-37],
[-20,37],[-10,38],[10,38],[20,37],
[-38,-36],[-38,36],[38,-36],[38,36],
[-33,-4],[-33,8],[33,-4],[33,8]
];
const importedBuildings=[],importedProps=[],buildingColliders=[];
for(const file of entries){
const buffer=await file.async("arraybuffer");
const gltf=await new Promise((resolve,reject)=>gltfLoader.parse(buffer,"",resolve,reject));
const model=gltf.scene;
const assetName=file.name.toLowerCase(),baseName=assetName.split("/").pop().replace(/\.glb$/i,"");
const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3());
model.traverse(o=>{
if(!o.isMesh)return;
o.castShadow=true;o.receiveShadow=false;
const materials=Array.isArray(o.material)?o.material:[o.material];
materials.forEach(m=>{
if(!m)return;
if(m.map){
m.color.set(0xffffff);
if(m.emissive){m.emissive.set(0xffffff);m.emissiveMap=m.map;m.emissiveIntensity=.72;}
}else{
const base=m.color?m.color.clone():new T.Color(0xffffff);
if(m.color)m.color.copy(base).multiplyScalar(1.45);
if(m.emissive){m.emissive.copy(base);m.emissiveIntensity=.48;}
}
m.needsUpdate=true;
});
});
const isBuilding=/sawmill|inn|house|cottage|stable|blacksmith|smithy|mill|bell.?tower|tower|shop|tavern|building/i.test(baseName);
if(isBuilding)importedBuildings.push({model,baseName,size});
else importedProps.push({model,baseName,size});
}
importedBuildings.sort((a,b)=>a.baseName.localeCompare(b.baseName));
const usedServices=new Set(),usedHouses=new Set();
for(const asset of importedBuildings){
const {model,baseName,size}=asset;
let slotIndex=serviceSlots.findIndex((slot,index)=>!usedServices.has(index)&&slot.match.test(baseName));
let slot,service=false;
if(slotIndex>=0){slot=serviceSlots[slotIndex];usedServices.add(slotIndex);service=true}
else{
slotIndex=houseSlots.findIndex((_,index)=>!usedHouses.has(index));
if(slotIndex<0){importedProps.push(asset);continue}
slot=houseSlots[slotIndex];usedHouses.add(slotIndex);houseCount++;
}
const targetHeight=service?9.2:8.4;
model.scale.setScalar(targetHeight/Math.max(.01,size.y));
const fitted=new T.Box3().setFromObject(model),center=fitted.getCenter(new T.Vector3());
model.position.x-=center.x;model.position.z-=center.z;model.position.y-=fitted.min.y;
model.position.x+=slot.x;model.position.z+=slot.z;model.rotation.y=slot.rot;
scene.add(model);
const solidBounds=new T.Box3().setFromObject(model);
buildingColliders.push({minX:solidBounds.min.x-.45,maxX:solidBounds.max.x+.45,minZ:solidBounds.min.z-.45,maxZ:solidBounds.max.z+.45});
buildingCount++;added++;
}
for(let i=0;i<importedProps.length;i++){
const asset=importedProps[i],{model,baseName,size}=asset;
const foliage=/tree|bush|plant|flower|shrub/i.test(baseName);
const largeProp=/cart|wagon|fountain|well|statue|fence|gate|bridge|windmill/i.test(baseName);
const smallProp=/barrel|crate|bucket|basket|pot|bottle|mug|lantern|stool|chair|bench|table|sign|rock|stone|tool|sack|hay|woodpile/i.test(baseName);
const logStation=/log.?cut|lumber.?station|saw.?bench/i.test(baseName);
const targetHeight=logStation?1.15:foliage?2.85:largeProp?2.25:smallProp?1.05:1.55;
model.scale.setScalar(targetHeight/Math.max(.01,size.y));
const fitted=new T.Box3().setFromObject(model),center=fitted.getCenter(new T.Vector3());
model.position.x-=center.x;model.position.z-=center.z;model.position.y-=fitted.min.y;
const slot=propSlots[propCount%propSlots.length];
model.position.x+=slot[0];model.position.z+=slot[1];
model.rotation.y=(propCount%4)*Math.PI/2;
scene.add(model);propCount++;added++;
}
// Imported architecture replaces the procedural placeholder houses so the zone reads as one coherent GLB-built village.
if(buildingCount)for(const placeholder of villageHouseGroups)placeholder.visible=false;
status.textContent="3D Zone rebuilt · "+added+" / "+entries.length+" GLB assets placed · "+buildingCount+" buildings ("+houseCount+" houses) · "+propCount+" props · "+(avatarTemplate?"EvonX avatar loaded":"fallback avatar")+" · multiplayer connecting…";
}catch(e){console.warn("Village pack load failed",e);status.textContent="Village loaded · model pack issue: "+e.message}
})();
function animate(t){if(stopped)return;requestAnimationFrame(animate);const dt=Math.min(.045,(t-last)/1000||0);last=t;const forward=(keys.w||keys.arrowup)?1:(keys.s||keys.arrowdown)?-1:0,side=(keys.d||keys.arrowright)?1:(keys.a||keys.arrowleft)?-1:0,speed=(crouching?2.3:6.2)*dt,mag=Math.hypot(forward,side)||1,moveForward=forward/mag,moveSide=side/mag,moveX=(Math.sin(cameraYaw)*moveForward+Math.cos(cameraYaw)*moveSide),moveZ=(-Math.cos(cameraYaw)*moveForward+Math.sin(cameraYaw)*moveSide);const oldX=x,oldZ=z;
x=Math.max(-48,Math.min(48,x+moveX*speed));
for(const b of buildingColliders){if(x+.38>b.minX&&x-.38<b.maxX&&oldZ+.38>b.minZ&&oldZ-.38<b.maxZ)x=oldX;}
z=Math.max(-48,Math.min(48,z+moveZ*speed));
for(const b of buildingColliders){if(x+.38>b.minX&&x-.38<b.maxX&&z+.38>b.minZ&&z-.38<b.maxZ)z=oldZ;}
me.position.set(x,crouching?-.22:0,z);me.userData.body.scale.y=crouching?.62:1;me.userData.head.position.y=crouching?1.22:1.72;if(forward||side)heading=Math.atan2(moveX,-moveZ);me.rotation.y=heading;const cameraBlend=1-Math.exp(-14*dt);cameraYaw+=(targetCameraYaw-cameraYaw)*cameraBlend;cameraPitch+=(targetCameraPitch-cameraPitch)*cameraBlend;if(emote&&t<emoteUntil){me.rotation.z=emote==="wave"?Math.sin(t*.02)*.18:Math.sin(t*.012)*.3;me.position.y=(crouching?-.22:0)+(emote==="dance"?Math.abs(Math.sin(t*.012))*.18:0)}else{emote="";me.rotation.z=0}if(firstPerson){const eyeY=crouching?1.28:1.62,cp=Math.cos(cameraPitch);camera.position.set(x,eyeY,z);camera.lookAt(x+Math.sin(cameraYaw)*cp,eyeY+Math.sin(cameraPitch),z-Math.cos(cameraYaw)*cp)}else{const backX=x-Math.sin(cameraYaw)*10,backZ=z+Math.cos(cameraYaw)*10;camera.position.x+=(backX-camera.position.x)*.12;camera.position.z+=(backZ-camera.position.z)*.12;camera.position.y+=(7+cameraPitch*4-camera.position.y)*.12;camera.lookAt(x,1.15+cameraPitch*5,z)}setAvatarState(me,emote&&t<emoteUntil?emote:(crouching?"crouch":(forward||side?"walk":"idle")));
if(me.userData.mixer)me.userData.mixer.update(dt);
for(const player of remote.values()){player.position.x+=(player.userData.targetX-player.position.x)*.22;player.position.z+=(player.userData.targetZ-player.position.z)*.22;player.rotation.y=player.userData.targetYaw||0;if(player.userData.mixer)player.userData.mixer.update(dt)}const trackedPlayers=[me,...remote.values()];for(const subject of trackedPlayers){if(!subject.userData.tvPupil)continue;let nearest=null,nearestDist=Infinity;for(const observer of trackedPlayers){if(observer===subject)continue;const dx=observer.position.x-subject.position.x,dz=observer.position.z-subject.position.z,dist=dx*dx+dz*dz;if(dist<nearestDist){nearest=observer;nearestDist=dist}}if(nearest){const relativeYaw=(nearest.userData.targetYaw??cameraYaw)-subject.rotation.y;subject.userData.tvPupil.position.x=T.MathUtils.clamp(Math.sin(relativeYaw)*.105,-.105,.105);subject.userData.tvPupil.position.y=T.MathUtils.clamp(Math.sin(nearest.userData.targetPitch??cameraPitch)*.075,-.075,.075)}}portal.rotation.y+=dt*.45;renderer.render(scene,camera)}
requestAnimationFrame(animate);
const cleanup=()=>{stopped=true;window.removeEventListener("keydown",onDown);window.removeEventListener("keyup",onUp);document.removeEventListener("mousemove",onMouseLook);if(document.pointerLockElement===renderer.domElement&&document.exitPointerLock)document.exitPointerLock();renderer.dispose();remote.clear()};
registerCleanup(cleanup);
}).catch(e=>{status.textContent=e.message});
}
})();
