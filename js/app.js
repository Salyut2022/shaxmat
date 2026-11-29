{
'use strict';
/* ================= yordamchilar ================= */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=s=>{if(s==null)return'';s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
const fmtT=s=>s==null?'':s<60?s+' s':Math.floor(s/60)+' daq'+(s%60?' '+s%60+' s':'');
const clkStr=s=>{s=Math.round(s);return Math.floor(s/3600)+':'+String(Math.floor(s%3600/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const OYLAR=['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentyabr','oktyabr','noyabr','dekabr'];
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(_){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}}};
async function getJSON(u){const r=await fetch(u,{headers:{Accept:'application/json'}});if(!r.ok)throw new Error(r.status);return r.json()}
async function getText(u){const r=await fetch(u);if(!r.ok)throw new Error(r.status);return r.text()}

/* ================= shaxmatchi ismlari ================= */
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9 ]+/g,' ').split(' ').filter(Boolean).sort().join(' ');
const PIDX=new Map();for(const k in P){PIDX.set(norm(k),k);(P[k].a||[]).forEach(a=>PIDX.set(norm(a),k))}
const pkey=name=>PIDX.get(norm(name))||null;
const pid=name=>pkey(name)||norm(name);           // bitta odamning barcha yozilishlari uchun yagona id
const pinfo=name=>P[pkey(name)]||{};
const nm=name=>pinfo(name).n||String(name||'?');

/* ================= kategoriyalar ================= */
const CATS={all:"Hammasi",wch:"Jahon chempionati va saralash",olympiad:"Olimpiada",fide:"FIDE turnirlari",other:"Boshqa turnir va matchlar",demo:"Namuna",import:"Yuklanganlar"};
function tourCat(name){if(/olympiad|olimpiad/i.test(name))return'olympiad';if(/world (chess )?championship|wcc|candidates|world cup|world rapid|world blitz|fide grand prix|grand swiss/i.test(name))return'wch';return'fide'}

/* ================= PGN ================= */
function parsePGN(text){
  const games=[];const chunks=text.replace(/\r/g,'').split(/\n(?=\[Event )/);
  for(const ch of chunks){
    if(!ch.trim())continue;
    const h={};ch.replace(/^\[(\w+)\s+"((?:[^"\\]|\\.)*)"\]\s*$/gm,(_,k,v)=>{h[k]=v;return''});
    const body=ch.replace(/^\[.*\]\s*$/gm,'');
    const toks=[];let i=0,depth=0;const L=body.length;
    while(i<L){const c=body[i];
      if(c==='{'){let j=body.indexOf('}',i);if(j<0)j=L;if(!depth&&toks.length)toks[toks.length-1].c+=body.slice(i+1,j);i=j+1;continue}
      if(c===';'){const j=body.indexOf('\n',i);i=j<0?L:j;continue}
      if(c==='('){depth++;i++;continue}if(c===')'){depth--;i++;continue}
      if(c===' '||c==='\n'||c==='\t'){i++;continue}
      let j=i;while(j<L&&!' \n\t{}();'.includes(body[j]))j++;
      const w=body.slice(i,j);i=j;if(depth)continue;
      if(/^\d+\.+$/.test(w)||/^\$\d+$/.test(w)||/^(1-0|0-1|1\/2-1\/2|\*)$/.test(w))continue;
      const m=w.replace(/^\d+\.+/,'').replace(/[!?]+$/,'');if(m)toks.push({s:m,c:''});}
    if(!toks.length&&!h.White)continue;
    const t=(s,re)=>{const m=s.match(re);return m?(+m[1])*3600+(+m[2])*60+(+m[3]):null};
    toks.forEach(k=>{k.clk=t(k.c,/\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/);k.emt=t(k.c,/\[%emt\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/);delete k.c});
    games.push({h,toks,cat:h.Category||'import'});
  }
  return games;
}
function tcParse(tc){if(!tc||tc==='-'||tc==='?')return null;
  const s=tc.split(':').map(x=>{const m=x.match(/^(?:(\d+)\/)?(\d+)(?:\+(\d+))?$/);return m?{mv:m[1]?+m[1]:0,t:+m[2],inc:m[3]?+m[3]:0}:null});return s.every(Boolean)&&s.length?s:null}
function tcDescribe(tc){const s=tcParse(tc);if(!s)return'';const d=x=>x%60?x+' soniya':(x/60)+' daqiqa';
  return s.map((x,i)=>(x.mv?x.mv+' yurishga ':(i?'qolgan o\'yinga ':''))+d(x.t)+(x.inc?' + har yurishga '+x.inc+' soniya':'')).join(', keyin ')}
function tcFromText(t){if(!t)return null;t=t.toLowerCase();let m;
  if(m=t.match(/^\s*(\d+)\s*\+\s*(\d+)\s*$/))return (+m[1]*60)+'+'+m[2];
  if(m=t.match(/(\d+)\s*min(?:utes)?\s*(?:\/|for)\s*(\d+)\s*moves?[^\d]+(\d+)\s*min(?:utes)?/)){const i=t.slice(m.index+m[0].length).match(/(\d+)\s*s(?:ec)?/);return `${m[2]}/${+m[1]*60}:${+m[3]*60}${i?'+'+i[1]:''}`}
  if(m=t.match(/(\d+)\s*min(?:utes)?[^\d+]*(?:\+\s*(\d+)\s*s)?/))return (+m[1]*60)+(m[2]?'+'+m[2]:'');return null}
function tcType(g){const f=g.fideTc;if(f==='rapid')return'Tezkor (rapid)';if(f==='blitz')return'Blits';if(f==='standard')return'Klassik';
  const txt=g.h.TC||'';if(/nazoratisiz/i.test(txt))return"O'rtoqlik o'yini (soatsiz)";if(/rapid|tezkor/i.test(txt))return'Tezkor (rapid)';
  const s=tcParse(g.h.TimeControl);if(s){const tot=s[0].t+40*s[0].inc;return tot<600?'Blits':tot<3600?'Tezkor (rapid)':'Klassik'}return'Klassik'}
function computeThink(g){
  const segs=tcParse(g.h.TimeControl);const prev=[null,null],seg=[0,0],cnt=[0,0];
  if(segs){prev[0]=prev[1]=segs[0].t}
  g.toks.forEach((p,i)=>{const s=i%2;cnt[s]++;
    if(p.emt!=null){p.think=Math.round(p.emt);prev[s]=p.clk??prev[s];return}
    if(p.clk==null||prev[s]==null){p.think=null;if(p.clk!=null)prev[s]=p.clk;return}
    const cs=segs?.[seg[s]];let d=prev[s]-p.clk+(cs?.inc||0);
    if(cs&&cs.mv&&cnt[s]===cs.mv&&segs[seg[s]+1]){seg[s]++;cnt[s]=0;const ns=segs[seg[s]];if(d<0)d+=ns.t}
    else if(!segs&&d<-60)d=null;               // nazorat noma'lum, vaqt qo'shilgan
    p.think=d==null||d<0?null:Math.round(d);prev[s]=p.clk});
  g.hasClk=g.toks.some(p=>p.clk!=null);g.hasThink=g.toks.some(p=>p.think!=null);
}
function ensurePlies(g){if(g.plies)return g.plies;const c=new Chess();g.plies=[];g.ok=true;
  for(const t of g.toks){const mv=c.move(t.s,{sloppy:true});if(!mv){g.ok=false;break}
    g.plies.push({san:mv.san,from:mv.from,to:mv.to,fen:c.fen(),chk:c.in_check(),clk:t.clk,think:t.think})}
  return g.plies}

/* ================= debyut nomlari (lichess-org/chess-openings, CC0) ================= */
const OPEN=new Map();
const ECO_UZ={};
async function loadOpenings(){
  try{const parts=await Promise.all('abcde'.split('').map(x=>getText(`https://raw.githubusercontent.com/lichess-org/chess-openings/master/${x}.tsv`)));
    for(const tsv of parts)for(const line of tsv.split('\n').slice(1)){const [eco,name,pgn]=line.split('\t');if(!pgn)continue;
      OPEN.set(pgn.replace(/\d+\.\s*/g,'').trim().split(/\s+/).join(' '),{eco,name})}
    GAMES.forEach(nameOpening);renderList();renderMeta(false)}catch(e){/* tarmoqsiz: PGN dagi Opening tegi qoladi */}
}
function nameOpening(g){if(!OPEN.size)return;let seq='',best=null;for(let i=0;i<Math.min(g.toks.length,36);i++){seq+=(i?' ':'')+g.toks[i].s;const o=OPEN.get(seq);if(o)best=o}
  if(best)g.op=best}
const opName=g=>g.h.Category&&g.h.Opening?g.h.Opening:(g.op?g.op.name:(g.h.Opening||''));
const opEco=g=>g.h.Category&&g.h.ECO?g.h.ECO:(g.op?g.op.eco:(g.h.ECO||''));

/* ================= holat ================= */
let GAMES=parsePGN(PGN_DATA);GAMES.forEach(computeThink);
const PHOTOS={};             // Lichess efirlari bergan rasmlar: norm(ism) -> {src,credit}
const TOURS={};              // yuklangan turnirlar
let cur=0,ply=0,flip=false,timer=null,cat='all',tourF='',shown=150;
const PIECE={k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function initials(name){return nm(name).split(/[\s,()]+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()}
function avatar(name,small){let h=0;for(const ch of nm(name))h=(h*31+ch.charCodeAt(0))%360;
  return `<svg class="${small?'av':'photo'}" viewBox="0 0 100 120" aria-hidden="true"><rect width="100" height="120" fill="hsl(${h} 35% 30%)"/><circle cx="50" cy="44" r="22" fill="hsl(${h} 30% 45%)"/><path d="M10 120c4-30 22-42 40-42s36 12 40 42z" fill="hsl(${h} 30% 45%)"/><text x="50" y="${small?112:52}" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="${small?18:30}" fill="#fff">${esc(initials(name))}</text></svg>`}
const WRES=new Map();
function photoHTML(name,small,fideId){const known=PHOTOS[norm(name)]?.src||WRES.get(pid(name))?.thumb;
  if(known)return `<img class="${small?'av':'photo'}" src="${esc(known)}" alt="${esc(nm(name))}" style="object-fit:cover">`;
  if(WRES.has(pid(name)))return avatar(name,small);
  const id='ph'+Math.random().toString(36).slice(2);
  queueMicrotask(()=>wikiInfo(name,fideId).then(w=>{const el=document.getElementById(id);const src=PHOTOS[norm(name)]?.src||w?.thumb;if(el&&src)el.outerHTML=`<img class="${small?'av':'photo'}" src="${esc(src)}" alt="${esc(nm(name))}" loading="lazy" style="object-fit:cover">`}).catch(()=>{}));
  return `<span id="${id}">${avatar(name,small)}</span>`}

/* ================= ro'yxat va filtrlar ================= */
function catList(){const used=new Set(GAMES.map(g=>g.cat));return Object.keys(CATS).filter(k=>k==='all'||used.has(k))}
function renderCats(){$('#cats').innerHTML=catList().map(k=>`<button class="chip" data-c="${k}" aria-pressed="${k===cat}">${CATS[k]}</button>`).join('')+
  (tourF?`<button class="chip" data-t="x" aria-pressed="true">✕ ${esc(TOURS[tourF]?.name||'turnir')}</button>`:'')}
function renderWho(){const m=new Map();GAMES.forEach(g=>[g.h.White,g.h.Black].forEach(n=>{if(n&&!m.has(pid(n)))m.set(pid(n),n)}));
  const arr=[...m.entries()].sort((a,b)=>nm(a[1]).localeCompare(nm(b[1])));const v=$('#who').value;
  $('#who').innerHTML='<option value="">Barcha shaxmatchilar ('+arr.length+')</option>'+arr.map(([id,n])=>`<option value="${esc(id)}">${esc(nm(n))}</option>`).join('');$('#who').value=v}
function filtered(){const q=$('#q').value.trim().toLowerCase(),w=$('#who').value,e=$('#eco').value;
  return GAMES.map((g,i)=>[g,i]).filter(([g])=>(cat==='all'||g.cat===cat)&&(!tourF||g.tour===tourF)&&(!w||pid(g.h.White)===w||pid(g.h.Black)===w)&&(!e||opEco(g).startsWith(e))&&
   (!q||[g.h.White,g.h.Black,nm(g.h.White),nm(g.h.Black),g.h.Event,g.h.Site,opName(g),opEco(g),g.h.Nick,g.h.Date].join(' ').toLowerCase().includes(q)))
   .sort((a,b)=>(b[0].h.Date||'').localeCompare(a[0].h.Date||''))}
function renderList(){const f=filtered();$('#count').textContent=f.length+' ta o\'yin topildi';
  $('#games').innerHTML=f.length?f.slice(0,shown).map(([g,i])=>`<li><button data-g="${i}" aria-current="${i===cur}"><span class="gt">${esc(nm(g.h.White))} – ${esc(nm(g.h.Black))} <span class="gs">${esc(g.h.Result||'')}</span></span><span class="gs">${esc(g.h.Event||'')}${g.h.Round&&g.h.Round!=='?'?', '+esc(g.h.Round)+'-tur':''} · ${esc((g.h.Date||'').slice(0,4))}</span><span><span class="tag">${esc(CATS[g.cat]||g.cat)}</span>${g.hasClk?'<span class="tag">⏱ soat</span>':''}<span class="gs">${esc(g.h.Nick||opName(g))}</span></span></button></li>`).join('')+(f.length>shown?`<li><button class="more" id="moreG">Yana ko'rsatish (${f.length-shown})</button></li>`:''):'<li class="gs">Hech narsa topilmadi. Filtrni o\'zgartirib ko\'ring.</li>'}

/* ================= doska ================= */
function eloAt(g,side){const e=g.h[side+'Elo'];const y=+(g.h.Date||'').slice(0,4);if(e&&e!=='?'&&e!=='0'&&e!=='-')return e;if(y&&y<1971)return 'FIDE reytingi hali yo\'q edi';return 'noma\'lum'}
function strip(side){const g=GAMES[cur],name=g.h[side],pl=ensurePlies(g);
  let clk=null;for(let i=ply-1;i>=0;i--){if((i%2===0)===(side==='White')&&pl[i].clk!=null){clk=pl[i].clk;break}}
  if(clk==null&&g.hasClk){clk=tcParse(g.h.TimeControl)?.[0]?.t??(pl.find((x,i)=>(i%2===0)===(side==='White')&&x.clk!=null)?.clk??null)}
  const toMove=(ply%2===0)===(side==='White')&&ply<pl.length;const t=g.h[side+'Title'];
  return `${photoHTML(name,1,g.h[side+'FideId'])}<div><button class="nm" data-side="${side}">${t?`<span class="tag">${esc(t)}</span>`:''}${esc(nm(name))}</button><div class="meta">${side==='White'?'Oqlar':'Qoralar'} · Reyting: ${esc(eloAt(g,side))}</div></div>
  <div class="clk ${g.hasClk?(toMove?'on':''):'na'}">${g.hasClk?(clk!=null?fmt(clk):'—'):'soat yozuvi yo\'q'}</div>`}
function curFen(){const g=GAMES[cur];return ply?ensurePlies(g)[ply-1].fen:START}
function renderBoard(){const g=GAMES[cur];const pl=ensurePlies(g);const fen=curFen();
  const grid=fen.split(' ')[0].split('/').map(r=>{const a=[];for(const c of r){if(/\d/.test(c))for(let k=0;k<+c;k++)a.push(null);else a.push(c)}return a});
  const last=ply?pl[ply-1]:null;const turnW=fen.split(' ')[1]==='w';let html='';
  for(let ri=0;ri<8;ri++)for(let fi=0;fi<8;fi++){const r=flip?7-ri:ri,f=flip?7-fi:fi;const sq='abcdefgh'[f]+(8-r);const pc=grid[r][f];
    const isK=pc&&last?.chk&&pc===(turnW?'K':'k');
    html+=`<div style="left:${fi*12.5}%;top:${ri*12.5}%" class="sq ${(r+f)%2?'d':'l'}${last&&(sq===last.from||sq===last.to)?' mv':''}${isK?' chk':''}">${pc?`<span class="pc ${pc===pc.toUpperCase()?'w':'b'}">${PIECE[pc.toLowerCase()]}</span>`:''}${fi===7?`<span class="coord r" style="left:auto;right:3px">${8-r}</span>`:''}${ri===7?`<span class="coord f" style="left:3px;right:auto">${'abcdefgh'[f]}</span>`:''}</div>`}
  $('#board').innerHTML=html;
  const val={p:1,n:3,b:3,r:5,q:9,k:0};let d=0;for(const row of grid)for(const c of row)if(c)d+=(c===c.toUpperCase()?1:-1)*val[c.toLowerCase()];
  $('#mat').textContent=`Yurish ${Math.ceil(ply/2)} / ${Math.ceil(pl.length/2)}`+(last?` · ${Math.ceil(ply/2)}${ply%2?'.':'…'} ${last.san}`:'')+' · Material: '+(d===0?'teng':(d>0?'oqlar +':'qoralar +')+Math.abs(d));
  $('#top').innerHTML=strip(flip?'White':'Black');$('#bot').innerHTML=strip(flip?'Black':'White');
  document.querySelectorAll('#moves button').forEach(b=>b.classList.toggle('cur',+b.dataset.i===ply-1));
  const cb=document.querySelector('#moves button.cur');if(cb)cb.scrollIntoView({block:'nearest'});
  drawChart();drawEvalChart();if($('#engOn').checked)evalPosition()}
function renderMeta(full=true){const g=GAMES[cur],h=g.h;const pl=ensurePlies(g);
  const desc=tcDescribe(h.TimeControl);const tcs=h.TC||desc||g.tcText||(h.TimeControl?'PGN: '+h.TimeControl:'Ma\'lumot yo\'q');
  $('#meta').innerHTML=`${h.Nick?`<p class="nick">${esc(h.Nick)}</p>`:''}<h2>${esc(h.Event||'O\'yin')}</h2><dl>
  <dt>Turi</dt><dd><span class="tag">${esc(CATS[g.cat]||g.cat)}</span></dd>
  <dt>Sana</dt><dd>${esc((h.Date||'?').replace(/\.\?\?/g,''))}${h.Round&&h.Round!=='?'?' · '+esc(h.Round)+'-tur':''}</dd>
  <dt>Joy</dt><dd>${esc(h.Site&&!/^https?:/.test(h.Site)?h.Site:(g.location||h.Site||'?'))}</dd><dt>Natija</dt><dd><b>${esc(h.Result||'*')}</b></dd>
  <dt>Debyut</dt><dd>${esc(opName(g)||'—')}${opEco(g)?` (${esc(opEco(g))})`:''}</dd>
  <dt>O'yin turi</dt><dd>${esc(tcType(g))}</dd><dt>Vaqt nazorati</dt><dd class="tcbig">${esc(tcs)}</dd></dl>
  ${g.ok?'':'<p class="note">Diqqat: PGN dagi ba\'zi yurishlarni o\'qib bo\'lmadi, o\'yin qisman ko\'rsatilmoqda.</p>'}
  <div class="row"><button id="copyPgn">PGN nusxalash</button><button id="copyFen">FEN nusxalash</button>${g.tourUrl?`<a class="row" href="${esc(g.tourUrl)}" target="_blank" rel="noopener" style="align-self:center">Lichess'da ochish</a>`:''}</div>`;
  if(!full)return;
  const rows=[];for(let i=0;i<pl.length;i+=2){const a=pl[i],b=pl[i+1];
    const cell=(p,j)=>p?`<button data-i="${j}">${esc(p.san)}${g.marks?.[j]?`<span style="color:var(--acc)">${g.marks[j]}</span>`:''}</button> <span class="t">${p.think!=null?fmtT(p.think):''}</span>`:'';
    rows.push(`<tr><td class="n">${i/2+1}.</td><td>${cell(a,i)}</td><td>${cell(b,i+1)}</td></tr>`)}
  $('#moves').innerHTML=`<table>${rows.join('')}</table>`;
  $('#chartNote').textContent=g.hasThink?'Yuqorida oqlar, pastda qoralar. Ustunni bossangiz, o\'sha yurishga o\'tadi.':'Bu o\'yin yozuvida soat ma\'lumoti yo\'q: tarixiy partiyalarda vaqt odatda yozilmagan. "Turnirlar (Lichess)" bo\'limidan yuklangan o\'yinlarda har yurish vaqti chiqadi.';
  $('#anBox').hidden=!g.evals;}
const chart=$('#chart');
function drawChart(){const g=GAMES[cur];const W=chart.clientWidth,H=chart.clientHeight;if(!W)return;const pts=ensurePlies(g);
  if(!g.hasThink){chart.innerHTML=`<line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}" stroke="currentColor" opacity=".25"/>`;return}
  const mx=Math.max(30,...pts.map(p=>p.think||0));const n=Math.ceil(pts.length/2);const bw=W/n;const mid=H/2;let s='';
  pts.forEach((p,i)=>{if(p.think==null)return;const h=(p.think/mx)*(mid-14);const x=Math.floor(i/2)*bw+1;const w=Math.max(1,bw-2);const y=i%2?mid+1:mid-1-h;
    s+=`<rect data-i="${i}" x="${x}" y="${y}" width="${w}" height="${Math.max(1,h)}" rx="1.5" fill="${i===ply-1?'#e0413a':i%2?'#2b3a33':'#9cc7ae'}" stroke="${i%2?'#9db1a4':'#2b3a33'}" stroke-width=".6"><title>${Math.floor(i/2)+1}${i%2?'…':'.'} ${esc(p.san)}: ${fmtT(p.think)}</title></rect>`});
  s+=`<line x1="0" x2="${W}" y1="${mid}" y2="${mid}" stroke="currentColor" opacity=".35"/><text x="4" y="12" font-size="11" fill="currentColor" opacity=".7">eng ko'pi ${fmtT(mx)}</text>`;chart.innerHTML=s}
const roChart=new ResizeObserver(()=>{drawChart();drawEvalChart()});roChart.observe(chart);

/* ================= boshqaruv ================= */
function load(i){stop();cancelAnalysis();cur=i;ply=0;ensurePlies(GAMES[i]);renderMeta();renderList();renderBoard()}
function go(p){const g=GAMES[cur];ply=Math.max(0,Math.min(ensurePlies(g).length,p));renderBoard()}
function stop(){clearTimeout(timer);timer=null;$('#bPlay').textContent='▶ Avto'}
function tick(){const g=GAMES[cur];if(ply>=g.plies.length){stop();return}go(ply+1);
  const sp=$('#speed').value;let d=+sp;if(sp==='real'){const nx=g.plies[ply];d=nx&&nx.think!=null?Math.max(300,Math.min(8000,nx.think*1000/60)):1200}timer=setTimeout(tick,d)}
$('#bPlay').onclick=()=>{if(timer){stop();return}if(ply>=GAMES[cur].plies.length)ply=0;$('#bPlay').textContent='⏸ To\'xtatish';timer=setTimeout(tick,200)};
$('#bFirst').onclick=()=>{stop();go(0)};$('#bLast').onclick=()=>{stop();go(1e4)};
$('#bPrev').onclick=()=>{stop();go(ply-1)};$('#bNext').onclick=()=>{stop();go(ply+1)};
$('#bFlip').onclick=()=>{flip=!flip;renderBoard()};
document.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||view!=='arxiv')return;
  if(e.key==='ArrowRight'){stop();go(ply+1)}else if(e.key==='ArrowLeft'){stop();go(ply-1)}else if(e.key==='Home'){stop();go(0)}else if(e.key==='End'){stop();go(1e4)}
  else if(e.key===' '){e.preventDefault();$('#bPlay').click()}else if(e.key==='f'){flip=!flip;renderBoard()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeOv()});
$('#moves').onclick=e=>{const b=e.target.closest('button');if(b){stop();go(+b.dataset.i+1)}};
chart.onclick=e=>{const r=e.target.closest('rect');if(r){stop();go(+r.dataset.i+1)}};
$('#games').onclick=e=>{if(e.target.id==='moreG'){shown+=300;renderList();return}const b=e.target.closest('button[data-g]');if(b){load(+b.dataset.g);if(innerWidth<820)$('.stage').scrollIntoView({behavior:'smooth'})}};
$('#cats').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.t){tourF=''}else cat=b.dataset.c;shown=150;renderCats();renderList()};
$('#q').oninput=()=>{shown=150;renderList()};$('#who').onchange=()=>{shown=150;renderList()};$('#eco').onchange=()=>{shown=150;renderList()};
async function copy(t,btn){try{await navigator.clipboard.writeText(t);btn.textContent='Nusxalandi ✓'}catch(_){btn.textContent='Nusxalab bo\'lmadi'}}
$('#meta').onclick=e=>{const g=GAMES[cur];if(e.target.id==='copyPgn'){const h=Object.entries(g.h).map(([k,v])=>`[${k} "${v}"]`).join('\n');
  const mv=g.plies.map((p,i)=>(i%2?'':(i/2+1)+'. ')+p.san+(p.clk!=null?` {[%clk ${clkStr(p.clk)}]}`:'')).join(' ');copy(h+'\n\n'+mv+' '+(g.h.Result||'*'),e.target)}
  if(e.target.id==='copyFen')copy(curFen(),e.target)};

