// Turns recipe text, or a recipe web page, into the fields the book uses. No AI, no cost: plain rules.
const ENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',deg:'°',frac12:'½',frac14:'¼',frac34:'¾',eacute:'é',egrave:'è',ecirc:'ê',agrave:'à',acirc:'â',ccedil:'ç',ocirc:'ô',icirc:'î',ucirc:'û',ugrave:'ù',oelig:'œ',rsquo:"'",lsquo:"'",ldquo:'"',rdquo:'"',ndash:'–',mdash:', ',hellip:'…',times:'×'};
const ent=s=>s.replace(/&#x([0-9a-f]{1,6});/gi,(_,h)=>cp(parseInt(h,16))).replace(/&#(\d{1,7});/g,(_,d)=>cp(+d)).replace(/&([a-z]+\d*);/gi,(m,n)=>ENT[n]??ENT[n.toLowerCase()]??m);
const cp=n=>{try{return String.fromCodePoint(n)}catch{return''}};
export const plain=s=>ent(ent(String(s??'')).replace(/<br\s*\/?>|<\/(?:p|li|div|h\d)>/gi,'\n').replace(/<[^>]+>/g,' ')).replace(/[ \t\u00a0]+/g,' ').replace(/ *\n */g,'\n').trim();
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').toLowerCase();
const FR='½¼¾⅓⅔⅛⅜⅝⅞',NUM=`(?:\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d+\\s?[${FR}]|[${FR}]|\\d+(?:[.,]\\d+)?)`;
const UNIT='(?:kg|mg|g|gr|grams?|grammes?|ml|cl|dl|l|litres?|liters?|oz|ounces?|lbs?|pounds?|cups?|tbsps?|tsps?|tablespoons?|teaspoons?|sticks?|pinch(?:es)?|cloves?|handfuls?|cuill[eè]res? [àa] (?:soupe|caf[eé])|c\\. ?[àa] ?[sc]\\.?|pinc[eé]es?|gousses?|sachets?)';
const QTY=new RegExp(`^(?:about |approx\\.? |environ |~)?(?:${NUM}|(?:an?|une?|one|two|three|four|half|deux|trois|quelques) (?:small |large |good |petite? |bonne )?(?:pinch|handful|few|little|clove|splash|drizzle|knob|dash|bunch|cup|teaspoon|tablespoon|pinc[eé]e|poign[eé]e|filet|noix|gousse|peu|sachet))`,'i');
const H={
  ing:/^(?:the )?(?:ingredients?|ingr[eé]dients?|what you(?:'|’)?ll need|you will need|shopping list)(?: list)?\b.{0,30}$/i,
  step:/^(?:methods?|directions?|instructions?|preparation|pr[eé]paration|steps|[eé]tapes|proc[eé]d[eé]|procedure|how to make(?: it)?|r[eé]alisation|recette|la recette)(?: steps)?\s*:?$/i,
  note:/^(?:(?:recipe |cook'?s |chef'?s )?(?:notes?|tips?)|storage|astuces?|conseils?|remarques?|conservation)\s*:?$/i,
  end:/^(?:nutrition(?:al)?(?: facts| information)?|valeurs nutritionnelles|comments?|commentaires|reviews?|related recipes|you may also like|did you make this.*|leave a comment)\b.{0,20}$/i};
const JUNK=/^(?:\d+x(?:\s+\d+x)*|deselect all|select all|cook mode.*|prevent your screen.*|us customary.*|metric|print(?: recipe)?|imprimer|save(?: recipe)?|pin(?: recipe)?|share|partager|rate this recipe|jump to (?:recipe|video)|advertisement|publicit[eé]|follow|suivre|like|reply|see more|voir plus|[\d:]{4,5}|\W+)$/i;
export const minutes=v=>{const s=String(v??'');let m=s.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:[\d.]+S)?)?$/i);if(m)return(+(m[1]||0)*1440+ +(m[2]||0)*60+ +(m[3]||0))||null;
  m=s.match(/(\d+(?:[.,]\d+)?)\s*(?:hours?|hrs?|heures?|h)\s*(?:and|et)?\s*(\d+)?/i);if(m&&/\d\s*h/i.test(s))return Math.round(parseFloat(m[1].replace(',','.'))*60+ +(m[2]||0));
  m=s.match(/(\d+)(?:\s*(?:-|–|to|à)\s*\d+)?\s*(?:minutes?|mins?|mn|')/i);return m?+m[1]:null};
const CAT=[['drink',/\b(drinks?|cocktails?|smoothies?|juice|lemonade|latte|punch|mojito|boissons?|jus|limonade|chocolat chaud|hot chocolate|milkshake|iced tea)\b/],['soup',/\b(soups?|soupes?|veloute|chowder|bisque|gazpacho|ramen|pho|broth|bouillon|minestrone|potage)\b/],['breakfast',/\b(breakfast|brunch|granola|porridge|overnight oats|pancakes?|waffles?|gaufres?|french toast|pain perdu|omelette?|petit[- ]dejeuner)\b/],['sauce',/\b(sauces?|dips?|pesto|mayonnaise|vinaigrette|dressing|chutney|jam|confiture|hummus|houmous|guacamole|spice mix|marinade|condiments?)\b(?! (?:chicken|pasta|cake))/],['dessert',/\b(desserts?|cakes?|gateaux?|cookies?|biscuits?|brownies?|cheesecake|tiramisu|ice cream|glace|mousse|puddings?|cupcakes?|muffins?|tarte? (?:tatin|aux|au (?:citron|chocolat)|a la)|fondant|macarons?|crumble|cobbler|pies?|custard|creme brulee|panna cotta|truffles?|madeleines?|crepes?|fudge|meringue)\b/],['baking',/\b(breads?|pains?|focaccia|brioche|buns?|rolls|bagels?|scones?|sourdough|baguette|pizza dough|pate a|croissants?|baking)\b/],['side',/\b(salads?|salades?|slaw|side dish(?:es)?|sides?|accompagnements?|gratin dauphinois|mashed|puree|roasted? (?:vegetables|potatoes|carrots)|fries|frites)\b/],['starter',/\b(starters?|appeti[sz]ers?|snacks?|entrees?|aperitifs?|tapas|bruschetta|canapes?|spring rolls|samosas?|gougeres?)\b/],['main',/\b(mains?|main course|dinner|lunch|plats?|plat principal)\b/]];
export const guess=(title,extra='')=>{for(const t of[title,extra]){const f=fold(String(t));if(f)for(const[c,x]of CAT)if(x.test(f))return c}return'main'};
// "Mix the dry ingredients. Set aside for later." becomes "Mix the dry ingredients | Set aside for later."
export const tidy=s=>{if(s[0]==='#'||s.includes('|')||s.length<70)return s;const m=s.match(/^(.{8,58}?)[.:!]\s+(?=\S)([\s\S]+)$/);return m&&!/\d$/.test(m[1])?`${m[1]} | ${m[2]}`:s};
const sentences=s=>s.length<260?[s]:s.split(/(?<=[a-zà-ÿ)°C][.!])\s+(?=[A-ZÀ-Þ])/).map(x=>x.trim()).filter(Boolean);
const yieldOf=v=>{const s=plain(Array.isArray(v)?v.map(String).sort((a,b)=>b.length-a.length)[0]:v);const m=s.match(/(\d+(?:[.,]\d+)?)\s*(?:(?:-|–|to|à)\s*\d+)?\s*(.*)$/);return m?{servings:parseFloat(m[1].replace(',','.')),unit:m[2].replace(/[()]/g,'').trim().slice(0,40)||'servings'}:{servings:null,unit:''}};

/* ---- recipe web pages: most sites describe the recipe in a standard block for search engines ---- */
const typed=(o,t)=>[].concat(o?.['@type']||[]).some(x=>String(x).toLowerCase().replace(/^.*\//,'')===t);
function find(o,out,d=0){if(!o||typeof o!=='object'||d>12)return out;if(Array.isArray(o)){o.forEach(x=>find(x,out,d+1));return out}if(typed(o,'recipe'))out.push(o);else for(const k in o)find(o[k],out,d+1);return out}
function stepsOf(v,out=[]){if(v==null)return out;if(typeof v==='string'){out.push(...plain(v).split('\n').map(x=>x.replace(/^(?:step\s*)?\d{1,2}\s*[.):]\s*/i,'').trim()).filter(Boolean));return out}
  if(Array.isArray(v)){v.forEach(x=>stepsOf(x,out));return out}
  if(typed(v,'howtosection')||(v.itemListElement&&!v.text)){const n=plain(v.name).replace(/:$/,'');if(n)out.push('# '+n);stepsOf(v.itemListElement,out);return out}
  const t=plain(v.text||v.name||v.description).replace(/\n/g,' '),n=plain(v.name).replace(/[.:]$/,'');if(t)out.push(n&&n.length<58&&!t.startsWith(n.slice(0,20))&&!/^step \d/i.test(n)?`${n} | ${t}`:t);return out}
export function fromHtml(html,url=''){
  const found=[];for(const m of String(html).matchAll(/<script[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)){const t=m[1].replace(/^\s*(?:<!--|\/\/<!\[CDATA\[)|(?:-->|\/\/\]\]>)\s*$/g,'').trim();try{find(JSON.parse(t),found)}catch{try{find(JSON.parse(t.replace(/[\u0000-\u001f]+/g,' ')),found)}catch{}}}
  const seen=new Set;return found.map(o=>{const ing=[].concat(o.recipeIngredient||o.ingredients||[]).map(x=>plain(x).replace(/\n/g,' ')).filter(Boolean);let st=stepsOf(o.recipeInstructions);if(st.length===1)st=sentences(st[0]);
    const title=plain(o.name).replace(/\n/g,' '),kw=[o.recipeCategory,o.keywords].flat().map(plain).join(' ');
    return{title,category:guess(title,kw),...yieldOf(o.recipeYield??o.yield??''),prep:minutes(o.prepTime),cook:minutes(o.cookTime),ingredients:ing,steps:st.map(tidy),notes:'',source:url,unsure:[]}}).filter(r=>{const k=fold(r.title);return(r.ingredients.length||r.steps.length)&&!seen.has(k)&&seen.add(k)})}

/* ---- pasted text, and text read from screenshots ---- */
const META=[
  [/^(?:prep(?:aration)?(?: time)?|temps de pr[eé]paration|pr[eé]paration|active time)\s*:?\s*(?=.*\d)(.{1,30})$/i,(r,v)=>{const m=minutes(v);if(m==null)return false;r.prep??=m}],
  [/^(?:cook(?:ing)?(?: time)?|bak(?:e|ing) time|temps de cuisson|cuisson)\s*:?\s*(?=.*\d)(.{1,30})$/i,(r,v)=>{const m=minutes(v);if(m==null)return false;r.cook??=m}],
  [/^(?:total(?: time)?|temps total|rest(?:ing)? time|chill(?:ing)? time|cool(?:ing)? time|repos)\s*:?\s*(?=.*\d)(.{1,30})$/i,(r,v,l)=>{if(minutes(v)==null)return false;if(!/^t(?:otal|emps total)/i.test(l))r.notes.push(l)}],
  [/^(?:serves|servings?|yields?|makes|portions?|rendement|nombre de personnes)\s*:?\s*((?:about |environ )?\d.{0,40})$/i,(r,v)=>{if(r.servings)return;Object.assign(r,yieldOf(v))}],
  [/^(?:pour\s+)?(\d+(?:\s*(?:-|–|to|à)\s*\d+)?\s*(?:servings?|people|persons?|personnes?|pers\.?|portions?|parts))$/i,(r,v)=>{if(r.servings)return;Object.assign(r,yieldOf(v))}]];
const sub=l=>l.length<50&&!QTY.test(l)&&(/:$/.test(l)||/^(?:for (?:the|a)|pour (?:la|le|les|l['’])) ?[^.]+$/i.test(l));
export function parseText(text,{scan=false}={}){
  const t=String(text).replace(/\r/g,'').trim(),j=fromAnswer(t);if(j)return j;
  const raw=t.split('\n').map(l=>l.replace(/[\u200b\ufeff]/g,'').replace(/\s+/g,' ').trim());
  const head=l=>l.length<60?Object.keys(H).find(k=>H[k].test(l.replace(/^[#*\s]+|[*\s]+$/g,''))):null;
  const any=raw.some(l=>['ing','step'].includes(head(l))),numbered=raw.filter(l=>/^(?:(?:step|[eé]tape)\s*)?\d{1,2}\s*[.):]\s+\D/i.test(l)).length>1;
  const r={title:'',servings:null,unit:'',prep:null,cook:null,ingredients:[],steps:[],notes:[],unsure:[]};let at='top',gap=true,fresh=true;
  for(let l of raw){
    if(!l){gap=true;continue}
    if(JUNK.test(l)&&!/^\d+$/.test(l)){continue}
    const h=head(l);if(h){if(h==='end'&&(r.steps.length||r.ingredients.length)){at='end';continue}if(h!=='end'){at=h;gap=true;continue}}
    if(at==='end')continue;
    const bullet=/^(?:[-–•*▢□☐◻·○●✓]|\[\s?\])\s*/.test(l);l=l.replace(/^(?:[-–•*▢□☐◻·○●✓]|\[\s?\])\s*/,'');if(!l)continue;
    if(at!=='step'&&at!=='note'){const m=META.find(([x,f])=>{const k=l.match(x);return k&&f(r,k[1],l)!==false});if(m){gap=false;continue}}
    if(!r.title&&at==='top'&&!QTY.test(l)){r.title=l.replace(/^#+\s*/,'').slice(0,160);gap=false;continue}
    const mark=l.match(/^(?:(?:step|[eé]tape)\s*)?\d{1,2}\s*[.):]\s+(?=\D)|^(?:step|[eé]tape)\s*\d{1,2}\s*[.:]?\s*/i);
    if(/^\d{1,2}$/.test(l)){if(at==='step'){fresh=true}continue}
    let to=at;if(at==='top'){if(any)continue;to=mark?'step':QTY.test(l)?'ing':r.ingredients.length&&(l.length>45||r.steps.length)?'step':r.ingredients.length||sub(l)?'ing':'skip'}
    if(to==='skip')continue;
    if(to==='note'){r.notes.push(l);continue}
    if(to==='ing'){const last=r.ingredients.at(-1);if(sub(l)||/^#/.test(l))r.ingredients.push('# '+l.replace(/^#+\s*/,'').replace(/:$/,''));else if(scan&&last&&!gap&&!bullet&&!QTY.test(l)&&(/[,(]$/.test(last)||(last.split('(').length>last.split(')').length)||/^[a-zà-ÿ]/.test(l)&&last.length>28))r.ingredients[r.ingredients.length-1]+=' '+l;else r.ingredients.push(l);gap=false;continue}
    if(mark){l=l.slice(mark[0].length).trim();if(!l){fresh=true;gap=false;continue}}
    const last=r.steps.at(-1);
    if(!mark&&!fresh&&sub(l)&&l.length<45||/^#/.test(l)||(sub(l)&&/:$/.test(l)&&!mark))r.steps.push('# '+l.replace(/^#+\s*/,'').replace(/:$/,''));
    else if(last&&last[0]!=='#'&&!mark&&!fresh&&!bullet&&(numbered&&!gap||!gap&&!/[.!?:)]$/.test(last)||/^[a-zà-ÿ]/.test(l)&&!/[.!?]$/.test(last)))r.steps[r.steps.length-1]+=' '+l;
    else r.steps.push(l);
    gap=false;fresh=false}
  if(r.steps.length===1)r.steps=sentences(r.steps[0]);
  if(!r.ingredients.length&&!r.steps.length)return[];
  if(!r.title){r.title='Untitled recipe';r.unsure.push('No name was found. Type one below.')}
  if(!r.ingredients.length)r.unsure.push('No ingredients were found.');if(!r.steps.length)r.unsure.push('No method was found.');
  if(scan)r.unsure.push('This was read from a picture. Check the amounts, fractions especially.');
  r.steps=r.steps.map(tidy);r.notes=r.notes.join('\n');r.source=(t.match(/https?:\/\/[^\s<>"]+/)||[''])[0];r.category=guess(r.title);return[r]}
// an answer copied back from an AI chat
function fromAnswer(t){const i=t.search(/[[{]\s*[\[{"]/);if(i<0||!/"(?:title|ingredients)"/.test(t))return null;const e=Math.max(t.lastIndexOf(']'),t.lastIndexOf('}'));for(const s of[t.slice(i,e+1),t.slice(i,e+1).replace(/[“”]/g,'"')])try{const v=JSON.parse(s),a=(Array.isArray(v)?v:v.recipes||[v]).filter(x=>x&&typeof x==='object'&&(x.title||x.ingredients));if(a.length)return a}catch{}return null}

/* ---- ingredients the method uses that are not in the list ---- */
const LIST=['milk','egg','butter','flour','sugar','salt','pepper','honey','yeast','baking powder','baking soda','cocoa','chocolate','vanilla','cinnamon','nutmeg','ginger','garlic','onion','shallot','tomato','potato','carrot','celery','mushroom','spinach','zucchini','courgette','aubergine','eggplant','cucumber','avocado','lemon','lime','orange','apple','banana','strawberry','raspberry','blueberry','coconut','almond','walnut','pecan','hazelnut','pistachio','peanut','raisin','oat','rice','pasta','noodle','breadcrumb','cheese','parmesan','mozzarella','feta','ricotta','mascarpone','yogurt','yoghurt','sour cream','heavy cream','double cream','whipping cream','buttermilk','oil','vinegar','soy sauce','mustard','mayonnaise','wine','beer','rum','stout','broth','chicken','beef','pork','bacon','salmon','tuna','shrimp','prawn','tofu','lentil','chickpea','basil','parsley','cilantro','coriander','thyme','rosemary','oregano','mint','dill','cumin','paprika','turmeric','cornstarch','cornflour','gelatin','maple syrup','lait','oeuf','beurre','farine','sucre','sel','poivre','miel','levure','cacao','chocolat','vanille','cannelle','muscade','gingembre','ail','oignon','echalote','tomate','carotte','champignon','epinard','citron','noix de coco','amande','noisette','riz','fromage','yaourt','creme fraiche','huile','vinaigre','moutarde','vin blanc','vin rouge','bouillon','poulet','boeuf','porc','lardon','jambon','saumon','thon','crevette','lentille','pois chiche','persil','coriandre','thym','romarin','maizena'];
const SAME=[['cocoa','cacao','chocolate','chocolat'],['lemon','citron'],['cilantro','coriander'],['yogurt','yoghurt'],['zucchini','courgette'],['aubergine','eggplant'],['shrimp','prawn'],['cornstarch','cornflour','maizena'],['cheese','parmesan','mozzarella','feta','ricotta','mascarpone','cheddar','gruyere'],['fromage','parmesan','mozzarella','feta','gruyere','emmental'],['onion','shallot'],['wine','vin'],['pasta','spaghetti','penne','linguine','macaroni','rigatoni']];
const rx=w=>new RegExp(`(?<![\\p{L}])${w.endsWith('y')&&!/ey$/.test(w)?w.slice(0,-1)+'(?:y|ies)':w+'(?:e?s|x)?'}(?![\\p{L}])`,'u');
export function missing(ings,steps){
  const listed=fold(ings.filter(x=>x[0]!=='#').join('\n')),heads=ings.filter(x=>x[0]==='#').map(x=>x.replace(/^#+\s*/,'')),out=[];
  const has=w=>rx(w).test(listed)||listed.includes(w)||SAME.some(g=>g[0]===w||g.includes(w)?g.some(x=>x!==w&&listed.includes(x)):false);
  for(const w of LIST){if(has(w)||out.some(o=>o.w.includes(w)))continue;let sec='';
    for(const s of steps){if(s[0]==='#'){sec=s.replace(/^#+\s*/,'');continue}
      const orig=s.replace(/[{}|]/g,' '),f=fold(orig),m=f.match(rx(w));if(!m||/\b(?:if you like|instead of|such as|like)\s+(?:\w+ )?$/.test(f.slice(0,m.index)))continue;
      const amt=f.slice(0,m.index).match(new RegExp(`((?:${NUM})(?:\\s*(?:-|–|to|a)\\s*${NUM})?\\s*${UNIT}?)\\s*(?:of |de |d['’])?$`,'i')),opt=/^[^.]{0,12}\b(?:if (?:needed|necessary)|si (?:besoin|necessaire))/.exec(f.slice(m.index+m[0].length));
      const name=m[0],line=(amt?amt[1].trim().replace(/(\d)([a-z])/i,'$1 $2')+' ':'')+name+(opt?/si /.test(opt[0])?', si besoin':', if needed':'');
      out.push({w,text:`The method uses ${name}, but it isn't in the ingredients${amt?'':', and no amount is given'}.`,fix:{field:'ingredients',section:heads.find(h=>fold(h)===fold(sec))||'',line}});break}}
  return out.slice(0,12).map(({w,...x})=>x)}
