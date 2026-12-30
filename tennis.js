/* Tennis Mixer page, also used by Padel Mixer sign-up and order of play (window.MIXER_SPORT="padel"). Uses the same Supabase project and admin login as Padel Mixer. */
const D_WEEK={header:"Tennis Mixer🎾\n🕘9-11am, Date\n📍Sakolpan, 4 Courts\n💲200/Pax",map:"https://maps.app.goo.gl/pkRVnGR4M1SgYVtn8",max:20,
rules:"Please cancel before 6pm Wednesday. Late cancellations will need to pay the full amount unless a replacement is found.",
pay:"200 THB per person. Scan with any banking app, then send your slip below.",
courts:4,rounds:4,courtNames:"1,2,3,4",times:["9:10 - 9:30","9:35 - 10:00","10:05 - 10:30","10:35 - 11:00"],roster:[],plan:null,
format:"🎾 MATCH FORMAT & RULES 🎾\n⏰ Arrival: 8:45am.\n\n* 5-minute warm-up.\n* 4 rounds, first to 4 games.\n* 3rd deuce → Golden Point.\n* At 3–3 → 5-point tiebreak.\n* If you finish early, keep playing until all courts finish.\n* 2 new balls provided per court."};
const PADEL=window.MIXER_SPORT==="padel",SPORT=PADEL?"padel":"tennis",SYNCKEY=PADEL?"sheet_sync_padel":"sheet_sync",BRAND=PADEL?"Padel Mixer":"Tennis Mixer";
const DBKIND={week:PADEL?"padel":"week",mini:"mini"}; // each sport has its own sign-up list
if(PADEL)Object.assign(D_WEEK,{header:"Padel Mixer🎾\n🕘Time, Date\n📍Location, Courts\n💲Price/Pax",map:"",max:12,rules:"Please cancel before the deadline. Late cancellations will need to pay the full amount unless a replacement is found.",pay:"Scan with any banking app, then send your slip below.",
courts:3,courtNames:"3,6,7",times:["","","",""],format:"🎾 MATCH FORMAT & RULES 🎾\n\n* Warm-up: 5 minutes only.\n* 4 rounds with different partners.\n* First to 6 games.\n* 3rd deuce → Golden Point.\n* At 5–5 → 7-point tie-break."});
const D_MINI={names:Array(16).fill(""),courts:{},
format:"🎾 MATCH FORMAT & RULES 🎾\n⏰ Arrival: 8:45am.\n\n* Draw your player number via the Roulette App and keep it throughout the session.\n* 5-minute warm-up.\n* 4 rounds with different partners, first to 4 games.\n* 3rd deuce → Golden Point.\n* At 3–3 → 5-point tiebreak.\n\nROUNDS 1–3 | Individual Points\nCollect individual points based on games won. Players will be ranked by total points after Round 3. Tie-break matches will be recorded as 4–3.\n\nROUND 4 | Championship Playoff 🔥\n* Central Court: #1 + #4 🆚 #2 + #3\n* Court: Ranked #5–#8\n* Court: Ranked #9–#12\n* Court: Ranked #13–#16\n\nMake those first 3 rounds count — Top 4 qualify for the Championship Playoff!\n\n🏆 WINNING TEAM REWARD\nWaived Entry Fee + Prize 🎁\n\nMix. Match. Play. 🎾"};
/* 16 numbers, 3 rounds: nobody meets the same player twice. Listed in court order 1-4. */
const COURTS=[1,2,3,4];
const R=[[[[1,2],[3,4]],[[5,6],[7,8]],[[9,10],[11,12]],[[13,14],[15,16]]],
[[[1,5],[9,13]],[[2,6],[10,14]],[[4,8],[12,16]],[[3,7],[11,15]]],
[[[2,7],[12,13]],[[4,5],[10,15]],[[1,6],[11,16]],[[3,8],[9,14]]]];
const CFG=window.PADEL_CONFIG||{};
const sb=window.supabase&&CFG.SUPABASE_URL?window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY):null;
const $=id=>document.getElementById(id),iso=()=>new Date().toISOString(),clone=x=>JSON.parse(JSON.stringify(x));
let org=false,tab="sign",sub="play",conn="wait",lastT=0,boot=false,setup=false,toastT;
let ev={week:null,mini:null},hist=null,ro=null,signs=[],scores={},pdb=[],sync=null,tokens={};
let dirty={},seq={week:0,mini:0},timers={},touched={},ui={edit:{},arm:"",name:"",newMini:"",msg:"",busy:false,food:{want:"",meal:"",drink:"",note:""},menuText:null,sel:null,slipFor:"",slipBusy:false};
try{tokens=JSON.parse(localStorage.getItem("tennis-signups")||"{}")}catch(e){}
const W=()=>ev.week&&ev.week.data,M=()=>(ro||ev.mini||{data:D_MINI}).data;
const ed=()=>org&&!ro&&!!ev.mini;
const low=s=>String(s||"").trim().replace(/\s+/g," ").toLowerCase();
const num=v=>(v===""||v==null||isNaN(+v))?null:+v;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Math.round(+v)||a));
function h(t,a,c){const e=document.createElement(t);for(const k in(a||{})){const v=a[k];if(v==null||v===false)continue;if(k==="class")e.className=v;else if(k.startsWith("on"))e[k]=v;else if(k==="value"&&t!=="option")e.value=v;else e.setAttribute(k,v===true?"":v)}
[].concat(c==null?[]:c).forEach(x=>{if(x!=null&&x!==false)e.append(x&&x.nodeType?x:document.createTextNode(x))});return e}
function flash(m){let t=$("toast");if(!t){t=h("div",{id:"toast",class:"toast",role:"status"});document.body.append(t)}t.textContent=m;t.style.display="block";clearTimeout(toastT);toastT=setTimeout(()=>t.style.display="none",5000)}
const err=(p,e)=>flash(p+": "+(e.message||e));
/* two-tap confirmation */
function sure(key,label,again,fn,cls){return h("button",{class:cls||"btn",type:"button","aria-label":label==="✕"&&ui.arm!==key?"Remove":null,onclick:()=>{if(ui.arm!==key){ui.arm=key;render();return}ui.arm="";fn()}},ui.arm===key?again:label)}

/* ---------- data ---------- */
function put(kind,now){if(!ev[kind])return;dirty[kind]=(dirty[kind]||0)+1;seq[kind]++;clearTimeout(timers[kind]);const row=ev[kind];
timers[kind]=setTimeout(async()=>{const n=dirty[kind];const{error}=await sb.from("tennis_events").update({data:row.data,name:row.name,updated_at:iso()}).eq("id",row.id);
if(error)err("Save failed",error);if(dirty[kind]===n){dirty[kind]=0;seq[kind]++}},now?0:400)}
function saveScore(k){touched[k]=Date.now();clearTimeout(timers[k]);const id=ev.mini.id;timers[k]=setTimeout(async()=>{const a=scores[k]||[null,null];
const{error}=await sb.from("tennis_scores").upsert({event_id:id,match_key:k,a:a[0],b:a[1],updated_at:iso()},{onConflict:"event_id,match_key"});if(error)err("Save failed",error)},250)}
const fill=r=>(r.data=Object.assign(clone(r.kind==="mini"?D_MINI:D_WEEK),r.data||{}),r);
async function getScores(id){const{data,error}=await sb.from("tennis_scores").select("*").eq("event_id",id);if(error)throw error;const n={};let t=0;data.forEach(x=>{n[x.match_key]=[x.a,x.b];t=Math.max(t,Date.parse(x.updated_at)||0)});lastT=t;return n}
let loading=null,again=false;
function refresh(){if(!sb)return;if(loading){again=true;return loading}loading=load().finally(()=>{loading=null;if(again){again=false;refresh()}});return loading}
async function load(){const s0={...seq};try{
const{data,error}=await sb.from("tennis_events").select("*").eq("status","active");
if(error){if(/PGRST205|42P01/.test(error.code||"")){setup=true;conn="na";boot=true;render();return}throw error}
setup=false;
/* fetch everything first, then swap it in and redraw in one go, so an edit made meanwhile is never lost */
const got={};for(const k of["week","mini"]){const x=data.find(x=>x.kind===DBKIND[k]&&!(PADEL&&k==="mini"));got[k]=x?fill(x):null}
let list=[];if(got.week){const q=await sb.from("tennis_signups").select("*").eq("event_id",got.week.id).order("created_at",{ascending:true});if(q.error)throw q.error;list=q.data}
const sc=!ro&&got.mini?await getScores(got.mini.id):{};
for(const k of["week","mini"]){const x=got[k];if(!x){ev[k]=null;continue}if((!dirty[k]&&seq[k]===s0[k])||!ev[k]||ev[k].id!==x.id)ev[k]=x}
signs=list;
if(!ro){Object.keys(touched).forEach(k=>{if(Date.now()-touched[k]<2500&&scores[k])sc[k]=scores[k]});scores=sc}
if(conn==="off")conn="live";boot=true;render()}catch(e){conn="off";boot=true;render()}}
async function loadAdmin(){if(!org)return;const a=await sb.from("tennis_players").select("*").eq("sport",SPORT).order("name",{ascending:true});if(!a.error)pdb=a.data;
const b=await sb.from("tennis_secrets").select("*").eq("key",SYNCKEY);if(!b.error)sync=b.data[0]||null;render()}
async function startEvent(kind,name){const old=ev[kind],now=iso();let d=clone(kind==="week"?D_WEEK:D_MINI);
if(old){d=kind==="week"?Object.assign(clone(old.data),{roster:[],plan:null}):Object.assign(d,{format:old.data.format});
clearTimeout(timers[kind]);dirty[kind]=0;
const{error}=await sb.from("tennis_events").update({status:"archived",ended_at:now,updated_at:now,data:old.data,name:old.name}).eq("id",old.id);if(error)return err("Could not save the old one",error)}
const{error}=await sb.from("tennis_events").insert({kind:DBKIND[kind],name:name||(kind==="week"?BRAND:"Tennis Mixer Mini Tournament"),data:d});
if(error)return err("Could not start",error);
if(kind==="mini"){scores={};touched={};hist=null;sub="play"}ui.arm="";ui.newMini="";await refresh();flash(kind==="week"?"New week started. Now pick the new date at the top.":"New tournament started. The old one is in History.")}
async function loadHist(){const{data,error}=await sb.from("tennis_events").select("*").eq("kind","mini").eq("status","archived").order("ended_at",{ascending:false});if(error)return err("History",error);hist=data.map(fill);render()}