/* ================= Stockfish ================= */
let sf=null,sfBusy=false,sfPending=null,sfCb=null;
function engine(){if(sf)return sf;try{sf=new Worker('engine/stockfish-19-lite-single.js');sf.onmessage=onSf;sf.postMessage('uci');sf.postMessage('isready')}catch(e){sf=null;$('#ev').textContent='Dvijokni ishga tushirib bo\'lmadi'}return sf}
function onSf(e){const l=String(e.data);
  if(l.startsWith('info')&&/ score /.test(l)&&/ pv /.test(l)&&sfCb){const m=l.match(/score (cp|mate) (-?\d+)/);const d=+(l.match(/depth (\d+)/)||[])[1];const pv=l.split(' pv ')[1]||'';if(m)sfCb.info({t:m[1],v:+m[2],d,pv})}
  else if(l.startsWith('bestmove')){const cb=sfCb;sfBusy=false;sfCb=null;if(cb)cb.done();if(sfPending){const p=sfPending;sfPending=null;runSf(p)}}}
function runSf(job){if(!engine())return;if(sfBusy){sfPending=job;sf.postMessage('stop');return}sfBusy=true;sfCb=job;sf.postMessage('position fen '+job.fen);sf.postMessage(job.go)}
function toWhite(fen,s){const w=fen.split(' ')[1]==='w';return{t:s.t,v:w?s.v:-s.v}}
const evText=s=>s.t==='mate'?(s.v>0?'+M':'−M')+Math.abs(s.v):(s.v>0?'+':s.v<0?'−':'')+Math.abs(s.v/100).toFixed(2);
const evPct=s=>s.t==='mate'?(s.v>0?100:0):50+50*(2/(1+Math.exp(-0.004*s.v))-1);
function pvSan(fen,pv){try{const c=new Chess(fen);const out=[];let n=+fen.split(' ')[5],w=fen.split(' ')[1]==='w';
  for(const u of pv.trim().split(/\s+/).slice(0,6)){const mv=c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});if(!mv)break;out.push((w?n+'. ':out.length?'':n+'… ')+mv.san);if(!w)n++;w=!w}return out.join(' ')}catch(_){return''}}
