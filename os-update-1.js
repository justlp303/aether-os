/* Aether OS Update 1: three-panel desktop for the installed PWA only. */
(()=>{
  const standalone=window.matchMedia("(display-mode: standalone)").matches||window.navigator.standalone===true;
  if(!standalone)return;
  document.body.classList.add("aether-installed-os");
  const desktop=document.querySelector(".desktop");
  if(!desktop||document.getElementById("aether-os-update1"))return;
  const shell=document.createElement("section");
  shell.id="aether-os-update1";
  shell.setAttribute("aria-label","Aether OS desktop workspace");
  const games=[
    ["run","Aether Run","Platform adventure","➤"],
    ["chess","Aether Chess","Strategy and puzzles","♞"],
    ["hub","3D Hub","Explore the social world","◇"],
    ["chat","Aether Chat","Messages and groups","☏"]
  ];
  const files=[
    ["files","File Manager","Browse your cloud files","▰"],
    ["notes","Notes","Your saved notes","▤"],
    ["files","Downloads","Open your file library","⇩"],
    ["files","Documents","Browse stored documents","▧"]
  ];
  function panel(kind,title,tag,items){
    const section=document.createElement("section");
    section.className="a1-panel a1-side "+kind;
    const heading=document.createElement("div");heading.className="a1-heading";
    const h=document.createElement("h2");h.textContent=title;
    const small=document.createElement("span");small.className="a1-kicker";small.textContent=tag;
    heading.append(h,small);
    const list=document.createElement("div");list.className="a1-shortcuts";
    items.forEach(([id,name,desc,glyph])=>{
      const button=document.createElement("button");button.type="button";button.className="a1-shortcut";
      const icon=document.createElement("span");icon.className="a1-shortcut-icon";icon.textContent=glyph;
      const copy=document.createElement("span");copy.className="a1-shortcut-copy";
      const strong=document.createElement("strong");strong.textContent=name;
      const detail=document.createElement("small");detail.textContent=desc;
      copy.append(strong,detail);button.append(icon,copy);
      button.addEventListener("click",()=>{if(typeof window.openApp==="function")window.openApp(id)});
      list.append(button);
    });
    section.append(heading,list);
    const note=document.createElement("div");note.className="a1-side-note";
    note.textContent=kind==="a1-games"?"Your Aether games, all together in one place.":"Your Aether files and personal workspace tools.";
    section.append(note);
    return section;
  }
  const gamesPanel=panel("a1-games","Game Library","PLAY",games);
  const filesPanel=panel("a1-files","File Organizer","YOUR FILES",files);
  const ai=document.createElement("section");ai.className="a1-panel a1-ai-panel";
  const head=document.createElement("div");head.className="a1-ai-head";
  const brand=document.createElement("div");brand.className="a1-ai-brand";
  const orb=document.createElement("span");orb.className="a1-ai-orb";orb.textContent="✦";
  const names=document.createElement("span"),name=document.createElement("strong"),sub=document.createElement("small");
  name.textContent="Aether AI";sub.textContent="Your intelligent workspace";
  names.append(name,sub);brand.append(orb,names);
  const live=document.createElement("span");live.className="a1-live";live.textContent="READY";
  head.append(brand,live);
  const frameWrap=document.createElement("div");frameWrap.className="a1-ai-frame-wrap";
  const frame=document.createElement("iframe");frame.className="a1-ai-frame";frame.title="Aether AI";frame.src="https://aetherai32.netlify.app/";frame.allow="clipboard-read; clipboard-write";
  frameWrap.append(frame);ai.append(head,frameWrap);
  shell.append(gamesPanel,ai,filesPanel);
  desktop.append(shell);
})();
