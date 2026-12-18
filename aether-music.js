/* Aether Music — shared community audio library. */
function renderAetherMusic(){
 const p=panel("Aether Music","Upload audio for the Aether community, or discover and stream tracks shared by other users.");
 const layout=el("div","music-layout"),upload=el("section","music-upload"),heading=el("h3","","Share a song"),hint=el("p","muted","Upload audio you created or have permission to share. Supported: MP3, M4A, WAV, OGG, FLAC, AAC, AIFF, WMA. Maximum 30 MB per file.");
 const title=el("input");title.type="text";title.maxLength=120;title.placeholder="Song title";title.required=true;
 const picker=el("input");picker.type="file";picker.accept=".mp3,.m4a,.wav,.ogg,.flac,.aac,.aiff,.wma,audio/*";
 const publish=el("button","primary-button","Upload & share");publish.type="button";
 const status=el("p","muted","Sign in to upload songs. Everyone can browse the public library.");
 upload.append(heading,hint,title,picker,publish,status);
 const library=el("section","app-panel"),libraryHeading=el("h3","","Community library"),refreshButton=el("button","small-button","Refresh"),list=el("div","file-list");
 const top=el("div","toolbar");top.append(libraryHeading,refreshButton);library.append(top,list);layout.append(upload,library);p.append(layout);content.append(p);
 let mine=new Set();
 async function refresh(){
  list.replaceChildren();
  try{
   const result=await AetherAPI.musicTracks();
   if(!result.tracks.length){list.append(el("div","music-empty","No songs have been shared yet. Be the first to add one!"));return}
   result.tracks.forEach(t=>{
    const card=el("article","music-track"),info=el("div"),name=el("div","music-track-title",t.title),meta=el("div","music-track-meta","Shared by "+t.artist+" · "+new Date(t.created_at).toLocaleDateString()),actions=el("div","music-track-actions"),audio=el("audio"),play=el("button","small-button music-play-button","▶ Play"),playStatus=el("div","music-play-status","Ready to play");
    audio.controls=true;audio.preload="metadata";audio.src=t.secure_url;audio.setAttribute("aria-label","Play "+t.title);
    audio.addEventListener("play",()=>{play.textContent="Ⅱ Pause";playStatus.textContent="Playing";list.querySelectorAll("audio").forEach(other=>{if(other!==audio)other.pause()})});
    audio.addEventListener("pause",()=>{play.textContent="▶ Play";if(!audio.ended)playStatus.textContent="Paused"});
    audio.addEventListener("ended",()=>{play.textContent="▶ Play";playStatus.textContent="Finished"});
    audio.addEventListener("error",()=>{playStatus.textContent="Couldn't load this audio file. Try refreshing or ask the uploader to re-upload it.";});
    play.onclick=async()=>{try{if(audio.paused){play.disabled=true;playStatus.textContent="Loading audio…";await audio.play()}else audio.pause()}catch(e){playStatus.textContent="Playback failed: "+(e.message||"the browser couldn't play this file.");}finally{play.disabled=false}};
    info.append(name,meta);if(mine.has(t.id)){const remove=el("button","small-button","Remove");remove.onclick=async()=>{remove.disabled=true;try{await AetherAPI.deleteMusic(t.id);status.textContent="Track removed from the community library.";await refresh()}catch(e){status.textContent=e.message;remove.disabled=false}};actions.append(remove)}
    actions.prepend(play);card.append(info,actions,audio,playStatus);list.append(card);
   });
  }catch(e){list.append(el("div","music-empty",e.message+" — sign in to Aether first."))}
 }
 refreshButton.onclick=refresh;
 publish.onclick=async()=>{const file=picker.files?.[0],songTitle=title.value.trim();if(!file){status.textContent="Choose an audio file first.";return}if(!songTitle){status.textContent="Enter a song title.";return}if(file.size>30*1024*1024){status.textContent="That file is over the 30 MB limit.";return}const allowed=["mp3","m4a","wav","ogg","flac","aac","aiff","wma"],ext=file.name.split(".").pop().toLowerCase();if(!allowed.includes(ext)){status.textContent="That audio format is not supported.";return}publish.disabled=true;try{status.textContent="Preparing secure upload…";const signed=await AetherAPI.mediaSignature("video");const data=new FormData();data.append("file",file);data.append("api_key",signed.apiKey);data.append("timestamp",signed.timestamp);data.append("folder",signed.folder);data.append("signature",signed.signature);const xhr=new XMLHttpRequest();const uploaded=await new Promise((resolve,reject)=>{xhr.open("POST","https://api.cloudinary.com/v1_1/"+signed.cloudName+"/video/upload");xhr.upload.onprogress=e=>{if(e.lengthComputable)status.textContent="Uploading audio… "+Math.round(e.loaded/e.total*100)+"%"};xhr.onload=()=>{let value={};try{value=JSON.parse(xhr.responseText)}catch{}if(xhr.status<200||xhr.status>=300)return reject(Error(value.error?.message||"Audio upload failed."));resolve(value)};xhr.onerror=()=>reject(Error("Network error during upload."));xhr.send(data)});const saved=await AetherAPI.saveMedia(uploaded);const published=await AetherAPI.publishMusic(saved.asset.id,songTitle);mine.add(published.track.id);title.value="";picker.value="";status.textContent="Your song is now in the community library!";await refresh()}catch(e){status.textContent=e.message}finally{publish.disabled=false}};
 refresh();
}