function evalPosition(){const fen=curFen();const c=new Chess(fen);
  if(c.game_over()){$('#ev').textContent=c.in_checkmate()?'Mat':'Durang';$('#pv').textContent='';setBar(c.in_checkmate()?(c.turn()==='w'?0:100):50,$('#ev').textContent);return}
  runSf({fen,go:'go depth 18',info(s){const w=toWhite(fen,s);$('#ev').textContent=evText(w);$('#pv').textContent=`chuqurlik ${s.d}: ${pvSan(fen,s.pv)}`;setBar(evPct(w),evText(w))},done(){}})}
function setBar(p,t){$('#evalbar i').style.height=p+'%';$('#evalbar b').textContent=t}
$('#engOn').onchange=e=>{$('#evalbar').classList.toggle('on',e.target.checked);if(e.target.checked){$('#ev').textContent='yuklanmoqda…';evalPosition()}else{if(sf&&sfBusy)sf.postMessage('stop');$('#ev').textContent='';$('#pv').textContent=''}};
let anRun=0;
function cancelAnalysis(){anRun++;$('#analyze').textContent="Butun o'yinni tahlil qilish"}
$('#analyze').onclick=()=>{const g=GAMES[cur];if($('#analyze').dataset.busy==='1'){cancelAnalysis();$('#analyze').dataset.busy='';return}
  const run=++anRun;const pl=ensurePlies(g);const fens=[START,...pl.map(p=>p.fen)];g.evals=[];$('#anBox').hidden=false;$('#analyze').dataset.busy='1';
  const step=i=>{if(run!==anRun)return;if(i>=fens.length){finish();return}$('#analyze').textContent=`Tahlil: ${i}/${fens.length-1} (to'xtatish)`;
    const fen=fens[i];const c=new Chess(fen);if(c.game_over()){g.evals[i]=c.in_checkmate()?{t:'mate',v:c.turn()==='w'?-1:1}:{t:'cp',v:0};step(i+1);return}
    let last=null;runSf({fen,go:'go movetime 250',info(s){last=toWhite(fen,s)},done(){g.evals[i]=last||{t:'cp',v:0};drawEvalChart();step(i+1)}})};
  const finish=()=>{$('#analyze').dataset.busy='';$('#analyze').textContent="Qayta tahlil qilish";g.marks={};let bl=0,mi=0;
    const cp=s=>s.t==='mate'?(s.v>0?1500:-1500):Math.max(-1500,Math.min(1500,s.v));
    for(let i=1;i<g.evals.length;i++){const loss=(i%2?1:-1)*(cp(g.evals[i-1])-cp(g.evals[i]));if(loss>=300){g.marks[i-1]='??';bl++}else if(loss>=150){g.marks[i-1]='?';mi++}}
    $('#anNote').textContent=`Stockfish (har pozitsiyaga 0,25 soniya): ${bl} ta qo'pol xato (??), ${mi} ta xato (?). Grafikni bossangiz, o'sha yurishga o'tadi.`;renderMeta();renderBoard()};
  $('#anNote').textContent='Tahlil ketmoqda…';step(0)};
