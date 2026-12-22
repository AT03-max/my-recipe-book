// Connects the page to the database: recipes, pictures, sign-in and each person's favourites.
const rnd=()=>crypto.randomUUID().replace(/-/g,'');
export async function connect(onChange){
  let c={};try{const r=await fetch('/api/config');c=await r.json()}catch{}
  if(c.error==='secret')return{problem:'secret'};if(!c.url||!c.key)return{problem:'setup'};
  const sb=window.supabase.createClient(c.url,c.key),ok=r=>{if(r.error)throw r.error;return r.data};
  const me={user:null,editor:false,favs:new Set};
  async function who(user){me.user=user||null;me.editor=false;me.favs=new Set;if(!user)return;
    const[e,f]=await Promise.all([sb.rpc('is_editor'),sb.from('favourites').select('recipe_id')]);me.editor=e.data===true;me.favs=new Set((f.data||[]).map(x=>x.recipe_id))}
  await who((await sb.auth.getSession()).data.session?.user);
  // work is moved out of the callback, because the library holds a lock while it runs
  sb.auth.onAuthStateChange((ev,s)=>{if((s?.user?.id||null)!==(me.user?.id||null))setTimeout(async()=>{await who(s?.user);onChange()},0)});
  return{me,
    async list(){const out=[];for(let i=0;;i+=500){const d=ok(await sb.from('recipes').select('id,data').order('id').range(i,i+499));out.push(...d);if(d.length<500)return out}},
    async save(id,data){const d=ok(await sb.from('recipes').upsert({id,data,updated_at:new Date().toISOString()}).select('id'));if(!d.length)throw{code:'42501'}},
    async remove(id){ok(await sb.from('recipes').delete().eq('id',id))},
    async favourite(id,on){ok(on?await sb.from('favourites').upsert({user_id:me.user.id,recipe_id:id}):await sb.from('favourites').delete().eq('recipe_id',id).eq('user_id',me.user.id));on?me.favs.add(id):me.favs.delete(id)},
    async upload(blob,bucket){const p=rnd()+'.jpg';ok(await sb.storage.from(bucket).upload(p,blob,{contentType:'image/jpeg',cacheControl:'31536000'}));return bucket+'/'+p},
    async discard(id){const[b,...p]=id.split('/');if(b==='photos'||b==='originals')await sb.storage.from(b).remove([p.join('/')])},
    url:id=>/^photos\/[\w-]+\.jpg$/.test(id)?sb.storage.from('photos').getPublicUrl(id.slice(7)).data.publicUrl:/^\/photos\/[\w-]+\.jpg$/.test(id)?id:'',
    async originals(ids){const p=ids.filter(x=>x.startsWith('originals/')).map(x=>x.slice(10));return p.length?ok(await sb.storage.from('originals').createSignedUrls(p,3600)).map(x=>x.signedUrl).filter(Boolean):[]},
    async signIn(email,password){ok(await sb.auth.signInWithPassword({email,password}))},
    async signOut(){await sb.auth.signOut({scope:'local'})},
    async password(password){ok(await sb.auth.updateUser({password}))},
    async page(url,signal){const t=(await sb.auth.getSession()).data.session?.access_token;const r=await fetch('/api/import',{method:'POST',signal,headers:{'content-type':'application/json',authorization:'Bearer '+t},body:JSON.stringify({url})});return r.json()}}}