/* ---------- shared pieces ---------- */
function lines(text,map){const out=[];let ul=null;String(text||"").split("\n").forEach(l=>{const m=l.match(/^\s*[*•-]\s+(.*)/);
if(m){if(!ul)out.push(ul=h("ul"));ul.append(h("li",{},m[1]));return}ul=null;if(!l.trim())return;
if(map&&/📍/.test(l)&&/^https:\/\//.test(map))out.push(h("p",{},h("a",{href:map,target:"_blank",rel:"noopener"},l)));
else if(/^ROUND|MATCH FORMAT|WINNING TEAM/.test(l))out.push(h("h3",{},l));else out.push(h("p",{},l))});return out}
function editable(key,row,kind,cls,extra){const d=row.data,on=org&&!ro&&ui.edit[key];const b=org&&!ro&&h("button",{class:"sm ed",type:"button",style:cls.includes("hero")?"color:#fff":"",onclick:()=>{ui.edit[key]=!on;render()}},on?"Done":"Edit");
if(!on)return h("div",{class:cls},[b,...lines(key==="header"?withFood(withDay(d[key])):d[key],key==="header"&&d.map)]);
return h("div",{class:"card adm stack"},[b,h("p",{class:"note"},"Type freely. Everyone sees the change right away."),
h("textarea",{"data-k":"t-"+key,"aria-label":"Edit text",rows:key==="format"?14:5,value:d[key],oninput:e=>{d[key]=e.target.value;put(kind)}}),extra])}
function payCard(){const act=active(),none=!act.length,edit=org&&ui.edit.pay;
const file=h("input",{type:"file",accept:"image/*",id:"slip","aria-label":"Payment slip image"});
const words=editable("pay",ev.week,"week",edit?"card":"ptx");
return[h("h2",{},"Payment"),h("div",{class:"card pay"},[h("div",{class:"pg"},[
h("button",{class:"qb",type:"button","aria-label":"Show the payment QR code full size",onclick:bigQr},[h("img",{src:qrUrl(),alt:""}),h("span",{},"Tap to enlarge")]),
h("div",{},[!edit&&words,saveLink(),org&&h("button",{class:"sm",type:"button",onclick:pickQr},"Replace QR")])]),edit&&words,
h("div",{class:"slip stack"},[h("b",{},"Send your payment slip"),
h("select",{"data-k":"slipfor","aria-label":"Your name",value:"",disabled:none,onchange:e=>{ui.slipFor=e.target.value}},[h("option",{value:""},none?"Sign up first, then choose your name":"Choose your name"),...act.map(s=>h("option",{value:s.id,selected:ui.slipFor===s.id},s.name+(owes(s)!=null?" – "+thb(owes(s)):"")+(s.paid?" (paid)":s.slip_at?" (slip sent)":"")))]),
h("div",{class:"sr"},[file,h("button",{class:"btn",type:"button",disabled:ui.slipBusy||none,onclick:()=>sendSlip($("slip")||file)},ui.slipBusy?"Sending…":"Send slip")]),
h("p",{class:"note"},"Only the organizer can open your slip.")])])]}
const saveLink=()=>h("a",{class:"note",href:qrUrl(),download:"mixer-payment.jpg",target:W().qr?"_blank":null,rel:"noopener"},"Save the QR image");
function bigQr(){const d=h("dialog",{class:"dlg"}),x=()=>{d.close();d.remove()};d.append(h("img",{src:qrUrl(),alt:"PromptPay payment QR code",style:"display:block;margin:0 auto 10px;max-height:70vh"}),h("div",{class:"row",style:"align-items:center;justify-content:space-between"},[saveLink(),h("button",{class:"btn",type:"button",onclick:x},"Close")]));document.body.append(d);d.showModal()}
/* payment QR: the built-in picture, or the one the admin uploaded (admin-only storage) */
const qrUrl=()=>/^[0-9a-f-]{36}\.jpg$/.test(W().qr||"")?sb.storage.from("mixer-qr").getPublicUrl(W().qr).data.publicUrl:"tennis-payment.jpg";
function pickQr(){const i=h("input",{type:"file",accept:"image/*",style:"display:none",id:"qrfile"});const old=$("qrfile");if(old)old.remove();i.onchange=()=>{const f=i.files[0];i.remove();if(f)previewQr(f)};document.body.append(i);i.click()}
async function readQr(blob){ // returns the QR text, "" if unreadable, null if the reader could not load
if(!window.jsQR)await new Promise(ok=>{const x=h("script",{src:"https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js"});x.onload=x.onerror=ok;setTimeout(ok,8000);document.head.append(x)});
if(!window.jsQR)return null;const u=URL.createObjectURL(blob),im=new Image();try{await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=u});
for(const size of[900,600,1300]){const k=Math.min(1,size/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const x=c.getContext("2d");x.drawImage(im,0,0,c.width,c.height);const q=window.jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height);if(q&&q.data)return q.data}return""}catch(e){return""}finally{URL.revokeObjectURL(u)}}
async function previewQr(f){let b;try{b=await shrink(f,.92)}catch(e){return err("QR not changed",e)}
const u=URL.createObjectURL(b),other=PADEL?"Tennis Mixer":"Padel Mixer",d=h("dialog",{class:"dlg"}),close=()=>{d.close();d.remove();URL.revokeObjectURL(u)};
const msg=h("p",{class:"note",role:"status"},"Checking the QR code…"),both=h("input",{type:"checkbox",id:"qrboth",style:"width:22px;height:22px;margin:0;flex:none"});both.checked=true;
const go=h("button",{class:"btn",type:"button",disabled:true},"Use this QR");
d.append(h("h2",{},"Replace payment QR"),h("img",{src:u,alt:"New payment QR",style:"max-height:42vh;display:block;margin:0 auto"}),msg,
h("label",{class:"li",for:"qrboth",style:"flex-wrap:nowrap"},[both,h("span",{},"Also use it for "+other)]),h("div",{class:"row"},[go,h("button",{class:"btn x",type:"button",onclick:close},"Cancel")]));
document.body.append(d);d.showModal();
go.onclick=async()=>{go.disabled=true;msg.className="note";msg.textContent="Saving…";try{const name=uuid()+".jpg",up=await sb.storage.from("mixer-qr").upload(name,b,{contentType:"image/jpeg"});if(up.error)throw up.error;
const row=ev.week;clearTimeout(timers.week);const save=await sb.from("tennis_events").update({data:{...row.data,qr:name},updated_at:iso()}).eq("id",row.id);if(save.error)throw save.error;row.data.qr=name;seq.week++;
let warn="";if(both.checked){const o=await sb.from("tennis_events").select("*").eq("status","active").eq("kind",PADEL?"week":"padel");const x=o.data&&o.data[0];
const z=x?await sb.from("tennis_events").update({data:{...x.data,qr:name},updated_at:iso()}).eq("id",x.id):{error:o.error||true};if(z.error)warn=" "+other+" was not changed, so please do it on that page."}
close();dirty.week=0;render();flash("New QR is live. Scan it now to check the account name."+warn)}catch(e){msg.className="warn";msg.textContent="Not changed: "+(e.message||e);go.disabled=false}};
const t=await readQr(b);go.disabled=false;
if(t&&/^000201/.test(t)&&/A00000067701011[1-5]/.test(t)){msg.className="good";msg.textContent="✓ Readable PromptPay QR. Check that the name on it is right."}
else{msg.className="warn";msg.textContent=t?"This QR is readable, but it isn't a PromptPay payment code.":t===null?"I couldn't check this QR. Scan it with your banking app before using it.":"No readable QR found. Try a sharper or closer picture.";go.textContent="Use anyway"}}
async function shrink(f,quality){const url=URL.createObjectURL(f);try{const im=new Image();await new Promise((ok,no)=>{im.onload=ok;im.onerror=()=>no(new Error("This photo type can't be read. Please send a screenshot of the slip."));im.src=url});
const k=Math.min(1,1400/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error("Could not read the photo")),"image/jpeg",quality||.8))}finally{URL.revokeObjectURL(url)}}
const uuid=()=>crypto.randomUUID?crypto.randomUUID():"10000000-1000-4000-8000-100000000000".replace(/[018]/g,c=>(+c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>+c/4).toString(16));
async function sendSlip(inp){const id=ui.slipFor,f=inp.files[0];if(!id)return flash("Choose your name first.");if(!f)return flash("Choose the slip photo first.");
ui.slipBusy=true;try{const b=await shrink(f);render();const path=id+"/"+uuid()+".jpg";
const u=await sb.storage.from("tennis-slips").upload(path,b,{contentType:"image/jpeg"});if(u.error)throw new Error("Upload refused. Each name can send up to 3 slips.");
const r=await sb.rpc("tennis_submit_slip",{p_id:id,p_path:path});if(r.error)throw r.error;ui.slipFor="";inp.value="";flash("Slip sent. Thank you!");await refresh()}catch(e){err("Slip not sent",e)}ui.slipBusy=false;render()}