const evchart=$('#evchart');
function drawEvalChart(){const g=GAMES[cur];if(!g.evals||!g.evals.length)return;const W=evchart.clientWidth,H=evchart.clientHeight;if(!W)return;
  const n=Math.max(2,ensurePlies(g).length+1);const x=i=>i/(n-1)*W;const y=s=>H-(evPct(s)/100)*H;
  let d='M0 '+H;g.evals.forEach((s,i)=>{if(s)d+=` L${x(i).toFixed(1)} ${y(s).toFixed(1)}`});d+=` L${x(g.evals.length-1).toFixed(1)} ${H} Z`;
  evchart.innerHTML=`<rect width="${W}" height="${H}" fill="#2b3a33"/><path d="${d}" fill="#eeeed2"/><line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}" stroke="#e0413a" stroke-dasharray="3 3" opacity=".6"/><line x1="${x(ply)}" x2="${x(ply)}" y1="0" y2="${H}" stroke="#e0413a" stroke-width="2"/>`}
evchart.onclick=e=>{const r=evchart.getBoundingClientRect();const n=ensurePlies(GAMES[cur]).length;stop();go(Math.round((e.clientX-r.left)/r.width*n))};

/* ================= Wikipedia / Wikidata ================= */
const WCACHE=new Map();
async function wikiInfo(name,fideId){const k=pid(name);if(WCACHE.has(k))return WCACHE.get(k);
  const pr=(async()=>{const saved=store.get('w:'+k);if(saved&&Date.now()-saved.ts<7*864e5)return saved;
    let title=pinfo(name).w||null,qid=null,ent=null;
    if(!title&&fideId&&fideId!=='0'){const s=await getJSON(`https://www.wikidata.org/w/api.php?action=query&list=search&srsearch=haswbstatement:P1440=${encodeURIComponent(fideId)}&format=json&origin=*`);qid=s?.query?.search?.[0]?.title||null}
    if(qid){const e=await getJSON(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${qid}&props=claims|sitelinks&format=json&origin=*`);ent=e.entities?.[qid];title=ent?.sitelinks?.enwiki?.title||null}
    else if(title){const e=await getJSON(`https://www.wikidata.org/w/api.php?action=wbgetentities&sites=enwiki&titles=${encodeURIComponent(title)}&props=claims|sitelinks&format=json&origin=*`);ent=Object.values(e.entities||{})[0];if(ent&&ent.missing!==undefined)ent=null}
    const out={ts:Date.now(),title,elo:[]};
    if(ent){out.qid=ent.id;for(const c of ent.claims?.P1087||[]){const v=+c.mainsnak?.datavalue?.value?.amount;const t=c.qualifiers?.P585?.[0]?.datavalue?.value?.time;if(v&&t)out.elo.push({d:t.slice(1,8),v})}
      out.elo.sort((a,b)=>a.d.localeCompare(b.d));out.fide=ent.claims?.P1440?.[0]?.mainsnak?.datavalue?.value||null}
    if(title){const pg=await getJSON(`https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=pageimages|extracts&exintro=1&explaintext=1&exsentences=2&piprop=thumbnail|name&pithumbsize=360&titles=${encodeURIComponent(title)}`);
      const p=Object.values(pg.query?.pages||{})[0];if(p&&!('missing' in p)){out.thumb=p.thumbnail?.source;out.file=p.pageimage;out.extract=p.extract}}
    store.set('w:'+k,out);return out})().then(r=>{WRES.set(k,r);return r});
  WCACHE.set(k,pr);pr.catch(()=>WCACHE.delete(k));return pr}
const ymUz=d=>{const [y,m]=d.split('-');return `${y}-yil ${OYLAR[+m-1]||''}`.trim()};

/* ================= shaxmatchi kartochkasi ================= */
const ov=$('#ov');function closeOv(){ov.classList.remove('open')}
ov.onclick=e=>{if(e.target===ov||e.target.closest('.x'))closeOv()};
document.querySelector('.stage').addEventListener('click',e=>{const b=e.target.closest('button.nm');if(b){const g=GAMES[cur];openPlayer(g.h[b.dataset.side],g,b.dataset.side)}});
function gamesOf(id){return GAMES.map((x,i)=>[x,i]).filter(([x])=>pid(x.h.White)===id||pid(x.h.Black)===id)}
function score(list,id){const r=[0,0,0];list.forEach(([x])=>{const s=x.h.Result;if(s==='1/2-1/2')r[1]++;else if(s==='1-0'||s==='0-1'){((s==='1-0')===(pid(x.h.White)===id))?r[0]++:r[2]++}});return r}
function openPlayer(name,g,side){const id=pid(name);const p=pinfo(name);const fideId=g?.h[side+'FideId'];
  const mine=gamesOf(id);const wdl=score(mine,id);
  const opps=new Map();mine.forEach(([x])=>{const o=pid(x.h.White)===id?x.h.Black:x.h.White;const oid=pid(o);if(!opps.has(oid))opps.set(oid,{n:o,c:0});opps.get(oid).c++});
  const oppSel=g?pid(side==='White'?g.h.Black:g.h.White):([...opps.entries()].sort((a,b)=>b[1].c-a[1].c)[0]||[''])[0];
  const pre=!p.pk&&!p.bot&&p.y&&+p.y.slice(0,4)<1930;
  $('#modal').innerHTML=`<button class="x" aria-label="Yopish">✕</button>
  <div class="ph">${photoHTML(name,0,fideId)}<div><h3>${esc(nm(name))}</h3><div class="gs">${esc(p.t||'')}</div><div class="gs">${esc(p.c||g?.h[side+'Team']||g?.h[side+'Fed']||'')}${p.y?' · '+esc(p.y):''}</div><div class="credit" id="mCredit"></div></div></div>
  <div class="big">${g?`<div><span>Shu o'yindagi reyting (${esc((g.h.Date||'').slice(0,4))})</span><b>${esc(eloAt(g,side))}</b></div>`:''}
  <div><span>Eng yuqori FIDE reytingi</span><b id="mPk">${p.pk?esc(p.pk):'—'}</b><span id="mPd">${p.pk?esc(p.pd):p.bot?'Kompyuter, reyting berilmagan':pre?'FIDE reytingi (1971) joriy etilishidan oldin':'qidirilmoqda…'}</span></div></div>
  ${p.ach?`<ul>${p.ach.map(a=>`<li>${esc(a)}</li>`).join('')}</ul>`:''}
  <p class="gs" id="mExt"></p>
  <h4 style="margin:12px 0 0">Reyting tarixi</h4><div class="rfig"><svg id="rchart" role="img" aria-label="Reyting grafigi"></svg></div><p class="note" id="rNote">Wikidata'dan yuklanmoqda…</p>
  <p class="gs">Yuklangan o'yinlari: ${mine.length} ta · ${wdl[0]} g'alaba, ${wdl[1]} durang, ${wdl[2]} mag'lubiyat</p>
  ${opps.size?`<div class="h2h"><h4 style="margin:0 0 6px">O'zaro o'yinlar</h4><select id="oppSel" aria-label="Raqib">${[...opps.entries()].sort((a,b)=>nm(a[1].n).localeCompare(nm(b[1].n))).map(([oid,o])=>`<option value="${esc(oid)}"${oid===oppSel?' selected':''}>${esc(nm(o.n))} (${o.c})</option>`).join('')}</select><div id="h2hOut"></div></div>`:''}
  ${p.w?`<p class="note"><a href="https://en.wikipedia.org/wiki/${encodeURIComponent(p.w)}" target="_blank" rel="noopener">Wikipedia sahifasi</a></p>`:''}`;
  ov.classList.add('open');$('#modal .x').focus();
  const h2h=()=>{const oid=$('#oppSel').value;const list=mine.filter(([x])=>pid(x.h.White)===oid||pid(x.h.Black)===oid);const r=score(list,id);const tot=r[0]+r[1]+r[2]||1;
    $('#h2hOut').innerHTML=`<div class="score" aria-label="Natijalar"><i style="width:${r[0]/tot*100}%;background:#5a8f6c"></i><i style="width:${r[1]/tot*100}%;background:#b7bfb9"></i><i style="width:${r[2]/tot*100}%;background:#e0413a"></i></div>
    <p class="gs">${esc(nm(name))}: ${r[0]} g'alaba, ${r[1]} durang, ${r[2]} mag'lubiyat (${r[0]+r[1]/2} / ${r[0]+r[1]+r[2]} ochko)</p>
    <ul>${list.slice(0,40).map(([x,i])=>`<li><a href="#arxiv" data-g="${i}">${esc(nm(x.h.White))} – ${esc(nm(x.h.Black))}, ${esc(x.h.Event||'')} ${esc((x.h.Date||'').slice(0,4))} (${esc(x.h.Result)})</a></li>`).join('')}</ul>`};
  if($('#oppSel')){$('#oppSel').onchange=h2h;h2h()}
  wikiInfo(name,fideId).then(w=>{if(!ov.classList.contains('open'))return;
    if(w.file)$('#mCredit').innerHTML=`Rasm: <a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(w.file)}" target="_blank" rel="noopener">Wikimedia Commons</a> (muallif va litsenziya)`;
    else if(PHOTOS[norm(name)]?.credit)$('#mCredit').textContent='Rasm: '+PHOTOS[norm(name)].credit;
    if(w.extract)$('#mExt').textContent=w.extract;
    const pk=w.elo.reduce((a,b)=>!a||b.v>a.v?b:a,null);
    if(!p.pk){if(pk){$('#mPk').textContent=pk.v;$('#mPd').textContent=ymUz(pk.d)+' (Wikidata)'}else if(!p.bot&&!pre)$('#mPd').textContent='Ma\'lumot topilmadi'}
    drawRating(w.elo,g?(g.h.Date||'').slice(0,7).replace('.','-'):null,p.pk?{v:p.pk}:pk)}).catch(()=>{$('#rNote').textContent='Wikipedia/Wikidata bilan bog\'lanib bo\'lmadi.';$('.rfig')?.classList.add('off');if(!p.pk&&$('#mPd').textContent==='qidirilmoqda…')$('#mPd').textContent='Ma\'lumot topilmadi'})}
