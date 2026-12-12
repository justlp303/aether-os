/* Aether community features: App Market, Privacy Center, Profiles, Badges, and saved backgrounds. */
(()=>{
 const $=s=>document.querySelector(s), root=$("#window-content"), win=$("#app-window"), title=$("#window-name");
 const api=async(path,opts={})=>{const r=await fetch("/api"+path,{credentials:"same-origin",headers:{"Content-Type":"application/json",...(opts.headers||{})},...opts});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"Request failed");return d};
 const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
 const btn=(txt,fn,cls="community-btn")=>{const b=el("button",cls,txt);b.type="button";b.onclick=fn;return b};
 const field=(label,control)=>{const w=el("label","community-field");w.append(el("span","community-label",label),control);return w};
 const input=(placeholder,value="")=>{const x=el("input","community-input");x.placeholder=placeholder;x.value=value;return x};
 const select=(items,value)=>{const x=el("select","community-input");items.forEach(([v,n])=>{const o=el("option","",n);o.value=v;x.append(o)});x.value=value;return x};
 const note=(txt)=>el("p","community-note",txt);
 const panel=(heading,desc)=>{const p=el("section","community-panel");const h=el("div","community-heading");h.append(el("h2","",heading),el("p","",desc));p.append(h);root.append(p);return p};
 const status=(parent,txt)=>{const s=el("p","community-status",txt);parent.append(s);return s};
 const readFile=(file)=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result||""));r.onerror=()=>reject(Error("Could not read file."));r.readAsDataURL(file)});
 const css=el("style");
 css.textContent=".community-panel{height:100%;min-height:430px;padding:8px;color:#f3f2ff;overflow:auto}.community-heading{margin:0 0 16px}.community-heading h2{font-size:22px;margin:0 0 5px}.community-heading p,.community-note{color:#aeb5d5;font-size:13px;margin:0 0 14px;line-height:1.5}.community-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}.community-card{background:linear-gradient(145deg,#ffffff12,#ffffff06);border:1px solid #ffffff20;border-radius:15px;padding:14px;display:grid;gap:9px;min-width:0}.community-card h3{font-size:16px;margin:0}.community-card p{font-size:12px;color:#b7bfdc;margin:0;line-height:1.45}.community-field{display:grid;gap:6px;margin:10px 0}.community-label{font-size:12px;color:#bfc5e0}.community-input,.community-field textarea{width:100%;box-sizing:border-box;background:#0b1027;color:#f4f3ff;border:1px solid #ffffff25;border-radius:10px;padding:10px;min-width:0}.community-field textarea{min-height:86px;resize:vertical}.community-btn{background:linear-gradient(135deg,#795cf3,#4b8bea);color:#fff;border:0;border-radius:10px;padding:9px 13px;font-weight:700;cursor:pointer}.community-btn.secondary{background:#ffffff12;border:1px solid #ffffff25}.community-btn.danger{background:#7b354f}.community-actions{display:flex;gap:8px;flex-wrap:wrap}.community-status{font-size:12px;color:#a9d9ff;min-height:16px}.community-badge{display:inline-flex;align-items:center;gap:7px;border:1px solid #ffffff35;border-radius:999px;padding:6px 10px;background:linear-gradient(135deg,#a77bff44,#3e8bdb33);font-size:12px;font-weight:800;box-shadow:0 4px 16px #0004}.community-badge .badge-symbol{display:block;width:30px;height:30px;object-fit:contain;border-radius:9px;background:transparent;filter:drop-shadow(0 2px 5px #0005)}.community-badge.legendary{border-color:#f3cf79;background:linear-gradient(120deg,#e9b94b44,#9d6cff44)}.community-badge.epic{border-color:#c39aff;background:linear-gradient(120deg,#9a69f244,#4f6be044)}.community-badge.rare{border-color:#75d6e8}.community-avatar{width:76px;height:76px;border-radius:24px;object-fit:cover;background:#25264c;border:2px solid #9b83f5}.community-banner{display:block;width:100%;aspect-ratio:3/1;height:auto;max-height:190px;object-fit:cover;object-position:center;border-radius:12px;background:linear-gradient(120deg,#241b56,#3c6b96)}.community-preview{display:flex;gap:12px;align-items:center;margin:10px 0}.community-icon{width:46px;height:46px;object-fit:cover;border-radius:13px;background:#27214d}.community-appframe{width:100%;height:calc(100% - 4px);border:0;border-radius:12px;background:white}.community-check{display:flex;align-items:center;gap:9px;padding:8px 0;color:#d9dcf3;font-size:13px}.community-empty{padding:20px;border:1px dashed #ffffff30;border-radius:12px;color:#aeb5d5;text-align:center}.community-backgrounds{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px}.community-bgcard{border:1px solid #ffffff25;border-radius:12px;padding:8px;background:#ffffff09}.community-bgcard img{width:100%;height:82px;object-fit:cover;border-radius:8px}.community-bgcard.selected{border-color:#b39aff;box-shadow:0 0 0 2px #9878ff55}.community-admin{border:1px solid #e6c36b55;background:#a8792420;border-radius:14px;padding:14px;margin-top:16px}.community-small{font-size:11px;color:#9fa8ca}@media(max-width:600px){.community-panel{padding:4px}.community-grid{grid-template-columns:1fr}}";
 css.textContent += ".account-avatar{width:22px;height:22px;border-radius:8px;object-fit:cover;vertical-align:middle;margin-right:6px}";document.head.append(css);
 const baseOpen=window.openApp;
 const appNames={market:"Aether App Store",privacy:"Privacy Center",profile:"Aether Profiles",badges:"Badge Collection"};
 function addIcon(id,label,glyph){if(document.querySelector('[data-app="'+id+'"]'))return;const b=el("button","desktop-icon");b.dataset.app=id;const icon=el("span","app-icon "+id+"-icon");const files={market:"store-dock-1024.png",privacy:"shield-user-dock-1024.png",profile:"user-pen-dock-1024.png",badges:"award-dock-1024.png"};if(files[id])setAppIcon(icon,files[id]);else icon.textContent=glyph;b.append(icon,el("span","",label));b.onclick=()=>window.openApp(id);document.querySelector(".desktop-icons").append(b)}
 function setWindow(name){win.hidden=false;title.textContent=name;root.replaceChildren()}
 function openCommunity(id){setWindow(appNames[id]);({market:renderMarket,privacy:renderPrivacy,profile:renderProfile,badges:renderBadges})[id]()}
 window.openApp=function(id){if(appNames[id]){openCommunity(id);return}return baseOpen(id)};
 ["market","privacy","profile","badges"].forEach((id,i)=>addIcon(id,appNames[id],["▦","◈","◎","✧"][i]));
 async function launchCustomApp(id,name){try{await api("/market/apps/"+encodeURIComponent(id)+"/install",{method:"POST",body:"{}"});setWindow(name);const frame=el("iframe","community-appframe");frame.title=name;frame.setAttribute("sandbox","allow-scripts");frame.src="/api/market/apps/"+encodeURIComponent(id)+"/view";root.append(frame)}catch(e){alert(e.message)}}
 window.launchAetherCommunityApp=launchCustomApp;
 function addInstalledIcon(app){const id="community-"+app.id;if(document.querySelector('[data-community-app="'+app.id+'"]'))return;const b=el("button","desktop-icon");b.dataset.communityApp=app.id;const icon=el("span","app-icon");if(app.icon_data){const im=el("img","community-icon");im.src=app.icon_data;im.alt="";icon.append(im)}else {const im=el("img","community-icon");im.src="app-market-dock.svg";im.alt="";icon.append(im)}b.append(icon,el("span","",app.name));b.onclick=()=>launchCustomApp(app.id,app.name);document.querySelector(".desktop-icons").append(b)}
 async function refreshAccountChip(){try{const d=await getProfile(),b=$("#account-button");if(!b)return;b.replaceChildren();if(d.profile.avatarUrl){const im=el("img","account-avatar");im.src=d.profile.avatarUrl;im.alt="";b.append(im)}b.append(el("span","",d.profile.displayName||d.username))}catch{}}
 async function loadInstalled(){try{const r=await api("/market/installed");r.apps.forEach(addInstalledIcon)}catch(e){console.warn("Installed apps unavailable",e.message)}}
 loadInstalled();refreshAccountChip();
 async function renderMarket(){
  const p=panel("Aether App Market","Discover community-made apps, publish your own HTML apps, and install them on your Aether desktop.");
  const tabs=el("div","community-actions"),browse=btn("Discover apps",()=>showBrowse(),"community-btn"),publish=btn("Publish an app",()=>showPublish(),"community-btn secondary");tabs.append(browse,publish);p.append(tabs);
  const area=el("div","community-grid");area.style.marginTop="14px";p.append(area);
  async function showBrowse(){
   area.replaceChildren(note("Loading community apps…"));
   try{
    const [r,installed]=await Promise.all([api("/market/apps"),api("/market/installed")]);const ids=new Set(installed.apps.map(a=>a.id));area.replaceChildren();
    if(!r.apps.length){area.append(el("div","community-empty","No community apps yet. Be the first creator!"));return}
    r.apps.forEach(app=>{
     const card=el("article","community-card"),top=el("div","community-preview");
     if(app.icon_data){const im=el("img","community-icon");im.src=app.icon_data;im.alt=app.name;top.append(im)}else {const fallback=el("img","community-icon");fallback.src="app-market-dock.svg";fallback.alt="";top.append(fallback)}
     const meta=el("div","");meta.append(el("h3","",app.name),el("p","","by "+app.creator+" · v"+app.version));top.append(meta);
     card.append(top,el("p","",app.description||"No description provided."),el("p","community-small",(app.installs||0)+" installs"));
     const actions=el("div","community-actions");
     const install=btn(ids.has(app.id)?"Uninstall":"Install",async()=>{try{if(ids.has(app.id)){await api("/market/installed/"+app.id,{method:"DELETE"});ids.delete(app.id);document.querySelector('[data-community-app="'+app.id+'"]')?.remove();install.textContent="Install"}else{await api("/market/apps/"+app.id+"/install",{method:"POST",body:"{}"});ids.add(app.id);addInstalledIcon(app);install.textContent="Uninstall"}}catch(e){alert(e.message)}});
     const open=btn("Open",()=>launchCustomApp(app.id,app.name),"community-btn secondary");const creatorProfile=btn("Creator profile",()=>openPublicProfile(app.creator),"community-btn secondary");
     const download=btn("Download HTML",async()=>{try{const d=await api("/market/apps/"+app.id);const blob=new Blob([d.app.html],{type:"text/html"}),url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download=app.name.toLowerCase().replace(/[^a-z0-9]+/g,"-")+".html";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(e){alert(e.message)}},"community-btn secondary");
     actions.append(install,open,download,creatorProfile);
     if(app.mine){const edit=btn("Edit / update",()=>{api("/market/apps/"+app.id).then(d=>showPublish(d.app)).catch(e=>alert(e.message))},"community-btn secondary");actions.append(edit)}
     card.append(actions);area.append(card);
    });
   }catch(e){area.replaceChildren(note(e.message+" — sign in to use the App Market."))}
  }
  function showPublish(existing=null){
   area.replaceChildren();const card=el("article","community-card");
   card.append(el("h3","",existing?"Update your community app":"Publish a community app"),note("Upload an HTML file and optional CSS/JavaScript files. Aether combines them into a standalone HTML app."));
   const name=input("App name",existing?.name||""),desc=el("textarea","community-input");desc.placeholder="What does your app do?";desc.value=existing?.description||"";
   const version=input("Version",existing?.version||"1.0.0"),html=el("input","community-input");html.type="file";html.accept=".html,text/html";
   const extras=el("input","community-input");extras.type="file";extras.multiple=true;extras.accept=".css,.js,text/css,text/javascript,application/javascript";
   const icon=el("input","community-input");icon.type="file";icon.accept="image/png,image/jpeg,image/webp,image/gif";icon.title="PNG, JPG, WEBP, or GIF up to 500 KB";
   const st=status(card,existing?"Choose replacement files if you want to change them, then save the update.":"Choose your HTML file and publish.");
   card.append(field("App name",name),field("Description",desc),field("Version",version),field("HTML app file",html),field("Optional CSS / JavaScript files",extras),field("App icon (optional)",icon),note("PNG, JPG, WEBP, or GIF · maximum file size: 500 KB."));
   const publishBtn=btn(existing?"Save update":"Publish app",async()=>{
    const file=html.files[0];
    if(!name.value.trim()||(!file&&!existing)){st.textContent="Add an app name and choose an HTML file.";return}
    if(file&&(!file.name.toLowerCase().endsWith(".html")||file.size>420000)){st.textContent="Choose an .html file no larger than 420 KB.";return}
    publishBtn.disabled=true;publishBtn.textContent=existing?"Saving…":"Publishing…";st.textContent="Preparing your HTML app… JavaScript is optional.";
    try{
     let code=file?await file.text():(await api("/market/apps/"+existing.id)).app.html;
     const extraFiles=Array.from(extras.files),cssFiles=extraFiles.filter(f=>f.name.toLowerCase().endsWith(".css")),jsFiles=extraFiles.filter(f=>f.name.toLowerCase().endsWith(".js"));
     const styles=(await Promise.all(cssFiles.map(f=>f.text()))).map(t=>"<style>\n"+t+"\n</style>").join("\n");
     if(styles)code=/<\/head>/i.test(code)?code.replace(/<\/head>/i,styles+"</head>"):styles+code;
     const scripts=(await Promise.all(jsFiles.map(f=>f.text()))).map(t=>"<script>\n"+t.replace(/<\/script/gi,"<\\/script")+"\n</script>").join("\n");
     if(scripts)code=/<\/body>/i.test(code)?code.replace(/<\/body>/i,scripts+"</body>"):code+scripts;
     let iconData=existing?.icon_data||"";
     if(icon.files[0]){if(icon.files[0].size>500000)throw Error("App icons must be 500 KB or smaller.");iconData=await readFile(icon.files[0])}
     if(code.length>420000)throw Error("Combined HTML, CSS, and JavaScript must be 420 KB or smaller.");
     st.textContent="Uploading your app to Aether…";
     const r=await api("/market/apps",{method:"POST",body:JSON.stringify({id:existing?.id,name:name.value,description:desc.value,version:version.value,html:code,iconData})});
     st.textContent="App saved. Installing it on your desktop…";
     await api("/market/apps/"+r.app.id+"/install",{method:"POST",body:"{}"});addInstalledIcon({id:r.app.id,name:r.app.name,icon_data:iconData});
     st.textContent=existing?"App updated successfully.":"Published and installed! Your Creator badge has been awarded.";
     showBrowse();
    }catch(e){st.textContent="Publish failed: "+(e.message||"Unknown error");publishBtn.textContent=existing?"Save update":"Publish app"}finally{publishBtn.disabled=false}
   });
   card.append(publishBtn,btn("Back to apps",showBrowse,"community-btn secondary"));area.append(card);
  }
  showBrowse();
 }

 function resizeBanner(file){
  return new Promise((resolve,reject)=>{
   if(!file.type.startsWith("image/"))return reject(Error("Choose an image file for your banner."));
   const image=new Image(),url=URL.createObjectURL(file);
   image.onload=()=>{
    try{
     const canvas=document.createElement("canvas");canvas.width=1500;canvas.height=500;
     const ctx=canvas.getContext("2d");if(!ctx)throw Error("Your browser could not process this image.");
     const scale=Math.max(1500/image.naturalWidth,500/image.naturalHeight),w=image.naturalWidth*scale,h=image.naturalHeight*scale;
     ctx.drawImage(image,(1500-w)/2,(500-h)/2,w,h);
     let quality=.9,data=canvas.toDataURL("image/jpeg",quality);
     while(data.length>680000&&quality>.5){quality-=.08;data=canvas.toDataURL("image/jpeg",quality)}
     if(data.length>680000)throw Error("This banner image is too detailed to compress. Try a smaller image.");
     URL.revokeObjectURL(url);resolve(data);
    }catch(e){URL.revokeObjectURL(url);reject(e)}
   };
   image.onerror=()=>{URL.revokeObjectURL(url);reject(Error("Could not open that banner image."))};
   image.src=url;
  });
 }
 async function openPublicProfile(username){
  setWindow("@"+username);
  const p=panel("Aether Profile","Loading this member's public profile…");
  const st=status(p,"Loading profile…");
  try{
   const d=await api("/community/profiles/"+encodeURIComponent(username));
   const pr=d.profile,hero=el("div","community-card");
   if(pr.bannerUrl){const banner=el("img","community-banner");banner.src=pr.bannerUrl;banner.alt="Profile banner";hero.append(banner)}
   const head=el("div","community-preview"),avatar=el("img","community-avatar");
   avatar.src=pr.avatarUrl||"user-dock-1024.png";avatar.alt="Profile picture";
   const identity=el("div","");identity.append(el("h2","",pr.displayName||d.username),el("p","community-small","@"+d.username));
   head.append(avatar,identity);hero.append(head);
   if(pr.bio)hero.append(el("p","",pr.bio));
   if(d.badges?.length){hero.append(el("h3","","Badges"));const badges=el("div","community-actions");d.badges.forEach(b=>badges.append(badgePill(b)));hero.append(badges)}
   p.append(hero);
   const apps=el("section","community-card");apps.append(el("h3","","Published apps"));
   if(d.apps?.length){const grid=el("div","community-grid");d.apps.forEach(app=>{const card=el("article","community-card"),row=el("div","community-preview");const icon=el("img","community-icon");icon.src=app.icon_data||"app-market-dock.svg";icon.alt="";row.append(icon,el("strong","",app.name));card.append(row,el("p","",app.description||"No description provided."),el("p","community-small","v"+app.version+" · "+app.installs+" installs"),btn("Open app",()=>launchCustomApp(app.id,app.name)));grid.append(card)});apps.append(grid)}else apps.append(note("This creator has not published any apps yet."));
   p.append(apps);
   const posts=el("section","community-card");posts.append(el("h3","","Recent posts"));
   if(d.posts?.length){d.posts.forEach(post=>{const item=el("article","community-card");if(post.resource_type==="image"){const im=el("img","community-banner");im.src=post.secure_url;im.alt="Post image";item.append(im)}else{const video=el("video","community-banner");video.src=post.secure_url;video.controls=true;item.append(video)}if(post.caption)item.append(el("p","",post.caption));item.append(el("p","community-small",new Date(post.created_at).toLocaleDateString()));posts.append(item)})}else posts.append(note("No public posts yet."));
   p.append(posts);st.textContent="Profile loaded.";
  }catch(e){st.textContent=e.message}
 }
 async function getProfile(){return api("/community/profile")}
 async function renderProfile(){
  const p=panel("Your Aether Profile","Customize how people see you. Your chosen badges appear on your profile.");const st=status(p,"Loading profile…");let data;
  try{data=await getProfile()}catch(e){st.textContent=e.message+" — sign in first.";return}
  const finder=el("div","community-card"),userSearch=input("Enter an Aether username");finder.append(el("h3","","Find a profile"),note("Look up another Aether member by username."),field("Username",userSearch),btn("View profile",()=>{const name=userSearch.value.trim().replace(/^@/,"");if(name)openPublicProfile(name);},"community-btn secondary"));p.append(finder);\n  const pr=data.profile,wrap=el("div","community-card"),banner=el("img","community-banner");banner.src=pr.bannerUrl||"";banner.alt="Profile banner";const avatar=el("img","community-avatar");avatar.src=pr.avatarUrl||"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Crect width='80' height='80' rx='20' fill='%232b2454'/%3E%3Ctext x='50%25' y='58%25' font-size='36' text-anchor='middle' fill='white'%3E%E2%97%8E%3C/text%3E%3C/svg%3E";avatar.alt="Profile picture";
  const display=input("Display name",pr.displayName),bio=el("textarea","community-input");bio.maxLength=280;bio.value=pr.bio;bio.placeholder="Write a short bio…";
  const avatarFile=el("input","community-input");avatarFile.type="file";avatarFile.accept="image/png,image/jpeg,image/webp,image/gif";
  const bannerFile=el("input","community-input");bannerFile.type="file";bannerFile.accept="image/png,image/jpeg,image/webp,image/gif";
  let avatarData=pr.avatarUrl,bannerData=pr.bannerUrl;
  avatarFile.onchange=async()=>{if(avatarFile.files[0]){if(avatarFile.files[0].size>100000) {st.textContent="PFP image must be 100 KB or smaller.";return}avatarData=await readFile(avatarFile.files[0]);avatar.src=avatarData}};
  bannerFile.onchange=async()=>{const file=bannerFile.files[0];if(!file)return;bannerFile.disabled=true;st.textContent="Cropping your banner to 1500 × 500…";try{bannerData=await resizeBanner(file);banner.src=bannerData;st.textContent="Banner ready · cropped to 1500 × 500."}catch(e){st.textContent=e.message}finally{bannerFile.disabled=false}};
  wrap.append(banner,avatar,field("Display name",display),field("Bio",bio),field("Profile picture",avatarFile),field("Profile banner",bannerFile));
  const badgeWrap=el("div","community-grid");badgeWrap.style.margin="12px 0";const chosen=new Set(pr.selectedBadges||[]);
  data.badges.forEach(b=>{const label=el("label","community-check"),cb=el("input");cb.type="checkbox";cb.checked=chosen.has(b.badge_key);cb.onchange=()=>cb.checked?chosen.add(b.badge_key):chosen.delete(b.badge_key);const pill=badgePill(b);label.append(cb,pill);badgeWrap.append(label)});
  wrap.append(el("h3","","Featured badges"),badgeWrap);const save=btn("Save profile",async()=>{save.disabled=true;try{await api("/community/profile",{method:"PUT",body:JSON.stringify({...pr,displayName:display.value,bio:bio.value,avatarUrl:avatarData,bannerUrl:bannerData,selectedBadges:[...chosen]})});st.textContent="Profile saved.";refreshAccountChip(); }catch(e){st.textContent=e.message}finally{save.disabled=false}});wrap.append(btn("View public profile",()=>openPublicProfile(data.username),"community-btn secondary"),save);p.append(wrap,st);
 }
 function badgePill(b){
  const pill=el("span","community-badge "+(b.rarity||"standard"));
  const badgeIcons={
   plus:"assets/badge-icons/diamond.png",
   admin:"assets/badge-icons/crown.png",
   bug_hunter:"assets/badge-icons/bug%20hunter.png",
   grandmaster:"assets/badge-icons/Queen.png",
   creator:"assets/badge-icons/dev.jpeg",
   early_supporter:"assets/badge-icons/I%20WAS%20HERE%20SECNE%20THE%20BEGGINING.jpeg"
  };
  const symbol=el("img","badge-symbol");
  symbol.src=badgeIcons[b.badge_key]||"award-dock-1024.png";
  symbol.alt=b.name||"Achievement badge";
  symbol.loading="lazy";
  pill.append(symbol,el("span","",b.name));
  pill.title=b.description||b.name;
  return pill;
 }
 async function renderBadges(){
  const p=panel("Badge Collection","Earn badges by exploring Aether, publishing apps, and being recognized by the community.");const st=status(p,"Loading badges…");try{const r=await api("/badges/catalog");const earned=new Set(r.earned.map(b=>b.badge_key)),grid=el("div","community-grid");
   r.catalog.forEach(b=>{const card=el("article","community-card");card.append(badgePill(b),el("h3","",b.name),el("p","",b.description),el("p","community-small",earned.has(b.badge_key)?"Earned":"Not earned yet"));if(b.badge_key==="grandmaster")card.append(el("p","community-small","Awarded by an Aether administrator after chess mastery is verified."));grid.append(card)});p.append(grid);
   if(r.isAdmin){const admin=el("section","community-admin");admin.append(el("h3","","Admin badge controls"),note("Award a badge to an Aether username. All grants are recorded in the audit log."));const username=input("Aether username"),badgeSelect=select(r.catalog.map(b=>[b.badge_key,b.name]),"grandmaster"),grant=btn("Grant badge",async()=>{grant.disabled=true;try{const x=await api("/admin/badges/grant",{method:"POST",body:JSON.stringify({username:username.value,badgeKey:badgeSelect.value})});st.textContent=x.granted?"Badge awarded to "+x.username+".":"That user already has this badge."}catch(e){st.textContent=e.message}finally{grant.disabled=false}});admin.append(field("User",username),field("Badge",badgeSelect),grant);p.append(admin)}
   p.append(st);
  }catch(e){st.textContent=e.message+" — sign in first."}
 }
 async function renderPrivacy(){
  const p=panel("Privacy Center","Choose what other Aether users can see and how they can contact you.");const st=status(p,"Loading privacy settings…");try{const d=await getProfile(),pr=d.profile;
   const visibility=select([["public","Public"],["friends","Friends only"],["private","Private"]],pr.visibility),online=select([["everyone","Everyone"],["friends","Friends only"],["nobody","Nobody"]],pr.onlineVisibility),messages=select([["everyone","Everyone"],["friends","Friends only"],["nobody","Nobody"]],pr.messagePrivacy);
   const requests=el("input");requests.type="checkbox";requests.checked=pr.allowFriendRequests;const activity=el("input");activity.type="checkbox";activity.checked=pr.shareActivity;
   const card=el("article","community-card");card.append(field("Profile visibility",visibility),field("Who can see online status",online),field("Who can message you",messages));
   const c1=el("label","community-check");c1.append(requests,el("span","","Allow friend requests"));const c2=el("label","community-check");c2.append(activity,el("span","","Share activity on my profile"));card.append(c1,c2,note("Friends-only settings will use Aether's friend list when that feature is available. Until then, choose Nobody or Private if you want the strictest privacy."));
   const save=btn("Save privacy settings",async()=>{save.disabled=true;try{await api("/community/profile",{method:"PUT",body:JSON.stringify({...pr,visibility:visibility.value,onlineVisibility:online.value,messagePrivacy:messages.value,allowFriendRequests:requests.checked,shareActivity:activity.checked})});st.textContent="Privacy settings saved."}catch(e){st.textContent=e.message}finally{save.disabled=false}});card.append(save);p.append(card,st);
  }catch(e){st.textContent=e.message+" — sign in first."}
 }
 async function renderSettings(){
  const p=panel("Personalization","Save multiple backgrounds and switch between them whenever you like.");const st=status(p,"Backgrounds are stored in this browser.");const list=el("div","community-backgrounds");const pick=el("input","community-input");pick.type="file";pick.accept="image/png,image/jpeg,image/webp,image/gif";const current=localStorage.getItem("aether-selected-background")||"";
  const get=()=>{try{return JSON.parse(localStorage.getItem("aether-background-collection")||"[]")}catch{return []}};
  const save=(arr)=>localStorage.setItem("aether-background-collection",JSON.stringify(arr));
  function apply(src){if(src){document.body.style.backgroundImage="linear-gradient(120deg,rgba(7,9,28,.78),rgba(7,9,28,.7)),url("+JSON.stringify(src)+")";document.body.style.backgroundSize="cover";document.body.style.backgroundAttachment="fixed"}else{document.body.style.backgroundImage="";document.body.style.backgroundSize="";document.body.style.backgroundAttachment=""}}
  function draw(){list.replaceChildren();const arr=get();if(!arr.length)list.append(el("div","community-empty","No saved backgrounds yet. Add more than one!"));arr.forEach((b,i)=>{const card=el("div","community-bgcard"+(b.data===localStorage.getItem("aether-selected-background")?" selected":"")),im=el("img");im.src=b.data;im.alt=b.name;const name=el("p","community-small",b.name);const actions=el("div","community-actions"),use=btn("Use",()=>{localStorage.setItem("aether-selected-background",b.data);apply(b.data);draw()},"community-btn"),del=btn("Delete",()=>{const next=get().filter((_,n)=>n!==i);save(next);if(localStorage.getItem("aether-selected-background")===b.data){localStorage.removeItem("aether-selected-background");apply("")}draw()},"community-btn secondary");actions.append(use,del);card.append(im,name,actions);list.append(card)})}
  pick.onchange=async()=>{const f=pick.files&&pick.files[0];if(!f)return;if(!f.type.startsWith("image/")){st.textContent="Choose an image file.";return}if(f.size>700000){st.textContent="Each background must be 700 KB or smaller.";return}const arr=get();if(arr.length>=8){st.textContent="You can save up to 8 backgrounds.";return}try{const data=await readFile(f);arr.push({name:f.name.slice(0,60),data});save(arr);localStorage.setItem("aether-selected-background",data);apply(data);st.textContent="Background saved. You can add more!";draw()}catch(e){st.textContent=e.message}pick.value=""};
  const clear=btn("Clear active background",()=>{localStorage.removeItem("aether-selected-background");apply("");draw()},"community-btn secondary");p.append(field("Add a background image",pick),list,clear,st);draw();if(current)apply(current);
 }
 const original=window.openApp;
 window.openApp=function(id){if(id==="settings"){setWindow("Settings");renderSettings();return}return original(id)};
})();