/* ---------- session date and time ----------
The 🕘 line of the header text is the only place these are kept: the admin pickers read it and rewrite it. */
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],DAYS=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const DATE_RE=/(?:\b(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat)[a-z]*\.?,?\s+)?\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/i;
/* other ways a date may have been typed: "Thu 7 Jan", "7th January 2027", "Jan 7" */
const LOOSE_RE=/(?:\b(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat)[a-z]*\.?,?\s+)?\b(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2}(?:st|nd|rd|th)?)(?:,?\s+\d{4})?\b/i;
const TIME_RE=/\b(\d{1,2})(?:[:.](\d\d))?\s*(am|pm)?\s*[-–]\s*(\d{1,2})(?:[:.](\d\d))?\s*(am|pm)/i;
const two=n=>String(n).padStart(2,"0");
function dateText(v){const[y,m,d]=v.split("-").map(Number),t=d%100>10&&d%100<14?"th":["th","st","nd","rd"][d%10]||"th";return DAYS[new Date(Date.UTC(y,m-1,d)).getUTCDay()]+", "+MON[m-1]+" "+d+t+", "+y}
function timeText(a,b){const f=v=>{const[H,M]=v.split(":").map(Number);return[(H%12||12)+(M?":"+two(M):""),H<12?"am":"pm"]},x=f(a),y=f(b);return x[0]+(x[1]===y[1]?"":x[1])+"-"+y[0]+y[1]}
const clockAt=L=>L.findIndex(l=>/[\u{1F550}-\u{1F567}⏰]/u.test(l));
function getWhen(text){const L=String(text||"").split("\n"),l=L[clockAt(L)]||"",d=l.match(DATE_RE),t=l.match(TIME_RE),o={date:"",from:"",to:""};
if(d)o.date=d[3]+"-"+two(MON.findIndex(m=>low(m)===low(d[1]))+1)+"-"+two(d[2]);
if(t){const f=(H,M,p)=>two(H%12+(low(p)==="pm"?12:0))+":"+(M||"00");o.to=f(+t[4],t[5],t[6]);o.from=f(+t[1],t[2],t[3]||t[6]);if(!t[3]&&o.from>o.to)o.from=f(+t[1],t[2],"am")}return o}
function setWhen(text,o){const L=String(text||"").split("\n");let i=clockAt(L);if(i<0){i=Math.min(1,L.length);L.splice(i,0,"🕘Time, Date")}
const put1=(re,word,v,front)=>{if(!v)return;const l=L[i];L[i]=re.test(l)?l.replace(re,v):word.test(l)?l.replace(word,v):front?l.replace(/^(\s*\S*?[\u{1F550}-\u{1F567}⏰]\uFE0F?\s*)/u,"$1"+v+", "):l.replace(/[,\s]*$/,"")+", "+v};
put1(TIME_RE,/\bTime\b/,o.from&&o.to&&timeText(o.from,o.to),true);put1(DATE_RE.test(L[i])?DATE_RE:LOOSE_RE,/\bDate\b/,o.date&&dateText(o.date));return L.join("\n")}
/* a date typed by hand gets its day of the week too */
const withDay=text=>{const w=getWhen(text);return w.date?setWhen(text,{date:w.date}):text};
const shift=(v,n)=>{const[H,M]=v.split(":").map(Number);return two(Math.max(0,Math.min(23,H+n)))+":"+two(M)};
let pickAt=0; // while a picker is open the page is not redrawn, or the phone would close it
const picking=()=>{const a=document.activeElement;return!!(a&&/^dt-/.test(a.getAttribute("data-k")||"")&&Date.now()-pickAt<30000)};
/* plain dropdowns: with large phone text, Android's own date and clock popups push their "Set" button off the screen */
function whenList(k,v){const L=[];if(k==="date"){const t=new Date();for(let i=0;i<120;i++){const d=new Date(t.getFullYear(),t.getMonth(),t.getDate()+i);L.push(d.getFullYear()+"-"+two(d.getMonth()+1)+"-"+two(d.getDate()))}}
else for(let m=300;m<1440;m+=15)L.push(two(Math.floor(m/60))+":"+two(m%60));
if(v&&!L.includes(v)){L.push(v);L.sort()}
const txt=x=>{if(k==="date"){const[y,m,d]=x.split("-").map(Number);return DAYS[new Date(Date.UTC(y,m-1,d)).getUTCDay()].slice(0,3)+", "+d+" "+MON[m-1]+" "+y}const[H,M]=x.split(":");return(H%12||12)+":"+M+(H<12?" AM":" PM")};
return[!v&&h("option",{value:"",selected:true},"Choose"),...L.map(x=>h("option",{value:x,selected:x===v},txt(x)))].filter(Boolean)}
function whenCard(){const w=getWhen(W().header),box=h("div",{class:"card adm stack when"}),hold=()=>{pickAt=Date.now()};
const inp=(k,label)=>h("label",{},[label,h("select",{"data-k":"dt-"+k,onpointerdown:hold,onkeydown:hold,onblur:()=>{pickAt=0;setTimeout(render,0)},onchange:e=>{pickAt=0;const v=e.target.value,o=getWhen(W().header);if(!v)return;
o[k]=v;if(k==="from"&&!(o.to>v))o.to=shift(v,2);if(k==="to"&&!(o.from&&o.from<v))o.from=shift(v,-2);
W().header=setWhen(W().header,o);put("week");for(const x of["from","to"]){const q=box.querySelector('[data-k="dt-'+x+'"]');if(q!==e.target)q.replaceChildren(...whenList(x,o[x]))}
const hero=$("m").querySelector(".hero");if(hero)hero.replaceWith(heroCard())}},whenList(k,w[k]))]);
box.append(h("div",{class:"ct"},"Date and time"),inp("date","Date"),h("div",{class:"f"},[inp("from","Start"),inp("to","End")]),h("p",{class:"note"},"The day of the week is added for you. Everyone sees the change right away."));return box}
const heroCard=()=>editable("header",ev.week,"week","hero",h("label",{class:"note"},["Google Maps link for the 📍 line",h("input",{class:"wide","data-k":"map",value:W().map,oninput:e=>{W().map=e.target.value.trim();put("week")}})]));