function drawRating(elo,gd,pk){const s=$('#rchart');if(!s)return;if(!elo.length){$('#rNote').textContent='Wikidata\'da reyting tarixi yo\'q.';s.parentNode.classList.add('off');return}
  const W=s.clientWidth||480,H=s.clientHeight||170,pad=34;const t=d=>{const[y,m]=d.split('-');return +y+(+m-1)/12};
  const x0=t(elo[0].d),x1=Math.max(x0+1,t(elo[elo.length-1].d));const vs=elo.map(e=>e.v);const lo=Math.min(...vs)-20,hi=Math.max(...vs)+20;
  const X=d=>pad+(t(d)-x0)/(x1-x0)*(W-pad-8),Y=v=>8+(hi-v)/(hi-lo)*(H-28);
  let path=elo.map((e,i)=>(i?'L':'M')+X(e.d).toFixed(1)+' '+Y(e.v).toFixed(1)).join(' ');const top=elo.reduce((a,b)=>b.v>a.v?b:a);
  let g='';for(const v of [lo+20,Math.round((lo+hi)/2),hi-20])g+=`<line x1="${pad}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".12"/><text x="0" y="${Y(v)+4}" font-size="11" fill="currentColor" opacity=".7">${v}</text>`;
  g+=`<text x="${pad}" y="${H-4}" font-size="11" fill="currentColor" opacity=".7">${elo[0].d.slice(0,4)}</text><text x="${W-4}" y="${H-4}" font-size="11" text-anchor="end" fill="currentColor" opacity=".7">${elo[elo.length-1].d.slice(0,4)}</text>`;
  if(gd&&/^\d{4}-\d{2}$/.test(gd)&&t(gd)>=x0&&t(gd)<=x1)g+=`<line x1="${X(gd)}" x2="${X(gd)}" y1="8" y2="${H-20}" stroke="#f2d24b" stroke-width="2"/>`;
  s.innerHTML=g+`<path d="${path}" fill="none" stroke="#5a8f6c" stroke-width="2"/><circle cx="${X(top.d)}" cy="${Y(top.v)}" r="5" fill="#e0413a"/>`;
  $('#rNote').textContent=`Wikidata: ${elo.length} ta FIDE ro'yxati (${elo[0].d.slice(0,4)}–${elo[elo.length-1].d.slice(0,4)}). Qizil nuqta: eng yuqori qiymat ${top.v} (${ymUz(top.d)})`+(gd?'. Sariq chiziq: shu o\'yin sanasi.':'.')+(pk&&pk.v>top.v?` Rasmiy eng yuqori reyting ${pk.v}: Wikidata ro'yxati to'liq bo'lmasligi mumkin.`:'')}
