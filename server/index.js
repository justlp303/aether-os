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
  defaultSrc:["'self'"],scriptSrc:["'self'","https://cdn.jsdelivr.net"],styleSrc:["'self'","'unsafe-inline'"],imgSrc:["'self'","data:","blob:"],frameSrc:["'self'","https://aetherai32.netlify.app"],connectSrc:["'self'"],objectSrc:["'none'"],baseUri:["'self'"],frameAncestors:["'self'"]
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
  setSession(res,rows[0]);res.status(201).json({user:{id:rows[0].id,username:rows[0].username,mailAddress:rows[0].username+".aether.mail"}});
 }catch(e){if(e.code==="23505")return res.status(409).json({error:"That username is already taken."});console.error("signup",e.message);res.status(500).json({error:"Account could not be created."});}
});
app.post("/api/auth/signin",authLimiter,async(req,res)=>{
 try{const username=String(req.body.username||"").trim().toLowerCase(),password=req.body.password||"";
  const {rows}=await pool.query("SELECT id,username,password_hash FROM users WHERE username=$1",[username]);
  if(!rows[0]||!(await bcrypt.compare(password,rows[0].password_hash)))return res.status(401).json({error:"Username or password is incorrect."});
  setSession(res,rows[0]);res.json({user:{id:rows[0].id,username:rows[0].username,mailAddress:rows[0].username+".aether.mail"}});
 }catch(e){console.error("signin",e.message);res.status(500).json({error:"Sign in failed."});}
});
app.get("/api/auth/me",auth,(req,res)=>res.json({user:{id:req.user.sub,username:req.user.username,mailAddress:req.user.username+".aether.mail"}}));
app.post("/api/auth/signout",(_req,res)=>{res.clearCookie("aether_session",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/"});res.json({ok:true});});
const allowedKeys=new Set(["notes","tasks","settings"]);
app.get("/api/state/:key",auth,async(req,res)=>{if(!allowedKeys.has(req.params.key))return res.status(400).json({error:"Unknown state key."});try{const q=await pool.query("SELECT data,updated_at FROM app_state WHERE user_id=$1 AND state_key=$2",[req.user.sub,req.params.key]);res.json(q.rows[0]||{data:null});}catch(e){console.error(e.message);res.status(500).json({error:"Could not load saved data."});}});
app.put("/api/state/:key",auth,async(req,res)=>{if(!allowedKeys.has(req.params.key))return res.status(400).json({error:"Unknown state key."});try{const data=req.body.data;if(JSON.stringify(data??null).length>180000)return res.status(413).json({error:"Data is too large."});await pool.query("INSERT INTO app_state(user_id,state_key,data) VALUES($1,$2,$3) ON CONFLICT(user_id,state_key) DO UPDATE SET data=EXCLUDED.data,updated_at=now()",[req.user.sub,req.params.key,JSON.stringify(data??null)]);res.json({ok:true});}catch(e){console.error(e.message);res.status(500).json({error:"Could not save data."});}});
app.get("/api/mail",auth,async(req,res)=>{try{const q=await pool.query("SELECT m.id,m.subject,m.body,m.created_at,u.username AS sender, r.username AS recipient FROM mail_messages m JOIN users u ON u.id=m.sender_id JOIN users r ON r.id=m.recipient_id WHERE m.sender_id=$1 OR m.recipient_id=$1 ORDER BY m.created_at DESC LIMIT 100",[req.user.sub]);res.json({messages:q.rows});}catch(e){console.error(e.message);res.status(500).json({error:"Could not load mailbox."});}});
app.post("/api/mail",auth,async(req,res)=>{try{const to=String(req.body.to||"").trim().toLowerCase().replace(/\.aether\.mail$/,""),subject=String(req.body.subject||"").slice(0,160),body=String(req.body.body||"").slice(0,10000);if(!validUsername(to)||!body.trim())return res.status(400).json({error:"Enter a valid Aether username and message."});const r=await pool.query("SELECT id FROM users WHERE username=$1",[to]);if(!r.rows[0])return res.status(404).json({error:"Aether Mail recipient not found."});await pool.query("INSERT INTO mail_messages(sender_id,recipient_id,subject,body) VALUES($1,$2,$3,$4)",[req.user.sub,r.rows[0].id,subject,body]);res.status(201).json({ok:true});}catch(e){console.error(e.message);res.status(500).json({error:"Message could not be sent."});}});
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