/* ---------- food orders (padel; the admin turns them on for a session) ----------
The menu lives in the event text data, each order in the "food" column of its sign-up. Needs db/food-orders.sql. */
const D_FOOD={on:false,combo:800,meals:["Two Tacos from the menu","Chicken Burger","Healthy Chicken Bento","Healthy Beef Bento"],drinks:["Lemon Tea","Lemonade","Coke","Soda Water"]};
const menu=()=>Object.assign(clone(D_FOOD),W().food||{}),foodOn=()=>PADEL&&!!menu().on;
/* the padel price is the first number on the 💲 line of the header text, so there is only one place to change it */
const PRICE_RE=/(💲\s*)(\d[\d,]*|Price\b)/u;
const getPrice=t=>{const m=String(t||"").match(PRICE_RE);return m?num(m[2].replace(/,/g,"")):null};
function setPrice(t,v){t=String(t||"");return PRICE_RE.test(t)?t.replace(PRICE_RE,(_,a)=>a+v):/💲/u.test(t)?t.replace(/💲/u,"💲"+v+" "):t.replace(/\s*$/,"")+"\n💲"+v+"/Pax"}
const thb=n=>n==null?"":n.toLocaleString("en-US")+" THB";
const label=yes=>{const n=yes?+menu().combo:getPrice(W().header);return(yes?"Padel + Food Combo":"Padel")+(n==null?"":" – "+thb(n))};
/* what a player pays: the amount the admin typed for them, or the price of what they picked */
const owes=s=>!PADEL?null:s.amount!=null?s.amount:s.food?+menu().combo:getPrice(W().header);
const withFood=t=>{if(!foodOn())return t;const L=String(t).split("\n"),i=L.findIndex(l=>/💲/u.test(l));L.splice(i<0?L.length:i+1,0,"🌮"+menu().combo+"/Pax with food");return L.join("\n")};
const noFood=()=>({want:"",meal:"",drink:"",note:""});
const foodMissing=f=>!f.want?"Choose Padel or Padel + Food Combo.":f.want==="yes"&&!f.meal?"Choose your meal.":f.want==="yes"&&!f.drink?"Choose your drink.":"";
/* keeps its own state in f, so typing or choosing never needs a page redraw. "dt-" keys hold the redraw back while a picker is open */
function foodForm(f){const F=menu(),box=h("div",{class:"stack"}),hold=()=>{pickAt=Date.now()};
const pick=(k,label,first,list)=>h("select",{"data-k":"dt-f"+k,"aria-label":label,onfocus:hold,onblur:()=>{pickAt=0},onchange:e=>{f[k]=e.target.value;pickAt=0;if(k==="want")more.hidden=f.want!=="yes"}},[h("option",{value:""},first),...list.map(o=>h("option",{value:o[0],selected:f[k]===o[0]},o[1]))]);
const same=(L,v)=>(v&&!L.includes(v)?[...L,v]:L);
const more=h("div",{class:"stack",hidden:f.want!=="yes"},[pick("meal","Your meal","Choose your meal",same(F.meals,f.meal).map((x,i)=>[x,(i<F.meals.length?"#"+(i+1)+" ":"")+x])),pick("drink","Your drink","Choose your drink",same(F.drinks,f.drink).map(x=>[x,x])),
h("input",{class:"wide","data-k":"fnote",maxlength:200,placeholder:"Special request (optional)","aria-label":"Special request",value:f.note,oninput:e=>{f.note=e.target.value}})]);
box.append(pick("want","Padel or Padel + Food Combo","Choose Padel or Padel + Food Combo",[["no",label(false)],["yes",label(true)]]),more);return box}
async function saveFood(id,f,amount){const yes=f.want==="yes",o=yes?{meal:f.meal,drink:f.drink,note:f.note.trim()}:null;
const{error}=org?await sb.from("tennis_signups").update({food:o,amount:amount==null?null:amount}).eq("id",id):await sb.rpc("tennis_set_food",{p_id:id,p_token:tokens[id],p_meal:yes?f.meal:"",p_drink:yes?f.drink:"",p_note:yes?f.note:""});return error}
function editFood(s){const o=s.food,f=o?{want:"yes",meal:o.meal,drink:o.drink,note:o.note||""}:Object.assign(noFood(),{want:"no"}),d=h("dialog",{class:"dlg"}),x=()=>{d.close();d.remove()},msg=h("p",{class:"warn",role:"status"});
const amt=org&&h("input",{class:"wide",type:"number",inputmode:"numeric",min:0,max:100000,"aria-label":"Amount to pay",placeholder:"Automatic",value:s.amount==null?"":s.amount});
const go=h("button",{class:"btn",type:"button",onclick:async()=>{const m=foodOn()&&foodMissing(f);if(m){msg.textContent=m;return}go.disabled=true;const e=await saveFood(s.id,f,amt&&amt.value!==""?clamp(Math.max(0,+amt.value)+1,1,100001)-1:null);if(e){msg.textContent="Not saved: "+(e.message||e);go.disabled=false;return}x();await refresh();flash("Saved.")}},"Save");
d.append(h("h2",{},s.name),foodOn()&&foodForm(f)||"",amt?h("label",{class:"note"},["Amount to pay in THB (leave empty for the automatic price)",amt]):"",msg,h("div",{class:"row"},[go,h("button",{class:"btn x",type:"button",onclick:x},"Close")]));document.body.append(d);d.showModal()}
const foodText=o=>{const i=menu().meals.indexOf(o.meal);return(i<0?"":"#"+(i+1)+" ")+o.meal+(o.drink?" · "+o.drink:"")+(o.note?" · “"+o.note+"”":"")};
function priceCard(){const F=menu(),on=foodOn(),set=(k,v)=>{W().food=Object.assign(menu(),{[k]:v});put("week")},rows=t=>t.split("\n").map(x=>x.trim()).filter(Boolean);
const hero=()=>{const x=$("m").querySelector(".hero");if(x)x.replaceWith(heroCard())};
const money=(k,l,v,save)=>h("label",{},[l,h("input",{class:"wide",type:"number",inputmode:"numeric",min:0,max:100000,"data-k":"fd-"+k,value:v,placeholder:"0",oninput:e=>{const n=num(e.target.value);if(n==null||n<0)return;save(Math.min(100000,Math.round(n)));hero()},onchange:()=>setTimeout(render,300)})]); // wait, or the redraw swallows the tap that left this box
const list=(k,l,n)=>h("label",{class:"note"},[l,h("textarea",{"data-k":"fd-"+k,rows:5,style:"min-height:0",onfocus:()=>{ui.menuText={k,v:menu()[k].join("\n")}},onblur:()=>{ui.menuText=null},value:ui.menuText&&ui.menuText.k===k?ui.menuText.v:F[k].join("\n"),oninput:e=>{ui.menuText={k,v:e.target.value};set(k,rows(e.target.value).map(x=>x.slice(0,n)))}})]);
return h("div",{class:"card adm stack when"},[h("div",{class:"ct"},"Price and food"),
h("div",{class:"f"},[money("price","Padel, THB per person",getPrice(W().header),n=>{W().header=setPrice(W().header,n);put("week")}),on&&money("combo","Padel + Food Combo, THB",F.combo,n=>set("combo",n))]),
h("button",{class:"sm"+(on?" on":""),type:"button","aria-pressed":String(on),onclick:()=>{set("on",!on);render()}},on?"Food orders on ✓":"Turn on food orders"),
on&&list("meals","Food choices, one per line",80),on&&list("drinks","Drink choices, one per line",40),
h("p",{class:"note"},"Each player's amount updates by itself. To charge one player a different amount, tap Edit next to their name.")])}
function foodAdmin(main){if(!foodOn())return[];
return[h("h2",{},["Food order",h("span",{class:"org"},"Admin")]),h("div",{class:"card adm stack"},[h("pre",{style:"font-size:14px;max-height:none"},kitchen(main)),
h("button",{class:"btn",type:"button",onclick:async()=>{try{await navigator.clipboard.writeText(kitchen(main));flash("Food order copied.")}catch(e){flash("Select the text above and copy it.")}}},"Copy order for the kitchen")])]}
function kitchen(main){const L=main.filter(s=>s.food),n=(k,all)=>[...new Set([...all,...L.map(s=>s.food[k])])].map(v=>[v,L.filter(s=>s.food[k]===v).length]).filter(x=>x[0]&&x[1]).map(x=>x[1]+" × "+x[0]);
if(!L.length)return"No food orders yet.";return["FOOD ORDER ("+L.length+")",...n("meal",menu().meals),"","DRINKS",...n("drink",menu().drinks),"","BY PLAYER",...L.map(s=>s.name+": "+foodText(s.food))].join("\n")}