$('#modal').addEventListener('click',e=>{const a=e.target.closest('a[data-g]');if(a){e.preventDefault();closeOv();show('arxiv');load(+a.dataset.g)}});

/* ================= Lichess efirlari ================= */
function tourCard(it){const t=it.tour||it;const r=it.round||{};const dates=(t.dates||[]).map(d=>new Date(d).toISOString().slice(0,10));
  return `<button data-id="${esc(t.id)}">${t.image?`<img src="${esc(t.image)}" alt="" loading="lazy">`:''}<span class="gt">${esc(t.name)}</span><span class="gs">${esc(dates.join(' – '))}${t.info?.location?' · '+esc(t.info.location):''}</span><span class="gs">${t.info?.tc?'⏱ '+esc(t.info.tc):''}${r.ongoing?' · <b style="color:var(--acc)">jonli</b>':''}</span><span><span class="tag">${esc(CATS[tourCat(t.name)])}</span>${TOURS[t.id]?'<span class="tag">yuklangan ✓</span>':''}</span></button>`}
let lastItems=[];
async function searchTours(q,stEl=$('#bsStatus'),listEl=$('#bsList')){stEl.className='status';stEl.textContent='Qidirilmoqda…';
  try{let items;if(q){const d=await getJSON(`https://lichess.org/api/broadcast/search?q=${encodeURIComponent(q)}&page=1`);items=d.currentPageResults||d.results||[]}
    else{const d=await getJSON('https://lichess.org/api/broadcast/top?page=1');items=[...(d.active||[]),...(d.past?.currentPageResults||[])]}
    lastItems=items;stEl.textContent=items.length?`${items.length} ta turnir topildi. Birini tanlang:`:'Hech narsa topilmadi.';listEl.innerHTML=items.map(tourCard).join('')}
  catch(e){stEl.className='status err';stEl.textContent='Lichess bilan bog\'lanib bo\'lmadi ('+e.message+'). Internetni tekshirib, qayta urinib ko\'ring.'}}
