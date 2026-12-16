/* Aether Pets — polished 2D virtual companion app. */
(()=>{
 "use strict";
 const $=s=>document.querySelector(s),root=$("#window-content"),win=$("#app-window"),title=$("#window-name");
 const STORE="aether-pets-v1";
 const defaults=()=>({name:"Mochi",species:"cat",level:1,xp:0,coins:35,hunger:78,happiness:82,energy:90,clean:88,last:Date.now(),lastDaily:"",accessory:"none"});
 const clamp=n=>Math.max(0,Math.min(100,n));
 const load=()=>{try{return {...defaults(),...(JSON.parse(localStorage.getItem(STORE))||{})}}catch{return defaults()}};
 let pet=load(),raf=0,stopped=true,lastFrame=0,lastMessage="";
 const save=()=>{pet.last=Date.now();localStorage.setItem(STORE,JSON.stringify(pet))};
 const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
 const css=el("style");
 css.textContent=`
 .pets-app-icon{background:linear-gradient(145deg,#a88aff,#5e76dc);box-shadow:0 8px 24px #8b70ff55}.pets-app{min-height:100%;padding:20px;color:#f4f2ff;background:radial-gradient(ellipse at 75% 8%,#392a70 0,transparent 40%),linear-gradient(145deg,#11152f,#171a3a 58%,#10162e);display:grid;gap:16px;align-content:start}
 .pets-top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.pets-brand{display:flex;align-items:center;gap:10px}.pets-mark{width:42px;height:42px;border-radius:14px;display:grid;place-items:center;background:linear-gradient(145deg,#aa8cff,#596ee8);box-shadow:0 8px 28px #8669ff55;font-size:22px}.pets-brand h2{margin:0;font-size:21px;letter-spacing:.02em}.pets-brand p{margin:3px 0 0;color:#aaaed2;font-size:11px}
 .pets-wallet{border:1px solid #ffffff20;background:#ffffff0c;border-radius:999px;padding:9px 13px;color:#e8ddff;font-size:12px;font-weight:700}
 .pets-layout{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(230px,.8fr);gap:15px;align-items:stretch}
 .pets-scene-card,.pets-side-card{border:1px solid #ffffff20;border-radius:19px;background:linear-gradient(145deg,#ffffff10,#ffffff05);box-shadow:0 18px 45px #05081755;overflow:hidden}
 .pets-scene-head{display:flex;justify-content:space-between;align-items:center;padding:14px 16px 10px;gap:8px}.pets-scene-head strong{font-size:14px}.pets-pill{font-size:10px;color:#b8a9ff;background:#9a80ff20;border:1px solid #a991ff40;border-radius:99px;padding:5px 9px}
 .pets-canvas-wrap{padding:0 12px}.pets-canvas{display:block;width:100%;height:auto;aspect-ratio:720/390;border-radius:14px;background:#1b2148}
 .pets-scene-foot{padding:12px 16px 15px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.pets-name{font-size:20px;font-weight:800}.pets-sub{color:#aeb2d5;font-size:11px;margin-top:3px}.pets-level{font-size:11px;color:#c9baff}
 .pets-side-card{padding:16px;display:grid;gap:13px;align-content:start}.pets-side-card h3{margin:0;font-size:14px}.pets-stat{display:grid;gap:6px}.pets-stat-top{display:flex;justify-content:space-between;color:#c9cbe4;font-size:11px}.pets-track{height:8px;border-radius:99px;background:#ffffff12;overflow:hidden}.pets-fill{height:100%;border-radius:99px;transition:width .25s}.pets-fill.hunger{background:linear-gradient(90deg,#f2b86b,#f8d68a)}.pets-fill.happy{background:linear-gradient(90deg,#e987c4,#b68aff)}.pets-fill.energy{background:linear-gradient(90deg,#65d5e9,#8d9dff)}.pets-fill.clean{background:linear-gradient(90deg,#69d7b4,#80e4dc)}
 .pets-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.pets-action{border:1px solid #ffffff20;border-radius:12px;background:#ffffff0c;color:#f5f1ff;padding:11px 8px;display:flex;gap:7px;align-items:center;justify-content:center;font-size:12px;font-weight:700;cursor:pointer;transition:transform .15s,background .15s}.pets-action:hover{background:#9c83ff28;transform:translateY(-1px)}.pets-action:disabled{opacity:.4;cursor:not-allowed;transform:none}.pets-action.primary{background:linear-gradient(135deg,#8666ed,#586fe1);border-color:#b4a0ff70}
 .pets-bottom{display:grid;grid-template-columns:1fr 1fr;gap:15px}.pets-panel{border:1px solid #ffffff1c;border-radius:16px;background:#ffffff08;padding:14px;display:grid;gap:10px}.pets-panel h3{font-size:13px;margin:0}.pets-row{display:flex;align-items:center;gap:9px;flex-wrap:wrap}.pets-input,.pets-select{min-width:0;background:#0c112b;border:1px solid #ffffff22;border-radius:10px;color:white;padding:10px;font:inherit;font-size:12px}.pets-input{flex:1}.pets-small{color:#aeb2d5;font-size:11px;line-height:1.5}.pets-secondary{border:1px solid #a991ff55;background:#9275ff20;color:#eee8ff;border-radius:10px;padding:9px 12px;font-size:11px;font-weight:700;cursor:pointer}.pets-toast{min-height:16px;color:#c8baff;font-size:11px}
 @media(max-width:720px){.pets-layout{grid-template-columns:1fr}.pets-bottom{grid-template-columns:1fr}.pets-app{padding:12px}.pets-side-card{gap:11px}}
 `;
 document.head.append(css);
 function decay(){const now=Date.now(),hours=Math.max(0,Math.min(72,(now-(pet.last||now))/3600000));if(hours){pet.hunger=clamp(pet.hunger-hours*3.2);pet.happiness=clamp(pet.happiness-hours*1.4);pet.energy=clamp(pet.energy+hours*1.8);pet.clean=clamp(pet.clean-hours*1.1);pet.last=now;save()}}
 decay();
 function render(){
  stopped=true;if(raf)cancelAnimationFrame(raf);
  win.hidden=false;title.textContent="Aether Pets";root.replaceChildren();
  const app=el("section","pets-app"),top=el("div","pets-top"),brand=el("div","pets-brand"),mark=el("div","pets-mark","✦"),brandText=el("div");
  brandText.append(el("h2","","Aether Pets"),el("p","","A LITTLE COMPANION IN YOUR DIGITAL SPACE"));brand.append(mark,brandText);
  const wallet=el("div","pets-wallet","✧ "+pet.coins+" coins");top.append(brand,wallet);
  const layout=el("div","pets-layout"),scene=el("section","pets-scene-card"),side=el("section","pets-side-card");
  const sceneHead=el("div","pets-scene-head");sceneHead.append(el("strong","","YOUR LITTLE WORLD"),el("span","pets-pill","2D COMPANION"));
  const canvasWrap=el("div","pets-canvas-wrap"),canvas=el("canvas","pets-canvas");canvas.width=720;canvas.height=390;canvasWrap.append(canvas);
  const sceneFoot=el("div","pets-scene-foot"),identity=el("div"),nameLabel=el("div","pets-name",pet.name),sub=el("div","pets-sub",speciesName(pet.species)+" · Your companion");
  identity.append(nameLabel,sub);sceneFoot.append(identity,el("div","pets-level","LEVEL "+pet.level+" · "+pet.xp+" XP"));
  scene.append(sceneHead,canvasWrap,sceneFoot);
  side.append(el("h3","","Pet wellbeing"));
  const statNodes={};
  [["hunger","Hunger","hunger"],["happiness","Happiness","happy"],["energy","Energy","energy"],["clean","Cleanliness","clean"]].forEach(([key,label,cls])=>{const box=el("div","pets-stat"),head=el("div","pets-stat-top"),value=el("span","",Math.round(pet[key])+"%"),bar=el("div","pets-track"),fill=el("div","pets-fill "+cls);head.append(el("span","",label),value);fill.style.width=pet[key]+"%";bar.append(fill);box.append(head,bar);side.append(box);statNodes[key]={value,fill}});
  const actions=el("div","pets-actions");
  const act=(icon,label,fn,primary)=>{const b=el("button","pets-action"+(primary?" primary":""),icon+"  "+label);b.type="button";b.onclick=fn;actions.append(b);return b};
  const toast=el("div","pets-toast","");
  act("♡","Cuddle",()=>care("cuddle",toast),true);act("✦","Play",()=>care("play",toast));
  act("♥","Feed",()=>care("feed",toast));act("❀","Clean",()=>care("clean",toast));
  toast.textContent=lastMessage;side.append(actions,toast);layout.append(scene,side);
  const bottom=el("div","pets-bottom"),profile=el("section","pets-panel"),collection=el("section","pets-panel");
  profile.append(el("h3","","Make it yours"));
  const nameRow=el("div","pets-row"),nameInput=el("input","pets-input");nameInput.value=pet.name;nameInput.maxLength=18;nameInput.placeholder="Pet name";
  const rename=el("button","pets-secondary","Save name");rename.onclick=()=>{pet.name=(nameInput.value.trim().slice(0,18)||"Mochi");save();nameLabel.textContent=pet.name;toast.textContent="Your pet's name has been updated.";};nameRow.append(nameInput,rename);
  const speciesRow=el("div","pets-row"),species=el("select","pets-select");[["cat","Moon Cat"],["fox","Star Fox"],["slime","Cloud Slime"],["dragon","Tiny Dragon"]].forEach(([v,n])=>{const o=el("option","",n);o.value=v;species.append(o)});species.value=pet.species;species.onchange=()=>{pet.species=species.value;save();sub.textContent=speciesName(pet.species)+" · Your companion";};speciesRow.append(el("span","pets-small","Species"),species);
  profile.append(nameRow,speciesRow,el("p","pets-small","Your companion is drawn in 2D and gently animates in its room. Needs slowly change while time passes."));
  collection.append(el("h3","","Daily little gift"));
  const daily=el("div","pets-small",pet.lastDaily===new Date().toISOString().slice(0,10)?"You've already collected today's gift. Come back tomorrow!":"A small welcome gift is waiting for you.");
  const gift=el("button","pets-secondary",pet.lastDaily===new Date().toISOString().slice(0,10)?"Collected":"Collect 10 coins");gift.disabled=pet.lastDaily===new Date().toISOString().slice(0,10);
  gift.onclick=()=>{pet.coins+=10;pet.lastDaily=new Date().toISOString().slice(0,10);save();wallet.textContent="✧ "+pet.coins+" coins";gift.textContent="Collected";gift.disabled=true;daily.textContent="Your 10 coins have been added. See you tomorrow!";};
  collection.append(daily,gift,el("p","pets-small","Care for your pet to earn XP and help it grow. This first version saves on this device."));
  bottom.append(profile,collection);app.append(top,layout,bottom);root.append(app);
  const ctx=canvas.getContext("2d");let t=0;stopped=false;lastFrame=0;
  function roundRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
  function draw(){
   if(stopped||!canvas.isConnected)return;raf=requestAnimationFrame(draw);t+=.035;
   const g=ctx.createLinearGradient(0,0,0,390);g.addColorStop(0,"#272653");g.addColorStop(.72,"#3a3767");g.addColorStop(.721,"#77648c");g.addColorStop(1,"#55456e");ctx.fillStyle=g;ctx.fillRect(0,0,720,390);
   ctx.fillStyle="#d8d1ff";ctx.globalAlpha=.75;for(let i=0;i<28;i++){const x=(i*97+23)%720,y=(i*53+17)%245;ctx.beginPath();ctx.arc(x,y,1.2+(i%3)*.5,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
   // Window and moonlit skyline.
   roundRect(38,32,170,142,16);ctx.fillStyle="#151b42";ctx.fill();roundRect(46,40,154,126,11);ctx.fillStyle="#7b82ba";ctx.fill();ctx.fillStyle="#c9d5ff";ctx.beginPath();ctx.arc(157,70,20,0,Math.PI*2);ctx.fill();ctx.fillStyle="#7378aa";ctx.beginPath();ctx.arc(165,63,19,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#d7d2ff";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(123,42);ctx.lineTo(123,164);ctx.moveTo(48,104);ctx.lineTo(198,104);ctx.stroke();
   // Wall decorations and shelf.
   ctx.fillStyle="#a58be8";ctx.globalAlpha=.7;ctx.beginPath();ctx.arc(584,66,22,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;ctx.fillStyle="#f0d5ff";ctx.font="18px sans-serif";ctx.fillText("✦",577,72);
   ctx.fillStyle="#3a2e5d";roundRect(0,294,720,12,0);ctx.fill();ctx.fillStyle="#7d668d";ctx.fillRect(0,306,720,84);
   // Rug.
   ctx.fillStyle="#8e73bd";ctx.globalAlpha=.5;ctx.beginPath();ctx.ellipse(365,333,190,34,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle="#c1a9ec";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(365,333,170,25,0,0,Math.PI*2);ctx.stroke();
   // Plant and food bowl.
   ctx.fillStyle="#473b65";roundRect(584,235,64,62,10);ctx.fill();ctx.fillStyle="#9a78c7";ctx.fillRect(580,232,72,10);ctx.strokeStyle="#78c7a7";ctx.lineWidth=7;for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(615,235);ctx.quadraticCurveTo(590+i*12,190-i%2*15,590+i*13,175+i*5);ctx.stroke()}
   ctx.fillStyle="#30274d";ctx.beginPath();ctx.ellipse(160,300,38,13,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#b89ce8";ctx.beginPath();ctx.ellipse(160,294,38,11,0,0,Math.PI*2);ctx.fill();
   // Pet shadow and body bounce.
   const bob=Math.sin(t*2.2)*4,px=362,py=249+bob;
   ctx.fillStyle="#211c3b";ctx.globalAlpha=.35;ctx.beginPath();ctx.ellipse(px,310,92,17,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
   // Tail.
   ctx.strokeStyle=pet.species==="dragon"?"#9f8aff":pet.species==="fox"?"#f2a56d":"#b7a2f5";ctx.lineWidth=23;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(px+62,py+34);ctx.quadraticCurveTo(px+117,py+8+Math.sin(t*2)*7,px+103,py-25);ctx.stroke();
   // Body.
   const bodyColor={cat:"#b5a2ed",fox:"#e9a36f",slime:"#91d7d1",dragon:"#8e86d9"}[pet.species]||"#b5a2ed";
   ctx.fillStyle=bodyColor;ctx.beginPath();ctx.ellipse(px,py+28,78,70,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle={cat:"#d4c7ff",fox:"#ffd0a2",slime:"#c6f2e9",dragon:"#c4baff"}[pet.species];ctx.beginPath();ctx.ellipse(px-5,py+51,48,38,0,0,Math.PI*2);ctx.fill();
   // Ears / horns.
   ctx.fillStyle=bodyColor;ctx.beginPath();
   if(pet.species==="slime"){ctx.ellipse(px-42,py-18,22,27,-.35,0,Math.PI*2);ctx.ellipse(px+42,py-18,22,27,.35,0,Math.PI*2)}
   else if(pet.species==="dragon"){ctx.moveTo(px-48,py-10);ctx.quadraticCurveTo(px-75,py-57,px-28,py-37);ctx.lineTo(px-16,py-8);ctx.moveTo(px+48,py-10);ctx.quadraticCurveTo(px+75,py-57,px+28,py-37);ctx.lineTo(px+16,py-8)}
   else{ctx.moveTo(px-65,py+3);ctx.lineTo(px-57,py-58);ctx.quadraticCurveTo(px-24,py-40,px-22,py-4);ctx.moveTo(px+65,py+3);ctx.lineTo(px+57,py-58);ctx.quadraticCurveTo(px+24,py-40,px+22,py-4)}ctx.fill();
   if(pet.species!=="slime"){ctx.fillStyle="#f2b7d7";ctx.beginPath();ctx.moveTo(px-57,py-7);ctx.lineTo(px-54,py-43);ctx.lineTo(px-34,py-8);ctx.moveTo(px+57,py-7);ctx.lineTo(px+54,py-43);ctx.lineTo(px+34,py-8);ctx.fill()}
   // Face.
   ctx.fillStyle="#29213f";ctx.beginPath();ctx.ellipse(px-25,py+15,6,9,0,0,Math.PI*2);ctx.ellipse(px+25,py+15,6,9,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#f5d4e8";ctx.beginPath();ctx.arc(px,py+33,5,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle="#57436e";ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(px,py+37,9,.15,Math.PI-.15);ctx.stroke();
   // Tiny accessory glint.
   if(pet.accessory==="star"){ctx.fillStyle="#ffe4a3";ctx.font="27px sans-serif";ctx.fillText("✦",px+48,py-34)}
   ctx.fillStyle="#f4eaff";ctx.font="12px sans-serif";ctx.textAlign="center";ctx.fillText(pet.name,px,365);ctx.textAlign="left";
  }
  draw();updateStats();
 }
 function speciesName(v){return ({cat:"Moon Cat",fox:"Star Fox",slime:"Cloud Slime",dragon:"Tiny Dragon"})[v]||"Moon Cat"}
 function updateStats(){const nodes=root.querySelectorAll(".pets-stat");["hunger","happiness","energy","clean"].forEach((k,i)=>{const n=nodes[i];if(!n)return;const value=n.querySelector(".pets-stat-top span:last-child"),fill=n.querySelector(".pets-fill");if(value)value.textContent=Math.round(pet[k])+"%";if(fill)fill.style.width=pet[k]+"%"})}
 function care(kind,toast){
  if(kind==="feed"){pet.hunger=clamp(pet.hunger+28);pet.coins=Math.max(0,pet.coins-2);lastMessage="A tasty snack! Your pet is feeling better."}
  if(kind==="play"){if(pet.energy<12){lastMessage="Your pet is sleepy. Let it rest first.";render();return}pet.happiness=clamp(pet.happiness+22);pet.energy=clamp(pet.energy-16);lastMessage="That was fun! Your pet earned 5 XP."}
  if(kind==="cuddle"){pet.happiness=clamp(pet.happiness+15);lastMessage="A little cuddle goes a long way. +3 XP."}
  if(kind==="clean"){pet.clean=clamp(pet.clean+30);lastMessage="All fresh and fluffy! +3 XP."}
  pet.xp+=kind==="play"?5:3;if(pet.xp>=100){pet.level+=1;pet.xp-=100;pet.coins+=15;toast.textContent+=" Level up! +15 coins."}
  save();render();
 }
 const base=window.openApp;
 window.openApp=function(id){if(id==="pets"){base(id);render();return}if(!stopped){stopped=true;if(raf)cancelAnimationFrame(raf)}return base(id)};
 const close=$("#close-window");if(close)close.addEventListener("click",()=>{stopped=true;if(raf)cancelAnimationFrame(raf)});
 if(!document.querySelector('[data-app="pets"]')){const b=el("button","desktop-icon"),icon=el("span","app-icon pets-app-icon","✿");b.dataset.app="pets";b.append(icon,el("span","","Aether Pets"));b.onclick=()=>window.openApp("pets");$(".desktop-icons").append(b)}
})();