/* ---------- section 1: sign up ---------- */
const active=()=>signs.filter(s=>!s.cancelled_at);
const cap=()=>Math.max(1,+W().max||1);
async function join(){const n=ui.name.trim();if(!n)return flash("Type your name first.");const f=ui.food,miss=foodOn()&&foodMissing(f);if(miss)return flash(miss);const wait=active().length>=cap();
const{data,error}=await sb.rpc("tennis_signup",{p_event:ev.week.id,p_name:n});if(error)return flash(error.message);
if(data){tokens[data.id]=data.token;try{localStorage.setItem("tennis-signups",JSON.stringify(tokens))}catch(e){}}
let bad=null;if(foodOn()&&f.want==="yes")bad=await saveFood(data.id,f);
ui.food=noFood();ui.name="";ui.slipFor=org?"":data.id;await refresh();flash(bad?n+" is signed up, but the food order was not saved. Tap Food next to the name to try again.":wait?n+" is on the waiting list.":n+" is signed up. See you on court!")}
async function setSign(id,o){const{error}=await sb.from("tennis_signups").update(o).eq("id",id);if(error)err("Save failed",error);await refresh()}
async function viewSlip(s){const a=await sb.from("tennis_signup_private").select("slip_path").eq("signup_id",s.id);const p=a.data&&a.data[0]&&a.data[0].slip_path;if(!p)return flash("No slip found.");
const u=await sb.storage.from("tennis-slips").createSignedUrl(p,300);if(u.error)return err("Could not open slip",u.error);
const d=h("dialog",{class:"dlg"});const x=()=>{d.close();d.remove()};d.append(h("h2",{},s.name),h("img",{src:u.data.signedUrl,alt:"Payment slip from "+s.name}),h("div",{class:"row"},[h("button",{class:"btn",onclick:()=>{x();setSign(s.id,{paid:true})}},"Mark as paid"),h("button",{class:"btn x",onclick:x},"Close")]));document.body.append(d);d.showModal()}
function signRow(s,i){const mine=tokens[s.id];return h("div",{class:"li"},[h("span",{class:"n"},i+1),h("b",{},[s.name,s.food&&h("span",{class:"note",style:"display:block;margin:2px 0 0;font-weight:500"},"🌮 "+foodText(s.food))]),
owes(s)!=null&&h("span",{class:"amt",style:"font-weight:800;white-space:nowrap"},thb(owes(s))),
PADEL&&(org||mine)&&h("i",{style:"flex:0 0 100%;height:0;margin-top:-8px"}), // buttons go on their own line
s.paid?!org&&h("em",{class:"bd ok"},"Paid"):s.slip_at&&!org&&h("em",{class:"bd p"},"Slip sent"),
org&&s.slip_at&&h("button",{class:"sm",onclick:()=>viewSlip(s)},"View slip"),
org&&h("button",{class:"sm"+(s.paid?" on":""),"aria-pressed":String(s.paid),onclick:()=>setSign(s.id,{paid:!s.paid})},s.paid?"Paid ✓":"Mark paid"),
PADEL&&(org||foodOn()&&mine)&&h("button",{class:"sm",type:"button",onclick:()=>editFood(s)},org?"Edit":"Food"),
(org||mine)&&sure("rm"+s.id,org?"✕":"Cancel","Tap again to "+(org?"remove":"cancel"),async()=>{
if(org)return setSign(s.id,{cancelled_at:iso()});const{error}=await sb.rpc("tennis_cancel",{p_id:s.id,p_token:mine});if(error)return flash(error.message);delete tokens[s.id];await refresh();flash("You're off the list. Late cancellations still pay unless a replacement is found.")},"sm")])}
function vSign(m){const d=W(),a=active(),c=cap(),main=a.slice(0,c),wait=a.slice(c),full=a.length>=c;
m.append(heroCard());if(org){m.append(whenCard());if(PADEL)m.append(priceCard())}
m.append(h("h2",{},"Signup"),editable("rules",ev.week,"week","card"));
m.append(h("div",{class:"card stack"},[h("input",{class:"wide","data-k":"nm",placeholder:"Your name",maxlength:40,"aria-label":"Your name",autocomplete:"name",value:ui.name,oninput:e=>{ui.name=e.target.value},onkeydown:e=>{if(e.key==="Enter")join()}}),foodOn()&&foodForm(ui.food),
h("button",{class:"btn",style:"width:100%",onclick:join},full?"Join the waiting list":"Sign up"),full&&h("p",{class:"note"},"The list is full. If someone cancels, the first person waiting moves up automatically.")]));
m.append(h("h2",{},["Players",h("small",{},main.length+" / "+c),org&&h("span",{class:"org"},"Admin")]));
if(org)m.append(h("div",{class:"card adm f"},[h("label",{},["Player limit",h("input",{class:"wide",type:"number",min:1,max:100,"data-k":"max",value:d.max,oninput:e=>{const v=num(e.target.value);if(v>0){d.max=clamp(v,1,100);put("week")}},onchange:()=>render()})]),h("label",{},["Paid",h("div",{style:"font-size:22px;color:var(--ink);padding-top:8px"},main.filter(s=>s.paid).length+" / "+main.length)])]));
m.append(h("div",{class:"card"},main.length?main.map(signRow):h("p",{class:"note"},"No one yet. Be the first!")));
if(org&&PADEL)m.append(...foodAdmin(main));
m.append(h("h2",{},["Waiting list",h("small",{},wait.length||"")]),h("div",{class:"card"},wait.length?wait.map(signRow):h("p",{class:"note"},"No one waiting.")));
m.append(...payCard());
if(!org)return;const gone=signs.filter(s=>s.cancelled_at);
if(gone.length)m.append(h("h2",{},"Cancelled (only you see this)"),h("div",{class:"card"},gone.map(s=>h("div",{class:"li"},[h("b",{},s.name),h("span",{class:"note"},new Date(s.cancelled_at).toLocaleString([],{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}))]))));
m.append(h("h2",{},"Next week"),h("div",{class:"card adm stack"},[h("p",{class:"note"},"Clears the sign-up list and order of play for a fresh week. Your texts, limit and courts stay."),sure("week","Start a new week","Tap again to start fresh",()=>startEvent("week"))]))}