async function loadTour(id,stEl){if(TOURS[id]){openTour(id);return}stEl.className='status';stEl.textContent='Turnir ma\'lumotlari yuklanmoqda…';
  try{const info=await getJSON(`https://lichess.org/api/broadcast/${id}`);const t=info.tour||{};
    for(const [k,v] of Object.entries(info.photos||{})){const src=v?.medium||v?.small||v?.url||(typeof v==='string'?v:null);if(src)PHOTOS[norm(k)]={src,credit:v.credit||'Lichess'}}
    stEl.textContent='O\'yinlar yuklanmoqda (katta turnirlarda biroz vaqt oladi)…';
    const pgn=await getText(`https://lichess.org/api/broadcast/${id}.pgn`);const gs=parsePGN(pgn).filter(g=>g.toks.length);
    const c=tourCat(t.name||'');gs.forEach(g=>{if(!tcParse(g.h.TimeControl)){const tt=tcFromText(t.info?.tc)||tcFromText(g.h.TimeControl);if(tt)g.h.TimeControl=tt}g.cat=c;g.tour=id;g.tcText=t.info?.tc||'';g.fideTc=t.info?.fideTc||'';g.location=t.info?.location||'';g.tourUrl=g.h.GameURL||t.url;if(t.name)g.h.Event=t.name;computeThink(g);nameOpening(g)});
    TOURS[id]={name:t.name,n:gs.length};GAMES=GAMES.concat(gs);stEl.textContent=`${gs.length} ta o'yin qo'shildi.`;renderWho();openTour(id)}
  catch(e){stEl.className='status err';stEl.textContent='Yuklab bo\'lmadi ('+e.message+'). Keyinroq qayta urinib ko\'ring.'}}
