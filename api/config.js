// Gives the page the two public connection values from Vercel's settings.
export default function handler(req,res){
  const url=(process.env.SUPABASE_URL||'').trim().replace(/\/+$/,''),key=(process.env.SUPABASE_PUBLISHABLE_KEY||'').trim();
  let role='';try{role=JSON.parse(Buffer.from(key.split('.')[1]||'','base64url').toString()).role||''}catch{}
  res.setHeader('Cache-Control','no-store');
  // a secret key would give every visitor full control, so it is never sent out
  if(key.startsWith('sb_secret_')||role==='service_role')return res.status(500).json({error:'secret'});
  if(!/^https:\/\//.test(url)||!key)return res.status(200).json({});
  res.status(200).json({url,key})}
