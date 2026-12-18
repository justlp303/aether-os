/* Aether Radio — a dedicated listening app for songs shared through Aether Music. */
function renderAetherRadio(){
 const p=panel("Aether Radio","Discover and listen to songs people have shared in Aether Music.");
 const hero=el("section","radio-hero"),eyebrow=el("div","radio-eyebrow","AETHER COMMUNITY RADIO"),headline=el("h2","","Your community. Your soundtrack."),copy=el("p","muted","Songs uploaded in Aether Music appear here automatically. Radio is for listening and discovering.");
 hero.append(eyebrow,headline,copy);
 const controls=el("div","radio-toolbar"),search=el("input","radio-search"),refresh=el("button","small-button","Refresh");
 search.type="search";search.placeholder="Search songs or creators…";search.setAttribute("aria-label","Search songs or creators");controls.append(search,refresh);
 const status=el("p","radio-status","Loading the community station…"),list=el("div","radio-list");
 const player=el("section","radio-now-playing"),playerLabel=el("div","radio-now-label","NOW PLAYING"),playerTitle=el("div","radio-now-title","Choose a song"),playerArtist=el("div","radio-now-artist","Aether Radio"),audio=el("audio");
 audio.controls=true;audio.preload="none";audio.hidden=true;
 player.append(playerLabel,playerTitle,playerArtist,audio);
 p.append(hero,controls,status,list,player);content.append(p);
 let tracks=[];
 function draw(){
  list.replaceChildren();
  const query=search.value.trim().toLowerCase();
  const filtered=tracks.filter(t=>(t.title+" "+t.artist).toLowerCase().includes(query));
  if(!filtered.length){list.append(el("div","radio-empty",tracks.length?"No songs match that search.":"No songs have been shared yet. Visit Aether Music to post the first one."));return}
  filtered.forEach((t,index)=>{
   const card=el("article","radio-track"),number=el("div","radio-track-number",String(index+1).padStart(2,"0")),details=el("div","radio-track-details"),name=el("div","radio-track-title",t.title),artist=el("div","radio-track-artist","by "+t.artist),date=el("div","radio-track-date",new Date(t.created_at).toLocaleDateString()),play=el("button","radio-play-button","▶ Listen");
   details.append(name,artist,date);
   play.onclick=async()=>{
    playerTitle.textContent=t.title;playerArtist.textContent="Shared by "+t.artist;audio.hidden=false;
    if(audio.src!==t.secure_url){audio.pause();audio.src=t.secure_url;audio.load()}
    play.disabled=true;status.textContent="Loading "+t.title+"…";
    try{await audio.play();status.textContent="Now playing: "+t.title;list.querySelectorAll(".radio-play-button").forEach(b=>{b.textContent="▶ Listen";b.disabled=false});play.textContent="Ⅱ Playing"}
    catch(error){status.textContent="Couldn't play this track. The audio file may be unavailable or in an unsupported format.";play.disabled=false}
   };
   card.append(number,details,play);list.append(card);
  });
 }
 audio.addEventListener("ended",()=>{status.textContent="Finished: "+playerTitle.textContent;list.querySelectorAll(".radio-play-button").forEach(b=>{b.textContent="▶ Listen";b.disabled=false})});
 audio.addEventListener("error",()=>{status.textContent="This track couldn't be loaded. Try another song or refresh the station."});
 async function load(){
  refresh.disabled=true;status.textContent="Refreshing Aether Radio…";
  try{const result=await AetherAPI.musicTracks();tracks=Array.isArray(result.tracks)?result.tracks:[];draw();status.textContent=tracks.length?tracks.length+" song"+(tracks.length===1?"":"s")+" in the station.":"The station is ready for its first song."}
  catch(error){tracks=[];draw();status.textContent=(error.message||"Couldn't load the station.")+" Sign in to Aether, then refresh."}
  finally{refresh.disabled=false}
 }
 search.addEventListener("input",draw);refresh.onclick=load;load();
}
