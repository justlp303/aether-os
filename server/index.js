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
  defaultSrc:["'self'"],scriptSrc:["'self'","https://cdn.jsdelivr.net"],styleSrc:["'self'","'unsafe-inline'"],imgSrc:["'self'","data:","blob:","https://res.cloudinary.com"],mediaSrc:["'self'","https://res.cloudinary.com"],frameSrc:["'self'","https://aetherai32.netlify.app"],connectSrc:["'self'","https://api.cloudinary.com"],objectSrc:["'none'"],baseUri:["'self'"],frameAncestors:["'self'"]
}}}));
app.use(express.json({limit:"256kb"}));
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
  setSession(res,rows[0]);res.status(201).json({user:{id:rows[0].id,username:rows[0].username,mailAddress:rows[0].username+".aether.mail",isAdmin:["justlp303","justlp566"].includes(rows[0].username)}});
 }catch(e){if(e.code==="23505")return res.status(409).json({error:"That username is already taken."});console.error("signup",e.message);res.status(500).json({error:"Account could not be created."});}
});
app.post("/api/auth/signin",authLimiter,async(req,res)=>{
 try{const username=String(req.body.username||"").trim().toLowerCase(),password=req.body.password||"";
  const {rows}=await pool.query("SELECT id,username,password_hash FROM users WHERE username=$1",[username]);
  if(!rows[0]||!(await bcrypt.compare(password,rows[0].password_hash)))return res.status(401).json({error:"Username or password is incorrect."});
  setSession(res,rows[0]);res.json({user:{id:rows[0].id,username:rows[0].username,mailAddress:rows[0].username+".aether.mail",isAdmin:["justlp303","justlp566"].includes(rows[0].username)}});
 }catch(e){console.error("signin",e.message);res.status(500).json({error:"Sign in failed."});}
});
app.get("/api/auth/me",auth,(req,res)=>res.json({user:{id:req.user.sub,username:req.user.username,mailAddress:req.user.username+".aether.mail",isAdmin:["justlp303","justlp566"].includes(req.user.username)}}));
app.post("/api/auth/signout",(_req,res)=>{res.clearCookie("aether_session",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/"});res.json({ok:true});});
const allowedKeys=new Set(["notes","tasks","settings"]);
app.get("/api/state/:key",auth,async(req,res)=>{if(!allowedKeys.has(req.params.key))return res.status(400).json({error:"Unknown state key."});try{const q=await pool.query("SELECT data,updated_at FROM app_state WHERE user_id=$1 AND state_key=$2",[req.user.sub,req.params.key]);res.json(q.rows[0]||{data:null});}catch(e){console.error(e.message);res.status(500).json({error:"Could not load saved data."});}});
app.put("/api/state/:key",auth,async(req,res)=>{if(!allowedKeys.has(req.params.key))return res.status(400).json({error:"Unknown state key."});try{const data=req.body.data;if(JSON.stringify(data??null).length>180000)return res.status(413).json({error:"Data is too large."});await pool.query("INSERT INTO app_state(user_id,state_key,data) VALUES($1,$2,$3) ON CONFLICT(user_id,state_key) DO UPDATE SET data=EXCLUDED.data,updated_at=now()",[req.user.sub,req.params.key,JSON.stringify(data??null)]);res.json({ok:true});}catch(e){console.error(e.message);res.status(500).json({error:"Could not save data."});}});
app.get("/api/mail",auth,async(req,res)=>{try{const q=await pool.query("SELECT m.id,m.subject,m.body,m.created_at,u.username AS sender, r.username AS recipient FROM mail_messages m JOIN users u ON u.id=m.sender_id JOIN users r ON r.id=m.recipient_id WHERE m.sender_id=$1 OR m.recipient_id=$1 ORDER BY m.created_at DESC LIMIT 100",[req.user.sub]);res.json({messages:q.rows});}catch(e){console.error(e.message);res.status(500).json({error:"Could not load mailbox."});}});
app.post("/api/mail",auth,async(req,res)=>{try{const to=String(req.body.to||"").trim().toLowerCase().replace(/\.aether\.mail$/,""),subject=String(req.body.subject||"").slice(0,160),body=String(req.body.body||"").slice(0,10000);if(!validUsername(to)||!body.trim())return res.status(400).json({error:"Enter a valid Aether username and message."});const r=await pool.query("SELECT id FROM users WHERE username=$1",[to]);if(!r.rows[0])return res.status(404).json({error:"Aether Mail recipient not found."});await pool.query("INSERT INTO mail_messages(sender_id,recipient_id,subject,body) VALUES($1,$2,$3,$4)",[req.user.sub,r.rows[0].id,subject,body]);res.status(201).json({ok:true});}catch(e){console.error(e.message);res.status(500).json({error:"Message could not be sent."});}});

const crypto=require("crypto");
const CLOUDINARY={cloud_name:process.env.CLOUDINARY_CLOUD_NAME,api_key:process.env.CLOUDINARY_API_KEY,api_secret:process.env.CLOUDINARY_API_SECRET};
function cloudReady(){return !!(CLOUDINARY.cloud_name&&CLOUDINARY.api_key&&CLOUDINARY.api_secret);}
function cloudSignature(params){const base=Object.keys(params).sort().map(k=>k+"="+params[k]).join("&");return crypto.createHash("sha1").update(base+CLOUDINARY.api_secret).digest("hex");}
app.get("/api/media",auth,async(req,res)=>{try{const q=await pool.query("SELECT id,resource_type,secure_url,format,bytes,width,height,duration,original_filename,created_at,caption FROM media_assets WHERE user_id=$1 ORDER BY created_at DESC LIMIT 300",[req.user.sub]);res.json({assets:q.rows});}catch(e){console.error("media list",e.message);res.status(500).json({error:"Could not load your cloud files."});}});
app.post("/api/media/signature",auth,async(req,res)=>{if(!cloudReady())return res.status(503).json({error:"Cloudinary is not configured on the server."});const resourceType=req.body.resourceType;if(!["image","video","raw"].includes(resourceType))return res.status(400).json({error:"Unsupported file type."});const timestamp=Math.floor(Date.now()/1000),folder="aether-os/"+req.user.sub;const params={folder,timestamp};res.json({cloudName:CLOUDINARY.cloud_name,apiKey:CLOUDINARY.api_key,resourceType,timestamp,folder,signature:cloudSignature(params)});});
app.post("/api/media",auth,async(req,res)=>{if(!cloudReady())return res.status(503).json({error:"Cloudinary is not configured."});try{const a=req.body||{};if(!a.public_id||!a.version||!a.signature||!["image","video","raw"].includes(a.resource_type))return res.status(400).json({error:"Upload details are incomplete."});const expected=cloudSignature({public_id:String(a.public_id),version:String(a.version)});if(!crypto.timingSafeEqual(Buffer.from(expected),Buffer.from(String(a.signature))))return res.status(403).json({error:"Cloudinary upload signature could not be verified."});if(!String(a.public_id).startsWith("aether-os/"+req.user.sub+"/"))return res.status(403).json({error:"This upload does not belong to your account."});const values=[req.user.sub,a.asset_id||null,a.public_id,a.resource_type,a.secure_url||"",a.format||"",Number(a.bytes)||0,Number(a.width)||null,Number(a.height)||null,Number(a.duration)||null,String(a.original_filename||"").slice(0,255),String(a.caption||"").slice(0,500)];const q=await pool.query("INSERT INTO media_assets(user_id,asset_id,public_id,resource_type,secure_url,format,bytes,width,height,duration,original_filename,caption) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT(public_id) DO UPDATE SET secure_url=EXCLUDED.secure_url,bytes=EXCLUDED.bytes,caption=EXCLUDED.caption RETURNING id,resource_type,secure_url,format,bytes,width,height,duration,original_filename,created_at,caption",values);res.status(201).json({asset:q.rows[0]});}catch(e){console.error("media save",e.message);res.status(500).json({error:"Upload finished but its file record could not be saved."});}});
app.delete("/api/media/:id",auth,async(req,res)=>{if(!cloudReady())return res.status(503).json({error:"Cloudinary is not configured."});try{const q=await pool.query("SELECT id,public_id,resource_type FROM media_assets WHERE id=$1 AND user_id=$2",[req.params.id,req.user.sub]);if(!q.rows[0])return res.status(404).json({error:"File not found."});const a=q.rows[0],timestamp=Math.floor(Date.now()/1000),params={public_id:a.public_id,timestamp};const signature=cloudSignature(params);const body=new URLSearchParams({public_id:a.public_id,timestamp:String(timestamp),api_key:CLOUDINARY.api_key,signature});const response=await fetch("https://api.cloudinary.com/v1_1/"+CLOUDINARY.cloud_name+"/"+a.resource_type+"/destroy",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body});const result=await response.json();if(!response.ok||result.result!=="ok"&&result.result!=="not found")return res.status(502).json({error:"Cloudinary could not delete this file."});await pool.query("DELETE FROM media_assets WHERE id=$1 AND user_id=$2",[a.id,req.user.sub]);res.json({ok:true});}catch(e){console.error("media delete",e.message);res.status(500).json({error:"Could not delete file."});}});
app.post("/api/video/posts",auth,async(req,res)=>{try{const assetId=String(req.body.assetId||""),caption=String(req.body.caption||"").slice(0,1000);const q=await pool.query("SELECT id,resource_type FROM media_assets WHERE id=$1 AND user_id=$2",[assetId,req.user.sub]);if(!q.rows[0]||!["video","image"].includes(q.rows[0].resource_type))return res.status(400).json({error:"Choose an uploaded image or video first."});const p=await pool.query("INSERT INTO video_posts(user_id,media_id,caption) VALUES($1,$2,$3) RETURNING id,caption,created_at",[req.user.sub,assetId,caption]);res.status(201).json({post:p.rows[0]});}catch(e){console.error("video post",e.message);res.status(500).json({error:"Could not publish this post."});}});
app.get("/api/video/posts",auth,async(req,res)=>{try{const q=await pool.query("SELECT p.id,p.caption,p.created_at,m.id AS media_id,m.resource_type,m.secure_url,m.format,m.width,m.height,m.duration,m.original_filename,u.username FROM video_posts p JOIN media_assets m ON m.id=p.media_id JOIN users u ON u.id=p.user_id ORDER BY p.created_at DESC LIMIT 100");res.json({posts:q.rows});}catch(e){console.error("video feed",e.message);res.status(500).json({error:"Could not load Aether Video."});}});


const adminOnly=(req,res,next)=>{if(!["justlp303","justlp566"].includes(req.user.username))return res.status(403).json({error:"Admin access only."});next();};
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
app.get("/api/chat/users",auth,async(req,res)=>{try{const q=await pool.query("SELECT id,username FROM users WHERE id<>$1 ORDER BY username",[req.user.sub]);res.json({users:q.rows});}catch(e){console.error("chat users",e.message);res.status(500).json({error:"Could not load Aether users."});}});
app.get("/api/chat/:username",auth,async(req,res)=>{try{const u=await pool.query("SELECT id FROM users WHERE username=$1",[String(req.params.username).toLowerCase()]);if(!u.rows[0])return res.status(404).json({error:"Aether user not found."});const q=await pool.query("SELECT id,body,image_url,created_at,sender_id=$1 AS mine FROM chat_messages WHERE (sender_id=$1 AND recipient_id=$2) OR (sender_id=$2 AND recipient_id=$1) ORDER BY created_at ASC LIMIT 300",[req.user.sub,u.rows[0].id]);res.json({messages:q.rows});}catch(e){console.error("chat history",e.message);res.status(500).json({error:"Could not load this conversation."});}});
app.post("/api/chat/:username",auth,async(req,res)=>{try{const body=String(req.body.body||"").trim(),imageAssetId=String(req.body.imageAssetId||"");if(body.length>2000||(!body&&!imageAssetId))return res.status(400).json({error:"Write a message or attach an image. Text is limited to 2,000 characters."});const u=await pool.query("SELECT id FROM users WHERE username=$1",[String(req.params.username).toLowerCase()]);if(!u.rows[0])return res.status(404).json({error:"Aether user not found."});if(u.rows[0].id===req.user.sub)return res.status(400).json({error:"You cannot message yourself."});let imageUrl=null;if(imageAssetId){const asset=await pool.query("SELECT secure_url FROM media_assets WHERE id=$1 AND user_id=$2 AND resource_type='image'",[imageAssetId,req.user.sub]);if(!asset.rows[0])return res.status(403).json({error:"That image is not in your uploaded files."});imageUrl=asset.rows[0].secure_url;}const q=await pool.query("INSERT INTO chat_messages(sender_id,recipient_id,body,image_url) VALUES($1,$2,$3,$4) RETURNING id,body,image_url,created_at",[req.user.sub,u.rows[0].id,body,imageUrl]);res.status(201).json({message:q.rows[0]});}catch(e){console.error("chat send",e.message);res.status(500).json({error:"Message could not be sent."});}});
/* Lightweight shared plaza presence, refreshed by signed-in clients. */
app.post("/api/hub/presence",auth,async(req,res)=>{try{const x=Number(req.body.x),z=Number(req.body.z),displayName=String(req.body.displayName||"Player").replace(/[<>]/g,"").slice(0,18)||"Player";if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>100||Math.abs(z)>100)return res.status(400).json({error:"Invalid player position."});await pool.query("INSERT INTO hub_presence(user_id,x,z,display_name,updated_at) VALUES($1,$2,$3,$4,now()) ON CONFLICT(user_id) DO UPDATE SET x=EXCLUDED.x,z=EXCLUDED.z,display_name=EXCLUDED.display_name,updated_at=now()",[req.user.sub,x,z,displayName]);res.json({ok:true});}catch(e){console.error("hub presence",e.message);res.status(500).json({error:"Could not update hub presence."});}});
app.get("/api/hub/presence",auth,async(req,res)=>{try{await pool.query("DELETE FROM hub_presence WHERE updated_at<now()-interval '30 seconds'");const q=await pool.query("SELECT u.username,h.x,h.z,h.display_name FROM hub_presence h JOIN users u ON u.id=h.user_id WHERE h.updated_at>now()-interval '15 seconds' ORDER BY h.updated_at DESC LIMIT 40");res.json({you:req.user.username,players:q.rows});}catch(e){console.error("hub list",e.message);res.status(500).json({error:"Could not load hub players."});}});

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
