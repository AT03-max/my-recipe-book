// Opens a recipe page for a signed-in editor and returns the recipe found in it.
import {lookup} from 'node:dns/promises';
import {isIP} from 'node:net';
import {fromHtml} from '../public/parse.js';
const base=()=>(process.env.SUPABASE_URL||'').trim().replace(/\/+$/,''),key=()=>(process.env.SUPABASE_PUBLISHABLE_KEY||'').trim();
// only public internet addresses, never the host's own network
export function isPublic(ip){
  if(isIP(ip)===4){const[a,b,c]=ip.split('.').map(Number);return!(a===0||a===10||a===127||a>=224||(a===100&&b>=64&&b<128)||(a===169&&b===254)||(a===172&&b>=16&&b<32)||(a===192&&b===168)||(a===192&&b===0&&(c===0||c===2))||(a===198&&(b===18||b===19||(b===51&&c===100)))||(a===203&&b===0&&c===113))}
  if(isIP(ip)===6)return/^[23]/i.test(ip)&&!/^(?:2001:0?db8|2002|2001:0{0,4}:)/i.test(ip);
  return false}
async function safe(u){const x=new URL(u);if(!/^https?:$/.test(x.protocol)||x.username||x.password||(x.port&&!['80','443'].includes(x.port)))throw Error('bad');const h=x.hostname.replace(/^\[|\]$/g,'');
  const ips=isIP(h)?[h]:(await lookup(h,{all:true})).map(a=>a.address);if(!ips.length||!ips.every(isPublic))throw Error('bad');return x}
async function page(u){for(let i=0;i<5;i++){const x=await safe(u),r=await fetch(x,{redirect:'manual',signal:AbortSignal.timeout(9000),headers:{'user-agent':'Mozilla/5.0 (compatible; PersonalRecipeBook/1.0)',accept:'text/html','accept-language':'en,fr;q=0.8'}});
    if(r.status>=300&&r.status<400&&r.headers.get('location')){await r.body?.cancel();u=new URL(r.headers.get('location'),x).href;continue}
    if(!r.ok){await r.body?.cancel();throw Error('blocked')}
    if(!/html/i.test(r.headers.get('content-type')||''))throw Error('none');
    const parts=[];let n=0;for await(const c of r.body){n+=c.length;if(n>5e6)break;parts.push(c)}
    const buf=Buffer.concat(parts),cs=(r.headers.get('content-type').match(/charset=["']?([\w-]+)/i)||[])[1]||'utf-8';try{return new TextDecoder(cs).decode(buf)}catch{return buf.toString('utf8')}}
  throw Error('blocked')}
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST')return res.status(405).json({error:'method'});
  const auth=String(req.headers.authorization||'');if(!/^Bearer \S+$/.test(auth))return res.status(401).json({error:'signin'});
  try{const r=await fetch(base()+'/rest/v1/rpc/is_editor',{method:'POST',headers:{apikey:key(),authorization:auth,'content-type':'application/json'},body:'{}'});if(!r.ok||await r.json()!==true)return res.status(403).json({error:'signin'})}catch{return res.status(502).json({error:'offline'})}
  const url=String(req.body?.url||'').slice(0,2000);
  try{const recipes=fromHtml(await page(url),url).slice(0,8);res.status(200).json(recipes.length?{recipes}:{error:'none'})}
  catch(e){res.status(200).json({error:['bad','none'].includes(e.message)?e.message:'blocked'})}}
