/* Sol · Spanish — app logic (v2). Content lives in spanish-content.js (units) and sol-library.js (cards, stories, books, tips). */
{
/* ================= data ================= */
const U = window.COURSE, GL = window.GLOSS || {}, LIB = window.SOL_LIB || {};
const SECTIONS = window.SECTIONS || [{t:"Course", lvl:"", sub:"", from:0, to:U.length-1}];
const START = (SECTIONS[1] || SECTIONS[0]).from;   // where the path starts for this learner
const STORIES = LIB.stories || [], DECKS = LIB.decks || [], BOOKS = LIB.books || [], TIPS = LIB.tips || {plan:[], tips:[]}, GUIDE = LIB.guide || {chapterTips:{}, method:[]};
const VAPID = "BNjUie7pAKHifBSphIzZTdBL32-tQkDOZT2v16th7YPOZgyyHPjQ3l2868f1Bb1YX3qnUaWwfzFwz2iFE23ZGHA";
const NODES = [{k:"learn",n:"Learn"},{k:"practice",n:"Practice"},{k:"speak",n:"Speak"},{k:"read",n:"Read"},{k:"write",n:"Write"},{k:"watch",n:"Watch"},{k:"test",n:"Checkpoint"}];

/* ================= state ================= */
const KEY = "sol-spanish-v1";
const pad = n => String(n).padStart(2,"0");
const dstr = d => d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const today = () => dstr(new Date());
const blank = () => ({xp:0, days:{}, done:{}, miss:[], cnt:{speak:0,read:0,write:0,watch:0,perfect:0,lessons:0,review:0,stories:0,chapters:0},
  ach:{}, cards:{}, lw:[], mine:[], deckOn:{lesson:true,"top-verbs":true,"glue-words":true,phrases:true}, log:{}, stories:{}, bookDone:{}, notes:{}, pod:{}, vids:{},
  input:{listen:0, read:0}, ui:{read:"stories", listen:"pods"}, rem:{},
  set:{goal:30, voiceMode:"natural", voice:"", rate:1, sound:true, unlock:false, newPerDay:15, dir:"es"}});
let S;
let NOSAVE = false;   /* set while a restore reloads the page, so the old progress isn't written back over it */
function loadState(rawText){
  let raw; try { raw = JSON.parse(rawText || "{}"); } catch(e) { raw = null; }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) { if (rawText) try { localStorage.setItem(KEY+"-bad", rawText); } catch(e) {} return blank(); }
  const d = blank(), s = Object.assign(blank(), raw);   /* fill in anything an older version didn't have */
  Object.keys(d).forEach(k => { if (s[k] == null || typeof s[k] !== typeof d[k] || Array.isArray(s[k]) !== Array.isArray(d[k])) s[k] = d[k]; });
  ["set","cnt","ui","input","deckOn","rem"].forEach(k => s[k] = Object.assign(d[k], raw[k] && typeof raw[k]==="object" ? raw[k] : {}));
  if (!(+s.set.newPerDay > 0)) s.set.newPerDay = 15; if (!["es","en","both"].includes(s.set.dir)) s.set.dir = "es";
  s.set.goal = [10,20,30,50,80].reduce((a,b) => Math.abs(b-(+s.set.goal||30)) < Math.abs(a-(+s.set.goal||30)) ? b : a);
  s.set.rate = [.8,1,1.15].reduce((a,b) => Math.abs(b-(+s.set.rate||1)) < Math.abs(a-(+s.set.rate||1)) ? b : a);
  if (raw.srs && typeof raw.srs === "object") { /* migrate v1 review words into the new card system */
    Object.entries(raw.srs).forEach(([es,c]) => { try { if (!c) return; if (!s.lw.some(x=>x[0]===es)) s.lw.push([es, c.en, c.u]); if (c.box>0) s.cards["lesson:"+es] = {q:2, ivl:[0,1,2,4,8,16,32,64][Math.min(7,c.box)]||1, ease:2.5, due:Date.parse(c.due)||Date.now(), step:0, lapses:0, reps:c.box}; } catch(e) {} });
  }
  delete s.srs;
  if (s.set.voice && !raw.set?.voiceMode) s.set.voiceMode = "natural";
  return s;
}
try { S = loadState(localStorage.getItem(KEY)); } catch(e) { try { localStorage.setItem(KEY+"-bad", localStorage.getItem(KEY)); } catch(_) {} S = blank(); }
const save = () => { if (NOSAVE) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e) {} };
const lg = () => { const o = S.log[today()] ||= {}; ["l","c","in","sp","nw","bonus"].forEach(k => { if (typeof o[k] !== "number" || !isFinite(o[k])) o[k] = 0; }); return o; };

