// Runs once a day (see vercel.json) so that the free database keeps seeing some activity.
export default async function handler(req,res){
  try{const r=await fetch(`${(process.env.SUPABASE_URL||'').trim().replace(/\/+$/,'')}/rest/v1/recipes?select=id&limit=1`,{headers:{apikey:(process.env.SUPABASE_PUBLISHABLE_KEY||'').trim()}});res.status(r.ok?200:502).json({ok:r.ok})}
  catch{res.status(502).json({ok:false})}}