/* ---------- section 2: order of play ---------- */
const find=n=>pdb.find(p=>low(p.name)===low(n));
function roster(){return W().roster.map(n=>{const p=find(n);return{name:n,gender:p&&p.gender,level:p&&p.level!=null?+p.level:null,src:p&&p.source}})}
function parse(t){const seen={};return t.split("\n").map(x=>x.replace(/^\s*\d+\s*[.)\-:]\s*/,"").replace(/^\s*[*•]\s*/,"").trim().replace(/\s+/g," ")).filter(x=>x&&!seen[low(x)]&&(seen[low(x)]=1))}
let rosterText=null;
function useNames(list){W().roster=list.map(n=>{const p=find(n);return p?p.name:n});rosterText=W().roster.join("\n");put("week");render()}
async function setPlayer(n,o){const p=find(n)||{name:n,gender:null,level:null,source:"page"};Object.assign(p,o);if(!find(n))pdb.push(p);render();
const{error}=await sb.from("tennis_players").upsert({sport:SPORT,name:p.name,gender:p.gender,level:p.level,source:p.source||"page",updated_at:iso()},{onConflict:"sport,name"});if(error)err("Save failed",error)}
function make(){const ps=roster();if(ps.length<4)return flash("Add at least 4 players.");if(ps.some(p=>!p.gender||p.level==null))return flash("Set gender and level for the highlighted players first.");
ui.busy=true;ui.sel=null;render();setTimeout(()=>{const d=W();try{d.plan=TennisPairing.build(ps,clamp(d.courts,1,12),clamp(d.rounds,1,8),PADEL?{womensRound:false,levelMix:true}:{});put("week",true);flash("Order of play is ready and live.")}catch(e){err("Could not build",e)}ui.busy=false;render();const x=$("r0");if(x)x.scrollIntoView({behavior:"smooth"})},60)}
const cname=i=>{const a=String(W().courtNames||"").split(",").map(x=>x.trim()).filter(Boolean);return a[i]||String(i+1)};
function clearPlan(){W().plan=null;ui.sel=null;put("week",true);render();flash("Order of play cleared.")}
function swap(r,n){const s=ui.sel;if(!s||s.r!==r){ui.sel={r,n};return render()}ui.sel=null;if(s.n!==n){const q=W().plan.rounds[r],f=x=>x===n?s.n:x===s.n?n:x;q.rest=q.rest.map(f);q.courts=q.courts.map(c=>c.map(t=>t.map(f)));put("week")}render()}
function pn(r,n){return org?h("button",{class:"pn"+(ui.sel&&ui.sel.r===r&&ui.sel.n===n?" sel":""),onclick:()=>swap(r,n)},n):h("span",{class:"pn"},n)}
function report(){const d=W(),ps=roster(),c=TennisPairing.check(d.plan,ps),L=(ok,t)=>h("li",{class:ok?"good":ok===null?"":"warn"},(ok?"✓ ":ok===null?"• ":"! ")+t);
return h("div",{class:"card adm"},[h("div",{class:"ct"},"Rule check (only you see this)"),h("ul",{style:"list-style:none;padding:0;margin:0;font-size:14px;line-height:1.7"},[
L(!c.partners.length,c.partners.length?"Repeat partners: "+c.partners.join(", "):"No repeat partners"),
L(!c.opponents.length,c.opponents.length?"Meet as opponents twice: "+c.opponents.join(", "):"Nobody faces the same opponent twice"),
L(c.maxDiff<=1,"Biggest team level gap: "+c.maxDiff),
!PADEL&&c.women>4&&L(c.womens.length>0,c.womens.length?"Women's doubles in round "+c.womens.join(", "):"No women's doubles round"),
c.uneven>0&&L(false,c.uneven+" match"+(c.uneven>1?"es have":" has")+" an uneven men/women split"),
c.restMax>0&&L(c.restMax-c.restMin<=1,c.restMin===c.restMax?"Everyone rests "+c.restMax+"×":"Everyone rests "+c.restMin+" or "+c.restMax+" times"),
PADEL&&L(c.mixedPartners===c.total||null,c.mixedPartners+" of "+c.total+" players partner with more than one level"),
L(!c.courtRepeats||null,c.courtRepeats?c.allDiffCourts+" of "+c.total+" players get a different court every round; the rest repeat one":"Everyone gets a different court every round")]),
h("p",{class:"note"},"To change a pairing by hand, tap one player and then another in the same round. They swap places.")])}
function vPlayAdmin(m){const d=W(),ps=roster(),bad=ps.filter(p=>!p.gender||p.level==null),extra=ps.length%4,use=Math.min(d.courts,Math.floor(ps.length/4));
if(rosterText==null||(document.activeElement||{}).id!=="ros"&&parse(rosterText).join()!==d.roster.join())rosterText=d.roster.join("\n");
m.append(h("div",{class:"card adm stack"},[h("div",{class:"ct"},"Set up this week"),
h("div",{class:"f"},[h("label",{},["Courts",h("input",{class:"wide",type:"number",min:1,max:12,"data-k":"crt",value:d.courts,oninput:e=>{const v=num(e.target.value);if(v>0){d.courts=clamp(v,1,12);put("week")}},onchange:()=>render()})]),
h("label",{},["Rounds",h("input",{class:"wide",type:"number",min:1,max:8,"data-k":"rnd",value:d.rounds,oninput:e=>{const v=num(e.target.value);if(v>0){d.rounds=clamp(v,1,8);put("week")}},onchange:()=>render()})]),
h("label",{},["Court numbers",h("input",{class:"wide","data-k":"cn",value:d.courtNames,placeholder:"1,2,3,4",oninput:e=>{d.courtNames=e.target.value;put("week")},onchange:()=>render()})])]),
h("label",{class:"note"},["Final players, one name per line",h("textarea",{id:"ros","data-k":"ros",rows:10,value:rosterText,placeholder:"Donna\nJay\nLenny",oninput:e=>{rosterText=e.target.value;d.roster=parse(rosterText).map(n=>(find(n)||{name:n}).name);put("week")},onchange:()=>render()})]),
h("button",{class:"btn x",onclick:()=>useNames(active().slice(0,cap()).map(s=>s.name))},"Copy names from the sign-up list"),
h("p",{class:"note"},ps.length?ps.length+" players: "+4*use+" play and "+(ps.length-4*use)+" rest each round"+(use<d.courts?" (only "+use+" of "+d.courts+" courts can be filled)":""):"Add the names, then tap the button below."),
bad.length>0&&h("div",{},[h("b",{class:"warn"},"Not in your player database yet:"),...bad.map(p=>h("div",{class:"li"},[h("b",{},p.name),
h("select",{style:"width:110px","aria-label":"Gender of "+p.name,onchange:e=>setPlayer(p.name,{gender:e.target.value||null})},[["","Gender"],["F","Woman"],["M","Man"]].map(o=>h("option",{value:o[0],selected:(p.gender||"")===o[0]},o[1]))),
h("select",{style:"width:100px","aria-label":"Level of "+p.name,onchange:e=>setPlayer(p.name,{level:e.target.value?+e.target.value:null})},["",2,2.5,3,3.5,4,4.5,5,5.5,6].map(v=>h("option",{value:v,selected:p.level!=null&&p.level===v},v===""?"Level":String(v))))]))]),
h("button",{class:"btn",style:"width:100%;padding:14px",disabled:ui.busy,onclick:make},ui.busy?"Working out the best pairings…":d.plan?"Make a new order of play":"Create order of play"),
d.plan&&!ui.busy&&sure("clr","Clear order of play","Tap again to clear all rounds",clearPlan,"btn x"),
d.plan&&!ui.busy&&h("p",{class:"note"},"Clearing removes all rounds from the page. Your final players and the sign-up list stay.")]));
m.append(h("details",{class:"card adm",open:ui.det,ontoggle:e=>{ui.det=e.target.open}},[h("summary",{},"Player database: "+pdb.length+" players"+(sync&&sync.updated_at?", synced "+new Date(sync.updated_at).toLocaleString([],{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):", Google Sheet not connected yet")),
h("div",{class:"stack",style:"padding-top:10px"},[h("ol",{class:"note"},["Open your "+(PADEL?"Padel Mixer Player Database":"Tennis Player Database")+" sheet, then Extensions → Apps Script.","Delete what is there, paste the script below and press Save.","Choose “setup” at the top, press Run and allow access.","Done. Every change in the sheet now reaches this page by itself. Birthdays are not sent."].map(x=>h("li",{},x))),
sync&&h("button",{class:"btn",onclick:async()=>{try{await navigator.clipboard.writeText(script());flash("Script copied.")}catch(e){flash("Select the script text and copy it.")}}},"Copy script"),sync&&h("p",{class:"note"},"Keep this script private: it holds your sync code."),sync&&h("pre",{},script())])]));}
function script(){return `const URL_ = ${JSON.stringify(CFG.SUPABASE_URL+"/rest/v1/rpc/tennis_sync_players")};
const KEY_ = ${JSON.stringify(CFG.SUPABASE_ANON_KEY)};
const CODE_ = ${JSON.stringify(sync?sync.value:"")};

function setup() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sync').forSpreadsheet(SpreadsheetApp.getActive()).onChange().create();
  ScriptApp.newTrigger('sync').timeBased().everyHours(6).create();
  sync();
}

function sync() {
  const clean = v => String(v).trim().toLowerCase();
  const isName = c => clean(c) === 'player' || clean(c) === 'name';
  let rows, top = -1;
  for (const sheet of SpreadsheetApp.getActive().getSheets()) {
    rows = sheet.getDataRange().getDisplayValues();
    top = rows.findIndex(r => r.some(isName) && r.some(c => clean(c) === 'gender') && r.some(c => clean(c) === 'level'));
    if (top >= 0) break;
  }
  if (top < 0) throw new Error('Could not find the Name, Gender and Level headings.');
  const col = n => rows[top].findIndex(c => clean(c) === n);
  const p = rows[top].findIndex(isName), g = col('gender'), l = col('level');
  const players = rows.slice(top + 1).filter(r => r[p].trim()).map(r => ({ name: r[p], gender: r[g], level: r[l] }));
  UrlFetchApp.fetch(URL_, { method: 'post', contentType: 'application/json', headers: { apikey: KEY_ },
    payload: JSON.stringify({ p_token: CODE_, p_players: players }) });
}`}
function vPlay(m){const d=W();if(org)vPlayAdmin(m);
if(!d.plan)m.append(h("div",{class:"card"},[h("b",{},"Not posted yet"),h("p",{class:"note"},"The order of play appears here once the final players are set.")]));
else{if(org){const names=d.plan.rounds[0].rest.concat(d.plan.rounds[0].courts.flat(2)).map(low).sort().join();
if(names!==d.roster.map(low).sort().join())m.append(h("div",{class:"card adm"},h("b",{class:"warn"},"The player list changed. Tap “Make a new order of play” to update it.")));else m.append(report())}
d.plan.rounds.forEach((r,i)=>{m.append(h("h2",{class:"rh",id:"r"+i},["Round "+(i+1),org?h("input",{class:"wide",style:"width:150px;font-size:14px","data-k":"tm"+i,"aria-label":"Round "+(i+1)+" time",value:d.times[i]||"",placeholder:"Time",oninput:e=>{d.times[i]=e.target.value;put("week")}}):h("small",{},d.times[i]||"")]));
m.append(h("div",{class:"rest"},[h("strong",{},"Resting players"),...(r.rest.length?r.rest.map(n=>pn(i,n)):[h("span",{class:"note",style:"margin:0"},"Nobody, everyone plays")])]));
m.append(h("div",{class:"courts"},r.courts.map((c,k)=>h("div",{class:"card court"},[h("div",{class:"ct"},"Court "+cname(k)),h("div",{class:"tm"},[pn(i,c[0][0]),h("span",{class:"amp"},"&"),pn(i,c[0][1])]),h("div",{class:"vs"},"vs"),h("div",{class:"tm"},[pn(i,c[1][0]),h("span",{class:"amp"},"&"),pn(i,c[1][1])])]))))})}
m.append(h("h2",{},"Match format"),editable("format",ev.week,"week","fmt"));
m.append(h("h2",{},["Player list",h("small",{},d.roster.length||"")]),h("div",{class:"card"},d.roster.length?d.roster.map((n,i)=>h("div",{class:"li"},[h("span",{class:"n"},i+1),h("b",{},n)])):h("p",{class:"note"},"No players set yet.")));
m.append(...payCard())}

/* ---------- section 3: mini tournament (same formulas as Padel Mixer) ---------- */
const nm=n=>M().names[n-1]||("Player "+n),crt=(k,d)=>M().courts[k]||d;
const nn=t=>t.map(x=>x<0?"Seed "+(-x):nm(x)).join(" & ");
const mst=k=>{const a=scores[k]||[],x=num(a[0]),y=num(a[1]);return x!=null&&y!=null?"c":(x!=null||y!=null)?"i":"u"};
function ranks(){const p=[];for(let i=1;i<=16;i++)p[i]={n:i,pts:0,diff:0,w:0};
R.forEach((rd,r)=>rd.forEach((m,i)=>{if(mst(r+"-"+i)!=="c")return;const[a,b]=scores[r+"-"+i];m[0].forEach(x=>{p[x].pts+=a;p[x].diff+=a-b;p[x].w+=a>b?1:0});m[1].forEach(x=>{p[x].pts+=b;p[x].diff+=b-a;p[x].w+=b>a?1:0})}));
return p.slice(1).sort((a,b)=>b.pts-a.pts||b.diff-a.diff||b.w-a.w||a.n-b.n)}
function r4(){const rk=ranks().map(x=>x.n),any=R.some((rd,r)=>rd.some((m,i)=>mst(r+"-"+i)!=="u")),q=k=>any?rk[k]:-(k+1),T=(a,b)=>[q(a),q(b)];
return{any,m:[0,4,8,12].map(o=>[T(o,o+3),T(o+1,o+2)])}}
function player(x){return h("span",{class:"p"},[h("span",{class:"n"},x<0?"#"+(-x):x),x<0?"Seed "+(-x):nm(x)])}
function match(key,pair,court,label){const s=scores[key]||[],S=mst(key),cv=crt(key,court);
const c=h("div",{class:"card"},h("div",{class:"ct"},[ed()?h("span",{},["Court",h("input",{class:"ci","data-k":"c"+key,value:cv,maxlength:8,"aria-label":"Court number",oninput:e=>{M().courts[key]=e.target.value;put("mini")}})]):"Court "+cv,
h("i",{},[label||"",h("em",{class:"bd "+(S==="c"?"c":S==="i"?"p":"")},S==="c"?"Completed":S==="i"?"In progress":"Upcoming")])]));
pair.forEach((t,ti)=>{const v=s[ti];c.append(h("div",{class:"tm"},[h("div",{class:"pl"},t.map(player)),ed()?h("input",{class:"s",type:"number",inputmode:"numeric",min:0,max:99,"aria-label":"Games won by "+nn(t),"data-k":key+"-"+ti,value:v==null?"":v,oninput:e=>{const a=scores[key]||[null,null],x=num(e.target.value);a[ti]=x==null?null:clamp(Math.max(0,x)+1,1,100)-1;scores[key]=a;saveScore(key);render()}}):h("span",{class:"sc"},v==null?"–":v)]));if(!ti)c.append(h("div",{class:"vs"},"vs"))});return c}
function mPlay(m){for(let r=0;r<4;r++){m.append(h("h2",{class:r<3?"rh":"rh f"},["Round "+(r+1),h("small",{},r<3?"":"Championship Playoff 🔥")]));
if(r<3)R[r].forEach((x,i)=>m.append(match(r+"-"+i,x,COURTS[i])));
else{const f=r4();f.m.forEach((x,i)=>m.append(match("3-"+i,x,COURTS[i],["Central Court · #1+#4 vs #2+#3","Ranked #5–#8","Ranked #9–#12","Ranked #13–#16"][i])));
m.append(h("p",{class:"note"},f.any?"Seeds update live from Rounds 1–3 points (provisional until all scores are in).":"Seeds are set by total points after Rounds 1–3."))}}
m.append(editable("format",ro||ev.mini,"mini","fmt"))}
/* final ranking: once every match is in, champions 1-2, runners-up 3-4, the rest by total (ties keep the R1-3 order) */
function finalRanks(f,pf){const s=scores["3-0"];if(!s||num(s[0])===num(s[1]))return null;
for(let r=0;r<4;r++)for(let i=0;i<4;i++)if(mst(r+"-"+i)!=="c")return null;
const w=num(s[0])>num(s[1])?0:1,g=x=>f.m[0][w].includes(x.n)?0:f.m[0][1-w].includes(x.n)?1:2;
return ranks().map((x,i)=>({x,i,g:g(x),t:x.pts+(pf[x.n]||0)})).sort((a,b)=>a.g-b.g||(a.g===2?b.t-a.t:0)||a.i-b.i).map(o=>o.x)}
function mBoard(m){m.append(h("h2",{},inPlay()?[h("span",{class:"live"}),"Live Scoreboard"]:"Scoreboard"));const f=r4(),s0=scores["3-0"];
if(mst("3-0")==="c"&&s0[0]!==s0[1])m.append(h("div",{class:"champ"},["🏆 CHAMPIONS",h("b",{},nn(f.m[0][s0[0]>s0[1]?0:1])),h("small",{},"Final: "+s0[0]+" – "+s0[1])]));
else m.append(h("div",{class:"card"},[h("div",{class:"ct"},["Championship",h("i",{},"Round 4 · Central Court")]),h("div",{},mst("3-0")==="u"?"Championship result not in yet. Top 4 after Round 3 play for the title.":"Championship match in progress…")]));
const pf={};f.m.forEach((x,i)=>{if(mst("3-"+i)!=="c")return;x[0].forEach(p=>pf[p]=scores["3-"+i][0]);x[1].forEach(p=>pf[p]=scores["3-"+i][1])});
const fr=finalRanks(f,pf);
m.append(h("div",{class:"card wrap"},h("table",{},[h("tr",{},["#","Player","W","+/−","R1–3","R4","Total"].map(x=>h("th",{},x))),...(fr||ranks()).map((x,i)=>{const p=f.any?pf[x.n]:null;return h("tr",{class:i<4?"top":""},[i+1,player(x.n),x.w,(x.diff>0?"+":"")+x.diff,x.pts,p==null?"–":p,x.pts+(p||0)].map(c=>h("td",{},[c])))})])));
m.append(h("p",{class:"note"},fr?"Final ranking: champions #1–2, runners-up #3–4, everyone else by total points over all 4 rounds.":"Ranked by Rounds 1–3 points, then point difference, then wins. Top 4 qualify for the Championship Playoff."));
const done=[],up=[];for(let r=0;r<4;r++)for(let i=0;i<4;i++){const k=r+"-"+i,x=r<3?R[r][i]:f.m[i],s=scores[k],t="R"+(r+1)+" · Court "+crt(k,COURTS[i]);
if(mst(k)==="c")done.push(h("div",{class:"card"},[h("div",{class:"ct"},t),h("div",{},[h("b",{},nn(x[0])+"  "+s[0]),"  –  ",h("b",{},s[1]+"  "+nn(x[1]))])]));
else up.push(h("div",{class:"card"},[h("div",{class:"ct"},[t,h("i",{},mst(k)==="i"?"In progress":"Upcoming")]),h("div",{},nn(x[0])+"  vs  "+nn(x[1]))]))}
m.append(h("h2",{},"Completed matches"),...(done.length?done:[h("p",{class:"note"},"No completed matches yet.")]),h("h2",{},"Upcoming matches"),...(up.length?up:[h("p",{class:"note"},"All matches completed.")]))}
function mPlayers(m){m.append(h("h2",{},["Players",ed()&&h("span",{class:"org"},"Admin")]),h("p",{class:"note"},ed()?"After the roulette, type the right name next to each number. Everyone's screen updates live.":"Each number below is a player in the order of play."));
M().names.forEach((n,i)=>m.append(h("div",{class:"pr"},[h("span",{class:"n"},i+1),ed()?h("input",{"data-k":"n"+i,value:n,maxlength:30,placeholder:"Player "+(i+1),"aria-label":"Player "+(i+1),oninput:e=>{M().names[i]=e.target.value;put("mini")}}):h("b",{},nm(i+1))])));
if(!ed())return;const T=ev.mini;
m.append(h("div",{class:"row",style:"flex-wrap:wrap"},[sure("nm","Clear all names","Tap again to clear ALL names",()=>{T.data.names=Array(16).fill("");put("mini",true);render()}),
sure("sc","Reset all scores","Tap again to clear ALL scores",async()=>{scores={};touched={};Object.keys(timers).forEach(k=>/^\d-/.test(k)&&clearTimeout(timers[k]));const{error}=await sb.from("tennis_scores").delete().eq("event_id",T.id);if(error)err("Reset failed",error);await refresh()})]),
h("h2",{},"Tournament"),h("div",{class:"card stack"},[h("p",{class:"note"},"Name of the current tournament"),h("input",{class:"wide","data-k":"tname","aria-label":"Tournament name",value:T.name,maxlength:60,oninput:e=>{T.name=e.target.value;$("tn").textContent=T.name;put("mini")}})]),
h("div",{class:"card stack"},[h("p",{class:"note"},"Finished? Start a new one on the same link. This one is saved under History."),h("input",{class:"wide","data-k":"newname","aria-label":"Next tournament name",placeholder:"Name of the next tournament (optional)",maxlength:60,value:ui.newMini,oninput:e=>{ui.newMini=e.target.value}}),
sure("mini","Start new tournament","Tap again – save this one and start fresh",()=>startEvent("mini",ui.newMini.trim()))]))}
function mHist(m){m.append(h("h2",{},"Tournament History"));if(!hist||!hist.length)return m.append(h("p",{class:"note"},hist?"No past tournaments yet.":"Loading…"));
hist.forEach(r=>m.append(h("div",{class:"card"},[h("div",{class:"ct"},[r.name,h("i",{},new Date(r.ended_at||r.created_at).toLocaleDateString([],{day:"numeric",month:"short",year:"numeric"}))]),h("button",{class:"btn",onclick:async()=>{try{const s=await getScores(r.id);ro=r;scores=s;sub="board";render();scrollTo(0,0)}catch(e){err("History",e)}}},"View results")])))}
function vMini(m){if(ro)m.append(h("div",{class:"card hb"},[h("span",{},"Viewing history: "+ro.name),h("button",{class:"btn",onclick:()=>{ro=null;scores={};sub="play";refresh()}},"Back to live")]));
m.append(h("div",{class:"sub"},[["play","Order of Play"],["board","Scoreboard"],["players","Players"],["hist","History"]].map(x=>h("button",{class:sub===x[0]?"on":"",onclick:()=>{sub=x[0];ui.arm="";if(sub==="hist")loadHist();render()}},x[1]))));
({play:mPlay,board:mBoard,players:mPlayers,hist:mHist})[sub](m)}

/* ---------- page ---------- */
function ago(t){const d=Math.max(0,Math.round((Date.now()-t)/1000));return d<5?"just now":d<60?d+"s ago":d<3600?Math.floor(d/60)+" min ago":d<86400?Math.floor(d/3600)+" h ago":Math.floor(d/86400)+" d ago"}
/* Players see "Live" and the last update only while a mini tournament is being played: some scores in, not all, the latest under 3 hours old.
It follows scores alone, so other admin edits never show. */
function inPlay(){if(tab!=="mini"||ro||!ev.mini||!lastT||Date.now()-lastT>108e5)return false;for(let r=0;r<4;r++)for(let i=0;i<4;i++)if(mst(r+"-"+i)!=="c")return true;return false}
function paint(){const L={live:["live","Live"],wait:["wait","Connecting…"],off:["off","Offline – reconnecting"],na:["off","Not set up yet"]}[conn];
const on=inPlay();$("stat").replaceChildren(...[(on||L[0]==="off")&&h("span",{},[h("span",{class:"dot "+L[0]}),L[1]]),on&&h("span",{},"Last score: "+ago(lastT)),org&&h("span",{class:"org"},"Admin")].filter(Boolean))}
function render(){if(picking())return;const a=document.activeElement,k=a&&a.getAttribute&&a.getAttribute("data-k");let p=null,q=null;try{p=a.selectionStart;q=a.selectionEnd}catch(e){}
const slip=$("slip"),keep=slip&&slip.files.length?slip:null;
const m=h("div"),kind=tab==="mini"?"mini":"week";
$("ttl").textContent={sign:"SIGN UP",play:"ORDER OF PLAY",mini:"MINI TOURNAMENT"}[tab];$("tn").textContent=tab==="mini"&&(ro||ev.mini)?(ro||ev.mini).name:"";
if(!sb||setup)m.append(h("div",{class:"card"},[h("b",{},"Almost ready"),h("p",{class:"note"},"The sign-up tables are not in the database yet.")]));
else if(!boot)m.append(h("p",{class:"note"},"Loading…"));
else if(!ev[kind]&&!(kind==="mini"&&ro))m.append(h("div",{class:"card stack"},[h("b",{},conn==="off"?"Can't load right now. Trying again…":"Nothing is open yet"),org&&conn!=="off"&&h("button",{class:"btn",onclick:()=>startEvent(kind)},"Start now")]));
else({sign:vSign,play:vPlay,mini:vMini})[tab](m);
const n=m.querySelector("#slip");if(keep&&n)n.replaceWith(keep);
$("m").replaceChildren(...m.childNodes);
document.querySelectorAll("nav button").forEach(b=>b.classList.toggle("on",b.dataset.t===tab));
$("ft").replaceChildren(sb?h("button",{class:"lnk",onclick:org?()=>sb.auth.signOut():openLogin},org?"Admin sign out":"Admin sign in"):"");
if(k){const e=$("m").querySelector('[data-k="'+k+'"]');if(e&&e!==document.activeElement){e.focus({preventScroll:true});try{e.setSelectionRange(p,q)}catch(x){}}}paint()}
function openLogin(){const d=h("dialog",{class:"dlg"}),em=h("input",{type:"email",placeholder:"Admin email",autocomplete:"username","aria-label":"Admin email"}),pw=h("input",{type:"password",placeholder:"Password",autocomplete:"current-password","aria-label":"Password"}),msg=h("p",{class:"note"}),close=()=>{d.close();d.remove()};
const go=h("button",{class:"btn",onclick:async()=>{msg.textContent="Signing in…";const{error}=await sb.auth.signInWithPassword({email:em.value.trim(),password:pw.value});if(error)msg.textContent=error.message;else close()}},"Sign in");pw.onkeydown=e=>{if(e.key==="Enter")go.click()};
d.append(h("h2",{},"Admin sign in"),h("p",{class:"note"},"One login for Padel Mixer and Tennis Mixer."),em,pw,msg,h("div",{class:"row"},[go,h("button",{class:"btn x",onclick:close},"Cancel")]));document.body.append(d);d.showModal()}
document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>{tab=b.dataset.t;ui.arm="";ui.sel=null;try{history.replaceState(null,"","#"+tab)}catch(e){}render();scrollTo(0,0)});
function fromLink(){const t=location.hash.slice(1);
if(["sign","play"].concat(PADEL?[]:"mini").includes(t))tab=t;
else if(PADEL&&["board","players","hist"].includes(t))location.replace("/padel-mini#"+t);
else if(!PADEL&&/tennis-mini/.test(location.pathname))tab="mini"}
fromLink();addEventListener("hashchange",()=>{fromLink();ui.arm="";render();scrollTo(0,0)});
setInterval(paint,1000);
addEventListener("offline",()=>{conn="off";paint()});addEventListener("online",()=>{conn="wait";refresh()});
render();
if(sb)(async()=>{try{const{data}=await sb.auth.getSession();org=!!(data&&data.session)}catch(e){}
sb.auth.onAuthStateChange((e,s)=>{const was=org;org=!!s;if(was!==org){ui.arm="";ui.edit={};pdb=org?pdb:[];sync=null;setTimeout(()=>{refresh();loadAdmin()},0)}});
await refresh();loadAdmin();
sb.channel("tennis-live").on("postgres_changes",{event:"*",schema:"public",table:"tennis_events"},()=>refresh())
.on("postgres_changes",{event:"*",schema:"public",table:"tennis_scores"},()=>refresh())
.subscribe(s=>{if(setup)return;conn=s==="SUBSCRIBED"?"live":["CHANNEL_ERROR","TIMED_OUT","CLOSED"].includes(s)?"off":"wait";paint();if(s==="SUBSCRIBED")refresh()});
setInterval(()=>{refresh();if(org&&tab==="play"&&!/SELECT|INPUT|TEXTAREA/.test((document.activeElement||{}).tagName))loadAdmin()},15000)})();