/* ================= helpers ================= */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shuffle = a => { a = a.slice(); for (let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
const pick = (a,n) => shuffle(a).slice(0,n);
const rand = a => a[Math.floor(Math.random()*a.length)];
const alts = s => s.split("|");
const first = s => alts(s)[0];
const strip = s => s.normalize("NFD").replace(/[̀-ͯ]/g,"");
const norm = s => s.toLowerCase().replace(/[¿?¡!.,;:"“”«»()\-–—…]/g," ").replace(/’/g,"'").replace(/\s+/g," ").trim();
const PRON = /^(yo|tú|él|ella|nosotros|nosotras|vosotros|vosotras|ellos|ellas|usted|ustedes) /;
const core = s => norm(s).replace(PRON,"");
const icon = (id, cls="i") => `<svg class="${cls}" viewBox="0 0 24 24"><use href="#${id}"/></svg>`;
const sol = (cls="mascot") => `<svg class="${cls}" viewBox="0 0 100 100"><use href="#sol"/></svg>`;
const LBL = /^[A-ZÁÉÍÓÚÑ][A-Za-z0-9_áéíóúñ]+: /;
function lev(a,b){const m=a.length,n=b.length;if(Math.abs(m-n)>2)return 9;let p=[...Array(n+1).keys()];for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c;}return p[n];}
const pronOK = (a,b) => { const p = norm(a).match(PRON), q = norm(b).match(PRON); return !p || !q || p[1]===q[1]; };
function endingSwap(x, y){   /* habla/hablo, español/española: a wrong ending, not a typo */
  const X = x.split(" "), Y = y.split(" "); if (X.length !== Y.length) return false;
  const d = X.map((w,i)=>[w,Y[i]]).filter(([p,q])=>p!==q); if (d.length !== 1) return false; const [p,q] = d[0];
  return p.length>1 && q.length>1 && (p.slice(0,-1)===q.slice(0,-1) || p===q.slice(0,-1) || q===p.slice(0,-1));
}
function grade(input, accepted){
  const a = core(input); if (!a) return {ok:false};
  accepted = accepted.filter(t => pronOK(input, t)); if (!accepted.length) return {ok:false};
  for (const t of accepted) if (core(t) === a) return {ok:true};
  for (const t of accepted) if (strip(core(t)) === strip(a)) return {ok:true, note:"Watch the accents: <b>"+esc(t)+"</b>"};
  for (const t of accepted) { const x=strip(core(t)), y=strip(a); if (x.length>5 && lev(x,y)<=1 && !endingSwap(x,y)) return {ok:true, note:"Small typo. It's <b>"+esc(t)+"</b>"}; }
  return {ok:false};
}
const toks = s => first(s).replace(/[¿?¡!.,;:"“”«»…]/g,"").split(/\s+/).filter(Boolean);
const fmtMin = m => m >= 60 ? Math.floor(m/60)+"h "+Math.round(m%60)+"m" : Math.round(m)+" min";
const TQ = [];
function toast(t){ if (TQ.length && TQ[TQ.length-1]===t) return; TQ.push(t); if (TQ.length > 4) TQ.splice(1,1); if (TQ.length===1) toastNext(); }
function toastNext(){ const el=$("#toast"), t = TQ[0]; if (t==null) return; el.innerHTML = icon("star")+esc(t); el.classList.add("on");
  setTimeout(()=>{ el.classList.remove("on"); setTimeout(()=>{ TQ.shift(); toastNext(); }, 320); }, TQ.length>1 ? 1600 : 2200); }

/* ================= voice: natural neural clips, device voice fallback ================= */
const AIDX = new Set();
fetch("sol-audio/index.json").then(r => r.ok ? r.json() : []).then(a => a.forEach(h => AIDX.add(h))).catch(() => {});
function akey(t){ t = String(t).split("|")[0].trim().replace(LBL,"").replace(/["“”«»]/g,""); return t.replace(/\s+/g," ").trim().toLowerCase(); }
function fnv64(s){ let h = 0xcbf29ce484222325n; const P = 0x100000001b3n, M = 0xffffffffffffffffn; for (const b of new TextEncoder().encode(s)) { h ^= BigInt(b); h = (h*P) & M; } return h.toString(16).padStart(16,"0"); }
const VA = new Audio(); VA.preload = "auto";
let voices = [];
function loadVoices(){ try { voices = speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang)); } catch(e) {} }
if ("speechSynthesis" in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function devVoice(){
  if (S.set.voice) { const v = voices.find(v => v.name === S.set.voice); if (v) return v; }
  const es = voices.filter(v => /es[-_]ES/i.test(v.lang));
  return es.find(v => /premium|enhanced|mónica|monica|google/i.test(v.name)) || es[0] || voices[0];
}
function stopVoice(){ VA._tok = (VA._tok||0)+1; try { VA.pause(); VA.onended = null; } catch(e) {} try { speechSynthesis.cancel(); } catch(e) {} }
function say(t, slow, onend){
  stopVoice(); if (!t) return; if (PCUR && !POD.paused) POD.pause();
  const h = fnv64(akey(t)), tok = VA._tok;
  if (S.set.voiceMode !== "device" && AIDX.has(h)) {
    const rate = (slow ? .7 : 1) * S.set.rate;   /* a new src resets playbackRate to defaultPlaybackRate, so set both and re-apply once playing */
    VA.defaultPlaybackRate = rate; VA.src = "sol-audio/"+h+".mp3"; VA.playbackRate = rate; VA.preservesPitch = VA.webkitPreservesPitch = true;
    VA.onplaying = () => { if (VA.playbackRate !== rate) VA.playbackRate = rate; };
    VA.onended = () => onend && onend();
    VA.play().catch(e => { if (VA._tok === tok && e?.name !== "AbortError") tts(t, slow, onend); }); return;
  }
  tts(t, slow, onend);
}
function tts(t, slow, onend){
  if (!("speechSynthesis" in window)) { onend && setTimeout(onend, 800); return; }
  const u = new SpeechSynthesisUtterance(first(t).replace(LBL,""));
  u.lang = "es-ES"; const v = devVoice(); if (v) { u.voice = v; u.lang = v.lang; }
  u.rate = (slow ? .62 : .95) * S.set.rate; if (onend) u.onend = onend;
  speechSynthesis.speak(u);
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
/* iPhone only plays sound after a tap: unlock both audio paths on the first one */
document.addEventListener("touchend", function unlock(){ try { VA.src = "data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQxAADB8AhSmxhIIEVCSiJrDCQBTcu3UrAIwUdkRgQbFAZC1CQEwTJ9mjRvBA4UOLD8nKVOWfh+UlK3z/177OXrfOdKl7pyn3Xf//WreyTRUoAWgBgkOAGbZHBgG1OF6zM82DWbZaUmMBptgQhGjsyYqc9ae9XFz280948NMBWInljyzsNRFLPWdnZGWrddDsjK1unuSrVN9jJsK8KuQtQCtMBjCEtImISdNKJOopIpBFpNSMbIHCSRpRR5iakjTiyzLhchUUBwCgyKiweBv/7UsQbg8isVNoMPMjAAAA0gAAABEVFGmgqK////9bP/6XCykxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq"; VA.play().then(()=>VA.pause()).catch(()=>{}); } catch(e) {}
  try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); } catch(e) {}
  try { ctx(); } catch(e) {}
  document.removeEventListener("touchend", unlock);
}, {once:true});

/* ================= sound design ================= */
let AC, OUT;
function ctx(){
  if (AC) return AC;
  AC = new (window.AudioContext||window.webkitAudioContext)();
  OUT = AC.createGain(); OUT.gain.value = .9;
  const dl = AC.createDelay(); dl.delayTime.value = .13; const fb = AC.createGain(); fb.gain.value = .28; const wet = AC.createGain(); wet.gain.value = .22;
  OUT.connect(AC.destination); OUT.connect(dl); dl.connect(fb).connect(dl); dl.connect(wet).connect(AC.destination);
  return AC;
}
function note(f, t, dur, {type="sine", vol=.16, attack=.008, glide=0}={}){
  const a = ctx(), o = a.createOscillator(), g = a.createGain(), s = a.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, s); if (glide) o.frequency.exponentialRampToValueAtTime(f*glide, s+dur);
  g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(vol, s+attack); g.gain.exponentialRampToValueAtTime(.0001, s+dur);
  o.connect(g).connect(OUT); o.start(s); o.stop(s+dur+.05);
}
const bell = (f, t, dur=.5, vol=.12) => { note(f,t,dur,{vol}); note(f*2,t,dur*.6,{vol:vol*.35}); note(f*3.01,t,dur*.35,{vol:vol*.12}); };
function sfx(kind, n=0){
  if (!S.set.sound) return;
  try {
    const up = Math.pow(2, Math.min(n,10)/12);   // combos climb in pitch
    switch (kind) {
      case "ok": bell(784*up,0,.35,.14); bell(1175*up,.08,.55,.14); note(2349*up,.16,.25,{vol:.04}); note(3136*up,.2,.2,{vol:.03}); break;
      case "bad": note(330,0,.22,{type:"triangle",vol:.1,glide:.85}); note(247,.12,.32,{type:"triangle",vol:.09,glide:.9}); break;
      case "tap": note(1400,0,.05,{vol:.035,attack:.002}); break;
      case "pair": bell(660*Math.pow(2,n/12),0,.3,.12); note(1320*Math.pow(2,n/12),.05,.2,{vol:.04}); break;
      case "flip": note(500,0,.12,{vol:.04,glide:1.8}); break;
      case "coin": bell(1568,0,.12,.06); bell(2093,.06,.25,.06); break;
      case "done": [523,659,784,1047].forEach((f,i)=>bell(f,i*.11,.6,.13)); [523,659,784].forEach(f=>note(f,.5,1.3,{type:"triangle",vol:.05,attack:.05})); [2093,2637,3136,4186].forEach((f,i)=>note(f,.55+i*.07,.3,{vol:.025})); break;
      case "ach": [784,988,1175,1568].forEach((f,i)=>bell(f,i*.09,.5,.11)); break;
    }
    if (navigator.vibrate && kind==="ok") navigator.vibrate(12); if (navigator.vibrate && kind==="bad") navigator.vibrate([30,40,30]);
  } catch(e) {}
}

/* ================= progress ================= */
const nid = (u,k) => u+"-"+k;
const isDone = (u,k) => !!S.done[nid(u,k)];
function unlocked(u,i){
  if (S.set.unlock || u < START) return true;          // Foundations are always open
  if (u === START && i === 0) return true;
  const p = i>0 ? [u,i-1] : [u-1,NODES.length-1]; return isDone(p[0], NODES[p[1]].k);
}
function current(){
  for (let u=START;u<U.length;u++) for (let i=0;i<NODES.length;i++) if (!isDone(u,NODES[i].k)) return [u,i];
  for (let u=0;u<START;u++) for (let i=0;i<NODES.length;i++) if (!isDone(u,NODES[i].k)) return [u,i];
  return null;
}
function streak(){ let d = new Date(), n = 0; if (!S.days[dstr(d)]) d.setDate(d.getDate()-1); while (S.days[dstr(d)]) { n++; d.setDate(d.getDate()-1); } return n; }
function addXP(n){ const before = (S.days[today()]||0) >= S.set.goal; S.xp += n; S.days[today()] = (S.days[today()]||0)+n; save(); header(); if (!before && S.days[today()] >= S.set.goal) setTimeout(()=>{ toast("Daily goal reached! ¡Fantástico!"); sfx("ach"); }, 900); }
function header(){
  $("#streak").textContent = streak(); $("#xp").textContent = S.xp;
  $("#ringp").setAttribute("stroke-dashoffset", 94.2*(1-Math.min(1,(S.days[today()]||0)/S.set.goal)));
}
const unitsDone = () => U.filter((_,u) => isDone(u,"test")).length;
const inputMin = () => (S.input.listen + S.input.read);
function addInput(kind, min){ S.input[kind] += min; lg().in += min; save(); }
const ACH = [
  ["first","First steps","Finish your first lesson",()=>S.cnt.lessons>=1],
  ["streak3","Warming up","Reach a 3-day streak",()=>streak()>=3],
  ["streak7","On fire","Reach a 7-day streak",()=>streak()>=7],
  ["streak30","Unstoppable","Reach a 30-day streak",()=>streak()>=30],
  ["perfect","Flawless","Finish a lesson with no mistakes",()=>S.cnt.perfect>=1],
  ["plan","Full day","Complete the whole daily plan",()=>Object.values(S.log).some(l=>l.bonus)],
  ["speak","Chatterbox","Pass 25 speaking exercises",()=>S.cnt.speak>=25],
  ["cards","Memory palace","Review 250 flashcards",()=>S.cnt.review>=250],
  ["miner","Word collector","Add 20 of your own cards",()=>S.mine.length>=20],
  ["story1","Bookworm","Finish 5 stories",()=>S.cnt.stories>=5],
  ["chap","Scholar","Study 5 textbook chapters",()=>S.cnt.chapters>=5],
  ["in10","All ears","10 hours of listening and reading",()=>inputMin()>=600],
  ["in50","Immersed","50 hours of listening and reading",()=>inputMin()>=3000],
  ["a2go","Into A2","Start Section 2",()=>isDone(START,"learn")],
  ["half","Halfway there","Complete half the units",()=>unitsDone()>=Math.ceil(U.length/2)],
  ["b1","B1 bound","Complete every unit",()=>unitsDone()>=U.length],
  ["xp1000","Dedicated","Earn 1,000 XP",()=>S.xp>=1000],
  ["xp5000","Devoted","Earn 5,000 XP",()=>S.xp>=5000]];
function checkAch(){
  const got = []; ACH.forEach(([id,n,,f]) => { if (!S.ach[id] && f()) { S.ach[id] = today(); got.push(n); } });
  if (got.length) { save(); got.forEach((n,i) => setTimeout(() => { toast("Achievement: "+n); sfx("ach"); }, 900+i*2300)); }
}
/* daily plan, based on the research note: lesson + flashcards + input + speaking */
const PLAN = [
  {id:"lesson", t:"Do one lesson", m:10, done:()=>lg().l>=1, go:()=>{ const c=current(); if (c) startLesson(c[0], NODES[c[1]].k); }},
  {id:"flashcards", t:"Review your flashcards", m:10, done:()=>lg().c>=10 || (lg().c>0 && queueCounts(activeDecks()).total===0), go:()=>study(activeDecks())},
  {id:"input", t:"Listen or read for 15 minutes", m:15, done:()=>lg().in>=15, go:()=>show(lg().in%2? "listen":"read")},
  {id:"shadowing", t:"Speak: shadow or do 5 speaking reps", m:5, done:()=>lg().sp>=5, go:()=>{ const c=current(), all = [...Array(U.length).keys()].reverse(), u = [c?c[0]:-1, ...all].find(x => x>=0 && unlocked(x,2)); if (u==null) { const k=c||[START,0]; toast("Unlock a Speak lesson first"); startLesson(k[0], NODES[k[1]].k); return; } startLesson(u, "speak"); }}];
PLAN.forEach(p => { const r = (TIPS.plan||[]).find(x=>x.id===p.id); p.why = r ? r.why : ""; });
function planCheck(){
  const L = lg(); if (!L.bonus && PLAN.every(p=>p.done())) { L.bonus = 1; save(); addXP(20); setTimeout(()=>{ toast("Daily plan complete! +20 XP"); sfx("done"); confetti(); checkAch(); }, 1200); }
}

/* ================= flashcards (Anki-style SM-2) ================= */
const LEARN_STEPS = [1, 10];   // minutes
const MIN = 60e3, DAY = 864e5;
function deckList(){
  return [{id:"lesson", title:"My lesson words", desc:"Words from the lessons you've done", level:"You", cards:S.lw.map(([es,en,u])=>[es,en,"",""])},
          ...DECKS,
          {id:"mine", title:"My cards", desc:"Words you've added yourself, from stories or by hand", level:"You", cards:S.mine}];
}
const deckById = id => deckList().find(d => d.id === id);
function deckCards(d){
  const out = [];
  d.cards.forEach(c => {
    if (S.set.dir !== "en") out.push({id:d.id+":"+c[0], es:c[0], en:c[1], ex:c[2], exEn:c[3], rev:false, deck:d.id});
    if (S.set.dir !== "es") out.push({id:d.id+":"+c[0]+":r", es:c[0], en:c[1], ex:c[2], exEn:c[3], rev:true, deck:d.id});
  });
  return out;
}
const activeDecks = () => deckList().filter(d => S.deckOn[d.id] && d.cards.length).map(d=>d.id);
const endOfDay = () => { const d = new Date(); d.setHours(23,59,59,999); return d.getTime(); };
function queueCounts(ids){
  const now = Date.now(), eod = endOfDay(); let n=0, l=0, r=0;
  const newLeft = Math.max(0, S.set.newPerDay + (lg().xn||0) - lg().nw);
  ids.forEach(id => deckCards(deckById(id)||{cards:[]}).forEach(c => { const st = S.cards[c.id]; if (!st) n++; else if (st.q===1||st.q===3) { if (st.due <= now + 20*MIN) l++; } else if (st.due <= eod) r++; }));
  n = Math.min(n, newLeft); return {n, l, r, total:n+l+r};
}
function ivlLabel(ms){ if (ms < 3600e3) return Math.max(1,Math.round(ms/MIN))+"m"; if (ms < DAY) return Math.round(ms/3600e3)+"h"; const d = ms/DAY; return d < 30 ? Math.round(d)+"d" : d < 365 ? (d/30).toFixed(1).replace(".0","")+"mo" : (d/365).toFixed(1)+"y"; }
function nextState(st, r, fz = Math.random()){   // r: 0 again, 1 hard, 2 good, 3 easy → returns new state
  const now = Date.now(); st = st ? {...st} : {q:0, ivl:0, ease:2.5, step:0, lapses:0, reps:0, due:now};
  st.reps++;
  if (st.q === 0 || st.q === 1) {               // new / learning
    if (r === 0) { st.q = 1; st.step = 0; st.due = now + LEARN_STEPS[0]*MIN; }
    else if (r === 1) { st.q = 1; st.due = now + (st.step===0 ? 6 : LEARN_STEPS[st.step]*1.5)*MIN; }
    else if (r === 2) { st.step = st.q === 0 ? 1 : st.step+1; st.q = 1;
      if (st.step >= LEARN_STEPS.length) { st.q = 2; st.ivl = 1; st.due = now + DAY; } else st.due = now + LEARN_STEPS[st.step]*MIN; }
    else { st.q = 2; st.ivl = 4; st.due = now + 4*DAY; }
  } else if (st.q === 3) {                       // relearning
    if (r === 0) st.due = now + 10*MIN;
    else { st.q = 2; st.ivl = Math.max(1, st.ivl); st.due = now + st.ivl*DAY; }
  } else {                                        // review
    if (r === 0) { st.q = 3; st.lapses++; st.ease = Math.max(1.3, st.ease-.2); st.ivl = Math.max(1, Math.round(st.ivl*.5)); st.due = now + 10*MIN; }
    else {
      if (r === 1) { st.ivl = Math.max(st.ivl+1, st.ivl*1.2); st.ease = Math.max(1.3, st.ease-.15); }
      if (r === 2) st.ivl = Math.max(st.ivl+1, st.ivl*st.ease);
      if (r === 3) { st.ivl = Math.max(st.ivl+2, st.ivl*st.ease*1.3); st.ease += .15; }
      st.ivl = Math.round(st.ivl * (1 + (fz-.5)*.08));
      st.due = now + st.ivl*DAY;
    }
  }
  return st;
}
function preview(st, r, fz){ const n = nextState(st, r, fz); n.reps--; return ivlLabel(n.due - Date.now()); }
function study(ids, title){
  if (!ids.length) { toast("Turn on at least one deck first"); return; }
  const now = Date.now(), eod = endOfDay(), all = ids.flatMap(id => deckCards(deckById(id)||{cards:[]}));
  const newLeft = Math.max(0, S.set.newPerDay + (lg().xn||0) - lg().nw);
  let fresh = all.filter(c => !S.cards[c.id]).slice(0, newLeft); fresh = [...fresh.filter(c=>!c.rev), ...fresh.filter(c=>c.rev)];   /* don't show a word and its reverse back to back */
  const rev = shuffle(all.filter(c => S.cards[c.id] && S.cards[c.id].q===2 && S.cards[c.id].due <= eod));
  const lrn = () => all.filter(c => S.cards[c.id] && (S.cards[c.id].q===1||S.cards[c.id].q===3));
  let done = 0, flip = false, card = null, again = 0, paid = 0, fz = .5; const t0 = Date.now();
  const pay = () => { const n = done - paid; if (n <= 0) return 0; paid = done; const xp = Math.max(2, Math.round(n/2)); addXP(xp); S.cnt.review += n; save(); checkAch(); planCheck(); return xp; };
  const nextCard = () => {
    const n = Date.now(), L = lrn().sort((a,b)=>S.cards[a.id].due - S.cards[b.id].due);
    if (L.length && S.cards[L[0].id].due <= n) return L[0];
    if (rev.length) return rev.shift();
    if (fresh.length) return fresh.shift();
    if (L.length && S.cards[L[0].id].due <= n + 20*MIN) return L[0];
    return null;
  };
  openOv(title || "Flashcards", "");
  const draw = () => {
    card = nextCard(); flip = false; fz = Math.random();
    const box = $("#ovb .in");
    if (!card) {
      pay(); const xp = Math.max(2, Math.round(done/2)); if (done) { sfx("done"); confetti(); }
      const unseen = all.filter(c => !S.cards[c.id]).length, later = lrn().length;
      box.innerHTML = `<div class="done-screen">${sol("m")}<h1>${done?"¡Hecho!":"All caught up"}</h1><p class="muted" style="font-weight:700">${done?`${done} review${done>1?"s":""} in ${Math.max(1,Math.round((Date.now()-t0)/60000))} min · +${xp} XP`:unseenAll(all)&&lg().nw?`You've done today's ${lg().nw} new cards and nothing is due for review yet.`:unseenAll(all)?`Nothing is due for review right now.`:`You've seen every card in ${ids.length>1?"these decks":"this deck"} and nothing is due yet.`}</p>
        ${done?`<p class="muted">Retention this session: ${Math.round(100*(done-again)/done)}%</p>`:""}
        ${later?`<p class="muted">${later} card${later>1?"s are":" is"} still being learned and will come back in a few minutes.</p>`:""}
        <div class="row" style="justify-content:center">${unseen?`<button class="btn blue" id="fcmore">Learn 10 more new cards</button>`:""}<button class="btn ${unseen?"ghost":""}" id="fcend">Done</button></div></div>`;
      $("#fcend").onclick = closeOv;
      if ($("#fcmore")) $("#fcmore").onclick = () => { lg().xn = (lg().xn||0) + 10; save(); study(ids, title); };
      return;
    }
    const c = queueCounts(ids), st = S.cards[card.id];
    const front = card.rev ? `<div class="mean" style="font-size:30px">${esc(card.en)}</div><div class="muted" style="font-weight:700">Say it in Spanish</div>` : `<div class="big">${esc(card.es)}</div>`;
    box.innerHTML = `<div class="cnt" style="justify-content:center"><span class="n">${c.n}</span><span class="l">${c.l}</span><span class="d">${c.r}</span></div>
      <div class="fcard" id="fc">${front}<div id="back" hidden><hr>${card.rev?`<div class="big">${esc(card.es)}</div>`:`<div class="mean">${esc(card.en)}</div>`}
        ${card.ex?`<div class="exs">${esc(card.ex)} <button class="say" style="width:34px;height:34px;vertical-align:middle" data-say="${esc(card.ex)}" aria-label="Play example">${icon("spk")}</button></div><div class="exe">${esc(card.exEn)}</div>`:""}</div>
        <div class="muted" id="hint" style="font-weight:700;margin-top:10px">Try to recall it, then tap to show</div></div>
      <div id="rb"></div>
      ${matchMedia("(hover:hover)").matches?`<p class="muted" style="text-align:center;font-size:14px">Keys: space to show, then 1–4</p>`:""}`;
    if (!card.rev) say(card.es);
    $("#fc").onclick = e => { if (e.target.closest(".say")) return; show2(); };
  };
  const show2 = () => {
    if (flip) return; flip = true; sfx("flip");
    $("#back").hidden = false; $("#hint").hidden = true; if (card.rev) say(card.es);
    const st = S.cards[card.id];
    $("#rb").innerHTML = `<div class="rate">${[["a","Again"],["h","Hard"],["g","Good"],["e","Easy"]].map(([k,n],i)=>`<button class="${k}" data-r="${i}">${n}<small>${preview(st,i,fz)}</small></button>`).join("")}</div>`;
    $("#rb").onclick = e => { const b = e.target.closest("[data-r]"); if (b) rate(+b.dataset.r); };
  };
  const rate = r => {
    if (!S.cards[card.id]) lg().nw++;
    S.cards[card.id] = nextState(S.cards[card.id], r, fz); done++; lg().c++; if (r===0) again++;
    save(); sfx(r===0 ? "tap" : "coin"); draw();
  };
  OV.onclose = pay;
  OV.key = e => { if (e.key===" " || e.key==="Enter") { e.preventDefault(); flip ? rate(2) : show2(); } else if (flip && /^[1-4]$/.test(e.key)) rate(+e.key-1); };
  draw();
}

/* ================= exercises & lessons ================= */
function addMiss(m){ const k = JSON.stringify(m); if (!S.miss.some(x => JSON.stringify(x)===k)) { S.miss.push(m); if (S.miss.length>80) S.miss.shift(); save(); } }
function dropMiss(m){ if (!m) return; const k = JSON.stringify(m); S.miss = S.miss.filter(x => JSON.stringify(x)!==k); save(); }
const allEnToks = u => U[u].sents.flatMap(s => toks(s[1]));
const allEsToks = u => U[u].sents.flatMap(s => toks(s[0]));
const distract = (pool, ans, n) => pick([...new Set(pool.filter(w => !ans.map(x=>x.toLowerCase()).includes(w.toLowerCase())))], n);
function exMC(u, vi, dir){
  const cw = e => new Set(strip(e.toLowerCase()).split(/[^a-z]+/).filter(w => w.length>3 && !/^(something|someone)$/.test(w)));
  const v = U[u].vocab[vi], mine = cw(v[1]), others = pick(U[u].vocab.filter((o,i)=>i!==vi && ![...cw(o[1])].some(w=>mine.has(w))),3);   /* no near-synonyms as wrong answers */
  if (dir === "es") return {t:"mc", u, m:{u,v:vi}, h:"What does this mean?", audio:v[0], show:v[0], opts:shuffle([v[1],...others.map(o=>o[1])]), a:v[1]};
  return {t:"mc", u, m:{u,v:vi}, h:`How do you say “${v[1]}”?`, opts:shuffle([v[0],...others.map(o=>o[0])]), a:v[0], speakOpts:true};
}
const exMatch = (u, items) => ({t:"match", u, h:"Tap the matching pairs", pairs:items});
function exTiles(u, si, dir){
  const s = U[u].sents[si];
  if (dir === "en") { const ans = toks(s[1]); return {t:"tiles", u, m:{u,s:si}, h:"Translate this sentence", show:first(s[0]), audio:s[0], tiles:shuffle([...ans,...distract(allEnToks(u),ans,3)]), acc:alts(s[1]), es:false}; }
  const ans = toks(s[0]); return {t:"tiles", u, m:{u,s:si}, h:"Write this in Spanish", show:first(s[1]), tiles:shuffle([...ans,...distract(allEsToks(u),ans,3)]), acc:alts(s[0]), es:true};
}
function exListenTiles(u, si){ const s = U[u].sents[si], ans = toks(s[0]); return {t:"tiles", u, m:{u,s:si}, h:"Tap what you hear", listen:true, audio:s[0], tiles:shuffle([...ans,...distract(allEsToks(u),ans,3)]), acc:alts(s[0]), es:true, en:first(s[1])}; }
const exType = (u, si) => { const s = U[u].sents[si]; return {t:"type", u, m:{u,s:si}, h:"Type this in Spanish", show:first(s[1]), acc:alts(s[0])}; };
const exListen = (u, si) => { const s = U[u].sents[si]; return {t:"type", u, m:{u,s:si}, h:"Type what you hear", listen:true, audio:s[0], acc:alts(s[0]), en:first(s[1])}; };
const exCloze = (u, ci) => { const c = U[u].cloze[ci]; return {t:"cloze", u, m:{u,c:ci}, h:"Fill in the blank", c:c[0], opts:shuffle(c[2]), a:c[1], en:c[3]}; };
const exSpeak = (u, si) => { const s = U[u].sents[si]; return {t:"speak", u, m:{u,s:si}, h:"Say this out loud", target:first(s[0]), en:first(s[1])}; };
const idx = a => a.map((_,i)=>i);
function fromMiss(m){ if (m.v !== undefined) return exMC(m.u, m.v, rand(["es","en"])); if (m.c !== undefined) return exCloze(m.u, m.c); return rand([exType, exTiles, exListen])(m.u, m.s, "es"); }
const BUILD = {
  learn(u){
    const q = [], T = U[u].teach, V = idx(U[u].vocab), groups = [];
    for (let i=0;i<V.length;i+=4) groups.push(V.slice(i,i+4));
    for (let i=0;i<Math.max(T.length, groups.length);i++){
      if (T[i]) q.push({t:"teach", u, card:T[i]});
      if (groups[i]) { groups[i].forEach(vi => q.push({t:"word", u, v:U[u].vocab[vi]})); q.push(groups[i].length>2 ? exMatch(u, groups[i].map(vi=>U[u].vocab[vi])) : exMC(u, groups[i][0], "es")); }
    }
    pick(V,3).forEach((vi,i) => q.push(exMC(u, vi, i%2?"es":"en")));
    return q;
  },
  practice(u){ const V = shuffle(idx(U[u].vocab)), Sn = shuffle(idx(U[u].sents)), C = shuffle(idx(U[u].cloze));
    return shuffle([exMC(u,V[0],"es"), exMC(u,V[1],"en"), exTiles(u,Sn[0],"en"), exTiles(u,Sn[1],"es"), exTiles(u,Sn[2],"en"), exCloze(u,C[0]), exCloze(u,C[1]), exListen(u,Sn[3]), exListenTiles(u,Sn[4]), exType(u,Sn[5]), exMC(u,V[2],"es")]).concat([exMatch(u, pick(U[u].vocab,5))]); },
  speak(u){ const Sn = shuffle(idx(U[u].sents)); return [exSpeak(u,Sn[0]), exListenTiles(u,Sn[1]), exSpeak(u,Sn[2]), exSpeak(u,Sn[3]), exListen(u,Sn[4]), exSpeak(u,Sn[5]), exSpeak(u,Sn[6]), exListenTiles(u,Sn[7])]; },
  read(u){
    const R = U[u].reading, q = [{t:"passage", u, R}];
    R.qs.forEach(([h,opts,a]) => q.push({t:"mc", u, h, R, opts:shuffle(opts), a:opts[a]}));
    pick(R.lines.filter(l => l[0].replace(LBL,"").split(" ").length <= 12 && l[1].replace(LBL,"").split(" ").length <= 12),2).forEach(l => { const es = l[0].replace(LBL,""), ans = toks(l[1].replace(LBL,"")); q.push({t:"tiles", u, h:"Translate this line", show:es, audio:l[0], tiles:shuffle([...ans,...distract(allEnToks(u),ans,3)]), acc:[l[1].replace(LBL,"")], es:false}); });
    return q;
  },
  write(u){ const Sn = shuffle(idx(U[u].sents)), C = shuffle(idx(U[u].cloze)); return [exType(u,Sn[0]), exType(u,Sn[1]), {t:"clozetype", u, m:{u,c:C[0]}, h:"Type the missing word", c:U[u].cloze[C[0]]}, exType(u,Sn[2]), {t:"free", u, W:U[u].write}]; },
  watch(u){ const V = shuffle(idx(U[u].vocab)), C = shuffle(idx(U[u].cloze)); return [{t:"video", u}, {t:"teach", u, card:U[u].teach[U[u].teach.length>1?1:0], recap:true}, exCloze(u,C[0]), exMC(u,V[0],"es"), exCloze(u,C[1]), exMC(u,V[1],"en")]; },
  test(u){ const V = shuffle(idx(U[u].vocab)), Sn = shuffle(idx(U[u].sents)), C = shuffle(idx(U[u].cloze));
    return shuffle([exMC(u,V[0],"es"), exMC(u,V[1],"en"), exTiles(u,Sn[0],"en"), exTiles(u,Sn[1],"es"), exType(u,Sn[2]), exType(u,Sn[3]), exListen(u,Sn[4]), exListenTiles(u,Sn[5]), exCloze(u,C[0]), exCloze(u,C[1]), exCloze(u,C[2]), exSpeak(u,Sn[6]), exMC(u,V[2],"es")]).concat([exMatch(u,pick(U[u].vocab,5))]); },
  mistakes(){ return pick(S.miss, 12).map(fromMiss); }
};

/* ================= lesson engine ================= */
let L = null;
function startLesson(u, k){
  stopVoice(); if (k==="mistakes" && !S.miss.length) { toast("No mistakes to fix. Nice!"); return; }
  const qs = BUILD[k](u);
  L = {u, k, queue:qs, i:0, wrong:0, graded:0, combo:0, max:0, t0:Date.now(), state:"ask"};
  $("#lesson").classList.add("on"); document.body.style.overflow="hidden"; render();
}
function quit(){ if (L && L.state!=="end" && L.i>0 && !L.quitArm) { L.quitArm = true; toast("Tap X again to quit this lesson"); setTimeout(()=>{ if (L) L.quitArm=false; },2500); return; } closeLesson(); }
function closeLesson(){ L=null; $("#lesson").classList.remove("on"); document.body.style.overflow=""; stopVoice(); stopRec(); show(tab); }
const Q = () => L.queue[L.i];
const setFoot = (mode, html) => { $("#lfoot").className = mode||""; $("#fb").innerHTML = html||""; };
const setGo = (label, enabled, cls) => { const b=$("#go"); b.textContent=label; b.disabled=!enabled; b.className="btn "+(cls||""); };
function bar(){ $("#bar i").style.width = (100*L.i/L.queue.length)+"%"; $("#combo").innerHTML = L.combo>=3 ? `<span class="popin" style="display:inline-flex;align-items:center;gap:2px">${icon("flame")}${L.combo}</span>` : ""; }
function render(){
  bar(); const q = Q(); L.state="ask"; L.ready=false; L.val=null; L.spTry=0; setFoot(""); $("#skip").hidden = true;
  const el = $("#q"); el.innerHTML = ""; $("#lbody").scrollTop = 0;
  R[q.t](q, el);
  if (["teach","word","passage","video"].includes(q.t)) setGo(q.t==="video"?"I've watched it":"Continue", q.t!=="video" || L.watchOK, "");
  else setGo("Check", !!L.ready);
}
const ready = v => { L.ready = v; if (L.state==="ask") $("#go").disabled = !v; };
const sayBtns = t => `<button class="say" data-say="${esc(t)}" aria-label="Play audio">${icon("spk")}</button><button class="say slow" data-slow="${esc(t)}" aria-label="Play slowly">${icon("turtle")}</button>`;
let VG;
function wordGloss(k){
  if (!VG) { VG = {}; const add = (es,en) => { const n = norm(es); if (!VG[n]) VG[n] = en; const p = n.split(" "); if (p.length===2 && ["el","la","los","las"].includes(p[0]) && !VG[p[1]]) VG[p[1]] = en; };
    U.forEach(un => un.vocab.forEach(([es,en]) => add(es,en))); DECKS.forEach(d => d.cards.forEach(c => add(c[0], c[1]))); }
  return GL[k] || VG[k];
}
function glossify(s, extra){ let n = 0, prev = ""; const lab = LBL.test(s); return esc(s).split(/(\s+)/).map(w => { const k = norm(w.replace(/&#39;|&quot;|&amp;|&lt;|&gt;/g,"")); if (!k) { if (w.trim()) prev = w; return w; } const g = (extra && extra[k]) || wordGloss(k), i = n++, starts = i === 0 || /[.!?…:](&quot;|&#39;|»|”)?$/.test(prev); prev = w; if (i === 0 && lab) return w; if (!starts && !g && /^[^a-záéíóúñü]*[A-ZÁÉÍÓÚÑ]/.test(w)) return w; return `<span class="w${extra&&extra[k]?" k":""}" data-w="${esc(k)}"${g?` data-g="${esc(g)}"`:""}>${w}</span>`; }).join(""); }
const R = {
  teach(q, el){
    const c = q.card;
    el.innerHTML = `<h2>${q.recap?"Recap: ":""}${esc(c.h)}</h2>${teachHTML(c, true)}`;
  },
  word(q, el){ el.innerHTML = `<span class="new">New word</span><div class="word"><div class="es">${esc(q.v[0])}</div><div class="en">${esc(q.v[1])}</div><div class="row" style="justify-content:center;margin-top:14px">${sayBtns(q.v[0])}</div></div>`; setTimeout(()=>say(q.v[0]),250); },
  mc(q, el){
    el.innerHTML = (q.R ? passageHTML(q.R) : "") + `<h2>${esc(q.h)}</h2>` + (q.show ? `<div class="bubble">${sol()}<div class="sp">${esc(q.show)}</div>${q.audio?sayBtns(q.audio):""}</div>` : "") +
      `<div class="choices">${q.opts.map((o,i)=>`<button class="ch" data-o="${esc(o)}"><span class="k">${i+1}</span>${esc(o)}</button>`).join("")}</div>`;
    el.querySelectorAll(".ch").forEach(b => b.onclick = () => { el.querySelectorAll(".ch").forEach(x=>x.classList.remove("sel")); b.classList.add("sel"); L.val=b.dataset.o; if(q.speakOpts) say(b.dataset.o); sfx("tap"); ready(true); });
    if (q.audio) setTimeout(()=>say(q.audio),300);
  },
  cloze(q, el){
    el.innerHTML = `<h2>${esc(q.h)}</h2><div class="bubble">${sol()}<div class="sp">${esc(q.c).replace("___",'<u style="text-decoration-thickness:3px">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u>')}</div></div><p class="muted" style="margin-top:-8px">${esc(q.en)}</p><div class="choices">${q.opts.map((o,i)=>`<button class="ch" data-o="${esc(o)}"><span class="k">${i+1}</span>${esc(o)}</button>`).join("")}</div>`;
    el.querySelectorAll(".ch").forEach(b => b.onclick = () => { el.querySelectorAll(".ch").forEach(x=>x.classList.remove("sel")); b.classList.add("sel"); L.val=b.dataset.o; sfx("tap"); ready(true); });
  },
  clozetype(q, el){
    const c = q.c;
    el.innerHTML = `<h2>${esc(q.h)}</h2><p class="muted">${esc(c[3])}</p><div class="bubble">${sol()}<div class="sp">${esc(c[0]).replace("___",'<input type="text" id="ct" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:9em;display:inline-block;padding:6px 10px;font-size:18px">')}</div></div>${accBar()}`;
    const i = $("#ct"); i.oninput = () => { L.val=i.value; ready(!!i.value.trim()); }; i.onkeydown = e => { if (e.key==="Enter" && L.ready) { e.preventDefault(); $("#go").click(); } }; i.focus(); bindAcc(i);
  },
  tiles(q, el){
    el.innerHTML = `<h2>${esc(q.h)}</h2>` + (q.listen ? `<div class="row" style="justify-content:center;margin:10px 0 18px">${sayBtns(q.audio)}</div>` : `<div class="bubble">${sol()}<div class="sp">${q.es?esc(q.show):glossify(q.show)}</div>${q.audio?sayBtns(q.audio):""}</div>`) +
      `<div class="line" id="ln"></div><div class="bank" id="bk">${q.tiles.map((t,i)=>`<button class="tk" data-i="${i}">${esc(t)}</button>`).join("")}</div>`;
    const picked = [], ln = $("#ln");
    const draw = () => { ln.innerHTML = picked.map(i=>`<button class="tk" data-p="${i}">${esc(q.tiles[i])}</button>`).join(""); el.querySelectorAll("#bk .tk").forEach(b=>b.classList.toggle("used", picked.includes(+b.dataset.i))); L.val = picked.map(i=>q.tiles[i]).join(" "); ready(picked.length>0); };
    el.querySelector("#bk").onclick = e => { const b=e.target.closest(".tk"); if(!b||L.state!=="ask"||picked.includes(+b.dataset.i))return; picked.push(+b.dataset.i); if(q.es) say(q.tiles[+b.dataset.i]); sfx("tap"); draw(); };
    ln.onclick = e => { const b=e.target.closest(".tk"); if(!b||L.state!=="ask")return; picked.splice(picked.indexOf(+b.dataset.p),1); sfx("tap"); draw(); };
    if (q.audio) setTimeout(()=>say(q.audio),300);
  },
  type(q, el){
    el.innerHTML = `<h2>${esc(q.h)}</h2>` + (q.listen ? `<div class="row" style="justify-content:center;margin:10px 0 18px">${sayBtns(q.audio)}</div>` : `<div class="bubble">${sol()}<div class="sp">${esc(q.show)}</div></div>`) +
      `<textarea id="ta" rows="3" placeholder="Type in Spanish" autocomplete="off" autocapitalize="off" spellcheck="false" lang="es"></textarea>${accBar()}`;
    const ta = $("#ta"); ta.oninput = () => { L.val = ta.value; ready(!!ta.value.trim()); }; ta.onkeydown = e => { if (e.key==="Enter"&&!e.shiftKey){ e.preventDefault(); if(L.ready) $("#go").click(); } };
    bindAcc(ta); setTimeout(()=>ta.focus(),50); if (q.audio) setTimeout(()=>say(q.audio),300);
  },
  match(q, el){
    const L2 = shuffle(q.pairs), R2 = shuffle(q.pairs);
    el.innerHTML = `<h2>${esc(q.h)}</h2><div class="pairs"><div class="col">${L2.map(p=>`<button class="ch" data-es="${esc(p[0])}" data-s="l">${esc(p[0])}</button>`).join("")}</div><div class="col">${R2.map(p=>`<button class="ch" data-es="${esc(p[0])}" data-s="r">${esc(p[1])}</button>`).join("")}</div></div>`;
    let sel = null, left = q.pairs.length, got = 0; L.matchErr = 0;
    el.querySelectorAll(".ch").forEach(b => b.onclick = () => {
      if (b.dataset.s==="l") say(b.dataset.es);
      if (!sel || sel.dataset.s===b.dataset.s) { el.querySelectorAll(".ch.sel").forEach(x=>x.classList.remove("sel")); b.classList.add("sel"); sel=b; return; }
      if (sel.dataset.es===b.dataset.es) { [sel,b].forEach(x=>{x.classList.remove("sel");x.classList.add("right");setTimeout(()=>{x.classList.remove("right");x.classList.add("gone")},350)}); sfx("pair", got++*2); sel=null; if(--left===0){ L.val="done"; ready(true); setTimeout(()=>$("#go").click(),450);} }
      else { [sel,b].forEach(x=>{x.classList.remove("sel");x.classList.add("wrong","shake");setTimeout(()=>x.classList.remove("wrong","shake"),450)}); L.matchErr++; sfx("bad"); sel=null; }
    });
  },
  speak(q, el){
    el.innerHTML = `<h2>${esc(q.h)}</h2><div class="bubble">${sol()}<div class="sp">${glossify(q.target)}</div>${sayBtns(q.target)}</div><p class="muted" style="margin-top:-6px">${esc(q.en)}</p>
      ${SR ? `<button class="mic" id="mic" aria-label="Tap and speak">${icon("mic")}</button><p class="heard" id="heard">Tap the mic and say it</p>` : `<div class="banner">Your browser can't check speech here (Chrome on a Mac works best). Say it out loud, compare with the audio, then tap Check.</div>`}`;
    if (!SR) { L.val = "self"; ready(true); } else { $("#mic").onclick = () => listen(q); $("#skip").hidden = false; }
    setTimeout(()=>say(q.target),300);
  },
  passage(q, el){ el.innerHTML = `<h2>${esc(q.R.title)}</h2><p class="muted">Tap any word for its meaning and tap <b>EN</b> to check a line. Press play to hear it.</p>${passageHTML(q.R, true)}`; },
  video(q, el){
    const vs = U[q.u].videos || [], v = vs[0];
    if (!v) { el.innerHTML = `<h2>Watch</h2><p>No video for this unit yet.</p>`; L.watchOK = true; return; }
    el.innerHTML = `<h2>Watch: ${esc(v.t)}</h2><p class="muted" style="margin-top:-8px">${esc(v.ch)}${v.note?" · "+esc(v.note):""}</p>${videoHTML(v.id)}
      <p><a href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener">Open on YouTube</a> if it won't play here. Tip: turn on Spanish subtitles (CC).</p>
      <div class="card"><h3>Watch for</h3><p style="margin:0">${U[q.u].teach.map(t=>esc(t.h)).join(" · ")}</p></div>
      ${vs.length>1 ? `<details><summary>More videos for this unit</summary>${vs.slice(1).map(x=>`<p><b>${esc(x.t)}</b><br><span class="muted">${esc(x.ch)}${x.note?" · "+esc(x.note):""}</span></p>${videoHTML(x.id)}`).join("")}</details>`:""}`;
    bindVideos(el); L.watchOK = false;
    const ok = () => { if (L && Q()===q && !L.watchOK) { L.watchOK=true; setGo("I've watched it", true); } };
    setTimeout(ok, 20000); el.querySelector(".video").addEventListener("click", () => setTimeout(ok, 8000), {once:true});
  },
  free(q, el){
    const W = q.W;
    el.innerHTML = `<h2>Your turn to write</h2><div class="teach"><p style="margin:0">${esc(W.prompt)}</p></div>
      <div class="checks" id="chk">${W.must.map(m=>`<div><span class="dot">✓</span>Include ${esc(m[0])}</div>`).join("")}<div><span class="dot">✓</span>At least ${W.min} words</div></div>
      <textarea id="ta" rows="6" placeholder="Escribe aquí…" lang="es" spellcheck="false"></textarea>${accBar()}<div id="wfb"></div>`;
    const ta = $("#ta"); bindAcc(ta);
    ta.oninput = () => { L.val=ta.value; const r=freeCheck(W,ta.value); el.querySelectorAll("#chk .dot").forEach((d,i)=>d.classList.toggle("y", r.flags[i])); ready(ta.value.trim().split(/\s+/).length>=3); };
  }
};
function teachHTML(c, playable){
  return `<div class="teach"><p>${c.p}</p>${c.tbl ? `<div class="scroll"><table>${c.tbl.map(r=>`<tr>${r.map(x=>`<td>${x && playable && /[a-záéíóúñ]/i.test(x) && !/^(I|you|he \/ she|she|it|we|they|you all|masculine|feminine|singular|plural|m|f)\b/i.test(x) ? `<span data-say="${esc(x)}" style="cursor:pointer">${esc(x)}</span>` : esc(x)}</td>`).join("")}</tr>`).join("")}</table></div>` : ""}
    ${(c.ex||[]).map(([es,en])=>`<div class="ex"><button class="say" data-say="${esc(es)}" aria-label="Play">${icon("spk")}</button><div><b>${esc(es)}</b><br><span>${esc(en)}</span></div></div>`).join("")}</div>`;
}
function passageHTML(Rd, full){
  return `<div class="passage">${full?`<div class="row" style="margin-bottom:8px"><button class="say" data-seq="1" aria-label="Play all">${icon("spk")}</button><button class="btn ghost sm" data-trall>Show all English</button></div>`:""}
    ${Rd.lines.map(([es,en])=>`<span class="s" data-line="${esc(es)}">${glossify(es)} <button class="btn ghost sm" style="min-height:28px;padding:0 8px;font-size:12px" data-tr>EN</button><em hidden>${esc(en)}</em></span>`).join("")}</div>`;
}
const videoHTML = id => `<div class="video" data-v="${id}"><button class="thumb" style="background-image:url(https://i.ytimg.com/vi/${id}/hqdefault.jpg)" aria-label="Play video"><span>${icon("play")}</span></button></div>`;
function bindVideos(el){ el.querySelectorAll(".video").forEach(v => { const t = v.querySelector(".thumb"); if (t) t.onclick = () => { pausePod(); v.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${v.dataset.v}?autoplay=1&rel=0&cc_load_policy=1&cc_lang_pref=es&hl=en" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen title="Video"></iframe>`; }; }); }
const ACC = ["á","é","í","ó","ú","ñ","ü","¿","¡"];
const accBar = () => `<div class="acc">${ACC.map(c=>`<button type="button" data-acc="${c}">${c}</button>`).join("")}</div>`;
function bindAcc(inp){ document.querySelectorAll("[data-acc]").forEach(b => b.onmousedown = b.ontouchstart = e => { e.preventDefault(); const s=inp.selectionStart, en=inp.selectionEnd; inp.value = inp.value.slice(0,s)+b.dataset.acc+inp.value.slice(en); inp.selectionStart=inp.selectionEnd=s+1; inp.dispatchEvent(new Event("input")); inp.focus(); }); }
const TIPS_W = [
  [/\b(Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo|Enero|Febrero|Marzo|Abril|Mayo|Junio|Julio|Agosto|Septiembre|Octubre|Noviembre|Diciembre)\b/, (m,t)=> t.indexOf(m[0])>0 && !/[.!?]\s*$/.test(t.slice(0,t.indexOf(m[0]))) ? `Days and months are lower case: <b>${m[0].toLowerCase()}</b>` : null],
  [/\b(Inglés|Inglesa|Español|Española|Escocés|Británico|Británica|Galés|Irlandés)\b/, (m,t)=> t.indexOf(m[0])>0 && !/[.!?]\s*$/.test(t.slice(0,t.indexOf(m[0]))) ? `Nationalities are lower case: <b>${m[0].toLowerCase()}</b>` : null],
  [/\b(soy|eres|es|somos|son) (muy |un poco )?(cansad|enferm|enfadad|ocupad|nervios)/i, m=>`Feelings and states use <b>estar</b>: try <b>estoy</b> / <b>está</b> instead of <b>${m[1]}</b>`],
  [/\b([Ee]stoy|[Ee]stás|[Ee]stá|[Ee]stamos|[Ee]stán) (de [A-ZÁÉÍÓÚ]|[Ii]nglés|[Ii]nglesa|[Ee]spañol|[Ee]spañola|[Ee]studiante|[Pp]rofesor)/, ()=>`Origin, nationality and jobs use <b>ser</b>: <b>soy</b>, <b>es</b>…`],
  [/\bsoy \d+|\bsoy (diecio|diecis|diecin|veinte|veinti|treinta|cuarenta)/i, ()=>`Age uses <b>tener</b>: <b>Tengo … años</b>`],
  [/\byo gusta\b|\byo gusto\b|\bme gusto\b/i, ()=>`It's <b>me gusta</b> (it pleases me), not ‘yo gusta’`],
  [/\bme gusta (los|las)\b/i, ()=>`With plural things use <b>me gustan</b>`],
  [/\ba el\b/i, ()=>`<b>a + el</b> joins up to <b>al</b>`], [/\bde el\b/i, ()=>`<b>de + el</b> joins up to <b>del</b>`],
  [/\b(espero|quiero|ojalá) que (tú |él |ella )?(tienes|eres|estás|vas|puedes|haces|está|es|tiene|va|puede)\b/i, m=>`After <b>${m[1]} que</b> use the subjunctive (e.g. tengas, seas, estés, vayas)`],
  [/\bno creo que (es|está|tiene|va|son|hay)\b/i, ()=>`<b>No creo que</b> takes the subjunctive: <b>sea, esté, tenga, vaya, haya</b>`],
  [/[^¿\s][^?¿]*\?/, (m,t)=> t.includes("?") && !t.includes("¿") ? `Spanish questions open with <b>¿</b>` : null]
];
function freeCheck(W, text){
  const t = " "+strip(norm(text))+" ";
  const flags = W.must.map(([,list,n]) => list.reduce((a,w) => a + (t.split(" "+w+" ").length-1), 0) >= (n||1));
  flags.push(text.trim().split(/\s+/).filter(Boolean).length >= W.min);
  const tips = []; TIPS_W.forEach(([re,f]) => { const m = text.match(re); if (m) { const r = f(m,text); if (r) tips.push(r); } });
  return {flags, ok: flags.every(Boolean), tips};
}
let rec = null;
function stopRec(){ try { rec && rec.abort(); } catch(e) {} rec = null; }
function listen(q){
  const mic = $("#mic"), heard = $("#heard");
  if (rec) { stopRec(); mic.classList.remove("rec"); return; }
  stopVoice();
  rec = new SR(); rec.lang = "es-ES"; rec.interimResults = true; rec.maxAlternatives = 5; rec.continuous = false;
  mic.classList.add("rec"); heard.textContent = "Listening…";
  let final = [];
  rec.onresult = e => { const r = e.results[e.results.length-1]; heard.textContent = r[0].transcript; if (r.isFinal) final = [...r].map(a=>a.transcript); };
  rec.onerror = e => { mic.classList.remove("rec"); if (["service-not-allowed","language-not-supported"].includes(e.error)) { heard.innerHTML = "Speech checking isn't available here. Say it out loud, compare with the audio, then tap Check."; L.val="self"; ready(true); rec=null; return; }
    heard.innerHTML = e.error==="not-allowed" ? "Mic blocked. Allow microphone access for Sol, or tap Skip." : e.error==="no-speech" ? "Didn't hear anything. Tap the mic and try again." : "Speech check failed ("+esc(e.error)+"). Try again or tap Skip."; rec=null; };
  rec.onend = () => { mic.classList.remove("rec"); rec = null; if (!final.length) return;
    const tw = strip(norm(q.target)).split(" "); let best = {s:-1};
    final.forEach(tr => { const hw = strip(norm(tr)).split(" "); const hit = tw.map(w => hw.includes(w)); const s = hit.filter(Boolean).length/tw.length; if (s>best.s) best={s,hit,tr}; });
    heard.innerHTML = `You said: “${esc(best.tr)}”<br>` + q.target.split(" ").map((w,i)=>`<span class="${best.hit[i]?"hit":"miss"}">${esc(w)}</span>`).join(" ");
    L.val = best.s; ready(true); if (best.s >= .7) $("#go").click();
  };
  try { rec.start(); } catch(e) { mic.classList.remove("rec"); heard.textContent = "Couldn't start the mic."; rec=null; }
}
function check(){
  const q = Q(); let ok=false, msg="", ans="";
  switch (q.t) {
    case "mc": case "cloze": ok = L.val===q.a; ans = q.t==="cloze" ? q.c.replace("___", q.a) : q.a; break;
    case "clozetype": { const g = grade(L.val, [q.c[1]]); ok=g.ok; msg=g.note||""; ans = q.c[0].replace("___", q.c[1]); break; }
    case "tiles": { const g = grade(L.val, q.acc); ok = g.ok && (!g.note || /accents/.test(g.note)); ans = q.acc[0]; if (q.en) msg = "Meaning: "+esc(q.en); break; }
    case "type": { const g = grade(L.val, q.acc); ok=g.ok; msg=g.note||(q.en?"Meaning: "+esc(q.en):""); ans = q.acc[0]; break; }
    case "match": ok = L.matchErr===0; msg = ok?"":"You got there in the end."; break;
    case "speak": ok = L.val==="self" || L.val>=.7; ans = q.target; if (L.val!=="self" && !ok) msg = "Practise this one again later."; break;
    case "free": {
      const r = freeCheck(q.W, L.val||"");
      $("#wfb").innerHTML = (r.tips.length?`<div class="card" style="margin-top:14px"><h3>Tips</h3>${r.tips.map(t=>`<p style="margin:4px 0">• ${t}</p>`).join("")}</div>`:"") + `<div class="model"><b>Example answer</b><br>${esc(q.W.model)} <button class="say" style="width:36px;height:36px;vertical-align:middle" data-say="${esc(q.W.model)}">${icon("spk")}</button></div>`;
      if (!r.ok) { setFoot("bad", `<div class="t">Almost!</div><div class="s">Tick off every item in the checklist, then check again.</div>`); sfx("bad"); L.freeTries=(L.freeTries||0)+1; if (L.freeTries>=2){ L.state="free-skip"; setGo("Continue anyway",true,"bad"); } return; }
      ok = true; msg = r.tips.length ? "Nice work. Have a look at the tips above." : "Great writing! Compare it with the example."; break;
    }
  }
  if (q.t==="speak" && !ok && L.val!=="self" && (L.spTry=(L.spTry||0)+1) < 3) { sfx("bad"); setFoot("bad", `<div class="t">Try again</div><div class="s">Listen with the slow button, then tap the mic. Red words weren't clear.</div>`); L.ready=false; setGo("Check", false); return; }
  L.spTry = 0; L.graded++;
  if (ok) {
    L.combo++; L.max = Math.max(L.max, L.combo); sfx("ok", L.combo-1); if (L.k==="mistakes") dropMiss(q.m);
    if (q.t==="speak") { lg().sp++; if (L.val!=="self") S.cnt.speak++; }
    const praise = L.combo>=8 ? rand(["¡Imparable!","¡Eres una máquina!","¡Increíble!"]) : L.combo>=5 ? rand(["¡Fenomenal!","¡Qué crack!","¡Increíble!"]) : rand(["¡Muy bien!","¡Excelente!","¡Perfecto!","¡Genial!","¡Eso es!"]);
    setFoot("ok", `<div class="t popin">${praise}${L.combo>=3?` <span style="font-size:18px">${L.combo} in a row</span>`:""}</div>${msg?`<div class="s">${msg}</div>`:""}`); setGo("Continue", true, "ok");
  } else {
    L.combo = 0; L.wrong++; sfx("bad"); if (q.m) addMiss(q.m); $("#q").classList.add("shake"); setTimeout(()=>$("#q").classList.remove("shake"),400);
    setFoot("bad", `<div class="t">${q.t==="match"?"Matched!":"Not quite"}</div>${ans?`<div class="s">Correct answer: ${esc(ans)}</div>`:""}${msg?`<div class="s">${msg}</div>`:""}`);
    setGo(q.t==="match"?"Continue":"Got it", true, q.t==="match"?"ok":"bad");
    if (!["match","free","speak"].includes(q.t) && !q.retry) L.queue.push(Object.assign({}, q, {retry:true}));
    if (q.t==="speak") $("#skip").hidden=false;
  }
  if (["tiles","type","clozetype"].includes(q.t) && ans) { const sp = q.t==="tiles" && !q.es ? q.audio : ans; if (sp) setTimeout(()=>say(sp),250); }
  L.state = "fb"; bar();
}
function next(){ L.i++; if (L.i >= L.queue.length) return finish(); render(); }
$("#go").onclick = () => { if (!L) return; if (L.state==="end") { closeLesson(); return; } const q = Q(); if (L.state==="free-skip") { L.graded++; L.wrong++; } if (L.state==="fb" || L.state==="free-skip" || ["teach","word","passage","video"].includes(q.t)) { next(); return; } if (L.ready) check(); };
$("#skip").onclick = () => { if (L) next(); };
$("#quit").onclick = quit;
function finish(){
  const acc = L.graded ? Math.round(100*Math.max(0,L.graded-L.wrong)/L.graded) : 100, perfect = L.wrong===0 && L.graded>0;
  let xp = L.k==="test" ? 25 : 12; if (perfect) xp += 5; if (L.max>=5) xp += 3;
  const id = nid(L.u, L.k), firstTime = L.k!=="mistakes" && !S.done[id];
  if (L.k !== "mistakes") { const d = S.done[id] || {n:0,best:0}; d.n++; d.best = Math.max(d.best, acc); S.done[id] = d; }
  if (L.k==="learn") U[L.u].vocab.forEach(([es,en]) => { if (!S.lw.some(x=>x[0]===es)) S.lw.push([es,en,L.u]); });
  S.cnt.lessons++; lg().l++; if (perfect) S.cnt.perfect++; if (["read","write","watch"].includes(L.k)) S.cnt[L.k]++;
  if (L.k==="watch") addInput("listen", 8); if (L.k==="read") addInput("read", 4);
  addXP(xp);
  const secs = Math.round((Date.now()-L.t0)/1000), unitDone = L.k==="test" && firstTime;
  L.state = "end"; $("#bar i").style.width="100%"; setFoot(""); $("#skip").hidden = true;
  $("#q").innerHTML = `<div class="done-screen">${sol("m popin")}<h1>${unitDone?"Unit complete!":perfect?"Perfect lesson!":"Lesson complete!"}</h1>
    <p class="muted" style="font-weight:700">${unitDone?`You've finished <b>${esc(U[L.u].title)}</b>. ¡Enhorabuena!`:rand(["¡Sigue así! Keep it up!","Every lesson counts. ¡Bien hecho!","Your Spanish is growing. ¡Vamos!"])}</p>
    <div class="res"><div style="--c:var(--sun)"><b>XP</b><span id="xpc">+0</span></div><div style="--c:var(--ok)"><b>Accuracy</b><span>${acc}%</span></div><div style="--c:var(--blue)"><b>Time</b><span>${Math.floor(secs/60)}:${pad(secs%60)}</span></div></div>
    ${streak()>0?`<p style="font-weight:800">${icon("flame")} ${streak()} day streak</p>`:""}</div>`;
  setGo("Continue", true, ""); sfx("done"); confetti();
  let n = 0; const tick = setInterval(() => { n++; const e = $("#xpc"); if (!e) return clearInterval(tick); e.textContent = "+"+n; if (n%3===0) sfx("coin"); if (n>=xp) clearInterval(tick); }, 45);
  checkAch(); planCheck();
}
function confetti(){
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = $("#confetti"), x = c.getContext("2d"); c.width = innerWidth; c.height = innerHeight;
  const cols = ["#e8452c","#ffb703","#2bb673","#3b6fe0","#c2368a"];
  const P = Array.from({length:150}, () => ({x:innerWidth/2+(Math.random()-.5)*220, y:innerHeight*.35, vx:(Math.random()-.5)*15, vy:-Math.random()*15-4, r:Math.random()*7+4, c:rand(cols), a:Math.random()*6}));
  let t = 0; (function f(){ x.clearRect(0,0,c.width,c.height); P.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.45;p.vx*=.99;p.a+=.2;x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillStyle=p.c;x.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);x.restore();}); if(++t<170) requestAnimationFrame(f); else x.clearRect(0,0,c.width,c.height); })();
}

/* ================= overlay (stories, books, decks, study) ================= */
const OV = {key:null, onclose:null, back:null, reopen:null};
function openOv(title, right){ $("#ovt").textContent = title; $("#ovr").innerHTML = right||""; $("#ovb").innerHTML = `<div class="in"></div>`; $("#ov").classList.add("on"); document.body.classList.add("ovon"); document.body.style.overflow="hidden"; $("#ovb").scrollTop = 0; $("#ovb").classList.remove("rd"); OV.key = null; OV.onclose = OV.back = OV.reopen = null; return $("#ovb .in"); }
function closeOv(){ const f = OV.onclose, b = OV.back; OV.onclose = OV.back = OV.reopen = null; OV.key = null; stopVoice(); seqStop(); $("#ov").classList.remove("on"); document.body.classList.remove("ovon"); document.body.style.overflow=""; $("#pop").style.display="none"; if (f) f(); show(tab); if (b) b(); }
$("#ovx").onclick = closeOv;
$("#ovb").addEventListener("scroll", () => { $("#pop").style.display = "none"; }, {passive:true});
document.addEventListener("keydown", e => {
  if (e.target.tagName==="TEXTAREA" || e.target.tagName==="INPUT") return;
  if ($("#ov").classList.contains("on") && OV.key) { OV.key(e); return; }
  if (!L) return;
  if (e.key==="Enter" && !$("#go").disabled) { e.preventDefault(); $("#go").click(); }
  if (/^[1-4]$/.test(e.key) && L.state==="ask") { const b = document.querySelectorAll("#q .choices .ch")[+e.key-1]; if (b) b.click(); }
});

/* play a list of lines one after another, highlighting each */
let SEQ = null;
function seqStop(){ if (SEQ) { SEQ.stop = true; document.querySelectorAll(".s.now").forEach(x=>x.classList.remove("now")); } SEQ = null; }
function seqPlay(root, opts={}){
  seqStop(); const lines = [...root.querySelectorAll("[data-line]")]; const me = SEQ = {stop:false}; let i = opts.from||0;
  const step = () => {
    if (me.stop) return; lines.forEach(x=>x.classList.remove("now"));
    if (i >= lines.length) { SEQ = null; opts.done && opts.done(); return; }
    const el = lines[i]; el.classList.add("now"); el.scrollIntoView({block:"center", behavior:"smooth"});
    const t0 = Date.now();
    say(el.dataset.line, opts.slow, () => { const gap = opts.shadow ? Math.max(1200, (Date.now()-t0)*1.15) : 350; if (opts.shadow) lg().sp++; i++; setTimeout(step, gap); });
  };
  step();
}

/* ================= tabs ================= */
let tab = "learn";
function show(t){ tab = t; document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.t===t)); header(); VIEWS[t]($("#main")); }
document.querySelectorAll("#tabs button").forEach(b => b.onclick = () => { sfx("tap"); show(b.dataset.t); window.scrollTo(0,0); });
const seg = (name, opts) => `<div class="seg" data-seg="${name}">${opts.map(([k,n])=>`<button data-k="${k}" class="${S.ui[name]===k?"on":""}">${n}</button>`).join("")}</div>`;

function unitPath(u){
  const un = U[u], cur = current();
  let h = `<section class="unit" id="u${u}"><div class="ubanner" style="background:${un.color}"><div><div class="num">Unit ${u+1}</div><h2>${esc(un.title)}</h2><p>${esc(un.sub)}</p></div><button class="gb" data-guide="${u}">${icon("book")}Guide</button></div><div class="nodes">`;
  NODES.forEach((n,i) => {
    const done = isDone(u,n.k), open = unlocked(u,i), isCur = cur && cur[0]===u && cur[1]===i, off = Math.round(Math.sin(i*1.1+u)*70);
    h += `<div class="node ${done?"done":""} ${!open?"lock":""} ${isCur?"cur":""}" style="--c:${un.color};transform:translateX(${off}px)"><button class="b" data-go="${u},${i}" aria-label="${esc(n.n)}${!open?" (locked)":""}">${icon(open?"n-"+n.k:"lock")}</button><span class="lbl">${esc(n.n)}</span></div>`;
  });
  return h + `</div></section>`;
}
const VIEWS = {
  learn(el, noScroll){
    const cur = current(), xpT = S.days[today()]||0, c = queueCounts(activeDecks());
    const greet = S.cnt.lessons===0 ? "¡Hola! I'm Sol. Section 2 is a good place to start for you. Foundations is always open for review." : xpT>=S.set.goal ? "Daily goal done. ¡Fantástico!" : `${S.set.goal-xpT} XP to today's goal`;
    let h = `<div class="hero">${sol()}<div><h1>${cur?esc(U[cur[0]].title):"¡Lo has hecho todo!"}</h1><p>${greet}</p>
      <div class="row" style="margin-top:12px">${cur?`<button class="btn" data-go="${cur[0]},${cur[1]}">${S.cnt.lessons?"Continue":"Start"}: ${NODES[cur[1]].n}</button>`:""}${c.total?`<button class="btn blue" data-study="1">${c.total} cards</button>`:""}</div></div></div>`;
    h += `<div class="card"><div class="row"><h3 style="margin:0">Today's plan</h3><span class="muted" style="margin-left:auto;font-weight:800">${PLAN.filter(p=>p.done()).length}/${PLAN.length}</span></div>
      <div class="plan">${PLAN.map((p,i)=>`<button class="it ${p.done()?"y":""}" data-plan="${i}"><span class="ck">${p.done()?"✓":""}</span><div><b>${esc(p.t)}</b><small>${p.done()?"Done":p.m+" min · "+esc(p.why)}</small></div></button>`).join("")}</div></div>`;
    if (S.miss.length) h += `<button class="li" data-mist="1"><span class="ic" style="background:var(--bad)">${icon("n-practice")}</span><span class="tx"><b>Fix my mistakes</b><small>${S.miss.length} things to practise again</small></span></button>`;
    if (location.protocol === "file:") h += `<div class="banner">Opened as a file, so natural voices, videos and podcasts won't work. Use the installed Sol app instead.</div>`;
    SECTIONS.forEach((sc, si) => {
      const n = sc.to-sc.from+1, dn = U.slice(sc.from, sc.to+1).filter((_,i)=>isDone(sc.from+i,"test")).length, isOpen = si>0 || S.ui.found;
      h += `<details class="sec" data-sec="${si}" ${isOpen?"open":""}><summary class="sechead"><div><h2>${esc(sc.t)}</h2><p>${esc(sc.sub)} · ${dn}/${n} units</p></div><span class="lv">${esc(sc.lvl)}</span></summary>`;
      if (isOpen) for (let u=sc.from; u<=sc.to; u++) h += unitPath(u);
      h += `</details>`;
    });
    h += `<details style="margin-top:20px"><summary>How to learn Spanish well (research)</summary>${(TIPS.tips||[]).map(t=>`<div class="tipc"><b>${esc(t.title)}</b>${esc(t.body)}<br><a href="${esc(t.url)}" target="_blank" rel="noopener">${esc(t.source)}</a></div>`).join("")}</details>`;
    el.innerHTML = h;
    el.querySelectorAll("details.sec").forEach(d => d.addEventListener("toggle", () => { const si = +d.dataset.sec; if (si===0) { S.ui.found = d.open; save(); if (d.open && !d.querySelector(".unit")) VIEWS.learn(el, true); } }));
    if (cur && !noScroll && (cur[0]>START || cur[1]>0 || S.ui.found)) setTimeout(() => { const n = el.querySelector(".node.cur"); if (n) n.scrollIntoView({block:"center"}); }, 60);
  },
  cards(el){
    const ids = activeDecks(), c = queueCounts(ids);
    let h = `<div class="hero">${sol()}<div><h1>Flashcards</h1><p>Spaced repetition, like Anki. Recall the answer before you flip, then be honest.</p>
      <div class="row" style="margin-top:12px"><button class="btn blue" data-study="1">Study now</button><div class="cnt"><span class="n">${c.n} new</span><span class="l">${c.l} learning</span><span class="d">${c.r} due</span></div></div></div></div>
      <p class="muted" style="font-weight:700">Switch decks on to include them in your daily study. Tap a deck to study it on its own or browse it.</p><div class="list">`;
    deckList().forEach((d,i) => {
      const k = queueCounts([d.id]), col = ["#e8452c","#3b6fe0","#2bb673","#c2368a","#f08c00","#7a4fd6","#0f9d8a","#d6336c","#1c7ed6","#b5651d","#5f3dc4","#2f9e44","#e67700","#0b7285","#a61e4d","#364fc7"][i%16];
      const seen = d.cards.filter(c => S.cards[d.id+":"+c[0]] || S.cards[d.id+":"+c[0]+":r"]).length;
      h += `<div class="li"><button class="ic" style="background:${col}" data-deck="${esc(d.id)}" aria-label="Open deck">${esc(d.title[0])}</button><button class="tx" style="text-align:left" data-deck="${esc(d.id)}"><b>${esc(d.title)}</b><small>${d.cards.length} cards · ${seen} seen · ${esc(d.level)}</small>
        <span class="cnt" style="font-size:13px"><span class="n">${k.n}</span><span class="l">${k.l}</span><span class="d">${k.r}</span></span></button><button class="tog ${S.deckOn[d.id]?"on":""}" data-on="${esc(d.id)}" aria-label="Include in daily study"></button></div>`;
    });
    h += `</div><div class="row" style="margin:18px 0"><button class="btn ghost" id="addc">${icon("plus")} Add a card</button></div>
      <div class="card"><h3>Card settings</h3>
        <div class="set"><b>New cards a day</b><select id="npd">${[5,10,15,20,30,50].map(n=>`<option ${n===S.set.newPerDay?"selected":""}>${n}</option>`).join("")}</select></div>
        <div class="set"><div><b>Card direction</b><br><span class="muted">Spanish → English builds recognition. English → Spanish builds speaking.</span></div><select id="dir"><option value="es" ${S.set.dir==="es"?"selected":""}>Spanish → English</option><option value="en" ${S.set.dir==="en"?"selected":""}>English → Spanish</option><option value="both" ${S.set.dir==="both"?"selected":""}>Both</option></select></div></div>`;
    el.innerHTML = h;
    el.querySelectorAll("[data-on]").forEach(b => b.onclick = () => { S.deckOn[b.dataset.on] = !S.deckOn[b.dataset.on]; save(); sfx("tap"); VIEWS.cards(el); });
    $("#npd").onchange = e => { S.set.newPerDay = +e.target.value; save(); VIEWS.cards(el); };
    $("#dir").onchange = e => { S.set.dir = e.target.value; save(); VIEWS.cards(el); };
    $("#addc").onclick = () => addCardForm();
  },
  read(el){
    el.innerHTML = seg("read", [["stories","Stories"],["books","Textbooks"],["grammar","Grammar"]]) + `<div id="rv"></div>`;
    bindSeg(el, "read", () => VIEWS.read(el));
    const rv = $("#rv");
    if (S.ui.read === "stories") {
      const next = STORIES.find(s => !S.stories[s.id]);
      let h = `<div class="hero">${sol()}<div><h1>Stories</h1><p>Short graded stories that get harder as you go. Read for fun, tap words you don't know, and add the useful ones to your cards.</p>
        ${next?`<div class="row" style="margin-top:12px"><button class="btn" data-story="${esc(next.id)}">Next: ${esc(next.title)}</button></div>`:""}</div></div>`;
      ["A1","A2","A2+","B1"].forEach(lv => { const ss = STORIES.filter(s=>s.level===lv); if (!ss.length) return;
        h += `<h2 style="margin:18px 0 10px">${lv}</h2><div class="list">${ss.map(s=>{ const r = S.stories[s.id]; const words = s.lines.reduce((a,l)=>a+l[0].split(/\s+/).length,0);
          return `<button class="li" data-story="${esc(s.id)}"><span class="ic" style="background:${r?"var(--ok)":"var(--brand)"}">${r?icon("check"):icon("t-read")}</span><span class="tx"><b>${esc(s.title)}</b><small>${esc(s.summary)}</small><small>${words} words · ~${Math.max(2,Math.round(words/90))} min${r?` · read${r.score!=null?`, quiz ${r.score}/${s.qs.length}`:""}`:""}</small></span></button>`; }).join("")}</div>`; });
      rv.innerHTML = h;
    } else if (S.ui.read === "books") {
      rv.innerHTML = `<div class="hero">${sol()}<div><h1>Textbooks</h1><p>Free university textbooks, readable right here, with a study guide for every chapter. <b>Español 102</b> matches your level best.</p></div></div>
        <details><summary>How to study a textbook chapter</summary><ol>${(GUIDE.method||[]).map(m=>`<li style="margin:6px 0">${esc(m)}</li>`).join("")}</ol></details>
        <div class="list">${BOOKS.map(b=>{ const chs = b.parts.flatMap(p=>p.chapters), dn = chs.filter(c=>S.bookDone[c.link]).length;
          return `<button class="li" data-book="${esc(b.key)}"><span class="ic" style="background:var(--blue)">${icon("t-read")}</span><span class="tx"><b>${esc(b.title)}</b><small>${esc(b.level)} · ${esc(b.license)} · ${dn}/${chs.length} chapters studied</small><small>${esc(b.why)}</small></span></button>`; }).join("")}</div>`;
    } else {
      rv.innerHTML = `<h2 style="margin:6px 0 10px">Grammar guides</h2>${SECTIONS.map(sc=>`<h3 style="margin:16px 0 8px" class="muted">${esc(sc.t)} · ${esc(sc.lvl)}</h3>${U.slice(sc.from, sc.to+1).map((un,i)=>`<details id="g${sc.from+i}"><summary>${sc.from+i+1}. ${esc(un.title)} <span class="muted" style="font-weight:600">${esc(un.sub)}</span></summary>${un.teach.map(c=>`<h3 style="margin:14px 0 6px">${esc(c.h)}</h3>${teachHTML(c,true)}`).join("")}<h3 style="margin:14px 0 6px">Words</h3><table>${un.vocab.map(([a,b])=>`<tr><td><span data-say="${esc(a)}" style="cursor:pointer">${esc(a)}</span></td><td>${esc(b)}</td></tr>`).join("")}</table></details>`).join("")}`).join("")}
        <h2 style="margin:22px 0 10px">Verb tables</h2>${VERBS.map(v=>`<details><summary>${v[0]} <span class="muted" style="font-weight:600">${v[1]}</span></summary><div class="scroll"><table><tr><th></th><th>present</th><th>preterite</th><th>imperfect</th><th>future</th></tr>${["yo","tú","él / ella","nosotros","vosotros","ellos"].map((p,i)=>`<tr><td>${p}</td>${[2,3,4,5].map(t=>`<td><span data-say="${v[t][i]}" style="cursor:pointer">${v[t][i]}</span></td>`).join("")}</tr>`).join("")}</table></div></details>`).join("")}
        <h2 style="margin:22px 0 10px">Typing accents</h2><div class="card"><p style="margin:0">iPhone: hold a letter (like <b>e</b>) and slide to <b>é</b>. Mac: hold the key, or <b>⌥ Option + e</b> then the vowel, <b>⌥ + n</b> then n for ñ, <b>⌥ + 1</b> for ¡, <b>⌥ + Shift + ?</b> for ¿. Sol accepts answers without accents but will remind you.</p></div>`;
    }
  },
  listen(el){
    el.innerHTML = seg("listen", [["pods","Podcasts"],["videos","Videos"]]) + `<div id="lv"></div>`;
    bindSeg(el, "listen", () => VIEWS.listen(el));
    const lv = $("#lv");
    if (S.ui.listen === "pods") {
      lv.innerHTML = `<div class="hero">${sol()}<div><h1>Podcasts</h1><p>Real Spanish to listen to on a walk or the bus. Aim for episodes where you understand most of it. Listening time counts towards your daily plan.</p></div></div>
        <details><summary>How to get the most out of listening</summary><div class="tipc"><b>Listen twice</b>First for the gist. Then again, pausing to catch phrases you half-understood.</div><div class="tipc"><b>Shadow a minute</b>Pick a short bit and repeat it a split second behind the speaker. It's great for rhythm and accent.</div><div class="tipc"><b>Slow it down</b>Use the speed button (0.8×) when it's too fast, rather than giving up.</div><div class="tipc"><b>Don't translate in your head</b>Follow the story. You don't need every word.</div></details>
        <div class="list" id="podl"><p class="muted">Loading podcasts…</p></div>`;
      loadPods().then(P => { const box = $("#podl"); if (!box) return; if (!P.length) { box.innerHTML = `<p class="muted">Couldn't load podcasts. Check your internet connection.</p>`; return; }
        box.innerHTML = P.map(p => { const heard = p.eps.filter(e=>S.pod[e.u]?.done).length; return `<button class="li" data-pod="${esc(p.id)}"><img src="${esc(p.img)}" alt="" loading="lazy"><span class="tx"><b>${esc(p.name)}</b><small>${esc(p.level)} · ${esc(p.blurb)}</small>${heard?`<small>${heard} episodes finished</small>`:""}</span></button>`; }).join(""); });
    } else {
      lv.innerHTML = `<div class="hero">${sol()}<div><h1>Videos</h1><p>Lessons from YouTube teachers, one set for each unit. Turn on Spanish subtitles.</p></div></div>` +
        U.map((un,u)=> (un.videos||[]).length ? `<h3 style="margin:16px 0 8px">${u+1}. ${esc(un.title)}</h3><div class="list">${un.videos.map(v=>`<button class="li" data-vid="${v.id}" data-vt="${esc(v.t)}"><img src="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg" alt="" loading="lazy" style="width:96px;height:54px"><span class="tx"><b>${esc(v.t)}</b><small>${esc(v.ch)}${S.vids[v.id]?" · watched":""}</small></span></button>`).join("")}</div>` : "").join("");
    }
  },
  me(el){
    const days = [], start = new Date(); start.setDate(start.getDate()-27);
    for (let i=0;i<28;i++){ const x=new Date(start); x.setDate(start.getDate()+i); days.push(dstr(x)); }
    const hrs = inputMin()/60, ms = [[50,"Following simple stories"],[150,"Understanding slow chats"],[300,"Following easy conversations"],[600,"Understanding most native speech slowly"],[1000,"Comfortable conversation"]], nx = ms.find(m=>hrs<m[0]);
    const opts = voices.map(v=>`<option ${v.name===S.set.voice?"selected":""}>${esc(v.name)}</option>`).join("");
    const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
    el.innerHTML = `<div class="hero">${sol()}<div><h1>Your progress</h1><p>${unitsDone()} of ${U.length} units · ${Object.keys(S.done).length} lessons done</p></div></div>
      <div class="grid2"><div class="tile"><b>${streak()}</b><span>day streak</span></div><div class="tile"><b>${S.xp}</b><span>total XP</span></div><div class="tile"><b>${Object.keys(S.cards).length}</b><span>cards learning</span></div><div class="tile"><b>${fmtMin(inputMin())}</b><span>listening + reading</span></div></div>
      <div class="card" style="margin-top:14px"><h3>Input hours</h3><p class="muted" style="margin:0 0 8px">Comprehensible-input learners track hours of real listening and reading. ${nx?`Next milestone: <b>${nx[0]} h</b>, ${esc(nx[1].toLowerCase())}.`:`You've passed every milestone. ¡Enhorabuena!`}</p><div class="bar2"><i style="width:${nx?Math.min(100,100*hrs/nx[0]):100}%"></i></div><p class="muted" style="font-size:13px;margin:6px 0 0">${fmtMin(S.input.listen)} listening · ${fmtMin(S.input.read)} reading. Milestones are rough guides from learners, not exact science.</p></div>
      <div class="card"><h3>Last 4 weeks</h3><div class="cal">${days.map(x=>`<i class="${S.days[x]?"y":""} ${x===today()?"t":""}" title="${x}: ${S.days[x]||0} XP"></i>`).join("")}</div></div>
      <div class="card" id="remc"><h3>${icon("bell")} Daily reminder</h3>${reminderHTML(standalone)}</div>
      <div class="card"><h3>Achievements</h3>${ACH.map(([id,n,dsc])=>`<div class="ach ${S.ach[id]?"got":""}"><div class="badge">${icon("star")}</div><div><b>${esc(n)}</b><br><span class="muted">${esc(dsc)}${S.ach[id]?" · "+S.ach[id]:""}</span></div></div>`).join("")}</div>
      <div class="card"><h3>Settings</h3>
        <div class="set"><div><b>Voice</b><br><span class="muted">Natural uses recorded neural voices (Spain). Device uses your phone or Mac's own voice.</span></div><select id="vm"><option value="natural" ${S.set.voiceMode!=="device"?"selected":""}>Natural (recommended)</option><option value="device" ${S.set.voiceMode==="device"?"selected":""}>Device voice</option></select></div>
        ${S.set.voiceMode==="device"?`<div class="set"><b>Device voice</b><select id="sv"><option value="">Automatic (Spain)</option>${opts}</select></div>`:""}
        <div class="set"><b>Speech speed</b><select id="sr">${[[.8,"Slower"],[1,"Normal"],[1.15,"Faster"]].map(([v,n])=>`<option value="${v}" ${+v===+S.set.rate?"selected":""}>${n}</option>`).join("")}</select><button class="btn ghost sm" data-say="Hola, ¿qué tal? Me llamo Sol y voy a ayudarte con tu español.">Test voice</button></div>
        <div class="set"><b>Daily goal</b><select id="sg">${[10,20,30,50,80].map(n=>`<option value="${n}" ${n===S.set.goal?"selected":""}>${n} XP a day</option>`).join("")}</select></div>
        <div class="set"><b>Sound effects</b><button class="tog ${S.set.sound?"on":""}" id="ss" aria-label="Sound effects"></button></div>
        <div class="set"><div><b>Unlock all lessons</b><br><span class="muted">Skip ahead to any unit</span></div><button class="tog ${S.set.unlock?"on":""}" id="su" aria-label="Unlock all"></button></div>
        <div class="set"><div><b>Back up progress</b><br><span class="muted">Move your progress between iPhone and Mac</span></div><div class="row"><button class="btn ghost sm" id="bx">Copy backup</button><button class="btn ghost sm" id="bi">Restore</button></div></div>
        <div id="bbox"></div>
        <div class="set"><b>Reset everything</b><button class="btn bad sm" id="rs">Reset</button></div></div>`;
    bindReminder();
    $("#vm").onchange = e => { S.set.voiceMode = e.target.value; save(); show("me"); say("Hola, me llamo Sol."); };
    if ($("#sv")) $("#sv").onchange = e => { S.set.voice = e.target.value; save(); say("Hola, me llamo Sol."); };
    $("#sr").onchange = e => { S.set.rate = +e.target.value; save(); };
    $("#sg").onchange = e => { S.set.goal = +e.target.value; save(); header(); };
    $("#ss").onclick = () => { S.set.sound = !S.set.sound; save(); show("me"); sfx("ok"); };
    $("#su").onclick = () => { S.set.unlock = !S.set.unlock; save(); show("me"); };
    $("#bx").onclick = async () => { const t = JSON.stringify(S); try { await navigator.clipboard.writeText(t); toast("Backup copied. Paste it into Restore on your other device"); } catch(e) { $("#bbox").innerHTML = `<textarea rows="4" readonly>${esc(t)}</textarea>`; } };
    $("#bi").onclick = () => { $("#bbox").innerHTML = `<textarea id="bt" rows="4" placeholder="Paste your backup here"></textarea><button class="btn sm" id="bok" style="margin-top:8px">Restore</button>`; $("#bok").onclick = () => { try { const o = JSON.parse($("#bt").value); if (!o || typeof o!=="object" || typeof o.xp!=="number") throw 0; const n = loadState(JSON.stringify(o)); NOSAVE = true; localStorage.setItem(KEY, JSON.stringify(n)); location.reload(); } catch(e) { toast("That backup didn't look right"); } }; };
    let arm = false; $("#rs").onclick = () => { if (!arm) { arm = true; $("#rs").textContent = "Tap again to confirm"; return; } S = blank(); save(); show("learn"); };
  }
};
function bindSeg(el, name, rerender){ el.querySelectorAll(`[data-seg="${name}"] button`).forEach(b => b.onclick = () => { S.ui[name] = b.dataset.k; save(); sfx("tap"); rerender(); }); }

/* ================= decks: browse + add ================= */
function openDeck(id){
  const d = deckById(id); if (!d) return;
  const box = openOv(d.title, ""), k = queueCounts([id]); OV.reopen = () => openDeck(id);
  const rowsHTML = f => d.cards.filter(c => !f || strip(c[0]+" "+c[1]).toLowerCase().includes(strip(f).toLowerCase())).slice(0,400).map(c => { const st = S.cards[d.id+":"+c[0]+(S.set.dir==="en"?":r":"")] || S.cards[d.id+":"+c[0]] || S.cards[d.id+":"+c[0]+":r"];
    const lab = !st ? `<span class="pill">new</span>` : st.q===2 ? `<span class="pill on">${ivlLabel(st.ivl*DAY)}</span>` : `<span class="pill" style="background:var(--bad);color:#fff">learning</span>`;
    return `<tr><td><span data-say="${esc(c[0])}" style="cursor:pointer">${esc(c[0])}</span>${c[2]?`<br><small class="muted" style="font-weight:600">${esc(c[2])}</small>`:""}</td><td>${esc(c[1])}</td><td>${lab}${d.id==="mine"?` <button class="btn ghost sm" style="min-height:28px;padding:0 8px" data-del="${esc(c[0])}">✕</button>`:""}</td></tr>`; }).join("");
  box.innerHTML = `<p class="muted" style="font-weight:700">${esc(d.desc)} · ${esc(d.level)}</p>
    <div class="row" style="margin:10px 0 16px"><button class="btn blue" id="dst">Study this deck</button><div class="cnt"><span class="n">${k.n} new</span><span class="l">${k.l}</span><span class="d">${k.r} due</span></div></div>
    ${d.id==="mine"?`<button class="btn ghost sm" id="dadd" style="margin-bottom:12px">${icon("plus")} Add a card</button>`:""}
    <input type="text" id="dq" placeholder="Search ${d.cards.length} cards"><table style="margin-top:10px"><tbody id="dt">${rowsHTML("")}</tbody></table>`;
  $("#dst").onclick = () => study([id], d.title);
  $("#dq").oninput = e => { $("#dt").innerHTML = rowsHTML(e.target.value); };
  if ($("#dadd")) $("#dadd").onclick = () => addCardForm();
  box.onclick = e => { const b = e.target.closest("[data-del]"); if (!b) return; if (!b.dataset.arm) { b.dataset.arm = 1; b.textContent = "Delete?"; return; } S.mine = S.mine.filter(c => c[0]!==b.dataset.del); delete S.cards["mine:"+b.dataset.del]; delete S.cards["mine:"+b.dataset.del+":r"]; save(); openDeck("mine"); };
}
const unseenAll = all => all.some(c => !S.cards[c.id]);
const hasMine = es => S.mine.some(c => norm(c[0])===norm(es));
function addCardForm(pre){
  const sv = OV.onclose, me = OV.reopen; if ($("#ov").classList.contains("on") && sv) sv();   /* save the story/chapter first, and come back to it after */
  const box = openOv("Add a card", ""); OV.back = me;
  box.innerHTML = `<p class="muted">Add words you meet in stories, podcasts or real life. Cards with a real example sentence stick best.</p>
    <label><b>Spanish</b><input type="text" id="ces" value="${esc(pre?.es||"")}" lang="es" autocapitalize="off"></label>${accBar()}
    <label style="display:block;margin-top:12px"><b>English</b><input type="text" id="cen" value="${esc(pre?.en||"")}"></label>
    <label style="display:block;margin-top:12px"><b>Example sentence (optional)</b><input type="text" id="cex" value="${esc(pre?.ex||"")}" lang="es"></label>
    <label style="display:block;margin-top:12px"><b>Its meaning (optional)</b><input type="text" id="cexe" value="${esc(pre?.exEn||"")}"></label>
    <button class="btn" id="csave" style="margin-top:16px">Save card</button>`;
  bindAcc($("#ces"));
  $("#csave").onclick = () => { const es = $("#ces").value.trim(), en = $("#cen").value.trim(); if (!es || !en) { toast("Add the Spanish and English"); return; }
    if (hasMine(es)) { toast("You already have that card"); return; }
    S.mine.push([es, en, $("#cex").value.trim(), $("#cexe").value.trim()]); S.deckOn.mine = true; save(); sfx("coin"); toast("Card added to My cards"); checkAch(); closeOv(); };
}

/* ================= stories ================= */
function openStory(id){
  const s = STORIES.find(x=>x.id===id); if (!s) return;
  const box = openOv(s.title, ""); OV.reopen = () => openStory(id); let slow = false, shadow = false;
  const words = s.lines.reduce((a,l)=>a+l[0].split(/\s+/).length,0), t0 = Date.now();
  box.innerHTML = `<div class="row"><span class="pill on">${esc(s.level)}</span><span class="muted" style="font-weight:700">${words} words · ~${Math.max(2,Math.round(words/90))} min</span></div>
    <div class="tipc" style="margin-top:12px"><b>Before you read</b>${esc(s.before)}</div>
    <div class="row" style="position:sticky;top:0;background:var(--bg);padding:8px 0;z-index:2">
      <button class="btn blue sm" id="splay">${icon("play")} Listen</button><button class="btn ghost sm" id="sslow">Slow: off</button><button class="btn ghost sm" id="sshad">Shadow: off</button><button class="btn ghost sm" data-trall>English</button></div>
    <p class="muted" style="font-size:14px;margin:4px 0 10px">Tap a sentence to hear it. Tap a word for its meaning. Underlined words are key words for this story. <b>Shadow</b> pauses after each line so you can repeat it out loud.</p>
    <div class="story passage" style="max-height:none;background:none;padding:0">${s.lines.map(([es,en])=>`<span class="s" data-line="${esc(es)}">${glossify(es, s.gloss)}<em hidden>${esc(en)}</em></span>`).join("")}</div>
    <h2 style="margin:26px 0 10px">Check your understanding</h2><div id="sq">${s.qs.map((q,i)=>{ const o = shuffle(q[1].map((x,j)=>[x,j])); return `<div class="card"><b>${i+1}. ${esc(q[0])}</b><div class="choices" style="margin-top:10px">${o.map(([x,j])=>`<button class="ch" data-q="${i}" data-c="${j===0?1:0}">${esc(x)}</button>`).join("")}</div></div>`; }).join("")}</div>
    <div class="tipc"><b>After reading</b>${esc(s.after)}</div><textarea id="safter" rows="4" placeholder="Optional: write or note your answer here" lang="es">${esc(S.notes["story:"+s.id]||"")}</textarea>
    <button class="btn" id="sdone" style="margin-top:16px;width:100%">${S.stories[s.id]?"Read again: done":"Finish story"}</button>`;
  const ans = {};
  box.querySelector("#sq").onclick = e => { const b = e.target.closest(".ch"); if (!b || ans[b.dataset.q]!=null) return; const ok = b.dataset.c==="1"; ans[b.dataset.q] = ok; b.classList.add(ok?"right":"wrong"); if (!ok) box.querySelector(`.ch[data-q="${b.dataset.q}"][data-c="1"]`).classList.add("right"); sfx(ok?"ok":"bad", Object.values(ans).filter(Boolean).length-1); };
  const play = () => { if (SEQ) { seqStop(); stopVoice(); $("#splay").innerHTML = icon("play")+" Listen"; return; } $("#splay").innerHTML = icon("pause")+" Pause"; seqPlay(box.querySelector(".story"), {slow, shadow, done:()=>{ const b=$("#splay"); if (b) b.innerHTML = icon("play")+" Listen"; }}); };
  $("#splay").onclick = play;
  $("#sslow").onclick = () => { slow = !slow; $("#sslow").textContent = "Slow: "+(slow?"on":"off"); };
  $("#sshad").onclick = () => { shadow = !shadow; $("#sshad").textContent = "Shadow: "+(shadow?"on":"off"); if (shadow) toast("Repeat each line out loud in the pause"); };
  box.querySelector(".story").onclick = e => { if (e.target.closest(".w")) return; const l = e.target.closest("[data-line]"); if (l) { seqStop(); say(l.dataset.line, slow); } };
  $("#sdone").onclick = () => {
    const score = Object.keys(ans).length ? Object.values(ans).filter(Boolean).length : null, first = !S.stories[s.id];
    S.stories[s.id] = {d:today(), score: score ?? S.stories[s.id]?.score ?? null}; S.notes["story:"+s.id] = $("#safter").value;
    addInput("read", Math.max(2, Math.min(words/90, (Date.now()-t0)/60000)));
    if (first) { S.cnt.stories++; addXP(15); } else addXP(5);
    save(); sfx("done"); confetti(); toast(first?"Story finished! +15 XP":"+5 XP"); checkAch(); planCheck(); closeOv();
  };
  OV.onclose = () => { S.notes["story:"+s.id] = ($("#safter")||{}).value ?? S.notes["story:"+s.id]; save(); };
}

/* ================= textbooks ================= */
const chapType = t => { t = strip(t.toLowerCase()); return /vocab|cognado|numero/.test(t)?"vocab": /pronun|fonetic|sonido|vocal|abecedario|silab|acento|entonac|encadenamiento/.test(t)?"pronunciation": /gramat|grammar|\d+\.\d+|verbo|pronombre|articulo|adjetivo|interrogativ|estructura|conjuga|genero|posesi|saber y conocer|ser y|express how you are|reflexiv/.test(t)?"grammar": /mosaico|cultur|cultural/.test(t)?"culture": /lectura|reading|leamos/.test(t)?"reading": /lesson|practica|actividad|ejercicio|repaso|review|escritura|proyecto|project|self check/.test(t)?"exercises":"intro"; };
function openBook(key){
  const b = BOOKS.find(x=>x.key===key); if (!b) return;
  const box = openOv(b.title, "");
  box.innerHTML = `<p style="font-weight:700">${esc(b.why)}</p><p class="muted" style="font-size:14px">${esc(b.license)} · by ${esc(b.author||"the authors")} · <a href="${esc(b.url)}" target="_blank" rel="noopener">book website</a></p>
    ${b.parts.map((p,pi)=>{ const dn = p.chapters.filter(c=>S.bookDone[c.link]).length; return `<details ${pi===0?"open":""}><summary>${esc(p.title)} <span class="muted" style="font-weight:600">${dn}/${p.chapters.length}</span></summary>
      ${p.summary?`<p>${esc(p.summary)}</p>`:""}${p.focus?.length?`<p style="margin:0"><b>Master:</b></p><ul style="margin:4px 0 10px">${p.focus.map(f=>`<li>${esc(f)}</li>`).join("")}</ul>`:""}
      ${p.solUnits?.length?`<p><b>Matches Sol units:</b> ${p.solUnits.map(n=>`<button class="pill" style="cursor:pointer;margin:2px" data-guide="${n-1}">${n}. ${esc(U[n-1]?.title||"")}</button>`).join(" ")}</p>`:""}
      ${p.plan?`<div class="tipc"><b>Study plan</b>${esc(p.plan)}</div>`:""}
      <div class="list" style="margin-top:10px">${p.chapters.map(c=>`<button class="li" data-chap="${esc(c.link)}" data-pi="${pi}" style="padding:10px"><span class="ic" style="width:36px;height:36px;background:${S.bookDone[c.link]?"var(--ok)":"var(--line)"};color:${S.bookDone[c.link]?"#fff":"var(--mute)"}">${S.bookDone[c.link]?icon("check"):icon("t-read")}</span><span class="tx"><b style="font-size:15px">${esc(c.title)}</b></span></button>`).join("")}</div></details>`; }).join("")}`;
  box.onclick = e => { const c = e.target.closest("[data-chap]"); if (c) openChapter(b, b.parts[+c.dataset.pi], c.dataset.chap); };
}
function openChapter(b, part, link){
  const ch = part.chapters.find(c=>c.link===link), type = chapType(ch.title), t0 = Date.now();
  openOv(ch.title, `<a class="btn ghost sm" href="${esc(link)}" target="_blank" rel="noopener">Open ↗</a>`); OV.reopen = () => openChapter(b, part, link); OV.back = () => openBook(b.key);
  $("#ovb").classList.add("rd"); $("#ovb").innerHTML = `<div class="reader"><iframe src="${esc(link)}" title="${esc(ch.title)}" referrerpolicy="no-referrer"></iframe>
    <div class="guide" id="gd"><div class="row"><b style="flex:1">Study guide · ${type}</b><button class="btn ghost sm" id="gmin">Hide</button></div>
      <p style="margin:8px 0">${esc(GUIDE.chapterTips[type]||"")}</p>${part.plan?`<div class="tipc"><b>Plan for this part</b>${esc(part.plan)}</div>`:""}
      <textarea id="cnote" rows="3" placeholder="Your notes for this chapter">${esc(S.notes[link]||"")}</textarea>
      <div class="row" style="margin-top:10px"><button class="btn ok sm" id="cdone">${S.bookDone[link]?"Studied ✓":"Mark as studied"}</button><button class="btn ghost sm" id="cadd">${icon("plus")} Add a card</button></div></div></div>`;
  $("#gmin").onclick = () => { const g = $("#gd"); g.classList.toggle("min"); $("#gmin").textContent = g.classList.contains("min") ? "Show" : "Hide"; };
  $("#cnote").oninput = e => { S.notes[link] = e.target.value; save(); };
  $("#cadd").onclick = () => addCardForm();
  $("#cdone").onclick = () => { if (!S.bookDone[link]) { S.bookDone[link] = today(); S.cnt.chapters++; addXP(10); addInput("read", Math.min(30, Math.max(5,(Date.now()-t0)/60000))); sfx("done"); toast("Chapter studied! +10 XP"); checkAch(); planCheck(); } save(); $("#cdone").textContent = "Studied ✓"; };
}

/* ================= podcasts ================= */
let PODS = null;
function loadPods(){ if (PODS) return Promise.resolve(PODS); return fetch("sol-podcasts.json", {cache:"no-cache"}).then(r=>r.json()).then(p => PODS = p).catch(() => []); }
const durMin = d => { const p = String(d).split(":").map(Number); if (p.some(isNaN)) return d; const sec = p.reduce((a,b)=>a*60+b,0); return Math.max(1,Math.round(sec/60))+" min"; };
const fmtT = s => !isFinite(s) ? "0:00" : Math.floor(s/60)+":"+pad(Math.floor(s%60));
function openPod(id){
  const p = PODS.find(x=>x.id===id); if (!p) return;
  const box = openOv(p.name, "");
  box.innerHTML = `<div class="row" style="align-items:flex-start"><img src="${esc(p.img)}" alt="" style="width:96px;height:96px;border-radius:16px"><div style="flex:1"><span class="pill on">${esc(p.level)}</span><p style="margin:6px 0 0;font-weight:700">${esc(p.blurb)}</p></div></div>
    <div style="margin-top:14px">${p.eps.map((e,i)=>{ const st = S.pod[e.u]; return `<div class="ep"><button class="pb" data-ep="${i}" aria-label="Play episode">${icon("play")}</button><div style="flex:1;min-width:0"><b>${esc(e.t)}</b><small>${esc(e.d)}${e.dur?" · "+esc(durMin(e.dur)):""}${st?.done?" · ✓ finished":st?.t?` · ${fmtT(st.t)} in`:""}</small>${e.s?`<p>${esc(e.s)}</p>`:""}</div></div>`; }).join("")}</div>`;
  box.onclick = ev => { const b = ev.target.closest("[data-ep]"); if (b) playPod(p, p.eps[+b.dataset.ep]); };
}
const POD = $("#pod"); let PCUR = null, lastT = null;
function playPod(p, e){
  stopVoice(); PCUR = {p, e}; POD.defaultPlaybackRate = S.set.podRate || 1; POD.src = e.u; POD.playbackRate = S.set.podRate || 1; POD.onplaying = () => { if (POD.playbackRate !== (S.set.podRate||1)) POD.playbackRate = S.set.podRate || 1; };
  const st = S.pod[e.u], at = st && !st.done ? st.t||0 : 0; POD._wait = true;
  POD.addEventListener("loadedmetadata", () => { if (at) POD.currentTime = at; POD._wait = false; }, {once:true});
  POD.play().catch(()=>{}); $("#pimg").src = p.img; $("#ptt").innerHTML = `${esc(e.t)}<small>${esc(p.name)}</small>`;
  $("#player").classList.add("on"); document.body.classList.add("playing"); $("#prate").textContent = (S.set.podRate||1)+"×";
  if ("mediaSession" in navigator) navigator.mediaSession.metadata = new MediaMetadata({title:e.t, artist:p.name, artwork:[{src:p.img, sizes:"600x600"}]});
}
function pausePod(){ try { POD.pause(); } catch(e) {} }
POD.addEventListener("play", () => { $("#pplay").innerHTML = icon("pause"); lastT = Date.now(); });
POD.addEventListener("pause", () => { $("#pplay").innerHTML = icon("play"); lastT = null; });
POD.addEventListener("timeupdate", () => {
  if (!PCUR) return; $("#player .bar i").style.width = (100*POD.currentTime/(POD.duration||1))+"%";
  if (lastT) { const dt = (Date.now()-lastT)/60000; lastT = Date.now(); if (dt>0 && dt<.2) { S.input.listen += dt; lg().in += dt; } }
  if (POD._wait) return;
  const st = S.pod[PCUR.e.u] ||= {}; st.t = POD.currentTime; if (POD.duration && POD.currentTime/POD.duration > .92 && !st.done) { st.done = today(); addXP(10); toast("Episode finished! +10 XP"); sfx("done"); planCheck(); checkAch(); }
  if (!POD._s || Date.now()-POD._s > 5000) { POD._s = Date.now(); save(); }
});
$("#pplay").onclick = () => POD.paused ? POD.play() : POD.pause();
$("#pback").onclick = () => POD.currentTime = Math.max(0, POD.currentTime-10);
$("#pfwd").onclick = () => POD.currentTime += 10;
$("#prate").onclick = () => { const r = [1,1.15,.8,.9][([1,1.15,.8,.9].indexOf(S.set.podRate||1)+1)%4]; S.set.podRate = r; POD.defaultPlaybackRate = r; POD.playbackRate = r; $("#prate").textContent = r+"×"; save(); };
$("#pclose").onclick = () => { POD.pause(); save(); $("#player").classList.remove("on"); document.body.classList.remove("playing"); PCUR = null; planCheck(); };

/* ================= reminders ================= */
function reminderHTML(standalone){
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
  if (isIOS && !standalone) return `<p>On iPhone, reminders only work in the installed app. Open Sol from your Home Screen (Safari → Share → <b>Add to Home Screen</b>), then come back here.</p>`;
  if (!("PushManager" in window) || !("serviceWorker" in navigator)) return `<p>This browser can't do push reminders. Use a calendar reminder instead:</p>${icsHTML()}`;
  const on = S.rem.code && Notification.permission === "granted";
  return `<p>Get a nudge every evening at about 6pm (7pm in summer), like Duolingo.</p>
    ${on?`<p style="font-weight:800;color:var(--ok-d)">Switched on for this device.</p><p class="muted">If you haven't yet, send this code to Claude once so the daily reminder knows where to find this device:</p><div class="code" id="rcode">${esc(S.rem.code)}</div><div class="row" style="margin-top:8px"><button class="btn ghost sm" id="rcopy">Copy code</button><button class="btn ghost sm" id="rtest">Send a test</button></div>`
        :`<button class="btn" id="ron">${icon("bell")} Turn on reminders</button>`}
    <details style="margin-top:12px"><summary style="font-size:15px">Or use a calendar reminder</summary>${icsHTML()}</details>`;
}
const icsHTML = () => `<div class="row" style="margin-top:8px"><input type="time" id="rtime" value="${S.rem.time||"19:00"}" style="width:auto;font-size:16px;padding:8px;border-radius:10px;border:2px solid var(--line);background:var(--panel);color:var(--ink)"><button class="btn ghost sm" id="rics">Add daily calendar alert</button></div>`;
function bindReminder(){
  const b64 = s => { const p = "=".repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g,"+").replace(/_/g,"/")); return Uint8Array.from([...r].map(c=>c.charCodeAt(0))); };
  if ($("#ron")) $("#ron").onclick = async () => {
    try {
      const perm = await Notification.requestPermission(); if (perm !== "granted") { toast("Notifications were blocked. Allow them in Settings"); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:b64(VAPID)});
      S.rem.code = btoa(JSON.stringify(sub)); save();
      reg.showNotification("¡Hola! Reminders are on ☀️", {body:"Sol will nudge you every evening.", icon:"sol-icon-192.png", badge:"sol-icon-192.png"});
      show("me");
    } catch(e) { toast("Couldn't turn on reminders: "+e.message); }
  };
  if ($("#rcopy")) $("#rcopy").onclick = async () => { try { await navigator.clipboard.writeText(S.rem.code); toast("Code copied. Paste it to Claude"); } catch(e) { toast("Select the code and copy it"); } };
  if ($("#rtest")) $("#rtest").onclick = async () => { try { const reg = await navigator.serviceWorker.ready; await reg.showNotification("¿Practicamos? 🔥", {body:"This is what your daily reminder looks like.", icon:"sol-icon-192.png"}); } catch(e) { toast("Notifications are blocked. Allow them in Settings"); } };
  if ($("#rics")) $("#rics").onclick = () => {
    const tm = $("#rtime").value || "19:00"; S.rem.time = tm; save(); const [hh,mm] = tm.split(":"), d = today().replace(/-/g,"");
    const ie = t => t.replace(/[\\;,]/g, m => "\\"+m), fold = l => l.length <= 74 ? l : l.match(/.{1,73}/g).join("\r\n "); const ics = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Sol//Spanish//EN","BEGIN:VEVENT",`UID:sol-daily-${Date.now()}@sol`,`DTSTAMP:${d}T000000Z`,`DTSTART:${d}T${hh}${mm}00`,"DURATION:PT15M","RRULE:FREQ=DAILY","SUMMARY:Spanish with Sol ☀️","DESCRIPTION:"+ie("Time for today's Spanish: a lesson, your flashcards and a bit of listening. "+location.href.split("#")[0]),"URL:"+location.href.split("#")[0],"BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:Spanish time!","TRIGGER:PT0M","END:VALARM","END:VEVENT","END:VCALENDAR"].map(fold).join("\r\n");
    const a = document.createElement("a"); a.href = "data:text/calendar;charset=utf-8,"+encodeURIComponent(ics); a.download = "sol-reminder.ics"; document.body.appendChild(a); a.click(); a.remove();
  };
}

/* ================= global clicks ================= */
document.addEventListener("click", e => {
  const pop = $("#pop");
  const s = e.target.closest("[data-say]"); if (s) { say(s.dataset.say); return; }
  const sl = e.target.closest("[data-slow]"); if (sl) { say(sl.dataset.slow, true); return; }
  const sq = e.target.closest("[data-seq]"); if (sq) { seqPlay(sq.closest(".passage")); return; }
  const tr = e.target.closest("[data-tr]"); if (tr) { const em = tr.nextElementSibling; em.hidden = !em.hidden; return; }
  const ta = e.target.closest("[data-trall]"); if (ta) { const ems = (ta.closest(".passage") || $("#ovb")).querySelectorAll("em"); const h = [...ems].some(x=>x.hidden); ems.forEach(x=>x.hidden=!h); return; }
  const w = e.target.closest(".w");
  if (w) {
    const r = w.getBoundingClientRect(), g = w.dataset.g, word = w.dataset.w, line = w.closest("[data-line]");
    pop.innerHTML = `<b>${esc(word)}</b>${g?esc(g):`<span style="opacity:.8">No translation saved. <a href="https://www.spanishdict.com/translate/${encodeURIComponent(word)}" target="_blank" rel="noopener" style="color:var(--sun)">Look it up ↗</a></span>`}<br><button id="padd">+ Add to my cards</button>`;
    pop.style.display = "block"; pop.style.left = Math.max(8, Math.min(innerWidth-290, r.left))+"px"; const ph = pop.offsetHeight; pop.style.top = (r.bottom+8+ph > innerHeight-8 ? Math.max(8, r.top-8-ph) : r.bottom+8)+"px";
    say(word);
    $("#padd").onclick = ev => { ev.stopPropagation(); pop.style.display = "none"; const ex = line ? first(line.dataset.line).replace(LBL,"") : ""; const en = line?.querySelector("em")?.textContent || "";
      if (hasMine(word)) toast("Already in your cards"); else if (g) { S.mine.push([word, g, ex, en]); S.deckOn.mine = true; save(); sfx("coin"); toast("Added to My cards"); checkAch(); } else addCardForm({es:word, en:"", ex, exEn:en}); };
    return;
  }
  if (!e.target.closest("#pop")) pop.style.display = "none";
  const g = e.target.closest("[data-go]");
  if (g) { const [u,i] = g.dataset.go.split(",").map(Number); if (!unlocked(u,i)) { toast("Finish the lesson before this one first"); sfx("bad"); return; } startLesson(u, NODES[i].k); return; }
  const st = e.target.closest("[data-study]"); if (st) { study(activeDecks()); return; }
  const pl = e.target.closest("[data-plan]"); if (pl) { PLAN[+pl.dataset.plan].go(); return; }
  if (e.target.closest("[data-mist]")) { startLesson(0, "mistakes"); return; }
  const dk = e.target.closest("[data-deck]"); if (dk) { openDeck(dk.dataset.deck); return; }
  const sy = e.target.closest("[data-story]"); if (sy) { openStory(sy.dataset.story); return; }
  const bk = e.target.closest("[data-book]"); if (bk) { openBook(bk.dataset.book); return; }
  const pd = e.target.closest("[data-pod]"); if (pd) { openPod(pd.dataset.pod); return; }
  const vd = e.target.closest("[data-vid]"); if (vd) { const id = vd.dataset.vid; const box = openOv(vd.dataset.vt, ""); box.innerHTML = videoHTML(id) + `<p><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Open on YouTube</a></p><button class="btn ok" id="vw">${S.vids[id]?"Watched ✓":"Mark as watched"}</button>`; bindVideos(box); box.querySelector(".thumb").click(); $("#vw").onclick = () => { if (!S.vids[id]) { S.vids[id] = today(); addInput("listen", 8); addXP(5); planCheck(); } save(); $("#vw").textContent = "Watched ✓"; }; return; }
  const gd = e.target.closest("[data-guide]"); if (gd) { const u = +gd.dataset.guide, un = U[u]; if (!un) return; const box = openOv(`${u+1}. ${un.title}`, ""); box.innerHTML = `<p class="muted" style="font-weight:700">${esc(un.sub)}</p>${un.teach.map(c=>`<h3 style="margin:16px 0 6px">${esc(c.h)}</h3>${teachHTML(c,true)}`).join("")}<h3 style="margin:16px 0 6px">Words</h3><table>${un.vocab.map(([a,b])=>`<tr><td><span data-say="${esc(a)}" style="cursor:pointer">${esc(a)}</span></td><td>${esc(b)}</td></tr>`).join("")}</table>`; return; }
});

const VERBS = [
  ["ser","to be (what)",["soy","eres","es","somos","sois","son"],["fui","fuiste","fue","fuimos","fuisteis","fueron"],["era","eras","era","éramos","erais","eran"],["seré","serás","será","seremos","seréis","serán"]],
  ["estar","to be (how / where)",["estoy","estás","está","estamos","estáis","están"],["estuve","estuviste","estuvo","estuvimos","estuvisteis","estuvieron"],["estaba","estabas","estaba","estábamos","estabais","estaban"],["estaré","estarás","estará","estaremos","estaréis","estarán"]],
  ["tener","to have",["tengo","tienes","tiene","tenemos","tenéis","tienen"],["tuve","tuviste","tuvo","tuvimos","tuvisteis","tuvieron"],["tenía","tenías","tenía","teníamos","teníais","tenían"],["tendré","tendrás","tendrá","tendremos","tendréis","tendrán"]],
  ["ir","to go",["voy","vas","va","vamos","vais","van"],["fui","fuiste","fue","fuimos","fuisteis","fueron"],["iba","ibas","iba","íbamos","ibais","iban"],["iré","irás","irá","iremos","iréis","irán"]],
  ["hacer","to do / make",["hago","haces","hace","hacemos","hacéis","hacen"],["hice","hiciste","hizo","hicimos","hicisteis","hicieron"],["hacía","hacías","hacía","hacíamos","hacíais","hacían"],["haré","harás","hará","haremos","haréis","harán"]],
  ["poder","can / to be able",["puedo","puedes","puede","podemos","podéis","pueden"],["pude","pudiste","pudo","pudimos","pudisteis","pudieron"],["podía","podías","podía","podíamos","podíais","podían"],["podré","podrás","podrá","podremos","podréis","podrán"]],
  ["querer","to want",["quiero","quieres","quiere","queremos","queréis","quieren"],["quise","quisiste","quiso","quisimos","quisisteis","quisieron"],["quería","querías","quería","queríamos","queríais","querían"],["querré","querrás","querrá","querremos","querréis","querrán"]],
  ["decir","to say / tell",["digo","dices","dice","decimos","decís","dicen"],["dije","dijiste","dijo","dijimos","dijisteis","dijeron"],["decía","decías","decía","decíamos","decíais","decían"],["diré","dirás","dirá","diremos","diréis","dirán"]],
  ["venir","to come",["vengo","vienes","viene","venimos","venís","vienen"],["vine","viniste","vino","vinimos","vinisteis","vinieron"],["venía","venías","venía","veníamos","veníais","venían"],["vendré","vendrás","vendrá","vendremos","vendréis","vendrán"]],
  ["saber","to know (facts)",["sé","sabes","sabe","sabemos","sabéis","saben"],["supe","supiste","supo","supimos","supisteis","supieron"],["sabía","sabías","sabía","sabíamos","sabíais","sabían"],["sabré","sabrás","sabrá","sabremos","sabréis","sabrán"]],
  ["poner","to put",["pongo","pones","pone","ponemos","ponéis","ponen"],["puse","pusiste","puso","pusimos","pusisteis","pusieron"],["ponía","ponías","ponía","poníamos","poníais","ponían"],["pondré","pondrás","pondrá","pondremos","pondréis","pondrán"]],
  ["salir","to go out / leave",["salgo","sales","sale","salimos","salís","salen"],["salí","saliste","salió","salimos","salisteis","salieron"],["salía","salías","salía","salíamos","salíais","salían"],["saldré","saldrás","saldrá","saldremos","saldréis","saldrán"]],
  ["dar","to give",["doy","das","da","damos","dais","dan"],["di","diste","dio","dimos","disteis","dieron"],["daba","dabas","daba","dábamos","dabais","daban"],["daré","darás","dará","daremos","daréis","darán"]],
  ["ver","to see / watch",["veo","ves","ve","vemos","veis","ven"],["vi","viste","vio","vimos","visteis","vieron"],["veía","veías","veía","veíamos","veíais","veían"],["veré","verás","verá","veremos","veréis","verán"]],
  ["hablar","to speak (regular -ar)",["hablo","hablas","habla","hablamos","habláis","hablan"],["hablé","hablaste","habló","hablamos","hablasteis","hablaron"],["hablaba","hablabas","hablaba","hablábamos","hablabais","hablaban"],["hablaré","hablarás","hablará","hablaremos","hablaréis","hablarán"]],
  ["comer","to eat (regular -er)",["como","comes","come","comemos","coméis","comen"],["comí","comiste","comió","comimos","comisteis","comieron"],["comía","comías","comía","comíamos","comíais","comían"],["comeré","comerás","comerá","comeremos","comeréis","comerán"]],
  ["vivir","to live (regular -ir)",["vivo","vives","vive","vivimos","vivís","viven"],["viví","viviste","vivió","vivimos","vivisteis","vivieron"],["vivía","vivías","vivía","vivíamos","vivíais","vivían"],["viviré","vivirás","vivirá","viviremos","viviréis","vivirán"]]];

/* ================= start ================= */
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  const hadSW = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sol-sw.js").then(reg => document.addEventListener("visibilitychange", () => { if (document.visibilityState==="visible") reg.update().catch(()=>{}); })).catch(()=>{});
  let reloaded = false;   // a new version took over: reload when it's safe, so updates show straight away
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (reloaded) return; const go = () => { if (!L && !$("#ov").classList.contains("on") && (POD.paused||!PCUR)) { reloaded = true; location.reload(); } else setTimeout(go, 4000); }; if (hadSW) go(); });
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && !L && !$("#ov").classList.contains("on")) show(tab); else save(); });
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
show("learn");
if (location.hash === "#cards") study(activeDecks());
if (!S.cnt.lessons) setTimeout(()=>toast("¡Bienvenido! Tap Start to begin"), 700);
window.__sol = {S:()=>S, L:()=>L, start:startLesson, study, openStory, openBook, openPod:id=>loadPods().then(()=>openPod(id)), U};
}
