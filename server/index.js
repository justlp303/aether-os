"use strict";
const path=require("path");
const fs=require("fs");
const express=require("express");
const helmet=require("helmet");
const cookieParser=require("cookie-parser");
const rateLimit=require("express-rate-limit");
const bcrypt=require("bcryptjs");
const jwt=require("jsonwebtoken");
const {Pool}=require("pg");

const app=express();
const PORT=process.env.PORT||3000;
const JWT_SECRET=process.env.SESSION_SECRET;
const DATABASE_URL=process.env.DATABASE_URL;
if(!JWT_SECRET||JWT_SECRET.length<32) throw new Error("SESSION_SECRET must be set to a random value of at least 32 characters.");
if(!DATABASE_URL) throw new Error("DATABASE_URL must point to your Render PostgreSQL database.");
const pool=new Pool({connectionString:DATABASE_URL,ssl:process.env.NODE_ENV==="production"?{rejectUnauthorized:false}:false,max:8});
app.set("trust proxy",1);
app.use(helmet({contentSecurityPolicy:{directives:{
  defaultSrc:["'self'"],scriptSrc:["'self'","https://cdn.jsdelivr.net","https://esm.sh"],styleSrc:["'self'","'unsafe-inline'"],imgSrc:["'self'","data:","blob:","https://res.cloudinary.com"],mediaSrc:["'self'","https://res.cloudinary.com"],frameSrc:["'self'","https://aetherai32.netlify.app"],connectSrc:["'self'","https://api.cloudinary.com","https://esm.sh"],objectSrc:["'none'"],baseUri:["'self'"],frameAncestors:["'self'"]
}}}));
app.use(express.json({limit:"2mb"}));
app.use(cookieParser());
const authLimiter=rateLimit({windowMs:15*60*1000,limit:12,standardHeaders:true,legacyHeaders:false,message:{error:"Too many login attempts. Wait a little and try again."}});
function tokenFor(user){return jwt.sign({sub:user.id,username:user.username},JWT_SECRET,{expiresIn:"7d"});}
function setSession(res,user){res.cookie("aether_session",tokenFor(user),{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/",maxAge:7*24*60*60*1000});}
function auth(req,res,next){try{const t=req.cookies.aether_session;if(!t)throw Error();req.user=jwt.verify(t,JWT_SECRET);next();}catch{return res.status(401).json({error:"Please sign in."});}}
function validUsername(v){return typeof v==="string"&&/^[a-z0-9_]{3,24}$/.test(v);}
function validPassword(v){return typeof v==="string"&&v.length>=10&&v.length<=72;}
app.get("/api/health",async(_req,res)=>{try{await pool.query("SELECT 1");res.json({ok:true,service:"aether-os",database:"connected"});}catch(e){console.error("health",e.message);res.status(503).json({ok:false,service:"aether-os",database:"unavailable"});}});
app.post("/api/auth/signup",authLimiter,async(req,res)=>{
 try{const username=String(req.body.username||"").trim().toLowerCase(),password=req.body.password;
  if(!validUsername(username))return res.status(400).json({error:"Username: 3–24 lowercase letters, numbers, or underscores."});
  if(!validPassword(password))return res.status(400).json({error:"Use a password 10–72 characters long."});
  const hash=await bcrypt.hash(password,12);
  const {rows}=await pool.query("INSERT INTO users(username,password_hash) VALUES($1,$2) RETURNING id,username,created_at",[username,hash]);
  setSession(res,rows[0]);res.status(201).json({user:{id:rows[0].id,username:rows[0].username,mailAddress:rows[0].username+".aether.mail",isAdmin:["justlp303","justlp566","land001","land002","justlp401"].includes(rows[0].username)}});
 }catch(e){if(e.code==="23505")return res.status(409).json({error:"That username is already taken."});console.error("signup",e.message);res.status(500).json({error:"Account could not be created."});}
});
app.post("/api/auth/signin",authLimiter,async(req,res)=>{
 try{const username=String(req.body.username||"").trim().toLowerCase(),password=req.body.password||"";
  const {rows}=await pool.query("SELECT id,username,password_hash FROM users WHERE username=$1",[username]);
  if(!rows[0]||!(await bcrypt.compare(password,rows[0].password_hash)))return res.status(401).json({error:"Username or password is incorrect."});
  setSession(res,rows[0]);res.json({user:{id:rows[0].id,username:rows[0].username,mailAddress:rows[0].username+".aether.mail",isAdmin:["justlp303","justlp566","land001","land002","justlp401"].includes(rows[0].username)}});
 }catch(e){console.error("signin",e.message);res.status(500).json({error:"Sign in failed."});}
});
app.get("/api/auth/me",auth,(req,res)=>res.json({user:{id:req.user.sub,username:req.user.username,mailAddress:req.user.username+".aether.mail",isAdmin:["justlp303","justlp566","land001","land002","justlp401"].includes(req.user.username)}}));
app.post("/api/auth/change-password",auth,authLimiter,async(req,res)=>{
 try{
  const password=req.body.password;
  if(!validPassword(password))return res.status(400).json({error:"Use a new password 10–72 characters long."});
  const hash=await bcrypt.hash(password,12);
  const result=await pool.query("UPDATE users SET password_hash=$1 WHERE id=$2 RETURNING id",[hash,req.user.sub]);
  if(!result.rows[0])return res.status(404).json({error:"Account not found."});
  res.json({ok:true});
 }catch(e){console.error("change password",e.message);res.status(500).json({error:"Password could not be changed."});}
});

app.post("/api/auth/signout",(_req,res)=>{res.clearCookie("aether_session",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/"});res.json({ok:true});});
const allowedKeys=new Set(["notes","tasks","settings"]);
app.get("/api/state/:key",auth,async(req,res)=>{if(!allowedKeys.has(req.params.key))return res.status(400).json({error:"Unknown state key."});try{const q=await pool.query("SELECT data,updated_at FROM app_state WHERE user_id=$1 AND state_key=$2",[req.user.sub,req.params.key]);res.json(q.rows[0]||{data:null});}catch(e){console.error(e.message);res.status(500).json({error:"Could not load saved data."});}});
app.put("/api/state/:key",auth,async(req,res)=>{if(!allowedKeys.has(req.params.key))return res.status(400).json({error:"Unknown state key."});try{const data=req.body.data;if(JSON.stringify(data??null).length>180000)return res.status(413).json({error:"Data is too large."});await pool.query("INSERT INTO app_state(user_id,state_key,data) VALUES($1,$2,$3) ON CONFLICT(user_id,state_key) DO UPDATE SET data=EXCLUDED.data,updated_at=now()",[req.user.sub,req.params.key,JSON.stringify(data??null)]);res.json({ok:true});}catch(e){console.error(e.message);res.status(500).json({error:"Could not save data."});}});
app.get("/api/mail",auth,async(req,res)=>{try{const q=await pool.query("SELECT m.id,m.subject,m.body,m.created_at,u.username AS sender, r.username AS recipient FROM mail_messages m JOIN users u ON u.id=m.sender_id JOIN users r ON r.id=m.recipient_id WHERE m.sender_id=$1 OR m.recipient_id=$1 ORDER BY m.created_at DESC LIMIT 100",[req.user.sub]);res.json({messages:q.rows});}catch(e){console.error(e.message);res.status(500).json({error:"Could not load mailbox."});}});
app.post("/api/mail",auth,async(req,res)=>{try{const to=String(req.body.to||"").trim().toLowerCase().replace(/\.aether\.mail$/,""),subject=String(req.body.subject||"").slice(0,160),body=String(req.body.body||"").slice(0,10000);if(!validUsername(to)||!body.trim())return res.status(400).json({error:"Enter a valid Aether username and message."});const r=await pool.query("SELECT id FROM users WHERE username=$1",[to]);if(!r.rows[0])return res.status(404).json({error:"Aether Mail recipient not found."});const blocked=await pool.query("SELECT 1 FROM user_blocks WHERE (blocker_id=$1 AND blocked_id=$2) OR (blocker_id=$2 AND blocked_id=$1)",[req.user.sub,r.rows[0].id]);if(blocked.rowCount)return res.status(403).json({error:"Aether Mail cannot be sent because one account has blocked the other."});await pool.query("INSERT INTO mail_messages(sender_id,recipient_id,subject,body) VALUES($1,$2,$3,$4)",[req.user.sub,r.rows[0].id,subject,body]);await notifyUser(r.rows[0].id,"mail","New Aether Mail","You received a message from "+req.user.username+".","mail");res.status(201).json({ok:true});}catch(e){console.error(e.message);res.status(500).json({error:"Message could not be sent."});}});

const crypto=require("crypto");
const CLOUDINARY={cloud_name:process.env.CLOUDINARY_CLOUD_NAME,api_key:process.env.CLOUDINARY_API_KEY,api_secret:process.env.CLOUDINARY_API_SECRET};
function cloudReady(){return !!(CLOUDINARY.cloud_name&&CLOUDINARY.api_key&&CLOUDINARY.api_secret);}
function cloudSignature(params){const base=Object.keys(params).sort().map(k=>k+"="+params[k]).join("&");return crypto.createHash("sha1").update(base+CLOUDINARY.api_secret).digest("hex");}
app.get("/api/media",auth,async(req,res)=>{try{const q=await pool.query("SELECT id,resource_type,secure_url,format,bytes,width,height,duration,original_filename,created_at,caption FROM media_assets WHERE user_id=$1 ORDER BY created_at DESC LIMIT 300",[req.user.sub]);res.json({assets:q.rows});}catch(e){console.error("media list",e.message);res.status(500).json({error:"Could not load your cloud files."});}});
app.post("/api/media/signature",auth,async(req,res)=>{if(!cloudReady())return res.status(503).json({error:"Cloudinary is not configured on the server."});const resourceType=req.body.resourceType;if(!["image","video","raw"].includes(resourceType))return res.status(400).json({error:"Unsupported file type."});const timestamp=Math.floor(Date.now()/1000),folder="aether-os/"+req.user.sub;const params={folder,timestamp};res.json({cloudName:CLOUDINARY.cloud_name,apiKey:CLOUDINARY.api_key,resourceType,timestamp,folder,signature:cloudSignature(params)});});
app.post("/api/media",auth,async(req,res)=>{if(!cloudReady())return res.status(503).json({error:"Cloudinary is not configured."});try{const a=req.body||{};if(!a.public_id||!a.version||!a.signature||!["image","video","raw"].includes(a.resource_type))return res.status(400).json({error:"Upload details are incomplete."});const expected=cloudSignature({public_id:String(a.public_id),version:String(a.version)});if(!crypto.timingSafeEqual(Buffer.from(expected),Buffer.from(String(a.signature))))return res.status(403).json({error:"Cloudinary upload signature could not be verified."});if(!String(a.public_id).startsWith("aether-os/"+req.user.sub+"/"))return res.status(403).json({error:"This upload does not belong to your account."});const values=[req.user.sub,a.asset_id||null,a.public_id,a.resource_type,a.secure_url||"",a.format||"",Number(a.bytes)||0,Number(a.width)||null,Number(a.height)||null,Number(a.duration)||null,String(a.original_filename||"").slice(0,255),String(a.caption||"").slice(0,500)];const q=await pool.query("INSERT INTO media_assets(user_id,asset_id,public_id,resource_type,secure_url,format,bytes,width,height,duration,original_filename,caption) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT(public_id) DO UPDATE SET secure_url=EXCLUDED.secure_url,bytes=EXCLUDED.bytes,caption=EXCLUDED.caption RETURNING id,resource_type,secure_url,format,bytes,width,height,duration,original_filename,created_at,caption",values);res.status(201).json({asset:q.rows[0]});}catch(e){console.error("media save",e.message);res.status(500).json({error:"Upload finished but its file record could not be saved."});}});
app.delete("/api/media/:id",auth,async(req,res)=>{if(!cloudReady())return res.status(503).json({error:"Cloudinary is not configured."});try{const q=await pool.query("SELECT id,public_id,resource_type FROM media_assets WHERE id=$1 AND user_id=$2",[req.params.id,req.user.sub]);if(!q.rows[0])return res.status(404).json({error:"File not found."});const a=q.rows[0],timestamp=Math.floor(Date.now()/1000),params={public_id:a.public_id,timestamp};const signature=cloudSignature(params);const body=new URLSearchParams({public_id:a.public_id,timestamp:String(timestamp),api_key:CLOUDINARY.api_key,signature});const response=await fetch("https://api.cloudinary.com/v1_1/"+CLOUDINARY.cloud_name+"/"+a.resource_type+"/destroy",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body});const result=await response.json();if(!response.ok||result.result!=="ok"&&result.result!=="not found")return res.status(502).json({error:"Cloudinary could not delete this file."});await pool.query("DELETE FROM media_assets WHERE id=$1 AND user_id=$2",[a.id,req.user.sub]);res.json({ok:true});}catch(e){console.error("media delete",e.message);res.status(500).json({error:"Could not delete file."});}});
app.get("/api/music",auth,async(_req,res)=>{try{const q=await pool.query("SELECT t.id,t.title,t.created_at,u.username AS artist,m.secure_url,m.format,m.bytes,m.duration FROM music_tracks t JOIN users u ON u.id=t.user_id JOIN media_assets m ON m.id=t.media_id ORDER BY t.created_at DESC LIMIT 200");res.json({tracks:q.rows});}catch(e){console.error("music feed",e.message);res.status(500).json({error:"Could not load the community music library."});}});
app.post("/api/music",auth,async(req,res)=>{try{const mediaId=String(req.body.mediaId||""),title=String(req.body.title||"").trim().slice(0,120);if(!mediaId||!title)return res.status(400).json({error:"Choose an uploaded audio file and give it a title."});const a=await pool.query("SELECT id,resource_type,format,secure_url FROM media_assets WHERE id=$1 AND user_id=$2",[mediaId,req.user.sub]);if(!a.rows[0])return res.status(404).json({error:"That uploaded file was not found in your account."});if(a.rows[0].resource_type!=="video"||!["mp3","m4a","wav","ogg","flac","aac","aiff","wma"].includes(String(a.rows[0].format).toLowerCase()))return res.status(400).json({error:"Choose an audio file (MP3, M4A, WAV, OGG, FLAC, AAC, AIFF, or WMA)."});const q=await pool.query("INSERT INTO music_tracks(user_id,media_id,title) VALUES($1,$2,$3) RETURNING id,title,created_at",[req.user.sub,mediaId,title]);res.status(201).json({track:q.rows[0]});}catch(e){if(e.code==="23505")return res.status(409).json({error:"That audio file is already in the community library."});console.error("music publish",e.message);res.status(500).json({error:"Could not publish this track."});}});
app.delete("/api/music/:id",auth,async(req,res)=>{try{const q=await pool.query("DELETE FROM music_tracks WHERE id=$1 AND user_id=$2 RETURNING id",[req.params.id,req.user.sub]);if(!q.rows[0])return res.status(404).json({error:"Track not found or you do not own it."});res.json({ok:true});}catch(e){console.error("music delete",e.message);res.status(500).json({error:"Could not remove this track."});}});
app.post("/api/video/posts",auth,async(req,res)=>{try{const assetId=String(req.body.assetId||""),caption=String(req.body.caption||"").slice(0,1000);const q=await pool.query("SELECT id,resource_type FROM media_assets WHERE id=$1 AND user_id=$2",[assetId,req.user.sub]);if(!q.rows[0]||!["video","image"].includes(q.rows[0].resource_type))return res.status(400).json({error:"Choose an uploaded image or video first."});const p=await pool.query("INSERT INTO video_posts(user_id,media_id,caption) VALUES($1,$2,$3) RETURNING id,caption,created_at",[req.user.sub,assetId,caption]);res.status(201).json({post:p.rows[0]});}catch(e){console.error("video post",e.message);res.status(500).json({error:"Could not publish this post."});}});
app.get("/api/video/posts",auth,async(req,res)=>{try{const q=await pool.query("SELECT p.id,p.caption,p.created_at,m.id AS media_id,m.resource_type,m.secure_url,m.format,m.width,m.height,m.duration,m.original_filename,u.username FROM video_posts p JOIN media_assets m ON m.id=p.media_id JOIN users u ON u.id=p.user_id ORDER BY p.created_at DESC LIMIT 100");res.json({posts:q.rows});}catch(e){console.error("video feed",e.message);res.status(500).json({error:"Could not load Aether Video."});}});


const adminOnly=(req,res,next)=>{if(!["justlp303","justlp566","land001","land002","justlp401"].includes(req.user.username))return res.status(403).json({error:"Admin access only."});next();};
app.get("/api/admin/users",auth,adminOnly,async(_req,res)=>{try{
 const q=await pool.query("SELECT u.id,u.username,u.created_at,(SELECT count(*)::int FROM media_assets m WHERE m.user_id=u.id) AS file_count,(SELECT count(*)::int FROM video_posts p WHERE p.user_id=u.id) AS post_count,(SELECT count(*)::int FROM mail_messages mm WHERE mm.sender_id=u.id OR mm.recipient_id=u.id) AS mail_count FROM users u ORDER BY u.created_at DESC");
 res.json({users:q.rows});
 }catch(e){console.error("admin users",e.message);res.status(500).json({error:"Could not load users."});}});
app.get("/api/admin/users/:id",auth,adminOnly,async(req,res)=>{try{
 const user=await pool.query("SELECT id,username,created_at FROM users WHERE id=$1",[req.params.id]);
 if(!user.rows[0])return res.status(404).json({error:"User not found."});
 const [state,media,posts,messages]=await Promise.all([
  pool.query("SELECT state_key,data,updated_at FROM app_state WHERE user_id=$1 ORDER BY state_key",[req.params.id]),
  pool.query("SELECT id,resource_type,secure_url,format,bytes,width,height,duration,original_filename,created_at,caption FROM media_assets WHERE user_id=$1 ORDER BY created_at DESC LIMIT 500",[req.params.id]),
  pool.query("SELECT p.id,p.caption,p.created_at,m.secure_url,m.resource_type,m.original_filename FROM video_posts p JOIN media_assets m ON m.id=p.media_id WHERE p.user_id=$1 ORDER BY p.created_at DESC LIMIT 500",[req.params.id]),
  pool.query("SELECT mm.id,mm.subject,mm.body,mm.created_at,s.username AS sender,r.username AS recipient FROM mail_messages mm JOIN users s ON s.id=mm.sender_id JOIN users r ON r.id=mm.recipient_id WHERE mm.sender_id=$1 OR mm.recipient_id=$1 ORDER BY mm.created_at DESC LIMIT 500",[req.params.id])
 ]);
 res.json({user:user.rows[0],state:state.rows,media:media.rows,posts:posts.rows,messages:messages.rows});
 }catch(e){console.error("admin user detail",e.message);res.status(500).json({error:"Could not load this user's data."});}});


/* Aether Chat: authenticated direct messages. */
/* Multi-person group conversations. The creator is automatically a member. */
app.get("/api/chat/groups",auth,async(req,res)=>{try{const q=await pool.query("SELECT g.id,g.name,g.created_at,COUNT(m.user_id)::int AS member_count FROM chat_group_members mine JOIN chat_groups g ON g.id=mine.group_id JOIN chat_group_members m ON m.group_id=g.id WHERE mine.user_id=$1 GROUP BY g.id ORDER BY g.created_at DESC",[req.user.sub]);res.json({groups:q.rows});}catch(e){console.error("group list",e.message);res.status(500).json({error:"Could not load group chats."});}});
app.post("/api/chat/groups",auth,async(req,res)=>{const name=String(req.body.name||"").trim().slice(0,48),members=[...new Set((Array.isArray(req.body.members)?req.body.members:[]).map(x=>String(x).trim().toLowerCase()).filter(Boolean))];if(!name)return res.status(400).json({error:"Give your group a name."});if(members.length>19)return res.status(400).json({error:"A group can have up to 20 people, including you."});try{const found=members.length?await pool.query("SELECT id,username FROM users WHERE username=ANY($1::text[])",[members]):{rows:[]};const missing=members.filter(n=>!found.rows.some(u=>u.username===n));if(missing.length)return res.status(404).json({error:"Aether account not found: "+missing.join(", ")});const client=await pool.connect();try{await client.query("BEGIN");const g=await client.query("INSERT INTO chat_groups(name,created_by) VALUES($1,$2) RETURNING id,name",[name,req.user.sub]);const ids=[req.user.sub,...found.rows.map(u=>u.id)];await client.query("INSERT INTO chat_group_members(group_id,user_id) SELECT $1,unnest($2::uuid[]) ON CONFLICT DO NOTHING",[g.rows[0].id,ids]);await client.query("COMMIT");res.status(201).json({group:g.rows[0]});}catch(e){await client.query("ROLLBACK");throw e}finally{client.release()}}catch(e){console.error("group create",e.message);res.status(500).json({error:"Could not create this group."});}});
app.get("/api/chat/groups/:id",auth,async(req,res)=>{try{const member=await pool.query("SELECT 1 FROM chat_group_members WHERE group_id=$1 AND user_id=$2",[req.params.id,req.user.sub]);if(!member.rows[0])return res.status(404).json({error:"Group not found."});const q=await pool.query("SELECT m.id,m.body,m.image_url,m.created_at,u.username AS sender,m.sender_id=$2 AS mine FROM chat_group_messages m JOIN users u ON u.id=m.sender_id WHERE m.group_id=$1 ORDER BY m.created_at ASC LIMIT 500",[req.params.id,req.user.sub]);res.json({messages:q.rows});}catch(e){console.error("group history",e.message);res.status(500).json({error:"Could not load this group."});}});
app.post("/api/chat/groups/:id",auth,async(req,res)=>{try{const member=await pool.query("SELECT 1 FROM chat_group_members WHERE group_id=$1 AND user_id=$2",[req.params.id,req.user.sub]);if(!member.rows[0])return res.status(404).json({error:"Group not found."});const body=String(req.body.body||"").trim(),assetId=String(req.body.imageAssetId||"");if(body.length>2000||(!body&&!assetId))return res.status(400).json({error:"Write a message or attach an image. Text is limited to 2,000 characters."});let imageUrl=null;if(assetId){const asset=await pool.query("SELECT secure_url FROM media_assets WHERE id=$1 AND user_id=$2 AND resource_type='image'",[assetId,req.user.sub]);if(!asset.rows[0])return res.status(403).json({error:"That image is not in your uploaded files."});imageUrl=asset.rows[0].secure_url;}const q=await pool.query("INSERT INTO chat_group_messages(group_id,sender_id,body,image_url) VALUES($1,$2,$3,$4) RETURNING id,body,image_url,created_at",[req.params.id,req.user.sub,body,imageUrl]);res.status(201).json({message:q.rows[0]});}catch(e){console.error("group send",e.message);res.status(500).json({error:"Message could not be sent to this group."});}});
app.get("/api/chat/users",auth,async(req,res)=>{try{const q=await pool.query("SELECT id,username FROM users WHERE id<>$1 ORDER BY username",[req.user.sub]);res.json({users:q.rows});}catch(e){console.error("chat users",e.message);res.status(500).json({error:"Could not load Aether users."});}});
app.get("/api/chat/:username",auth,async(req,res)=>{try{const u=await pool.query("SELECT id FROM users WHERE username=$1",[String(req.params.username).toLowerCase()]);if(!u.rows[0])return res.status(404).json({error:"Aether user not found."});const q=await pool.query("SELECT id,body,image_url,created_at,sender_id=$1 AS mine FROM chat_messages WHERE (sender_id=$1 AND recipient_id=$2) OR (sender_id=$2 AND recipient_id=$1) ORDER BY created_at ASC LIMIT 300",[req.user.sub,u.rows[0].id]);res.json({messages:q.rows});}catch(e){console.error("chat history",e.message);res.status(500).json({error:"Could not load this conversation."});}});
app.post("/api/chat/:username",auth,async(req,res)=>{try{const body=String(req.body.body||"").trim(),imageAssetId=String(req.body.imageAssetId||"");if(body.length>2000||(!body&&!imageAssetId))return res.status(400).json({error:"Write a message or attach an image. Text is limited to 2,000 characters."});const u=await pool.query("SELECT id FROM users WHERE username=$1",[String(req.params.username).toLowerCase()]);if(!u.rows[0])return res.status(404).json({error:"Aether user not found."});if(u.rows[0].id===req.user.sub)return res.status(400).json({error:"You cannot message yourself."});const blocked=await pool.query("SELECT 1 FROM user_blocks WHERE (blocker_id=$1 AND blocked_id=$2) OR (blocker_id=$2 AND blocked_id=$1)",[req.user.sub,u.rows[0].id]);if(blocked.rowCount)return res.status(403).json({error:"You cannot message this account."});let imageUrl=null;if(imageAssetId){const asset=await pool.query("SELECT secure_url FROM media_assets WHERE id=$1 AND user_id=$2 AND resource_type='image'",[imageAssetId,req.user.sub]);if(!asset.rows[0])return res.status(403).json({error:"That image is not in your uploaded files."});imageUrl=asset.rows[0].secure_url;}const privacy=await pool.query("SELECT message_privacy FROM user_profiles WHERE user_id=$1",[u.rows[0].id]);const mode=privacy.rows[0]?.message_privacy||"everyone";if(mode==="nobody")return res.status(403).json({error:"This user is not accepting messages."});if(mode==="friends"){const friendship=await pool.query("SELECT 1 FROM friendships WHERE status='accepted' AND ((requester_id=$1 AND recipient_id=$2) OR (requester_id=$2 AND recipient_id=$1))",[req.user.sub,u.rows[0].id]);if(!friendship.rowCount)return res.status(403).json({error:"This user only accepts messages from Aether friends."});}const q=await pool.query("INSERT INTO chat_messages(sender_id,recipient_id,body,image_url) VALUES($1,$2,$3,$4) RETURNING id,body,image_url,created_at",[req.user.sub,u.rows[0].id,body,imageUrl]);await notifyUser(u.rows[0].id,"chat","New Aether Chat message","You received a message from "+req.user.username+".","connect");res.status(201).json({message:q.rows[0]});}catch(e){console.error("chat send",e.message);res.status(500).json({error:"Message could not be sent."});}});
/* Lightweight shared plaza presence, refreshed by signed-in clients. */
app.post("/api/hub/presence",auth,async(req,res)=>{try{const x=Number(req.body.x),z=Number(req.body.z),yaw=Number(req.body.yaw)||0,pitch=Math.max(-1.5,Math.min(1.5,Number(req.body.pitch)||0)),displayName=String(req.body.displayName||"Player").replace(/[<>]/g,"").slice(0,18)||"Player";if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>100||Math.abs(z)>100||!Number.isFinite(yaw))return res.status(400).json({error:"Invalid player position."});await pool.query("INSERT INTO hub_presence(user_id,x,z,display_name,camera_yaw,camera_pitch,updated_at) VALUES($1,$2,$3,$4,$5,$6,now()) ON CONFLICT(user_id) DO UPDATE SET x=EXCLUDED.x,z=EXCLUDED.z,display_name=EXCLUDED.display_name,camera_yaw=EXCLUDED.camera_yaw,camera_pitch=EXCLUDED.camera_pitch,updated_at=now()",[req.user.sub,x,z,displayName,yaw,pitch]);await awardBadge(req.user.sub,"explorer");res.json({ok:true});}catch(e){console.error("hub presence",e.message);res.status(500).json({error:"Could not update hub presence."});}});
app.get("/api/hub/presence",auth,async(req,res)=>{try{await pool.query("DELETE FROM hub_presence WHERE updated_at<now()-interval '30 seconds'");const q=await pool.query("SELECT u.username,h.x,h.z,h.display_name,h.camera_yaw AS yaw,h.camera_pitch AS pitch FROM hub_presence h JOIN users u ON u.id=h.user_id LEFT JOIN user_profiles p ON p.user_id=u.id WHERE COALESCE(p.online_status_visibility,'everyone')='everyone' AND h.updated_at>now()-interval '15 seconds' ORDER BY h.updated_at DESC LIMIT 40");res.json({you:req.user.username,players:q.rows});}catch(e){console.error("hub list",e.message);res.status(500).json({error:"Could not load hub players."});}});


/* Aether community APIs: profiles, privacy, collectible badges, and safe app publishing. */
const AETHER_ADMINS=new Set(["justlp566","justlp303","land001","justlp401"]);

const isAetherAdmin=username=>AETHER_ADMINS.has(String(username||"").toLowerCase());
app.get("/api/news",auth,async(_req,res)=>{try{
 const q=await pool.query("SELECT id,title,category,summary,body,author_name,pinned,created_at FROM news_posts ORDER BY pinned DESC,created_at DESC LIMIT 100");
 res.json({posts:q.rows});
}catch(e){console.error("news feed",e.message);res.status(500).json({error:"Could not load Aether News."});}});
app.post("/api/news",auth,adminOnly,async(req,res)=>{try{
 const p=req.body||{},title=String(p.title||"").trim(),category=String(p.category||"Announcement"),summary=String(p.summary||"").trim(),body=String(p.body||"").trim();
 if(!title||!body)return res.status(400).json({error:"Add a title and announcement text."});
 if(title.length>120||summary.length>240||body.length>5000)return res.status(413).json({error:"News title, summary, or body is too long."});
 if(!["Announcement","Release","Maintenance","Community"].includes(category))return res.status(400).json({error:"Choose a valid news category."});
 const q=await pool.query("INSERT INTO news_posts(title,category,summary,body,author_name,created_by,pinned) VALUES($1,$2,$3,$4,'Aether Works',$5,$6) RETURNING id,title,category,summary,body,author_name,pinned,created_at",[title,category,summary,body,req.user.sub,!!p.pinned]);
 res.status(201).json({post:q.rows[0]});
}catch(e){console.error("news publish",e.message);res.status(500).json({error:"Could not publish this announcement."});}});
app.delete("/api/news/:id",auth,adminOnly,async(req,res)=>{try{
 const q=await pool.query("DELETE FROM news_posts WHERE id=$1 RETURNING id",[req.params.id]);
 if(!q.rowCount)return res.status(404).json({error:"Announcement not found."});
 res.json({ok:true});
}catch(e){console.error("news delete",e.message);res.status(500).json({error:"Could not delete this announcement."});}});

async function awardBadge(userId,badgeKey,actorId=null){
 const q=await pool.query("INSERT INTO user_badges(user_id,badge_key,awarded_by) VALUES($1,$2,$3) ON CONFLICT(user_id,badge_key) DO NOTHING RETURNING id",[userId,badgeKey,actorId]);
 if(q.rowCount)await pool.query("INSERT INTO badge_audit(target_user_id,actor_user_id,badge_key,action) VALUES($1,$2,$3,'grant')",[userId,actorId,badgeKey]);
 return !!q.rowCount;
}
app.get("/api/community/profile",auth,async(req,res)=>{try{
 if(isAetherAdmin(req.user.username))await awardBadge(req.user.sub,"admin");
 const [profile,badges]=await Promise.all([
  pool.query("SELECT display_name,bio,avatar_url,banner_url,profile_visibility,online_status_visibility,allow_friend_requests,message_privacy,share_activity,selected_badges FROM user_profiles WHERE user_id=$1",[req.user.sub]),
  pool.query("SELECT b.badge_key,b.name,b.description,b.icon,b.rarity,ub.awarded_at FROM user_badges ub JOIN badge_catalog b ON b.badge_key=ub.badge_key WHERE ub.user_id=$1 ORDER BY ub.awarded_at",[req.user.sub])
 ]);
 const own=profile.rows[0]||{};
 res.json({username:req.user.username,isAdmin:isAetherAdmin(req.user.username),profile:{displayName:own.display_name||req.user.username,bio:own.bio||"",avatarUrl:own.avatar_url||"",bannerUrl:own.banner_url||"",visibility:own.profile_visibility||"public",onlineVisibility:own.online_status_visibility||"friends",allowFriendRequests:own.allow_friend_requests!==false,messagePrivacy:own.message_privacy||"everyone",shareActivity:own.share_activity!==false,selectedBadges:own.selected_badges||[]},badges:badges.rows});
 }catch(e){console.error("community profile",e.message);res.status(500).json({error:"Could not load your community profile."});}});
app.put("/api/community/profile",auth,async(req,res)=>{try{
 const p=req.body||{},displayName=String(p.displayName||req.user.username).replace(/[<>]/g,"").trim().slice(0,32),bio=String(p.bio||"").replace(/[<>]/g,"").slice(0,280);
 const avatarUrl=String(p.avatarUrl||"").slice(0,140000),bannerUrl=String(p.bannerUrl||"").slice(0,700000);
 const validImage=v=>!v||/^https:\/\//i.test(v)||/^data:image\/(png|jpeg|webp|gif);base64,/i.test(v);
 if(!validImage(avatarUrl)||!validImage(bannerUrl))return res.status(400).json({error:"Profile images must be HTTPS image URLs or supported image uploads."});
 if(/^data:image\//i.test(bannerUrl)&&Buffer.from(bannerUrl.slice(bannerUrl.indexOf(",")+1),"base64").length>500000)return res.status(413).json({error:"Profile banners must be 500 KB or smaller after resizing."});
 const visibility=["public","friends","private"].includes(p.visibility)?p.visibility:"public",online=["everyone","friends","nobody"].includes(p.onlineVisibility)?p.onlineVisibility:"friends",messages=["everyone","friends","nobody"].includes(p.messagePrivacy)?p.messagePrivacy:"everyone";
 const selected=Array.isArray(p.selectedBadges)?p.selectedBadges.map(x=>String(x).slice(0,40)).slice(0,8):[];
 const owned=await pool.query("SELECT badge_key FROM user_badges WHERE user_id=$1 AND badge_key=ANY($2::text[])",[req.user.sub,selected]);
 const allowed=owned.rows.map(x=>x.badge_key);
 await pool.query("INSERT INTO user_profiles(user_id,display_name,bio,avatar_url,banner_url,profile_visibility,online_status_visibility,allow_friend_requests,message_privacy,share_activity,selected_badges) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT(user_id) DO UPDATE SET display_name=EXCLUDED.display_name,bio=EXCLUDED.bio,avatar_url=EXCLUDED.avatar_url,banner_url=EXCLUDED.banner_url,profile_visibility=EXCLUDED.profile_visibility,online_status_visibility=EXCLUDED.online_status_visibility,allow_friend_requests=EXCLUDED.allow_friend_requests,message_privacy=EXCLUDED.message_privacy,share_activity=EXCLUDED.share_activity,selected_badges=EXCLUDED.selected_badges,updated_at=now()",
 [req.user.sub,displayName,bio,avatarUrl,bannerUrl,visibility,online,p.allowFriendRequests!==false,messages,p.shareActivity!==false,allowed]);
 res.json({ok:true});
 }catch(e){console.error("community profile save",e.message);res.status(500).json({error:"Could not save profile settings."});}});

app.get("/api/community/profiles/:username",auth,async(req,res)=>{try{
 const username=String(req.params.username||"").toLowerCase();
 const user=await pool.query("SELECT id,username FROM users WHERE username=$1",[username]);
 if(!user.rows[0])return res.status(404).json({error:"Aether profile not found."});
 const profile=await pool.query("SELECT display_name,bio,avatar_url,banner_url,profile_visibility,share_activity,selected_badges FROM user_profiles WHERE user_id=$1",[user.rows[0].id]);
 const own=profile.rows[0]||{};
 if(own.profile_visibility==="private"&&user.rows[0].id!==req.user.sub)return res.status(404).json({error:"This profile is private."});
 if(own.profile_visibility==="friends"&&user.rows[0].id!==req.user.sub)return res.status(403).json({error:"Friends-only profiles are not available until friend connections are enabled."});
 const selected=Array.isArray(own.selected_badges)?own.selected_badges:[];
 const [badges,apps,posts]=await Promise.all([
  pool.query("SELECT b.badge_key,b.name,b.description,b.icon,b.rarity FROM user_badges ub JOIN badge_catalog b ON b.badge_key=ub.badge_key WHERE ub.user_id=$1 AND ub.badge_key=ANY($2::text[]) ORDER BY ub.awarded_at",[user.rows[0].id,selected]),
  pool.query("SELECT a.id,a.name,a.description,a.version,a.icon_data,(SELECT count(*)::int FROM community_app_installs i WHERE i.app_id=a.id) AS installs FROM community_apps a WHERE a.creator_id=$1 ORDER BY a.updated_at DESC LIMIT 50",[user.rows[0].id]),
  own.share_activity===false?Promise.resolve({rows:[]}):pool.query("SELECT p.id,p.caption,p.created_at,m.resource_type,m.secure_url FROM video_posts p JOIN media_assets m ON m.id=p.media_id WHERE p.user_id=$1 ORDER BY p.created_at DESC LIMIT 30",[user.rows[0].id])
 ]);
 res.json({username:user.rows[0].username,profile:{displayName:own.display_name||username,bio:own.bio||"",avatarUrl:own.avatar_url||"",bannerUrl:own.banner_url||""},badges:badges.rows,apps:apps.rows,posts:posts.rows});
 }catch(e){console.error("public profile",e.message);res.status(500).json({error:"Could not load this Aether profile."});}});

app.get("/api/badges/catalog",auth,async(req,res)=>{try{
 if(isAetherAdmin(req.user.username))await awardBadge(req.user.sub,"admin");
 const [catalog,owned]=await Promise.all([
  pool.query("SELECT badge_key,name,description,icon,rarity FROM badge_catalog ORDER BY CASE rarity WHEN 'legendary' THEN 1 WHEN 'epic' THEN 2 WHEN 'rare' THEN 3 ELSE 4 END,name"),
  pool.query("SELECT badge_key,awarded_at FROM user_badges WHERE user_id=$1",[req.user.sub])
 ]);
 res.json({catalog:catalog.rows,earned:owned.rows,isAdmin:isAetherAdmin(req.user.username)});
 }catch(e){console.error("badge catalog",e.message);res.status(500).json({error:"Could not load badges."});}});
app.post("/api/admin/badges/grant",auth,adminOnly,async(req,res)=>{try{
 const username=String(req.body.username||"").trim().toLowerCase(),badgeKey=String(req.body.badgeKey||"").trim();
 const [u,b]=await Promise.all([pool.query("SELECT id,username FROM users WHERE username=$1",[username]),pool.query("SELECT badge_key FROM badge_catalog WHERE badge_key=$1",[badgeKey])]);
 if(!u.rows[0])return res.status(404).json({error:"Aether user not found."});
 if(!b.rows[0])return res.status(404).json({error:"Badge not found."});
 const granted=await awardBadge(u.rows[0].id,badgeKey,req.user.sub);
 res.json({ok:true,granted,username,badgeKey});
 }catch(e){console.error("badge grant",e.message);res.status(500).json({error:"Could not award badge."});}});
app.delete("/api/admin/badges/:username/:badgeKey",auth,adminOnly,async(req,res)=>{try{
 const u=await pool.query("SELECT id FROM users WHERE username=$1",[String(req.params.username).toLowerCase()]);
 if(!u.rows[0])return res.status(404).json({error:"Aether user not found."});
 const q=await pool.query("DELETE FROM user_badges WHERE user_id=$1 AND badge_key=$2 RETURNING id",[u.rows[0].id,req.params.badgeKey]);
 if(q.rowCount)await pool.query("INSERT INTO badge_audit(target_user_id,actor_user_id,badge_key,action) VALUES($1,$2,$3,'revoke')",[u.rows[0].id,req.user.sub,req.params.badgeKey]);
 res.json({ok:true,revoked:!!q.rowCount});
 }catch(e){console.error("badge revoke",e.message);res.status(500).json({error:"Could not revoke badge."});}});

async function notifyUser(userId,kind,title,body="",link=""){await pool.query("INSERT INTO user_notifications(user_id,kind,title,body,link) VALUES($1,$2,$3,$4,$5)",[userId,kind,title,body,link]);}
app.get("/api/connect/friends",auth,async(req,res)=>{try{const q=await pool.query("SELECT f.id,f.status,f.created_at,CASE WHEN f.requester_id=$1 THEN u2.username ELSE u1.username END AS username,(f.requester_id=$1) AS outgoing FROM friendships f JOIN users u1 ON u1.id=f.requester_id JOIN users u2 ON u2.id=f.recipient_id WHERE f.requester_id=$1 OR f.recipient_id=$1 ORDER BY f.status,f.created_at DESC",[req.user.sub]);res.json({friends:q.rows});}catch(e){console.error(e.message);res.status(500).json({error:"Could not load connections."});}});
app.post("/api/connect/friends",auth,async(req,res)=>{try{const username=String(req.body.username||"").trim().toLowerCase();if(!validUsername(username))return res.status(400).json({error:"Enter a valid Aether username."});const u=await pool.query("SELECT id FROM users WHERE username=$1",[username]);if(!u.rows[0])return res.status(404).json({error:"Aether user not found."});if(u.rows[0].id===req.user.sub)return res.status(400).json({error:"You cannot add yourself."});const target=u.rows[0].id;const blocked=await pool.query("SELECT 1 FROM user_blocks WHERE (blocker_id=$1 AND blocked_id=$2) OR (blocker_id=$2 AND blocked_id=$1)",[req.user.sub,target]);if(blocked.rowCount)return res.status(403).json({error:"One account has blocked the other."});const pref=await pool.query("SELECT allow_friend_requests FROM user_profiles WHERE user_id=$1",[target]);if(pref.rows[0]?.allow_friend_requests===false)return res.status(403).json({error:"This user is not accepting requests."});const old=await pool.query("SELECT id,status,requester_id FROM friendships WHERE (requester_id=$1 AND recipient_id=$2) OR (requester_id=$2 AND recipient_id=$1)",[req.user.sub,target]);if(old.rows[0]){if(old.rows[0].status==="accepted")return res.status(409).json({error:"Already connected."});if(old.rows[0].requester_id===target){await pool.query("UPDATE friendships SET status='accepted',updated_at=now() WHERE id=$1",[old.rows[0].id]);await notifyUser(target,"friend","Friend request accepted",req.user.username+" accepted your request.","connect");return res.json({ok:true,accepted:true});}return res.status(409).json({error:"A request is already pending."});}await pool.query("INSERT INTO friendships(requester_id,recipient_id) VALUES($1,$2)",[req.user.sub,target]);await notifyUser(target,"friend","New friend request",req.user.username+" sent you a friend request.","connect");res.status(201).json({ok:true});}catch(e){console.error(e.message);res.status(500).json({error:"Friend request could not be sent."});}});
app.post("/api/connect/friends/:username/accept",auth,async(req,res)=>{try{const q=await pool.query("UPDATE friendships f SET status='accepted',updated_at=now() FROM users u WHERE f.requester_id=u.id AND u.username=$1 AND f.recipient_id=$2 AND f.status='pending' RETURNING f.requester_id",[String(req.params.username).toLowerCase(),req.user.sub]);if(!q.rowCount)return res.status(404).json({error:"Pending request not found."});await notifyUser(q.rows[0].requester_id,"friend","Friend request accepted",req.user.username+" accepted your request.","connect");res.json({ok:true});}catch(e){console.error(e.message);res.status(500).json({error:"Could not accept request."});}});
app.delete("/api/connect/friends/:username",auth,async(req,res)=>{try{await pool.query("DELETE FROM friendships f USING users u WHERE ((f.requester_id=$1 AND f.recipient_id=u.id) OR (f.recipient_id=$1 AND f.requester_id=u.id)) AND u.username=$2",[req.user.sub,String(req.params.username).toLowerCase()]);res.json({ok:true});}catch(e){console.error(e.message);res.status(500).json({error:"Could not remove connection."});}});
app.get("/api/notifications",auth,async(req,res)=>{try{const q=await pool.query("SELECT id,kind,title,body,link,is_read,created_at FROM user_notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100",[req.user.sub]);res.json({notifications:q.rows,unread:q.rows.filter(n=>!n.is_read).length});}catch(e){console.error(e.message);res.status(500).json({error:"Could not load notifications."});}});
app.post("/api/notifications/read",auth,async(req,res)=>{try{const ids=Array.isArray(req.body.ids)?req.body.ids.filter(x=>typeof x==="string").slice(0,100):[];if(ids.length)await pool.query("UPDATE user_notifications SET is_read=true WHERE user_id=$1 AND id=ANY($2::uuid[])",[req.user.sub,ids]);else await pool.query("UPDATE user_notifications SET is_read=true WHERE user_id=$1",[req.user.sub]);res.json({ok:true});}catch(e){console.error(e.message);res.status(500).json({error:"Could not update notifications."});}});
app.get("/api/shield/blocks",auth,async(req,res)=>{try{const q=await pool.query("SELECT u.username,b.created_at FROM user_blocks b JOIN users u ON u.id=b.blocked_id WHERE b.blocker_id=$1 ORDER BY b.created_at DESC",[req.user.sub]);res.json({blocks:q.rows});}catch(e){console.error(e.message);res.status(500).json({error:"Could not load blocks."});}});
app.post("/api/shield/blocks",auth,async(req,res)=>{try{const username=String(req.body.username||"").trim().toLowerCase(),u=await pool.query("SELECT id FROM users WHERE username=$1",[username]);if(!u.rows[0])return res.status(404).json({error:"Aether user not found."});if(u.rows[0].id===req.user.sub)return res.status(400).json({error:"You cannot block yourself."});await pool.query("INSERT INTO user_blocks(blocker_id,blocked_id) VALUES($1,$2) ON CONFLICT DO NOTHING",[req.user.sub,u.rows[0].id]);await pool.query("DELETE FROM friendships WHERE (requester_id=$1 AND recipient_id=$2) OR (requester_id=$2 AND recipient_id=$1)",[req.user.sub,u.rows[0].id]);res.json({ok:true});}catch(e){console.error(e.message);res.status(500).json({error:"Could not block account."});}});
app.delete("/api/shield/blocks/:username",auth,async(req,res)=>{try{await pool.query("DELETE FROM user_blocks b USING users u WHERE b.blocked_id=u.id AND b.blocker_id=$1 AND u.username=$2",[req.user.sub,String(req.params.username).toLowerCase()]);res.json({ok:true});}catch(e){console.error(e.message);res.status(500).json({error:"Could not unblock account."});}});
app.post("/api/shield/reports",auth,async(req,res)=>{try{const username=String(req.body.username||"").trim().toLowerCase(),reason=String(req.body.reason||""),details=String(req.body.details||"").trim().slice(0,1000),allowed=["Harassment","Spam","Impersonation","Inappropriate content","Other"];if(!allowed.includes(reason))return res.status(400).json({error:"Choose a report reason."});const u=await pool.query("SELECT id FROM users WHERE username=$1",[username]);if(!u.rows[0])return res.status(404).json({error:"Aether user not found."});if(u.rows[0].id===req.user.sub)return res.status(400).json({error:"You cannot report yourself."});await pool.query("INSERT INTO user_reports(reporter_id,reported_id,reason,details) VALUES($1,$2,$3,$4)",[req.user.sub,u.rows[0].id,reason,details]);res.status(201).json({ok:true});}catch(e){console.error(e.message);res.status(500).json({error:"Could not submit report."});}});
app.get("/api/admin/reports",auth,adminOnly,async(_req,res)=>{try{const q=await pool.query("SELECT r.id,r.reason,r.details,r.status,r.created_at,a.username AS reporter,t.username AS reported FROM user_reports r JOIN users a ON a.id=r.reporter_id JOIN users t ON t.id=r.reported_id ORDER BY CASE r.status WHEN 'open' THEN 0 WHEN 'reviewing' THEN 1 ELSE 2 END,r.created_at DESC LIMIT 200");res.json({reports:q.rows});}catch(e){console.error(e.message);res.status(500).json({error:"Could not load reports."});}});
app.patch("/api/admin/reports/:id",auth,adminOnly,async(req,res)=>{try{const status=["open","reviewing","closed"].includes(req.body.status)?req.body.status:"open";const q=await pool.query("UPDATE user_reports SET status=$1,reviewed_at=CASE WHEN $1='closed' THEN now() ELSE NULL END,reviewed_by=$2 WHERE id=$3 RETURNING id",[status,req.user.sub,req.params.id]);if(!q.rowCount)return res.status(404).json({error:"Report not found."});res.json({ok:true});}catch(e){console.error(e.message);res.status(500).json({error:"Could not update report."});}});

app.get("/api/market/apps",auth,async(req,res)=>{try{
 const q=await pool.query("SELECT a.id,a.name,a.description,a.version,a.icon_data,a.created_at,a.updated_at,u.username AS creator,(a.creator_id=$1) AS mine,(SELECT count(*)::int FROM community_app_installs i WHERE i.app_id=a.id) AS installs FROM community_apps a JOIN users u ON u.id=a.creator_id ORDER BY a.updated_at DESC LIMIT 100",[req.user.sub]);
 res.json({apps:q.rows});
 }catch(e){console.error("market list",e.message);res.status(500).json({error:"Could not load the App Market."});}});
app.post("/api/market/apps",auth,async(req,res)=>{try{
 const p=req.body||{},name=String(p.name||"").trim().slice(0,48),description=String(p.description||"").trim().slice(0,240),version=String(p.version||"1.0.0").trim().slice(0,24),html=String(p.html||""),icon=String(p.iconData||""),id=String(p.id||"");
 if(!name||!html.trim())return res.status(400).json({error:"Add an app name and an HTML file."});
 if(html.length>420000)return res.status(413).json({error:"HTML apps must be 420 KB or smaller."});
 if(icon){if(!/^data:image\/(png|jpeg|webp|gif);base64,/i.test(icon))return res.status(400).json({error:"App icons must be uploaded PNG, JPG, WEBP, or GIF images."});const encoded=icon.slice(icon.indexOf(",")+1);if(Buffer.from(encoded,"base64").length>500000)return res.status(413).json({error:"App icons must be 500 KB or smaller."});}
 let q;
 if(id){
  q=await pool.query("UPDATE community_apps SET name=$1,description=$2,version=$3,icon_data=$4,html=$5,updated_at=now() WHERE id=$6 AND creator_id=$7 RETURNING id,name,version",[name,description,version,icon,id,req.user.sub]);
  if(!q.rows[0])return res.status(404).json({error:"Your app listing was not found."});
 }else{
  q=await pool.query("INSERT INTO community_apps(creator_id,name,description,version,icon_data,html) VALUES($1,$2,$3,$4,$5,$6) RETURNING id,name,version",[req.user.sub,name,description,version,icon,html]);
  await awardBadge(req.user.sub,"creator");
 }
 res.status(201).json({app:q.rows[0]});
 }catch(e){console.error("market publish",e.message);res.status(500).json({error:"Could not publish this app."});}});
app.get("/api/market/apps/:id",auth,async(req,res)=>{try{
 const q=await pool.query("SELECT a.id,a.name,a.description,a.version,a.icon_data,a.html,a.creator_id,u.username AS creator FROM community_apps a JOIN users u ON u.id=a.creator_id WHERE a.id=$1",[req.params.id]);
 if(!q.rows[0])return res.status(404).json({error:"App not found."});
 res.json({app:q.rows[0]});
 }catch(e){console.error("market app",e.message);res.status(500).json({error:"Could not load this app."});}});
app.get("/api/market/apps/:id/view",auth,async(req,res)=>{try{
 const q=await pool.query("SELECT html FROM community_apps WHERE id=$1",[req.params.id]);
 if(!q.rows[0])return res.status(404).send("App not found.");
 res.set("Content-Security-Policy","default-src 'none'; script-src 'unsafe-inline' blob: https://cdn.jsdelivr.net; style-src 'unsafe-inline' https:; img-src data: blob: https:; font-src data: https:; media-src data: blob: https:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'self'");
 res.type("html").send(q.rows[0].html);
 }catch(e){console.error("market app view",e.message);res.status(500).send("Could not open this app.");}});
app.post("/api/market/apps/:id/install",auth,async(req,res)=>{try{
 const exists=await pool.query("SELECT id FROM community_apps WHERE id=$1",[req.params.id]);
 if(!exists.rows[0])return res.status(404).json({error:"App not found."});
 await pool.query("INSERT INTO community_app_installs(user_id,app_id) VALUES($1,$2) ON CONFLICT DO NOTHING",[req.user.sub,req.params.id]);
 res.json({ok:true});
 }catch(e){console.error("market install",e.message);res.status(500).json({error:"Could not install this app."});}});
app.get("/api/market/installed",auth,async(req,res)=>{try{
 const q=await pool.query("SELECT a.id,a.name,a.description,a.version,a.icon_data,u.username AS creator FROM community_app_installs i JOIN community_apps a ON a.id=i.app_id JOIN users u ON u.id=a.creator_id WHERE i.user_id=$1 ORDER BY i.installed_at DESC",[req.user.sub]);
 res.json({apps:q.rows});
 }catch(e){console.error("installed apps",e.message);res.status(500).json({error:"Could not load installed apps."});}});
app.delete("/api/market/installed/:id",auth,async(req,res)=>{try{
 await pool.query("DELETE FROM community_app_installs WHERE user_id=$1 AND app_id=$2",[req.user.sub,req.params.id]);
 res.json({ok:true});
 }catch(e){console.error("app uninstall",e.message);res.status(500).json({error:"Could not uninstall this app."});}});

app.get("/robots.txt",(_req,res)=>{res.type("text/plain").send("User-agent: *\nAllow: /\n\nSitemap: https://aether-os-y41r.onrender.com/sitemap.xml\n");});
app.use(express.static(path.resolve(__dirname,".."),{index:"index.html",dotfiles:"deny"}));
app.get("*",(req,res)=>{if(req.path.startsWith("/api/"))return res.status(404).json({error:"API route not found."});res.sendFile(path.resolve(__dirname,"..","index.html"));});
async function start(){
 try{
  const schema=fs.readFileSync(path.join(__dirname,"schema.sql"),"utf8");
  await pool.query(schema);
  app.listen(PORT,"0.0.0.0",()=>console.log("Aether OS API and database ready on "+PORT));
 }catch(err){console.error("Aether OS startup/database migration failed:",err.message);process.exit(1);}
}
start();