function openTour(id){tourF=id;cat='all';shown=150;$('#q').value='';$('#who').value='';renderCats();show('arxiv');const f=filtered();if(f.length)load(f[0][1]);else renderList()}
$('#bsForm').onsubmit=e=>{e.preventDefault();searchTours($('#bsQ').value.trim())};
$('#presets').innerHTML=PRESETS.map(([q,l])=>`<button class="chip" data-q="${esc(q)}">${esc(l)}</button>`).join('');
$('#presets').onclick=e=>{const b=e.target.closest('button');if(b){$('#bsQ').value=b.dataset.q;searchTours(b.dataset.q)}};
$('#bsList').onclick=e=>{const b=e.target.closest('button[data-id]');if(b)loadTour(b.dataset.id,$('#bsStatus'))};

/* ================= o'zbek shaxmatchilari ================= */
function renderUz(){const keys=Object.keys(P).filter(k=>P[k].uz);
  $('#uzList').innerHTML=keys.map(k=>{const p=P[k];return `<div class="card uzc">${photoHTML(k,0)}<div><h3>${esc(p.n)}</h3><div class="gs">${esc(p.t||'')}</div><div class="gs">${esc(p.y||'')}</div>
   <div class="gs" style="margin-top:4px">Eng yuqori reyting: <b data-pk="${esc(k)}">${p.pk?esc(p.pk)+' ('+esc(p.pd)+')':'…'}</b></div>${p.ach?`<ul>${p.ach.map(a=>`<li>${esc(a)}</li>`).join('')}</ul>`:''}</div>
   <div class="act"><button data-k="${esc(k)}" data-a="info">Batafsil va reyting grafigi</button><button data-k="${esc(k)}" data-a="games">O'yinlarini ko'rish</button></div></div>`}).join('');
  keys.filter(k=>!P[k].pk).forEach(k=>wikiInfo(k).then(w=>{const el=document.querySelector(`[data-pk="${CSS.escape(k)}"]`);const pk=w.elo.reduce((a,b)=>!a||b.v>a.v?b:a,null);if(el)el.textContent=pk?`${pk.v} (${ymUz(pk.d)})`:'ma\'lumot yo\'q'}).catch(()=>{}))}
$('#uzPresets').innerHTML=UZ_PRESETS.map(([q,l])=>`<button class="chip" data-q="${esc(q)}">${esc(l)}</button>`).join('');
$('#uzPresets').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const st=$('#uzStatus');
  await searchTours(b.dataset.q,st,$('#uzTours')||(()=>{const d=document.createElement('div');d.className='bc';d.id='uzTours';st.after(d);return d})())};
$('#v-uzbek').addEventListener('click',e=>{const t=e.target.closest('#uzTours button[data-id]');if(t){loadTour(t.dataset.id,$('#uzStatus'));return}
  const b=e.target.closest('button[data-a]');if(!b)return;const k=b.dataset.k;
  if(b.dataset.a==='info')openPlayer(k,null,null);
  else{const id=pid(k);if(gamesOf(id).length){tourF='';cat='all';renderCats();renderWho();$('#who').value=id;show('arxiv');renderList();const f=filtered();if(f.length)load(f[0][1])}
    else{$('#uzStatus').className='status';$('#uzStatus').textContent=`${P[k].n} o'yinlari hali yuklanmagan. Yuqoridagi olimpiada tugmalaridan birini bosib, turnirni tanlang.`}}});

/* ================= PGN yuklash ================= */
$('#openImport').onclick=e=>{e.preventDefault();$('#modal').innerHTML=`<button class="x" aria-label="Yopish">✕</button><h3 style="margin:0 0 8px">PGN yuklash</h3>
  <p class="gs">Bir yoki bir nechta o'yin PGN matnini qo'ying yoki fayl tanlang. [%clk] / [%emt] izohlari bo'lsa, har yurish vaqti hisoblanadi.</p>
  <textarea id="pgnIn" placeholder='[Event "..."]&#10;1. e4 {[%clk 1:59:58]} e5 ...'></textarea>
  <div class="row"><button id="doImp">Qo'shish</button><label class="file">Fayl tanlash<input type="file" id="pgnFile" accept=".pgn,.txt"></label></div><p class="note" id="impMsg"></p>`;
  ov.classList.add('open');
  $('#pgnFile').onchange=async e=>{const f=e.target.files[0];if(f)$('#pgnIn').value=await f.text()};
  $('#doImp').onclick=()=>{let gs=[];try{gs=parsePGN($('#pgnIn').value).filter(g=>g.toks.length)}catch(_){}
    if(!gs.length){$('#impMsg').textContent='O\'yin topilmadi. PGN formatini tekshiring.';return}
    gs.forEach(g=>{g.cat='import';computeThink(g);nameOpening(g)});const start=GAMES.length;GAMES=GAMES.concat(gs);cat='import';tourF='';renderCats();renderWho();closeOv();show('arxiv');load(start)}};

/* ================= bo'limlar (hash) ================= */
let view='arxiv';const VIEWS=['arxiv','efirlar','uzbek'];let tourLoaded=false,uzDone=false;
function show(v){if(!VIEWS.includes(v))v='arxiv';closeOv();view=v;VIEWS.forEach(x=>$('#v-'+x).classList.toggle('on',x===v));
  document.querySelectorAll('nav.tabs a[data-v]').forEach(a=>a.setAttribute('aria-current',a.dataset.v===v?'page':'false'));
  if(location.hash!=='#'+v)history.replaceState(null,'','#'+v);
  if(v==='efirlar'&&!tourLoaded){tourLoaded=true;searchTours('')}
  if(v==='uzbek'&&!uzDone){uzDone=true;renderUz()}
  if(v==='arxiv')requestAnimationFrame(()=>{drawChart();drawEvalChart()})}
addEventListener('hashchange',()=>show(location.hash.slice(1)));

renderCats();renderWho();
const first=GAMES.findIndex(g=>g.cat==='wch'&&g.h.Date>'2000');load(first<0?0:first);
show(location.hash.slice(1)||'arxiv');
(async()=>{if(view!=='arxiv')return;try{const d=await getJSON('https://lichess.org/api/broadcast/top?page=1');
  const it=[...(d.active||[]),...(d.past?.currentPageResults||[])].find(x=>/world (chess )?championship/i.test(x.tour?.name||'')&&!/women|junior|senior|rapid|blitz|amateur|youth|cadet|school/i.test(x.tour?.name||''));
  if(it&&view==='arxiv'&&ply===0)await loadTour(it.tour.id,{set className(_){},set textContent(_){}})}catch(_){}})();
loadOpenings();
}
