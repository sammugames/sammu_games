'use strict';
const express = require('express');
module.exports = function mountSammuSupabase(app) {
  const router = express.Router();
  router.use(express.json({ limit: '32kb' }));
  const url = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const anon = process.env.SUPABASE_ANON_KEY || '';
  const ready = () => !!(url && anon);
  async function request(path, token, options={}) {
    if (!ready()) { const e=new Error('Supabase is not configured');e.status=503;throw e; }
    if (!token) { const e=new Error('Sign in is required');e.status=401;throw e; }
    const res=await fetch(url+'/rest/v1/'+path,{method:options.method||'GET',headers:{apikey:anon,Authorization:'Bearer '+token,'Content-Type':'application/json',Prefer:options.prefer||'return=representation'},body:options.body?JSON.stringify(options.body):undefined});
    const raw=await res.text();let data=null;try{data=raw?JSON.parse(raw):null;}catch{}
    if(!res.ok){const e=new Error(data?.message||'Supabase request failed');e.status=res.status;throw e;}
    return data;
  }
  router.post('/auth/anonymous',async(req,res)=>{try{if(!ready())return res.status(503).json({ok:false,error:'Supabase is not configured'});const response=await fetch(url+'/auth/v1/signup',{method:'POST',headers:{apikey:anon,Authorization:'Bearer '+anon,'Content-Type':'application/json'},body:JSON.stringify({data:{provider:'sammu-games'}})});const raw=await response.text();let data=null;try{data=raw?JSON.parse(raw):null;}catch{}if(!response.ok)return res.status(response.status).json({ok:false,error:data?.msg||data?.message||'Anonymous sign-in failed. Enable Anonymous Sign-Ins in Supabase Auth.'});res.json({ok:true,access_token:data?.access_token||null,user:data?.user||null});}catch(e){res.status(500).json({ok:false,error:e.message});}});
  router.get('/status',(req,res)=>res.json({configured:ready(),provider:'supabase'}));
  router.get('/profile',async(req,res)=>{try{const rows=await request('profiles?select=id,username,avatar,created_at&limit=1',req.get('authorization')?.replace(/^Bearer\s+/i,''));res.json({ok:true,profile:rows?.[0]||null});}catch(e){res.status(e.status||500).json({ok:false,error:e.message});}});
  router.post('/profile',async(req,res)=>{try{const token=req.get('authorization')?.replace(/^Bearer\s+/i,'');const username=String(req.body?.username||'').trim().slice(0,20);const avatar=String(req.body?.avatar||'🥷').slice(0,500);if(!/^[\p{L}\p{N}_ -]{3,20}$/u.test(username))return res.status(400).json({ok:false,error:'Username must be 3–20 letters, numbers, spaces or underscores.'});const rows=await request('profiles?on_conflict=id',token,{method:'POST',prefer:'resolution=merge-duplicates,return=representation',body:{username,avatar}});res.json({ok:true,profile:rows?.[0]||null});}catch(e){res.status(e.status||500).json({ok:false,error:e.message});}});
  router.get('/messages',async(req,res)=>{try{const room=encodeURIComponent(String(req.query.room||'global').slice(0,80));const rows=await request('messages?select=id,room_id,username,body,created_at&room_id=eq.'+room+'&order=created_at.desc&limit=50',req.get('authorization')?.replace(/^Bearer\s+/i,''));res.json({ok:true,messages:(rows||[]).reverse()});}catch(e){res.status(e.status||500).json({ok:false,error:e.message});}});
  router.post('/messages',async(req,res)=>{try{const token=req.get('authorization')?.replace(/^Bearer\s+/i,'');const room_id=String(req.body?.room_id||'global').slice(0,80);const username=String(req.body?.username||'Player').slice(0,20);const body=String(req.body?.body||'').trim().slice(0,1200);if(!body)return res.status(400).json({ok:false,error:'Message cannot be empty.'});const rows=await request('messages',token,{method:'POST',body:{room_id,username,body}});res.status(201).json({ok:true,message:rows?.[0]||null});}catch(e){res.status(e.status||500).json({ok:false,error:e.message});}});
  app.use('/api/sammu',router);
};