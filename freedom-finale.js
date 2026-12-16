/* Freedom Finale client: Connect, Shield, Notifications and moderation. */
(function(){
 const $=s=>document.querySelector(s), root=$("#window-content"), win=$("#app-window"), title=$("#window-name");
 const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!==undefined)n.textContent=x;return n};
 const button=(t,fn)=>{const b=el("button","finale-btn",t);b.type="button";b.onclick=fn;return b};
 const input=(hint,tag)=>{const n=el(tag||"input","finale-input");n.placeholder=hint;return n};
 const call=async(path,opts)=>{const r=await fetch("/api"+path,{credentials:"same-origin",headers:{"Content-Type":"application/json"},...(opts||{})});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"Request failed");return d};
 const note=t=>el("p","finale-muted",t);
 const frame=(name,desc)=>{win.hidden=false;title.textContent=name;root.replaceChildren();const p=el("section","finale-app");p.append(el("h2","",name),note(desc));root.append(p);return p};
 async function connect(){
  const p=frame("Aether Connect","Manage friends and start direct messages.");
  const add=el("section","finale-card"),user=input("Aether username"),status=note("");
  add.append(el("h3","","Add a connection"),user,button("Send request",async()=>{try{await call("/connect/friends",{method:"POST",body:JSON.stringify({username:user.value})});status.textContent="Friend request sent.";user.value="";await load()}catch(e){status.textContent=e.message}}),status);
  const box=el("section","finale-card"),list=el("div","finale-list");box.append(el("h3","","Connections and requests"),list);
  const dm=el("section","finale-card"),to=input("Friend username"),message=input("Write a message","textarea"),dmStatus=note("");
  dm.append(el("h3","","Direct message"),to,message,button("Send message",async()=>{try{await call("/chat/"+encodeURIComponent(to.value),{method:"POST",body:JSON.stringify({body:message.value})});dmStatus.textContent="Message sent.";message.value=""}catch(e){dmStatus.textContent=e.message}}),dmStatus);
  p.append(add,box,dm);
  async function load(){list.replaceChildren();try{const d=await call("/connect/friends");if(!d.friends.length)list.append(note("No connections yet."));d.friends.forEach(f=>{const card=el("article","finale-item"),row=el("div","finale-row");row.append(el("strong","",f.username),el("span","finale-status",f.status==="accepted"?"Connected":f.outgoing?"Request sent":"Incoming request"));card.append(row);if(f.status==="pending"&&!f.outgoing)card.append(button("Accept",async()=>{await call("/connect/friends/"+encodeURIComponent(f.username)+"/accept",{method:"POST",body:"{}"});await load()}));if(f.status==="accepted")card.append(button("Message",()=>{to.value=f.username;message.focus()}));card.append(button("Remove",async()=>{await call("/connect/friends/"+encodeURIComponent(f.username),{method:"DELETE"});await load()}));list.append(card)})}catch(e){list.append(note(e.message+" — sign in first."))}}
  await load();
 }
 async function notifications(){
  const p=frame("Notifications","Friend requests, Aether Mail, and direct-message alerts."),list=el("div","finale-list"),status=note("");
  p.append(status,button("Mark all as read",async()=>{await call("/notifications/read",{method:"POST",body:"{}"});await load()}),list);
  async function load(){list.replaceChildren();try{const d=await call("/notifications");status.textContent=d.unread+" unread notification(s).";if(!d.notifications.length)list.append(note("You're all caught up."));d.notifications.forEach(n=>{const card=el("article",n.is_read?"finale-item":"finale-item unread");card.append(el("strong","",n.title),note(n.body),el("span","finale-status",new Date(n.created_at).toLocaleString()));if(!n.is_read)card.append(button("Mark read",async()=>{await call("/notifications/read",{method:"POST",body:JSON.stringify({ids:[n.id]})});await load()}));if(n.link==="connect")card.append(button("Open Connect",()=>window.openApp("connect")));list.append(card)})}catch(e){status.textContent=e.message+" — sign in first."}}
  await load();
 }
 async function shield(){
  const p=frame("Aether Shield","Block unwanted contact and report account concerns.");
  const b=el("section","finale-card"),name=input("Username to block"),blocked=el("div","finale-list"),bs=note("");
  b.append(el("h3","","Block an account"),name,button("Block account",async()=>{try{await call("/shield/blocks",{method:"POST",body:JSON.stringify({username:name.value})});bs.textContent="Account blocked.";name.value="";await load()}catch(e){bs.textContent=e.message}}),bs,el("h4","","Blocked accounts"),blocked);
  const r=el("section","finale-card"),reported=input("Username to report"),reason=document.createElement("select");reason.className="finale-select";
  ["Harassment","Spam","Impersonation","Inappropriate content","Other"].forEach(v=>{const o=el("option","",v);o.value=v;reason.append(o)});
  const details=input("Optional details","textarea"),rs=note("");
  r.append(el("h3","","Report an account"),reported,reason,details,button("Submit report",async()=>{try{await call("/shield/reports",{method:"POST",body:JSON.stringify({username:reported.value,reason:reason.value,details:details.value})});rs.textContent="Report submitted.";reported.value="";details.value=""}catch(e){rs.textContent=e.message}}),rs);
  p.append(b,r);
  async function load(){blocked.replaceChildren();try{const d=await call("/shield/blocks");if(!d.blocks.length)blocked.append(note("No blocked accounts."));d.blocks.forEach(x=>{const row=el("div","finale-row");row.append(el("strong","",x.username),button("Unblock",async()=>{await call("/shield/blocks/"+encodeURIComponent(x.username),{method:"DELETE"});await load()}));blocked.append(row)})}catch(e){bs.textContent=e.message}}
  await load();
 }
 async function moderation(){
  const p=frame("Aether Moderation","Private report queue for Aether administrators."),list=el("div","finale-list"),status=note("");p.append(status,list);
  try{const d=await call("/admin/reports");status.textContent=d.reports.length+" report(s).";d.reports.forEach(r=>{const card=el("article","finale-item"),sel=document.createElement("select");sel.className="finale-select";["open","reviewing","closed"].forEach(v=>{const o=el("option","",v);o.value=v;sel.append(o)});sel.value=r.status;card.append(el("strong","",r.reason+" · "+r.status),note("Reported: "+r.reported+" · Reporter: "+r.reporter),note(r.details||"No details supplied."),sel,button("Save status",async()=>{await call("/admin/reports/"+r.id,{method:"PATCH",body:JSON.stringify({status:sel.value})});status.textContent="Report updated."}));list.append(card)})}catch(e){status.textContent=e.message+" (Admin access required.)"}
 }
 function hub(){const p=frame("Aether Connect","A connected workspace for your Aether apps."),grid=el("div","finale-grid");[["connect","Connections","Friend requests and direct messages."],["notifications","Notifications","See new activity."],["shield","Aether Shield","Manage blocks and reports."],["mail","Aether Mail","Send Aether messages."],["video","Aether Video","Share media."],["news","Aether News","Official announcements."]].forEach(a=>{const b=el("button","finale-tile");b.append(el("b","",a[1]),note(a[2]));b.onclick=()=>window.openApp(a[0]);grid.append(b)});p.append(grid)}
 const base=window.openApp;
 window.openApp=function(id){if(id==="aether-connect"){hub();return}if(id==="connect"){connect();return}if(id==="notifications"){notifications();return}if(id==="shield"){shield();return}if(id==="moderation"){moderation();return}return base(id)};
 function add(id,label,glyph){if($('[data-app="'+id+'"]'))return;const b=el("button","desktop-icon");b.dataset.app=id;b.append(el("span","app-icon",glyph),el("span","",label));b.onclick=()=>window.openApp(id);$(".desktop-icons").append(b)}
 [["aether-connect","Aether Connect","✧"],["connect","Connections","⌘"],["notifications","Notifications","◉"],["shield","Aether Shield","⬡"],["moderation","Moderation","⚑"]].forEach(x=>add(x[0],x[1],x[2]));
})();
