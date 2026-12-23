/* Petavira – az app kódja (okt. 21.: az index.html inline scriptjéből külön fájlba költözött, hogy a CSP-ből
   kikerülhessen a script-src 'unsafe-inline'). Tartalma változatlan. */
'use strict';
/* ---------- segédek ---------- */
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* biztonság (A kör, okt. 13.): csak az app által készített JPEG/PNG/WebP adat-URL lehet fotó (a felhőből visszatöltött értéket is ellenőrizzük) */
const okPhoto=s=>typeof s==='string'&&s.length<=1500000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(s);
/* jelszószabály: legalább 10 karakter, kisbetű, nagybetű és szám (a Supabase beállításával egyezően) */
const PW_HINT='legalább 10 karakter, kis- és nagybetű, szám',PW_MSG='A jelszó legalább 10 karakter legyen, és legyen benne kisbetű, nagybetű és szám.';
const pwOk=s=>typeof s==='string'&&s.length>=10&&/[a-z]/.test(s)&&/[A-Z]/.test(s)&&/[0-9]/.test(s);
/* robotszűrő (Cloudflare Turnstile, biztonság C kör, okt. 14.): belépés, regisztráció, jelszó-visszaállítás és fióktörlés előtt.
   A site key nyilvános; a titkos kulcs csak a Supabase-ben van. A token egyszer használható, ezért minden kísérlet után új kell.
   Ha a szűrő nem tölt be, a kérés token nélkül megy: a Supabase dönt (bekapcsolt CAPTCHA mellett elutasítja). */
const TS_KEY='0x4AAAAAAFWRSy3NW3tIvK-j',TS_URL='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let capLoad=null,capId=null,capTok='',capSt='',CAP_WAIT=8000;
const capLib=()=>capLoad||(capLoad=new Promise((ok,no)=>{if(window.turnstile)return ok();const el=document.createElement('script');el.src=TS_URL;el.async=true;el.onload=()=>window.turnstile?ok():no(new Error('ts'));el.onerror=()=>{capLoad=null;no(new Error('ts'))};document.head.appendChild(el)}));
const capBox='<div id="capBox" class="capbox"></div>';
function capDrop(){if(capId!==null&&window.turnstile)try{turnstile.remove(capId)}catch(e){}capId=null;capTok='';capSt=''}
/* D kör (nov. 2., K4): ha a robotszűrő nem tölt be (pl. reklámblokkoló) vagy hibára fut, ezt érthetően kiírjuk, a küldés gomb tiltva,
   és van „Újra” gomb – nem megy token nélküli kérés félrevezető hibaüzenettel. */
const CAP_FAIL='A biztonsági ellenőrzés nem töltött be. Ha reklám- vagy követésblokkolót használsz, engedélyezd ennél az oldalnál, ellenőrizd az internetkapcsolatot, majd nyomd meg az „Újra” gombot.';
const CAP_EXP='A biztonsági ellenőrzés lejárt, újraindítottam. Várj pár másodpercet, majd próbáld újra.';
const capBtn=()=>$('#auBtn')||$('#delBtn');
function capErrDrop(){const e=$('#capErr');if(e)e.remove()}
function capFail(){capSt='fail';capTok='';const box=$('#capBox');if(!box)return;capErrDrop();const w=document.createElement('div');w.id='capErr';
  const p=document.createElement('p');p.className='err';p.setAttribute('role','alert');p.textContent=CAP_FAIL;
  const b=document.createElement('button');b.type='button';b.className='btn ghost';b.dataset.act='capRetry';b.textContent='Újra';w.append(p,b);box.after(w);const x=capBtn();if(x)x.disabled=true}
function capOk(v){capTok=v;capSt='ok';capErrDrop();const x=capBtn();if(x&&x.textContent!=='Egy pillanat…'&&x.textContent!=='Törlés…')x.disabled=false}
async function capMount(){capDrop();capErrDrop();capSt='load';try{await capLib()}catch(e){return capFail()}
  const box=$('#capBox');if(!box)return;if(!window.turnstile)return capFail();const x=capBtn();if(x)x.disabled=false;const t=S.settings.theme;
  try{capId=turnstile.render(box,{sitekey:TS_KEY,theme:t==='dark'||t==='light'?t:'auto',size:'flexible',appearance:'interaction-only',callback:capOk,'expired-callback':()=>{capTok='';capSt='exp'},'error-callback':()=>{capTok='';capFail()},'before-interactive-callback':()=>{capSt='int'},'after-interactive-callback':()=>{if(capSt==='int')capSt='load'}})}catch(e){capId=null;capFail()}}
/* a token kivárása (legfeljebb CAP_WAIT ms); üres, ha nincs */
async function capToken(){for(let i=0;i<CAP_WAIT/100&&!capTok&&capId!==null&&capSt!=='fail';i++)await sleep(100);return capTok}
/* a küldés előtt: van-e érvényes token; ha nincs, mit írjunk ki (null = mehet) */
/* nov. 19. (tesztelői jelzés): ha a Cloudflare kattintást kér (interaction-only módban megjelenik a négyzet), ne várakozást írjunk, hanem a bepipálást kérjük. */
const CAP_INT='Pipáld be fent az „Igazolja, hogy Ön ember” négyzetet, várd meg a zöld pipát, majd nyomd meg újra a gombot.';
const capMsg=()=>capSt==='fail'?CAP_FAIL:capSt==='exp'?CAP_EXP:capSt==='int'?CAP_INT:'A biztonsági ellenőrzés még nem fejeződött be. Várj pár másodpercet, majd próbáld újra.';
/* használat után új ellenőrzés */
function capReset(){capTok='';if(capSt==='ok')capSt='load';if(capId!==null&&window.turnstile)try{turnstile.reset(capId)}catch(e){}}
/* D kör (nov. 2., F11): magyar számbevitel – tizedesvessző vagy -pont; ezres tagolás (szóköz, „1.000” vagy „1.000,5”) */
function numHU(v){let t=String(v==null?'':v).trim().replace(/[\s\u00a0\u202f]/g,'').replace(/[.,]$/,'').replace(/^(-?)([.,])/,'$10$2');if(!t)return NaN;
  const c=t.lastIndexOf(','),d=t.lastIndexOf('.');
  if(c>=0&&d>=0){const dec=c>d?',':'.',th=dec===','?'.':',';t=t.split(th).join('').replace(dec,'.')}
  else if(c>=0){if(t.indexOf(',')!==c)return NaN;t=t.replace(',','.')}
  else if(d>=0&&t.indexOf('.')!==d)t=/^-?\d{1,3}(\.\d{3})+$/.test(t)?t.split('.').join(''):'x';
  return /^-?\d+(\.\d+)?$/.test(t)?Number(t):NaN}
const newId=()=>'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const DAY=864e5;
const today=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate())};
const D=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d)};
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function addM(d,n){const w=Math.trunc(n),f=n-w,r=new Date(d.getFullYear(),d.getMonth()+w,1);
  r.setDate(Math.min(d.getDate(),new Date(r.getFullYear(),r.getMonth()+1,0).getDate()));
  if(f)r.setDate(r.getDate()+Math.round(f*30.44));return r}
function monthsBetween(a,b){let m=(b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth();if(addM(a,m)>b)m--;
  return{m,days:Math.round((b-addM(a,m))/DAY)}}
const ageMAt=(p,at)=>{const{m,days}=monthsBetween(D(p.birth),at);return m+days/30.44};
const ageM=p=>ageMAt(p,today());
function fmtAge(p){const b=D(p.birth),t=today(),{m}=monthsBetween(b,t),total=Math.round((t-b)/DAY);
  if(total<14)return`${total} napos`;if(m<3)return`${Math.floor(total/7)} hetes`;if(m<12)return`${m} hónapos`;
  const y=Math.floor(m/12),r=m%12;return r?`${y} éves, ${r} hónapos`:`${y} éves`}
const span=d=>d<14?`${d} nap`:d<60?`${Math.round(d/7)} hét`:d<700?`${Math.round(d/30.44)} hónap`:`${Math.round(d/365.25)} év`;
const fmtDate=d=>d.toLocaleDateString('hu-HU',{year:'numeric',month:'short',day:'numeric'});
const val=(v,p)=>typeof v==='function'?v(p):v;
/* BIZTONSÁG – A réteg (kliensoldali szűrés): a szabad szöveges profilmezőkben csak betű, szám, szóköz és alapvető írásjel maradhat, legfeljebb 40 karakter.
   Ezek a mezők kerülnek később az AI-nak átadott profilba, ezért itt szűrjük őket. */
const clean=(s,n=40)=>String(s??'').normalize('NFC').replace(/[^\p{L}\p{N} .,'()\-]/gu,'').replace(/\s+/g,' ').trim().slice(0,n);

/* ---------- ikonok: egységes, vonalas készlet ---------- */
const IC={
 snake:'<path d="M4.5 18.5c2.6 1.6 6.2 1 6.9-1.6.8-2.9-3.6-4-2.6-7.2C9.6 7 13 5.8 15.6 6.6c2.2.7 3.3 2.6 2.6 4.6"/><path d="M15.6 6.6c1.1-1.7 3.2-1.9 4.4-.7"/>',
 turtle:'<path d="M5 15c0-4.4 3.1-8 7-8s7 3.6 7 8z"/><path d="M7.5 15v3M16.5 15v3M19 13.2c1.3-.4 2.3.1 2.6 1.1-.6.8-1.6 1-2.6.8M5 15l-2 1"/>',
 spider:'<circle cx="12" cy="13" r="3"/><circle cx="12" cy="8.4" r="1.6"/><path d="M9.3 11.6L5 9M9 13.2H4M9.4 14.8L5 18M10.6 15.8L8.2 20M14.7 11.6L19 9M15 13.2h5M14.6 14.8L19 18M13.4 15.8l2.4 4.2"/>',
 paw:'<circle cx="7" cy="9" r="1.8"/><circle cx="12" cy="6.5" r="1.8"/><circle cx="17" cy="9" r="1.8"/><path d="M12 12c-3 0-5 2.5-5 4.5 0 1.5 1.2 2.5 2.8 2.5 1 0 1.4-.5 2.2-.5s1.2.5 2.2.5c1.6 0 2.8-1 2.8-2.5 0-2-2-4.5-5-4.5z"/>',
 feather:'<path d="M20 4c-7 0-12 4-12 10v2h2c6 0 10-5 10-12z"/><path d="M4 20l8-8"/>',
 scale:'<path d="M12 3l4 4-4 4-4-4zM6 11l4 4-4 4-4-4zM18 11l4 4-4 4-4-4z"/>',
 drop:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
 fish:'<path d="M8 12c2-3.5 5-5 8-5 2.5 0 4.5 2 6 5-1.5 3-3.5 5-6 5-3 0-6-1.5-8-5z"/><path d="M8 12L3 8v8z"/>',
 pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
 vet:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>',
 vacc:'<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
 care:'<circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="M8 8.5L20 18M8 15.5L20 6"/>',
 shed:'<path d="M12 4l8 4-8 4-8-4z"/><path d="M4 12l8 4 8-4M4 16l8 4 8-4"/>',
 memo:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
 other:'<path d="M7 4h10v16l-5-4-5 4z"/>',
 bowl:'<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M9 7c0-1 1-1 1-2M14 7c0-1 1-1 1-2"/>',
 home:'<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 bag:'<path d="M5 8h14l-1 12H6z"/><path d="M9 8V7a3 3 0 0 1 6 0v1"/>',
 coin:'<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.4 0-2.5.8-2.5 2s1.1 1.6 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5V8M12 16v1.5"/>',
 pin:'<path d="M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10z"/><circle cx="12" cy="11" r="2"/>'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;

/* ---------- törzsadatok (tájékoztató jellegű) ---------- */
/* fajcsoportok: n = név, i = ikon, c = akcentszín (a hős kártya színe) */
const GROUPS={emlos:{n:'Emlős',i:'paw',c:'#B84E28'},madar:{n:'Madár',i:'feather',c:'#2A78B8'},hullo:{n:'Hüllő',i:'scale',c:'#5C7A1F'},keteltu:{n:'Kétéltű',i:'drop',c:'#0F7F78'},hal:{n:'Hal',i:'fish',c:'#4A55B5'},gerinctelen:{n:'Gerinctelen',i:'spider',c:'#7A4694'},egyeb:{n:'Egyéb',i:'paw',c:'#1F5A4C'}};
/* a felvétel csempéi: a hüllők három csempén (gyík, kígyó, teknős) jelennek meg, a fajcsoportjuk közös (hullo); a fajnál t = csempe */
const TILES={emlos:0,madar:0,gyik:{n:'Gyík',i:'scale'},kigyo:{n:'Kígyó',i:'snake'},teknos:{n:'Teknős',i:'turtle'},keteltu:0,hal:0,gerinctelen:0,egyeb:0};
/* v91 (tesztelői javaslat, dec. 4.): a felvétel csempéin beszédesebb név + alcím; a fajcsoport (GROUPS.n, a tanácsadó profilja) nem változik. Statikus HTML (csak &shy;). */
const TILE_LABEL={hal:{tn:'Akvá&shy;riumi állat',sub:'hal, garnéla, rák, csiga'},gerinctelen:{tn:'Terrá&shy;riumi gerinc&shy;telen',sub:'pók, skorpió, sáska, csiga'}};
const tileInfo=k=>({...GROUPS[TILES[k]?'hullo':k],...(TILES[k]||{})});
const SPECIES={kutya:{n:'Kutya',g:'emlos'},macska:{n:'Macska',g:'emlos'},nyul:{n:'Nyúl',g:'emlos'},tengerimalac:{n:'Tengerimalac',g:'emlos'},horcsog:{n:'Hörcsög',g:'emlos'},csincsilla:{n:'Csincsilla',g:'emlos'},goreny:{n:'Vadászgörény',g:'emlos'},
  eger:{n:'Egér',g:'emlos'},patkany:{n:'Patkány',g:'emlos'},futoeger:{n:'Futóegér',g:'emlos',vt:'Faj'},degu:{n:'Degu',g:'emlos'},torpesun:{n:'Afrikai törpesün',g:'emlos'},cukormokus:{n:'Törpe erszényesmókus (cukormókus)',g:'emlos'},
  tuskeseger:{n:'Tüskésegér',g:'emlos'},csikosfueger:{n:'Afrikai csíkos fűegér',g:'emlos'},torpeeger:{n:'Afrikai törpeegér',g:'emlos'},torpepele:{n:'Afrikai törpepele',g:'emlos'},
  hullamos:{n:'Hullámos papagáj',g:'madar'},nimfa:{n:'Nimfapapagáj',g:'madar'},kanari:{n:'Kanári',g:'madar'},pinty:{n:'Díszpinty',g:'madar'},
  leopardgekko:{n:'Leopárdgekkó',g:'hullo',t:'gyik'},agama:{n:'Szakállas agáma',g:'hullo',t:'gyik'},vitorlasgekko:{n:'Vitorlásgekkó (koronás gekkó)',g:'hullo',t:'gyik'},zsirfarkugekko:{n:'Zsírfarkú gekkó',g:'hullo',t:'gyik'},nappaligekko:{n:'Nappaligekkó',g:'hullo',t:'gyik'},
  sisakoskameleon:{n:'Sisakos kaméleon',g:'hullo',t:'gyik'},parduckameleon:{n:'Párduckaméleon',g:'hullo',t:'gyik'},keknyelvuszkink:{n:'Kéknyelvű szkink',g:'hullo',t:'gyik'},zoldleguan:{n:'Zöld leguán',g:'hullo',t:'gyik'},viziagama:{n:'Víziagáma',g:'hullo',t:'gyik'},
  kiralypiton:{n:'Királypiton',g:'hullo',t:'kigyo'},kukoricasiklo:{n:'Kukoricasikló',g:'hullo',t:'kigyo'},kiralyboa:{n:'Királyboa',g:'hullo',t:'kigyo'},szivarvanyosboa:{n:'Szivárványos boa',g:'hullo',t:'kigyo'},homokiboa:{n:'Homoki boa',g:'hullo',t:'kigyo'},tejsiklo:{n:'Tejsikló',g:'hullo',t:'kigyo'},
  patkanysiklo:{n:'Patkánysikló',g:'hullo',t:'kigyo'},szalagossiklo:{n:'Szalagos sikló (harisnyakötő sikló)',g:'hullo',t:'kigyo'},hazikigyo:{n:'Afrikai házikígyó',g:'hullo',t:'kigyo'},torpepiton:{n:'Törpepiton (Children-piton)',g:'hullo',t:'kigyo'},zoldfapiton:{n:'Zöld fapiton',g:'hullo',t:'kigyo'},
  gorogteknos:{n:'Görög teknős',g:'hullo',t:'teknos'},mocsariteknos:{n:'Mocsári teknős',g:'hullo',t:'teknos'},diszteknos:{n:'Díszteknős',g:'hullo',t:'teknos'},morteknos:{n:'Mór teknős',g:'hullo',t:'teknos'},szegelyesteknos:{n:'Szegélyes teknős',g:'hullo',t:'teknos'},sarkantyusteknos:{n:'Sarkantyús teknős',g:'hullo',t:'teknos'},szenesteknos:{n:'Szenes teknős',g:'hullo',t:'teknos'},
  axolotl:{n:'Axolotl',g:'keteltu'},levelibeka:{n:'Levelibéka',g:'keteltu'},unka:{n:'Unka',g:'keteltu'},nyilmeregbeka:{n:'Nyílméregbéka',g:'keteltu'},szarvasbeka:{n:'Szarvasbéka',g:'keteltu'},torpekarmosbeka:{n:'Törpe karmosbéka',g:'keteltu'},
  tigrisszalamandra:{n:'Tigrisszalamandra',g:'keteltu'},bordasgote:{n:'Bordás gőte',g:'keteltu'},tuzhasugote:{n:'Tűzhasú gőte',g:'keteltu'},
  edesvizi:{n:'Édesvízi díszhal',g:'hal'},tengeri:{n:'Tengeri díszhal',g:'hal'},harcoshal:{n:'Harcoshal',g:'hal'},
  /* v85 (tesztelői javaslat, dec. 3.): akváriumi gerinctelenek a Hal csoportban (akvárium, vízértékek, közös akvárium) */
  garnela:{n:'Törpegarnéla',g:'hal',vt:'Faj'},rak:{n:'Akváriumi rák',g:'hal',vt:'Faj'},csiga:{n:'Akváriumi csiga',g:'hal',vt:'Faj'},
  madarpok:{n:'Madárpók',g:'gerinctelen',vt:'Faj'},ugropok:{n:'Ugrópók',g:'gerinctelen'},csaszarskorpio:{n:'Császárskorpió',g:'gerinctelen'},botsaska:{n:'Botsáska',g:'gerinctelen',vt:'Faj'},imadkozosaska:{n:'Imádkozó sáska',g:'gerinctelen'},achatcsiga:{n:'Óriás achátcsiga',g:'gerinctelen'},
  egyeb:{n:'Egyéb',g:'egyeb'}};
const sp=p=>SPECIES[p.species]||SPECIES.egyeb;
const grp=p=>sp(p).g;
const tileOf=p=>sp(p).t||sp(p).g;
/* akváriumi állomány: a „változat” maga a halfaj, vegyes állománynál nincs életszakasz */
const stock=p=>p.species==='edesvizi'||p.species==='tengeri';
/* védett vagy korlátozás alá eső fajok: csak a biztosan ismert tényt írjuk le, konkrét jogszabály megnevezése nélkül */
const FLAG_GEN='A tartás, a beszerzés vagy a szaporítás jogszabályi korlátozás alá eshet: a hatályos szabályt a természetvédelmi hatóságnál ellenőrizd.';
const CITES='a veszélyeztetett fajok kereskedelméről szóló egyezmény (CITES) hatálya alá tartozik';
const FLAG={mocsariteknos:'A mocsári teknős Magyarországon védett faj.',
  gorogteknos:`A görög teknős ${CITES}: származási igazolás kell hozzá.`,
  diszteknos:'A vörösfülű és a sárgafülű ékszerteknős szerepel az Európai Unió inváziós fajokról szóló jegyzékén. Szabadon engedni tilos.',
  kiralypiton:`A királypiton ${CITES}: vásárláskor kérj származási igazolást.`,
  axolotl:`Az axolotl ${CITES}: vásárláskor kérj származási igazolást.`,
  levelibeka:'A hazai zöld levelibéka védett faj, a természetből befogni tilos. Hobbiállatként trópusi levelibékákat tartanak.',
  unka:'A vöröshasú unka Magyarországon őshonos, védett faj, a természetből befogni tilos. Hobbiállatként jellemzően a kínai tűzhasú unkát tartják.'};
const citesFlag=n=>`${n} ${CITES}: vásárláskor kérj származási igazolást.`;
Object.assign(FLAG,{nappaligekko:citesFlag('A nappaligekkók'),sisakoskameleon:citesFlag('A sisakos kaméleon'),parduckameleon:citesFlag('A párduckaméleon'),zoldleguan:citesFlag('A zöld leguán'),viziagama:citesFlag('A víziagáma'),
  kiralyboa:citesFlag('A királyboa'),szivarvanyosboa:citesFlag('A szivárványos boa'),homokiboa:citesFlag('A homoki boa'),torpepiton:citesFlag('A törpepiton'),zoldfapiton:citesFlag('A zöld fapiton'),
  morteknos:`A mór teknős ${CITES}: származási igazolás kell hozzá.`,szegelyesteknos:`A szegélyes teknős ${CITES}: származási igazolás kell hozzá.`,sarkantyusteknos:citesFlag('A sarkantyús teknős'),szenesteknos:citesFlag('A szenes teknős'),
  nyilmeregbeka:citesFlag('A nyílméregbékák'),csaszarskorpio:citesFlag('A császárskorpió'),
  madarpok:'A Brachypelma és a Tliltocatl nembe tartozó madárpókok (pl. a mexikói vöröstérdű és a göndörszőrű madárpók) a veszélyeztetett fajok kereskedelméről szóló egyezmény (CITES) hatálya alá tartoznak: vásárláskor kérj származási igazolást.',
  imadkozosaska:'A hazai imádkozó sáskát ne gyűjtsd be a természetből: hobbiállatként tenyésztett trópusi fajokat tartanak.',
  achatcsiga:'Az óriás achátcsiga a világ sok táján inváziós faj: szabadon engedni tilos és káros.',
  garnela:'Akváriumi állatot szabadba (tóba, patakba) engedni tilos és káros.',
  rak:'Több akváriumi rákfaj (pl. a márványrák, a vörös mocsári rák, a yabby) az uniós inváziós fajok listáján van: ezeket tartani, szaporítani és forgalmazni tilos. Vásárlás előtt ellenőrizd a faj nevét és a hatályos szabályt; akváriumi rákot szabadba engedni tilos.',
  csiga:'Az almacsiga (Pomacea) és az óriás tekercscsiga (Marisa cornuarietis) az EU-ban tiltott vagy korlátozott: ne vásárold meg. Akváriumi csigát szabadba engedni tilos.'});
const flagHtml=k=>FLAG[k]?`<p class="note">${FLAG[k]} ${FLAG_GEN}</p>`:'';
const SIZES={s:'kicsi',m:'kozepes',l:'nagy',g:'orias'};
const SIZE_HU={kicsi:'kistestű',kozepes:'közepes testű',nagy:'nagytestű',orias:'óriás testű'};
const SIZE_HINT={kicsi:'Kicsi (kb. 10 kg alatt)',kozepes:'Közepes (kb. 10–25 kg)',nagy:'Nagy (kb. 25–45 kg)',orias:'Óriás (kb. 45 kg felett)'};
const DOGSIZE={};
'Airedale terrier|m;Akita|l;Alaszkai malamut|l;Amerikai akita|l;Amerikai pitbull terrier|m;Amerikai staffordshire terrier|m;Angol bulldog|m;Angol cocker spániel|m;Angol masztiff|g;Angol springer spániel|m;Ausztrál juhászkutya|m;Basset hound|m;Beagle|m;Belga juhászkutya (malinois)|l;Bernáthegyi|g;Berni pásztorkutya|l;Bichon frisé|s;Bichon havanese|s;Boerboel|g;Bolognai pincsi|s;Bordeaux-i dog|g;Border collie|m;Border terrier|s;Boston terrier|s;Boxer|l;Bullmasztiff|g;Bullterrier|m;Cairn terrier|s;Cane corso|l;Cavalier King Charles spániel|s;Chow chow|m;Coton de Tuléar|s;Csehszlovák farkaskutya|l;Csivava|s;Dalmata|l;Dobermann|l;Dogo argentino|l;Drótszőrű magyar vizsla|m;Erdélyi kopó|l;Fehér svájci juhászkutya|l;Flat coated retriever|l;Foxterrier|s;Francia bulldog|s;Golden retriever|l;Hovawart|l;Ír farkaskutya|g;Ír szetter|l;Jack Russell terrier|s;Japán csin|s;Kaukázusi juhászkutya|g;Kínai meztelen kutya|s;Komondor|g;Közép-ázsiai juhászkutya|g;Kuvasz|g;Labrador retriever|l;Lagotto romagnolo|m;Leonbergi|g;Lhasa apso|s;Magyar agár|l;Magyar vizsla|m;Máltai selyemkutya|s;Mopsz|s;Mudi|m;Nápolyi masztiff|g;Német dog|g;Német juhászkutya|l;Német rövidszőrű vizsla|l;Óangol juhászkutya (bobtail)|l;Olasz agár|s;Óriás schnauzer|l;Orosz színes bolonka|s;Papillon|s;Pekingi palotakutya|s;Pomerániai törpespicc|s;Puli|m;Pumi|m;Rhodesian ridgeback|l;Rottweiler|l;Schnauzer (közép)|m;Shar-pei|m;Shetlandi juhászkutya|s;Shiba inu|m;Shih tzu|s;Skót terrier|s;Staffordshire bullterrier|m;Szamojéd|m;Szibériai husky|m;Tacskó|s;Tibeti terrier|m;Törpe pincser|s;Törpe schnauzer|s;Törpe uszkár|s;Újfundlandi|g;Uszkár (közép)|m;Weimari vizsla|l;Welsh corgi|m;West highland white terrier|s;Whippet|m;Yorkshire terrier|s'
  .split(';').forEach(x=>{const[n,s]=x.split('|');DOGSIZE[n]=SIZES[s]});
const BREEDS={
  /* az Amerikai bulldog és az Amerikai bully méretét a gazda választja: a standard nem ad testsúlyt, a fajtán belül nagy a szórás */
  kutya:[...Object.keys(DOGSIZE),'Amerikai bulldog','Amerikai bully'].sort(new Intl.Collator('hu').compare),
  macska:['Abesszin','Bengáli','Brit rövidszőrű','Burma','Devon rex','Európai rövidszőrű (házi macska)','Maine coon','Norvég erdei','Orosz kék','Perzsa','Ragdoll','Skót lógófülű','Szent birman','Szfinx','Sziámi','Szibériai'],
  nyul:['Angóra','Belga óriás','Hermelin','Holland nyúl','Kosorrú törpenyúl','Magyar óriás','Oroszlánfejű törpenyúl','Rex','Színes törpenyúl','Új-zélandi fehér'],
  tengerimalac:['Rövidszőrű (sima)','Rozettás (abesszin)','Perui','Sheltie','Texel','Teddy','Rex','Koronás (crested)','Szőrtelen (skinny)'],
  horcsog:['Szíriai aranyhörcsög','Dzsungáriai törpehörcsög','Roborovszki-törpehörcsög',"Campbell-törpehörcsög",'Kínai csíkoshörcsög'],
  csincsilla:['Standard szürke','Fehér','Bézs','Fekete bársony','Ébenfekete','Ibolya'],
  goreny:['Vadas (görényszínű)','Albínó','Sötét szemű fehér','Pezsgő','Ezüst','Angóra'],
  eger:[],patkany:['Standard','Dumbo','Rex','Szatén'],futoeger:['Mongol futóegér','Kövérfarkú futóegér'],degu:[],torpesun:[],cukormokus:[],tuskeseger:[],csikosfueger:[],torpeeger:[],torpepele:[],
  hullamos:['Zöld','Kék','Lutino (sárga)','Albínó (fehér)','Tarka','Standard (kiállítási)'],
  nimfa:['Vadas (szürke)','Lutino','Fehérfejű','Gyöngyös','Tarka','Fahéj'],
  kanari:['Énekes kanári','Színkanári','Alakkanári'],
  pinty:['Zebrapinty','Japán sirálykapinty','Gould-amandina'],
  leopardgekko:['Vad színezetű (normál)','High yellow','Tangerine','Mack snow','Albínó','Blizzard'],
  /* v92: Silkback, Dunner, Zero, Witblits – SRC.mmBeardie (MorphMarket Morphpedia) */
  agama:['Normál','Hypo','Translucent','Leatherback','Silkback','Dunner','Zero','Witblits','Citrus','Red'],
  kiralypiton:['Normál','Pastel','Albínó','Piebald','Mojave','Banana'],
  kukoricasiklo:['Normál (vad színezetű)','Amelanisztikus','Anerythrisztikus','Snow','Okeetee','Motley'],
  gorogteknos:['Nyugati alfaj','Keleti alfaj'],
  mocsariteknos:[],
  diszteknos:['Vörösfülű ékszerteknős','Sárgafülű ékszerteknős','Hieroglifás ékszerteknős','Közönséges pézsmateknős'],
  axolotl:['Vad színezetű','Leucisztikus (rózsaszín)','Albínó','Arany albínó','Melanoid'],
  levelibeka:['Korallujjú levelibéka','Vörösszemű levelibéka'],
  unka:['Kínai tűzhasú unka','Vöröshasú unka'],
  edesvizi:['Guppi','Neonhal','Aranyhal','Páncélosharcsa','Borsos páncélosharcsa','Panda páncélosharcsa','Sterba páncélosharcsa','Törpe páncélosharcsa','Díszsügér','Szivárványhal','Platti','Molli','Xifó (kardfarkú hal)','Vörös neonhal','Zebradánió','Szumátrai díszmárna','Fekete neonhal','Izzófényű pontylazac','Rézlazac','Vörösorrú pontylazac','Citromlazac','Vörös fantomlazac','Fekete fantomlazac','Vörösszemű pontylazac','Fekete tetra','Cseresznyemárna','Rózsás díszmárna','Gyöngydánió','Vitorláshal','Diszkoszhal','Gurámi','Mézgurámi','Gyöngygurámi','Paradicsomhal','Csókos gurámi (nagyra nő)','Algaevő harcsa (ancistrus)','Otocinclus','Algaevő márna (SAE)','Razbóra','Törpe razbóra','Szúnyograzbóra','Hengeli razbóra','Törpesügér','Kakadu törpesügér','Agassizi törpesügér','Bolíviai pillangósügér','Kribensis','Kongólazac','Lángvörös pontylazac','Gyémántlazac','Rózsás lazac','Ötöves díszmárna','Kolibrihal','Endler guppi','Vitorlás fogasponty','Kuli-kuli','Üvegharcsa','Tűzfejű tarkasügér','Zebrasávos sügér (agresszív)','Szivárványsügér','Malawi-sügér','Arany sügér (Malawi)','Demasoni (Malawi)','Zebra sügér (Malawi)','Koi'],
  tengeri:['Bohóchal','Palettás doktorhal','Sárga doktorhal','Mandarinhal','Királygramma','Zöld korallsügér'],
  madarpok:['Chilei rózsaszín madárpók','Mexikói vöröstérdű madárpók','Göndörszőrű madárpók','Fehértérdű madárpók','Brazil fekete madárpók'],
  botsaska:['Indiai botsáska','Ausztrál óriás botsáska'],
  harcoshal:['Fátyolfarkú','Félhold (halfmoon)','Koronafarkú','Plakat','Delta'],
  /* v85: csak uniós tiltólistán NEM szereplő fajok (a márványrák, a vörös mocsári rák, a yabby, az óriás tekercscsiga és az almacsiga kimarad) */
  garnela:['Neocaridina (red cherry és színváltozatai)','Kristálygarnéla (Caridina)','Amanogarnéla'],
  rak:['Kubai kék rák','Floridai kék rák','Mexikói törperák (CPO)'],
  csiga:['Postakürt csiga','Neritacsiga','Tornyos csiga (maláj)','Csigaevő csiga','Szellemcsiga (Filopaludina martensi)','Lávacsiga (Faunus ater)','Herkules csiga (Brotia herculea)']};
for(const k in BREEDS)BREEDS[k].sort((a,b)=>a.localeCompare(b,'hu'));

const STAGES=['kolyok','novendek','felnott','idos'];
const STAGE_HU={kolyok:'Kölyök',novendek:'Növendék',felnott:'Felnőtt',idos:'Idős'};
/* v93: a szakaszváltás bannere (emberi hang) */ const STAGE_LETT={novendek:'növendék lett',felnott:'felnőtt lett',idos:'idős lett'};
const STAGE_INTO={novendek:'növendék korba',felnott:'felnőtt korba',idos:'idős korba'};
const STAGE_START={novendek:'Növendékkor kezdete',felnott:'Felnőttkor kezdete',idos:'Idős kor kezdete'};
/* szakaszhatárok hónapban: [növendék, felnőtt, idős] */
const LIMITS={'kutya:kicsi':[6,12,120],'kutya:kozepes':[6,12,96],'kutya:nagy':[6,18,84],'kutya:orias':[6,24,72],
  macska:[6,12,120],nyul:[3,8,72],tengerimalac:[2,6,60],horcsog:[1,3,18],csincsilla:[3,12,120],goreny:[4,12,48],
  /* emlősök bővítése: felnőtt = ivarérés vagy kifejlett méret, idős = a jellemző élettartam alsó értékének kb. 80%-a (cukormókusnál a forrás szerinti 5–7 év közepe); a kövérfarkú futóegérnél nincs szakasz */
  eger:[.75,3,12],patkany:[.75,3,18],futoeger:[.6,2.5,18],'futoeger:kover':null,degu:[.6,2.5,48],torpesun:[1.5,6,36],cukormokus:[4,12,72],
  /* hosszú életű fajoknál (teknős, papagáj, kígyó) hosszabb időskála, rövid életűeknél (díszpinty, guppi) rövidebb */
  hullamos:[3,9,72],nimfa:[4,12,144],kanari:[2,9,84],pinty:[1.5,4,60],
  leopardgekko:[2,12,144],agama:[4,18,84],kiralypiton:[6,36,240],kukoricasiklo:[6,30,180],gorogteknos:[24,120,480],mocsariteknos:[24,96,480],diszteknos:[12,60,300],
  axolotl:[3,12,120],levelibeka:[3,18,120],unka:[3,18,120],
  harcoshal:[1.5,5,30],'hal:Guppi':[1,3,24],'hal:Neonhal':[2,8,48],'hal:Aranyhal':[3,18,120],'hal:Páncélosharcsa':[2,10,60],'hal:Díszsügér':[2,10,72],'hal:Szivárványhal':[2,9,60],
  /* fajbővítés: a felnőttkor kezdete a forrásban megadott ivarérési kor, az idős koré a jellemző fogságbeli élettartam alsó értékének kb. 80%-a,
     az első határ a felnőttkorig tartó idő kb. negyede. Ahol nem volt megbízható adat, nincs szakasz (csak életkor). Források: a projekt forrásjegyzékében. */
  vitorlasgekko:[4,18,144],zsirfarkugekko:[3,12,96],nappaligekko:[4,14,72],sisakoskameleon:[2,8,36],parduckameleon:[2,9,30],keknyelvuszkink:[4,18,144],zoldleguan:[9,36,96],viziagama:[9,36,114],
  kiralyboa:[9,36,192],szivarvanyosboa:[10,42,192],homokiboa:[8,30,192],tejsiklo:[10,42,204],patkanysiklo:[15,60,156],szalagossiklo:[6,24,60],hazikigyo:[6,24,144],torpepiton:[8,30,240],zoldfapiton:[9,36,192],
  morteknos:[30,120,480],sarkantyusteknos:[36,150,516],szenesteknos:[15,60,288],
  nyilmeregbeka:[3,12,96],szarvasbeka:[3,12,48],torpekarmosbeka:[3,10,48],tigrisszalamandra:[12,48,96],bordasgote:[3,10,96],tuzhasugote:[6,24,96],
  achatcsiga:[2,6,30],
  'hal:Xifó (kardfarkú hal)':[1,3,36],'hal:Vörös neonhal':[2,9,48],'hal:Zebradánió':[1,3,18],'hal:Szumátrai díszmárna':[0.5,1.5,66],'hal:Vitorláshal':[2,8,72],'hal:Algaevő harcsa (ancistrus)':[2,6,48],'hal:Törpesügér':[2,6,30],'hal:Koi':[10,42,288]};
/* az első szakasz neve fajcsoportonként más */
const STAGE1={madar:'Fióka',hullo:'Juvenilis',keteltu:'Juvenilis',hal:'Ivadék',gerinctelen:'Fiatal'};
const stHU=(p,s)=>(s==='kolyok'&&STAGE1[grp(p)])||STAGE_HU[s];
/* nov. 17. (tesztelői ötlet #3): életkor „emberi években” – csak kutya és macska, 1 éves kortól, tájékoztató becslés.
   Forrás: AVMA „Pets age faster than people” poszter (macska és közepes, 21–50 lb-os kutya, 1–16 év);
   kis, nagy és óriás kutya, valamint 16 év felett: PetMD (Coates DVM, 2026) ökölszabály 2 éves kor után
   (kicsi +4, közepes +4–5, nagy +5–6, óriás +7–8 emberi év / év) – ahol a forrás sávot ad, sávot írunk ki. */
const HY_DOG_M=[15,24,28,32,36,42,47,51,56,60,65,69,74,78,83,87];
const HY_STEP={kicsi:[4,4],kozepes:[4,5],nagy:[5,6],orias:[7,8]};
function humanYears(p){
  if(!p||!p.birth||(p.species!=='kutya'&&p.species!=='macska'))return null;
  const y=ageM(p)/12;if(!(y>=1))return null;
  if(y<2){const h=Math.round(15+9*(y-1));return[h,h]}
  if(p.species==='macska'){const h=Math.round(24+4*(y-2));return[h,h]}
  const sz=(p.breed&&p.breed!=='mix'&&DOGSIZE[p.breed])||p.size;if(!HY_STEP[sz])return null;
  if(sz==='kozepes'&&y<=16){const i=Math.floor(y)-1,f=y-Math.floor(y),h=Math.round(HY_DOG_M[i]+(i<15?(HY_DOG_M[i+1]-HY_DOG_M[i])*f:0));return[h,h]}
  const [a,b]=HY_STEP[sz],base=sz==='kozepes'?87:24,from=sz==='kozepes'?16:2;
  return[Math.round(base+a*(y-from)),Math.round(base+b*(y-from))];
}
const hyTxt=p=>{const r=humanYears(p);return r?`≈ ${r[0]===r[1]?r[0]:r[0]+'–'+r[1]} emberi év`:''};
const sizeOf=p=>p.species!=='kutya'?null:(p.breed&&p.breed!=='mix'&&DOGSIZE[p.breed])||p.size||'kozepes';
const limitsFor=p=>{if(p.species==='kutya')return LIMITS['kutya:'+sizeOf(p)];if(stock(p))return LIMITS['hal:'+p.breed]||null;const k=gkey(p);return(k in LIMITS?LIMITS[k]:LIMITS[p.species])||null};
function stageAt(p,at){const L=limitsFor(p);if(!L)return null;const m=ageMAt(p,at);return m<L[0]?'kolyok':m<L[1]?'novendek':m<L[2]?'felnott':'idos'}
const stageOf=p=>stageAt(p,today());
const speciesLabel=p=>sp(p)===SPECIES.egyeb?(p.speciesName||'Egyéb állat'):sp(p).n;
/* v92 (tesztelői javaslat, dec. 4.): több morph egyszerre (pl. Hypo + Translucent) a morphos hüllőknél.
   Adat: p.breed = az első (fő) morph, p.morphs = legfeljebb 3 további, CSAK a BREEDS-lista elemei (nincs szabad szöveg),
   a „normál” elem (MORPH_BASE) és a fő morph nélkül. Betöltéskor (fixState) és mentéskor is szűrve. */
const MORPH_SP=new Set(['leopardgekko','agama','kiralypiton','kukoricasiklo']),MORPH_MAX=3;
/* a „normál” elem név szerint (a BREEDS-listák induláskor ábécérendbe kerülnek, az első elem nem biztos) */
const MORPH_BASE={leopardgekko:'Vad színezetű (normál)',agama:'Normál',kiralypiton:'Normál',kukoricasiklo:'Normál (vad színezetű)'};
const morphFix=(sp,breed,arr)=>{const L=BREEDS[sp]||[];if(!MORPH_SP.has(sp)||!Array.isArray(arr))return[];const out=[];for(const m of arr)if(typeof m==='string'&&L.includes(m)&&m!==MORPH_BASE[sp]&&m!==breed&&!out.includes(m))out.push(m);return out.slice(0,MORPH_MAX)};
const morphTxt=p=>(p.morphs&&p.morphs.length?' + '+p.morphs.join(' + '):'');
const breedLabel=p=>{const b=p.breed&&p.breed!=='mix'?p.breed+morphTxt(p):'';return p.species==='egyeb'?b:b||(stock(p)?'vegyes állomány':grp(p)==='emlos'&&!sp(p).vt&&(BREEDS[p.species]||[]).length?'keverék vagy ismeretlen fajta':'')};
/* súly: a kis testű fajoknál grammban kérjük és írjuk ki, a tárolás mindig kg */
const GRAM=new Set(['horcsog','csincsilla','eger','patkany','futoeger','degu','torpesun','cukormokus','tuskeseger','csikosfueger','torpeeger','torpepele']);
/* a nagyra növő hüllőknél kg */
const KG=new Set(['zoldleguan','kiralyboa','sarkantyusteknos','szenesteknos']);
const gramSp=p=>!KG.has(p.species)&&(GRAM.has(p.species)||['madar','hullo','keteltu'].includes(grp(p)));
/* gerincteleneknél nincs súlymérés */
const noWeight=p=>grp(p)==='gerinctelen';
const wU=p=>gramSp(p)?'g':'kg';
const wNum=(p,kg)=>gramSp(p)?String(Math.round(kg*1000)):fmtKg(kg);
const wTxt=(p,kg)=>`${wNum(p,kg)} ${wU(p)}`;
/* v96 (tesztelői javaslat): testhossz a súlymérés mellé – hüllőknél és kétéltűeknél (teknősnél páncélhossz). Nem kötelező; kondíció-számot
   nem becsülünk (nincs megbízható hossz–súly forrás), csak a kettő együttes követését javasoljuk. Tárolás: kind:'w' esemény cm mezője (0,5–300). */
const lenSp=p=>['hullo','keteltu'].includes(grp(p));
const lenLab=p=>sp(p).t==='teknos'?'Páncélhossz':'Testhossz';
const LEN_HOW={gyik:'Orrtól a farok végéig mérd; ha a farok sérült vagy levált, orrtól a kloákáig. Mindig ugyanúgy mérj.',kigyo:'A teljes hosszt mérd, orrtól a farok végéig. Mindig ugyanúgy mérj.',teknos:'A háti páncél hosszát mérd egyenes vonalban, a páncél elejétől a végéig. Mindig ugyanúgy mérj.'};
const lenHow=p=>LEN_HOW[sp(p).t]||'Orrtól a farok végéig mérd (békánál orrtól a kloákáig). Mindig ugyanúgy mérj.';
const cmTxt=v=>String(Math.round(v*10)/10).replace('.',',')+' cm';
const LEN_MIN=.5,LEN_MAX=300;
const petName=p=>p.name||speciesLabel(p);
/* tojásból kel ki (az elevenszülő hüllők és a skorpió nem) */
const LIVE=new Set(['kiralyboa','szivarvanyosboa','homokiboa','szalagossiklo','keknyelvuszkink','csaszarskorpio']);
const hatch=p=>['madar','hullo','gerinctelen'].includes(grp(p))&&!LIVE.has(p.species);
const ageAtAdd=p=>ageMAt(p,D(p.createdAt));
const seniorM=p=>(limitsFor(p)||[])[2];

/* mérföldkövek: ageM = ajánlott kezdet, byM = határidő / időszak vége (hónap) */
const CHECK={key:'check',t:'Éves állatorvosi ellenőrzés',d:'Általános vizsgálat, fogak, testsúly. Az emlékeztető oltásokat az állatorvos ütemezi.',every:12,fromM:12,untilM:seniorM};
const SENIOR={key:'senior',t:'Szenior szűrővizsgálat',d:'Idős korban évente, állatorvosi javaslatra gyakrabban.',every:12,fromM:seniorM};
const NEUTER=(m,d)=>({key:'neuter',t:'Ivartalanítás megbeszélése az állatorvossal',d,ageM:m,cond:p=>p.neutered!=='igen'});
const MS={
 kutya:[
  {key:'combo',t:'Kombinált alapoltások (oltási sor)',d:'Jellemzően 6–8 hetes kortól, néhány hetente ismételve kb. 16 hetes korig. A pontos programot az állatorvos állítja össze.',ageM:1.5,byM:4},
  {key:'chip',t:'Mikrochip beültetése',mand:1,always:1,d:'4 hónaposnál idősebb kutya csak mikrochippel tartható (41/2010. Korm. rendelet). Veszettség ellen is csak chippel jelölt kutya oltható.',ageM:2,byM:4},
  {key:'rabies1',t:'Első veszettség elleni oltás',mand:1,d:'A 3 hónapos kor betöltését követő 30 napon belül (164/2008. FVM rendelet).',ageM:3,byM:4,cond:p=>ageAtAdd(p)<12},
  {key:'teeth',t:'Fogváltás',d:'Kb. 3–7 hónapos kor között a tejfogakat maradó fogak váltják. Adj rágnivalót; ha tejfog bent marad, mutasd meg az állatorvosnak.',ageM:3,byM:7},
  NEUTER(6,'Az ideális időpont méret-, fajta- és ivarfüggő; az állatorvos segít dönteni.'),
  {key:'rabies2',t:'Veszettség elleni ismétlő oltás',mand:1,d:'Az első oltást követő 6 hónapon belül (164/2008. FVM rendelet).',ageM:9,cond:p=>ageAtAdd(p)<12,
    dueFn:(p,done)=>done.rabies1?addM(D(done.rabies1[0].date),6):addM(D(p.birth),10)},
  {key:'rabiesY',t:'Éves veszettség elleni oltás',mand:1,d:'Évente kötelező (164/2008. FVM rendelet). Az oltással együtt széles spektrumú féreghajtás is előírás (81/2002. FVM rendelet).',every:12,anchors:['rabies2'],needsAnchor:p=>ageAtAdd(p)<12},
  CHECK,SENIOR],
 macska:[
  {key:'combo',t:'Kombinált alapoltások (oltási sor)',d:'Jellemzően 8–9 hetes kortól, 3–4 hetente ismételve kb. 16 hetes korig. A pontos programot az állatorvos állítja össze.',ageM:2,byM:4},
  {key:'chip',t:'Mikrochip (ajánlott)',d:'Macskánál nem kötelező, de ajánlott. Külföldi utazáshoz, állatútlevélhez szükséges.',ageM:3},
  {key:'rabies1',t:'Veszettség elleni oltás (ajánlott)',d:'Macskánál jogszabály nem írja elő, de ajánlott, főleg kijáró macskának. Külföldi utazáshoz szükséges.',ageM:3},
  {key:'teeth',t:'Fogváltás',d:'Kb. 3–6 hónapos kor között a tejfogakat maradó fogak váltják.',ageM:3,byM:6},
  NEUTER(4,'Az időpontot az állatorvossal egyeztesd.'),CHECK,SENIOR],
 nyul:[
  {key:'vet1',t:'Első állatorvosi vizsgálat',d:'Nyulakhoz értő állatorvosnál: általános állapot, fogak, ivar megállapítása.',ageM:2},
  {key:'vacc',t:'Myxomatózis és RHD elleni oltás',d:'Nyulaknál ezek ellen szokás oltani. Az oltóanyagot és az időpontot az állatorvos határozza meg.',ageM:2},
  NEUTER(4,'Az időpontot nyulakhoz értő állatorvossal egyeztesd.'),
  {key:'vaccY',t:'Emlékeztető oltás',d:'A gyakoriság az oltóanyagtól függ; az állatorvos megmondja, mikor esedékes.',every:12,anchors:['vacc'],needsAnchor:true},
  CHECK,SENIOR],
 tengerimalac:[
  {key:'sep',t:'Ivarok szétválasztása',d:'A fiatal hímeket kb. 3–4 hetes korban külön kell választani a nőstényektől, mert nagyon korán ivaréretté válnak.',ageM:.7,byM:1},
  {key:'vet1',t:'Első állatorvosi vizsgálat',d:'Kisemlősökhöz értő állatorvosnál. Tengerimalacnál nincs rutinszerű védőoltás.',ageM:2},CHECK,SENIOR],
 horcsog:[
  {key:'sep',t:'Ivarok szétválasztása',d:'Kb. 4 hetes kor körül a hímeket és a nőstényeket külön kell választani.',ageM:.9,byM:1.2},
  {key:'vet1',t:'Első állatorvosi vizsgálat',d:'Kisemlősökhöz értő állatorvosnál. Hörcsögnél nincs rutinszerű védőoltás.',ageM:1.5},CHECK,SENIOR],
 egyeb:[
  {key:'vet1',t:'Első állatorvosi vizsgálat',d:'Olyan állatorvosnál, aki ért az adott fajhoz.',ageM:0,always:1,dueFn:p=>D(p.createdAt)},
  {key:'check',t:'Éves állatorvosi ellenőrzés',d:'Általános állapotfelmérés a fajhoz értő állatorvosnál.',every:12,fromM:12}]};
/* új fajok: a felvétel napjától számolunk (AT_ADD), az éves teendők a felvétel után egy évvel esedékesek (YEARLY) */
const AT_ADD=p=>D(p.createdAt),YEARLY=p=>ageAtAdd(p)+12;
const EXVET={key:'vet1',t:'Első vizsgálat egzotikus állatorvosnál',d:'Általános állapotfelmérés és bélsárvizsgálat parazitákra, a fajhoz értő állatorvosnál.',ageM:0,always:1,dueFn:AT_ADD};
const EXCHECK={key:'check',t:'Éves ellenőrzés egzotikus állatorvosnál',d:'Állapotfelmérés, testsúly, szükség esetén bélsárvizsgálat.',every:12,fromM:YEARLY};
const UVB={key:'uvb',t:'UVB-fényforrás cseréje',d:'Az UVB-kibocsátás akkor is csökken, ha a lámpa még világít. A cserét a gyártó ajánlása szerint végezd, jellemzően 6–12 havonta.',every:p=>p.uvbM||12,fromM:YEARLY};
const BIRDVET={key:'vet1',t:'Első vizsgálat madarakhoz értő állatorvosnál',d:'Általános állapotfelmérés, testsúly, a csőr és a karmok ellenőrzése.',ageM:0,always:1,dueFn:AT_ADD};
const BIRDCHECK={key:'check',t:'Éves ellenőrzés madarakhoz értő állatorvosnál',d:'Állapotfelmérés, testsúly, a csőr és a karmok ellenőrzése.',every:12,fromM:YEARLY};
const MOLT=(a,b,d)=>({key:'molt1',t:'Első vedlés',d,ageM:a,byM:b});
const CYCLE={key:'cycle',t:'Akvárium beüzemelése (ciklusolás)',d:'A lakók betelepítése előtt a szűrőnek be kell járódnia: addigra az ammónia és a nitrit szintje nullára csökken. Vízteszttel ellenőrizd.',ageM:0,always:1,dueFn:AT_ADD};
const SMALLVET=d=>({key:'vet1',t:'Első állatorvosi vizsgálat',d,ageM:2});
Object.assign(MS,{
 csincsilla:[{key:'sep',t:'Ivarok szétválasztása',d:'Elválasztás után, kb. 8 hetes kor körül a fiatal hímeket külön kell választani a nőstényektől.',ageM:1.8,byM:2.5},
  SMALLVET('Kisemlősökhöz értő állatorvosnál: általános állapot, fogak. Csincsillánál nincs rutinszerű védőoltás.'),CHECK,SENIOR],
 goreny:[SMALLVET('Görényekhez értő állatorvosnál: általános állapot, az oltási program megbeszélése.'),
  {key:'vacc',t:'Védőoltások megbeszélése (szopornyica, veszettség)',d:'Vadászgörénynél a szopornyica elleni oltás általánosan ajánlott; a veszettség elleni oltás külföldi utazáshoz szükséges. A programot az állatorvos állítja össze.',ageM:2},
  {key:'chip',t:'Mikrochip (ajánlott)',d:'Külföldi utazáshoz, állatútlevélhez szükséges.',ageM:3},
  NEUTER(6,'Nőstény görénynél a tartós tüzelés veszélyes lehet: az ivartalanítás vagy a hormonimplantátum lehetőségét és idejét az állatorvossal beszéld meg.'),
  {key:'vaccY',t:'Emlékeztető oltás',d:'A gyakoriság az oltóanyagtól függ; az állatorvos megmondja, mikor esedékes.',every:12,anchors:['vacc'],needsAnchor:true},CHECK,SENIOR],
 hullamos:[BIRDVET,MOLT(3,4,'Kb. 3–4 hónapos korban a fiatalkori tollazatot felnőtt tollazat váltja. Vedléskor több pihenésre és változatos étrendre van szüksége.'),BIRDCHECK],
 nimfa:[BIRDVET,MOLT(6,12,'Kb. 6–12 hónapos kor között zajlik az első vedlés; ekkorra alakul ki a felnőtt színezet.'),BIRDCHECK],
 kanari:[BIRDVET,MOLT(2,4,'A fiatal kanári első, részleges vedlése néhány hónapos korban zajlik. Vedléskor több pihenésre és változatos étrendre van szüksége.'),BIRDCHECK],
 pinty:[BIRDVET,MOLT(1.5,3,'A fiatal díszpintyek néhány hónapos korukra színeződnek ki felnőtt tollazatba.'),BIRDCHECK],
 leopardgekko:[EXVET,EXCHECK],agama:[EXVET,UVB,EXCHECK],kiralypiton:[EXVET,EXCHECK],kukoricasiklo:[EXVET,EXCHECK],
 gorogteknos:[EXVET,UVB,EXCHECK],mocsariteknos:[EXVET,UVB,EXCHECK],diszteknos:[EXVET,UVB,EXCHECK],
 axolotl:[CYCLE,EXVET],levelibeka:[EXVET,EXCHECK],unka:[EXVET,EXCHECK],
 edesvizi:[CYCLE],harcoshal:[CYCLE],tengeri:[CYCLE],garnela:[CYCLE],rak:[CYCLE],csiga:[CYCLE],
 vitorlasgekko:[EXVET,EXCHECK],zsirfarkugekko:[EXVET,EXCHECK],nappaligekko:[EXVET,UVB,EXCHECK],sisakoskameleon:[EXVET,UVB,EXCHECK],parduckameleon:[EXVET,UVB,EXCHECK],keknyelvuszkink:[EXVET,UVB,EXCHECK],zoldleguan:[EXVET,UVB,EXCHECK],viziagama:[EXVET,UVB,EXCHECK],
 kiralyboa:[EXVET,EXCHECK],szivarvanyosboa:[EXVET,EXCHECK],homokiboa:[EXVET,EXCHECK],tejsiklo:[EXVET,EXCHECK],patkanysiklo:[EXVET,EXCHECK],szalagossiklo:[EXVET,EXCHECK],hazikigyo:[EXVET,EXCHECK],torpepiton:[EXVET,EXCHECK],zoldfapiton:[EXVET,EXCHECK],
 morteknos:[EXVET,UVB,EXCHECK],szegelyesteknos:[EXVET,UVB,EXCHECK],sarkantyusteknos:[EXVET,UVB,EXCHECK],szenesteknos:[EXVET,UVB,EXCHECK],
 nyilmeregbeka:[EXVET,EXCHECK],szarvasbeka:[EXVET,EXCHECK],tigrisszalamandra:[EXVET,EXCHECK],torpekarmosbeka:[CYCLE,EXVET],bordasgote:[CYCLE,EXVET],tuzhasugote:[CYCLE,EXVET],
 /* gerincteleneknél nincs rutinszerű állatorvosi teendő */
 madarpok:[],ugropok:[],csaszarskorpio:[],botsaska:[],imadkozosaska:[],achatcsiga:[]});
const msFor=p=>{const l=MS[gkey(p)]||MS[p.species]||MS.egyeb;return p.uvbOn&&!l.some(m=>m.key==='uvb')?[...l,UVB]:l};

const TIPS={
 kutya:{kolyok:['A szocializáció fő időszaka kb. 3–14 hetes kor: mutass neki sokféle embert, hangot és helyzetet, mindig jó élménnyel.','Kölyöktápot kapjon, a napi adagot 3–4 részre osztva.','Szobatisztaság: evés, alvás és játék után rögtön vidd ki, és dicsérd meg, ha kint végzi a dolgát.'],
  novendek:['Kamaszkorban a tanultak átmenetileg „elfelejtődhetnek". Maradj következetes, gyakorolj röviden és jutalommal.','Amíg nő, kíméld az ízületeit: kerüld a sok ugrálást és lépcsőzést, főleg nagytestű kutyánál.','A felnőtt tápra váltás idejét egyeztesd az állatorvossal, és 7–10 nap alatt, fokozatosan válts.'],
  felnott:['Tartsd szemmel a testsúlyát: a bordáinak könnyen kitapinthatónak kell lenniük.','A napi mozgás mellé adj szellemi feladatot is: szimatjáték, trükktanítás.','A fogkő megelőzhető: szoktasd rendszeres fogmosáshoz kutyafogkrémmel.'],
  idos:['Rövidebb, de gyakoribb séták és puha, csúszásmentes fekhely kíméli az ízületeit.','Jegyezd fel, ha változik az ivás, az étvágy, a mozgás vagy a viselkedés, és mutasd meg az állatorvosnak.','Idős korban érdemes szűrővizsgálatra járni; a gyakoriságot az állatorvos javasolja.']},
 macska:{kolyok:['Kölyöktápot adj, napi több kis adagban, friss vízzel.','Játék közben szoktasd a kézbevételhez, a karomvágáshoz és a hordozóhoz.','Az alomtálca legyen csendes helyen, és naponta takarítsd.'],
  novendek:['Az ivartalanítás idejét egyeztesd az állatorvossal.','Kaparófa és magas pihenőhely kell neki, hogy kiélhesse a mászó- és karmolóösztönét.','Napi egy-két interaktív játék (pl. horgászbot-játék) levezeti az energiáját.'],
  felnott:['Figyeld a súlyát: a benti macskák könnyen elhíznak.','Több itatóhely vagy itatókút ösztönzi az ivást.','Az alomtálcák ajánlott száma: macskánként egy, plusz még egy.'],
  idos:['Alacsony peremű alomtálca és könnyen elérhető fekhelyek segítik a mindennapjait.','Fogyás, fokozott ivás vagy megváltozott alomhasználat esetén kérj állatorvosi vizsgálatot.','Idős korban érdemes szűrővizsgálatra járni; a gyakoriságot az állatorvos javasolja.']},
 nyul:{kolyok:['Az alap a korlátlan, jó minőségű széna és a friss víz.','Új zöldséget csak fokozatosan, kis adagban vezess be.'],
  novendek:['Beszéld meg az ivartalanítást az állatorvossal; az ivarérett, nem ivartalanított nyulakat tartsd külön.','Naponta mozoghasson szabadon, nyúlbiztossá tett helyen.'],
  felnott:['Az étrend döntő része széna legyen, mellette zöldek és kevés táp.','Ha a nyúl nem eszik vagy nem ürít, az sürgős: még aznap vidd állatorvoshoz.','Rágnivaló (széna, ágak) kell a folyamatosan növő fogak koptatásához.'],
  idos:['Puha, csúszásmentes aljzat és alacsony belépésű alomtálca könnyíti a mozgását.','Rendszeresen ellenőriztesd a fogait, és mérd a súlyát.']},
 tengerimalac:{kolyok:['Társas állat: legalább párban érzi jól magát.','Korlátlan széna és friss víz mindig legyen előtte.'],
  novendek:['C-vitaminra a táplálékból van szüksége (pl. paprika), mert a szervezete nem állítja elő.','Tágas, sík alapterületű hely kell neki, rejtekhelyekkel.'],
  felnott:['C-vitaminra a táplálékból van szüksége (pl. paprika), mert a szervezete nem állítja elő.','Az étrend alapja a széna; a karmait rendszeresen ellenőrizd.','Ha nem eszik, az sürgős: mielőbb vidd állatorvoshoz.'],
  idos:['Mérd hetente a súlyát: a fogyás gyakran az első jel.','Legyen könnyen elérhető az itató, a széna és a búvóhely.']},
 horcsog:{kolyok:['Az első napokban hagyd megszokni az új helyét, csak utána kezdd kézhez szoktatni.','Mély alom kell az ásáshoz és elég nagy futókerék, amelyben nem homorít a háta.'],
  novendek:['A szíriai aranyhörcsögöt mindig egyedül tartsd.','Éjszaka aktív: nappal hagyd pihenni, este foglalkozz vele.'],
  felnott:['Éjszaka aktív: nappal hagyd pihenni, este foglalkozz vele.','Mély alom kell az ásáshoz és elég nagy futókerék, amelyben nem homorít a háta.','A szíriai aranyhörcsögöt mindig egyedül tartsd.'],
  idos:['Tedd könnyen elérhetővé az itatót és az eleséget, a mászókat alacsonyítsd le.','Figyeld a súlyát és az étvágyát; változásnál kérj állatorvosi tanácsot.']}};
/* új fajok: all = minden életszakaszban érvényes, mellette szakaszfüggő kiegészítés */
const BIRD_SICK='A felborzolt toll, az aluszékonyság vagy az étvágytalanság madárnál sürgős jel: mielőbb vidd állatorvoshoz.';
const BIRD_FOOD='A magkeverék mellé adj friss zöldeket és kalciumforrást (pl. szépiacsontot). Avokádót soha ne kapjon.';
const PREY='A zsákmányállat méretét a kígyó vastagságához igazítsd: a részletek a Táplálkozás lapon vannak.';
Object.assign(TIPS,{
 csincsilla:{kolyok:['Lassan szoktasd kézhez: ülj a ketrec mellé, és kínálj falatot a tenyeredből.'],
  all:['Hűvös, száraz helyen tartsd: a meleget és a párát rosszul tűri.','Naponta kínálj homokfürdőt csincsillahomokkal, kb. 10–20 percre; vízzel ne fürdesd.','Az étrend alapja a széna és a csincsillatáp; cukros, zsíros csemegét ne adj.'],
  idos:['Mérd rendszeresen a súlyát, és figyeld a fogait: a fogyás vagy a nyáladzás fogproblémát jelezhet.']},
 goreny:{kolyok:['Kölyökkorban tanítsd meg következetesen, büntetés nélkül, hogy a kézbe harapás nem játék.','Alomtálcára szoktatható: tedd a tálcát abba a sarokba, amelyet magától választ.'],
  all:['Húsevő: magas fehérjetartalmú görénytápot kapjon; gyümölcs, zöldség és tejtermék nem való neki.','Naponta több óra felügyelt, ketrecen kívüli mozgásra és játékra van szüksége.','Társas állat: párban vagy csoportban érzi jól magát.'],
  idos:['Szőrhullás, fogyás vagy levertség esetén kérj állatorvosi vizsgálatot: idős görénynél gyakoriak a hormonális betegségek.']},
 hullamos:{kolyok:['Az első napokban hagyd megszokni az új helyét, csak utána kezdd kézhez szoktatni.','A fiatal madár hamar megtanul kézre szállni: gyakorolj naponta néhány percet, jutalomfalattal.'],
  all:['Társas madár: párban vagy csapatban érzi jól magát.','Naponta repülhessen szabadon biztonságos szobában: zárt ablak, kikapcsolt tűzhely, felügyelet.',BIRD_FOOD],idos:[BIRD_SICK]},
 nimfa:{kolyok:['Az első napokban hagyd megszokni az új helyét; a kézhez szoktatást rövid, nyugodt alkalmakkal kezdd.'],
  all:['Társas madár: sok foglalkozást vagy madártársat igényel.','Naponta repülhessen szabadon biztonságos szobában: zárt ablak, kikapcsolt tűzhely, felügyelet.','Sok tollport termel: jót tesz neki a rendszeres permetezés vagy a fürdési lehetőség.',BIRD_FOOD],idos:[BIRD_SICK]},
 kanari:{all:['Tágas, vízszintesen hosszú kalitka kell neki, hogy repülhessen.','Kínálj rendszeresen fürdővizet: a kanári szívesen fürdik.','Huzattól, konyhai gőztől és füsttől védett helyen tartsd.',BIRD_FOOD],idos:[BIRD_SICK]},
 pinty:{all:['Társas madár: legalább párban tartsd.','Tágas, vízszintesen hosszú kalitka vagy röpde kell neki a repüléshez.','Kínálj rendszeresen fürdővizet, és legyen elérhető kalciumforrás (pl. szépiacsont).','Kézhez ritkán szelídül: megfigyelni való madár, ne erőltesd a kézbevételt.'],idos:[BIRD_SICK]},
 leopardgekko:{kolyok:['A fiatal gekkó gyakrabban eszik, mint a felnőtt; az eleségrovar ne legyen szélesebb, mint a gekkó két szeme közötti távolság.'],
  all:['Meleg és hűvös oldal is kell a terráriumban, hogy maga szabályozhassa a testhőjét. Hőmérővel ellenőrizd.','Vedléshez párás búvóhelyre van szüksége; vedlés után nézd meg, nem maradt-e bőr a lábujjain.','Az eleségrovarokat kalciumporral szórd be; a vitaminozás rendjét egzotikus állatorvossal egyeztesd.','A farkát ne fogd meg: veszély esetén ledobhatja.'],
  idos:['Mérd rendszeresen a súlyát: a farok vékonyodása fogyást jelez.']},
 agama:{kolyok:['A fiatal agáma étrendjében több a rovar; ahogy nő, fokozatosan nő a zöldek aránya.'],
  all:['Erős UVB-fényre és meleg sütkérezőhelyre van szüksége; a hőmérsékletet hőmérővel ellenőrizd.','Felnőttként az étrendje nagyobb része zöld levél és zöldség, kisebb része rovar.','Az élő eleséget etetés előtt enyhén szórd be hüllőknek való kalcium- és multivitaminporral. Ezek túladagolhatók: kövesd a gyártó utasítását, a rendjét pedig egzotikus állatorvossal egyeztesd.','Egyedül tartsd: a szakállas agáma nem társas állat.'],
  idos:['Idős korban lassabb, és kevesebbet eszik; a tartós étvágytalanságot vizsgáltasd ki.']},
 kiralypiton:{kolyok:[PREY],
  all:['Szűk, sötét búvóhely kell a meleg és a hűvös oldalon is: enélkül stresszes lesz, és nem eszik.','Biztonságosan zárható terráriumban tartsd, mert ügyesen megszökik.','Előre leölt (fagyasztott, felengedett) zsákmányt adj: az élő rágcsáló megsebesítheti. Etetés után 48 óráig ne vedd kézbe.','Vedlés előtt a szeme elkékül, és gyakran nem eszik: ez természetes. Ilyenkor emeld a páratartalmat.']},
 kukoricasiklo:{kolyok:[PREY],
  all:['Biztonságosan zárható terráriumban tartsd: a kukoricasikló kis résen is kifér.','Meleg és hűvös oldal kell neki, mindkettőn búvóhellyel.','Előre leölt (fagyasztott, felengedett) zsákmányt adj. Etetés után 48 óráig ne vedd kézbe.','Vedlés előtt a szeme elkékül; ha a bőr darabokban jön le, kevés a pára.']},
 gorogteknos:{kolyok:['A fiatal teknős páncélja még puha: UVB-fény és kalciumban gazdag étrend kell az egészséges növekedéséhez.'],
  all:['Növényevő: vadon termő zöldek (pl. pitypang, útifű) és levelek legyenek az étrend alapja; gyümölcsöt csak ritkán, húst ne adj.','Napfény vagy UVB-lámpa nélkül nem tudja hasznosítani a kalciumot.','Nyáron a legjobb neki a szökésbiztos kerti kifutó, árnyékkal és búvóhellyel.','A téli pihenő (hibernáció) előkészítését előre egyeztesd egzotikus állatorvossal: beteg vagy sovány teknőst teleltetni veszélyes.']},
 mocsariteknos:{all:['Vízi teknős: nagy úszótér, szűrt víz és száraz napozóhely kell neki UVB-fénnyel.','Főleg állati eredetű táplálékot eszik, például halat, gilisztát, vízi rovarokat.','A vizet tartsd tisztán: erős szűrő és rendszeres részleges vízcsere kell.']},
 diszteknos:{kolyok:['A fiatal ékszerteknős főleg állati eredetű táplálékot eszik; ahogy nő, egyre több növényt adj.'],
  all:['Nagy úszótér, erős szűrő és száraz napozóhely kell neki meleg- és UVB-lámpával.','Az ékszerteknősök felnőttként nagyra nőnek, és évtizedekig élnek: a medencét ehhez méretezd.','Szabadon engedni tilos és káros: kárt tesz a hazai élővilágban.','A vizet tartsd tisztán: rendszeres részleges vízcsere kell.']},
 axolotl:{all:['Hűvös vizet igényel: a tartósan meleg víz megbetegíti. Hőmérővel ellenőrizd, nyáron hűtsd.','Gyenge áramlású szűrő és beüzemelt (ciklusolt) akvárium kell neki; a vízértékeket teszttel ellenőrizd.','Az aljzat finom homok vagy csupasz üveg legyen: a kavicsot lenyelheti.','Kézbe ne vedd: a bőre és a kopoltyúja nagyon sérülékeny.','Húsevő: gilisztát vagy axolotl-pelletet adj; halakkal ne tartsd együtt.']},
 levelibeka:{all:['Magas, jól szellőző, párás terrárium kell neki mászóágakkal és növényekkel.','Rovarevő: az eleségrovarokat kalcium- és vitaminporral szórd be.','A bőre érzékeny: csak ha muszáj, tiszta, nedves kézzel vagy kesztyűvel fogd meg.','Klórmentesített vizet használj a permetezéshez és az itatótálba.']},
 unka:{all:['Félig vízi, félig szárazföldi terrárium kell neki, sekély vízzel és kimászóval.','A bőrváladéka irritáló: fogás után moss kezet, és ne nyúlj a szemedhez.','Rovarevő: az eleségrovarokat kalcium- és vitaminporral szórd be.','Klórmentesített vizet használj, és tartsd tisztán a vízrészt.']},
 edesvizi:{all:['Halat csak beüzemelt (ciklusolt) akváriumba telepíts: a nitrit már kis mennyiségben is mérgező.','Hetente cserélj részlegesen vizet, klórmentesített, hasonló hőmérsékletű vízzel.','Annyit etess, amennyit pár perc alatt megesznek: a túletetés rontja a vízminőséget.','A szűrőanyagot akváriumvízben öblítsd, ne csapvízben: így megmaradnak a hasznos baktériumok.']},
 harcoshal:{all:['A hímeket külön tartsd: egymással verekednek.','Fűtött, szűrt, lefedett akvárium kell neki; a pohár és a gömbakvárium nem megfelelő.','Gyenge áramlást, növényeket és a felszín közelében pihenőhelyet igényel.','Naponta kis adagot etess; hetente cserélj részlegesen vizet, klórmentesített vízzel.']}});
Object.assign(TIPS,{
 garnela:{all:['Csak beállt, érett akváriumba telepítsd; a stabil víz fontosabb a pontos értékeknél.','Garnélaeleség kalciummal a vedléshez; keveset adj.','Réztartalmú szert (gyógyszer, csigairtó, növénytáp) ne használj: halálos a garnélának.']},
 rak:{all:['A nagy rákot magában tartsd: megfogja a halat és a garnélát.','Szökésbiztos fedél és sok búvóhely kell; vedléskor ne zavard.','Szabadba engedni tilos: több rákfaj inváziós.']},
 csiga:{all:['A házhoz kalcium kell: savas vízben kopik.','Túletetésnél elszaporodnak: vedd ki a maradék eleséget.','Réztartalmú szert ne használj: halálos a csigának.']}});
/* fajbővítés: közös, általános tudnivalók csoportonként, mellettük a forrásokban szereplő, fajra jellemző tények */
const T_GRAD='Meleg és hűvös oldal is kell a terráriumban, hogy maga szabályozhassa a testhőjét. Hőmérővel ellenőrizd.',
 T_CALC='Az eleségrovarokat kalciumporral szórd be; a vitaminozás rendjét egzotikus állatorvossal egyeztesd.',
 T_UVB='UVB-fényre van szüksége a kalcium hasznosításához; a hőmérsékletet hőmérővel ellenőrizd.',
 S_LOCK='Biztonságosan zárható terráriumban tartsd: a kígyók kis résen is kiférnek.',S_HIDE='Meleg és hűvös oldal kell neki, mindkettőn búvóhellyel.',
 S_FOOD='Előre leölt (fagyasztott, felengedett) zsákmányt adj. Etetés után 48 óráig ne vedd kézbe.',S_SHED='Vedlés előtt a szeme elkékül; ha a bőr darabokban jön le, kevés a pára.',
 K_HERB='Növényevő: vadon termő zöldek (pl. pitypang, útifű) és levelek legyenek az étrend alapja; gyümölcsöt csak ritkán, húst ne adj.',K_SUN='Napfény vagy UVB-lámpa nélkül nem tudja hasznosítani a kalciumot.',
 K_OUT='Nyáron a legjobb neki a szökésbiztos kerti kifutó, árnyékkal és búvóhellyel.',K_HIB='A téli pihenő (hibernáció) előkészítését előre egyeztesd egzotikus állatorvossal: beteg vagy sovány teknőst teleltetni veszélyes.',
 K_YOUNG='A fiatal teknős páncélja még puha: UVB-fény és kalciumban gazdag étrend kell az egészséges növekedéséhez.',
 CHAM=['Fán élő, magányos állat: egyedül, jól szellőző, magas terráriumban tartsd, ágakkal és növényekkel.','Állóvízből többnyire nem iszik: permetezés vagy csepegtető kell, hogy a levelekről ihasson.',T_UVB,T_CALC,'A kézbevétel megterheli: csak akkor fogd meg, ha muszáj.'];
Object.assign(TIPS,{
 vitorlasgekko:{all:['Fán élő gekkó: magas terrárium kell neki mászóágakkal és növényekkel.','Gyümölcsalapú gekkótápot és kalciumporral beszórt rovarokat eszik.','A farkát ne fogd meg: ledobhatja, és ennél a fajnál nem nő vissza.','UVB-fény nélkül is tartható, de a források szerint jót tesz neki.']},
 zsirfarkugekko:{all:[T_GRAD,'Párás búvóhely kell neki a vedléshez.',T_CALC,'A farkában zsírt raktároz: a farok vékonyodása fogyást jelez.']},
 nappaligekko:{all:['Nappal aktív, fán élő gekkó: magas terrárium kell neki mászóágakkal.',T_UVB,'A bőre nagyon sérülékeny: kézbe ne vedd, megfigyelni való állat.','Rovarokat és gyümölcsalapú gekkótápot eszik; a rovarokat kalciumporral szórd be.']},
 sisakoskameleon:{all:CHAM,felnott:['A nőstény hím nélkül is rakhat tojást: legyen a terráriumban tojásrakásra alkalmas, nedves aljzatú hely.']},
 parduckameleon:{all:CHAM},
 keknyelvuszkink:{all:['Talajlakó gyík: nagy alapterületű terrárium kell neki búvóhellyel.','Mindenevő: növényi és állati eredetű táplálékot is eszik.',T_UVB,'Egyedül tartsd: a fajtársak megsebesíthetik egymást.']},
 zoldleguan:{all:['Növényevő: leveles zöldek legyenek az étrend alapja; állati eredetű táplálék nem való neki.','UVB-fény nélkül nem tudja hasznosítani a kalciumot.','Felnőttként 1–1,8 méteresre nő: szobányi, magas, fűtött helyet igényel.','Az ivarérett hím agresszívvé válhat; a farkával és a karmaival sérülést okozhat.']},
 viziagama:{all:['Nagy, magas, párás terrárium kell neki mászóágakkal és akkora vízrésszel, amelyben el tud merülni.',T_UVB,T_CALC,'Az üvegnek ugorva megsértheti az orrát: adj neki elég helyet, és takard el a terrárium alsó részét.']},
 kiralyboa:{kolyok:[PREY],all:['Felnőttként kb. 1,5–2,4 méteresre nő, és 20 évnél tovább él: a terráriumot ehhez méretezd.',S_LOCK,S_HIDE,S_FOOD]},
 szivarvanyosboa:{kolyok:[PREY],all:['Magas páratartalmat igényel: párás búvóhely és rendszeres permetezés kell neki.',S_LOCK,S_HIDE,S_FOOD]},
 homokiboa:{kolyok:[PREY],all:['Ásó életmódú: vastag, laza aljzat kell neki, amelybe be tudja ásni magát.','A nőstény kb. 60 cm-re nő (kivételesen 90 cm-ig), a hím kisebb marad.',S_LOCK,S_FOOD]},
 tejsiklo:{kolyok:[PREY],all:['Egyedül tartsd: a tejsiklók és a királysiklók más kígyót is megesznek.',S_LOCK,S_HIDE,S_FOOD]},
 patkanysiklo:{kolyok:[PREY],all:['Jól mászik: magas terrárium kell neki erős ágakkal.',S_LOCK,S_HIDE,S_FOOD]},
 szalagossiklo:{all:['Mozgékony, nappal aktív sikló: tágas terrárium kell neki nagy vizestállal.','A természetben főleg gilisztát, kétéltűeket és kisebb halakat eszik; az étrendjét a fajhoz értő állatorvossal vagy tenyésztővel egyeztesd.',S_LOCK,'Meleg és hűvös oldal kell neki, búvóhellyel.']},
 hazikigyo:{kolyok:[PREY],all:[S_LOCK,S_HIDE,S_FOOD,S_SHED]},
 torpepiton:{kolyok:[PREY],all:['Kis termetű piton: a források szerint felnőttként 60–120 cm.',S_LOCK,S_HIDE,S_FOOD]},
 zoldfapiton:{kolyok:['A fiatal állat sárga vagy vörösesbarna, a zöld színét később kapja meg.',PREY],all:['Fán élő piton: vízszintes ágak kellenek neki, amelyeken összetekeredve pihen.','Esti permetezést igényel, jó szellőzés mellett.',S_LOCK,S_FOOD,'Megfigyelni való kígyó: a kézbevételt rosszul tűri.']},
 morteknos:{kolyok:[K_YOUNG],all:[K_HERB,K_SUN,K_OUT,K_HIB]},
 szegelyesteknos:{all:[K_HERB,K_SUN,K_OUT,K_HIB,'Felnőttként 25–35 cm-re nő: a kifutót ehhez méretezd.']},
 sarkantyusteknos:{kolyok:[K_YOUNG],all:['Óriásira nő: a kifejlett állat 35–50 kg vagy több, ezért kerti tartást és fűthető házat igényel.','Fű, széna és rostos növények legyenek az étrend alapja; gyümölcsöt ne adj rendszeresen.',K_SUN,'Nem alszik téli álmot: télen is melegben kell tartani.','Erős ásó: a kifutót mélyen megalapozott kerítéssel védd.']},
 szenesteknos:{kolyok:[K_YOUNG],all:['Trópusi teknős: meleg, párás környezetet igényel, és nem alszik téli álmot.','Vegyes étrendű: leveles zöldek és gyümölcs mellett kevés állati eredetű táplálékot is eszik.',K_SUN,'Felnőttként 30–35 cm-re nő: tágas, fűtött helyet tervezz neki.']},
 nyilmeregbeka:{all:['A fogságban tenyésztett állat nem mérgező: a méreganyagot a vadon élők a táplálékukból szerzik.','Párás, beültetett terrárium kell neki, sok búvóhellyel.','Apró élő eleséget eszik (pl. röpképtelen muslica, ugróvillás), kalcium- és vitaminporral beszórva.','A bőre érzékeny: kézbe ne vedd.']},
 szarvasbeka:{all:['Egyedül tartsd: a fajtársát is megeszi.','Lesből vadászik, keveset mozog: nedves aljzat kell neki, amelybe beáshatja magát.','Nagy a szája, és harap: etetőcsipesszel etesd.','Klórmentesített vizet használj az itatótálba és a permetezéshez.']},
 torpekarmosbeka:{all:['Teljesen vízi béka: beüzemelt (ciklusolt), szűrt, lefedett akvárium kell neki.','Társas: 2–3 vagy több példányt tarts együtt.','Süllyedő eleséget adj, és figyeld, hogy a halak mellett jut-e neki.','Ne téveszd össze a nagyra növő afrikai karmosbékával, amely szerepel az Európai Unió inváziós fajokról szóló jegyzékén.','Klórmentesített vizet használj.']},
 tigrisszalamandra:{all:['Szárazföldi, ásó életmódú: nedves, laza aljzat és búvóhely kell neki.','Hűvös helyen tartsd: a tartós meleget rosszul tűri.','Gilisztát és rovarokat eszik; túletetve könnyen elhízik.','A bőre érzékeny: csak ritkán, tiszta, nedves kézzel fogd meg.']},
 bordasgote:{all:['Felnőttként vízben él: beüzemelt (ciklusolt), szűrt akvárium kell neki.','Hűvös vizet igényel, kb. 19–23 °C-ot: nyáron figyeld a hőmérsékletet.','Gilisztát, szúnyoglárvát és süllyedő eleséget eszik.','Kézbe ne vedd: a bőre érzékeny.']},
 tuzhasugote:{all:['Főleg vízben él: növényes, szűrt akvárium kell neki kimászóval.','Hűvös vizet igényel, kb. 14–20 °C-ot; a 23 °C fölötti víz megbetegítheti.','A bőrváladéka mérgező: fogás után moss kezet, és ne nyúlj a szemedhez.','Fedd le az akváriumot: kimászik.']},
 tengeri:{all:['Tengeri halat csak beérett, stabil vízértékű akváriumba telepíts; a sótartalmat sűrűségmérővel ellenőrizd.','Rendszeresen cserélj részlegesen vizet, előre bekevert, azonos sótartalmú és hőmérsékletű sós vízzel.','Az elpárolgott vizet édesvízzel pótold, ne sós vízzel: a só nem párolog el.','Annyit etess, amennyit pár perc alatt megesznek: a túletetés rontja a vízminőséget.']},
 madarpok:{all:['Egyedül tartsd: a madárpókok megeszik egymást.','Kézbe ne vedd: az esés a pók halálát okozhatja, a csalánszőrei pedig irritálják a bőrt és a szemet.','Vedlés előtt nem eszik, és a hátára fordul: ilyenkor ne zavard, és ne hagyj bent eleségállatot.','A nőstények sokkal tovább élnek, mint a hímek: a kifejlett hím csak hónapokig él.','Legyen mindig friss vize egy sekély tálban.']},
 ugropok:{all:['Egyedül tartsd: a fajtársát megeszi.','Nappal aktív, jól lát: világos helyre tedd, de ne tűző napra.','Apró élő rovarokat eszik (pl. muslica, kis légy).','Rövid életű: a források szerint 1–3 évig él, a nőstény tovább.','Permetezz finoman a terrárium falára: a cseppekből iszik.']},
 csaszarskorpio:{all:['Meleg, párás terrárium kell neki vastag, nedves aljzattal és búvóhellyel.','A szúrása a források szerint általában enyhe, de allergiás reakciót okozhat: kézbe ne vedd.','Élő rovarokat eszik; a meg nem evett eleséget vedd ki.','Vedléskor sérülékeny: ne zavard.']},
 botsaska:{all:['Friss szederlevelet eszik, emellett például tölgyet, galagonyát, rózsát vagy borostyánt.','Magas terrárium kell neki: vedléskor fejjel lefelé lóg.','Több példány is tartható együtt, ha elég nagy a hely.','Rövid életű: a teljes élettartama kb. egy év.','Óvatosan vedd kézbe: a lába könnyen leszakad.']},
 imadkozosaska:{all:['Egyedül tartsd: a fajtársát megeszi.','Élő rovarokat eszik: fiatalon muslicát, később nagyobb legyet, tücsköt.','Magas, szellős terrárium kell neki, mert vedléskor fejjel lefelé lóg.','Rövid életű: a források szerint 12–18 hónapig él.']},
 achatcsiga:{all:['Nedves, laza aljzat kell neki, amelybe beáshatja magát; permetezz rendszeresen.','Zöldségfélét eszik; a házához kalciumforrás (pl. szépiacsont) legyen mindig elérhető.','Fogás után moss kezet.','Szabadon engedni tilos és káros.']}});
/* halfajonként egy-egy kiemelt tudnivaló */
const VTIP={Aranyhal:'Az aranyhal nagyra nő, és sok szennyezést termel: tágas akvárium és erős szűrő kell neki; fűtést általában nem igényel.',Neonhal:'Rajhal: legalább 6–10 példányt tarts együtt.',Guppi:'Elevenszülő és szapora: tervezd meg, mi lesz az ivadékokkal.',
  'Páncélosharcsa':'Csapatban él, és a talajon keresgél: finom, lekerekített aljzat és legalább 5–6 társ kell neki.','Díszsügér':'Sok díszsügér territoriális: búvóhelyekkel tagolt akvárium és gondosan választott társak kellenek.','Szivárványhal':'Mozgékony rajhal: hosszú akvárium és legalább 6 társ kell neki.'};
Object.assign(VTIP,{Platti:'Elevenszülő: 3–6 hallal kezdj, és egy hímre két nőstény jusson.',Molli:'Csapathal: legalább négy példányt tarts együtt.','Xifó (kardfarkú hal)':'Egy hímhez 3–4 nőstényt tarts, és fedd le az akváriumot: kiugorhat.',
  'Vörös neonhal':'Rajhal: legalább 10 példányt tarts együtt.','Zebradánió':'Mozgékony rajhal: legalább 6 példányt tarts együtt.','Szumátrai díszmárna':'Legalább 6 fős csapatban tartsd: kisebb csapatban agresszív, és megcsipkedi más halak úszóit.',
  'Vitorláshal':'Nagyra növő hal: 4–6 példánynak kb. 300 literes akvárium kell.','Diszkoszhal':'Meleg vizet igényel (kb. 28–30 °C), és legalább 5 fős csapatban érzi jól magát.','Gurámi':'A felszínről is vesz levegőt: úszónövény ne zárja el előle a vízfelszínt.',
  'Algaevő harcsa (ancistrus)':'Főleg algát és növényi eleséget eszik: adj neki süllyedő növényi tablettát is.','Razbóra':'Rajhal: legalább 6 példányt tarts együtt.','Törpesügér':'A vízminőségre különösen érzékeny: csak stabil, beüzemelt akváriumba való.',
  'Malawi-sügér':'Kemény, lúgos vizet igényel (pH 7,7–8,6); a sziklalakó fajokat az agresszió csökkentésére sűrűn telepítik.','Koi':'Kerti tóba való: 80 cm-nél is nagyobbra nőhet, és 30 évnél tovább élhet.',
  'Bohóchal':'Párban él; a pár nagyobb, domináns tagja a nőstény.','Palettás doktorhal':'25–30 cm-re megnő: nagy akvárium kell neki. Algát és planktont is eszik.','Sárga doktorhal':'Főleg algát legel: növényi eleség legyen az étrend alapja. Kb. 20 cm-re megnő.',
  'Mandarinhal':'Az élő kőről apró rákokat eszik, a száraz eleséget többnyire nem fogadja el: csak nagy, beérett, élőköves akváriumba való.','Királygramma':'Sziklaépítmény és búvóhely kell neki; ugrik, ezért fedd le az akváriumot.','Zöld korallsügér':'Rajhal: legalább 6 példányt tarts együtt.'});
function tipsFor(p,st){const T=TIPS[gkey(p)]||TIPS[p.species];if(!T)return TIPS_OTHER;
  const a=[...(stock(p)&&VTIP[p.breed]?[VTIP[p.breed]]:[]),...((st&&T[st])||[]),...(T.all||[])];return a.length?a.slice(0,5):TIPS_OTHER}
const TIPS_OTHER=['Keress olyan állatorvost, aki ért ehhez a fajhoz.','A faj igényeiről (hely, hőmérséklet, étrend) kérdezd a Tanácsadót.'];
const EVCAT={vet:[ic('vet'),'Állatorvos'],vacc:[ic('vacc'),'Oltás'],care:[ic('care'),'Ápolás'],shed:[ic('shed'),'Vedlés'],memo:[ic('memo'),'Emlék'],other:[ic('other'),'Egyéb']};
const DISC='A Petavira nem helyettesíti az állatorvosi vizsgálatot.';
/* tájékoztató jelleg (okt. 18., Csaba kérése): minden tartalmi képernyő alján ugyanaz a mondat + a képernyőhöz illő kiegészítés.
   Szándékosan nem „saját felelősségre”: a felelősséget az ÁSZF rendezi (jogász). Konkrét számot nem tartalmaz: a fajonkénti
   tartományok az útmutatókban vannak, forrással. */
const GAZDA='Tájékoztató jellegű, általános tartalom. Hogy mit és hogyan alkalmazol, arról te döntesz, az állatod egyéni állapotát figyelembe véve.';
const INFO_X={
  path:'Oltásról, kezelésről az állatorvossal egyeztess.',
  health:'Oltásról, kezelésről az állatorvossal egyeztess.',
  food:'Az adag kiindulópont: figyeld a testsúlyát és a kondícióját, és ehhez igazítsd. A túletetés elhízáshoz és betegséghez vezethet. Étrendváltás előtt kérdezd az állatorvost.',
  foodHal:'A meg nem evett eleség rontja a vízminőséget.',
  terra:'A hőmérséklet, a páratartalom és a világítás (UVB) értékei tartományok, nem pontos előírások. Mindig hőmérővel és páratartalom-mérővel ellenőrizd, a fűtést termosztáttal szabályozd. A túl magas vagy túl alacsony érték gyorsan veszélyes lehet.',
  water:'A vízértékek (hőmérséklet, pH, nitrit, nitrát, keménység) céltartományok, nem pontos előírások. Rendszeresen mérd tesztkészlettel, és fokozatosan változtass, mert a hirtelen változás megviselheti a halakat. Ha a nitrit mérhető, vagy a halak furcsán viselkednek, cserélj vizet, és kérj szakember tanácsát.',
  train:'Figyeld a jelzéseit (félelem, fájdalom, fáradtság), és ha ilyet látsz, hagyd abba. Beteg, sérült, idős, vemhes vagy agresszív állatnál előbb kérj szakembert.',
  prob:'Hirtelen viselkedésváltozás mögött betegség is állhat.',
  prod:'A termék használati útmutatóját kövesd.'};
/* melyik környezeti kiegészítés illik az állathoz: víz (halak, vízi kétéltűek) vagy terrárium */
const envX=p=>{const g=grp(p),w=g==='hal'||(hasTerra(p)&&terraKind(p)==='viz');return w?['water']:hasTerra(p)?['terra']:[]};
function infoNote(where,p,disc){const x=[];
  if(where==='path'||where==='health')x.push(INFO_X[where]);
  if(where==='health:terra')x.push(...envX(p).map(k=>INFO_X[k]));
  if(where==='health:water')x.push(INFO_X.water);
  if(where==='food'){x.push(INFO_X.food);if(p&&grp(p)==='hal')x.push(INFO_X.foodHal)}
  if(where==='care:guide'||where==='care:home')x.push(...envX(p).map(k=>INFO_X[k]));
  if(where==='care:les'||where==='care:play')x.push(INFO_X.train);
  if(where==='care:prob')x.push(INFO_X.prob);
  if(where==='prod')x.push(INFO_X.prod);
  /* v81 (tesztelői javaslat, dec. 1.): a tájékoztató összecsukva, a teljes szöveg koppintásra; az állatorvosi mondat mindig látható */
  return`<details class="note info infonote"><summary>Tudnivalók</summary><p>${[GAZDA,...x].join(' ')}</p></details>${disc?`<p class="disc infodisc">${DISC}</p>`:''}`}
const BALL='<span class="ballmark"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#F2B33D" stroke="#14201C" stroke-width="2.5"/></svg></span>';

const PARROT_FOOD=['Állatorvosi ajánlás szerint a kis papagájok étrendje kb. 40–50% granulált táp (pellet), 30–40% magkeverék, 10–15% zöldség és 5–10% gyümölcs.','A csak magból álló étrend hiányos: kevés benne a fehérje, a kalcium és az A-vitamin, és elhízáshoz vezet.','Friss, megmosott zöldség naponta (pl. sárgarépa, brokkoli, zöldborsó).','Gyümölcs kis mennyiségben; az alma magházát vedd ki.','Kalciumforrás (pl. szépiacsont) és friss víz mindig legyen.'];
const BIRD_SW='Magról granulált tápra csak fokozatosan, napok–hetek alatt szoktasd át: kezdd kb. 75% régi és 25% új eleség keverékével. Közben mérd naponta a súlyát; ha a kiinduló súlyának több mint 10%-át elveszti, fordulj állatorvoshoz. Az új eleségre soha ne éheztesd rá.';
const BIRD_BAD=['avokádó (erősen mérgező)','csokoládé','gyümölcsmag és csonthéjasok magja (alma, cseresznye, barack, szilva)','hagyma, fokhagyma','sós, zsíros emberi étel','xilit (nyírfacukor)'];
const BIRD_EXTRA='A tejterméket a madár rosszul emészti. Ha mérgezésre gyanakszol, ne várd meg a tüneteket.';
const FOOD={
 kutya:{freq:{kolyok:'Naponta 3–4 alkalommal, 4 hónapos kor után 3 alkalommal.',novendek:'Naponta 2–3 alkalommal.',felnott:'Naponta 2 alkalommal, nagyjából azonos időben.',idos:'Naponta 2 vagy több kisebb adagban.'},meals:{kolyok:3,novendek:2,felnott:2,idos:2},
  bad:['csokoládé, kakaó','szőlő, mazsola','hagyma, fokhagyma, póréhagyma','xilit (nyírfacukor)','makadámdió','alkohol','koffein (kávé, energiaital)','nyers kelt tészta','főtt csont']},
 macska:{freq:{kolyok:'Naponta 3–4 kis adagban.',novendek:'Naponta 2–3 alkalommal.',felnott:'Naponta legalább 2 alkalommal, vagy több kis adagban.',idos:'Több kis adagban, mert idős macskának így könnyebb.'},meals:{kolyok:3,novendek:2,felnott:2,idos:3},
  bad:['hagyma, fokhagyma, póréhagyma','csokoládé, kakaó','szőlő, mazsola','alkohol','koffein','nyers kelt tészta','főtt csont','tartósan kutyatáp','tej (sok macska nem tudja megemészteni)'],
  extra:'A liliomfélék nem ételek, de a macskára erősen mérgezők: vágott virágként se kerüljenek a közelébe.'},
 nyul:{base:['Széna korlátlanul: ez adja az étrend zömét.','Friss zöldek és leveles zöldségek naponta.','Nyúltáp (pellet) kis mennyiségben, a csomagolás szerint.','Gyümölcs csak ritkán, jutalomként.','Friss víz mindig.'],
  freqAll:'A széna és a víz legyen mindig előtte. Friss zöldet naponta, tápot naponta egyszer, kimért adagban adj.',
  bad:['csokoládé','avokádó','hagyma, fokhagyma, póréhagyma','nyers burgonya','rebarbara','kenyér, keksz, péksütemény','tejtermék','cukros jutalomfalat']},
 tengerimalac:{base:['Széna korlátlanul.','C-vitaminban gazdag friss zöldség naponta (pl. paprika).','Tengerimalactáp kis mennyiségben, a csomagolás szerint.','Gyümölcs csak ritkán.','Friss víz mindig.'],
  freqAll:'A széna és a víz legyen mindig előtte. Friss zöldséget naponta, tápot naponta kimért adagban adj.',
  bad:['csokoládé','avokádó','hagyma, fokhagyma, póréhagyma','burgonya','rebarbara','tejtermék','hús','kenyér, keksz','cukros jutalomfalat']},
 horcsog:{base:['Jó minőségű hörcsögeleség, a csomagoláson megadott napi adagban.','Kevés friss zöldség hetente néhányszor.','Friss víz mindig.'],
  freqAll:'Naponta egyszer, este etesd, amikor felébred. Készletet gyűjt, ezért a romlandó maradékot rendszeresen szedd ki a fészkéből.',
  bad:['csokoládé','citrusfélék','hagyma, fokhagyma','nyers bab','nyers burgonya','keserűmandula','sós vagy cukros emberi étel','ragadós étel (beragadhat a pofazacskóba)']},
 /* útmutatók 1. kör: h = a lista címe, sw = tápváltás szövege; a számok forrása a projekt forrásjegyzékében és az app Források listájában */
 csincsilla:{h:'Az étrend alapja',base:['Alacsony kalciumtartalmú fűszéna (pl. réti széna) korlátlanul: ez az étrend alapja. Naponta cseréld, és szénatartóból kínáld.','Csincsillatáp (pellet): naponta kb. 1–2 evőkanál.','Friss, alacsony kalciumtartalmú zöld levél csak alkalmanként, kis mennyiségben.','Lucernaszéna csak ritkán és keveset: sok benne a kalcium.','Friss víz mindig, lehetőleg golyós itatóból; naponta cseréld.'],
  freqAll:'A széna és a víz legyen mindig előtte. A tápot naponta egyszer, kimért adagban add. Szürkületkor és hajnalban a legaktívabb, ilyenkor eszik a legszívesebben.',
  sw:'Új tápra lassan, több nap alatt térj át, az újat fokozatosan a régihez keverve.',
  bad:['magvak és diófélék (pl. napraforgó, földimogyoró)','gabonafélék','aszalt gyümölcs és zöldség','cukros jutalomfalat','emberi étel'],
  extra:'Jutalomnak egy vékony almaszelet vagy tiszta, szárított almafaág való: ez a fogai koptatásában is segít. Teljes értékű étrend mellett vitaminkiegészítő nem kell.'},
 goreny:{h:'Az étrend alapja',base:['Húsevő: kifejezetten görénynek készült száraztáp legyen az alap, magas fehérje- (kb. 30–40%) és zsírtartalommal.','A rostot nem tudja megemészteni: a táp rosttartalma 4% alatt legyen.','Jutalomnak kevés főtt hús való; a jutalom a napi kalória 5%-ánál ne legyen több.','Friss víz mindig, golyós itatóból vagy nehéz tálból; naponta cseréld.'],
  freqAll:'A száraztáp egész nap legyen előtte: naponta sokszor, keveset eszik. Ha hízásra hajlamos, mérd ki a napi adagot. Növendék, vemhes és idős görénynek külön összetételű táp is kapható.',
  sw:'Új tápra fokozatosan térj át, az újat a régihez keverve.',
  bad:['csokoládé (halálos lehet)','édesség, cukros étel','tejtermék','mazsola','gyümölcs és zöldség (nem tudja megemészteni)'],
  extra:'Teljes értékű görénytáp mellett vitamin és más kiegészítő nem kell. Emberi ételt csak állatorvosi egyeztetés után adj.'},
 hullamos:{h:'Az étrend alapja',base:PARROT_FOOD,freqAll:'Naponta adj friss eleséget és vizet; a romlandó maradékot még aznap vedd ki. A hullámos papagáj 12 óránál tovább ne maradjon eleség nélkül.',sw:BIRD_SW,bad:BIRD_BAD,extra:BIRD_EXTRA},
 nimfa:{h:'Az étrend alapja',base:PARROT_FOOD,freqAll:'Naponta adj friss eleséget és vizet; a romlandó maradékot még aznap vedd ki. Madárhomok (grit) nem szükséges.',sw:BIRD_SW,bad:BIRD_BAD,extra:BIRD_EXTRA},
 kanari:{h:'Az étrend alapja',base:['Magevő: jó minőségű kanárieleség vagy granulált táp (pellet) legyen az alap; a csak magból álló étrend hiányos.','Friss, megmosott zöldek naponta (pl. pitypang, tyúkhúr), mellé kevés zöldség és gyümölcs.','Fehérjeforrásnak tojásos lágyeleség.','Szépiacsont legyen mindig elérhető; madárhomok (grit) nem szükséges.','Friss víz mindig.'],
  freqAll:'Naponta adj friss eleséget és vizet. A kanári a testsúlyához képest sokat eszik (naponta akár a testsúlya 30%-át), ezért ne maradjon eleség nélkül.',sw:BIRD_SW,bad:BIRD_BAD,extra:BIRD_EXTRA},
 pinty:{h:'Az étrend alapja',base:['Granulált táp (pellet) vagy jó minőségű magkeverék az alap.','Mellé tojásos lágyeleség és friss, megmosott zöldek.','Madárhomokból (grit) csak keveset adj.','Kalciumforrás (pl. szépiacsont) és friss víz mindig legyen.'],
  freqAll:'Naponta adj friss eleséget és vizet; a romlandó maradékot még aznap vedd ki.',sw:BIRD_SW,bad:BIRD_BAD,extra:BIRD_EXTRA}};
/* becsült napi energiaigény: 70 × kg^0,75 (nyugalmi igény) × életszakasz-szorzó */
function kcalRange(p){
  const kg=+p.weight,st=stageOf(p);if(!kg||!st||(p.species!=='kutya'&&p.species!=='macska'))return null;
  const n=p.neutered==='igen',F=p.species==='kutya'
    ?{kolyok:ageM(p)<4?[2.7,3]:[2,2.5],novendek:[1.8,2],felnott:n?[1.4,1.6]:[1.6,1.8],idos:[1.2,1.4]}
    :{kolyok:[2,2.5],novendek:[1.6,2],felnott:n?[1,1.2]:[1.2,1.4],idos:[1.1,1.4]};
  const rer=70*Math.pow(kg,.75);return F[st].map(f=>Math.round(rer*f/10)*10)}
const HT={vacc:'Oltások',par:'Paraziták',w:'Súly',terra:'Terrárium',water:'Vízértékek',sym:'Tünetek',vit:'Vitaminok',vet:'Látogatások',rem:'Emlékeztetők'};
const VACC=new Set(['combo','rabies1','rabies2','rabiesY','vacc','vaccY']);
const PAR={kulso:'Külső paraziták (bolha, kullancs)',belso:'Belső paraziták (féreghajtás)'};
const PAR_SHORT={kulso:'Bolha és kullancs elleni kezelés',belso:'Féreghajtás'};
const SEV={enyhe:'enyhe',kozepes:'közepes',sulyos:'súlyos'};
const fmtKg=n=>String(Math.round(n*100)/100).replace('.',',');
const mapUrl=(q,c)=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q+' '+c);

/* tápok: csak ellenőrzötten létező, Magyarországon kapható márkák; k = közép, p = prémium (tájékoztató besorolás) */
/* ezeknél a fajoknál a táplista az életszakasztól függ; a többinél a terméktáblából jön */
const STAGED_FOOD=new Set(['kutya','macska','nyul','tengerimalac','horcsog']);
function foods(p){
  if(!STAGED_FOOD.has(p.species))return(prodOf(p)||{}).tap||[];
  const st=stageOf(p);if(!st)return[];
  const y=st==='kolyok'||st==='novendek',o=st==='idos',gen=b=>`${b}, ${y?'kölyök':o?'szenior':'felnőtt'} változat`,n=p.neutered==='igen';
  const fu=r=>{const f=FL.find(x=>r[0].startsWith(x[0])),a=f&&f[1][p.species];if(a)r.u=a[y?0:o?2:1];return r};
  if(p.species==='kutya'){
    const z=sizeOf(p),[rc,br]={kicsi:['Mini','S'],kozepes:['Medium','M'],nagy:['Maxi','L'],orias:['Giant','XL']}[z],en=y?'Puppy':o?'Senior':'Adult',sz=`, ${SIZE_HU[z==='orias'?'nagy':z]} változat`;
    return[[`Royal Canin ${rc} ${y?'Puppy':o&&z!=='orias'?'Ageing':'Adult'}`,'p'],[`Hill's Science Plan ${y?'Puppy':o?'Mature Adult':'Adult'}${sz}`,'p'],[o?gen('Purina Pro Plan'):`Purina Pro Plan ${en}${sz}`,'p'],[`Acana ${en}${sz}`,'p'],[`Eukanuba ${en}${sz}`,'p'],...(o?[]:[[gen('Carnilove'),'p'],[gen('Farmina N&D'),'p']]),
      [`Brit Premium by Nature ${y?'Junior '+br:o?'Senior '+(z==='kicsi'||z==='kozepes'?'S+M':'L+XL'):'Adult '+br}`,'k'],[gen('Josera'),'k'],[gen('Happy Dog'),'k'],[gen('bosch'),'k'],[`Purina Dog Chow ${en}`,'k']].map(fu)}
  if(p.species==='macska')
    return[[y?'Royal Canin Kitten':o?'Royal Canin Ageing 12+ vagy Sterilised 7+':n?'Royal Canin Sterilised':'Royal Canin Indoor vagy Fit','p'],[`Hill's Science Plan ${y?'Kitten':o?'Mature Adult 7+':n?'Sterilised Cat':'Adult'}`,'p'],[`Purina Pro Plan ${y?'Kitten':o?'Senior':n?'Sterilised':'Adult'}`,'p'],[`Applaws ${y?'Kitten':o?'Senior':'Adult'}`,'p'],...(o?[]:[[gen('Carnilove'),'p'],[gen('Farmina N&D'),'p']]),
      [`Brit Premium by Nature Cat ${y?'Kitten':o?'Senior':n?'Sterilized':'Adult'}`,'k'],[gen('Josera'),'k'],[gen('Happy Cat'),'k'],[gen('Animonda'),'k'],[`Perfect Fit ${y?'Junior':o?'Senior 7+':n?'Sterile':'Adult'}`,'k']].map(fu);
  const hay=['Széna: JR Farm, Vitakraft Vita Verde vagy Bunny','k'];
  return({nyul:[[`Versele-Laga Cuni ${y?'Junior':'Adult'} Complete`,'p'],['Beaphar Care+ nyúltáp','p'],['Bunny nyúltáp','p'],['Vitakraft Menu Vital nyúltáp','k'],['JR Farm nyúltáp','k'],hay],
    tengerimalac:[['Versele-Laga Cavia Complete','p'],['Beaphar Care+ tengerimalactáp','p'],['Bunny tengerimalactáp','p'],['Vitakraft Menu Vital tengerimalactáp','k'],['JR Farm tengerimalactáp','k'],hay],
    horcsog:[['Versele-Laga Hamster Complete','p'],['Beaphar Care+ hörcsögtáp','p'],['Bunny hörcsögtáp','p'],['Vitakraft Menu Vital hörcsögeleség','k'],['JR Farm hörcsögeleség','k']]})[p.species]||[]}
const PCAT={tap:'Táp',alom:'Alom és higiénia',felsz:'Felszerelés',jatek:'Játék'};
const SMALL_EQ=[['Trixie','házikó, alagút, itató, szénatartó','k'],['Kerbl','kifutó, ketrec','k'],['Ferplast','nagy alapterületű ketrec, kifutó','p'],['Savic','ketrec, alomtálca','p']],SMALL_BED=[['Chipsi','faforgács, fagranulátum alom','k'],["Cat's Best",'Universal növényi alom kisállatoknak','p']];
const PROD={
 kutya:{alom:[['Trixie','kutyapelenka, ürülékgyűjtő zacskó','k'],['Savic','Puppy Trainer pelenkatartó kölyköknek','p']],
  felsz:[['Trixie','póráz, tál, fekhely, hordozó','k'],['Ferplast','hordozó, hám, fekhely','k'],['Flexi','automata póráz','k'],['Julius-K9','hám, póráz, magyar márka','p'],['Hunter','nyakörv, póráz, fekhely','p'],['Ruffwear','túrahám, kutyakabát','p'],['FURminator','vedlés elleni kefe','p']],
  jatek:[['Trixie','labda, kötél, szimatszőnyeg, logikai játék','k'],['Nobby','plüssjáték, rágójáték','k'],['KONG','tölthető gumijáték','p'],['Chuckit!','labda és labdadobó','p']]},
 macska:{alom:[['Catsan','ásványi alom','k'],["Biokat's",'csomósodó alom','k'],["Cat's Best",'növényi rostból készült, csomósodó alom','p']],
  felsz:[['Trixie','kaparófa, hordozó, alomtálca','k'],['Ferplast','hordozó, alomtálca','k'],['Kerbl','kaparófa, fekhely','k'],['Catit','itatókút, etetőrendszer','p'],['Petkit','okos itatókút, okos alomtálca','p'],['FURminator','vedlés elleni kefe','p']],
  jatek:[['Trixie','horgászbot-játék, labda, alagút','k'],['Nobby','játékegér, plüssjáték','k'],['KONG','macskamentás rúgópárna','p'],['Catit','játékpálya, etetőlabirintus','p']]},
 nyul:{alom:SMALL_BED,felsz:SMALL_EQ,jatek:[['Trixie','fűalagút, fűlabda, fa rágójáték','k'],['JR Farm','rágnivaló és jutalomfalat','k']]},
 tengerimalac:{alom:SMALL_BED,felsz:SMALL_EQ,jatek:[['Trixie','fűház, alagút','k'],['JR Farm','rágnivaló és jutalomfalat','k']]},
 horcsog:{alom:SMALL_BED,felsz:[['Trixie','futókerék, házikó, homokfürdő','k'],['Ferplast','ketrec','p'],['Savic','ketrec','p']],jatek:[['Trixie','fa játszótér, alagút','k'],['JR Farm','rágnivaló','k']]}};
const BIRD_ALOM=[['Vitakraft','madárhomok','k'],['Versele-Laga','kagylóhomok','k'],['Trixie','homokpapír, fürdőház','k']],BIRD_EQ=[['Ferplast','kalitka','p'],['Savic','kalitka','p'],['Kerbl','kalitka, röpde','k'],['Trixie','ülőrúd, etető, itató, hordozó','k']],BIRD_TOY=[['Trixie','hinta, létra, rágójáték','k'],['Kerbl','madárjáték','k']];
const birdProd=(a,b,c)=>({tap:[[`Versele-Laga Prestige ${a}`,'k'],['Versele-Laga NutriBird granulált táp','p'],[`Beaphar XtraVital ${b}`,'p'],[`Vitakraft Menü ${c||a}`,'k'],['Vitakraft Kräcker rúd','k']],alom:BIRD_ALOM,felsz:BIRD_EQ,jatek:BIRD_TOY});
Object.assign(PROD,{
 csincsilla:{tap:[['Versele-Laga csincsillatáp (Nature vagy Complete)','p'],['Beaphar Care+ csincsillatáp','p'],['Bunny csincsillatáp','p'],['JR Farm csincsilla pellet','k'],['Széna: JR Farm, Vitakraft Vita Verde vagy Bunny','k']],
  alom:[["Cat's Best",'Universal növényi alom kisállatoknak','p'],['JR Farm','csincsillahomok a homokfürdőhöz','k'],['Versele-Laga','fürdőhomok csincsillának','k']],
  felsz:[['Ferplast','többszintes ketrec','p'],['Savic','ketrec','p'],['Trixie','házikó, futókerék, itató','k'],['Kerbl','ketrec, kifutó','k']],jatek:[['Trixie','fa rágójáték, alagút','k'],['JR Farm','rágnivaló','k']]},
 goreny:{tap:[['Versele-Laga Ferret Complete','p'],['Brit Animals Ferret','k']],
  alom:[["Cat's Best",'Universal nem csomósodó növényi alom','p'],['Chipsi','kukoricapellet alom','k']],
  felsz:[['Ferplast','görényketrec, hordozó','p'],['Savic','ketrec, saroktálca','p'],['Trixie','függőágy, hám és póráz, hordozó','k'],['Kerbl','ketrec','k']],jatek:[['Trixie','játszóalagút, függőágy','k']]},
 hullamos:birdProd('hullámospapagáj-eleség','hullámospapagáj-eleség'),nimfa:birdProd('nimfapapagáj-eleség','nagypapagáj-eleség','nimfapapagáj-eleség'),
 kanari:birdProd('kanárieleség','kanárieleség'),pinty:birdProd('díszpintyeleség','egzótaeleség','egzótaeleség')});
/* csoportszintű készletek azoknak a fajoknak, amelyeknek nincs saját terméklistájuk: márka + terméktípus */
const T_SUP=[['Arcadia','EarthPro kalcium- és vitaminkészítmények','p'],['Exo Terra','kalcium- és multivitaminpor','p'],['Zoo Med','kalcium- és vitaminpor','p'],['JBL','kalcium- és vitaminkészítmény terráriumi állatoknak','k'],['Trixie','kalciumpor','k']],
 T_SUB=[['Exo Terra','terráriumi aljzat (homok, kókuszrost, kéreg)','p'],['Zoo Med','terráriumi aljzat','p'],['Trixie','terráriumi aljzat','k'],['JBL','terráriumi aljzat','k']],
 T_EQ=[['Exo Terra','terrárium, hőlámpa, UVB-fényforrás, hőmérő','p'],['Arcadia','UVB-fénycső és -lámpa','p'],['Zoo Med','hőlámpa, UVB-fényforrás, termosztát','p'],['Trixie','terrárium, fűtőlap, hő- és páramérő','k'],['JBL','UV- és melegítőlámpa','k'],['sera','terráriumtechnika','k']],
 T_DEC=[['Exo Terra','búvóhely, mászóág, műnövény, itató','p'],['Zoo Med','búvóhely, itató','p'],['Trixie','búvóhely, műszikla, műnövény','k']],
 A_WAT=[['Tetra','vízelőkészítő, vízteszt','k'],['JBL','vízteszt, vízelőkészítő','k'],['sera','vízelőkészítő, vízteszt','k']],
 A_EQ=[['JUWEL','akváriumszett','p'],['EHEIM','szűrő, fűtő, akvárium','p'],['JBL','szűrő, világítás','p'],['AQUAEL','akvárium, szűrő, fűtő, világítás','k'],['Tetra','kezdő akváriumszett','k']],
 A_DEC=[['JUWEL','háttér, dekoráció','p'],['Tetra','műnövény','k'],['JBL','aljzat, növénytáp','k']];
const GPROD={
 gyik:{tap:T_SUP,alom:T_SUB,felsz:T_EQ,jatek:T_DEC},
 kigyo:{tap:[],alom:T_SUB,felsz:[['Exo Terra','terrárium, hőlámpa, hőmérő','p'],['Zoo Med','fűtőlap, termosztát','p'],['Trixie','terrárium, fűtőlap, hő- és páramérő','k']],jatek:T_DEC},
 teknos:{tap:[['Zoo Med','teknőstáp','p'],['JBL','PROTERRA eleség szárazföldi teknősöknek','k'],['sera','teknőseleség','k'],['Trixie','kalciumpor','k']],alom:T_SUB,felsz:T_EQ,jatek:T_DEC},
 viziteknos:{tap:[['Zoo Med','vízi teknőstáp','p'],['Tetra','ReptoMin teknőseleség','k'],['sera','teknőseleség','k'],['JBL','teknőseleség','k']],alom:[['sera','reptil aquatan vízelőkészítő','k'],['JBL','vízteszt, vízelőkészítő','k'],['Tetra','vízelőkészítő','k']],
  felsz:[['EHEIM','külső és belső szűrő','p'],['Exo Terra','UVB- és melegítőlámpa','p'],['Arcadia','UVB-fényforrás','p'],['JUWEL','akvárium','p'],['AQUAEL','szűrő, fűtő','k']],jatek:[['Exo Terra','napozósziget, búvóhely','p'],['Zoo Med','úszó napozóstég','p'],['Trixie','teknőssziget','k']]},
 keteltu:{tap:T_SUP,alom:T_SUB,felsz:[['Exo Terra','terrárium, párásító, hő- és páramérő','p'],['Zoo Med','hő- és páramérő, világítás','p'],['Trixie','terrárium, permetező, fűtőlap','k']],jatek:T_DEC},
 vizi:{tap:[['JBL','eleség vízi kétéltűeknek','k'],['sera','süllyedő eleség','k'],['Tetra','süllyedő eleség (tabletta)','k']],alom:A_WAT,felsz:A_EQ,jatek:A_DEC},
 edesvizi:{tap:[['Tetra','lemezes haleleség, granulált haleleség','k'],['sera','haleleség','k'],['JBL','haleleség','k']],alom:A_WAT,felsz:A_EQ,jatek:A_DEC},
 tengeri:{tap:[['sera','tengeri haleleség','k'],['JBL','tengeri haleleség','k']],alom:[['Tropic Marin','tengeri só, vízkezelők','p'],['Red Sea','tengeri só, vízteszt','p'],['JBL','vízteszt','k']],
  felsz:[['Red Sea','tengeri akváriumrendszer','p'],['EHEIM','szűrő, áramoltató','p'],['JUWEL','akvárium','p'],['AQUAEL','fűtő, világítás','k']],jatek:[]},
 gerinctelen:{tap:[],alom:[['Exo Terra','terráriumi aljzat (kókuszrost, humusz)','p'],['Zoo Med','terráriumi aljzat','p'],['Trixie','terráriumi aljzat','k']],felsz:[['Exo Terra','kis terrárium, faunárium, hő- és páramérő','p'],['Trixie','terrárium, fűtőlap, permetező','k']],jatek:[['Exo Terra','búvóhely, műnövény','p'],['Trixie','búvóhely, parafakéreg','k']]}};
const AQUA=new Set(['axolotl','torpekarmosbeka','bordasgote','tuzhasugote']),WTURTLE=new Set(['mocsariteknos','diszteknos']);
const kitOf=p=>{const k=p.species,tl=tileOf(p);if(INVS.has(k))return null;return k==='tengeri'?'tengeri':tl==='hal'?'edesvizi':AQUA.has(k)?'vizi':WTURTLE.has(k)?'viziteknos':['gyik','kigyo','teknos','keteltu','gerinctelen'].includes(tl)?tl:null};
const prodOf=p=>PROD[p.species]||GPROD[kitOf(p)]||null;
/* a kategóriák neve a tartás módjához igazodik */
const pcat=p=>{const k=kitOf(p);return['edesvizi','vizi','viziteknos'].includes(k)?{tap:'Eleség',alom:'Vízkezelés és teszt',felsz:'Akvárium és technika',jatek:'Berendezés'}
  :k==='tengeri'?{tap:'Eleség',alom:'Só és vízkezelés',felsz:'Akvárium és technika',jatek:'Berendezés'}:k?{tap:'Eleség és kiegészítők',alom:'Aljzat',felsz:'Terrárium és technika',jatek:'Berendezés'}
  :grp(p)==='madar'?{tap:'Eleség',alom:'Higiénia',felsz:'Kalitka és felszerelés',jatek:'Játék'}:PCAT};
const PEMPTY={kigyo:'A kígyó előre leölt, fagyasztott zsákmányállatot eszik: ezt szaküzletben kapod, márkás táp nincs hozzá.',gerinctelen:'Ezek az állatok élő eleséget vagy friss növényt esznek: márkás táp nincs hozzájuk.'};
/* ---------- márkák oldalai ----------
   A márka saját magyar oldala; ha nincs, magyar webshop márkaoldala vagy márkakeresése; ha az sincs, a márka saját oldala.
   Minden cím egyenként ellenőrizve (2026-10-10). A márkanév ezt a címet nyitja meg, ha a márkának nincs az adott állathoz tartozó oldala (lásd PL).
   Ha egy márkának nincs itt címe, webes keresés nyílik a nevére. */
const BRAND={'Royal Canin':'https://www.royalcanin.com/hu',"Hill's":'https://www.hillspet.co.hu/',Purina:'https://www.purina.hu/',Acana:'https://www.petissimo.hu/kutyaknak/szarazeledelek/acana',Eukanuba:'https://www.zooplus.hu/shop/top_markak/eukanuba',Carnilove:'https://www.petissimo.hu/kutyaknak/szarazeledelek/carnilove',
 Farmina:'https://www.farmina.com/hu',Brit:'https://www.zooplus.hu/shop/top_markak/brit',Josera:'https://shop.josera.com/hu-hu','Happy Dog':'https://happydog.hu/','Happy Cat':'https://happycat.hu/',bosch:'https://www.zooplus.hu/shop/top_markak/bosch',
 Applaws:'https://www.zooplus.hu/search/results?q=applaws%20sz%C3%A1raz%20macskat%C3%A1p',Animonda:'https://www.zooplus.hu/shop/top_markak/animonda','Perfect Fit':'https://www.petissimo.hu/macskaknak/szarazeledelek/perfect-fit','Versele-Laga':'https://www.versele.com/hu/hu',Beaphar:'https://www.zooplus.hu/search/results?q=beaphar',
 Bunny:'https://www.zooplus.hu/search/results?q=bunny%20nature',Vitakraft:'https://www.vitakraft.com/hu/hu/','JR Farm':'https://www.zooplus.hu/search/results?q=jr%20farm',Trixie:'https://www.zooplus.hu/shop/top_markak/trixie_markak',Kerbl:'https://www.zooplus.hu/search/results?q=kerbl',
 Ferplast:'https://www.zooplus.hu/shop/top_markak/ferplast',Savic:'https://www.zooplus.hu/search/results?q=savic',Chipsi:'https://www.zooplus.hu/search/results?q=chipsi',"Cat's Best":'https://www.zooplus.hu/search/results?q=cat\'s%20best',Flexi:'https://www.petissimo.hu/kutyaknak/nyakorv-ham-poraz/flexi-poraz',
 'Julius-K9':'https://julius-k9.com/hu/',Hunter:'https://www.zooplus.hu/shop/top_markak/hunter',Ruffwear:'https://www.zooplus.hu/search/results?q=ruffwear',FURminator:'https://www.zooplus.hu/shop/top_markak/furminator',Nobby:'https://www.nobby.de/',KONG:'https://www.zooplus.hu/shop/top_markak/kong',
 'Chuckit!':'https://www.zooplus.hu/search/results?q=chuckit',Catsan:'https://www.zooplus.hu/search/results?q=catsan',Catit:'https://www.zooplus.hu/shop/top_markak/catit',Petkit:'https://www.zooplus.hu/search/results?q=petkit','Exo Terra':'https://okosgazdi.hu/termekek/exo-terra','Zoo Med':'https://tmreptiles.eu/zoomed',
 Arcadia:'https://tmreptiles.eu/arcadia',JBL:'https://okosgazdi.hu/termekek/jbl',sera:'https://okosgazdi.hu/termekek/sera',Tetra:'https://www.tetra.net/hu-hu',EHEIM:'https://eheim.com/',JUWEL:'https://www.juwel-aquarium.de/en',AQUAEL:'https://okosgazdi.hu/kereses?query=aquael','Tropic Marin':'https://www.tropic-marin.com/',
 'Red Sea':'https://redseafish.com/',"Biokat's":'https://www.zooplus.hu/search/results?q=biokat\'s'};
/* ---------- terméklinkek ----------
   Egy ajánlás tételére koppintva a termék vagy a termékkategória oldala nyílik meg (ellenőrizve: 2026-10-10).
   Sorrend: a márka saját magyar oldala; ha nincs, magyar webshop, ahol a termék megvan (zooplus, Petissimo, Okosgazdi, TM-Reptiles, Petguru);
   ha ott sincs ellenőrizhetően, a márka saját (idegen nyelvű) kategóriaoldala.
   PL[márka] = {kulcs: cím}. Kulcs: 'tétel', 'tétel@faj' vagy 'tétel@csoport'; '@faj' / '@csoport' a márka adott állathoz tartozó oldala.
   Amihez nincs itt cím, az sima szöveg marad, a márkanév pedig a BRAND szerinti oldalt nyitja. Hirdetési vagy partnerlink ide kerülhet. */
const TM='https://tmreptiles.eu/',ZS='https://www.zooplus.hu/search/results?q=',ZT='https://www.zooplus.hu/shop/top_markak/trixie_markak',ZP='https://www.zooplus.hu/',PS='https://www.petissimo.hu/kereses?search_keywords=',PT='https://www.petissimo.hu/',OS='https://okosgazdi.hu/kereses?query=',OG='https://okosgazdi.hu/',TX='https://trixie.shop/collections/',VL='https://www.versele.com/hu/hu/',ET='https://exo-terra.com/products/',ZM='https://zoomed.com/',JB='https://www.jbl.de/en/',SE='https://www.sera.de/de/',TE='https://www.tetra.net/hu-hu/termekek/',VK='https://www.vitakraft.com/hu/hu/termekek',JR='https://www.jr-farm.de/kleintier/',BP='https://www.beaphar.com/p/';
const PL={
 Trixie:{'@terra':OS+'trixie%20reptiland','@viziteknos':OS+'trixie%20reptiland','ürülékgyűjtő zacskó':TX+'hundekotbeutel','póráz':ZT+'/kutya_nyakorv_poraz','tál':ZT+'/kutya_eteto_itato',fekhely:ZT+'/kutyafekhely','hordozó@kutya':ZT+'/kutya_szallitas','hordozó@macska':ZT+'/macska_szallitas','hordozó@kisemlos':TX+'transportboxen-kleintier','hordozó@madar':TX+'transport-vogel','labda@kutya':ZT+'/kutyajatek','labda@macska':ZT+'/macskajatek','kötél':ZT+'/kutyajatek','logikai játék':ZT+'/kutyajatek','kaparófa':ZT+'/macskabutorok_kaparofak','alomtálca':ZT+'/macska_toalettek','horgászbot-játék':ZT+'/macskajatek','alagút@macska':ZT+'/macskajatek','alagút@kisemlos':ZT+'/ketrec_tartozekok_kiegeszitok','játszóalagút':ZT+'/ketrec_tartozekok_kiegeszitok','fűalagút':TX+'kleintierspielzeug','fűlabda':TX+'kleintierspielzeug','fa játszótér':TX+'kleintierspielzeug','házikó':TX+'kleintierhaeuser','fűház':TX+'kleintierhaeuser','itató@kisemlos':ZT+'/ketrec_tartozekok_kiegeszitok','szénatartó':ZT+'/ketrec_tartozekok_kiegeszitok','fa rágójáték':TX+'nagerspielzeug','futókerék':ZT+'/ketrec_tartozekok_kiegeszitok','homokfürdő':'https://trixie.shop/products/sandbad-1','hám és póráz':TX+'kleintiergeschirre','fürdőház':TX+'badehaeuser-vogel','ülőrúd':ZS+'trixie%20%C3%BCl%C5%91r%C3%BAd','etető':TX+'naepfe-tranken-vogel','itató@madar':TX+'naepfe-tranken-vogel',hinta:TX+'vogelschaukeln','létra':TX+'vogelleitern','rágójáték':TX+'vogelspielzeug',kalciumpor:TX+'futter-mineralstoffe-reptilien','terráriumi aljzat':OS+'trixie%20reptiland','fűtőlap':OS+'trixie%20reptiland','hő- és páramérő':OS+'trixie%20reptiland','permetező':TX+'klima-terrarium','búvóhely':TX+'dekoration-hoehlen-terrarium','műszikla':TX+'dekoration-hoehlen-terrarium',kutyapelenka:PS+'trixie+kutyapelenka','függőágy':ZT+'/ketrec_tartozekok_kiegeszitok'},
 Savic:{'Puppy Trainer pelenkatartó kölyköknek':ZS+'savic%20puppy%20trainer',ketrec:ZS+'savic%20kis%C3%A1llat%20ketrec','alomtálca':'https://www.savic.be/products/small-animals','saroktálca':'https://www.savic.be/products/small-animals',kalitka:'https://www.savic.be/products/birds'},
 Ferplast:{'hordozó@kutya':ZS+'ferplast%20sz%C3%A1ll%C3%ADt%C3%B3box','hám':ZS+'ferplast%20kutyah%C3%A1m',fekhely:ZS+'ferplast%20kutyafekhely','hordozó@macska':ZS+'ferplast%20sz%C3%A1ll%C3%ADt%C3%B3box','alomtálca':PS+'ferplast+macska+wc','nagy alapterületű ketrec':PS+'ferplast+ketrec',ketrec:PS+'ferplast+ketrec','többszintes ketrec':ZP+'shop/top_markak/ferplast','görényketrec':ZP+'shop/top_markak/ferplast',kalitka:'https://www.ferplast.com/collections/bird-supplies','kifutó':ZS+'ferplast%20kifut%C3%B3'},
 Kerbl:{'kaparófa':ZS+'kerbl%20kapar%C3%B3fa',fekhely:'https://www.kerbl.com/de/produkte/heimtier-11490/katzenbedarf-11540/schlafplaetze-11545','kifutó':ZS+'kerbl%20kifut%C3%B3',ketrec:ZS+'kerbl%20kifut%C3%B3'},
 Flexi:{'automata póráz':PT+'kutyaknak/nyakorv-ham-poraz/flexi-poraz'},
 'Julius-K9':{'hám':'https://julius-k9.com/hu/julius-k9-idc-powerham/','póráz':'https://julius-k9.com/hu/fogos-gumis-ket-karabineres-milyen-porazt-valasszunk/'},
 Ruffwear:{'túrahám':ZS+'ruffwear','kutyakabát':'https://ruffwear.com/collections/dog-apparel'},
 Nobby:{'plüssjáték@kutya':'https://www.nobby.de/hund/beschaeftigung/pluesch/','rágójáték':'https://www.nobby.de/hund/beschaeftigung/vollgummi/','játékegér':'https://www.nobby.de/katze/beschaeftigung/spielmaeuse/','plüssjáték@macska':'https://www.nobby.de/katze/beschaeftigung/pluesch/'},
 KONG:{'tölthető gumijáték':PT+'kutyaknak/jatekok/kong','macskamentás rúgópárna':ZS+'kong%20kickeroo'},
 Catsan:{'ásványi alom':ZS+'catsan'},
 "Cat's Best":{'csomósodó alom':ZP+'shop/macska/macskaalom/cats_best/macskaalom/241249','Universal növényi alom kisállatoknak':ZP+'shop/macska/macskaalom/cats_best/macskaalom/244474','Universal nem csomósodó növényi alom':ZP+'shop/macska/macskaalom/cats_best/macskaalom/244474'},
 Catit:{'itatókút':ZS+'catit%20itat%C3%B3k%C3%BAt','etetőrendszer':ZP+'shop/top_markak/catit','játékpálya':ZS+'catit%20senses','etetőlabirintus':ZS+'catit%20senses'},
 Petkit:{'okos itatókút':ZS+'petkit%20itat%C3%B3k%C3%BAt','okos alomtálca':ZS+'petkit%20macska%20wc'},
 Chipsi:{'faforgács':ZP+'shop/kisallat/szena_alom/faalapu/chipsi/244509','fagranulátum alom':ZP+'shop/kisallat/szena_alom/faalapu/chipsi/244508','kukoricapellet alom':ZP+'shop/kisallat/szena_alom/kukorica/244516'},
 'JR Farm':{'rágnivaló és jutalomfalat':ZS+'jr%20farm','rágnivaló':ZS+'jr%20farm','csincsillahomok a homokfürdőhöz':ZP+'shop/kisallat/apolas_kiegeszitok/furdohomok_furdo_kucko/244482'},
 'Versele-Laga':{'@kisemlos':VL+'az-%C3%B6n-%C3%A1llat%C3%A1nak/kiseml%C5%91s%C3%B6k','@madar':VL+'az-%C3%B6n-%C3%A1llat%C3%A1nak/ketrecben-%C3%A9s-mad%C3%A1rh%C3%A1zban-tartott-madarak','fürdőhomok csincsillának':'https://www.versele.com/en/de/verselelaga/products/verselelaga-chinchillabathingsand'},
 Vitakraft:{'@kisemlos':VK+'?minden-allat=ragcsalo','@madar':VK+'?minden-allat=madarak'},
 'Exo Terra':{'hálós terrárium':ET+'terrariums/screen-terrariums/','esőztető':TM+'kereses?search=monsoon&description=true','kalcium- és multivitaminpor':TM+'kereses?search=exo%20terra%20calcium&description=true','terráriumi aljzat':TM+'terrarium-felszerelesek/terrarium-aljzatok-keltetokozegek','terrárium':ET+'terrariums/','kis terrárium':ET+'terrariums/','faunárium':ET+'terrariums/','hőlámpa':ET+'heating/','UVB-fényforrás':OS+'exo%20terra%20uvb','UVB- és melegítőlámpa':OS+'exo%20terra%20uvb','hőmérő':OS+'exo%20terra%20h%C5%91m%C3%A9r%C5%91','hő- és páramérő':OS+'exo%20terra%20h%C5%91m%C3%A9r%C5%91','búvóhely':ET+'decoration/hides/','mászóág':ET+'decoration/vines/','műnövény':OS+'exo%20terra%20m%C5%B1n%C3%B6v%C3%A9ny','itató':OS+'exo%20terra%20itat%C3%B3','párásító':ET+'hydration/humidity/','napozósziget':ET+'decoration/hides/turtle-bank-medium/'},
 'Zoo Med':{'hálós terrárium':TM+'kereses?search=reptibreeze&description=true','csepegtető':TM+'kereses?search=dripper&description=true','kalcium- és vitaminpor':TM+'kereses?search=zoomed%20calcium&description=true','terráriumi aljzat':TM+'terrarium-felszerelesek/terrarium-aljzatok-keltetokozegek','hőlámpa':TM+'kereses?search=zoomed%20f%C5%B1t%C5%91&description=true','fűtőlap':TM+'kereses?search=zoomed%20f%C5%B1t%C5%91&description=true','termosztát':TM+'kereses?search=zoomed%20f%C5%B1t%C5%91&description=true','hő- és páramérő':TM+'zoomed','UVB-fényforrás':TM+'kereses?search=reptisun&description=true','világítás':TM+'kereses?search=reptisun&description=true','búvóhely':ZM+'category/terrarium-products/terrarium-accessories/','itató':ZM+'category/terrarium-products/food-dishes/','teknőstáp':ZM+'natural-grassland-tortoise-food/','vízi teknőstáp':ZM+'aquatic-turtle-food-growth-formula/','úszó napozóstég':TM+'kereses?search=zoomed%20tekn%C5%91s&description=true'},
 JBL:{'kalcium- és vitaminkészítmény terráriumi állatoknak':JB+'essentials-terrarium-feeding/section/163/feeding','UV- és melegítőlámpa':JB+'essential-terrarium-lighting/section/152/the-lighting','PROTERRA eleség szárazföldi teknősöknek':JB+'proterra/proterra-natural-variety','teknőseleség':JB+'themeworld-terrarium-water-turtle-feeding/section/192/feeding-water-turtles','vízteszt':JB+'theme-world/essential_section/132/jbl-themeworld-for-your-hobby','vízelőkészítő':JB+'essentials-aquarium-water-treatment/section/66/water-treatment','szűrő':JB+'theme-world/essential_section/40/jbl-themeworld-for-your-hobby','világítás':JB+'essentials-aquarium-light/section/49/light',aljzat:JB+'essentials-aquarium-substrate/section/57/substrate'},
 Arcadia:{'EarthMix Arid talajkeverék':TM+'kereses?search=earthmix%20arid&description=true','UVB-fénycső és -lámpa':TM+'arcadia','UVB-fényforrás':TM+'arcadia','EarthPro kalcium- és vitaminkészítmények':TM+'kereses?search=earthpro&description=true'},
 sera:{'terráriumtechnika':SE+'terrarium/Produkte/terrarium-technik/','teknőseleség@teknos':OS+'sera%20tekn%C5%91s','teknőseleség@viziteknos':OS+'sera%20tekn%C5%91s','reptil aquatan vízelőkészítő':SE+'produkt/terrarium/sera-reptil-aquatan/','süllyedő eleség':SE+'suesswasseraquarium/Produkte/suesswasserfische-fuettern/wels-und-schmerlenfutter/','vízelőkészítő':OS+'sera%20aquatan','vízteszt':OS+'sera%20teszt','haleleség':OS+'sera%20vipan','tengeri haleleség':SE+'meerwasseraquarium/Produkte/meerwasserfische-fuettern/'},
 Tetra:{'ReptoMin teknőseleség':TE+'tetra-reptomin-sticks-1','vízelőkészítő':TE+'taplalas-es-gondozas/akvarium/gondozas/vizkezeles','süllyedő eleség':TE+'tetra-tabimin-1','vízteszt':TE+'taplalas-es-gondozas/akvarium/gondozas/vizteszt','kezdő akváriumszett':TE+'akvariumok-es-technika/akvarium/akvariumok-es-dekoraciok/akvariumkeszletek','műnövény':TE+'akvariumok-es-technika/akvarium/akvariumok-es-dekoraciok/dekoracio','lemezes haleleség':TE+'tetramin-flakes','granulált haleleség':TE+'tetramin-granules-1'},
 EHEIM:{'fűtő':'https://eheim.com/en_GB/aquatics/technology/aquarium-heaters/','akvárium':'https://eheim.com/en_GB/aquatics/aquariums/','áramoltató':'https://eheim.com/en_GB/aquatics/technology/streaming-pumps/'},
 JUWEL:{'akvárium':'https://www.juwel-aquarium.de/en/aquariums','akváriumszett':'https://www.juwel-aquarium.de/en/aquariums','háttér':'https://www.juwel-aquarium.de/en/equipment/decoration/backgrounds','dekoráció':'https://www.juwel-aquarium.de/en/equipment/decoration'},
 AQUAEL:{'szűrő':OS+'aquael','fűtő':'https://www.aquael.com/products/aquaristics/heaters/','akvárium':'https://www.aquael.com/products/aquaristics/aquarium-sets/','világítás':'https://www.aquael.com/products/aquaristics/aquarium-lighting/'},
 'Tropic Marin':{'tengeri só':'https://www.tropic-marin.com/meersalz'},
 'Red Sea':{'tengeri só':'https://g1.redseafish.com/red-sea-salts/','vízteszt':'https://g1.redseafish.com/reef-care-program/tank-maturation/marine-care-multi-test-kit-maturation/','tengeri akváriumrendszer':'https://redseafish.com/aquarium-systems/reefer-g3'},
 Hunter:{'nyakörv':ZS+'hunter%20nyak%C3%B6rv','póráz':ZS+'hunter%20p%C3%B3r%C3%A1z',fekhely:ZS+'hunter%20kutyafekhely'},
 FURminator:{'vedlés elleni kefe':ZP+'shop/top_markak/furminator'},
 'Chuckit!':{'labda és labdadobó':ZS+'chuckit'},
 "Biokat's":{'csomósodó alom':ZS+'biokat\'s'}};
/* egész soros ajánlások (konkrét termék vagy termékcsalád): terméknév → cím */
const ROWL={'Arcadia EarthPro gekkótáp (gyümölcsös táppor)':TM+'kereses?search=gekk%C3%B3t%C3%A1p&description=true',
 'Versele-Laga Cuni Junior Complete':VL+'complete/term%C3%A9kek/complete-cunijunior',
 'Versele-Laga Cuni Adult Complete':VL+'complete/term%C3%A9kek/complete-cuniadult',
 'Versele-Laga Cavia Complete':VL+'complete/term%C3%A9kek/complete-cavia',
 'Versele-Laga Hamster Complete':VL+'complete/term%C3%A9kek/complete-hamstergerbil',
 'Versele-Laga csincsillatáp (Nature vagy Complete)':VL+'complete/term%C3%A9kek/complete-chinchilladegu',
 'Versele-Laga Ferret Complete':VL+'complete/term%C3%A9kek/complete-ferret',
 'Versele-Laga Prestige hullámospapagáj-eleség':VL+'prestige/term%C3%A9kek/prestige-budgies',
 'Versele-Laga Prestige nimfapapagáj-eleség':VL+'prestige/term%C3%A9kek',
 'Versele-Laga Prestige kanárieleség':VL+'prestige/term%C3%A9kek/prestige-canaries',
 'Versele-Laga Prestige díszpintyeleség':VL+'prestige/term%C3%A9kek/prestige-tropicalfinches',
 'Versele-Laga NutriBird granulált táp':VL+'nutribird/term%C3%A9kek',
 'Beaphar Care+ nyúltáp':ZS+'beaphar%20care%2B',
 'Beaphar Care+ tengerimalactáp':ZS+'beaphar%20care%2B',
 'Beaphar Care+ hörcsögtáp':BP+'care-plus',
 'Beaphar Care+ csincsillatáp':BP+'care-plus',
 'Beaphar XtraVital hullámospapagáj-eleség':BP+'xtravital-all-in-one-bird-food-blends',
 'Beaphar XtraVital nagypapagáj-eleség':BP+'xtravital-all-in-one-bird-food-blends',
 'Beaphar XtraVital kanárieleség':BP+'xtravital-all-in-one-bird-food-blends',
 'Beaphar XtraVital egzótaeleség':BP+'xtravital-all-in-one-bird-food-blends',
 'Bunny nyúltáp':ZS+'bunny%20nature',
 'Bunny tengerimalactáp':ZS+'bunny%20nature',
 'Bunny hörcsögtáp':'https://bunny-nature.de/produkte',
 'Bunny csincsillatáp':ZS+'bunny%20nature',
 'Vitakraft Menu Vital nyúltáp':VK+'?minden-allat=ragcsalo',
 'Vitakraft Menu Vital tengerimalactáp':VK+'?minden-allat=ragcsalo',
 'Vitakraft Menu Vital hörcsögeleség':VK+'?minden-allat=ragcsalo',
 'Vitakraft Menü hullámospapagáj-eleség':VK+'/menu-pearl',
 'Vitakraft Menü nimfapapagáj-eleség':VK+'/menu-pearl',
 'Vitakraft Menü kanárieleség':VK+'/menu-pearl',
 'Vitakraft Menü egzótaeleség':VK+'/menu-pearl',
 'Vitakraft Kräcker rúd':VK+'/kraecker',
 'JR Farm nyúltáp':ZS+'jr%20farm%20ny%C3%BAl',
 'JR Farm tengerimalactáp':JR+'nach-tierart/meerschweinchen',
 'JR Farm hörcsögeleség':JR+'nach-tierart/hamster',
 'JR Farm csincsilla pellet':ZP+'shop/kisallat/eledel/csincsilla/jr_farm/430326',
 'Brit Animals Ferret':'https://petguru.hu/termek/brit-animals-ferret-700-g/'};
/* több márkát felsoroló sor: a szövegben szereplő márkák külön linkek */
const ROWSEG={'Széna: JR Farm, Vitakraft Vita Verde vagy Bunny':{t:'Széna',l:[['JR Farm',JR+'heu'],['Vitakraft Vita Verde',VK+'?minden-allat=ragcsalo'],['Bunny','https://bunny-nature.de/produkte']]}};
/* kutya- és macskatápok: a márka adott állathoz és életszakaszhoz tartozó kínálata [kölyök és növendék, felnőtt, idős] */
const FL=[['Royal Canin',{kutya:['https://www.royalcanin.com/hu/dogs/products/puppy-food','https://www.royalcanin.com/hu/dogs/products/retail-products','https://www.royalcanin.com/hu/dogs/products/retail-products'],macska:['https://www.royalcanin.com/hu/cats/products/kitten-food','https://www.royalcanin.com/hu/cats/products/retail-products','https://www.royalcanin.com/hu/cats/products/retail-products']}],
 ["Hill's",{kutya:['https://www.hillspet.co.hu/dog-food?lifestage=puppy','https://www.hillspet.co.hu/dog-food?lifestage=adult','https://www.hillspet.co.hu/dog-food?lifestage=mature'],macska:['https://www.hillspet.co.hu/cat-food?lifestage=kitten','https://www.hillspet.co.hu/cat-food?lifestage=adult','https://www.hillspet.co.hu/cat-food?lifestage=mature']}],
 ['Purina Pro Plan',{kutya:['https://www.purina.hu/markak/pro-plan/kutya','https://www.purina.hu/markak/pro-plan/kutya','https://www.purina.hu/markak/pro-plan/kutya'],macska:['https://www.purina.hu/markak/pro-plan/macska','https://www.purina.hu/markak/pro-plan/macska','https://www.purina.hu/markak/pro-plan/macska']}],
 ['Purina Dog Chow',{kutya:['https://www.purina.hu/markak/dog-chow','https://www.purina.hu/markak/dog-chow','https://www.purina.hu/markak/dog-chow']}],
 ['Acana',{kutya:[PT+'kutyaknak/szarazeledelek/acana',PT+'kutyaknak/szarazeledelek/acana',PT+'kutyaknak/szarazeledelek/acana']}],
 ['Eukanuba',{kutya:[ZP+'shop/kutya/szaraz_kutyatap/eukanuba',ZP+'shop/kutya/szaraz_kutyatap/eukanuba',ZP+'shop/kutya/szaraz_kutyatap/eukanuba']}],
 ['Carnilove',{kutya:[PT+'kutyaknak/szarazeledelek/carnilove',PT+'kutyaknak/szarazeledelek/carnilove',PT+'kutyaknak/szarazeledelek/carnilove'],macska:['https://carnilove.com/en/collections/dry-cat-food','https://carnilove.com/en/collections/dry-cat-food','https://carnilove.com/en/collections/dry-cat-food']}],
 ['Farmina',{kutya:['https://www.farmina.com/hu/eshop-d-Eledelek-kuty%C3%A1knak.html','https://www.farmina.com/hu/eshop-d-Eledelek-kuty%C3%A1knak.html','https://www.farmina.com/hu/eshop-d-Eledelek-kuty%C3%A1knak.html'],macska:['https://www.farmina.com/hu/eshop-c-Eledelek-macsk%C3%A1knak.html','https://www.farmina.com/hu/eshop-c-Eledelek-macsk%C3%A1knak.html','https://www.farmina.com/hu/eshop-c-Eledelek-macsk%C3%A1knak.html']}],
 ['Josera',{kutya:['https://shop.josera.com/hu-hu/collections/kutyatap-kolykok','https://shop.josera.com/hu-hu/collections/kutyatap-felnott','https://shop.josera.com/hu-hu/collections/kutyatap-senior'],macska:['https://shop.josera.com/hu-hu/collections/macskaeledel-kolykok','https://shop.josera.com/hu-hu/collections/macskaeledel-felnott','https://shop.josera.com/hu-hu/collections/macskaeledel-idos']}],
 ['Happy Dog',{kutya:['https://happydog.hu/termekkinalat/koelyoek','https://happydog.hu/termekkinalat/adult','https://happydog.hu/termekkinalat/senior']}],
 ['Happy Cat',{macska:['https://happycat.hu/macskaeledel/kitten','https://happycat.hu/macskaeledel/adult','https://happycat.hu/macskaeledel/senior']}],
 ['bosch',{kutya:[ZP+'shop/kutya/szaraz_kutyatap/bosch',ZP+'shop/kutya/szaraz_kutyatap/bosch',ZP+'shop/kutya/szaraz_kutyatap/bosch']}],
 ['Applaws',{macska:[ZS+'applaws%20sz%C3%A1raz%20macskat%C3%A1p',ZS+'applaws%20sz%C3%A1raz%20macskat%C3%A1p',ZS+'applaws%20sz%C3%A1raz%20macskat%C3%A1p']}],
 ['Animonda',{macska:[ZS+'animonda%20sz%C3%A1raz%20macskat%C3%A1p',ZS+'animonda%20sz%C3%A1raz%20macskat%C3%A1p',ZS+'animonda%20sz%C3%A1raz%20macskat%C3%A1p']}],
 ['Brit',{kutya:[ZP+'shop/kutya/szaraz_kutyatap/brit',ZP+'shop/kutya/szaraz_kutyatap/brit',ZP+'shop/kutya/szaraz_kutyatap/brit'],macska:[ZP+'shop/macska/szaraz_macskatap/brit_cat',ZP+'shop/macska/szaraz_macskatap/brit_cat',ZP+'shop/macska/szaraz_macskatap/brit_cat']}],
 ['Perfect Fit',{macska:[PT+'macskaknak/szarazeledelek/perfect-fit',PT+'macskaknak/szarazeledelek/perfect-fit',PT+'macskaknak/szarazeledelek/perfect-fit']}]];
const CLS={gyik:'terra',kigyo:'terra',teknos:'terra',keteltu:'terra',gerinctelen:'terra',viziteknos:'akva',vizi:'akva',edesvizi:'akva',tengeri:'akva'};
/* az állat kulcsai a linkkereséshez, a legszűkebbtől: faj, készlet, csoport */
const pctx=p=>{const k=kitOf(p),g=grp(p);return[p.species,k,k?CLS[k]:g==='madar'?'madar':g==='emlos'&&p.species!=='kutya'&&p.species!=='macska'?'kisemlos':null].filter(Boolean)};
/* tétel címe a márkánál; üres tétellel a márka adott állathoz tartozó oldala */
const plGet=(p,b,part)=>{const e=PL[b];if(!e)return null;for(const c of pctx(p)){const v=e[part+'@'+c];if(v)return v}return(part&&e[part])||null};
const brandHome=(p,b)=>plGet(p,brandOf(b)||b,'')||brandUrl(b);
const rowUrl=x=>x.u||ROWL[x[0]]||brandUrl(x[0]);
/* vesszővel tagolt tételek; a zárójelen belüli vessző nem választ el */
const parts=s=>String(s).split(/, (?![^(]*\))/);
const ext=u=>`href="${esc(u)}" target="_blank" rel="noopener noreferrer"`;
const BKEYS=Object.keys(BRAND).sort((a,b)=>b.length-a.length);
/* a névben legelöl álló ismert márka */
const brandOf=s=>{const l=String(s).toLowerCase();let best=null,at=1e9;for(const k of BKEYS){const i=l.indexOf(k.toLowerCase());if(i>=0&&i<at){at=i;best=k}}return best};
const brandUrl=s=>{const b=brandOf(s);return b?BRAND[b]:'https://www.google.com/search?q='+encodeURIComponent(s)};
const blink=(s,p)=>`<a class="blink" ${ext(p?brandHome(p,s):brandUrl(s))}>${esc(s)}</a>`;
const brs=(s,p)=>String(s).split(', ').map(x=>blink(x,p)).join(', ');
const SUPP=['Beaphar','GimCat','GimDog','8in1','BiogenicPet',"Dr. Clauder's",'Luposan','Vitakraft'];
const brandList=p=>[...new Set([...foods(p).map(x=>x[0]),...Object.values(prodOf(p)||{}).flat().map(x=>x[0]),...(grp(p)==='emlos'?SUPP:[])])].join('; ');
const PNOTE='Itthon is kapható márkák. A kínálat és a pontos terméknév boltonként változhat, a korosztályt és a méretet a csomagoláson nézd meg. A közép és prémium besorolás tájékoztató. Egy tételre koppintva a termék vagy a termékkategória oldala nyílik meg új lapon: a márka magyar oldalán vagy egy magyar webshopban, ha ott megvan; különben a márka saját oldalán. A linkek nem fizetett hirdetések: a Petavira nem áll kapcsolatban a gyártókkal, a márkák nem fizettek a megjelenésért.';
const VIT={kutya:'Teljes értékű táp mellett az egészséges kutyának általában nincs szüksége külön vitaminra. A zsírban oldódó vitaminok (főleg az A- és a D-vitamin) túladagolva ártalmasak, ezért kiegészítőt csak célzottan, az állatorvossal egyeztetve adj. Embereknek szánt készítményt ne adj neki.',
 macska:'Teljes értékű táp mellett az egészséges macskának általában nincs szüksége külön vitaminra. A zsírban oldódó vitaminok (főleg az A- és a D-vitamin) túladagolva ártalmasak, ezért kiegészítőt csak célzottan, az állatorvossal egyeztetve adj. Embereknek szánt készítményt ne adj neki.',
 nyul:'Jó széna, friss zöldek és minőségi táp mellett a nyúlnak általában nincs szüksége vitaminkiegészítésre. Kiegészítőt csak állatorvosi javaslatra adj.',
 tengerimalac:'A tengerimalac szervezete nem állít elő C-vitamint, ezért naponta szüksége van rá a táplálékból: C-vitaminban gazdag zöldségből és tengerimalactápból. Külön C-vitamin-készítményről az állatorvossal egyeztess.',
 horcsog:'Változatos, jó minőségű eleség mellett a hörcsögnek általában nincs szüksége külön vitaminra.',
 egyeb:'A faj vitaminigényéről a fajhoz értő állatorvos tud biztosat mondani.',
 csincsilla:'Jó minőségű széna és csincsillatáp mellett általában nincs szükség külön vitaminra. Kiegészítőt csak állatorvosi javaslatra adj.',
 goreny:'Teljes értékű görénytáp mellett az egészséges görénynek általában nincs szüksége külön vitaminra. Kiegészítőt csak állatorvosi javaslatra adj.'};
const VITG={madar:'Változatos étrend mellett az egészséges díszmadárnak általában nincs szüksége külön vitaminra. Kalciumforrás (pl. szépiacsont) legyen elérhető. Vitaminkészítményt csak madarakhoz értő állatorvos javaslatára adj, mert a túladagolás ártalmas.',
 hullo:'A rovarevő és a növényevő hüllőknek jellemzően kalcium- és vitaminpótlás kell, az egész zsákmányállattal etetett kígyóknak általában nem. A készítményt, a gyakoriságot és az UVB-világítás szükségességét a fajhoz értő állatorvossal egyeztesd: a túladagolás is ártalmas.',
 keteltu:'A rovarevő kétéltűek eleségét kalcium- és vitaminporral szokás beszórni; az axolotlnál a változatos, teljes értékű eleség az alap. A készítményt és a gyakoriságot a fajhoz értő állatorvossal egyeztesd.'};
const vitFor=p=>VIT[p.species]||VITG[grp(p)]||VIT.egyeb;
/* az Egészség lap részei fajcsoportonként: halnál nincs oltás, parazitakezelés és súlymérés; madárnál, hüllőnél és kétéltűnél nincs rutinoltás és rutin parazitakezelés */
const htFor=p=>{const g=grp(p);return Object.keys(HT).filter(k=>k==='rem'||(k==='terra'?hasTerra(p):k==='water'?g==='hal':g==='hal'||g==='gerinctelen'?k==='sym'||k==='vet':!['madar','hullo','keteltu'].includes(g)||(k!=='vacc'&&k!=='par')))};
const SMALL_YOUNG_GP=[['Megérkezés','Az első napokban hagyd megnyugodni, búvóhellyel. Kézből adott zölddel barátkozz vele.'],['Hely','Nagy, sík alapterület kell neki, nem emeletek. A rácsos aljzat nem való a lábának.']];
const SMALL_YOUNG_H=[['Megérkezés','Az első napokban ne vedd kézbe, csak etesd és beszélj hozzá. Utána tenyérből kínálj falatot.'],['Hely','Nagy alapterületű ketrec vagy terrárium kell, vastag alommal az ásáshoz és zárt futófelületű kerékkel.']];
const CARE={
 kutya:{g:{
  kolyok:[['Szobatisztaság','Vidd ki ébredés, evés és játék után, mindig ugyanarra a helyre, és azonnal dicsérd meg. A balesetet szó nélkül takarítsd fel: a büntetés csak elbizonytalanítja.'],['Szocializáció','Ismertesd meg nyugodt körülmények között emberekkel, kutyákkal, hangokkal, járművekkel. A jó élmény számít, nem a mennyiség. Az oltási sor végéig egyeztess az állatorvossal, hová viheted.'],['Egyedüllét','Kezdd néhány perccel, és fokozatosan növeld. Távozáskor és érkezéskor maradj nyugodt, hogy ne legyen belőle nagy esemény.'],['Harapdálás','Ha játék közben erősen harap, állítsd meg a játékot pár másodpercre, és adj helyette rágójátékot.']],
  novendek:[['Kamaszkor','A behívás és a figyelem átmenetileg romolhat. Gyakorolj rövid, sikeres körökben, és használj hosszú pórázt, amíg a behívás nem megbízható.'],['Séta pórázon','Ha húz, állj meg, és csak laza pórázzal indulj tovább. Jutalmazd, amikor melletted halad.'],['Mozgás','Több rövid, változatos, szimatolós séta jobb, mint a kimerítő futtatás. A növekedés végéig kerüld az ugráltatást kemény talajon.']],
  felnott:[['Napirend','A kiszámítható rend (séta, etetés, pihenés) nyugodtabbá teszi. A séta legyen szimatolós is, ne csak gyaloglás.'],['Fejmunka','Etetőjáték, szimatszőnyeg, új trükkök: napi 10–15 perc szellemi feladat sokat számít.'],['Ápolás','Szoktasd rendszeres fésüléshez, karom- és fülellenőrzéshez, fogmosáshoz, mindig jutalommal összekötve.']],
  idos:[['Kíméletes mozgás','Rövidebb, gyakoribb séták a saját tempójában. A csúszós padlóra tegyél szőnyeget; az autóba, kanapéra segíthet a rámpa.'],['Kényelem','Puha, huzatmentes fekhely és könnyen elérhető víz kell neki. A hideget és a meleget is nehezebben viseli.'],['Türelem','Romolhat a látása és a hallása: úgy közelíts, hogy lásson, és tartsd meg a megszokott rendet.']]},
  i:['Szimatjáték: rejts el jutalomfalatot a lakásban vagy a fűben.','Etetőjáték vagy töltött rágójáték az egyedül töltött időre.','Hetente egy új trükk, napi pár perces gyakorlással.','Kötélhúzás szabályokkal: vezényszóra engedje el.'],
  p:[['Húzza a pórázt','Állj meg, amint megfeszül a póráz, és csak akkor indulj, ha meglazul. Jutalmazd, amikor melletted halad. Minden sétán így csináld, mert a következetesség hozza az eredményt.'],['Rág, rombol, ha egyedül van','Legtöbbször unalom vagy feszültség áll mögötte. Távozás előtt mozgasd meg, hagyj neki rágnivalót és etetőjátékot, az egyedüllétet pedig apró lépésekben építsd fel. Ha pánikol (nyüszít, kapar, nyáladzik), kérj segítséget viselkedésszakértőtől.'],['Ugat a csengőre és a zajokra','Tanítsd meg, hogy csengőre a helyére menjen: gyakoroljátok nyugodt helyzetben, jutalommal. Ne kiabálj rá, mert azt közös ugatásnak veszi.'],['Felugrál az emberekre','Csak akkor kapjon figyelmet, ha mind a négy lába a földön van. Kérd meg a vendégeket is, hogy forduljanak el, amíg ugrál.'],['Nem jön, ha hívom','Otthon, kevés inger mellett kezdd, nagyon jó jutalommal. Soha ne szidd meg, ha végül odajön. Amíg nem megbízható, használj hosszú pórázt.']]},
 macska:{g:{
  kolyok:[['Biztonságos otthon','Rögzítsd az ablakokat (a bukóablak különösen veszélyes), tedd el a zsinórokat, az apró tárgyakat és a mérgező növényeket.'],['Alomra szoktatás','Tedd a tálcát csendes, könnyen elérhető helyre, és naponta takarítsd. Evés és alvás után tedd bele néhányszor, hamar megtanulja.'],['Kézhez szoktatás','Rövid, kellemes alkalmakkal szoktasd a mancsa, a füle és a szája érintéséhez, valamint a hordozóhoz. Kézzel ne birkózz vele, mindig játékot használj.']],
  novendek:[['Kaparás','Stabil, magas kaparófát tegyél oda, ahol amúgy is kaparna (pl. a kanapé mellé), és dicsérd meg, ha használja.'],['Energia','Naponta kétszer 10–15 perc vadászjáték: kergetés, elkapás, a végén egy falat jutalom.'],['Ivartalanítás','Egyeztess időpontot az állatorvossal.']],
  felnott:[['Környezet','Magas pihenőhelyek, búvóhely, kilátás az ablakból. Több macskánál mindenből legyen több, külön helyen.'],['Játék és etetés','A napi vadászjáték és az etetőlabda mozgásban tartja, és segít megelőzni a hízást.'],['Ápolás','A hosszú szőrűt naponta, a rövid szőrűt hetente fésüld. A karomvágáshoz és a fogápoláshoz fokozatosan szoktasd.']],
  idos:[['Akadálymentes otthon','Alacsony peremű alomtálca, zsámoly vagy lépcső a kedvenc helyéhez, meleg fekhely.'],['Megszokott rend','Az idős macska nehezebben viseli a változást: tartsd meg az etetés és a játék megszokott rendjét.'],['Figyeld','Ha kevesebbet mosakszik, többet iszik, fogy vagy éjszaka nyávog, mutasd meg az állatorvosnak.']]},
  i:['Horgászbot-játék: mozgasd úgy, mint a zsákmányt, és a végén hagyd elkapni.','Kartondoboz és fül nélküli papírzacskó búvóhelynek.','Etetőlabda vagy szimatszőnyeg a száraztáphoz.','Fekhely az ablakpárkányra, hogy nézelődhessen.'],
  p:[['Kaparja a bútort','A kaparás természetes szükséglet. Tegyél stabil kaparófát a kedvenc bútora mellé, a bútort átmenetileg takard le, és jutalmazd, ha a kaparófát használja.'],['Az alomtálca mellé piszkít','Először az állatorvos zárja ki az egészségügyi okot. Utána nézd át: elég tiszta és elég nagy-e a tálca, nyugodt helyen van-e, és van-e belőle elég (macskánként egy, plusz egy).'],['Éjszaka ébreszt','Este játssz vele egy nagyot, utána adj enni. Az éjszakai nyávogásra ne reagálj, különben megtanulja, hogy működik. Idős macskánál mutasd meg állatorvosnak.'],['Harap vagy karmol játék közben','Kézzel soha ne játssz vele. Ha rád támad, állj meg és fordulj el, majd kínálj játékot. Naponta többször vezesd le az energiáját vadászjátékkal.'],['Nem jön ki az új macskával','Az összeszoktatás lassú: előbb külön szoba és szagcsere, aztán rövid, felügyelt találkozások evés közben. Ne siettesd.']]},
 nyul:{g:{
  kolyok:[['Megérkezés','Hagyd pár napig megszokni az új helyet. Ülj le mellé a földre, és várd meg, míg ő jön oda: a felkapkodástól megijed.'],['Hely','Tágas, sík aljzatú kifutó vagy nyúlbiztossá tett szoba kell neki, búvóhellyel. A kis ketrec önmagában kevés.']],
  novendek:[['Szobatisztaság','A nyúl alomra szoktatható: tegyél alomtálcát oda, ahová magától jár, a végébe szénát. Ivartalanítás után megbízhatóbb.'],['Rágás','Védd a kábeleket, és adj rágnivalót: szénát, ágakat, kartondobozt.']],
  felnott:[['Mozgás','Naponta több óra szabad mozgásra van szüksége.'],['Társ','Társas állat: ivartalanított párban érzi magát a legjobban. Az összeszoktatást semleges helyen, fokozatosan végezd.'],['Ápolás','Vedléskor fésüld gyakrabban, a karmait rendszeresen ellenőrizd. Fürdetni nem kell.']],
  idos:[['Kényelem','Puha, csúszásmentes aljzat, alacsony belépésű alomtálca, minden egy szinten.'],['Tisztán tartás','Ha nehezebben tisztálkodik, naponta ellenőrizd a hátsó felét, és tartsd tisztán, szárazon.']]},
  i:['Kartondoboz-alagút két bejárattal.','Szénával tömött papírguriga.','Ásóláda szénával vagy papírcsíkokkal.','Friss zöldek elrejtve a kifutóban.'],
  p:[['Megrágja a kábelt, a bútort','Ez természetes viselkedés. A kábeleket vezesd védőcsőben vagy elérhetetlen helyen, és kínálj helyette rágható ágat, szénát, kartont.'],['Nem használja az alomtálcát','Tedd a tálcát oda, ahová magától jár, tegyél bele szénát, és a bogyókat szedd bele. Az ivarérett, nem ivartalanított nyúl jelöl: erről az állatorvossal beszélj.'],['Nem hagyja magát megfogni','A nyúl zsákmányállat, a felemelés ijesztő neki. A földön ülve barátkozz vele, és ha fel kell emelni, mindig támaszd meg a hátsó felét.'],['Dobbant, morog','Félelmet vagy nemtetszést jelez. Nézd meg, mi zavarja (zaj, szag, hirtelen mozdulat), és adj neki búvóhelyet.']]},
 tengerimalac:{g:{kolyok:SMALL_YOUNG_GP,novendek:SMALL_YOUNG_GP,
  felnott:[['Társ','Egyedül nem érzi jól magát: azonos nemű vagy ivartalanított párban tartsd.'],['Mozgás','Naponta engedd ki biztonságos kifutóba.'],['Ápolás','A karmait rendszeresen vágni kell, a hosszú szőrű fajtát fésülni. Fürdetni csak szükség esetén.']],
  idos:[['Kényelem','Alacsony belépésű búvóhelyek, puha, száraz alom és könnyen elérhető itató kell neki.']]},
  i:['Szénával tömött papírguriga.','Alagút kartonból vagy textilből.','Zöldségfüzér a rácsra akasztva.','Több búvóhely, hogy mindenkinek jusson.'],
  p:[['Fél, elbújik','Zsákmányállat, idő kell neki. Mozogj lassan, beszélj hozzá halkan, és kézből kínáld zölddel. Felülről ne kapd el, oldalról nyúlj alá.'],['Rágja a rácsot','Általában unalom vagy éhség jele. Legyen mindig széna előtte, adj rágnivalót és több mozgásteret.'],['Hangosan visít','A jellegzetes füttyögő hang legtöbbször ételt kér vagy izgalmat jelez. Ha fájdalmasnak tűnik, vagy érintésre jelentkezik, mutasd meg állatorvosnak.'],['Verekednek','A kis hely és a kevés búvóhely fokozza a feszültséget. Adj nagyobb teret, és mindenből legalább kettőt. Ha sérülés történik, válaszd szét őket, és kérj tanácsot.']]},
 horcsog:{g:{kolyok:SMALL_YOUNG_H,novendek:SMALL_YOUNG_H,
  felnott:[['Napirend','Éjszakai állat: nappal ne ébreszd fel, este foglalkozz vele.'],['Tisztítás','A piszkos sarkot néhány naponta, az egész almot ritkábban cseréld, és hagyj vissza egy kevés régi almot az ismerős szag miatt.'],['Biztonság','Hörcsöggömbbe ne tedd: inkább zárt, felügyelt kifutóban mozogjon.']],
  idos:[['Kényelem','Alacsonyabb mászók, könnyen elérhető itató és eleség, puha fészekanyag.']]},
  i:['Szórd szét az eleséget az alomban, hogy keresgélhessen.','Papírguriga alagútnak és rágnivalónak.','Homokfürdő csincsillahomokkal.','Ásóláda más anyaggal, például kókuszrosttal.'],
  p:[['Megharap','Legtöbbször ijedtségből teszi: ne ébreszd fel, és moss kezet, hogy ne legyen ételszagú. Tenyérből etetve, lassan szoktasd.'],['Rágja a rácsot','Unalom vagy kevés hely jele. Adj nagyobb alapterületet, vastagabb almot, rágnivalót és megfelelő méretű kereket.'],['Éjszaka zajos','Ez a természetes aktív ideje. Halk futású, megfelelő méretű kerék segít; a ketrecet ne a hálószobába tedd.'],['Megszökött','Zárd be az ajtókat, tegyél a földre eleséget és egy búvóhelyet, és este, csendben figyelj: sötétedés után jön elő.']]}};
/* otthon: [mi ez, mire figyelj, bevált márkák] – a márkák az ellenőrzött listából */
const BED_SMALL='Nedvszívó, pormentes alom kell: faforgács, fa- vagy növényi pellet. Csomósodó macskaalmot ne használj, mert lenyelve veszélyes.';
const HOME={
 kutya:[['Fekhely','Akkora legyen, hogy kinyújtózva is elférjen rajta, és tedd nyugodt, huzatmentes helyre. Kölyöknek mosható, strapabíró, idős kutyának vastag, ortopéd fekhely való.','Trixie, Ferplast, Hunter'],
  ['Hordozó vagy szobakennel','Akkora kell, hogy fel tudjon állni, meg tudjon fordulni és el tudjon nyúlni benne. Pihenőhelyként szoktasd meg, büntetésre ne használd.','Ferplast, Trixie, Savic'],
  ['Tálak','Stabil, csúszásmentes, könnyen tisztítható tál (rozsdamentes acél vagy kerámia). Friss víz mindig legyen előtte.','Trixie, Hunter'],
  /* v83 (tesztelői tipp, dec. 2.) – forrás: Dog Aging Project, Mobility Tips and Tricks for Senior Dogs (dapMob) */
  ['Csúszós padló','Parkettán, laminált padlón vagy járólapon a kutya elcsúszhat, és meg is ijedhet tőle. A gyakori útvonalakra (fekhely, tál, ajtó, lépcső) tegyél csúszásgátló aljú szőnyeget vagy futószőnyeget, a karmát tartsd rövidre, és ne hagyd, hogy csúszós felületen rohangáljon, ugráljon. Kölyöknél és idős kutyánál különösen fontos.',''],
  ['Nyakörv, hám, póráz','A hám ne dörzsöljön és ne akadályozza a váll mozgását. Kölyöknél állítható méretet válassz, mert gyorsan kinövi.','Julius-K9, Hunter, Flexi, Trixie'],
  ['Kölyökkori higiénia','A szobatisztaság kialakulásáig segíthet a kutyapelenka, de a cél a kinti ürítés.','Trixie, Savic'],
  ['Ha kint is tartod','Szigetelt, száraz, szélvédett kutyaház és árnyék kell. Kutyát tartósan kikötve tartani jogszabály tiltja.','Trixie, Ferplast, Kerbl']],
 macska:[['Alom és alomtálca','Nagy tálca kell (kb. másfélszer olyan hosszú, mint a macska), csendes helyen, az etetőtől távol. A csomósodó alom könnyebben tisztán tartható. Macskánként egy tálca, plusz még egy.',"Alom: Catsan, Biokat's, Cat's Best. Tálca: Trixie, Ferplast, Petkit"],
  ['Fekhely és búvóhely','Meleg, védett vagy magasan lévő pihenőhelyet szeret. Legyen több is a lakásban.','Trixie, Kerbl'],
  ['Kaparófa','Legyen stabil, és elég magas ahhoz, hogy teljesen kinyújtózhasson rajta.','Trixie, Kerbl'],
  ['Tálak és itató','Széles, lapos tál való neki, a vizet pedig az ételtől külön helyre tedd. Sok macska szívesebben iszik itatókútból.','Catit, Petkit, Trixie'],
  ['Hordozó','Stabil, lehetőleg felül is nyitható hordozót válassz, és hagyd elöl, hogy megszokja.','Ferplast, Trixie'],
  ['Biztonság','A bukóablak és a nyitott erkély veszélyes: ablakrács vagy védőháló kell.','Trixie']],
 nyul:[['Élettér','Minél nagyobb, sík aljzatú kifutó vagy nyúlbiztos szoba kell; a ketrec csak bázis. Legalább három ugrást tudjon megtenni egymás után, és fel tudjon ágaskodni.','Ferplast, Trixie, Kerbl, Savic'],
  ['Alom és alomtálca',BED_SMALL+' A tálca végébe tegyél szénát.',"Chipsi, Cat's Best (Universal)"],
  ['Búvóhely','Két kijáratú házikó vagy alagút, ahová bármikor visszahúzódhat.','Trixie'],
  ['Széna, víz, tál','Szénatartó vagy nagy szénakupac, nehéz kerámiatál, itató vagy vizestál.','Trixie'],
  ['Aljzat','Csúszásmentes legyen (szőnyeg, fűszőnyeg). A rácsos aljzat nem való a lábának.','']],
 tengerimalac:[['Élettér','Nagy, sík alapterület kell, nem emeletek. Két tengerimalacnak legalább kb. 120 × 60 cm ajánlott, és naponta kifutó.','Ferplast, Trixie, Kerbl, Savic'],
  ['Alom',BED_SMALL,"Chipsi, Cat's Best (Universal)"],
  ['Búvóhelyek','Állatonként legalább egy házikó vagy alagút, hogy ne kelljen versengeniük.','Trixie'],
  ['Széna, víz, tál','Szénatartó, itató és nehéz kerámiatál.','Trixie']],
 horcsog:[['Ketrec vagy terrárium','Minél nagyobb alapterület kell; több állatvédelmi ajánlás legalább kb. 100 × 50 cm-t javasol. Terráriumnál fontos a jó szellőzés, ketrecnél törpehörcsöghöz a sűrű rács.','Ferplast, Savic'],
  ['Alom és fészekanyag','Vastag, ásható alomréteg kell. Fészeknek papírt adj; a vattaszerű fészekanyag veszélyes, mert a lábára tekeredhet, és lenyelheti.','Chipsi'],
  ['Futókerék','Zárt futófelületű legyen, és akkora, hogy futás közben ne homorítson a háta: szíriai aranyhörcsögnek kb. 27–30 cm, törpehörcsögnek kb. 20 cm átmérő.','Trixie'],
  ['Házikó és búvóhelyek','Több búvóhely, alagút és egy homokfürdő csincsillahomokkal.','Trixie'],
  ['Itató és tál','Itató vagy kis vizestál, és nehéz kerámiatál az eleségnek.','Trixie']]};
const LESSONS={
 kutya:[{k:'szoba',t:'Szobatisztaság',st:['kolyok','novendek'],s:['Vidd ki ébredés, evés, ivás és játék után, valamint lefekvés előtt. Kölyöknél napközben 1–2 óránként is.','Mindig ugyanarra a helyre menjetek, és várj nyugodtan, játék nélkül.','Amint végzett, ott helyben dicsérd meg, és adj jutalomfalatot.','Bent figyeld a jeleket: szimatol, köröz, az ajtóhoz megy. Ilyenkor azonnal vidd ki.','Ha baleset történt, szó nélkül takarítsd fel szagsemlegesítő tisztítóval. Ne büntesd, mert utólag nem érti.'],tip:'Hetekig, néha hónapokig tart, és a visszaesés is természetes. Ha szobatiszta felnőtt kutya hirtelen bepiszkít, mutasd meg állatorvosnak.'},
  {k:'nev',t:'Névre figyelés',st:['kolyok'],s:['Mondd ki a nevét egyszer, vidám hangon.','Amint rád néz, dicsérd meg, és adj jutalmat.','Ismételd naponta néhány rövid körben: előbb csendes helyen, később zavaró ingerek mellett.'],tip:'A nevét ne használd szidásra.'},
  {k:'ul',t:'Ül',st:['kolyok','novendek'],s:['Tarts egy falatot az orra elé, és lassan emeld a feje fölé, hátrafelé.','Amint a feneke a földet éri, dicsérd meg, és add oda a falatot.','Ha a kézmozdulatra már megbízhatóan leül, mondd előtte: „Ül".','Fokozatosan ritkítsd a falatot, a dicséret maradjon.'],tip:'Napi 2–3 rövid, ötperces gyakorlás többet ér egy hosszúnál.'},
  {k:'behiv',t:'Behívás',st:['kolyok','novendek','felnott'],s:['Kezdd a lakásban, pár lépésről: mondd a nevét és a hívószót vidám hangon.','Amikor odaér, nagyon jó jutalmat és dicséretet kap.','Növeld a távolságot, majd gyakoroljatok a kertben, később kint, hosszú pórázon.','Csak akkor hívd, ha jó eséllyel jön, és soha ne szidd meg, amikor megérkezik.'],tip:'Ne csak a séta végén hívd be: hívd, jutalmazd, aztán engedd vissza játszani.'},
  {k:'poraz',t:'Séta laza pórázon',st:['novendek','felnott'],s:['Indulj el; amint megfeszül a póráz, állj meg.','Várd meg, míg meglazul vagy rád néz, és csak akkor menj tovább.','Jutalmazd gyakran, amikor melletted halad.','Kezdd ingerszegény helyen, és csak fokozatosan nehezíts.'],tip:'Húzós kutyánál a hám kíméli a nyakát.'},
  {k:'egyedul',t:'Egyedül maradás',st:['kolyok','novendek'],s:['Hagyd magára egy szobában pár másodpercre, majd gyere vissza nyugodtan.','Növeld az időt lassan: másodpercek, percek, negyedóra.','Távozás előtt mozgasd meg, és hagyj neki rágnivalót vagy etetőjátékot.','Távozáskor és érkezéskor ne csinálj belőle nagy eseményt.'],tip:'Ha pánikol (folyamatosan ugat, kapar, nyáladzik), lépj vissza rövidebb időre, és kérj tanácsot.'},
  {k:'hely',t:'Helyedre',s:['Csalogasd a fekhelyére falattal, és ott jutalmazd.','Ha már magától rámegy, mondd előtte: „Helyedre".','Növeld az időt, amíg ott marad, mielőtt megkapja a jutalmat.','Gyakoroljátok csengőszóra és étkezés alatt is.']}],
 macska:[{k:'alom',t:'Alomra szoktatás',st:['kolyok'],s:['Tedd a tálcát csendes, könnyen elérhető helyre, az etetőtől távol.','Evés, alvás és játék után tedd bele finoman.','Ha használta, dicsérd meg halkan. A tálcát naponta takarítsd.','Ha máshol kezdene kaparni, vidd a tálcához, de ne szidd meg.'],tip:'Ha szobatiszta macska kezd a tálca mellé járni, először állatorvos nézze meg.'},
  {k:'kaparo',t:'Kaparófa használata',st:['kolyok','novendek'],s:['Tedd a kaparófát oda, ahol kaparni szokott, vagy az alvóhelye mellé.','Húzz végig rajta egy játékot, hogy beleakassza a karmait.','Dicsérd meg és jutalmazd, amikor használja.','A bútort átmenetileg takard le.']},
  {k:'hordozo',t:'Hordozó megszokása',s:['Hagyd elöl a hordozót nyitva, puha takaróval.','Tegyél bele jutalomfalatot, etesd a közelében, majd benne.','Ha magától bemegy, csukd be pár másodpercre, aztán nyisd ki, és jutalmazd.','Emeld fel, vidd pár lépést, később rövid autóutat is gyakoroljatok.'],tip:'Így az állatorvoshoz vezető út is kevésbé lesz megterhelő.'},
  {k:'hivas',t:'Hívásra jövés',s:['Válassz egy hangot vagy szót, amelyet mindig jutalomfalat követ.','Kezdd közelről: hang, majd azonnal jutalom.','Növeld a távolságot, hívd másik szobából is.','Naponta csak néhányszor gyakorold, mindig jutalommal.']},
  {k:'karom',t:'Karomvágás elfogadása',s:['Nyugodt pillanatban fogd meg a mancsát egy másodpercre, majd jutalmazd.','Fokozatosan nyomd ki finoman egy-egy karmát.','Mutasd meg a karomvágót, érintsd hozzá, és jutalmazd.','Kezdetben alkalmanként csak egy-két karomnak vágd le a hegyét.'],tip:'Ha bizonytalan vagy, kérd meg az állatorvost, hogy mutassa meg.'}],
 nyul:[{k:'alom',t:'Alomra szoktatás',st:['novendek','felnott'],s:['Figyeld meg, melyik sarokba jár, és oda tedd a tálcát.','Tegyél bele almot, a végébe szénát, mert evés közben szeret üríteni.','A máshol talált bogyókat tedd a tálcába.','Kezdetben kisebb területen tartsd, és fokozatosan bővítsd.'],tip:'Csomósodó macskaalmot ne használj. Ivartalanítás után megbízhatóbb.'},
  {k:'kez',t:'Kézhez szoktatás',st:['kolyok','novendek'],s:['Ülj le a földre, és hagyd, hogy ő jöjjön oda.','Kínálj zöldet a tenyeredből.','Simogasd a homlokát és a hátát; a hasát és a lábát kerüld.','Felemelni csak szükség esetén emeld, a hátsó felét megtámasztva.']},
  {k:'hivas',t:'Hívásra jövés',s:['Rázd meg a jutalomfalatos dobozt vagy mondj egy szót, majd adj jutalmat.','Ismételd közelről, amíg a hangra felfigyel.','Hívd egyre távolabbról.']}],
 tengerimalac:[{k:'kez',t:'Kézhez szoktatás',st:['kolyok','novendek'],s:['Az első napokban csak ülj a ketrec mellett, és beszélj hozzá halkan.','Kínálj zöldet a kezedből, amíg el nem veszi.','Simogasd finoman a hátát, miközben eszik.','Naponta rövid ideig, nyugodt környezetben gyakorolj.']},
  {k:'emel',t:'Biztonságos felemelés',s:['Oldalról közelíts, ne felülről.','Egyik kezed a mellkasa alá, a másik a hátsó fele alá kerüljön.','Tartsd a testedhez közel, és ülve foglalkozz vele.','Visszatételkor a hátsó felével előre engedd le, hogy ne ugorjon ki a kezedből.'],tip:'A magasból leesés súlyos sérülést okozhat.'}],
 horcsog:[{k:'kez',t:'Kézhez szoktatás',st:['kolyok','novendek'],s:['Az első napokban hagyd megszokni az új helyét.','Este, amikor ébren van, kínálj falatot az ujjaid közül, majd a tenyeredből.','Hagyd, hogy magától másszon a tenyeredre.','Alacsonyan, puha felület fölött emeld fel, két kézből kosarat formálva.'],tip:'Alvó hörcsögöt ne ébressz fel, mert ijedtében haraphat.'}]};
const PLAY={
 kutya:{need:{kolyok:'Rövid, gyakori séták és sok pihenés. Gyakran idézett ökölszabály: életkor-hónaponként kb. 5 perc séta, naponta kétszer. A szabad játék puha talajon belefér, az ugráltatás és a lépcsőzés nem.',novendek:'Egyre többet bír, de az ízületei még fejlődnek. Több közepes hosszúságú séta, szimatolás és játék való neki; a kerékpár melletti futás és az ugráltatás még korai.',felnott:'Fajtától függően naponta kb. fél–két óra mozgás kell, több részletben. A munka- és vadászfajták többet, a rövid orrú és az óriás testű fajták kevesebbet és kíméletesebbet igényelnek.',idos:'Rövidebb, gyakoribb séták a saját tempójában. A rendszeres, kíméletes mozgás segít megőrizni az izmait.'},
  walk:'Naponta legalább 2–3 séta, és legyen bennük idő szimatolásra. Nyáron kerüld a déli hőséget és a forró aszfaltot.',
  games:['Apportírozás labdával','Kötélhúzás szabályokkal','Szimatjáték és keresés','Etetőjáték, töltött rágójáték','Bújócska a lakásban'],engage:'Naponta 2–3 rövid, 5–10 perces tanítás vagy fejtörő ugyanúgy lefárasztja, mint egy hosszú séta.'},
 macska:{need:{kolyok:'Naponta több rövid játék kell neki, mert hamar elfárad, és hamar feltöltődik.',novendek:'Sok az energiája: naponta többször 10–15 perc vadászjáték.',felnott:'Naponta legalább kétszer 10–15 perc aktív játék, benti macskánál különösen.',idos:'Rövidebb, kíméletesebb játék alacsonyabb ugrásokkal, de naponta.'},
  games:['Horgászbot-játék','Guruló labda, játékegér','Etetőlabda, etetőlabirintus','Kartondoboz, alagút','Mászóka, fekhely az ablakpárkányon'],engage:'A játék kövesse a vadászat menetét: lesés, kergetés, elkapás, a végén egy falat. Lézert csak úgy használj, hogy a végén valódi játékot kaphasson el.'},
 nyul:{need:{all:'Naponta több óra szabad mozgásra van szüksége biztonságos kifutóban vagy nyúlbiztos szobában. Hajnalban és este a legaktívabb.',idos:'Továbbra is mozogjon naponta, csúszásmentes talajon, akadályok nélkül.'},
  games:['Alagút és kartondoboz','Ásóláda','Elrejtett zöldek keresése','Rágható ágak, fűlabda'],engage:'Ülj le mellé a földre, etesd kézből, és hagyd, hogy ő kezdeményezzen. Egyszerű feladatok, például a hívásra jövés, jutalommal taníthatók.'},
 tengerimalac:{need:{all:'Naponta engedd ki biztonságos kifutóba vagy a padlóra. Futókerék és hörcsöggömb nem való neki, mert árt a gerincének.'},
  games:['Alagút, híd, búvóhely','Szénakeresés papírgurigában','Zöldségfüzér','Új tereptárgyak a kifutóban'],engage:'A kézből etetés és a halk beszéd építi a bizalmat. Ölben, törölközőn simogatva is foglalkozhatsz vele.'},
 horcsog:{need:{all:'Éjszaka sokat fut, ezért a megfelelő méretű, zárt futófelületű kerék nélkülözhetetlen. Este, felügyelet mellett zárt kifutóban is mozoghat; hörcsöggömbbe ne tedd.'},
  games:['Szétszórt eleség keresése','Ásás vastag alomban','Alagút, papírguriga','Homokfürdő'],engage:'Este, amikor magától felébred, kínálj falatot a tenyeredből, és hagyd, hogy rád másszon.'}};
/* útmutatók 1. kör */
const BIRD_HAZ='A túlhevített tapadásmentes (teflon) edény gőze a kis madarakra percek alatt halálos lehet. Veszélyes még a dohányfüst, a légfrissítő és az illatgyertya, a nyitott vízfelület, a tükör és az ablaküveg, a mennyezeti ventilátor, a villanyvezeték, az ólmot vagy cinket tartalmazó tárgy, valamint a macska és a kutya.';
const BIRD_ARR=['Megérkezés','Az első napokban hagyd megszokni az új helyét: ülj a kalitka mellé, és beszélj hozzá nyugodtan.'];
const BIRD_FEAR=['A félelem jelei','Ha sziszeg, liheg, a falhoz hátrál vagy lesimítja a tollát, lassíts: a megijesztett madár csíphet.'];
const BIRD_TAME=['Szelídítés','Kínálj kedvenc falatot (pl. fürtös kölest) előbb a tálkájába, később a kezedből. Kalitkán kívül csak akkor gyakorolj vele, amikor már megbízik benned.'];
const BIRD_VET=['Ellenőrzés','Évente vidd madarakhoz értő állatorvoshoz; panasz esetén ne várj.'];
const BIRD_ILL=['Betegség jelei',BIRD_SICK];
const BIRD_BITE=['Csíp','Többnyire azért csíp, mert fél. Kerüld a hirtelen mozdulatot, és ne büntesd: maradj nyugodt, lépj ki pár percre a látóteréből, majd kezdd újra.'];
const BIRD_FUME=['Hirtelen rosszul lett','A túlhevített tapadásmentes (teflon) edény gőze, a füst vagy a permet a kis madarakra percek alatt végzetes lehet. Vidd azonnal friss levegőre, és hívd az állatorvost.'];
const BIRD_CATCH=['Meg kell fognom (pl. állatorvoshoz)','Sötétítsd el a szobát, és vedd ki az ülőrudakat: sötétben nyugodtabb, és könnyebb megfogni. Csak annyi ideig tartsd a kezedben, ameddig feltétlenül szükséges.'];
const CHIN_Y=[['Megérkezés','Az első napokban hagyd megnyugodni, csendes helyen. Zsákmányállat: a zajtól és a hirtelen mozdulattól megijed, és a megszokott napirendet szereti.'],['Szoktatás','Ne kapd fel. Kínálj falatot mindig ugyanazzal a hanggal; kb. egy hét után simogasd meg a mellkasát vagy a vállát, majd csalogasd falattal a tenyeredre.'],['Társ','Társas állat: legalább kettőt tarts együtt. Vegyes ivarú párnál a hím ivartalanításáról egyeztess az állatorvossal.']];
Object.assign(CARE,{
 csincsilla:{g:{kolyok:CHIN_Y,novendek:CHIN_Y,
  felnott:[['Napirend','Szürkületkor és hajnalban a legaktívabb: napközben hagyd pihenni, a ketrec álljon csendes helyen, kutyától és macskától távol.'],['Mozgás','Naponta legalább egyszer mozoghasson felügyelet mellett, csincsillabiztos szobában: a vezetéket megrágja. Műanyag futógömbbe ne tedd.'],['Homokfürdő','Naponta kínálj csincsillahomokot kb. 10–20 percre, utána vedd ki. Vízzel soha ne fürdesd.'],['Fogak','A fogai folyamatosan nőnek: széna, almafaág és fa rágójáték kell a koptatásukhoz.']],
  idos:[['Ellenőrzés','Évente legalább egyszer vidd állatorvoshoz: súly, fogak, általános állapot.'],['Figyelmeztető jelek','Az étvágytalanság, a nyáladzás, a nedves áll vagy a könnyező szem fogproblémát jelezhet: mielőbb vizsgáltasd meg.'],['Hőmérséklet','Idős korban is fontos a hűvös, száraz hely: az ideális hőmérséklet 10–18 °C.']]},
  i:['Polcok különböző magasságban, de 60 cm-nél nagyobb szabad esés nélkül.','Sima futófelületű, kb. 38 cm átmérőjű futókerék.','Állatonként egy búvóhely: fa házikó vagy gyakran cserélt kartondoboz.','Almafa, nyír vagy juhar rágónak; cédrust és cseresznyefát ne adj.'],
  p:[['Kihullik a szőre, amikor megfogom','Ez védekezés: ha durván vagy szorosan fogják meg, szőrcsomót enged el. Ne szorítsd, és csak akkor emeld fel, ha muszáj.'],['Nem eszik, nyáladzik','Fogprobléma jele lehet, ami csincsillánál gyakori. Mielőbb vidd állatorvoshoz.'],['Hasmenése van','Hasmenés vagy nedves végbéltájék emésztőszervi fertőzést jelezhet. Vidd állatorvoshoz.'],['Rágja a saját szőrét','Stressz vagy unalom jele lehet. Adj több rágnivalót, búvóhelyet és mozgást, és nézd át, mi zavarhatja.'],['Meleg van a lakásban','A meleget rosszul tűri, hőgutát kaphat. Tartsd hűvös, száraz, huzatmentes helyen (ideálisan 10–18 °C), napos ablaktól távol. Ha rosszul van, azonnal hívd az állatorvost.']]},
 goreny:{g:{
  kolyok:[['Harapdálás','A fiatal görény játékból és figyelemért harap. Minden harapás után tedd vissza rövid időre a ketrecébe, következetesen.'],['Kézbevétel','Két kézzel, felülről vedd fel, a hátsó lábait megtámasztva. A durva fogás megijeszti, és harapást válthat ki.'],['Alomra szoktatás','Tedd a tálcát abba a sarokba, amelyet magától választ. Magas falú saroktálca való neki; naponta takarítsd.'],['Oltások','A szopornyica elleni oltás görénynél különösen fontos, mert a betegség többnyire halálos. Az oltási programot az állatorvos állítja össze.']],
  novendek:[['Ivarérés','Kb. 9–12 hónapos korban ivarérett. A nőstény tartós tüzelése vérszegénységhez vezethet, és életveszélyes: az ivartalanítás vagy a hormonimplantátum lehetőségét beszéld meg az állatorvossal.'],['Mozgás','Naponta legalább 2–4 órát mozogjon a ketrecen kívül, felügyelet mellett vagy görénybiztos helyen.'],['Társ','Nagyon társas: a legtöbb görény fajtárssal érzi jól magát.'],['Hám és póráz','Kétrészes görényhámmal sétáltatható. Szoktasd fokozatosan, és vedd fel, ha kutya közeledik.']],
  felnott:[['Napirend','Naponta akár 18 órát alszik, hajnalban és szürkületkor a legaktívabb. Ébren viszont sok játékot és foglalkozást igényel.'],['Görénybiztos lakás','A szivacsos, gumis és puha műanyag tárgyakat (radír, gumigyűrű, lufi) megrágja és lenyeli: ez életveszélyes bélelzáródást okozhat. Zárj el minden rést, amelyen befér.'],['Hőmérséklet','A meleget és a párát rosszul tűri, mert nem izzad: 18–23 °C között tartsd, napos ablaktól és huzattól távol.'],['Ellenőrzés','Évente vidd állatorvoshoz.']],
  idos:[['Gyakoribb ellenőrzés','3–4 éves kor fölött félévente ajánlott állatorvosi vizsgálat.'],['Gyakori betegségek','Idősebb görénynél gyakori a mellékvese-betegség, az inzulinóma és a limfóma. Szőrhullás, fogyás, gyengeség vagy levertség esetén kérj vizsgálatot.'],['Kényelem','Legyen könnyen elérhető az alomtálca, a fekhely és az itató.']]},
  i:['Alagutak, csövek, kartondobozok a bújkáláshoz.','Szórd szét a táp egy részét, hogy keresgélnie kelljen.','Függőágy vagy szövetkuckó az alváshoz.','Szabadon, felügyelet nélkül ne járkáljon a lakásban.'],
  p:[['Harap','Játékból vagy figyelemért harap, főleg fiatalon. Minden harapás után tedd vissza rövid időre a ketrecébe, következetesen. Durván ne bánj vele: az csak több harapást vált ki.'],['A tálca mellé piszkít','Az alkalmi baleset természetes. Tegyél tálcát oda, ahol a dolgát végzi, és naponta takarítsd.'],['Lenyelt valamit','Ha gumit, szivacsot vagy műanyagot nyelt le, azonnal vidd állatorvoshoz: a bélelzáródás életveszélyes, és többnyire sürgős műtétet igényel.'],['Melegben rosszul van','Nem izzad, ezért hőgutát kaphat. Vidd hűvös helyre, és azonnal hívd az állatorvost.'],['Hullik a szőre','Görénynél a szőrhullás mellékvese-betegség jele lehet. Vizsgáltasd meg.']]},
 hullamos:{g:{kolyok:[BIRD_ARR,BIRD_FEAR,BIRD_TAME],
  novendek:[['Kézre lépés','Ebben a korban tanul a legkönnyebben: gyakorold vele naponta a kézre lépést (lásd a Leckéknél).'],['Ivar','A hím viaszhártyája kék, a tojóé rózsaszín vagy barna, a fiatal madáré gyöngyházfényű.'],['Társ','Társas madár: párban vagy csapatban érzi jól magát.'],['Utánzás','Ügyesen utánoz és fütyül; a beszédet sok ismétléssel lehet megtanítani.']],
  felnott:[['Repülés','A repülés a természetes mozgása: naponta repülhessen biztonságos szobában.'],['Fürdés','Rendszeres fürdés vagy permetezés kell a tollazat karbantartásához.'],['Keresgélés','Rejts el eleséget játékba vagy a kalitka aljára tett papírra: a keresgélés leköti.'],BIRD_VET],
  idos:[['Súly','Hajlamos az elhízásra és a zsírdaganatokra: figyeld a súlyát, és tartsd változatosan az étrendjét.'],BIRD_ILL,BIRD_VET]},
  i:['Rágható játék papírból, kartonból, puha fából.','Több ülőrúd, hogy legyen helye a szárnyát csapkodni.','Eleség elrejtve a keresgéléshez.'],
  p:[BIRD_BITE,['Nem akar visszamenni a kalitkába','Tanítsd etetéskor: tegyél különleges falatot az egyik tálkába, kocogtasd meg a rácsot, és mondd mindig ugyanazt a szót.'],['Felborzolt tollal gubbaszt',BIRD_SICK],BIRD_FUME]},
 nimfa:{g:{kolyok:[BIRD_ARR,BIRD_FEAR,BIRD_TAME],
  novendek:[['Kézre lépés','Ebben a korban tanul a legkönnyebben: gyakorold vele naponta a kézre lépést (lásd a Leckéknél).'],['Színeződés és ivarérés','A hím felnőtt színezete kb. 6 hónapos korra alakul ki; 6–12 hónapos kor között ivarérett.'],['Fütty és beszéd','Jól fütyül, és jelre is megtanítható; a hímek néhány szót is megtanulhatnak.'],['Társ','Társas madár: sok foglalkozást vagy madártársat igényel.']],
  felnott:[['Repülés','A repülés a természetes mozgása: naponta repülhessen biztonságos szobában.'],['Fürdés és tollpor','Sok tollport termel: a gyakori fürdés vagy zuhany karbantartja a tollazatát, és csökkenti a port. Napi néhány tüsszentés természetes; a tartós tüsszögés vagy az orrfolyás nem.'],['Tojásrakás','A tojó hím nélkül is rakhat tojást; a tartós tojásrakás megterheli. Ha sokat tojik, kérj állatorvosi tanácsot. Segíthet, ha a nappali megvilágítást egy-két órával rövidíted.'],BIRD_VET],
  idos:[BIRD_ILL,['Változatos étrend','A csak magból álló étrend zsírmájhoz vezethet: idős korban is kapjon granulált tápot és friss zöldséget.'],BIRD_VET]},
  i:['Rágható játék papírból, kartonból, puha fából.','Keresgélés a kalitka alján: papírra szórt eleség vagy elrejtett kölesfürt.','Kalitka, amelyben a szárnyát kitárva is elfér.'],
  p:[BIRD_BITE,['Éjjel megriad és csapkod','Nimfapapagájnál előfordul az éjszakai megriadás, közben megsérülhet. Ha gyakori, beszéld meg madarakhoz értő állatorvossal.'],['Sokat tojik','A tartós tojásrakás megterheli, és tojásvisszatartáshoz vezethet: kérj állatorvosi tanácsot.'],['Felborzolt tollal gubbaszt',BIRD_SICK],BIRD_FUME]},
 kanari:{g:{kolyok:[BIRD_ARR,['Megfigyelni való madár','Megismeri a gazdáját, de a kézbevételt nem szereti: ne erőltesd.']],
  novendek:[['Ének','A hímek énekelnek dallamosabban. Ősszel, télen és tavasszal énekel; a nyári vedlés idején gyakran elhallgat, ez természetes.'],['Ivarérés','Egyéves kora előtt ivarérett.']],
  felnott:[['Repülés','A kalitkában repül: a kalitka hossza fontosabb a magasságánál.'],['Fürdés','Hetente legalább kétszer kínálj fürdővizet.'],['Hőmérséklet','Kb. 24 °C az ideális, de hűvösebbhez is hozzászokik. Huzattól, konyhai gőztől és füsttől védd.'],BIRD_VET],
  idos:[BIRD_ILL,['Szem és toll','Idős kanárinál előfordul szürkehályog és tollciszta: változás esetén kérj vizsgálatot.'],BIRD_VET]},
  i:['Friss zöld a rácsra tűzve.','Fürdőtál hetente többször.','Hinta és több, különböző vastagságú ülőrúd.'],
  p:[['Nem énekel','Nyári vedléskor természetes, hogy elhallgat. Ha más tünet is van (gubbasztás, étvágytalanság), vidd állatorvoshoz.'],BIRD_CATCH,['Felborzolt tollal gubbaszt',BIRD_SICK],BIRD_FUME]},
 pinty:{g:{kolyok:[BIRD_ARR,['Csapatmadár','Rajban él: legalább párban tartsd. Papagájjal ne tedd össze, mert megsebesítheti.']],
  novendek:[['Színeződés','A fiatal díszpintyek néhány hónapos korukra színeződnek ki felnőtt tollazatba.'],['Fészek','Ha fészket és fészekanyagot kapnak, hamar költeni kezdenek: csak akkor adj, ha szaporítani szeretnéd őket.']],
  felnott:[['Repülés','Sok mozgást igényel: hosszú, vízszintes kalitka vagy röpde kell neki, legalább két ülőrúddal. A szárnytollait ne vágd.'],['Hőmérséklet','A 21–27 °C-os szobahőmérséklet megfelelő.'],['Megfigyelni való madár','Kézhez ritkán szelídül; a kézbevétel megterheli.'],BIRD_VET],
  idos:[BIRD_ILL,BIRD_VET]},
  i:['Friss zöld és tojásos lágyeleség a változatosságért.','Fürdési lehetőség.','Annyi ülőrúd, hogy maradjon szabad röptér.'],
  p:[['Tépik egymás tollát','Túlzsúfoltságot vagy agressziót jelez: adj több helyet, vagy válaszd szét őket.'],BIRD_CATCH,['Felborzolt tollal gubbaszt',BIRD_SICK],BIRD_FUME]}});
const BIRD_HOME=(cage)=>[['Kalitka',cage,'Ferplast, Savic, Kerbl'],['Hely','Olyan szobába tedd, ahol a család tartózkodik, lehetőleg sarokba, a padlónál magasabbra. Huzatos helyre, közvetlenül ablak elé és a konyhába ne kerüljön.'],['Ülőrudak és játékok','Több, különböző ülőrúd, mellé rágható és keresgélős játék. A madár feje ne férjen ki a rácsok között.','Trixie'],['Világítás és alvás','Ha nem éri természetes fény, teljes spektrumú lámpa kell. Az esti rutin legyen mindig ugyanaz; a letakarás nem kötelező.'],['Takarítás','Az aljpapírt naponta vagy kétnaponta cseréld, a tálkákat naponta mosd el, a rácsot hetente tisztítsd.'],['Veszélyek a lakásban',BIRD_HAZ]];
Object.assign(HOME,{
 csincsilla:[['Ketrec','Párnak vagy három állatnak legalább 90 × 60 × 120 cm-es (hossz × mélység × magasság), többszintes ketrec kell, polcokkal. A rácsos aljzat mellé legyen tömör pihenőfelület is.'],['Hely és hőmérséklet','Beltéri, jól szellőző, száraz, huzatmentes hely, 10–18 °C között. Napos ablak elé és párás helyiségbe ne tedd.'],['Alom','A papíralapú alom a legjobb. Kezeletlen fenyőforgácsot és vegyszerrel kezelt fát ne használj.'],['Homokfürdő','Sekély tál csincsillahomokkal, kb. 5–10 cm mélyen, naponta 10–20 percre. A homokot legalább hetente cseréld.'],['Kerék és búvóhely','Sima futófelületű, kb. 38 cm átmérőjű kerék, és állatonként egy búvóhely vagy doboz.'],['Takarítás','A ketrecet legalább hetente ürítsd ki, és mosd ki.']],
 goreny:[['Ketrec','Biztonságosan zárható legyen, mert ügyesen megszökik. Legalább 60 × 60 × 45 cm, de minél nagyobb, annál jobb: az ajánlott méret kb. 90 × 90 × 60 cm, több szinttel.'],['Aljzat','Tömör vagy kipárnázott aljzat kell: a csupasz rács megsérti a talppárnáit.'],['Alvóhely','Függőágy vagy szövetkuckó, tiszta törölközővel vagy kis takaróval. Újságpapírt és faforgácsot ne használj; a cédrus mérgező lehet.'],['Alomtálca','Magas falú saroktálca, az alvó- és etetőhelytől távol. Csomósodó almot ne használj.'],['Hőmérséklet','18–23 °C, napos ablaktól és huzattól távol.'],['Itató és tál','Golyós itató vagy nehéz tál, naponta tisztítva.']],
 hullamos:BIRD_HOME('Minél nagyobb, annál jobb; a hossza fontosabb a magasságánál. A legkisebb elfogadható alapterület 46 × 46 cm, az ajánlott méret legalább kb. 90 × 60 × 60 cm. A rácstávolság kb. 1 cm legyen.'),
 nimfa:BIRD_HOME('Legalább 50–60 cm hosszú és széles kalitka kell, de minél nagyobb, annál jobb: férjen el benne kitárt szárnnyal is. A rácstávolság 1,3–1,9 cm legyen.'),
 kanari:BIRD_HOME('Legalább 46 cm hosszú és széles kalitka kell, kb. 1 cm rácstávolsággal; az ajánlott méret legalább kb. 90 × 60 × 60 cm. A hossza fontosabb a magasságánál, mert a kalitkában repül.'),
 pinty:BIRD_HOME('Egy párnak legalább 35 × 35 cm alapterület kell, de a hosszú, vízszintes röpkalitka vagy röpde a jó. A rácstávolság legfeljebb 1,3 cm legyen.')});
{const HBR={csincsilla:{Ketrec:'Ferplast, Savic, Kerbl',Alom:"Cat's Best",'Homokfürdő':'JR Farm, Trixie, Versele-Laga','Kerék és búvóhely':'Trixie'},goreny:{Ketrec:'Ferplast, Savic, Kerbl','Alvóhely':'Trixie','Alomtálca':"Savic, Cat's Best"}};
 for(const k in HBR)HOME[k].forEach(c=>{if(HBR[k][c[0]])c[2]=HBR[k][c[0]]})}
const L_CARRIER={k:'hord',t:'Hordozóba szoktatás',s:['Tedd ki a nyitott hordozót, benne egy kedvenc falattal.','Hagyd, hogy magától menjen be, és jutalmazd, amikor bent van.','Naponta két-három rövid alkalommal gyakorolj, több napon át.','Csak akkor csukd rá az ajtót, ha már nyugodtan bent marad.'],tip:'Így az állatorvosi út és az utazás kevésbé viseli meg.'};
const PARROT_LES=[{k:'szelid',t:'Szelídítés',st:['kolyok','novendek'],s:['Ülj a kalitka mellé, és beszélj hozzá nyugodtan.','Tegyél kedvenc falatot (pl. fürtös kölest) a tálkájába, amikor ott vagy.','Később kínáld a falatot a kezedből, a rácson át, majd a nyitott ajtón át.','Kalitkán kívül csak akkor gyakorolj, amikor már megbízik benned.'],tip:'Ha sziszeg, liheg vagy elhátrál, lassíts: a megijedt madár csíp.'},
 {k:'kezre',t:'Kézre lépés',s:['Nyomd az ujjad finoman a mellkasához, közvetlenül a lába fölé.','Amikor rálép, mondd mindig ugyanazt, például: „Lépj fel!”','Ismételd, minden alkalommal kicsit magasabbra emelve.','Jutalmul adj falatot, vagy tedd vissza egy magas, biztonságos helyre.','Ha fél az ujjadtól, pálcával vagy ülőrúddal kezdd.'],tip:'Kezdetben öt perc elég, később fokozatosan növeld. Azonnal jutalmazz, a próbálkozást is.'},
 {k:'gyere',t:'Behívás',s:['Kezdd néhány centiről: tartsd elé az ujjad és egy falatot.','Mozgasd meg az ujjad, és mondd: „Gyere ide!”','Ha odajön, azonnal jutalmazd.','Fokozatosan növeld a távolságot.'],tip:'Játékos, nyugodt alkalmakkal gyakorolj; kerüld a gyors kézmozdulatot.'},
 {k:'kalitka',t:'Vissza a kalitkába',s:['Etetéskor gyakorold.','Tegyél különleges falatot az egyik tálkába.','Kocogtasd meg a rácsot, és mondd mindig ugyanazt a szót.','Amikor bemegy, hagyd nyugodtan enni.'],tip:'A kalitkába tétel ne legyen büntetés: akkor nem megy be szívesen.'},L_CARRIER];
Object.assign(LESSONS,{
 csincsilla:[{k:'kez',t:'Kézhez szoktatás',st:['kolyok','novendek'],s:['Az első napokban csak ülj a ketrec mellé, és beszélj hozzá halkan.','Kínálj falatot mindig ugyanazzal a hanggal, hogy összekösse a hangot a jutalommal.','Kb. egy hét után simogasd meg óvatosan a mellkasát vagy a vállát.','Csalogasd falattal a tenyeredre, és hagyd, hogy magától lépjen rá.'],tip:'Csak akkor emeld fel, ha muszáj, és ne szorítsd: szőrt enged el.'},L_CARRIER],
 goreny:[{k:'alom',t:'Alomra szoktatás',st:['kolyok','novendek'],s:['Figyeld meg, melyik sarkot választja, és oda tedd a magas falú tálcát.','A kifutóban is legyen tálca abban a sarokban, ahová jár.','Ha a tálcát használta, azonnal dicsérd meg, és adj egy falatot.','A tálcát naponta takarítsd.'],tip:'Az alkalmi baleset természetes.'},
  {k:'harap',t:'Harapás leszoktatása',st:['kolyok','novendek'],s:['Ha játék közben megharap, azonnal hagyd abba a játékot.','Tedd vissza rövid időre a ketrecébe.','Minden alkalommal ugyanígy tégy: a következetesség a lényeg.'],tip:'Durván ne bánj vele: az megijeszti, és több harapást vált ki.'},
  {k:'ham',t:'Hám és póráz',s:['Kétrészes görényhámot használj.','Előbb a lakásban add rá rövid időre, jutalommal.','Ha megszokta, csatold rá a pórázt, és kövesd, amerre megy.','Kint csendes helyen kezdj; ha kutya közeledik, vedd fel.'],tip:'Forgalmas helyet kerülj, amíg nem szokta meg az embereket.'},L_CARRIER],
 hullamos:PARROT_LES,nimfa:PARROT_LES});
const PARROT_PLAY={need:{all:'A repülés a természetes mozgása: naponta repülhessen biztonságos szobában (zárt ablak, kikapcsolt tűzhely, letakart tükör, felügyelet).'},games:['Rágható játék papírból, kartonból, puha fából','Keresgélés: elrejtett eleség játékban vagy papíron','Hinta és létra','Fürdőtál vagy permetezés'],engage:'A tanítás is játék: rövid, nyugodt, játékos alkalmakkal gyakorolj, jutalommal. Büntetést ne alkalmazz, és ne hordd a válladon.'};
Object.assign(PLAY,{
 csincsilla:{need:{all:'Nagyon mozgékony, ugró-mászó állat: sok vízszintes és függőleges hely kell neki. Naponta legalább egyszer mozoghasson felügyelet mellett, csincsillabiztos helyen.'},games:['Ugrálás polcról polcra','Kartondoboz és cső alagútnak','Almafaág és fa rágójáték','Elrejtett széna, hogy keresgélnie kelljen'],engage:'Este foglalkozz vele, amikor magától aktív. Napközben hagyd aludni, a ketrec álljon csendes helyen.'},
 goreny:{need:{kolyok:'Rövid, gyakori játék sok alvással. Csak felügyelet mellett engedd ki: mindent megrág, és mindenhová bebújik.',all:'Naponta legalább 2–4 óra ketrecen kívüli mozgás kell neki, felügyelet mellett vagy görénybiztos helyen.',idos:'Kevesebbet mozog és többet alszik, de naponta mozogjon a saját tempójában.'},walk:'Hámmal és pórázzal sétáltatható, fokozatos szoktatás után.',games:['Alagút és cső','Kartondoboz, papírzacskó','Bújócska és kergetőzés','Szétszórt táp keresése'],engage:'Naponta többször, rövidebb alkalmakkal játssz vele, amikor ébren van. Szivacsos, gumis vagy puha műanyag játékot ne adj neki, mert lenyeli.'},
 hullamos:PARROT_PLAY,nimfa:PARROT_PLAY,
 kanari:{need:{all:'A kalitkában repül: hosszú kalitka kell, amelyben van szabad röptere.'},games:['Fürdőtál hetente legalább kétszer','Hinta','Friss zöld a rácsra tűzve'],engage:'Megfigyelni való madár: beszélj hozzá, de ne erőltesd a kézbevételt.'},
 pinty:{need:{all:'Sok mozgást igényel: hosszú, vízszintes kalitkában vagy röpdében tartsd, és a szárnytollait ne vágd.'},games:['Fürdési lehetőség','Friss zöld és tojásos lágyeleség','Több ülőrúd, szabad röptérrel'],engage:'Megfigyelni való madár: a társaságot a fajtársai adják, a kézbevétel megterheli.'}});
/* ---------- utazás és szállítás ---------- */
const TR_HEAT=['Meleg','A meleget rosszul tűri: nyáron hűtött autóban, a legmelegebb órákat kerülve szállítsd, és soha ne hagyd az autóban.'];
const TR_HOME=['Ha elutazol','A megszokott helyét és napirendjét szereti: a legjobb, ha megbízható ismerős gondozza otthon.'];
const TR_NOPASS=n=>['Külföldre',`${n} nem adnak ki uniós kisállatútlevelet: a célország saját szabályai érvényesek. Indulás előtt kérdezd meg a célország hatóságát vagy a Nébihet.`];
const TR_EU=n=>[['Külföldre az EU-n belül',`${n} mikrochip, érvényes veszettség elleni oltás és kisállatútlevél kell. Az oltás legkorábban 12 hetes korban adható, és az alapoltás után 21 nappal válik érvényessé, így az állat legkorábban 15 hetes korában utazhat. Az útlevelet szolgáltató állatorvos állítja ki.`],['Mire figyelj még','Egy gazda legfeljebb öt állatot vihet nem kereskedelmi céllal. EU-n kívüli országnál további feltételek (pl. vérvizsgálat és várakozási idő) lehetnek.']];
const TR_SMALL=n=>[['Állatorvoshoz','Zárt, jól szellőző hordozóban vidd, szénával és búvóhellyel.'],TR_HEAT,TR_HOME,TR_NOPASS(n)];
const TR_BIRD=[['Hordozó','Madaranként egy hordozó kell: hosszú útra kemény falú, rövid útra puha falú is megfelel. Friss víz mindig legyen benne.'],['Szoktatás','Előre szoktasd a hordozóhoz, naponta két-három rövid alkalommal, több napon át.'],['Ha elutazol','Rövidebb időre a legjobb, ha megbízható ismerős gondozza otthon, a megszokott helyén.'],
 ['Külföldre az EU-n belül','Madárra nem adnak ki kisállatútlevelet. A Nébih tájékoztatója szerint a gazdájával utazó, nem eladásra szánt madárhoz (legfeljebb 5 madárig) tagállamok között nem kell állategészségügyi bizonyítvány, de kell egyedi jelölés (pl. lábgyűrű vagy mikrochip) és a tulajdont igazoló okmány (pl. számla vagy adásvételi szerződés).'],['EU-n kívüli ország','Harmadik országnál hatósági állatorvosi bizonyítvány és karantén is szükséges lehet: kérdezd a Nébihet.']];
const TRIP={
 kutya:[['Autóban','Szállítóboxban, rögzített hordozóban vagy biztonsági hámmal utazzon. Hosszabb úton tarts szünetet, és legyen nála víz.'],['Meleg','Soha ne hagyd az álló autóban: a zárt autó percek alatt felforrósodik.'],...TR_EU('Kutyához'),['Galandféreg elleni kezelés','Finnországba, Írországba, Máltára, Norvégiába és Észak-Írországba utazó kutyának az érkezés előtt 24–120 órával állatorvos által adott galandféreg elleni kezelés is kell.']],
 macska:[['Hordozó','Zárt, stabil hordozóban szállítsd, benne ismerős szagú takaróval. Autóban rögzítsd a hordozót.'],['Meleg','Soha ne hagyd az álló autóban: a zárt autó percek alatt felforrósodik.'],...TR_EU('Macskához')],
 goreny:[['Hordozó','Zárt, szellőző hordozóban szállítsd, puha takaróval. Állatorvoshoz is ebben vidd.'],['Meleg','Nem izzad, a meleget rosszul tűri: nyáron hűtött autóban szállítsd, és soha ne hagyd az autóban.'],...TR_EU('Vadászgörényhez, ahogy a kutyához és a macskához is,')],
 nyul:TR_SMALL('Nyúlra'),tengerimalac:TR_SMALL('Rágcsálóra'),horcsog:TR_SMALL('Rágcsálóra'),
 csincsilla:[['Állatorvoshoz','Zárt, jól szellőző hordozóban vidd, szénával és búvóhellyel. Előre szoktasd a hordozóhoz.'],['Meleg','A meleget rosszul tűri, hőgutát kaphat: nyáron hűtött autóban, a legmelegebb órákat kerülve szállítsd, és soha ne hagyd az autóban.'],TR_HOME,TR_NOPASS('Rágcsálóra')],
 hullamos:TR_BIRD,nimfa:TR_BIRD,kanari:TR_BIRD,pinty:TR_BIRD};
/* ---------- utazás modul: közlekedés, repülés, panzió, útra kész lista (2026. október) ----------
   Csak a szolgáltatók saját oldaláról vett szabályok, ár nélkül (a díjak gyakran változnak). Átnézve: 2026. október 12.
   A jegyzet és a források: a projekt petvia-utazas.md dokumentuma. */
/* csak emlősöknél és madaraknál (hüllők, kétéltűek, halak, gerinctelenek: későbbi kör) */
const TRIP_ON=k=>['emlos','madar'].includes(grp({species:k.split(':')[0]}));
const TRIP_KIND=k=>k==='kutya'?'dog':['hullamos','nimfa','kanari','pinty'].includes(k)?'bird':'box';
const TRANSPORT={
 dog:[['Vonat (belföld)','Szájkosárral és pórázon utazhat, kutyajegy vagy kutya országbérlet kell hozzá. Egy utas legfeljebb két kutyát vihet, az ülésre nem ülhet. A 20 kg-nál nehezebb kutya csak a kocsi peronján vagy a motorvonat többcélú terében utazhat. Helyjegyes vonatra (pl. IC) csak egy, legfeljebb 20 kg-os kutya vihető, 2. osztályra. Vidd magaddal az egy évnél nem régebbi veszettség elleni oltás igazolását (3 hónaposnál fiatalabb kölyöknél nem kell, ha a kora egyértelmű). Országbérlettel, Pest megyebérlettel vagy Budapest-bérlettel egy kutya Budapesten belül díjmentesen utazik vonaton, buszon és HÉV-en.','mavBel'],
  ['Távolsági busz (Volánbusz)','Szájkosárral és pórázon, a kísérő felelősségére utazhat, buszonként egyszerre egy kutya. Díjköteles. Az oltási könyvet vagy a kisállatútlevelet fel kell tudnod mutatni.','mavBel'],
  ['Budapesten (BKK)','Hordozó nélkül pórázon és felcsatolt szájkosárral utazhat (a „halti” szájszíj nem elég). Kis kutya zárt hordozóban díjmentesen utazik. Budapesten belül érvényes bérlettel egy kutya ingyen utazik, egyébként jegyet kell váltani neki. Egy utas egy kutyát vihet, az ülésre nem ülhet, mozgólépcsőn vedd kézbe. Az oltási bizonyítványt tartsd magadnál.','bkkDog'],
  ['Nemzetközi vonat','Hordozó nélkül pórázon és szájkosárral, díj ellenében utazhat, de nem minden országban és kocsiban. Első osztályra csak zárt hordozóban vihető. Háló- és fekvőhelyes kocsiba, étkező- és bisztrókocsiba nem vihető.','mavInt'],
  ['Segítő kutya','A vakvezető és segítő kutya díjmentesen utazik vonaton és a BKK járatain, és a fenti korlátozások nagy része nem vonatkozik rá.','mavBel']],
 box:[['Vonat','Zárt hordozóban utazhat, a kézipoggyász méretén belül, 1. és 2. osztályon is. Nem szabadulhat ki a hordozóból, és étkezőkocsiba nem vihető. Beteg állat nem szállítható. Nemzetközi vonaton megfelelően zárható hordozóban díjmentes, de háló- és fekvőhelyes kocsiba nem vihető.','mavBel'],
  ['Távolsági busz (Volánbusz)','Zárt, a kézipoggyász méretét meg nem haladó hordozóban utazhat, utasonként egy. Díjköteles.','mavBel']]};
TRANSPORT.bird=TRANSPORT.box;
/* légitársaságok: [név, forrás, utastér fajai, raktér fajai, összefoglaló] */
const AIR=[
 ['Wizz Air','airWizz',[],[],'Állatot nem szállít, csak vakvezető kutyát: járatonként egyet, előzetes bejelentéssel, legalább 48 órával indulás előtt elküldött iratokkal.'],
 ['Ryanair','airRyan',[],[],'Állatot nem szállít, csak vakvezető és segítő kutyát, bizonyos útvonalakon.'],
 ['Lufthansa','airLH',['kutya','macska'],['kutya','macska'],'Utastérben kis kutya vagy macska utazhat: hordozóval együtt legfeljebb 8 kg, a hordozó legfeljebb 55 × 40 × 23 cm, az állat legalább 12 hetes (Németországba, onnan vagy rajta át 15 hetes). A nehezebb kutya és macska a légkondicionált raktérben utazik. Legkésőbb 72 órával indulás előtt be kell jelenteni. A rövid orrú fajtákra külön szabály vonatkozik.'],
 ['KLM','airKLM',['kutya','macska'],['kutya','macska'],'Utastérben csak kutya és macska utazhat, utasonként egy: hordozóval együtt legfeljebb 8 kg, a hordozó legfeljebb 46 × 28 × 24 cm. Raktérben is szállítják, de nem minden géptípuson. Legalább 48 órával indulás előtt foglalni kell, a hely korlátozott.'],
 ['Turkish Airlines','airTK',['kutya','macska','hullamos','kanari'],['kutya','macska','hullamos','kanari'],'Utastérben kutya, macska és kis énekesmadár (pl. hullámos papagáj, kanári) utazhat: hordozóval együtt legfeljebb 8 kg, a hordozó legfeljebb 40 × 30 × 23 cm. Raktérben is szállítják, hordozóval együtt legfeljebb 50 kg-ig. A foglaláshoz a weboldalon vagy az appban add hozzá.'],
 ['LOT','airLOT',['kutya','macska','goreny'],['kutya','macska','goreny'],'Utastérben kutya, macska vagy görény utazhat: hordozóval együtt legfeljebb 8 kg, legalább 3 hónapos. A hordozó mérete a géptípustól függ (55 × 40 × 20 vagy 45 × 30 × 20 cm). Raktérben is szállítják, de rövid orrú kutya- és macskafajta (és ilyen keverék) nem utazhat a raktérben. Legkésőbb 12 órával indulás előtt foglalható, a hely korlátozott.']];
const airVerdict=(a,k)=>!a[2].length&&!a[3].length?['Nem visz állatot','no']:a[2].includes(k)?['Utastérben is','ok']:a[3].includes(k)?['Csak raktérben','mid']:['Ezt a fajt nem viszi','no'];
const TRIP_LIST={
 dog:['Oltási könyv vagy kisállatútlevél, érvényes veszettség elleni oltással','Mikrochip (külföldre kötelező)','Póráz és nyakörv vagy hám, azonosító bilétával','Szájkosár a tömegközlekedéshez','Szállítóbox vagy autós biztonsági hám','Víz és itatótál','Eleség az útra és az ott töltött napokra','Megszokott takaró vagy játék','Rendszeresen szedett gyógyszerei','Zacskó az ürüléknek','A szállás és a közlekedés állatbarát (foglalás előtt ellenőrizve)','Állatorvos és ügyelet a célhelyen'],
 box:['Zárt, jól szellőző hordozó, előre megszoktatva','Víz és eleség az útra','Megszokott takaró a hordozóba','Rendszeresen szedett gyógyszerei','Nyáron: hűtött autó, a legmelegebb órák kerülése','A szállás állatbarát (foglalás előtt ellenőrizve)','Állatorvos a célhelyen'],
 bird:['Madaranként egy hordozó, előre megszoktatva','Friss víz és eleség a hordozóban','Nyáron: hűtött autó, a legmelegebb órák kerülése','Rendszeresen szedett gyógyszerei','A szállás állatbarát (foglalás előtt ellenőrizve)','Madarakhoz értő állatorvos a célhelyen']};
/* a kutyás és macskás, görényes lista kiegészül az uniós iratokkal; a többi fajnál nincs uniós útlevél */
TRIP_LIST.cat=['Oltási könyv vagy kisállatútlevél, érvényes veszettség elleni oltással','Mikrochip (külföldre kötelező)',...TRIP_LIST.box];
/* az utazás modul forrásai az Utazás fül forráslistájához */
const tripSrc=k=>[...(TRIP_KIND(k)==='dog'?['mavBel','mavInt','bkkDog']:['mavBel','mavInt']),'airWizz','airRyan','airLH','airLH2','airKLM','airTK','airLOT','airLOT2'];
const tripListOf=k=>TRIP_LIST[['macska','goreny'].includes(k)?'cat':TRIP_KIND(k)];
function tripMore(p,k){
  const kind=TRIP_KIND(k),src=id=>`<p style="margin:8px 0 0"><a class="lnk" href="${esc(SRC[id][1])}" target="_blank" rel="noopener noreferrer">Szabályok: ${esc(SRC[id][0].split(':')[0])} ›</a></p>`;
  const c=S.settings.city||'',q=kind==='dog'||k==='macska'?'állatpanzió':'kisállat panzió';
  const done=p.tripChk||{},list=tripListOf(k),n=list.filter((_,i)=>done[i]).length;
  return`<h2>Tömegközlekedéssel</h2>${TRANSPORT[kind].map(([t,d,id])=>`<div class="card guide"><b>${t}</b><p>${d}</p>${src(id)}</div>`).join('')}
  <h2>Repülővel</h2><p class="sub" style="margin:-4px 0 10px">A Budapestről induló nagy légitársaságok szabályai. A feltételek és a díjak gyakran változnak, foglalás előtt mindig nézd meg a légitársaság oldalán. Külföldi úthoz az uniós iratok is kellenek (lásd fent).</p>
  ${AIR.map(a=>{const[v,cl]=airVerdict(a,k);return`<details class="acc air"><summary>${a[0]} <span class="tag av-${cl}">${v}</span></summary><p>${a[4]}</p>${src(a[1])}</details>`}).join('')}
  <h2>Ha nem viheted magaddal</h2><p class="sub" style="margin:-4px 0 10px">Írd be a településed, és a Google Térkép megmutatja a közeli ${q===`állatpanzió`?'állatpanziókat':'kisállat-panziókat'}. A Petavira nem ajánl és nem tárol panziókat: nézd meg személyesen, és kérdezz rá az oltási feltételekre.</p>
  <label class="f"><span>Település</span><input id="cityIn" value="${esc(c)}" maxlength="60" placeholder="pl. Szeged vagy Budapest XI. kerület" autocomplete="address-level2"></label>
  <div id="mapBtns"><a class="btn ghost" data-q="${q}" target="_blank" rel="noopener noreferrer" ${c?`href="${esc(mapUrl(q,c))}"`:'aria-disabled="true"'}>Panzió keresése a térképen</a></div>
  ${placesSec(p,PLACES[p.species]&&PLACES_TXT[p.species].t+' helyek útközben')}
  <h2>Útra kész lista</h2><p class="sub" style="margin:-4px 0 6px" id="tripCnt">${n} / ${list.length} kész</p>
  <div class="card" id="tripList">${list.map((t,i)=>`<label class="ck"><input type="checkbox" data-act="tripChk" data-i="${i}"${done[i]?' checked':''}><span>${t}</span></label>`).join('')}
  <button class="btn text" style="margin-top:6px" data-act="tripReset">Lista ürítése</button></div>`}
/* ---------- források: az útmutatók számadatai innen származnak ---------- */
const SRC={
 dapMob:['Dog Aging Project: Mobility Tips and Tricks for Senior Dogs','https://dogagingproject.org/mobility-tips-and-tricks-for-senior-dogs/'],
 vcaChinF:['VCA Animal Hospitals: Chinchillas – Feeding','https://vcahospitals.com/know-your-pet/chinchillas---feeding'],vcaChinO:['VCA Animal Hospitals: Chinchillas – Owning','https://vcahospitals.com/know-your-pet/chinchillas-owning'],
 rspcaChin:['RSPCA: Creating a Good Home for Chinchillas','https://www.rspca.org.uk/adviceandwelfare/pets/rodents/chinchillas/environment'],merckChin:['Merck Veterinary Manual: Providing a Home for a Chinchilla','https://www.merckvetmanual.com/all-other-pets/chinchillas/providing-a-home-for-a-chinchilla'],
 bcChin:['Blue Cross: Chinchilla Care Guide','https://www.bluecross.org.uk/advice/chinchilla/chinchilla-care'],
 vcaFerF:['VCA Animal Hospitals: Feeding Ferrets','https://vcahospitals.com/know-your-pet/feeding-ferrets'],vcaFerH:['VCA Animal Hospitals: Ferrets – Housing','https://vcahospitals.com/know-your-pet/ferrets---housing'],
 merckFer:['Merck Veterinary Manual: Providing a Home for a Ferret','https://www.merckvetmanual.com/all-other-pets/ferrets/providing-a-home-for-a-ferret'],merckFer2:['Merck Veterinary Manual: Special Considerations for Ferrets','https://www.merckvetmanual.com/all-other-pets/ferrets/special-considerations-for-ferrets'],
 lafFer:['LafeberVet: Basic Information Sheet – Ferret','https://lafeber.com/vet/basic-information-for-ferrets/'],bcFer:['Blue Cross: Caring for Your Ferret','https://www.bluecross.org.uk/advice/ferret/caring-for-your-ferret'],
 merckBird:['Merck Veterinary Manual: Management of Pet Birds','https://www.merckvetmanual.com/exotic-and-laboratory-animals/pet-birds/management-of-pet-birds'],merckTox:['Merck Veterinary Manual: Toxicoses of Pet Birds','https://www.merckvetmanual.com/exotic-and-laboratory-animals/pet-birds/toxicoses-of-pet-birds'],
 rspcaBirdF:['RSPCA: What to Feed Your Pet Bird','https://www.rspca.org.uk/adviceandwelfare/pets/birds/diet'],rspcaBirdT:['RSPCA: How to Train Your Pet Bird','https://www.rspca.org.uk/adviceandwelfare/pets/birds/training'],
 petmdBird:['PetMD: Foods That Are Toxic to Birds','https://www.petmd.com/bird/foods-are-toxic-birds'],vcaHaz:['VCA Animal Hospitals: Household Hazards and Dangers to Birds','https://vcahospitals.com/know-your-pet/household-hazards-and-dangers-to-birds'],
 lafBudgie:['LafeberVet: Basic Information Sheet – Parakeet','https://lafeber.com/vet/basic-information-sheet-for-the-parakeet/'],lafTiel:['LafeberVet: Basic Information Sheet – Cockatiel','https://lafeber.com/vet/basic-information-sheet-for-the-cockatiel/'],lafTiel2:['Lafeber: Cockatiel – Personality, Food & Care','https://lafeber.com/pet-birds/species/cockatiel/'],
 lafCanary:['LafeberVet: Basic Information Sheet – Canary','https://lafeber.com/vet/basic-information-sheet-for-the-canary/'],lafFinch:['LafeberVet: Basic Information Sheet – Finch','https://lafeber.com/vet/basic-information-sheet-for-the-finch/'],lafFinch2:['Lafeber: Finch – Personality, Food & Care','https://lafeber.com/pet-birds/species/finch/'],
 lafHome:['Lafeber: Your Bird’s Home','https://lafeber.com/pet-birds/your-birds-home/'],lafTrain:['Lafeber: Small Bird Taming and Training Basics','https://lafeber.com/pet-birds/small-bird-taming-training-basics/'],lafSwitch:['Lafeber: Switching from Seeds to Pellets','https://lafeber.com/pet-birds/switching-from-seeds-to-pellets-or-to-nutri-berries/'],
 euPets:['Your Europe: utazás kedvtelésből tartott állattal az EU-ban','https://europa.eu/youreurope/citizens/travel/carry/pets-and-other-animals/index_en.htm'],nebihPets:['Nébih: Kedvtelésből tartott állatok utaztatása','https://portal.nebih.gov.hu/-/kedvtelesbol-tartott-allatok-utaztatasara-vonatkozo-tajekoztato'],
 nebihBirds:['Nébih: Fogságban tartott madarak szállításának feltételei','https://portal.nebih.gov.hu/-/fogsagban-tartott-madarak-szallitasanak-utaztatasanak-mozgatasanak-feltetelei'],
 mavBel:['MÁV-csoport: Állatok és csomagok szállítása belföldi járatainkon','https://www.mavcsoport.hu/node/147148'],mavInt:['MÁV-csoport: Állatok és csomagok szállítása nemzetközi járatainkon','https://www.mavcsoport.hu/node/52061'],
 bkkDog:['BKK: Utazás kutyával','https://bkk.hu/utazasi-informaciok/kozossegi-kozlekedes/utazas-kutyaval/'],
 airWizz:['Wizz Air: Special baggage','https://www.wizzair.com/en-gb/help-centre/booking-information-and-services/baggage/special-baggage'],airRyan:['Ryanair: Does Ryanair carry animals?','https://help.ryanair.com/hc/en-us/articles/12890968181521-Does-Ryanair-carry-animals'],
 airLH:['Lufthansa: Animals as additional carry-on baggage','https://www.lufthansa.com/us/en/tiere-als-handgepaeck'],airLH2:['Lufthansa: Carriage of animals in the cargo hold','https://www.lufthansa.com/us/en/tiere-als-uebergepaeck'],
 airKLM:['KLM: Flying with your pet in the cabin or hold','https://www.klm.com/information/pets/reservation'],airTK:['Turkish Airlines: Traveling with Pets','https://www.turkishairlines.com/en-us/any-questions/traveling-with-pets/'],
 airLOT:['LOT: Animal in the cabin','https://www.lot.com/us/en/journey/special-services/traveling-with-pets/pet-in-cabin'],airLOT2:['LOT: Animal in the baggage hold','https://www.lot.com/us/en/journey/special-services/traveling-with-pets/animal-in-hold']};
const BIRD_SRC_F=['merckBird','rspcaBirdF','lafSwitch','petmdBird'],BIRD_SRC_T=['lafHome','rspcaBirdT','nebihBirds','euPets'],EU_SRC=['euPets','nebihPets'];
const GSRC={kutya:{care:['dapMob'],trip:EU_SRC},macska:{trip:EU_SRC},nyul:{trip:['euPets']},tengerimalac:{trip:['euPets']},horcsog:{trip:['euPets']},
 csincsilla:{food:['vcaChinF','bcChin'],care:['rspcaChin','merckChin','bcChin','vcaChinO'],trip:['rspcaChin','bcChin','euPets']},
 goreny:{food:['vcaFerF','merckFer','lafFer'],care:['merckFer','merckFer2','vcaFerH','lafFer','bcFer'],trip:EU_SRC},
 hullamos:{food:BIRD_SRC_F,care:['lafBudgie','lafHome','lafTrain','rspcaBirdT','vcaHaz','merckTox'],trip:BIRD_SRC_T},
 nimfa:{food:BIRD_SRC_F,care:['lafTiel','lafTiel2','lafHome','lafTrain','rspcaBirdT','vcaHaz','merckTox'],trip:BIRD_SRC_T},
 kanari:{food:[...BIRD_SRC_F,'lafCanary'],care:['lafCanary','lafHome','vcaHaz','merckTox'],trip:BIRD_SRC_T},
 pinty:{food:[...BIRD_SRC_F,'lafFinch','lafFinch2'],care:['lafFinch','lafFinch2','lafHome','vcaHaz','merckTox'],trip:BIRD_SRC_T}};
/* becsukható forráslista az útmutatók alján; a linkek új lapon nyílnak */
const srcBox=(p,part)=>{const base=[...((GSRC[gkey(p)]||{})[part]||[]),...(part==='trip'&&TRIP_ON(gkey(p))?tripSrc(gkey(p)):[])],fx=part!=='trip'&&fishOf(p),ids=fx?[...new Set([...base,...fx.src])]:base;return ids.length?`<details class="acc" style="margin-top:18px"><summary>Források</summary><ul class="srcs">${ids.map(i=>`<li><a href="${esc(SRC[i][1])}" target="_blank" rel="noopener noreferrer">${esc(SRC[i][0])}</a></li>`).join('')}</ul><p class="sub" style="margin:0 0 12px">Az útmutató tájékoztató jellegű, a számadatai ezekből a forrásokból származnak. A források többsége angol nyelvű, és új lapon nyílik meg.</p></details>`:''};
/* ---------- útmutatók, 2/a kör: gyíkok ----------
   Minden számadat forrásból van (lásd SRC és GSRC); ahol a források eltérnek, a szöveg a tartományt adja meg. */
const LZ_GUT='Az eleségrovarokat etetés előtt 24–48 órával tápláld fel jó minőségű eleséggel, és közvetlenül etetés előtt szórd meg kalciumporral.';
const LZ_BADI=['szentjánosbogár (a gyíkokra mérgező)','vadon gyűjtött rovar (növényvédő szer lehet rajta)'];
const LZ_SUPP='A kalcium- és vitaminkészítmény adagolásánál kövesd a gyártó útmutatóját, és egyeztesd hüllőkhöz értő állatorvossal: a túladagolás is árt.';
const LZ_ARR1=['Megérkezés','Az első héten ne vedd kézbe: hagyd megszokni az új helyét. Ha két hét után sem eszik, vidd hüllőkhöz értő állatorvoshoz.'];
const LZ_ARR2=['Megérkezés','Az első két hétben ne vedd kézbe: hagyd megszokni az új helyét. Ha ennyi idő után sem eszik, vidd hüllőkhöz értő állatorvoshoz.'];
const LZ_SHED=['Vedlés','A fiatal állat gyakrabban vedlik. A beragadt bőrt ne húzd le; ha a lábujjain vagy a szeme körül bőr marad, kérj segítséget hüllőkhöz értő állatorvostól.'];
const LZ_MBD=['Csontanyagcsere-betegség','UVB-fény vagy kalcium hiányában alakul ki. Jelei: izomrángás, duzzadt láb, törékeny csontok, deformált végtag, állkapocs vagy gerinc. Sürgősen vidd állatorvoshoz.'];
const LZ_BRUM=['Téli pihenő','A hűvösebb hónapokban kevesebbet ehet és többet alhat (brumáció). Ez természetes, de közben nem fogyhat: mérd rendszeresen a súlyát, és ha fogy, vidd állatorvoshoz.'];
const LZ_OLD=['Idős korban','Lassabb lehet, és kevesebbet ehet. Mérd rendszeresen a súlyát; a tartós étvágytalanságot és a fogyást vizsgáltasd ki hüllőkhöz értő állatorvossal.'];
const LZ_EGG=['Nőstények','A nőstény hím nélkül is rakhat terméketlen tojást. Ilyenkor nedves földdel és homokkal töltött tojóláda kell neki. Ha erőlködik, puffadt a hasa vagy levert, sürgősen vidd állatorvoshoz: a tojásvisszatartás életveszélyes.'];
const LZ_HAND=['Kézbevétel','Két kézzel, alulról emeld fel, mind a négy lábát megtámasztva; ne ragadd meg, és ne lepd meg. Egy alkalom kb. 10–15 perc legyen. Ha hátrál vagy harapni próbál, hagyd békén.'];
const LZ_TAIL=['A farka','Soha ne fogd meg a farkánál: veszély esetén ledobja.'];
const LZ_QMBD=['Remeg, görbül a lába vagy az állkapcsa',LZ_MBD[1]];
const LZ_QSHED=['Rajta maradt a régi bőr','Többnyire az alacsony páratartalom okozza. Ne húzd le: áztasd néhány percig sekély, langyos vízben, és gondoskodj párás búvóhelyről. Ha a lábujjain vagy a szeme körül marad bőr, vidd állatorvoshoz, mert elszoríthatja az ujját.'];
const LZ_QEAT=['Nem eszik','Ellenőrizd hőmérővel a hőmérsékletet: ha hideg van, nem tud emészteni. Új helyen, vedlés előtt és a hűvösebb hónapokban is ehet kevesebbet. Ha fogy, levert, vagy két hétnél tovább nem eszik, vidd hüllőkhöz értő állatorvoshoz.'];
const LZ_QPOOP=['Hasmenése van vagy nem ürít','A rendellenes ürülék fogyással együtt parazitákra utalhat; a székrekedés oka lehet lenyelt aljzat is. Vidd hüllőkhöz értő állatorvoshoz, és vigyél friss ürülékmintát.'];
const LZ_TAME={k:'kez',t:'Kézhez szoktatás',s:['Az első héten ne vedd kézbe: hagyd megszokni az új helyét.','Közelíts lassan, oldalról, és hagyd, hogy lásson; felülről ne nyúlj rá.','Két kézzel, alulról emeld fel, mind a négy lábát megtámasztva. Ne szorítsd.','Alacsonyan, puha felület fölött tartsd, alkalmanként kb. 10–15 percig.','Ha hátrál, menekül vagy harapni próbál, tedd vissza, és próbáld újra máskor.'],tip:'A farkánál soha ne fogd meg.'};
const TR_REP=(big,cites)=>[['Állatorvoshoz',big?'Jól szellőző, biztosan zárható, nagy műanyag ládában vidd, puha, nedvszívó papírral kibélelve.':'Jól szellőző, zárható műanyag dobozban vidd, puha, nedvszívó papírral kibélelve.'],
  ['Hőmérséklet','Hidegben hüllőknek való hőpárnával tartsd melegen, de vigyázz, hogy ne melegedjen túl. Az út legyen minél rövidebb, és soha ne hagyd az autóban.'],
  ['Ha elutazol','A terráriumot ne vidd magaddal: a legjobb, ha megbízható ismerős gondozza otthon. Hagyd meg neki írásban az etetés és a permetezés rendjét, és ellenőrizd előre az időzítőket és a termosztátot.'],
  ...(cites?[['Papírok','A faj a CITES hatálya alá tartozik: a származási igazolást őrizd meg, és külföldi út előtt kérdezd meg a természetvédelmi hatóságot, kell-e engedély.']]:[]),TR_NOPASS('Hüllőre')];
const GECKO_FOOD=n=>({h:'Az étrend alapja',base:['Rovarevő: csak eleségrovart eszik, pl. tücsköt, csótányt, sáskát, lisztkukacot, selyemhernyót. Minél változatosabb, annál jobb.','Az eleségrovar ne legyen nagyobb a gekkó fejénél.','Egy etetésre a testhossza minden 2,5 centiméterére kb. 2 rovart adj, vagy annyit, amennyit 15 perc alatt megeszik.',LZ_GUT,'Sekély tálban mindig legyen friss víz; naponta cseréld.'],
  freq:{kolyok:'Naponta etesd.',novendek:'Eleinte naponta, majd ahogy nő, 2–3 naponta etesd.',felnott:'2–3 naponta etesd; ha a farka már vastagabb a nyakánál, elég 5 naponta.',idos:'2–3 naponta etesd; ha a farka vastagabb a nyakánál, elég 5 naponta. Mérd rendszeresen a súlyát.'},
  sw:false,bad:['viaszmolylárva csak ritkán (zsíros)',...LZ_BADI],extra:n});
Object.assign(FOOD,{
 leopardgekko:GECKO_FOOD('Érdemes a terráriumban kis tálka tiszta kalciumport is tartani. '+LZ_SUPP+' UVB-fény nélkül D3-vitamint is tartalmazó kalciumpor kell.'),
 zsirfarkugekko:GECKO_FOOD(LZ_SUPP+' UVB-fény nélkül D3-vitamint is tartalmazó kalciumpor kell.'),
 agama:{h:'Az étrend alapja',base:['Mindenevő: fiatalon több rovart, felnőttként több növényt eszik.','Fiatal agámánál az étrend kb. 65%-a élő eleség és 35%-a zöld; 30 cm-es testhossz fölött kb. 40% élő eleség és 60% zöld.','Zöldet naponta kínálj: pl. rukkola, vízitorma, cikória, pitypang, lóhere, útifű, reszelt sütőtök.','Rovarok: tücsök, sáska, csótány, katonalégy-lárva. A rovar ne legyen nagyobb az agáma szájánál.',LZ_GUT,'Gyümölcsöt csak ritkán, jutalomként adj. Sekély tálban mindig legyen friss víz.'],
  freq:{kolyok:'Rovart naponta kétszer, zöldet naponta kínálj.',novendek:'Fiatalon naponta kétszer, utána naponta egyszer etesd; zöldet naponta kínálj.',felnott:'Naponta egyszer etesd: az étrend kb. 40%-a élő eleség, 60%-a zöld. Figyeld a súlyát, mert a túl sok rovartól elhízik.',idos:'Naponta egyszer etesd, több zölddel és kevesebb rovarral. Mérd rendszeresen a súlyát.'},
  sw:false,bad:[...LZ_BADI,'spenót, mángold, céklalevél (gátolják a kalcium felszívódását)','sok káposzta és kelkáposzta','viaszmolylárva és óriás lisztkukac csak ritkán (zsíros)'],extra:LZ_SUPP},
 vitorlasgekko:{h:'Az étrend alapja',base:['Az étrend alapja a gyümölcsevő gekkóknak készült, vízzel kevert táppor.','Mellé eleségrovart is adj (pl. kis tücsök, csótány), kalciumporral megszórva.','A kikevert táp maradékát naponta vedd ki.','Reggel és este permetezd be a terráriumot: a cseppekből iszik. Legyen bent sekély vizes tál is.'],
  freq:{kolyok:'A tápport naponta, rovart hetente 1–2 alkalommal adj.',novendek:'Egyéves korig a tápport naponta, rovart hetente 1–2 alkalommal adj.',felnott:'A tápport 2–3 naponta, rovart hetente egyszer adj.',idos:'A tápport 2–3 naponta, rovart hetente egyszer adj. Mérd rendszeresen a súlyát.'},
  sw:false,bad:['citrusfélék','banán',...LZ_BADI],extra:LZ_SUPP},
 nappaligekko:{h:'Az étrend alapja',base:['Eleségrovar és gyümölcsevő gekkóknak készült táppor együtt adja az étrendet.','A kikevert tápport falra szerelt etetőpolcon kínáld, ne a talajon.','A rovarokat minden etetés előtt szórd meg kalciumporral.','Reggel és este permetezz: a cseppekből iszik. Az etetőpolcon legyen kis vizes tál is.'],
  freq:{kolyok:'Rovart naponta, tápport másnaponta adj.',novendek:'Fél éves korig rovart naponta, tápport másnaponta adj; utána rovart hetente 2–3 alkalommal, tápport hetente egyszer.',felnott:'Rovart hetente 2–3 alkalommal, tápport hetente egyszer adj.',idos:'Rovart hetente 2–3 alkalommal, tápport hetente egyszer adj.'},
  sw:false,bad:LZ_BADI,extra:LZ_SUPP},
 sisakoskameleon:{h:'Az étrend alapja',base:['Rovarevő: tücsök, csótány, sáska, selyemhernyó, légy; minél változatosabb, annál jobb.','A növényekről is csipeget, ezért a ketrecbe csak nem mérgező élő növény kerüljön (pl. hibiszkusz, fikusz).',LZ_GUT,'Tálból nem iszik megbízhatóan: a levelekről nyalja a vizet. Permetezz reggel és este, délután pedig csepegtetővel adj vizet.'],
  freq:{kolyok:'A fiatal kaméleon naponta annyit ehet, amennyit megeszik.',novendek:'A fiatal kaméleon naponta annyit ehet, amennyit megeszik.',felnott:'A felnőtt másnaponta 4–5 rovart kapjon.',idos:'Másnaponta 4–5 rovart kapjon.'},
  sw:false,bad:[...LZ_BADI,'mérgező szobanövény a ketrecben'],extra:'A rovarokat kalciumporral szórd meg; a D3-vitaminos és a multivitaminos készítmény ritkábban kell. A pontos rendet egyeztesd hüllőkhöz értő állatorvossal: a túladagolás is árt.'},
 parduckameleon:{h:'Az étrend alapja',base:['Rovarevő: tücsök, csótány, sáska, selyemhernyó, légy; minél változatosabb, annál jobb.',LZ_GUT,'Tálból nem iszik megbízhatóan: a levelekről nyalja a vizet. Permetezz reggel és este, délután pedig csepegtetővel adj vizet.'],
  freq:{kolyok:'A fiatal kaméleon naponta annyit ehet, amennyit megeszik.',novendek:'A fiatal kaméleon naponta annyit ehet, amennyit megeszik.',felnott:'A felnőtt másnaponta kb. 5 rovart kapjon.',idos:'Másnaponta kb. 5 rovart kapjon.'},
  sw:false,bad:LZ_BADI,extra:'A rovarokat kalciumporral szórd meg; a D3-vitaminos és a multivitaminos készítmény ritkábban kell. Az A-vitamin túladagolására érzékeny lehet: a pontos rendet egyeztesd hüllőkhöz értő állatorvossal.'},
 keknyelvuszkink:{h:'Az étrend alapja',base:['Mindenevő. Egyéves korig az étrend kb. 70–80%-a fehérje, utána kb. 50–60%; a többi leveles zöld és zöldség.','Fehérje: rovarok, csiga, tojás, sovány hús, jó minőségű (nem halas) kutya- vagy macskatáp.','Zöldek és zöldségek: pl. pitypang, rukkola, bok choy, sütőtök, zöldbab, sárgarépa.','Gyümölcs legfeljebb az étrend tizede legyen, jutalomként.','Nagy, sekély tálban mindig legyen friss víz.'],
  freq:{kolyok:'Három hónapos korig naponta, utána hetente háromszor etesd.',novendek:'Nyolc hónapos korig hetente háromszor, utána hetente 1–2 alkalommal etesd.',felnott:'Hetente 1–2 alkalommal etesd, és havonta mérd a súlyát: hajlamos az elhízásra.',idos:'Hetente 1–2 alkalommal etesd, és havonta mérd a súlyát.'},
  sw:false,bad:['halas ízesítésű kutya- és macskatáp','vadon gyűjtött csiga (növényvédő szer, paraziták)','sok spenót és kelkáposzta',...LZ_BADI],extra:LZ_SUPP},
 zoldleguan:{h:'Az étrend alapja',base:['Növényevő: az étrend kb. 60%-a sötét leveles zöld, 30%-a más zöldség, legfeljebb 10%-a gyümölcs.','Leveles zöldek: pl. pitypang, római saláta, bok choy, petrezselyem.','Más zöldségek: pl. sütőtök, cukkini, zöldbab, paprika, sárgarépa, édesburgonya, brokkoli.','Az ételt aprítsd fel. Virágot (pl. hibiszkusz) csak nem mérgező fajtából, jutalomként adj.','Nehéz tálban mindig legyen friss víz, és legyen akkora kádja, amelyben megmártózhat. A vizet naponta cseréld.'],
  freqAll:'A fiatal leguánt naponta, a felnőttet naponta vagy másnaponta etesd.',
  sw:false,bad:['kutya- és macskatáp (túl sok bennük a fehérje, a D-vitamin és a zsír)','állati fehérje: felnőttnél legfeljebb az étrend 5%-a','jégsaláta és zeller (alig van bennük tápanyag)','spenót, mángold, céklalevél: csak keveset (gátolják a kalcium felszívódását)','sok káposzta, kelkáposzta és mustárlevél (a pajzsmirigy működését zavarhatja)'],
  extra:'A kalcium- és vitaminkészítmény adagolása az életkortól függ: egyeztesd hüllőkhöz értő állatorvossal.'},
 viziagama:{h:'Az étrend alapja',base:['Főleg rovart eszik: tücsök, csótány, sáska, selyemhernyó, giliszta.','Egy alkalommal annyi rovart adj, amennyit kb. 5 perc alatt megeszik; minden etetésnél szórd meg kalcium- és vitaminporral.','Ahogy nő, egyre több zöldet és zöldséget is kínálj mellé.','Egérfióka és kis hal csak ritkán, jutalomként adható.','Nagy, mély vizes medence kell neki: ebben úszik, és ebből iszik.'],
  freq:{kolyok:'Három hónapos korig rovart naponta, utána rovart és salátát másnaponta adj.',novendek:'Kb. 40 cm-es testhosszig rovart és salátát másnaponta adj; utána rovart 3–5 naponta, salátát naponta.',felnott:'Rovart 3–5 naponta, salátát naponta adj.',idos:'Rovart 3–5 naponta, salátát naponta adj. Figyelj a súlyára: elhízásra hajlamos.'},
  sw:false,bad:[...LZ_BADI,'jutalomfalat (egérfióka, hal) hetente legfeljebb egyszer'],extra:LZ_SUPP}});
const GECKO_CARE=(alone,probs,ideas)=>({g:{kolyok:[LZ_ARR1,['Etetés fiatalon','A fiatal gekkó naponta eszik. Az eleségrovar ne legyen nagyobb a fejénél.'],LZ_SHED],
  novendek:[LZ_HAND,LZ_TAIL,['Aljzat','Fiatal állatnál ne használj laza aljzatot: lenyelheti.']],
  felnott:[alone,LZ_BRUM,['Kondíció','A farkában tartalékol: a vastag farok jó jel, a vékonyodó farok fogyást jelez.'],LZ_EGG],
  idos:[LZ_OLD,['Kondíció','Figyeld a farkát: ha vékonyodik, fogy. Ilyenkor kérj vizsgálatot.']]},
  i:ideas,p:[LZ_QEAT,LZ_QSHED,LZ_QMBD,LZ_QPOOP,...probs]});
Object.assign(CARE,{
 leopardgekko:GECKO_CARE(['Egyedül tartsd','Nincs szüksége társra, és a gekkók megsebezhetik egymást. Két hímet soha ne tarts együtt.'],[['Ledobta a farkát','A farkában tartalékol, ezért a ledobása megterheli. Tartsd tisztán a terráriumot, etesd rendszeresen, és mutasd meg hüllőkhöz értő állatorvosnak.']],['Búvóhely a meleg és a hűvös oldalon is.','Párás búvóhely nedves aljzattal a vedléshez.','Lapos kő a sütkérezőhelyen.','Este és éjszaka aktív: ilyenkor etesd és figyeld.']),
 zsirfarkugekko:GECKO_CARE(['Egyedül tartsd','A legjobb, ha egyedül él: a gekkók megsebezhetik egymást. Két hímet soha ne tarts együtt.'],[['Félénk, elbújik','Természeténél fogva visszahúzódó. Esténként tartsd néhány percig a kezed a terráriumban, és csak rövid alkalmakkal vedd kézbe.']],['Legalább 10 cm mély aljzat, hogy áshasson.','Párás búvóhely a hűvös oldalon.','Este foglalkozz vele, amikor magától aktív.','A leopárdgekkónál párásabb környezetet igényel.']),
 agama:{g:{kolyok:[LZ_ARR1,['Etetés fiatalon','Fiatalon az étrend nagyobb része rovar: naponta kétszer kapjon, zöldet pedig naponta kínálj, hogy megszokja.'],['Aljzat','Fiatal vagy beteg állatnál laza aljzat helyett papírt vagy kőlapot használj.']],
   novendek:[LZ_HAND,LZ_SHED,['Növekedés','Gyorsan nő: figyeld, hogy a terrárium, a hőmérséklet és az UVB-fény megfeleljen a felnőttkori igényeinek.']],
   felnott:[['Egyedül tartsd','Territoriális: az együtt tartott agámák megsebezhetik, akár meg is ölhetik egymást.'],['Étrend felnőttkorban','Felnőttként több zöldet és kevesebb rovart eszik. A túl sok rovartól elhízik.'],LZ_BRUM,LZ_EGG],
   idos:[LZ_OLD]},
  i:['Magasított sütkérezőhely kőből vagy ágból a lámpa alatt.','Ásódoboz nedves homokos földdel.','Búvóhely a hűvös oldalon.','A zöldet lapos tálban, a rovart külön kínáld.'],
  p:[LZ_QEAT,LZ_QSHED,LZ_QMBD,LZ_QPOOP,['Lenyelte az aljzatot','A nem megfelelő aljzat lenyelve bélelzáródást okozhat. Ha nem ürít és nem eszik, vidd állatorvoshoz, és cseréld az aljzatot homokos földre vagy kőlapra.'],['Szortyog, nehezen lélegzik','Légúti fertőzés jele lehet, főleg rosszul szellőző vagy túl párás terráriumban. Ellenőrizd a párát (legfeljebb 60%), és vidd hüllőkhöz értő állatorvoshoz.']]},
 vitorlasgekko:{g:{kolyok:[LZ_ARR1,['Kis terrárium fiatalon','A 12 grammnál kisebb gekkó kezdetben kisebb, kb. 30 × 30 × 30 cm-es terráriumban is tartható.'],LZ_SHED],
   novendek:[['Kézbevétel','Hagyd, hogy magától másszon a kezedre; ne ragadd meg. Egy alkalom kb. 10 perc legyen, alacsonyan, mert ugrik.'],['A farka','Soha ne fogd meg a farkánál: ledobja, és nála a farok nem nő vissza.']],
   felnott:[['Egyedül tartsd','A legjobb, ha egyedül él. Hímet tartósan ne tarts más gekkóval.'],['Hőmérséklet','A túlmelegedés veszélyes rá: a fűtést mindig termosztát szabályozza, a sütkérezőhely ne legyen 29 °C-nál melegebb, és a terrárium ne álljon napos ablaknál.'],LZ_EGG],
   idos:[LZ_OLD]},
  i:['Sok mászóág és növény különböző magasságban.','Etetőpolc a falon a tápnak és a víznek.','Szürkületkor és éjszaka aktív: ilyenkor etesd.','Avar az aljzat tetején búvóhelynek.'],
  p:[LZ_QEAT,['Rajta maradt a régi bőr','Többnyire megeszi a levedlett bőrét. A beragadt bőrt ne húzd le: áztasd sekély, langyos vízben, és dörzsöld le óvatosan. Tartós gond esetén vidd állatorvoshoz, mert elszoríthatja az ujját.'],LZ_QMBD,['Nem tapad a talpa','Alacsony páratartalom vagy hiányos táplálás jele lehet. Ellenőrizd a párát és az étrendet; ha nem javul, vidd állatorvoshoz.'],['Lóg a farka','A „lógó farok” a kevés mászóhely következménye lehet: adj több ágat és növényt, és mutasd meg hüllőkhöz értő állatorvosnak.']]},
 nappaligekko:{g:{kolyok:[LZ_ARR2,['Etetés fiatalon','Fél éves korig rovart naponta, tápport másnaponta kapjon.'],LZ_SHED],
   novendek:[['Ne fogd meg','Nagyon vékony a bőre: ha megragadják, elszakad, és védekezésül le is vetheti. Kézből vagy csipeszből etetheted, de ne vedd kézbe.'],['Gyors és ügyes','Üvegen is fut: a terrárium ajtaját mindig csukd be, és etetéskor figyelj, hogy ne szökjön ki.']],
   felnott:[['Társ','Ha nem szaporítasz, tarts egyetlen gekkót vagy csak nőstényeket; több állatnak arányosan nagyobb terrárium kell.'],['UVB-fény','Nappal aktív: erős UVB-fény nélkül csontanyagcsere-betegség alakul ki.'],LZ_EGG],
   idos:[LZ_OLD]},
  i:['Függőleges és ferde bambuszrudak, ágak a sütkérezéshez.','Élő növények a pára megtartásához.','Etetőpolc a falon a tápnak és a víznek.','Kirakatállat: figyelni jó, fogdosni nem való.'],
  p:[LZ_QEAT,LZ_QMBD,['Megsérült a bőre','A bőre könnyen szakad; a seb többnyire begyógyul, de a helye világosabb marad. Tartsd tisztán a terráriumot, ne fogd meg, és ha a seb nagy vagy gyulladt, vidd állatorvoshoz.'],['Megszökött','Ne ragadd meg. Tegyél elé egy átlátszó dobozt, és tereld bele; vagy sötétítsd be a szobát, és várd meg, amíg megnyugszik egy felületen.']]},
 sisakoskameleon:{g:{kolyok:[LZ_ARR2,['Etetés fiatalon','A fiatal kaméleon naponta annyit ehet, amennyit megeszik. A rovarokat külön edényben kínáld, hogy ne bújjanak el.'],['Víz','Tálból nem iszik megbízhatóan: permetezz reggel és este, és adj vizet csepegtetőből.']],
   novendek:[['Ne fogdosd','Kirakatállat: a kézbevétel megterheli. Ha muszáj, hagyd, hogy magától másszon a kezedre vagy egy ágra; soha ne fogd le, és ne rántsd le az ágról.'],['Ivarérés','4–8 hónapos korában ivarérett.'],LZ_SHED],
   felnott:[['Egyedül tartsd','Magányos állat: ketrecenként egy kaméleon éljen.'],['Nőstények','A nőstény hím nélkül is rak tojást, fészekaljanként akár 20–70-et. Mély, nedves földdel és homokkal töltött tojóláda kell neki. Ha erőlködik vagy levert, sürgősen vidd állatorvoshoz: a tojásvisszatartás életveszélyes.'],['Kiszáradás','Az alacsony páratartalom és a kevés ivóvíz kiszáradáshoz, majd súlyos vesebetegséghez vezet: a permetezést és a csepegtetőt soha ne hagyd ki.']],
   idos:[LZ_OLD,['Élettartam','A nőstény jellemzően 3–5, a hím 4–6 évig, jó tartás mellett akár 6–8 évig él.']]},
  i:['Sok vízszintes és ferde ág különböző vastagságban.','Sűrű, élő lombozat, ahová elbújhat.','Sütkérezőág kb. 15 cm-rel a ketrec teteje alatt.','A rovarokat külön edényben kínáld, hogy ne bújjanak el.'],
  p:[LZ_QEAT,LZ_QMBD,['Csukva tartja vagy dörzsöli a szemét','A szembetegség kaméleonnál gyakori. Ellenőrizd a permetezést és a csepegtetőt, és mielőbb vidd hüllőkhöz értő állatorvoshoz.'],['Duzzadt az állkapcsa vagy a szája','Szájgyulladás vagy csontanyagcsere-betegség jele lehet: állatorvosi vizsgálat kell.']]},
 parduckameleon:{g:{kolyok:[LZ_ARR2,['Etetés fiatalon','A fiatal kaméleon naponta annyit ehet, amennyit megeszik. A rovarokat külön edényben kínáld, hogy ne bújjanak el.'],['Víz','Tálból nem iszik megbízhatóan: permetezz reggel és este, és adj vizet csepegtetőből.']],
   novendek:[['Ne fogdosd','Kirakatállat: a kézbevétel megterheli. Ha muszáj, hagyd, hogy magától másszon a kezedre vagy egy ágra; soha ne fogd le.'],['Ivarérés','6–9 hónapos korában ivarérett.'],LZ_SHED],
   felnott:[['Egyedül tartsd','Magányos állat: ketrecenként egy kaméleon éljen. A hímek territoriálisak, együtt nem tarthatók.'],['Nőstények','A nőstény hím nélkül is rakhat tojást: mély, nedves földdel és homokkal töltött tojóláda kell neki. Ha erőlködik vagy levert, sürgősen vidd állatorvoshoz.'],['Kiszáradás','Az alacsony páratartalom és a kevés ivóvíz kiszáradáshoz, majd súlyos vesebetegséghez vezet: a permetezést és a csepegtetőt soha ne hagyd ki.']],
   idos:[LZ_OLD,['Élettartam','Rövid életű: a hím legfeljebb kb. 6, a nőstény kb. 3 évig él.']]},
  i:['Sok vízszintes és ferde ág különböző vastagságban.','Sűrű, élő lombozat, ahová elbújhat.','Sütkérezőág kb. 15 cm-rel a ketrec teteje alatt.','A rovarokat külön edényben kínáld, hogy ne bújjanak el.'],
  p:[LZ_QEAT,LZ_QMBD,['Csukva tartja vagy dörzsöli a szemét','A szembetegség kaméleonnál gyakori. Ellenőrizd a permetezést és a csepegtetőt, és mielőbb vidd hüllőkhöz értő állatorvoshoz.'],['Duzzadt az állkapcsa vagy a szája','Szájgyulladás vagy csontanyagcsere-betegség jele lehet: állatorvosi vizsgálat kell.'],LZ_QPOOP]},
 keknyelvuszkink:{g:{kolyok:[LZ_ARR1,['Etetés fiatalon','Fiatalon keveset és gyakran egyen: három hónapos korig naponta.'],LZ_SHED],
   novendek:[LZ_HAND,['Figyelmeztetés','Ha hátrál, sziszeg vagy a kék nyelvét mutatja, fenyegetve érzi magát: várj, és próbáld később.'],LZ_TAIL],
   felnott:[['Egyedül tartsd','Territoriális: az együtt tartott szkinkek megharaphatják, akár meg is ölhetik egymást.'],['Elhízás','Hajlamos az elhízásra: felnőttként hetente 1–2 etetés elég, és havonta mérd a súlyát.'],LZ_BRUM],
   idos:[LZ_OLD,['Élettartam','Jó tartás mellett 15–20 évig vagy tovább él.']]},
  i:['10–15 cm mély aljzat, hogy beáshassa magát.','Búvóhely a meleg és a hűvös oldalon is.','Lapos kő a sütkérezőhelyen.','A rovart és a csigát hagyd, hogy maga keresse meg.'],
  p:[LZ_QEAT,['Rajta maradt a régi bőr','Többnyire az alacsony páratartalom okozza. Áztasd langyos vízben, és ellenőrizd a párát; a lábujjain maradt bőr elszoríthatja az ujját.'],LZ_QMBD,LZ_QPOOP,['Sokat ül a vízben','Atkák, túl meleg vagy túl száraz terrárium jele lehet. Nézd át a bőrét és a hőmérsékletet, és vidd állatorvoshoz.']]},
 zoldleguan:{g:{kolyok:[LZ_ARR2,['Mire vállalkozol','A hím akár 1,8–2,1 méteresre nő, és 15–20 évig él: felnőttként szobányi, egyedileg épített férőhely kell neki. Haladó tartóknak való.'],['Szelídítés','Fiatalon kezdd, türelemmel: hónapokig is eltarthat.']],
   novendek:[['Kézbevétel','Lassan, oldalról közelíts, és alulról emeld fel; felülről soha ne nyúlj rá. A farkánál ne fogd meg: letörhet.'],['Férőhely','A fiatal állat kb. 1,2 × 0,6 × 1,2 méteres terráriuma csak átmeneti: kb. 90 cm-es testhossznál nagyobb kell.'],LZ_SHED],
   felnott:[['Biztonság','A felnőtt leguán harap, karmol, és a farkával csap; a harapása varrást igényelhet. A hím a párzási időszakban kiszámíthatatlan lehet. Gyerek ne foglalkozzon vele felügyelet nélkül.'],['Egyedül tartsd','Territoriális: a hímek együtt nem tarthatók, és más leguánt is megsebezhet.'],['Nőstények','A nőstény hím nélkül is rakhat tojást; a tojásvisszatartás életveszélyes. Ha nem eszik, ás és erőlködik, vidd állatorvoshoz.']],
   idos:[LZ_OLD,['Vese','Idős leguánnál gyakori a vesebetegség. A megfelelő páratartalom és a bőséges ivóvíz segít megelőzni; évente kérj vizsgálatot.']]},
  i:['Vastag, vízszintes ágak és polcok a magasban.','Akkora vizes kád, amelyben megmártózhat.','Naponta permetezz langyos vízzel.','A lakásban csak felügyelettel járjon szabadon; a mérgező szobanövényeket vidd el.'],
  p:[LZ_QEAT,LZ_QSHED,LZ_QMBD,['Agresszív, csapkod a farkával','Fél vagy a területét védi; a hím a párzási időszakban különösen. Ne nyúlj rá felülről, viselj hosszú ujjú ruhát és vastag kesztyűt, és kérj tanácsot hüllőkhöz értő állatorvostól.'],['Lenyelt valamit','A kis, színes tárgyakat és az aljzatot lenyelheti: ez bélelzáródást okozhat. Ha nem ürít és nem eszik, vidd állatorvoshoz.']]},
 viziagama:{g:{kolyok:[LZ_ARR2,['Etetés fiatalon','Három hónapos korig naponta kapjon rovart.'],['Ijedős','Fiatalon nagyon ijedős: lassan mozogj a terrárium körül, és adj neki sok búvóhelyet.']],
   novendek:[['Kézbevétel','Előbb csipeszből etesd, aztán csalogasd a kezedre. Alulról emeld fel, lassan; felülről ne nyúlj rá, és a farkánál ne fogd meg.'],['Orrsérülés','Ha szűk a helye vagy megijed, nekifut az üvegnek, és felsérti az orrát. Nagy, növényekkel sűrűn berendezett terrárium és takart oldalfalak kellenek.'],LZ_SHED],
   felnott:[['Társ','Nem társas állat: a legjobb, ha egyedül él. Csoportnak jóval nagyobb férőhely kell, és két hím nem tartható együtt.'],['Ivarérés','Kb. 2–3 éves korában, 40 cm-es testhossz fölött ivarérett.'],LZ_EGG],
   idos:[LZ_OLD,['Elhízás','Felnőtt és idős korban hajlamos az elhízásra: rovart elég 3–5 naponta adni.']]},
  i:['Vastag, ferde és vízszintes ágak a víz fölött.','Sűrű növényzet búvóhelynek.','Mély vizes medence, amelyben úszhat.','A terrárium három oldalát takard el, hogy ne akarjon átmenni az üvegen.'],
  p:[LZ_QEAT,LZ_QSHED,LZ_QMBD,['Felsértette az orrát','Az üvegnek futástól van. Takard el a terrárium oldalait, adj több búvóhelyet és nagyobb helyet; a sebet mutasd meg állatorvosnak, mert elfertőződhet.'],['Szortyog, nyitott szájjal lélegzik','Légúti fertőzés jele lehet, főleg ha hideg vagy rosszul szellőző a terrárium. Vidd hüllőkhöz értő állatorvoshoz.']]}});
const LZ_UVB_CHG='Az UVB-fényforrást a gyártó ajánlása szerint cseréld: akkor is gyengül, ha még világít.';
const LZ_THERMO='A fűtést termosztát szabályozza, és mindkét oldalon mérj hőmérővel.';
const LZ_BADSUB='Építési homok, kalciumhomok, faforgács, dióhéj- és kukoricacsutka-granulátum ne kerüljön a terráriumba: lenyelve bélelzáródást okozhat.';
const CHAM_HOME=(temp,hum)=>[['Ketrec','Magas, hálós, elöl nyíló ketrec kell neki, legalább 60 × 60 × 120 cm-es, de a nagyobb jobb. A jó szellőzés fontos.','Zoo Med, Exo Terra'],
 ['Hőmérséklet',temp+' A hőmérsékletet a ketrec tetején és alján is mérd.','Exo Terra, Zoo Med'],
 ['Páratartalom és víz',hum+' Permetezz reggel és este, délután csepegtetővel adj vizet; hajnal előtt hidegpárásító is segíthet. A levelekről iszik, tálból nem megbízhatóan.','Exo Terra, Zoo Med'],
 ['UVB-fény','Közepes erősségű (5–6%-os) UVB-fénycső kell a ketrec tetejére, napi 12 órára; a sütkérezőágon az UV-index kb. 3 legyen. '+LZ_UVB_CHG,'Arcadia, Zoo Med, Exo Terra'],
 ['Aljzat','Laza aljzatot ne használj: lenyelheti. A ketrec alja maradjon üres vagy papírral bélelt, és gondoskodj a lecsöpögő víz elvezetéséről.'],
 ['Berendezés','Sok ág különböző vastagságban, és sűrű, nem mérgező élő növényzet (pl. fikusz, hibiszkusz), amely a párát is tartja.','Exo Terra']];
Object.assign(HOME,{
 leopardgekko:[['Terrárium','Egy felnőtt gekkónak legalább 60 × 40 × 30 cm-es terrárium kell, de a nagyobb jobb: az ajánlott méret kb. 90 × 45 × 45 cm. Talajlakó, ezért az alapterület számít.','Exo Terra, Trixie'],
  ['Hőmérséklet','A sütkérezőhelyen a levegő 28–30 °C, a felület 34–36 °C legyen; a hűvös oldalon 21–26 °C. Éjszaka kikapcsolhatod a fűtést; ha a szoba 18 °C alá hűl, pótfűtés kell. '+LZ_THERMO,'Exo Terra, Zoo Med, Trixie'],
  ['Páratartalom és búvóhelyek','A páratartalom 30–40% legyen. Kell egy búvóhely a meleg és egy a hűvös oldalon, valamint egy párás búvóhely nedves aljzattal: ez segíti a vedlést.','Exo Terra, Zoo Med'],
  ['UVB-fény','Gyenge (2–5%-os) UVB-fénycsövet érdemes a meleg oldalra tenni, napi 12 órára; a sütkérezőhelyen az UV-index kb. 0,7–2 legyen. A halvány színváltozatoknak ennél kevesebb kell. '+LZ_UVB_CHG,'Arcadia, Zoo Med, Exo Terra'],
  ['Aljzat','Föld és homok keveréke, agyagos aljzat vagy érdes kőlap való neki, 5–10 cm vastagon. '+LZ_BADSUB,'Exo Terra, Zoo Med'],
  ['Víz és tisztaság','Sekély tálban mindig legyen friss víz a hűvös oldalon; naponta cseréld. Az ürüléket naponta szedd ki.']],
 zsirfarkugekko:[['Terrárium','Egy felnőtt gekkónak kb. 90 × 45 × 45 cm-es terrárium ajánlott; a nagyobb jobb. Talajlakó, ezért az alapterület számít.','Exo Terra, Trixie'],
  ['Hőmérséklet','A meleg búvóhelyen 32–34 °C, a hűvös oldalon 22–25 °C legyen. Télen néhány fokkal hűvösebben tartható (meleg búvóhely kb. 26 °C). '+LZ_THERMO,'Exo Terra, Zoo Med, Trixie'],
  ['Páratartalom és búvóhelyek','A leopárdgekkónál párásabb környezet kell neki: nappal kb. 50–80%, éjszaka magasabb. A hűvös oldalra tegyél párás búvóhelyet nedves aljzattal.','Exo Terra, Zoo Med'],
  ['UVB-fény','Gyenge UVB-fénycsövet érdemes adni, napi 12 órára; a sütkérezőhelyen az UV-index kb. 1–2 legyen. '+LZ_UVB_CHG,'Arcadia, Zoo Med'],
  ['Aljzat','Jó vízelvezetésű, földszerű aljzat való neki, legalább 10 cm vastagon, hogy áshasson. Fél éves kor alatt és karanténban papírtörlőt használj.','Exo Terra, Zoo Med'],
  ['Víz és tisztaság','Sekély tálban mindig legyen friss víz; a tálat hetente fertőtlenítsd. Az ürüléket naponta szedd ki.']],
 agama:[['Terrárium','Egy felnőtt agámának legalább 120 × 60 × 60 cm-es terrárium kell; a nagyobb jobb.','Exo Terra, Trixie'],
  ['Hőmérséklet','A sütkérezőhelyen 38–42 °C (a sütkérező felület hőmérséklete; infrahőmérővel mérd), a hűvös oldalon 22–26 °C legyen; éjszaka ne hűljön 20 °C alá. Ha az agáma nem napozik, és a hűvös oldalon marad, nézd meg, nem túl meleg-e a sütkérezőhely. A háta legalább 25–30 cm-re legyen a sütkérező (hő)lámpától. '+LZ_THERMO,'Exo Terra, Zoo Med'],
  ['Páratartalom','Száraz levegőt igényel: 30–40%, legfeljebb 60%. A tartósan magasabb pára megbetegíti.'],
  ['UVB-fény','Erős, nagy teljesítményű (10–12%-os) UVB-fénycső kell, nem kompakt izzó; a hossza a terráriumnak legfeljebb a fele legyen, és napi 12 órát világítson; a sütkérezőhelyen az UV-index kb. 3–5 legyen, az árnyékban nulla. Hogy ez milyen távolságból jön ki, az a cső típusától, a reflektortól és attól függ, hogy rácson át világít-e (a rács az UVB egy részét elnyeli): a gyártó távolságtáblázatából indulj ki, és UV-index-mérővel ellenőrizd a sütkérezőhelyen. A T8-as cső azonos százaléknál is jóval gyengébb, mint a nagy teljesítményű T5-ös (T5 HO): agámához T5 HO csövet válassz. '+LZ_UVB_CHG,'Arcadia, Zoo Med, Exo Terra'],
  ['Aljzat','Finom homok vagy homokos föld való neki, legalább 10 cm vastagon, vagy érdes kőlap ásódobozzal. '+LZ_BADSUB,'Exo Terra, Zoo Med'],
  ['Víz és tisztaság','Nagy, sekély tálban mindig legyen friss víz a hűvös oldalon. Az ürüléket azonnal szedd ki, a terráriumot havonta tisztítsd ki alaposan.']],
 vitorlasgekko:[['Terrárium','Fán élő gekkó: magas terrárium kell neki, egy felnőttnek legalább 45 × 45 × 60 cm-es.','Exo Terra, Trixie'],
  ['Hőmérséklet','A sütkérezőhelyen 26–29 °C, a hűvösebb részen 20–24 °C, éjszaka 18–22 °C legyen. A túlmelegedés veszélyes rá: termosztát nélkül ne fűtsd.','Exo Terra, Zoo Med'],
  ['Páratartalom','Permetezz reggel és este. A források 40–80% közötti páratartalmat adnak meg: permetezés után magasabb, napközben alacsonyabb. Az aljzat ne ázzon.','Exo Terra'],
  ['UVB-fény','Gyenge-közepes (5–7%-os) UVB-fénycsövet érdemes adni, napi 12 órára; a sütkérezőhelyen az UV-index kb. 0,7–2 legyen. '+LZ_UVB_CHG,'Arcadia, Zoo Med, Exo Terra'],
  ['Aljzat','Nedvességtartó, földszerű aljzat (pl. kókuszrost és föld keveréke) 5–10 cm vastagon, a tetején avarral vagy mohával.','Exo Terra, Zoo Med'],
  ['Berendezés','Sok ág, parafakéreg és növény különböző magasságban, valamint etetőpolc a falon. Ha kevés a mászóhely, a farka deformálódhat.','Exo Terra']],
 nappaligekko:[['Terrárium','Fán élő, mozgékony gekkó: egy felnőttnek legalább 60 × 60 × 120 cm-es, magas terrárium kell.','Exo Terra'],
  ['Hőmérséklet','A sütkérezőhelyen 29–32 °C, a hűvösebb részen 25–28 °C, éjszaka 21–25 °C legyen. '+LZ_THERMO,'Exo Terra, Zoo Med'],
  ['Páratartalom','A páratartalom 40–75% között mozogjon: permetezz reggel és este.','Exo Terra'],
  ['UVB-fény','Nappal aktív, ezért UVB-fény kell neki: a sütkérezőhelyen az UV-index kb. 3–4 legyen. Nyáron napi 13, télen 11 óra világítás ajánlott. '+LZ_UVB_CHG,'Arcadia, Zoo Med, Exo Terra'],
  ['Aljzat','Nedvességtartó aljzat (föld és kókuszrost keveréke), a tetején avarral.','Exo Terra, Zoo Med'],
  ['Berendezés','Függőleges és ferde bambuszrudak, ágak, élő növények és etetőpolc a falon.','Exo Terra']],
 sisakoskameleon:CHAM_HOME('A sütkérezőhelyen kb. 29 °C, a ketrec többi részén 22–25 °C legyen; éjszaka 13–18 °C-ra hűlhet.','Nappal 40–50%, éjszaka 80–100% páratartalom kell.'),
 parduckameleon:CHAM_HOME('A sütkérezőhelyen 29–32 °C, a ketrec többi részén 22–25 °C legyen; éjszaka 15–21 °C-ra hűlhet.','Nappal 50–60%, éjszaka 75–100% páratartalom kell.'),
 keknyelvuszkink:[['Terrárium','Talajlakó gyík: egy felnőttnek legalább 120 × 60 × 60 cm-es, tömör falú terrárium kell; a nagyobb jobb.','Exo Terra, Trixie'],
  ['Hőmérséklet','A sütkérezőhelyen a levegő 30–35 °C, a felület 40–46 °C legyen; a hűvös oldalon 21–27 °C, éjszaka 20–22 °C. '+LZ_THERMO,'Exo Terra, Zoo Med'],
  ['Páratartalom','Az északi kéknyelvű szkinknek 40–60% kell; más alfajok igénye eltérhet, ezt kérdezd meg a tenyésztőtől vagy az állatorvostól. A hűvös oldalon mérd.'],
  ['UVB-fény','UVB-fénycső kell, napi 12 órára; a sütkérezőhelyen az UV-index kb. 3–5 legyen, az albínó változatoknál legfeljebb 3. '+LZ_UVB_CHG,'Arcadia, Zoo Med, Exo Terra'],
  ['Aljzat','Homokos föld 10–15 cm vastagon, hogy beáshassa magát. '+LZ_BADSUB,'Exo Terra, Zoo Med'],
  ['Víz és tisztaság','Nagy, sekély tálban mindig legyen friss víz a hűvös oldalon; naponta cseréld. Az ürüléket naponta szedd ki.']],
 zoldleguan:[['Férőhely','Felnőttként szobányi, egyedileg épített férőhely kell neki: legalább kb. 2 × 1 × 2 méteres, de inkább 3 × 1,5 × 1,8 méteres. Boltban kapható terrárium felnőtt leguánnak nem elég nagy.'],
  ['Hőmérséklet','A sütkérezőhelyen 33–35 °C-os levegő (a felület ennél jóval melegebb lehet), a férőhely többi részén 24–31 °C legyen; éjszaka se hűljön 23 °C alá. '+LZ_THERMO,'Exo Terra, Zoo Med'],
  ['Páratartalom','Nappal 60–80% páratartalom kell: permetezz reggel és este, vagy szerelj fel automata esőztetőt.','Exo Terra'],
  ['UVB-fény','Erős UVB-fénycső kell, napi 12–13 órára; a sütkérezőhelyen az UV-index kb. 3–4 legyen. '+LZ_UVB_CHG,'Arcadia, Zoo Med'],
  ['Aljzat','Nagy szemcséjű, nedvesen tartott aljzat (pl. kókuszháncs-darabok) való neki; az apró szemcséset lenyelheti.','Exo Terra, Zoo Med'],
  ['Berendezés és víz','Vastag ágak és polcok a magasban, valamint akkora vizes kád, amelyben megmártózhat. A vizet naponta cseréld, mert gyakran beleürít.']],
 viziagama:[['Terrárium','Nagy, magas terrárium kell neki: egy felnőttnek legalább kb. 1,8 × 0,9 × 1,8 méteres.'],
  ['Hőmérséklet','A sütkérezőhelyen 32–35 °C, a hűvösebb részen 25–30 °C, éjszaka 21–25 °C legyen. '+LZ_THERMO,'Exo Terra, Zoo Med'],
  ['Páratartalom','Nappal 60–80% páratartalom kell: permetezz reggel és este, vagy szerelj fel automata esőztetőt.','Exo Terra'],
  ['UVB-fény','Erős UVB-fénycső kell; a sütkérezőhelyen az UV-index kb. 3–4 legyen. Nyáron napi 13, télen 11 óra világítás ajánlott. '+LZ_UVB_CHG,'Arcadia, Zoo Med'],
  ['Aljzat','Kb. 10 cm vastag, nedvesen tartott kókuszrost vagy tőzegmoha; havonta cseréld.','Exo Terra, Zoo Med'],
  ['Víz és berendezés','Nagy, mély vizes medence kell, amelyben úszhat; a vizet hetente és szennyeződéskor cseréld. Fölé tegyél vastag ágakat, köré sűrű növényzetet.']]});
const LZ_TAME2=(first,steps)=>({k:'kez',t:'Szelídítés',s:[first,...steps],tip:'A farkánál soha ne fogd meg.'});
Object.assign(LESSONS,{leopardgekko:[LZ_TAME],agama:[LZ_TAME],keknyelvuszkink:[LZ_TAME],
 vitorlasgekko:[{k:'kez',t:'Kézhez szoktatás',s:['Az első héten ne vedd kézbe: hagyd megszokni az új helyét.','Tartsd elé a tenyered, és hagyd, hogy magától másszon rá; ne ragadd meg.','Alacsonyan, puha felület fölött gyakorolj, alkalmanként kb. 10 percig.'],tip:'A farkánál soha ne fogd meg: ledobja, és nem nő vissza.'}],
 zsirfarkugekko:[{k:'kez',t:'Kézhez szoktatás',s:['Az első két hétben ne vedd kézbe: hagyd megszokni az új helyét.','Esténként tartsd néhány percig a kezed a terráriumban, hogy megszokja.','Kezdd 5 perces alkalmakkal másnaponta, majd fokozatosan naponta.','Támaszd meg a lábát, a testét és a farkát; este, a talajhoz közel gyakorolj.'],tip:'A farkánál soha ne fogd meg: ledobja.'}],
 zoldleguan:[LZ_TAME2('Az első két hétben hagyd megszokni az új helyét.',['Kínálj neki ételt a kezedből, és közben beszélj hozzá nyugodtan.','Ha már elfogadja a kezed, simítsd meg óvatosan az oldalát.','Lassan, oldalról közelíts, és alulról emeld fel; felülről soha ne nyúlj rá.','Legyél türelmes: a szelídítés hónapokig is eltarthat.'])],
 viziagama:[LZ_TAME2('Az első két hétben hagyd megszokni az új helyét.',['Etesd puha végű csipeszből, hogy összekössön téged az étellel.','Csalogasd a csipesszel egyre közelebb a kezedhez, majd a tenyeredre.','Alulról emeld fel, lassan; felülről ne nyúlj rá.'])]});
Object.assign(TRIP,{leopardgekko:TR_REP(),zsirfarkugekko:TR_REP(),agama:TR_REP(),vitorlasgekko:TR_REP(),keknyelvuszkink:TR_REP(),nappaligekko:TR_REP(0,1),sisakoskameleon:TR_REP(0,1),parduckameleon:TR_REP(0,1),zoldleguan:TR_REP(1,1),viziagama:TR_REP(1,1)});
Object.assign(SRC,{
 rfLeo:['ReptiFiles: Leopard Gecko Care Sheet','https://reptifiles.com/wp-content/uploads/2020/10/Leopard-Gecko-Care-Sheet-PDF.pdf'],rspcaLeo:['RSPCA: How to Care for a Leopard Gecko','https://www.rspca.org.uk/adviceandwelfare/pets/other/leopardgecko'],
 zmUvb:['Zoo Med: Lighting & UVB – UV-index-gradiens, mérés UVI-mérővel','https://zoomed.com/lighting-uvb-education-additional-information/'],lafUvb:['LafeberVet (F. Baines): UVB Lighting for Reptiles – a rács elnyeli az UVB egy részét','https://lafeber.com/vet/?p=73103'],rspcaBeard:['RSPCA: Bearded Dragon Care Sheet','https://www.rspca.org.uk/documents/1494939/0/bearded+dragon+care+sheet+(pdf+350kb).pdf/151bb6df-1c35-a484-6de8-bffed4985abf?t=1556100899951'],
 vcaBeardF:['VCA Animal Hospitals: Bearded Dragons – Feeding','https://vcahospitals.com/know-your-pet/bearded-dragons-feeding'],
 rfCrest:['ReptiFiles: Crested Gecko Care Sheet','https://reptifiles.com/wp-content/uploads/2020/10/Crested-Gecko-Care-Sheet-PDF.pdf'],rspcaCrest:['RSPCA: Caring for Your Crested Gecko','https://www.rspca.org.uk/adviceandwelfare/pets/other/crestedgecko'],
 rfAft:['ReptiFiles: African Fat-Tailed Gecko Care Sheet','https://reptifiles.com/african-fat-tailed-gecko-care-sheet/'],rmAft:['Reptiles Magazine: African Fat-Tailed Gecko Care Sheet','https://reptilesmagazine.com/african-fat-tailed-gecko-care-sheet/'],
 rfDay:['ReptiFiles: Giant Day Gecko Care Sheet','https://reptifiles.com/giant-day-gecko-care-sheet/'],rmDay:['Reptiles Magazine: Giant Day Gecko Care Sheet','https://reptilesmagazine.com/caring-for-giant-day-geckos/'],
 rfVeil:['ReptiFiles: Veiled Chameleon Care Sheet','https://reptifiles.com/veiled-chameleon-care-sheet/'],lvVeil:['LafeberVet: Basic Information Sheet – Veiled Chameleon','https://lafeber.com/vet/basic-information-for-veiled-chameleon/'],
 vcaCham:['VCA Animal Hospitals: Care and Housing for Chameleons','https://vcahospitals.com/know-your-pet/care-and-housing-for-chameleons'],
 rfPanth:['ReptiFiles: Panther Chameleon Care Sheet','https://reptifiles.com/panther-chameleon-care-sheet/'],lvPanth:['LafeberVet: Basic Information Sheet – Panther Chameleon','https://lafeber.com/vet/basic-information-for-the-panther-chameleon/'],
 rfBts:['ReptiFiles: Northern Blue Tongue Skink Care Sheet','https://reptifiles.com/wp-content/uploads/2020/08/Northern-Blue-Tongue-Skink-Care-Sheet-PDF.pdf'],rspcaBts:['RSPCA: Blue-Tongued Skink','https://www.rspca.org.uk/adviceandwelfare/pets/other/bluetongueskink'],
 lvBts:['LafeberVet: Basic Information Sheet – Northern Blue-Tongued Skink','https://lafeber.com/vet/basic-information-for-the-northern-blue-tongued-skink/'],
 rfIg:['ReptiFiles: Green Iguana Care Sheet','https://reptifiles.com/green-iguana-care-sheet/'],lvIg:['LafeberVet: Basic Information Sheet – Green Iguana','https://lafeber.com/vet/basic-information-sheet-for-green-or-common-iguana/'],
 vcaIgF:['VCA Animal Hospitals: Iguanas – Feeding','https://vcahospitals.com/know-your-pet/iguanas-feeding'],
 rfCwd:['ReptiFiles: Chinese Water Dragon Care Sheet','https://reptifiles.com/chinese-water-dragon-care-sheet/'],lvCwd:['LafeberVet: Basic Information Sheet – Chinese Water Dragon','https://lafeber.com/vet/basic-information-for-chinese-or-green-water-dragons/'],
 merckRep:['Merck Veterinary Manual: Management and Husbandry of Reptiles','https://www.merckvetmanual.com/exotic-and-laboratory-animals/reptiles/management-and-husbandry-of-reptiles'],
 citesII:['A CITES II. függelékében szereplő fajok jegyzéke (Wikipedia)','https://en.wikipedia.org/wiki/List_of_species_protected_by_CITES_Appendix_II']});
Object.assign(GSRC,{
 leopardgekko:{food:['rfLeo','rspcaLeo','vcaBeardF'],care:['rspcaLeo','rfLeo','merckRep'],trip:['rspcaLeo']},
 zsirfarkugekko:{food:['rfAft','rmAft','vcaBeardF'],care:['rfAft','rmAft','rspcaLeo','merckRep'],trip:['rspcaLeo']},
 agama:{food:['rspcaBeard','vcaBeardF'],care:['rspcaBeard','zmUvb','lafUvb'],trip:['rspcaBeard']} /* v104 (tesztelői javaslat): ReptiFiles és Merck nélkül */,
 vitorlasgekko:{food:['rfCrest','rspcaCrest','vcaBeardF'],care:['rspcaCrest','rfCrest','merckRep'],trip:['rspcaCrest']},
 nappaligekko:{food:['rfDay','rmDay','vcaBeardF'],care:['rfDay','rmDay','merckRep'],trip:['rspcaCrest','citesII']},
 sisakoskameleon:{food:['rfVeil','lvVeil','vcaCham','vcaBeardF'],care:['rfVeil','lvVeil','vcaCham','merckRep'],trip:['rspcaBeard','citesII']},
 parduckameleon:{food:['rfPanth','lvPanth','vcaCham','vcaBeardF'],care:['rfPanth','lvPanth','vcaCham','merckRep'],trip:['rspcaBeard','citesII']},
 keknyelvuszkink:{food:['rfBts','rspcaBts','lvBts','vcaBeardF'],care:['rspcaBts','rfBts','lvBts','merckRep'],trip:['rspcaBts']},
 zoldleguan:{food:['rfIg','vcaIgF','lvIg'],care:['rfIg','lvIg','merckRep'],trip:['rspcaBeard','citesII']},
 viziagama:{food:['rfCwd','lvCwd','vcaBeardF'],care:['rfCwd','lvCwd','merckRep'],trip:['rspcaBeard']}});
/* fajonkénti terméklisták ott, ahol a forrás a közös készlettől eltérő igényt ír le */
const GECKO_PROD={tap:[['Arcadia EarthPro gekkótáp (gyümölcsös táppor)','p'],...T_SUP],alom:T_SUB,felsz:T_EQ,jatek:T_DEC};
const CHAM_PROD={tap:T_SUP,alom:[],felsz:[['Zoo Med','hálós terrárium, csepegtető, UVB-fényforrás','p'],['Exo Terra','hálós terrárium, esőztető, UVB-fényforrás, hő- és páramérő','p'],['Arcadia','UVB-fénycső és -lámpa','p'],['JBL','UV- és melegítőlámpa','k']],jatek:[['Exo Terra','mászóág, műnövény','p']]};
/* v101 (tesztelői javaslat): agámánál UVB-fénycső – a kompakt UV-lámpás tételek (JBL, sera) nélkül; aljzatban az Arcadia EarthMix Arid is (TM Reptiles) */
const AGAMA_PROD={tap:T_SUP,alom:[...T_SUB,['Arcadia','EarthMix Arid talajkeverék','p']],felsz:T_EQ.filter(x=>!['JBL','sera'].includes(x[0])),jatek:T_DEC};
Object.assign(PROD,{agama:AGAMA_PROD,vitorlasgekko:GECKO_PROD,nappaligekko:GECKO_PROD,sisakoskameleon:CHAM_PROD,parduckameleon:CHAM_PROD});
const PNONE={sisakoskameleon:{alom:'A kaméleon ketrecébe nem kell aljzat: a laza aljzatot lenyelheti. Az alját hagyd üresen, vagy béleld papírral.'},parduckameleon:{alom:'A kaméleon ketrecébe nem kell aljzat: a laza aljzatot lenyelheti. Az alját hagyd üresen, vagy béleld papírral.'}};
/* ---------- útmutatók, 2/b kör: teknősök ----------
   Minden számadat forrásból van (lásd SRC és GSRC); ahol a források eltérnek, a szöveg a tartományt adja meg.
   A díszteknős két változata (hieroglifás ékszerteknős, közönséges pézsmateknős) saját útmutatót kap: lásd GVAR és gkey. */
const GVAR={'Hieroglifás ékszerteknős':'diszteknos:hiero','Közönséges pézsmateknős':'diszteknos:pezsma','Kövérfarkú futóegér':'futoeger:kover'},gkey=p=>{const v=GVAR[p.breed];return v&&v.startsWith(p.species+':')?v:p.species};
const TT_SALM=['Higiénia','A teknős szalmonellát hordozhat: ő maga nem beteg tőle, de az emberre, főleg kisgyerekre és legyengült immunrendszerű emberre átterjedhet. Fogás és takarítás után mindig moss kezet szappannal.'];
const TT_VET=['Állatorvos','Évente vidd el hüllőkhöz értő állatorvoshoz: a bajt korán könnyebb kezelni.'];
const TT_HANDLE=['Kézbevétel','A teknős nem szereti, ha felemelik. Ha muszáj, két kézzel, a páncélját a mellső és a hátsó lábai között fogva, alacsonyan tartsd: ha leesik, megrepedhet a páncélja.'];
const TT_PLATE='Az ételt tálról vagy kőlapról add, ne az aljzatról: a lenyelt aljzat bélelzáródást okozhat.';
const TT_NOCHEM='vegyszerrel (növényvédő szerrel, műtrágyával) kezelt növény';
const TT_QMBD=['Puha a páncélja','UVB-fény vagy kalcium hiányában csontanyagcsere-betegség alakul ki. Sürgősen vidd hüllőkhöz értő állatorvoshoz.'];
const TT_QNOSE=['Folyik az orra vagy a szeme','Légúti betegség jele lehet. Vidd hüllőkhöz értő állatorvoshoz.'];
const TT_CITES=['Papírok','A faj a CITES hatálya alá tartozik: a származási igazolást őrizd meg, és külföldi út előtt kérdezd meg a természetvédelmi hatóságot, kell-e engedély.'];
const TR_TORT=(cites,big)=>[['Állatorvoshoz',big?'A nagy teknőst erős, biztosan zárható, jól szellőző ládában vidd, törölközővel kibélelve; a felnőtt állat emeléséhez segítség kell.':'Jól szellőző, biztosan zárható dobozban vidd, papírtörlővel vagy törölközővel kibélelve.'],
  ['Hőmérséklet','Tartsd melegen: hidegben hüllőknek való hőpárnát tehetsz mellé, de csak úgy, hogy ne melegedhessen túl. Az út legyen minél rövidebb, és soha ne hagyd az autóban.'],
  ['Ha elutazol','Ne vidd magaddal: a legjobb, ha megbízható ismerős gondozza otthon. Hagyd meg neki írásban az etetés és a fürdetés rendjét, és ellenőrizd előre a lámpák időzítőjét és a termosztátot.'],
  ...(cites?[TT_CITES]:[]),TR_NOPASS('Hüllőre')];
const TR_WT=law=>[['Állatorvoshoz','Ne vízben szállítsd: jól szellőző, biztosan zárható dobozban vidd, nedves papírtörlővel kibélelve; rövid útra száraz törölköző is megfelel.'],
  ['Hőmérséklet','Tartsd melegen: hidegben hüllőknek való hőpárnát tehetsz mellé, de csak úgy, hogy ne melegedhessen túl. Az út legyen minél rövidebb, és soha ne hagyd az autóban.'],
  ['Ha elutazol','Ne vidd magaddal: a legjobb, ha megbízható ismerős gondozza otthon. Hagyd meg neki írásban az etetés rendjét, és ellenőrizd előre a szűrőt, a vízmelegítőt és a lámpák időzítőjét.'],
  ...(law?[law]:[]),TR_NOPASS('Hüllőre')];

/* --- mediterrán szárazföldi teknősök: görög, mór, szegélyes --- */
const MED_FOOD={h:'Az étrend alapja',base:['Növényevő: az étrend több mint 70%-a vadon termő gyom legyen, pl. pitypang, útifű, csorbóka, tyúkhúr, lóhere, mályva.','Virágot és levelet is adhatsz: hibiszkuszt, sarkantyúkát, varjúhájat.','Csak vegyszermentes helyről szedj növényt, és mosd meg.','Ha nincs gyom, leveles zöldség és saláta pótolhatja.','Ha gyári teknőstápot is adsz, rostos, fűszéna alapút válassz.',TT_PLATE,'Mindig legyen friss víz olyan tálban, amelybe bele is tud ülni; naponta cseréld.'],
  freq:{kolyok:'Naponta annyit adj, amennyit kb. egy óra alatt megeszik.',novendek:'Naponta annyit adj, amennyit kb. egy óra alatt megeszik.',felnott:'Hetente 3–4 alkalommal adj ételt; a többi napon legeljen a kifutóban.',idos:'Hetente 3–4 alkalommal adj ételt; a többi napon legeljen a kifutóban. Mérd rendszeresen a súlyát.'},
  sw:false,bad:['gyümölcs (a sok cukor emésztési zavart okoz)','kutya- és macskatáp (a sok fehérje vesekárosodást és páncéltorzulást okoz)',TT_NOCHEM],
  extra:'Az ételt felváltva szórd meg kalciumporral és vitamint, ásványi anyagot tartalmazó porral; az adagolásnál kövesd a gyártó útmutatóját.'};
const TT_M_SHELL=['Páncél és növekedés','A fiatal teknősnek UVB-fény és kalcium kell az egészséges csont- és páncélfejlődéshez. Fiatalon valamivel magasabb páratartalom is kell, különben púposan nőhet a páncélja: mindig legyen párás búvóhelye.'];
const TT_M_SOAK1=['Áztatás','A kis teknőst naponta áztasd 10–20 percig sekély, langyos vízben. Közben ne hagyd magára: megfulladhat.'];
const TT_M_IN=['Bent és kint','A kerti kifutó a 10 cm-nél nagyobb páncélú teknősnek való; addig bent, nyitott tetejű teknősasztalon tartsd.'];
const TT_M_HIBY=['Teleltetés','Teleltetni csak egészséges, megfelelő méretű teknőst szabad: az első tél előtt egyeztess hüllőkhöz értő állatorvossal. A sovány vagy beteg állatot bent, melegen kell áttelelteni.'];
const TT_M_SOAK2=['Fürdetés','Hetente egyszer-kétszer fürdesd 10–20 percig sekély, langyos vízben; közben ne hagyd magára.'];
const TT_M_OUT=m2=>['Kerti kifutó',`Nyáron a legjobb neki a napos, jó vízelvezetésű kerti kifutó árnyékkal és búvóhellyel, legalább ${m2} alapterülettel. Ás és mászik, ezért a kerítés legyen tömör és szökésbiztos.`];
const TT_M_ALONE=['Társak','Társat nem igényel. Különböző fajú teknősöket ne tarts együtt, mert megfertőzhetik egymást. Ha többet tartasz, legyen több búvó-, sütkérező- és etetőhely; a hím zaklathatja a nőstényt.'];
const TT_M_HIBTXT='Csak egészséges, jó kondíciójú állatot teleltess: ősszel előtte vidd el hüllőkhöz értő állatorvoshoz. Az előkészítés kb. 4 hét: abbahagyod az etetést (az első héten még melegben marad, hogy megemésszen), a hőmérsékletet hetente kb. 5 °C-kal csökkented, és legalább kétnaponta megfürdeted. Állandó, kb. 5 °C-on teleljen (2–9 °C között), fagymentes helyen, rágcsálóbiztos ládában vagy külön hűtőben; a kertben magára hagyva ne. Legfeljebb 3 hónapig tartson.';
const TT_M_HIBW=['Telelés alatt és után','Telelés alatt 1–2 hetente mérd meg: havonta kb. 1%-ot fogyhat. Ha a súlya 8–10%-át elvesztette, vagy váladékozik az orra vagy a szeme, ébreszd fel, és vidd állatorvoshoz. Ébresztéskor tartsd néhány órát szobahőmérsékleten, majd naponta kétszer fürdesd legalább 30 percig langyos vízben. Ha 7 napon belül nem eszik vagy nem ürít vizeletet, vidd állatorvoshoz.'];
const TT_M_OLD=['Idős korban','A mediterrán teknősök 50 évnél tovább is élhetnek. Idősen is mérd rendszeresen a súlyát, és teleltetés előtt minden ősszel vizsgáltasd meg.'];
const MED_P=[['Púposan nő a páncélja','A púposodás a csontanyagcsere-betegséggel és a fiatalkori túl száraz tartással függ össze. Ellenőrizd az UVB-fényt, a kalciumpótlást és a párás búvóhelyet, és mutasd meg hüllőkhöz értő állatorvosnak.'],TT_QMBD,
  ['Folyik az orra vagy a szeme','Légúti betegség jele lehet, ami a mediterrán teknősöknél gyakori. Vidd hüllőkhöz értő állatorvoshoz.'],
  ['Hasmenése van','Gyakori oka a gyümölcs vagy a bélféreg. Hagyd el a gyümölcsöt, és vigyél friss ürülékmintát az állatorvoshoz.'],
  ['Nem eszik','Ellenőrizd hőmérővel a hőmérsékletet. Ha telelés után 7 napon belül nem kezd enni, vagy fogy és levert, vidd hüllőkhöz értő állatorvoshoz.']];
const MED_I=['Ültess a kifutóba ehető növényeket (pitypang, útifű, lóhere), hogy legelhessen.','Tegyél be rönköket, köveket és több búvóhelyet a meleg és a hűvös oldalra is.','A többféle zöldet keverd össze, hogy ne csak a kedvencét válogassa ki.','Nyáron minél több időt töltsön kint, természetes napfényen.'];
const MED_CARE=(size,m2,hib)=>({g:{kolyok:[TT_M_SHELL,TT_M_SOAK1,TT_M_IN,TT_M_HIBY],novendek:[TT_M_SHELL,TT_M_SOAK2,TT_M_IN,['Teleltetés',hib+' '+TT_M_HIBTXT+' Fiatal, először telelő állatnál rövidebb, kb. 6 hetes telelés való.'],TT_M_HIBW,TT_HANDLE],
  felnott:[['Méret',size],TT_M_OUT(m2),TT_M_SOAK2,TT_M_ALONE,['Teleltetés',hib+' '+TT_M_HIBTXT],TT_M_HIBW,TT_HANDLE,TT_SALM,TT_VET],idos:[TT_M_OLD,['Teleltetés',hib+' '+TT_M_HIBTXT],TT_M_HIBW,TT_M_SOAK2,TT_VET]},i:MED_I,p:MED_P});
const MED_HOME=(dry,sub)=>[['Teknősasztal','Bent nyitott tetejű, jól szellőző, tömör oldalfalú teknősasztalon vagy padlókarámban tartsd, minél nagyobb helyen. Az üvegterrárium a rossz szellőzés miatt általában nem való neki, és az átlátszó falat is kerüld.'],
  ['Hőmérséklet','A sütkérezőhelyen 30–35 °C, a hűvös végen 20–25 °C legyen; éjjel ne hűljön 18 °C alá. A sütkérezőlámpa nappal égjen, éjjel kapcsold le. '+LZ_THERMO,'Exo Terra, Zoo Med'],
  ['UVB-fény','Naponta kb. 12 órát égjen erős (10–12%-os) UVB-fényforrás, a gyártó által megadott távolságban. '+LZ_UVB_CHG+' A legjobb a természetes napfény.','Arcadia, Zoo Med, Exo Terra'],
  ['Páratartalom','Alacsony vagy közepes páratartalom kell; páramérővel ellenőrizd. Legyen párás búvóhelye: sötét doboz bejárattal, nedves mohával bélelve.'+dry],
  ['Aljzat',sub+' Tiszta homok, macskaalom, kukoricacsutka- és dióhéj-granulátum ne kerüljön alá: lenyelve bélelzáródást okozhat.','Exo Terra, Zoo Med'],
  ['Búvóhely','Legyen búvóhelye a meleg és a hűvös végen is.'],
  ['Takarítás','Az ürüléket naponta szedd ki; hetente takaríts ki alaposan, hüllőknél használható fertőtlenítővel.']];
const MED_SUB='Laza, ásható aljzat kell, amelyben vissza tud fordulni, ha a hátára esik: pl. földkeverék, nagy darabos kéreg vagy kender.';

/* --- vízi teknősök közös kártyái --- */
const TT_LAW_TS=['Jogi tudnivalók','A vörösfülű és a sárgafülű ékszerteknős (Trachemys scripta) 2016 óta szerepel az Európai Unió inváziós fajokról szóló jegyzékén. A kormányhivatali tájékoztató szerint a jegyzékbe vétel előtt, kedvtelésből tartott állat élete végéig megtartható, ha zártan tartod, és megakadályozod, hogy szaporodjon vagy kiszabaduljon; az ilyen állatot be kell jelenteni a megyei kormányhivatal természetvédelmi hatóságánál. Ez az útmutató csak a már meglévő állat gondozásáról szól. A rád vonatkozó hatályos szabályt a hatóságnál ellenőrizd.'];
const TT_LAW_OTHER=n=>['Jogi tudnivalók',`${n} idegenhonos faj: szabadon engedni nem szabad, mert kárt tehet a hazai élővilágban. Hogy a tartására milyen szabály vonatkozik, azt a megyei kormányhivatal természetvédelmi hatóságánál ellenőrizd.`];
const TT_LAW_EMYS=['Jogi tudnivalók','A mocsári teknős Magyarországon védett faj. A kormányhivatali tájékoztató szerint védett állat tartásához, befogásához, szaporításához, adásvételéhez és külföldre viteléhez a természetvédelmi hatóság (a megyei kormányhivatal) engedélye kell. Ez az útmutató csak a jogszerűen tartott, már meglévő állat gondozásáról szól. Vadon élő teknőst ne vigyél haza; ha sérült állatot találsz, értesítsd a természetvédelmi hatóságot.'];
const TT_QWATER=['Zavaros vagy büdös a víz','A rossz vízminőség fő oka a túletetés és a vízben romló maradék. Hetente cseréld a víz 20%-át klórmentesített vízre, és mérd az ammóniát és a nitritet. Ha magas, naponta cseréld a víz felét, amíg le nem megy; ha ez sem segít, erősebb szűrő kell.'];
const TT_QSHELL=['Sebes, foltos vagy hólyagos a páncélja','Páncél- vagy bőrfertőzés jele lehet. Gyakran a rossz vízminőség okozza, vagy az, hogy nem tud teljesen megszáradni. Vidd hüllőkhöz értő állatorvoshoz.'];
const TT_QWMBD=['Puha vagy egyenetlen a páncélja','Csontanyagcsere-betegség jele, ami többnyire a kevés UVB-fény miatt alakul ki. További jele a száj vagy a szem körüli duzzanat. Sürgősen vidd hüllőkhöz értő állatorvoshoz.'];
const TT_QEYE=['Bedagadt a szeme','A rossz vízminőség vagy az A-vitamin-hiány okozhatja. Ellenőrizd a vizet, és vidd hüllőkhöz értő állatorvoshoz.'];
const TT_QWEAT=['Nem eszik','Ellenőrizd a víz és a sütkérezőhely hőmérsékletét. Az étvágytalanság belső élősködőkre is utalhat: ha tartós, vidd hüllőkhöz értő állatorvoshoz.'];
const TT_QGIVE=['Nem tudom tovább tartani','Szabadon engedni tilos és káros: az elengedett ékszerteknősök a hazai mocsári teknőst veszélyeztetik. Kérj tanácsot a megyei kormányhivatal természetvédelmi hatóságától vagy hüllőkhöz értő állatorvostól.'];
const TT_QGIVE2=['Nem tudom tovább tartani','Szabadon engedni nem szabad: az idegenhonos teknősök kárt tesznek a hazai élővilágban. Kérj tanácsot a megyei kormányhivatal természetvédelmi hatóságától vagy hüllőkhöz értő állatorvostól.'];
const TT_W_ARR=['Megérkezés','A medencét két héttel korábban indítsd be, hogy kipróbáld a technikát, és a szűrő beérjen. Érkezéskor tedd a hordozót a napozóhelyre, és hagyd, hogy magától jöjjön ki; a lámpákat csak másnap kapcsold fel.'];
const TT_W_SHED=['Vedlés','A páncél szarulemezei egyenként válnak le, a nyak és a lábak bőre darabokban: ez természetes. Fontos, hogy a napozóhelyen teljesen meg tudjon száradni. Seb, hólyag vagy folyamatos vedlés esetén vidd állatorvoshoz.'];
const TT_W_HAND=['Kézbevétel','Ne simogasd, és csak akkor vedd kézbe, ha szükséges (pl. állatorvoshoz menet). Kétoldalt, a páncéljánál fogd, hogy hátranyúlva ne tudjon megharapni; előtte és utána moss kezet.'];
const TT_W_WATER=['Szűrő és vízcsere','Erős, a vízmennyiség 2–3-szorosára méretezett külső szűrő kell. A szűrő mellett is cseréld a vizet: hetente a 20%-át vagy 1–2 hetente a 30%-át, klórmentesített vízre. Az ammóniát és a nitritet teszttel ellenőrizd; a szűrőszivacsot a kivett akváriumvízben öblítsd ki.','EHEIM, JBL, sera, Tetra'];
const TT_W_UVB=['UVB-fény','UVB-fény nélkül nem tudja hasznosítani a kalciumot. A fényforrás a napozóhely fölött, a gyártó által megadott távolságban legyen, és időzítővel napi 12 órát égjen. '+LZ_UVB_CHG,'Arcadia, Exo Terra, Zoo Med'];
const SL_STAGE=(law,sz,young,old)=>({kolyok:[law,TT_W_ARR,['Növekedés',sz+' A medencét a felnőtt mérethez tervezd, és a vízszintet a növekedésével emeld.'],['Etetés fiatalon',young],TT_W_HAND],
  novendek:[law,['Növekedés',sz+' A medencét a felnőtt mérethez tervezd, és a vízszintet a növekedésével emeld.'],['Súly','Mérd rendszeresen a súlyát: a túletetéstől elhízik, és túl gyorsan nő.'],TT_W_SHED,TT_W_HAND,TT_SALM],
  felnott:[law,['Egyedül','A legjobb egyedül tartani: közös medencében gyakori a marakodás a napozóhelyért és az ételért.'],['Kerti tó','A felnőtt teknős biztonságos, szökésbiztos kerti tóban is tartható, ha ott is megvan a szükséges meleg és fény.'],TT_W_SHED,TT_W_HAND,TT_SALM,TT_VET],
  idos:[law,['Idős korban',old+' Idősen is mérd rendszeresen a súlyát, és évente vizsgáltasd meg.'],TT_W_SHED,TT_SALM,TT_VET]});
const SL_I=['Tegyél a vízbe úszó növényeket és békalencsét: árnyékot és búvóhelyet adnak, és meg is eszi őket.','Rögzített kövek és gyökerek közt felfedezhet és elbújhat.','Az ételmaradékot etetés után hálóval szedd ki.','A víz és a napozóhely hőmérsékletét naponta ellenőrizd hőmérővel.'];
const SL_HOME=(tank,extra)=>[['Medence',tank],['Vízmélység','A víz legyen olyan mély, hogy szabadon úszhasson, és ne érjen le folyton az aljára.'],
  ['Napozóhely','Száraz, az egész testének elég nagy napozóhely kell, amelyre rámpán könnyen kimászik; a felülete 30–40 °C legyen. Legyen hűvösebb száraz kiülő is. A melegítőlámpa legyen védett, hogy ne égesse meg.','Exo Terra, Zoo Med, Trixie'],
  ['Vízhőmérséklet','A víz 22–26 °C legyen (kis teknősnél kb. 25 °C), és éjjel se hűljön 20 °C alá. A vízmelegítő legyen strapabíró és védőráccsal burkolt; a hőmérsékletet naponta ellenőrizd.','EHEIM, AQUAEL'],
  ['UVB-fény',TT_W_UVB[1]+' A források 5–12%-os fénycsövet ajánlanak.',TT_W_UVB[2]],TT_W_WATER,
  ['Aljzat','Aljzat nem kötelező. Ha szeretnél, finom homokot tegyél vékony rétegben, vagy nagy folyami köveket; apró kavics ne legyen benne, mert lenyeli, és elzáródást okoz.'],
  ['Szökésbiztos tartás','A medencét fedd le szellőző dróthálóval, és úgy helyezd el, hogy ne érje huzat, tűző nap vagy a fűtőtest melege.'],...(extra||[])];

Object.assign(FOOD,{
 gorogteknos:MED_FOOD,morteknos:MED_FOOD,szegelyesteknos:{...MED_FOOD,freq:null,freqAll:'A fiatal teknős naponta annyit kapjon, amennyit kb. egy óra alatt megeszik, mellé száraz levelet és aprított szénát. A felnőttnek hetente 3–4 alkalommal adj ételt; a többi napon legeljen a kifutóban.'},
 sarkantyusteknos:{h:'Az étrend alapja',base:['Növényevő: füvet, szénát és leveles zöldet eszik, pl. réti füvet, lucernát, pitypangot, endíviát, római salátát, hibiszkuszt, fügekaktuszt.','Gyári teknőstáp csak alkalmi kiegészítő legyen; sütőtököt is csak alkalmanként adj.','Tányérról vagy tálcáról etesd, hogy ne nyeljen le aljzatot.','Mindig legyen friss víz legfeljebb térdig érő, az aljzatba süllyesztett tálban; naponta cseréld.'],
  freq:{kolyok:'Naponta annyit adj, amennyit megeszik.',novendek:'Naponta annyit adj, amennyit megeszik.',felnott:'Naponta kb. a páncéljával megegyező méretű adagot adj.',idos:'Naponta kb. a páncéljával megegyező méretű adagot adj. Mérd rendszeresen a súlyát.'},
  sw:false,bad:['gyümölcs (soha ne adj)',TT_NOCHEM],extra:'Szépiacsont mindig legyen bent: kalciumot ad, és a csőrét is koptatja. Vitaminport a gyártó útmutatója szerint szórj az ételre.'},
 szenesteknos:{h:'Az étrend alapja',base:['Mindenevő, de főleg növényt eszik: az étrend kb. 90%-a növény, 10%-a állati eredetű.','A növényi rész nagyobb fele gyümölcs, virág és levél: pl. alma, bogyós gyümölcs, füge, mangó, dinnye, papaya, pitypang, hibiszkusz, római saláta.','A többi fű és zöldség: széna, paprika, sárgarépa, tök.','Állati eredetű táplálékot hetente legalább egyszer kapjon: gilisztát, csótányt, lisztkukacot, csigát vagy főtt tojást.','Tányérról vagy tálcáról etesd, hogy ne nyeljen le aljzatot.','Mindig legyen friss víz sekély tálban, amelybe könnyen be- és kimászik; naponta tisztítsd.'],
  freq:{kolyok:'Naponta annyit adj, amennyit megeszik.',novendek:'Naponta annyit adj, amennyit megeszik.',felnott:'Kétnaponta etesd, hogy ne hízzon el.',idos:'Kétnaponta etesd, hogy ne hízzon el. Mérd rendszeresen a súlyát.'},
  sw:false,bad:[TT_NOCHEM],extra:'Az ételt szórd meg kalciumban gazdag, foszforban szegény ásványianyag-porral, a gyártó útmutatója szerint. Szépiacsont is legyen bent, de ne az legyen a fő kalciumforrás.'},
 mocsariteknos:{h:'Az étrend alapja',base:['Alkalmazkodó mindenevő: főleg vízi rovarokat, férgeket, csigákat, rákokat és halat eszik, nyáron több növényt is.','Fogságban jó minőségű teknőstáp, rovarlárva és giliszta adható.','Vízinövény (pl. békalencse) mindig legyen elérhető.','A vízben eszik: a maradékot szedd ki, hogy ne rontsa a vizet.'],
  sw:false,bad:[],extra:'Nagyon érzékeny a kalcium és a D3-vitamin hiányára: napfény vagy UVB-fény és rágni való szépiacsont mindig legyen. Az etetés gyakoriságát egyeztesd hüllőkhöz értő állatorvossal.'},
 diszteknos:{h:'Az étrend alapja',base:['Mindenevő: fiatalon több állati eredetű táplálékot eszik; ahogy nő, egyre több növényt adj.','A források eltérnek abban, mennyi legyen felnőttkorban a növény (az étrend negyedétől a háromnegyedéig): az arányt egyeztesd hüllőkhöz értő állatorvossal.','Állati eredetű: jó minőségű teknőstáp, giliszta, tücsök, szúnyoglárva, garnéla, felengedett édesvízi hal.','Növény: vízinövény, pitypang, endívia, római saláta, reszelt tök és sárgarépa.','Adag: állati eredetűből annyi, amennyit 5–10 perc alatt megeszik; teknőstápból kb. a fejével, zöldből kb. a páncéljával megegyező mennyiség.','A maradékot hálóval szedd ki: a vízben romló étel rontja a vízminőséget.'],
  freq:{kolyok:'Naponta etesd.',novendek:'Kétnaponta etesd; zöldet naponta kínálhatsz.',felnott:'Két-három naponta etesd; zöldet naponta kínálhatsz.',idos:'Két-három naponta etesd; zöldet naponta kínálhatsz. Mérd rendszeresen a súlyát.'},
  sw:false,bad:[],extra:'A vízben evő teknős ételére nem tudsz kalciumport szórni: tegyél a vízbe szépiacsontot (a kemény hátlapja nélkül), és 1–2 havonta cseréld.'}});
FOOD['diszteknos:hiero']={...FOOD.diszteknos,base:['Fiatalon mindenevő, felnőttként főleg növényevő.','Fiatalon jó minőségű teknőstápot kapjon, mellé zöldet.','Felnőttként az étrend alapja növény: római saláta és más leveles zöldek, vízinövény (átokhínár, vallisneria).','A salátát a vízben hagyhatod; a többi ételt külön edényben add, hogy ne rontsa a vizet.'],freq:null,
  extra:'Legyen a vízben szépiacsont: ez pótolja a kalciumot. Az etetés gyakoriságát egyeztesd hüllőkhöz értő állatorvossal.'};
FOOD['diszteknos:pezsma']={h:'Az étrend alapja',base:['Főleg húsevő: a természetben csigát, rákot és vízi rovart eszik.','Adható: giliszta, tücsök, szúnyoglárva, felvágott hal és garnéla, valamint jó minőségű teknőstáp.','Néha növényt is eszik, pl. átokhínárt vagy békalencsét.','A fenéken keresgél, és többnyire ott is eszik.'],
  sw:false,bad:['vadon gyűjtött csiga (betegséget terjeszthet)'],extra:'Az etetés gyakoriságát egyeztesd hüllőkhöz értő állatorvossal.'};

Object.assign(CARE,{
 gorogteknos:MED_CARE('Felnőttként 13–20 cm-es; a nőstény a nagyobb.','1,1 m²','A görög teknős a természetben is telel.'),
 morteknos:MED_CARE('Felnőttként alfajtól függően 13–21 cm-es.','1,1 m²','A mór teknős egyes alfajai (a dél-törökországi és az észak-afrikai állatok) nem telelnek. Ha nem ismered biztosan a teknősöd származását, teleltetés előtt kérdezz hüllőkhöz értő állatorvost; a nem telelő állatot télen is a megszokott fűtés és világítás mellett tartsd. Ha teleltethető:'),
 szegelyesteknos:{g:{all:[['Méret','Az egyik legnagyobb mediterrán teknős: felnőttként 25–40 cm-es és 2–3 kg-os.'],TT_M_SHELL,['Áztatás és fürdetés','A kis teknőst naponta áztasd 10–20 percig sekély, langyos vízben; a felnőttet hetente egyszer-kétszer fürdesd. Közben ne hagyd magára.'],TT_M_IN,
   ['Kerti kifutó','Nyáron a legjobb neki a napos, jó vízelvezetésű kerti kifutó árnyékkal és búvóhellyel, legalább 2,2 m² alapterülettel. A kerítés legyen tömör, és legalább kétszer olyan magas, mint a teknős hossza.'],TT_M_ALONE,
   ['Teleltetés','A szegélyes teknős is telel. '+TT_M_HIBTXT],TT_M_HIBW,TT_HANDLE,TT_SALM,TT_VET]},i:MED_I,p:MED_P},
 sarkantyusteknos:{g:{kolyok:[['Páncél és pára','A fiatal sarkantyús teknősnek 80% fölötti páratartalom és mindig elérhető párás búvóhely kell: a tartós kiszáradástól púposan nő a páncélja.'],['Áztatás','A kis teknőst naponta áztasd 20–30 percig 29–35 °C-os, legfeljebb könyékig érő vízben.'],['Hely fiatalon','25 cm-es páncélhossz alatt bent tartható, legalább 2,1 × 1,1 méteres helyen.'],['Óriásira nő','Felnőttként 61–76 cm-es és 32–50 kg-os lesz, a nagy hímek ennél is nagyobbak. Kert és fűthető ház kell majd neki: tervezd meg előre.']],
   novendek:[['Páncél és pára','Amíg nő, magas páratartalom és párás búvóhely kell neki: a tartós kiszáradástól púposan nő a páncélja.'],['Óriásira nő','Felnőttként 61–76 cm-es és 32–50 kg-os lesz, a nagy hímek ennél is nagyobbak. Kert és fűthető ház kell majd neki: tervezd meg előre.'],['Hely','Amíg 25 cm-nél kisebb, bent is tartható legalább 2,1 × 1,1 méteres helyen; a felnőtt állatnak kerti kifutó és fűthető ház kell.'],TT_HANDLE],
   felnott:[['Kifutó','Felnőttként csak kertben tartható: legalább 6 × 3 méteres kifutó kell, 1,2 méter magas, kb. 30 cm mélyen a földbe süllyesztett fallal, mert ás.'],['Fűtött ház','Ha éjjel 10 °C alá hűl a levegő, 21–24 °C-ra fűtött ház kell neki, fényt nem adó fűtéssel. Ha télen nappal sem megy 21 °C fölé a hőmérséklet, fűtött benti helyre kell költöztetni.'],['Nem telel','A sarkantyús teknőst nem szabad teleltetni: télen is melegben, a megszokott világítás mellett tartsd.'],
    ['Kézbevétel','Nem szereti, ha felemelik; a felnőtt állatot egyedül nem is tudod megemelni. Ha leesik, súlyosan megsérülhet.'],TT_SALM,TT_VET],
   idos:[['Idős korban','A sarkantyús teknős 70 évnél tovább is élhet. Idősen is mérd rendszeresen a súlyát, és évente vizsgáltasd meg.'],['Nem telel','A sarkantyús teknőst nem szabad teleltetni: télen is melegben, a megszokott világítás mellett tartsd.'],TT_VET]},
  i:['Mély, ásható aljzat kell neki: szeret üreget ásni.','Ültess a kifutóba füvet és ehető növényeket, hogy legelhessen.','A vizestálat süllyeszd az aljzatba, hogy könnyen belemásszon.'],
  p:[['Púposan nő a páncélja','Fiatal korban a tartós kiszáradás torzítja a páncélt. Ellenőrizd a páratartalmat és a párás búvóhelyet, áztasd rendszeresen, és mutasd meg hüllőkhöz értő állatorvosnak.'],TT_QMBD,['Kiássa magát a kifutóból','Erősen ás: a kifutó falát süllyeszd kb. 30 cm mélyen a földbe.'],TT_QNOSE,['Nem eszik','Ellenőrizd hőmérővel a hőmérsékletet. Ha fogy vagy levert, vidd hüllőkhöz értő állatorvoshoz.']]},
 szenesteknos:{g:{kolyok:[['Meleg és pára','Trópusi teknős: 70–90%-os páratartalom kell neki, és a fiatalt éjjel is melegebben kell tartani, mint a felnőttet.'],['Etetés fiatalon','Amíg nő, naponta annyit kap, amennyit megeszik.'],['Nem telel','A szenes teknős nem alszik téli álmot: egész évben melegben tartsd.']],
   novendek:[['Meleg és pára','Trópusi teknős: 70–90%-os páratartalom kell neki; naponta 2–3 alkalommal permetezz.'],['Méret','Felnőttként 30–46 cm-es lesz: a helyét ehhez tervezd.'],['Nem telel','A szenes teknős nem alszik téli álmot: egész évben melegben tartsd.'],TT_HANDLE],
   felnott:[['Pára','70–90%-os páratartalom kell neki: naponta 2–3 alkalommal permetezz (ne közvetlenül a teknősre), és páramérővel ellenőrizd.'],['Nem telel','A szenes teknős nem alszik téli álmot: egész évben melegben tartsd.'],
    ['Nyáron kint','Meleg időben kint is tarthatod, legalább 61 cm magas, 30 cm mélyen a földbe süllyesztett fallal körülvett kifutóban. Ha éjjel 10 °C alá hűl a levegő, 21–24 °C-ra fűtött menedék kell; ha nappal is 18 °C alatt marad, vidd be.'],
    ['Fürdetés','Hetente kétszer fürdesd sekély, langyos vízben.'],['Társak','A legjobb egyedül tartani.'],TT_HANDLE,TT_SALM,TT_VET],
   idos:[['Idős korban','A szenes teknős 50 évnél tovább is élhet. Idősen is mérd rendszeresen a súlyát, és évente vizsgáltasd meg.'],['Nem telel','A szenes teknős nem alszik téli álmot: egész évben melegben tartsd.'],TT_VET]},
  i:['Az aljzat tetejére szórj avart: természetes búvóhely.','A párás búvóhelyet béleld nedves mohával, és tedd a hűvös oldalra.','Kézből vagy csipeszről is elfogadja az ételt: így barátkozhatsz vele felemelés nélkül.'],
  p:[['Száraz a levegő, nem tartja a párát','A nyitott tetejű teknősasztal nem tartja meg a párát: zártabb, de szellőző helyre van szüksége. Permetezz gyakrabban, és legyen párás búvóhelye.'],TT_QMBD,TT_QNOSE,['Nem eszik','Ellenőrizd hőmérővel a hőmérsékletet. Ha fogy vagy levert, vidd hüllőkhöz értő állatorvoshoz.']]},
 mocsariteknos:{g:{kolyok:[TT_LAW_EMYS,['Fiatalon bent','A kikelt és a 3 évesnél fiatalabb teknős benti akvaterráriumban is tartható, főleg ősszel és télen. Bent UVB-fény kell neki.'],['Szűrő','A szivattyú szívónyílását védd ráccsal, és kerüld az erős áramlást: a fiatal teknős megfulladhat.']],
   novendek:[TT_LAW_EMYS,['Kerti tó','A szabadtéri tó az ajánlott tartásmód; 3 éves kor alatt ősszel és télen benti akvaterráriumban is tartható.'],['Szökés','Ügyesen mászik, függőleges felületen is: a tó körül legyen biztos kerítés.'],TT_W_HAND],
   felnott:[TT_LAW_EMYS,['Méret','A felnőtt nőstény kb. 15 cm-es, a hím kb. 12 cm-es.'],['Kerti tó','A felnőtt teknősnek a szabadtéri tó az ajánlott; benti akvaterrárium csak átmenetileg (pl. ápolás idejére) való.'],['Napozás','Nappal aktív, sokat napozik: kell neki szárazulat és napozóhely, ahol teljesen megszárad.'],
    ['Telelés','A természetben novembertől márciusig telel, többnyire a víz alatt, az iszapban. A fogságban tartott állat teleltetését előre egyeztesd hüllőkhöz értő állatorvossal.'],['Szökés','Ügyesen mászik, függőleges felületen is: a tó körül legyen biztos kerítés.'],['Társak','A hímek a szaporodási időszakban verekedhetnek: figyeld őket, és szükség esetén válaszd szét.'],TT_SALM,TT_VET],
   idos:[TT_LAW_EMYS,['Idős korban','Hosszú életű faj: évtizedekig élhet. Idősen is évente vizsgáltasd meg.'],['Telelés','A fogságban tartott állat teleltetését előre egyeztesd hüllőkhöz értő állatorvossal.'],TT_VET]},
  i:['Úszó növények (pl. békalencse) takarást adnak, és meg is eszi őket.','Napozóhelynek jó a lapos kő, az úszó parafa vagy a rögzített ág.','Legyen laza talajú szárazulat is, ahol megszáradhat.'],
  p:[TT_QSHELL,TT_QWMBD,['Talált vagy sérült mocsári teknős','Ne vidd haza: védett faj. Értesítsd a természetvédelmi hatóságot (a megyei kormányhivatalt).']]},
 diszteknos:{g:SL_STAGE(TT_LAW_TS,'Gyorsan nő: felnőttként 20–30 cm-es lesz, a nőstény a nagyobb.','Fiatalon főleg állati eredetű táplálékot eszik, és naponta kap enni. Már most kínálj mellé zöldet, hogy megszokja.','Az ékszerteknősök 30–40 évig is élhetnek.'),i:SL_I,p:[TT_QWATER,TT_QSHELL,TT_QWMBD,TT_QEYE,TT_QWEAT,TT_QGIVE]}});
CARE['diszteknos:hiero']={g:SL_STAGE(TT_LAW_OTHER('A hieroglifás ékszerteknős'),'Nagyra nő: a hím 23–25 cm-es, a nőstény akár 40 cm-es és 3,5–5 kg-os lesz.','Fiatalon mindenevő: teknőstápot és zöldet is kapjon. Ahogy nő, egyre több növényt adj.','Hosszú életű teknős.'),i:SL_I,p:[TT_QWATER,TT_QSHELL,TT_QWMBD,TT_QEYE,TT_QWEAT,TT_QGIVE2]};
{const law=TT_LAW_OTHER('A közönséges pézsmateknős'),small=['Kicsi marad','Felnőttként is legfeljebb 10–11 cm-es, és akár 30 évig vagy tovább él.'],
  swim=['Nem jó úszó','A fenéken jár, nem erős úszó: elfáradhat és megfulladhat, ha nincs hol megpihennie. Tegyél a vízbe ágakat és gyökereket, hogy a felszín közelében és félúton is megkapaszkodhasson. A sarkokat hagyd szabadon: ott szokott feljönni levegőért.'],
  hand=['Kézbevétel','A páncélja hátsó részénél fogd: hosszú nyakával hátranyúlva megharaphat. Ijedtében bűzös váladékot bocsát ki; a megszokott állatnál ez ritkább.'],
  mates=['Társak','Két hímet ne tarts együtt. Hím és nőstény mellett is figyelj: tavasszal a hím zaklathatja a nőstényt, ilyenkor válaszd szét őket.'];
 CARE['diszteknos:pezsma']={g:{kolyok:[law,small,swim,hand],novendek:[law,small,swim,hand,TT_SALM],felnott:[law,small,swim,mates,hand,TT_SALM,TT_VET],idos:[law,small,swim,TT_SALM,TT_VET]},
  i:['Élő eleséggel (pl. gilisztával) a félénk teknőst is evésre bírhatod.','Műnövény, gyökér és kő adjon takarást a vízben.','Az ételmaradékot etetés után szedd ki.'],p:[TT_QWATER,TT_QSHELL,TT_QWMBD,TT_QGIVE2]}}

Object.assign(HOME,{
 gorogteknos:MED_HOME(' A források 40–75%-os páratartalmat adnak meg.',MED_SUB),
 morteknos:MED_HOME(' A mór teknős szárazabb környezetet igényel: a tartósan magas páratartalom légúti fertőzésre hajlamosít.',MED_SUB),
 szegelyesteknos:MED_HOME(' Fiatal teknősnél kb. 40–50% az ajánlott.',MED_SUB+' A fiatal teknősnek 6–8 cm mély réteg kell.'),
 sarkantyusteknos:[['Hely fiatalon','25 cm-es páncélhossz alatt legalább 2,1 × 1,1 méteres, 75 cm magas falú hely kell neki.'],
  ['Kerti kifutó','A felnőtt teknősnek legalább 6 × 3 méteres kifutó kell, 1,2 méter magas, kb. 30 cm mélyen a földbe süllyesztett fallal. Felnőtt állatot lakásban tartani nem lehet.'],
  ['Fűtött ház','Ha éjjel 10 °C alá hűl a levegő, 21–24 °C-ra fűtött ház kell neki, fényt nem adó fűtéssel.'],
  ['Hőmérséklet','Fiatal teknősnél a sütkérezőhely felülete 38–41 °C, a levegő 27–32 °C legyen; éjjel legalább 21–24 °C. '+LZ_THERMO,'Exo Terra, Zoo Med'],
  ['UVB-fény','Bent erős (10–14%-os) UVB-fénycső kell; nyáron napi 13, télen 11 órát égjen. Kint, természetes napfényen nem kell lámpa. '+LZ_UVB_CHG,'Arcadia, Zoo Med, Exo Terra'],
  ['Páratartalom','A fiatal teknősnek 80% fölötti páratartalom kell, éjjel még több; a felnőtt jobban bírja a szárazságot. Párás búvóhely mindig legyen a hűvös oldalon, nedves aljzattal bélelve.'],
  ['Aljzat','Fiatal teknősnek legalább 15 cm, felnőttnek 60 cm mély, ásható aljzat kell: termőföld és homok keveréke (60:40), kókuszrost vagy ciprusmulcs. Az ürüléket naponta szedd ki; bent 3–6 havonta cseréld a teljes aljzatot.','Exo Terra, Zoo Med']],
 szenesteknos:[['Hely','Egy felnőttnek legalább 2,4 × 1,2 méteres, 60 cm magas falú hely kell. A nyitott tetejű teknősasztal nem tartja meg a párát: zártabb, de jól szellőző helyre van szüksége.'],
  ['Hőmérséklet','A sütkérezőhelyen 32–35 °C, a levegőben 24–29 °C legyen. Éjjel se hűljön 20 °C alá; a fiatal teknőst tartsd melegebben. '+LZ_THERMO,'Exo Terra, Zoo Med'],
  ['UVB-fény','UVB-fény kell neki, de esőerdei fajként gyengébb is elég, mint a többi szárazföldi teknősnek. Naponta kb. 12 órát égjen, a gyártó által megadott távolságban. '+LZ_UVB_CHG,'Arcadia, Zoo Med, Exo Terra'],
  ['Páratartalom','70–90%-os páratartalom kell: naponta 2–3 alkalommal permetezz, és páramérővel ellenőrizd. A hűvös oldalon mindig legyen párás búvóhely nedves mohával vagy avarral.','Exo Terra'],
  ['Aljzat','Bent legalább 10 cm mély aljzat kell: termőföld, kókuszrost és homok keveréke (40:40:20), a tetején avarral. Faforgácsot soha ne használj: lenyelve bélelzáródást okozhat.','Exo Terra, Zoo Med'],
  ['Búvóhely','Legyen búvóhelye a meleg és a hűvös végen is.'],
  ['Takarítás','Az ürüléket naponta szedd ki; hetente takaríts ki alaposan, hüllőknél használható fertőtlenítővel.']],
 mocsariteknos:[['Kerti tó','A szabadtéri tó az ajánlott tartásmód. Benti akvaterrárium a 3 évesnél fiatalabb teknősnek és átmeneti időre való.'],
  ['Szárazulat és napozóhely','Kell neki szárazulat, ahol napozhat és teljesen megszáradhat: lapos kő, úszó parafa vagy rögzített ág. Az úszó növények takarást adnak.'],
  ['Szűrő','Bent olyan szűrő kell, amely óránként 1–3-szor átforgatja a vizet; a díszhalakhoz való kis szűrő kevés. A szívónyílást védd ráccsal, és kerüld az erős áramlást.','EHEIM, JBL'],
  ['UVB-fény','Ha az évből legalább hat hónapot kint tölt, nem kell mesterséges UVB-fény. Bent UVB-fényforrás kell, úgy elhelyezve, hogy árnyékba is húzódhasson. '+LZ_UVB_CHG,'Arcadia, Exo Terra, Zoo Med'],
  ['Kerítés','Ügyesen mászik, függőleges felületen is: a tavat vedd körül szökésbiztos kerítéssel.']],
 diszteknos:SL_HOME('A víz mennyisége a páncélhossz minden 5 centiméterére kb. 75–80 liter legyen: egy felnőttnek 380–450 liter kell. Érdemes eleve a felnőtt mérethez való medencét venni.'),
 'diszteknos:hiero':SL_HOME('Nagyra nő: a felnőtt állatnak 1100 literes vagy nagyobb medence kell, 30–60 cm mély vagy mélyebb vízzel. A 8–10 cm-es fiatal még elfér egy 75–115 literes akváriumban.'),
 'diszteknos:pezsma':[['Akvárium','Egy felnőttnek legalább 76 literes, egy párnak 150 literes akvárium kell.'],
  ['Vízmélység','Akkora legyen, hogy a hátsó lábával elérje a feneket, miközben a nyakát kinyújtva levegőt vesz. Egy felnőttnél ez kb. 20 cm.'],
  ['Pihenőhelyek','Nem erős úszó: tegyél a vízbe ágakat és gyökereket, amelyeken a felszín közelében megpihenhet. Kerüld a szűk üregeket, ahová beszorulhat.'],
  ['Vízhőmérséklet','A víz 22–26 °C legyen. A vízmelegítő legyen védőburokban, hogy ne égesse meg; a vizet és a levegőt is mérd hőmérővel.','EHEIM, AQUAEL'],
  ['Napozóhely','Ritkán napozik, de kell neki száraz kiülő melegítőlámpával: a hőmérséklete kb. 29–32 °C legyen.','Exo Terra, Zoo Med, Trixie'],
  TT_W_UVB,['Szűrő és vízcsere','A lassú áramlást szereti: állítható teljesítményű szűrőt válassz. A szűrő mellett is cseréld a vizet: hetente kb. a 20%-át, klórmentesített vízre; az ammóniát és a nitritet teszttel ellenőrizd.','EHEIM, JBL, sera, Tetra'],
  ['Aljzat','Aljzat nem kötelező; ha szeretnél, 1,3–2,5 cm-es kavicsot tegyél.']]});

Object.assign(TRIP,{gorogteknos:TR_TORT(1),morteknos:TR_TORT(1),szegelyesteknos:TR_TORT(1),sarkantyusteknos:TR_TORT(1,1),szenesteknos:TR_TORT(1),
 mocsariteknos:TR_WT(['Papírok','Védett faj: külföldre viteléhez a természetvédelmi hatóság engedélye kell. A tartási engedélyt őrizd meg.']),
 diszteknos:TR_WT(['Szabályok','Az ékszerteknőst mindig zárt, szökésbiztos dobozban szállítsd: uniós inváziós faj, szabadon engedni tilos.']),'diszteknos:hiero':TR_WT(),'diszteknos:pezsma':TR_WT()});
Object.assign(TIPS,{'diszteknos:pezsma':{all:['Kis termetű vízi teknős: felnőttként is legfeljebb 10–11 cm-es.','Nem erős úszó: sekély víz és sok pihenőhely kell neki.','Főleg állati eredetű táplálékot eszik: gilisztát, rovart, garnélát, teknőstápot.','Szabadon engedni nem szabad: kárt tesz a hazai élővilágban.']},
 'diszteknos:hiero':{kolyok:['Fiatalon mindenevő; ahogy nő, egyre több növényt adj.'],all:['Nagyra nő: a nőstény akár 40 cm-es is lehet, a medencét ehhez méretezd.','Felnőttként főleg növényevő.','Nagy úszótér, erős szűrő és száraz napozóhely kell neki meleg- és UVB-lámpával.','Szabadon engedni nem szabad: kárt tesz a hazai élővilágban.']}});

Object.assign(SRC,{
 rvcMed:['Royal Veterinary College: Mediterranean Tortoise Care','https://rvc.ac.uk/Media/Default/Beaumont%20Sainsbury%20Animal%20Hospital/EXOTICS/Animal%20Care%20Factsheets/Mediterranean%20tortoise%20care%202024%20jh.pdf'],
 rvcHib:['Royal Veterinary College: Tortoise Hibernation Guidelines','https://rvc.ac.uk/Media/Default/Beaumont%20Sainsbury%20Animal%20Hospital/EXOTICS/Animal%20Care%20Factsheets/Tortoise%20hibernation%20guidelines%202024%20jh.pdf'],
 lafMed:['LafeberVet: Basic Information Sheet – Mediterranean Tortoises','https://lafeber.com/vet/?p=19674'],lafHerm:['LafeberVet: Basic Information Sheet – Hermann’s Tortoise','https://lafeber.com/vet/basic-information-sheet-hermanns-tortoise/'],
 tcMarg:['The Tortoise Club: Marginated Tortoise Care Sheet','https://www.tortoiseclub.org/wp-content/uploads/2026/05/MARGINATED_TORTOISE_CARE_SHEET_spring2014.pdf'],
 rfSulc:['ReptiFiles: Sulcata Tortoise Care Sheet','https://reptifiles.com/sulcata-tortoise-care-sheet/'],rfRedf:['ReptiFiles: Red-Footed Tortoise Care Sheet','https://reptifiles.com/red-footed-tortoise-care-sheet/'],
 rvcRedf:['Royal Veterinary College: Red-foot Tortoise Care','https://www.rvc.ac.uk/Media/Default/small-animal/documents/Red-foot-tortoise-care-sheet%202016-1.pdf'],
 rfRes:['ReptiFiles: Red-Eared Slider Care Sheet','https://reptifiles.com/wp-content/uploads/2020/12/Red-Eared-Slider-Care-Sheet-PDF.pdf'],rvcTerr:['Royal Veterinary College: Terrapin Care','https://www.rvc.ac.uk/Media/Default/small-animal/documents/Terrapin-care%20-%20UPDATED.pdf'],
 rspcaTerr:['RSPCA: Terrapin Care','https://www.rspca.org.uk/adviceandwelfare/pets/other/terrapin'],rmCoot:['Reptiles Magazine: Cooter Turtles','https://reptilesmagazine.com/cooter-turtles/'],
 rmMusk:['Reptiles Magazine: Common Musk Turtle Care and Information','https://reptilesmagazine.com/Common-Musk-Turtle-Care-And-Information/'],rmMusk2:['Reptiles Magazine: Common Musk Turtle Care Sheet','https://reptilesmagazine.com/common-musk-turtle-care-sheet/'],
 eazaEmys:['EAZA: Best Practice Guidelines – European Pond Turtle','https://media.eaza.net/uploads/2021_Emys_orbicularis_European_pond_turtle_EAZA_Best_practice_guidelines_Approved_8e3aaf786a.pdf'],
 ttEmys:['Tortoise Trust: Emys orbicularis','https://www.tortoisetrust.org/articles/orbicularis.htm'],adwEmys:['Animal Diversity Web: Emys orbicularis','https://animaldiversity.org/accounts/Emys_orbicularis/'],
 tvEmys:['Természetvédelem.hu: a mocsári teknős adatlapja (2025)','https://termeszetvedelem.hu/wp-content/uploads/2026/05/Emys_orbicularis_adatlap_2025.pdf'],
 khIas:['Veszprém Vármegyei Kormányhivatal: inváziós idegenhonos fajok bejelentőlapja','https://www.kormanyhivatalok.hu/system/files/dokumentum/veszprem/2023-02/vevkh-ias_bejelento_lap.pdf'],
 khVed:['Kormányhivatalok: tájékoztatás a védett állatfajokkal kapcsolatos engedélyezési eljárásról','https://kormanyhivatalok.hu/sites/default/files/2024-08/tajekoztatas-a-vedett-allatfajokkal-kapcsolatos-tevekenysegek-engedelyezesi-eljarasarol.pdf']});
Object.assign(GSRC,{
 gorogteknos:{food:['rvcMed','lafMed','lafHerm','tcMarg'],care:['rvcMed','lafMed','lafHerm','rvcHib'],trip:['rspcaTerr']},
 morteknos:{food:['rvcMed','lafMed','tcMarg'],care:['rvcMed','lafMed','rvcHib'],trip:['rspcaTerr']},
 szegelyesteknos:{food:['tcMarg','rvcMed','lafMed'],care:['tcMarg','lafMed','rvcMed','rvcHib'],trip:['rspcaTerr']},
 sarkantyusteknos:{food:['rfSulc','rvcMed'],care:['rfSulc','rvcHib','rvcMed'],trip:['rspcaTerr']},
 szenesteknos:{food:['rfRedf','rvcRedf'],care:['rfRedf','rvcRedf','rvcHib'],trip:['rspcaTerr']},
 mocsariteknos:{food:['eazaEmys','ttEmys','adwEmys'],care:['eazaEmys','ttEmys','adwEmys','khVed'],trip:['rspcaTerr','khVed']},
 diszteknos:{food:['rfRes','rvcTerr','rspcaTerr'],care:['rspcaTerr','rfRes','rvcTerr','khIas','tvEmys'],trip:['rspcaTerr','khIas']},
 'diszteknos:hiero':{food:['rmCoot','rfRes'],care:['rmCoot','rspcaTerr','rfRes','rvcTerr'],trip:['rspcaTerr']},
 'diszteknos:pezsma':{food:['rmMusk','rmMusk2'],care:['rmMusk','rmMusk2','rspcaTerr'],trip:['rspcaTerr']}});
/* szárazföldi teknősök saját terméklistája: a források szerint nem üvegterrárium és nem homok való nekik */
{const sub=[['Exo Terra','terráriumi aljzat','p'],['Zoo Med','terráriumi aljzat','p'],['Trixie','terráriumi aljzat','k'],['JBL','terráriumi aljzat','k']],dec=[['Exo Terra','búvóhely, itató','p'],['Zoo Med','búvóhely, itató','p'],['Trixie','búvóhely','k']],
  eq=et=>[['Arcadia','UVB-fénycső és -lámpa','p'],['Exo Terra',et,'p'],['Zoo Med','hőlámpa, UVB-fényforrás, termosztát','p'],['Trixie','hő- és páramérő','k'],['JBL','UV- és melegítőlámpa','k']],
  T={tap:GPROD.teknos.tap,alom:sub,felsz:eq('hőlámpa, UVB-fényforrás, hőmérő'),jatek:dec};
 Object.assign(PROD,{gorogteknos:T,morteknos:T,szegelyesteknos:T,sarkantyusteknos:T,szenesteknos:{...T,felsz:eq('hőlámpa, UVB-fényforrás, hő- és páramérő, párásító')}})}
/* ---------- útmutatók, 3/a kör: kígyók ----------
   Minden számadat forrásból van (lásd SRC és GSRC); ahol a források eltérnek, a szöveg a tartományt adja meg.
   Az útmutatók csak előre leölt (fagyasztott, felengedett) zsákmány etetéséről szólnak. */
const SN_FT='Előre leölt, fagyasztott zsákmányt adj: hűtőben engedd fel, majd etetés előtt zárt zacskóban, meleg vízben melegítsd testmelegre. Hosszú csipesszel kínáld, a terráriumban.';
const SN_LIVE='Élő rágcsálót ne adj: megharaphatja a kígyót, és már egy kis harapás is súlyos fertőzést okozhat.';
const SN_WEIGH='Mérd rendszeresen a súlyát: így veszed észre időben a fogyást és az elhízást.';
const SN_XTRA=SN_LIVE+' Vadon fogott állatot se adj neki: betegséget és élősködőt hordozhat. Jó minőségű, egész zsákmány mellé általában nem kell vitamin vagy kalcium.';
const SN_W='A hűvös végen mindig legyen friss víz akkora tálban, amelyben meg is tud mártózni; naponta cseréld.';
const snFood=(base,freq,extra)=>({h:'Az étrend alapja',base,freq,sw:false,bad:[],extra:extra||SN_XTRA});
const snF2=(young,adult)=>({kolyok:young,novendek:young,felnott:adult,idos:adult});
Object.assign(FOOD,{
 kiralypiton:snFood(['Húsevő: egész zsákmányt eszik, főleg egeret és patkányt; változatosságnak kb. havonta fürj is adható.','A zsákmány kicsit szélesebb legyen, mint a kígyó teste a legszélesebb pontján; súlyra a kígyó testsúlyának kb. 10–15%-a.',SN_FT,'A királypiton gyakran koplal, főleg a hűvösebb hónapokban. Amíg nem fogy, ez nem baj; ha a testsúlya több mint tizedét elveszti, vagy hirtelen hagyja abba az evést, vidd hüllőkhöz értő állatorvoshoz.',SN_W],
  {kolyok:'A fiatal királypitont 5–6 naponta etesd.',novendek:'Eleinte 5–6 naponta, majd ahogy nő, egyre ritkábban etesd.',felnott:'A felnőttet 7–14 naponta etesd, a súlyától függően. '+SN_WEIGH,idos:'7–14 naponta etesd, a súlyától függően. '+SN_WEIGH}),
 kukoricasiklo:snFood(['Húsevő: egész zsákmányt eszik, főleg egeret; változatosságnak kb. havonta fürj vagy kis patkány is adható.','A zsákmány a kígyó legszélesebb pontjánál kicsit szélesebb, legfeljebb másfélszer olyan széles legyen.',SN_FT,SN_W],
  {kolyok:'A kikelt siklónak 5–7 naponta adj egy szopósegeret.',novendek:'7–10 naponta etesd, majd ahogy nő, 10–12 naponta.',felnott:'A források 7–14, illetve 14–21 napot írnak: 1–3 hetente etesd, a kondíciójától függően. '+SN_WEIGH,idos:'A források 7–14, illetve 14–21 napot írnak: 1–3 hetente etesd, a kondíciójától függően. '+SN_WEIGH}),
 kiralyboa:snFood(['Húsevő: egész zsákmányt eszik, pl. patkányt, egeret, csibét, fürjet; a nagy felnőtt fiatal nyulat is.','Egy adag legfeljebb a kígyó testsúlyának tizede legyen, és ne legyen szélesebb a teste legszélesebb pontjánál: nyelés után csak enyhe dudor látsszon.','A túletetés a boáknál nagyon gyakori hiba: elhízáshoz és visszaöklendezéshez vezet. Az egészséges boa teste szögletes, izmos; ha kerek és zsírpárnás, túl sokat kap.',SN_FT,'Mindig legyen friss víz akkora tálban, amelyben az egész teste elfér; naponta cseréld.'],
  {kolyok:'10–12 naponta etesd. Az első etetéssel várj legalább egy hetet a hazahozatal után.',novendek:'Egyéves korig 10–12 naponta, másfél éves korig 12–14 naponta, két és fél éves korig 2–3 hetente, utána 3–4 hetente etesd.',felnott:'Négyéves korig 4–6 hetente, utána 4–8 hetente etesd. '+SN_WEIGH,idos:'4–8 hetente etesd. '+SN_WEIGH}),
 szivarvanyosboa:snFood(['Húsevő: egész zsákmányt eszik, pl. egeret, patkányt, fürjet, csibét.','Egy adag a testsúlya kb. tizede legyen, és ne legyen szélesebb a teste legszélesebb pontjánál.',SN_FT,'Akkora vizeskád kell neki, amelyben teljesen elmerülhet; a vizet tartsd tisztán, a kádat hetente fertőtlenítsd.'],
  snF2('A fiatal boát 1–2 hetente etesd.','A felnőttet 2–4 hetente etesd. '+SN_WEIGH)),
 homokiboa:snFood(['Húsevő: egész zsákmányt eszik, főleg egeret; a nagyobb nőstény fiatal patkányt vagy fürjet is.','A zsákmány kb. olyan széles legyen, mint a kígyó teste a legszélesebb pontján.',SN_FT,'A hím a párzási időszakban hónapokig is koplalhat: ez természetes, amíg nem fogy.','Kis tálban mindig legyen friss víz; naponta cseréld.'],
  {kolyok:'A források 5–7 napot, illetve 1–2 hetet írnak: kb. hetente etesd.',novendek:'1–2 hetente etesd.',felnott:'2–4 hetente etesd. '+SN_WEIGH,idos:'2–4 hetente etesd. '+SN_WEIGH}),
 tejsiklo:snFood(['Húsevő: egész zsákmányt eszik, főleg egeret; a nagyobb példány fiatal patkányt, fürjet vagy csibét is.','A zsákmány legfeljebb másfélszer olyan széles legyen, mint a kígyó teste, vagy a testsúlya kb. tizede.',SN_FT,'Nagy tálban mindig legyen friss víz, amelyben meg is tud mártózni.'],
  {kolyok:'5–7 naponta etesd.',novendek:'7–10 naponta etesd.',felnott:'10–14 naponta etesd; ha hízik, adj ritkábban vagy kisebb zsákmányt.',idos:'10–14 naponta etesd; ha hízik, adj ritkábban vagy kisebb zsákmányt.'}),
 patkanysiklo:snFood(['Húsevő: egész zsákmányt eszik, főleg egeret és patkányt.','A zsákmány legfeljebb másfélszer olyan széles legyen, mint a kígyó teste; ha egyszerre többet adsz, együtt se legyen több a testsúlya tizedénél.',SN_FT,'Nagy tálban mindig legyen friss víz, amelyben össze is tud tekeredni.'],
  snF2('5–7 naponta etesd.','7–14 naponta etesd. '+SN_WEIGH)),
 szalagossiklo:snFood(['Húsevő, változatos étrenddel: felengedett egér, friss vagy felengedett hal és tenyésztett giliszta.','Az étrend fő része egész gerinces zsákmány legyen (egér vagy egész hal): a halfilé önmagában kalciumszegény.','Olyan halat adj, amelyben nincs tiamináz (pl. lazac, pisztráng): a tiaminázt tartalmazó halak B1-vitamin-hiányt okoznak. Ha bizonytalan vagy egy halfajban, kérdezd meg a hüllőkhöz értő állatorvost.','Gilisztából és halból egyszerre többet is adhatsz; a zsákmány legfeljebb másfélszer olyan széles legyen, mint a kígyó teste.','A halat és a gilisztát szórd meg kalciumporral.','Akkora vizestál vagy medence kell, amelyben teljesen elmerülhet.'],
  {kolyok:'Az újszülöttet másnaponta etesd.',novendek:'3–5 naponta etesd.',felnott:'4–7 naponta etesd: a gilisztán élő kígyó gyakrabban, az egeret evő ritkábban eszik.',idos:'4–7 naponta etesd: a gilisztán élő kígyó gyakrabban, az egeret evő ritkábban eszik.'},
  'Vadon gyűjtött gilisztát és halat ne adj: élősködőt hordozhat. Csipesszel kínáld az ételt. A D3-vitaminos készítményt csak a gyártó útmutatója szerint add: a túladagolás is árt.'),
 hazikigyo:snFood(['Húsevő: egész zsákmányt eszik, főleg egeret.','A zsákmány a testsúlya kb. tizede legyen, és legfeljebb másfélszer olyan széles, mint a teste.',SN_FT,'Mohón eszik, és etetéskor bármire rákaphat, ami mozog: mindig csipesszel etesd.','Mindig legyen friss víz akkora tálban, amelyben meg is tud mártózni; naponta cseréld.'],
  snF2('A fiatal kígyót hetente etesd.','A felnőttet kéthetente etesd. '+SN_WEIGH)),
 torpepiton:snFood(['Húsevő: egész zsákmányt eszik, főleg egeret; fürj vagy csibe is adható.','A zsákmány a testsúlya kb. tizede legyen, és legfeljebb másfélszer olyan széles, mint a teste.',SN_FT,'Hajlamos az elhízásra: ne etesd gyakrabban a szükségesnél.','Nagy tálban mindig legyen friss víz; naponta cseréld.'],
  {kolyok:'A kikelt pitont hetente etesd.',novendek:'Kb. kéthetente etesd.',felnott:'A források 10–14 napot, illetve egy hónapot írnak: 2–4 hetente etesd, a kondíciójától függően. '+SN_WEIGH,idos:'A források 10–14 napot, illetve egy hónapot írnak: 2–4 hetente etesd, a kondíciójától függően. '+SN_WEIGH}),
 zoldfapiton:snFood(['Húsevő: egész zsákmányt eszik, főleg egeret és fiatal patkányt.','A zsákmány súlya kétéves korig a kígyó testsúlyának kb. 15%-a, 2–5 éves korban 5–10%-a, idősebb korban kb. 5%-a legyen.','Csak fagyasztott, felengedett zsákmányt adj, testmelegre melegítve, hosszú, puha végű csipesszel: a kéz melegére is rákaphat.','Minden este permetezd be a terráriumot, és nagy tálban mindig legyen friss víz.'],
  {kolyok:'5–7 naponta etesd.',novendek:'1–2 hetente etesd.',felnott:'2–4 hetente etesd; a tenyésztői forrás 10–12 napot ír. '+SN_WEIGH,idos:'2–4 hetente etesd; a tenyésztői forrás 10–12 napot ír. '+SN_WEIGH})});
const SN_ARR=['Megérkezés','A terráriumot már egy héttel a kígyó érkezése előtt állítsd be és járasd. Az első egy-két hétben ne vedd kézbe, és csak akkor kezdd el szoktatni, ha már rendszeresen eszik.'];
const SN_YFEED=['Etetés fiatalon','A fiatal kígyó gyakrabban eszik, mint a felnőtt, és gyorsan nő: a zsákmány méretét mindig a teste vastagságához igazítsd.'];
const SN_SHED=['Vedlés','Vedlés előtt a bőre fakó, a szeme kékesszürke lesz; ilyenkor ne vedd kézbe, és gyakran nem is eszik. Az egészséges kígyó egy darabban vedlik, a fiatal gyakrabban, mint a felnőtt. Minden levedlett bőrön ellenőrizd, megvan-e a két szemfedő.'];
const SN_HAND=m=>['Kézbevétel',`Soha ne ragadd meg, és ne a farkánál fogd: alulról emeld fel, két kézzel, az egész testét megtámasztva. Etetés után 48 óráig ne vedd kézbe, mert visszaöklendezheti az ételt. Egy alkalom kb. ${m} perc legyen; előtte és utána moss kezet. Ha a nyakát S alakba húzza, hagyd békén.`];
const SN_HAND5=['Kézbevétel','Eleinte legfeljebb 5 percre vedd kézbe, néhány naponta; pár hét után fokozatosan növelheted 10–15 percre. Alulról emeld, az egész testét megtámasztva; a farkánál soha ne fogd. Etetés után 48 óráig hagyd békén.'];
const SN_ALONE=['Egyedül tartsd','Magányos állat: nincs szüksége társra, és az együtt tartás stresszt, versengést okozhat.'];
const SN_ALONEC=['Egyedül tartsd',SN_ALONE[1]+' Az együtt tartott kígyóknál kannibalizmust is leírtak.'];
const SN_BRUM=['Hűvösebb hónapok','A hűvösebb hónapokban kevesebbet ehet és kevesebbet mozoghat (brumáció). Ez természetes, de közben nem fogyhat: mérd rendszeresen a súlyát, és ha fogy, vidd hüllőkhöz értő állatorvoshoz.'];
const SN_CHECK=['Ellenőrzés','Érdemes rendszeresen megmutatni hüllőkhöz értő állatorvosnak, és ürülékmintát vizsgáltatni élősködőkre. A hüllők szalmonellát hordozhatnak: minden érintés és takarítás után moss kezet.'];
const SN_LOCKC=['Szökés','A kígyók ügyes szökők: a terrárium ajtaját és tetejét mindig zárd, és ragasztószalagot ne használj a rögzítéshez.'];
const SN_QEAT=['Nem eszik','Új helyen, vedlés előtt, a hűvösebb hónapokban és a párzási időszakban a kígyó egészségesen is kihagyhat etetéseket. Ellenőrizd a hőmérsékletet és azt, hogy van-e elég búvóhelye. Ha fogy, levert, vagy hirtelen hagyja abba az evést, vidd hüllőkhöz értő állatorvoshoz.'];
const SN_QSHED=['Darabokban vedlik, rajta maradt a bőr','Többnyire az alacsony páratartalom okozza. Ne húzd le a bőrt: áztasd a kígyót sekély, langyos vízben, és tegyél be párás búvóhelyet. Ha a szemén maradt a régi szemfedő, ne próbáld levenni: hüllőkhöz értő állatorvos távolítsa el, mert maradandó szemkárosodást okozhat.'];
const SN_QMITE=['Sokat ül a vízben, fekete pöttyök vannak rajta','Atkákra utalhat: apró fekete pontok a kígyón és a vizestál körül. Vért szívnak, és betegséget terjeszthetnek: vidd hüllőkhöz értő állatorvoshoz.'];
const SN_QRESP=['Sípol, tátog, nehezen lélegzik','Légúti fertőzés jele lehet; gyakran a rossz szellőzés és a tartósan túl magas páratartalom áll mögötte. Sürgősen vidd hüllőkhöz értő állatorvoshoz.'];
const SN_QMOUTH=['Elváltozás a szájában','Ha a szájában vagy a szája körül elváltozást látsz, szájgyulladás lehet: fertőzés, amelynek több oka lehet. Vidd hüllőkhöz értő állatorvoshoz.'];
const SN_QPOOP=['Hasmenése van vagy fogy','Belső élősködőkre utalhat: vidd hüllőkhöz értő állatorvoshoz, és vigyél friss ürülékmintát. Székrekedést okozhat a kevés víz és a túl alacsony hőmérséklet is.'];
const SN_QBLIS=['Hólyagok a bőrén','Többnyire azt jelzi, hogy túl nedves a terrárium. Szárítsd ki az aljzatot, javítsd a szellőzést, és mutasd meg hüllőkhöz értő állatorvosnak.'];
const SN_QBITE=['Megharapott','Ne rántsd el a kezed: a fogai hátrafelé állnak. Ha nem enged el, folyass hideg vizet a fejére. A sebet mosd ki szappannal és vízzel.'];
const SN_P=[SN_QEAT,SN_QSHED,SN_QMITE,SN_QRESP,SN_QMOUTH,SN_QPOOP];
Object.assign(CARE,{
 kiralypiton:{g:{kolyok:[SN_ARR,SN_YFEED,SN_SHED],
   novendek:[SN_HAND('10–15'),['Ha labdává gömbölyödik','A királypiton ijedtében összegömbölyödik, és a fejét a teste közé rejti. Ilyenkor stresszes: tedd vissza a terráriumba, és próbáld újra máskor.'],SN_LOCKC],
   felnott:[SN_ALONEC,['Koplalás','A királypiton hetekig, akár hónapokig is koplalhat, főleg a hűvösebb hónapokban és a párzási időszakban. Amíg nem veszít többet a testsúlya tizedénél, ez nem baj: mérd hetente.'],SN_CHECK],
   idos:[LZ_OLD,SN_CHECK]},
  i:['Szoros búvóhely a meleg és a hűvös végen is.','Párás búvóhely nedves mohával.','Erős mászóágak: a királypiton is szívesen mászik.','Akkora vizestál, amelyben megmártózhat.'],p:[...SN_P,SN_QBITE]},
 kukoricasiklo:{g:{kolyok:[SN_ARR,SN_YFEED,SN_SHED],novendek:[SN_HAND('10–15'),SN_LOCKC],felnott:[SN_ALONE,SN_BRUM,SN_CHECK],idos:[LZ_OLD,SN_CHECK]},
  i:['Mászóágak: a kukoricasikló jól és szívesen mászik.','Búvóhely a meleg és a hűvös végen is.','Párás búvóhely nedves mohával a vedléshez.','Akkora vizestál, amelyben megmártózhat.'],p:[...SN_P,SN_QBLIS,SN_QBITE]},
 kiralyboa:{g:{kolyok:[SN_ARR,['Etetés fiatalon','Az első etetéssel várj legalább egy hetet a hazahozatal után. Ha nem fogadja el, ellenőrizd a hőmérsékletet és a búvóhelyeket, és próbáld újra egy hét múlva.'],SN_SHED],
   novendek:[SN_HAND5,['Növekedés','A növekedés nagy része az első hat évben zajlik. A terráriumot időben cseréld nagyobbra: a boa felnőttként 1,5–2,4 méteres.']],
   felnott:[SN_ALONEC,['Biztonság','Az 1,8 méternél hosszabb boát csak akkor vedd kézbe, ha van veled még egy felnőtt. Soha ne tedd a nyakad köré, és gyerek ne foglalkozzon vele felügyelet nélkül.'],['Kondíció','Fogságban a boák könnyen elhíznak. Az egészséges boa teste szögletes és izmos; ha kerek, zsírpárnás, ritkábban vagy kisebb zsákmánnyal etesd.'],SN_CHECK],
   idos:[LZ_OLD,SN_CHECK]},
  i:['Erős, biztosan rögzített ágak: a boa mászni is szeret.','Búvóhely a meleg és a hűvös végen is.','Párás búvóhely a hűvös végen, főleg vedlés előtt.','Akkora vizestál, amelyben az egész teste elfér.'],p:[...SN_P,SN_QBITE]},
 szivarvanyosboa:{g:{kolyok:[SN_ARR,['Pára fiatalon','Egyéves kor alatt 90–100% páratartalom kell: a fiatal boa nagyon gyorsan kiszárad.'],['Csíphet','A fiatal ideges, és az első hónapokban csíphet; ahogy megszokja a helyét és rendszeresen eszik, megnyugszik.']],
   novendek:[SN_HAND5,SN_SHED],
   felnott:[SN_ALONE,['Túlmelegedés','Tartósan 32 °C fölött ne tartsd: a túlmelegedés és a kiszáradás a szivárványos boák két leggyakoribb pusztulási oka.'],SN_CHECK],
   idos:[LZ_OLD,SN_CHECK]},
  i:['Párás búvóhely nedves mohával.','Akkora vizeskád, amelyben teljesen elmerülhet.','Avar az aljzat tetején: tartja a nedvességet.','Éjszaka aktív: este foglalkozz vele.'],
  p:[SN_QEAT,SN_QSHED,['Ráncos, száraz a bőre','A kiszáradás jele, ahogy a hiányos vedlés és a visszaöklendezés is. Emeld a páratartalmat, tegyél be párás búvóhelyet és vizeskádat, és mutasd meg hüllőkhöz értő állatorvosnak.'],SN_QMITE,['Sípol, tátog, nehezen lélegzik','Légúti fertőzés jele lehet. Sürgősen vidd hüllőkhöz értő állatorvoshoz.'],SN_QMOUTH,SN_QPOOP,SN_QBITE]},
 homokiboa:{g:{kolyok:[SN_ARR,SN_YFEED,SN_SHED],
   novendek:[['Kézbevétel','Mielőtt kiveszed, jelezz neki: az aljzatba ásott kígyó zsákmánynak nézheti a kezed. Hagyd, hogy a tenyeredre másszon, és a teste közepénél, alulról emeld. Eleinte legfeljebb 5 perc legyen egy alkalom; etetés után 48 óráig hagyd békén.'],SN_LOCKC],
   felnott:[SN_ALONE,['Hím és nőstény','A nőstény kb. 60 cm-re nő (kivételesen 90 cm-ig), a hím kisebb, kb. 50 cm. A hím a párzási időszakban hónapokig koplalhat. Elevenszülő: nem tojást rak.'],SN_CHECK],
   idos:[LZ_OLD,SN_CHECK]},
  i:['Legalább 8–10 cm mély aljzat, hogy beáshassa magát.','Párás búvóhely a hűvös oldalon.','Ideje nagy részét az aljzatban tölti: ez természetes.'],p:[...SN_P,SN_QBITE]},
 tejsiklo:{g:{kolyok:[SN_ARR,SN_YFEED,SN_SHED],novendek:[SN_HAND('10–15'),SN_LOCKC],
   felnott:[['Egyedül tartsd','A tejsikló más kígyót is megeszik: soha ne tartsd együtt másik kígyóval.'],SN_BRUM,SN_CHECK],idos:[LZ_OLD,SN_CHECK]},
  i:['Búvóhely a meleg és a hűvös oldalon is.','Párás búvóhely a hűvös oldalon.','Kb. 10 cm mély, földszerű aljzat.','Akkora vizestál, amelyben megmártózhat.'],p:[...SN_P,SN_QBLIS,SN_QBITE]},
 patkanysiklo:{g:{kolyok:[SN_ARR,SN_YFEED,SN_SHED],novendek:[SN_HAND('10–15'),SN_LOCKC],
   felnott:[SN_ALONE,['Mozgásigény','Élénk, mozgékony, felfedező kígyó: nagy terrárium és sok mászási lehetőség kell neki.'],SN_CHECK],idos:[LZ_OLD,SN_CHECK]},
  i:['Erős ágak különböző magasságban: jól mászik.','Legalább két szoros búvóhely.','Akkora vizestál, amelyben össze tud tekeredni.','Kb. 10 cm mély, földszerű aljzat.'],p:[...SN_P,SN_QBLIS,SN_QBITE]},
 szalagossiklo:{g:{kolyok:[SN_ARR,['Etetés fiatalon','Az újszülött sikló másnaponta eszik. A zsákmány méretét mindig a teste vastagságához igazítsd.'],SN_SHED],
   novendek:[SN_HAND('5–10'),['Bűzös váladék','Ha megijed, bűzös váladékot bocsát ki, vergődhet és haraphat: ez védekezés, nem támadás.'],SN_LOCKC],
   felnott:[['Társak','Egyedül és csoportban is tartható, ha mindegyiknek jut sütkérezőhely és búvóhely. A hímeket és a nőstényeket tartsd külön: elevenszülő faj. Csoportban külön etesd őket.'],SN_BRUM,SN_CHECK],idos:[LZ_OLD,SN_CHECK]},
  i:['Akkora vizes medence, amelyben teljesen elmerülhet.','Száraz szárazulat és több búvóhely.','Az ételt több helyre is elrejtheted, hogy keresnie kelljen.','Ágak, kövek, moha a terráriumban.'],p:[...SN_P,SN_QBLIS]},
 hazikigyo:{g:{kolyok:[SN_ARR,SN_YFEED,['Csíphet','A fiatal csíphet, de a harapása gyenge, és rendszeres, nyugodt foglalkozással megszelídül.']],
   novendek:[SN_HAND('10–15'),SN_SHED,['Szökés','A fiatal a legkisebb résen is kiszökik: a terrárium ajtaját és tetejét mindig zárd.']],
   felnott:[['Egyedül tartsd','A házikígyókat külön kell tartani: megehetik egymást.'],SN_CHECK],idos:[LZ_OLD,SN_CHECK]},
  i:['Búvóhely a meleg és a hűvös végen is.','Párás búvóhely nedves mohával a vedléshez.','Akkora vizestál, amelyben megmártózhat.'],p:[...SN_P,SN_QBITE]},
 torpepiton:{g:{kolyok:[SN_ARR,SN_YFEED,SN_SHED],
   novendek:[SN_HAND('10–15'),['Félénk','Gyakran félénk: ne húzd ki a búvóhelyéről, hagyd, hogy magától jöjjön elő, és másszon a kezedre.']],
   felnott:[['Egyedül tartsd','Nincs szüksége társra: a legegyszerűbb és a legbiztonságosabb egyedül tartani.'],['Elhízás','Hajlamos az elhízásra. Mérd rendszeresen a súlyát, és ne etesd gyakrabban a szükségesnél.'],SN_CHECK],idos:[LZ_OLD,SN_CHECK]},
  i:['Ágak és polcok: szívesen mászik.','Több búvóhely a meleg és a hűvös végen.','Párás búvóhely nedves mohával.','Nagy vizestál, amelyben megmártózhat.'],p:[...SN_P,SN_QBITE]},
 zoldfapiton:{g:{kolyok:[SN_ARR,['Ne vedd kézbe','Az egy évnél fiatalabb fapiton törékeny: csak akkor vedd kézbe, ha feltétlenül szükséges.'],['Színváltás','A fiatal fapiton sárga vagy vörös, és felnőttként színeződik zöldre. Ez természetes.']],
   novendek:[['Kézbevétel','Eleinte legfeljebb 5 percre vedd kézbe, néhány naponta; később fokozatosan 10–15 percre. Alulról támaszd meg, a farkánál soha ne fogd. Jó, ha az ágak kivehetők: így könnyebb kiemelni. Gyerek felügyelet nélkül ne foglalkozzon vele.'],SN_SHED],
   felnott:[SN_ALONE,['Fogságban tenyésztett állat','A vadon befogott fapitonok gyakran harapósak, és többnyire két éven belül elpusztulnak; a befogásuk a vadon élő állományt is károsítja.'],SN_CHECK],idos:[LZ_OLD,SN_CHECK]},
  i:['Legalább két, biztosan rögzített ág a terrárium felső részén.','Egy alacsony ág a talaj közelében: innen vadászik.','Esti permetezés a megfelelő páratartalomért.','Avar az aljzat tetején.'],p:[SN_QEAT,SN_QSHED,SN_QMITE,SN_QRESP,SN_QMOUTH,SN_QPOOP,SN_QBITE]}});
const SN_THERMO='Minden hőforrás termosztátról menjen, a lámpát védőrács takarja, és mindkét végen mérj naponta hőmérővel. Fűtőkövet ne használj: égési sérülést okozhat.';
const SN_LOCK='A terrárium legyen biztosan zárható: a kígyók ügyes szökők.';
const SN_HIDES='Legalább két búvóhely kell, egy a meleg és egy a hűvös végen, akkora, hogy összetekeredve a teste hozzáérjen a falához; legyen egy párás búvóhely is nedves mohával.';
const SN_CLEAN='Az ürüléket azonnal szedd ki, és havonta fertőtlenítsd a terráriumot hüllőknek való szerrel.';
const SN_BADSUB='Cédrus- és fenyőforgács ne kerüljön a terráriumba, és tiszta homokot se használj: irritálhatja a bőrét.';
const SN_SUB34='Az ürüléket naponta szedd ki, az aljzatot 3–4 havonta cseréld.';
const SN_UVB=x=>['UVB-fény',`UVB-fény nélkül is megél, de a források ajánlják: gyenge UVB-fénycső a meleg oldalra, napi kb. 12 órára. ${x?x+' ':''}Éjszaka ne égjen fény. ${LZ_UVB_CHG}`,'Arcadia, Zoo Med, Exo Terra'];
const SN_UV13='A sütkérezőhelyen az UV-index a források szerint 1–3 legyen, az árnyékban nulla; albínó változatnál legfeljebb 0,7.',SN_UV23='A sütkérezőhelyen az UV-index kb. 2–3 legyen.';
Object.assign(HOME,{
 kiralypiton:[['Terrárium','A terrárium legalább olyan hosszú legyen, mint a kígyó, a szélessége és a magassága pedig legalább a hossza harmada (120 cm-es kígyónak 120 × 40 × 40 cm). A 90 cm-nél hosszabb királypitonnak a források 120 × 60 × 60 cm-es vagy nagyobb terráriumot ajánlanak. '+SN_LOCK,'Exo Terra, Trixie'],
  ['Hőmérséklet','A sütkérezőhelyen 30–32 °C, a hűvös végen 22–27 °C legyen; éjszaka 21–26 °C, 21 °C alatt fényt nem adó fűtés kell. '+SN_THERMO,'Exo Terra, Zoo Med, Trixie'],
  ['Páratartalom és búvóhelyek','A források 50–60%-ot, illetve 60–80%-ot írnak: tartsd 50–80% között, éjszaka lehet magasabb. Ha tartósan túl magas, szellőztess jobban. '+SN_HIDES,'Exo Terra, Zoo Med'],
  SN_UVB(SN_UV13),
  ['Aljzat','Nedvességtartó, földszerű aljzat való neki (hüllőföld, kókuszrost, tőzegmoha), legalább 10 cm vastagon. '+SN_BADSUB,'Exo Terra, Zoo Med'],
  ['Víz és tisztaság',SN_W+' '+SN_CLEAN]],
 kukoricasiklo:[['Terrárium','A terrárium legalább olyan hosszú legyen, mint a kígyó, a szélessége és a magassága pedig legalább a hossza harmada (150 cm-es kígyónak 150 × 50 × 50 cm). Felnőttnek a források legalább 120 × 60 × 60 cm-t ajánlanak; jól mászik, ezért a magasság is számít. '+SN_LOCK,'Exo Terra, Trixie'],
  ['Hőmérséklet','A sütkérezőhelyen 28–32 °C, a hűvös végen 20–27 °C legyen. Éjszaka kikapcsolhatod a fűtést: 16–20 °C-ra is lehűlhet; ha a szoba ennél hidegebb, fényt nem adó fűtés kell. '+SN_THERMO,'Exo Terra, Zoo Med, Trixie'],
  ['Páratartalom és búvóhelyek','A források 40–50%-ot, illetve 65–75%-ot írnak: tartsd 40–75% között, és figyeld a vedlést. '+SN_HIDES,'Exo Terra, Zoo Med'],
  SN_UVB(SN_UV13),
  ['Aljzat','Föld vagy föld és homok keveréke való neki (pl. 60% föld, 30% homok, 10% avar). '+SN_BADSUB,'Exo Terra, Zoo Med'],
  ['Víz és tisztaság',SN_W+' '+SN_CLEAN]],
 kiralyboa:[['Terrárium','A boa nagyra nő, a terráriumot ehhez kell méretezni: 60 cm alatti bébinek 60 × 45 × 30 cm, 1,5 méterig 120 × 60 × 60 cm, 1,8–2,4 méteres felnőttnek legalább 180 × 90 × 90 cm, ennél nagyobbnak 240 × 120 × 120 cm. Ökölszabály: a kígyó hossza × a hossza fele × a hossza fele. Mászik is, ezért a magasság is számít. '+SN_LOCK,'Exo Terra'],
  ['Hőmérséklet','A sütkérezőhelyen a levegő 30–32 °C, a hűvös végen 24–26 °C legyen; éjszaka 20–24 °C, 20 °C alatt fényt nem adó fűtés kell. '+SN_THERMO,'Exo Terra, Zoo Med'],
  ['Páratartalom és búvóhelyek','A páratartalom 55–75% legyen, vedlés előtt 75–85%. A terrárium időnként száradjon ki: a tartósan nedves környezet megbetegíti. '+SN_HIDES,'Exo Terra, Zoo Med'],
  SN_UVB(SN_UV23),
  ['Aljzat','Nedvességtartó, földszerű aljzat való neki, vastag rétegben. '+SN_BADSUB,'Exo Terra, Zoo Med'],
  ['Víz és tisztaság','Mindig legyen friss víz akkora tálban, amelyben az egész teste elfér; naponta cseréld, a tálat hetente fertőtlenítsd. '+SN_CLEAN]],
 szivarvanyosboa:[['Terrárium','Egy felnőttnek legalább 1,8 × 0,9 × 0,9 méteres terrárium kell; a nagyobb jobb. '+SN_LOCK,'Exo Terra'],
  ['Hőmérséklet','A sütkérezőhelyen 30–32 °C, a terrárium többi részén nappal kb. 26–29 °C, éjszaka 21–24 °C legyen. Tartósan 32 °C fölött ne tartsd. '+SN_THERMO,'Exo Terra, Zoo Med'],
  ['Páratartalom','Nagyon párás környezetet igényel: nappal 70–90%, éjszaka közel 100%; egyéves kor alatt végig 90–100%. Az aljzat közben ne ázzon. Kell párás búvóhely is nedves mohával.','Exo Terra, Zoo Med'],
  SN_UVB(SN_UV23),
  ['Aljzat','Kb. 10 cm vastag, nedvességtartó aljzat kell (pl. 60% termőföld és 40% kókuszrost), a tetején avarral. '+SN_SUB34,'Exo Terra, Zoo Med'],
  ['Víz és tisztaság','Akkora vizeskád kell, amelyben teljesen elmerülhet; a vizet tartsd tisztán, a kádat hetente fertőtlenítsd.']],
 homokiboa:[['Terrárium','Kis termetű, ásó életmódú kígyó: egy felnőttnek legalább 60 × 30 × 30 cm-es terrárium kell, az ajánlott méret 90 × 45 × 45 cm, főleg a nagyobb nősténynek. Az alapterület számít. '+SN_LOCK,'Exo Terra, Trixie'],
  ['Hőmérséklet','A meleg ponton a felület 34–35 °C, a hűvös oldalon 26–28 °C legyen. Éjszakára kikapcsolhatod a fűtést. '+SN_THERMO,'Exo Terra, Zoo Med, Trixie'],
  ['Páratartalom','Száraz környezetet igényel, de a hűvös oldalon legyen párás búvóhelye enyhén nedves mohával vagy aljzattal; időnként permetezhetsz is.','Exo Terra, Zoo Med'],
  SN_UVB(SN_UV23),
  ['Aljzat','Homok vagy homokos föld (pl. 60% föld és 40% homok) való neki, legalább 8–10 cm vastagon, hogy be tudja ásni magát. '+SN_SUB34,'Exo Terra, Zoo Med'],
  ['Víz és tisztaság','Kis tálban mindig legyen friss víz; naponta cseréld, a tálat hetente fertőtlenítsd.']],
 tejsiklo:[['Terrárium','Egy átlagos méretű tejsiklónak legalább 122 × 61 × 61 cm-es terrárium kell. Az alapterület legalább a kígyó hossza × a hossza fele legyen. '+SN_LOCK,'Exo Terra, Trixie'],
  ['Hőmérséklet','A sütkérezőhely felülete 29–32 °C, a hűvös oldal 23–27 °C, éjszaka 21–23 °C legyen; a fűtést éjszakára kikapcsolhatod. '+SN_THERMO,'Exo Terra, Zoo Med, Trixie'],
  ['Páratartalom és búvóhelyek','A páratartalom 40–60% legyen. '+SN_HIDES,'Exo Terra, Zoo Med'],
  SN_UVB(SN_UV23),
  ['Aljzat','Föld és homok keveréke való neki, kb. 10 cm vastagon. '+SN_BADSUB+' '+SN_SUB34,'Exo Terra, Zoo Med'],
  ['Víz és tisztaság','Nagy tálban mindig legyen friss víz, amelyben meg is tud mártózni; a tálat hetente fertőtlenítsd.']],
 patkanysiklo:[['Terrárium','Nagyra növő, mozgékony kígyó: egy felnőttnek legalább 183 × 91 × 91 cm-es terrárium kell. Jól mászik, ezért a magasság is fontos: tegyél be erős ágakat. '+SN_LOCK,'Exo Terra'],
  ['Hőmérséklet','A sütkérezőhely felülete 29–32 °C, a hűvös oldal 22–25 °C legyen. Éjszakára kapcsold ki a fűtést. '+SN_THERMO,'Exo Terra, Zoo Med'],
  ['Páratartalom és búvóhelyek','A páratartalom 50–70% legyen. '+SN_HIDES,'Exo Terra, Zoo Med'],
  SN_UVB(SN_UV23),
  ['Aljzat','Földszerű aljzat való neki, kb. 10 cm vastagon. '+SN_BADSUB+' '+SN_SUB34,'Exo Terra, Zoo Med'],
  ['Víz és tisztaság','Nagy tálban mindig legyen friss víz, amelyben össze is tud tekeredni; a tálat hetente fertőtlenítsd.']],
 szalagossiklo:[['Terrárium','A terrárium legalább olyan hosszú legyen, mint a kígyó, a szélessége és a magassága pedig legalább a hossza harmada (100 cm-es kígyónak 100 × 33 × 33 cm); egy felnőttnek a források 120 × 60 × 60 cm-t ajánlanak. Több kígyónak ennél nagyobb kell. '+SN_LOCK,'Exo Terra, Trixie'],
  ['Hőmérséklet','A sütkérezőhelyen 28–32 °C, a hűvös végen 22–27 °C legyen; éjszaka 16–24 °C-ra hűlhet, a fűtést kikapcsolhatod. '+SN_THERMO,'Exo Terra, Zoo Med, Trixie'],
  ['Páratartalom és búvóhelyek','A páratartalom 35–60% legyen. A szárazulat maradjon száraz: a tartósan nedves aljzat bőrbetegséget okoz. '+SN_HIDES,'Exo Terra, Zoo Med'],
  SN_UVB(SN_UV13),
  ['Aljzat','Föld vagy föld és homok keveréke való neki, legalább 5 cm vastagon, a tetején avarral. '+SN_BADSUB,'Exo Terra, Zoo Med'],
  ['Víz és tisztaság','Akkora vizestál vagy medence kell, amelyben teljesen elmerülhet; naponta, de szennyeződéskor azonnal cseréld. '+SN_CLEAN]],
 hazikigyo:[['Terrárium','Egy felnőttnek legalább 91 × 46 × 41 cm-es terrárium kell; a nagyobb jobb. A fiatal a legkisebb résen is kiszökik: a terrárium legyen biztosan zárható.','Exo Terra, Trixie'],
  ['Hőmérséklet','A meleg végen kb. 32 °C, a hűvös végen 21–24 °C legyen. '+SN_THERMO,'Exo Terra, Zoo Med, Trixie'],
  ['Páratartalom és búvóhelyek','A páratartalom 40–60% legyen; naponta egyszer permetezhetsz. '+SN_HIDES,'Exo Terra, Zoo Med'],
  SN_UVB(''),
  ['Aljzat','Legalább 5 cm vastag aljzat kell. '+SN_BADSUB+' '+SN_SUB34,'Exo Terra, Zoo Med'],
  ['Víz és tisztaság','Mindig legyen friss víz akkora tálban, amelyben meg is tud mártózni; naponta cseréld, a tálat hetente fertőtlenítsd.']],
 torpepiton:[['Terrárium','Egy felnőttnek legalább 90 × 45 × 40 cm-es terrárium kell; a nagyobb jobb. Tegyél be ágakat, polcokat és több búvóhelyet. '+SN_LOCK,'Exo Terra, Trixie'],
  ['Hőmérséklet','A meleg végen a források 29–32, illetve 32–38 °C-ot írnak; a hűvös végen 24–27 °C legyen. '+SN_THERMO,'Exo Terra, Zoo Med, Trixie'],
  ['Páratartalom','Tág határok között, 20–80% páratartalmon tartható; legyen párás búvóhelye nedves mohával.','Exo Terra, Zoo Med'],
  SN_UVB(''),
  ['Aljzat','Az állatorvosi forrás nyárfaforgácsot ajánl a tetején tiszta avarral, más forrás kb. 10 cm vastag, földszerű aljzatot. '+SN_SUB34,'Exo Terra, Zoo Med'],
  ['Víz és tisztaság','Nagy tálban mindig legyen friss víz, amelyben meg is tud mártózni; naponta cseréld.']],
 zoldfapiton:[['Terrárium','Fán élő kígyó. Egy felnőttnek legalább 90 × 60 × 60 cm-es terrárium kell, inkább hosszabb, mint magas. '+SN_LOCK,'Exo Terra'],
  ['Ágak','Legalább két, biztosan rögzített ág kell, kb. a kígyó testvastagságában, a terrárium felső harmadában; egy további ág legfeljebb 30 cm-re legyen a talajtól. Jó, ha az ágak kivehetők.','Exo Terra'],
  ['Hőmérséklet','A sütkérezőágon 27–31 °C, a hűvös végen 21–26 °C, éjszaka 20–22 °C legyen. '+SN_THERMO,'Exo Terra, Zoo Med'],
  ['Páratartalom','A páratartalom 40–70% között ingadozzon: permetezz minden este (ha kell, reggel is), és két permetezés között hagyd kb. 40%-ra száradni. A vedlés előtt álló kígyót ne permetezd le. A fiatal könnyebben kiszárad.','Exo Terra, Zoo Med'],
  SN_UVB(SN_UV23),
  ['Aljzat és víz','5–10 cm vastag, nedvességtartó aljzat kell (föld, kókuszrost és homok keveréke), a tetején avarral. Nagy tálban mindig legyen friss víz; naponta cseréld. '+SN_SUB34,'Exo Terra, Zoo Med']]});
const SN_TAME={k:'kez',t:'Kézhez szoktatás',s:['Az első egy-két hétben ne vedd kézbe; várd meg, amíg rendszeresen eszik.','Előtte moss kezet, hogy ne legyen zsákmányszagú a kezed.','Jelezz neki, mielőtt hozzáérsz (pl. érintsd meg óvatosan egy papírhengerrel), és várd meg, amíg nyugodtan öltögeti a nyelvét.','Alulról emeld fel, két kézzel, az egész testét megtámasztva. Soha ne ragadd meg.','Kezdd legfeljebb 5 perces alkalmakkal néhány naponta, és fokozatosan növeld 10–15 percre.','Etetés után 48 óráig, vedlés előtt, és ha a nyakát S alakba húzza, hagyd békén.'],tip:'A farkánál soha ne emeld fel: megsérülhet a gerince.'};
Object.assign(LESSONS,Object.fromEntries(['kiralypiton','kukoricasiklo','kiralyboa','szivarvanyosboa','homokiboa','tejsiklo','patkanysiklo','hazikigyo','torpepiton'].map(k=>[k,[SN_TAME]])),{szalagossiklo:[{...SN_TAME,s:SN_TAME.s.map(x=>x.replace('10–15 percre','5–10 percre'))}]});
const TR_SN=cites=>{const r=TR_REP(0,cites);r[0]=['Állatorvoshoz','A kis kígyót jól szellőző, zárható műanyag dobozban vidd, puha, nedvszívó papírral kibélelve; a felnőttet szorosan bekötött vászonzsákban, amelyet jól szellőző, zárható műanyag ládába teszel.'];return r};
Object.assign(TRIP,{kiralypiton:TR_SN(1),kukoricasiklo:TR_SN(),kiralyboa:TR_SN(1),szivarvanyosboa:TR_SN(1),homokiboa:TR_SN(1),tejsiklo:TR_SN(),patkanysiklo:TR_SN(),szalagossiklo:TR_SN(),hazikigyo:TR_SN(),torpepiton:TR_SN(1),zoldfapiton:TR_SN(1)});
Object.assign(SRC,{
 rspcaRoyal:['RSPCA: Royal Python Care','https://www.rspca.org.uk/adviceandwelfare/pets/other/royalpython'],rfBall:['ReptiFiles: Ball Python Care Guide','https://reptifiles.com/ball-python-care-guide/'],
 rspcaCorn:['RSPCA: Corn Snake Care','https://www.rspca.org.uk/adviceandwelfare/pets/other/cornsnake'],rfCorn:['ReptiFiles: Corn Snake Care Guide','https://reptifiles.com/corn-snake-care-guide/'],
 lvCorn:['LafeberVet: Basic Information Sheet – Corn Snake','https://lafeber.com/vet/basic-information-for-corn-snakes/'],
 rfBoa:['ReptiFiles: Boa Constrictor Care Guide','https://reptifiles.com/boa-constrictor-care/'],lvBoas:['LafeberVet: Basic Information Sheet – Boas and Pythons','https://lafeber.com/vet/basic-information-boas-and-pythons/'],
 rfRainbow:['ReptiFiles: Brazilian Rainbow Boa Care Sheet','https://reptifiles.com/brazilian-rainbow-boa-care-sheet/'],rmRainbow:['Reptiles Magazine: Rainbow Boa Care Sheet','https://reptilesmagazine.com/rainbow-boa-care-sheet/'],
 rfSand:['ReptiFiles: Kenyan Sand Boa Care Sheet','https://reptifiles.com/kenyan-sand-boa-care-sheet/'],rmSand:['Reptiles Magazine: Kenyan Sand Boa Information and Care','https://reptilesmagazine.com/kenyan-sand-boa-information-and-care/'],
 rfMilk:['ReptiFiles: Milksnake Care Sheet','https://reptifiles.com/milksnake-care-sheet/'],lvKing:['LafeberVet: Basic Information Sheet – Kingsnakes','https://lafeber.com/vet/basic-information-for-kingsnakes/'],
 rspcaKing:['RSPCA: Kingsnake Care','https://www.rspca.org.uk/adviceandwelfare/pets/other/kingsnake'],
 rfRat:['ReptiFiles: Black Ratsnake Care Sheet','https://reptifiles.com/black-ratsnake-care-sheet'],
 rspcaGarter:['RSPCA: Garter Snake Care','https://www.rspca.org.uk/adviceandwelfare/pets/other/gartersnake'],rfGarter:['ReptiFiles: Garter Snake Care Sheet','https://reptifiles.com/garter-snake-care-sheet/'],
 dubHouse:['Dubia.com: African House Snake Care Sheet','https://dubiaroaches.com/blogs/snake-care/african-house-snake-care-sheet'],ksHouse:['kingsnake.com: African House Snakes in Captivity (Chris Harrison)','https://kingsnake.com/housesnake/captive.html'],
 cvChild:['Currumbin Valley Vet Services: Children’s Pythons as Pets','https://currumbinvetservices.com.au/?p=2128'],dubChild:['Dubia.com: Children’s Python Care Sheet','https://dubiaroaches.com/blogs/snake-care/children-s-python-care-sheet'],
 rfGtp:['ReptiFiles: Green Tree Python Care Sheet','https://reptifiles.com/green-tree-python-care-sheet/'],rmGtp:['Reptiles Magazine: Green Tree Python Information and Care','https://reptilesmagazine.com/green-tree-python-information-and-care/'],
 vcaSnF:['VCA Animal Hospitals: Snakes – Feeding','https://vcahospitals.com/know-your-pet/snakes-feeding'],vcaSnP:['VCA Animal Hospitals: Snakes – Problems','https://vcahospitals.com/know-your-pet/snakes-problems'],vcaSnH:['VCA Animal Hospitals: Snakes – Housing','https://vcahospitals.com/know-your-pet/snakes-housing']});
Object.assign(GSRC,{
 kiralypiton:{food:['rspcaRoyal','rfBall','vcaSnF'],care:['rspcaRoyal','rfBall','lvBoas','vcaSnP','vcaSnH'],trip:['rspcaRoyal','citesII']},
 kukoricasiklo:{food:['rspcaCorn','rfCorn','vcaSnF'],care:['rspcaCorn','rfCorn','lvCorn','vcaSnP','vcaSnH'],trip:['rspcaCorn']},
 kiralyboa:{food:['rfBoa','lvBoas','vcaSnF'],care:['rfBoa','lvBoas','vcaSnP','vcaSnH'],trip:['rspcaRoyal','citesII']},
 szivarvanyosboa:{food:['rfRainbow','rmRainbow','vcaSnF'],care:['rfRainbow','rmRainbow','vcaSnP','vcaSnH'],trip:['rspcaRoyal','citesII']},
 homokiboa:{food:['rfSand','rmSand','vcaSnF'],care:['rfSand','rmSand','vcaSnP','vcaSnH'],trip:['rspcaRoyal','citesII']},
 tejsiklo:{food:['rfMilk','vcaSnF'],care:['rfMilk','lvKing','rspcaKing','vcaSnP','vcaSnH'],trip:['rspcaKing']},
 patkanysiklo:{food:['rfRat','vcaSnF'],care:['rfRat','rspcaCorn','vcaSnP','vcaSnH'],trip:['rspcaCorn']},
 szalagossiklo:{food:['rspcaGarter','rfGarter','vcaSnF'],care:['rspcaGarter','rfGarter','vcaSnP','vcaSnH'],trip:['rspcaGarter']},
 hazikigyo:{food:['dubHouse','vcaSnF'],care:['dubHouse','ksHouse','rspcaCorn','vcaSnP','vcaSnH'],trip:['rspcaCorn']},
 torpepiton:{food:['cvChild','dubChild','vcaSnF'],care:['cvChild','dubChild','lvBoas','vcaSnP','vcaSnH'],trip:['rspcaRoyal','citesII']},
 zoldfapiton:{food:['rfGtp','rmGtp','vcaSnF'],care:['rfGtp','rmGtp','vcaSnP','vcaSnH'],trip:['rspcaRoyal','citesII']}});
/* ---------- emlősök bővítése, A kör: egér, patkány, futóegér (mongol, kövérfarkú), degu, afrikai törpesün, törpe erszényesmókus ----------
   Minden számadat forrásból van (lásd SRC és GSRC); ahol a források eltérnek, a szöveg a tartományt adja meg, vagy megnevezi az eltérést.
   A futóegér két változata külön útmutatót kap (GVAR, gkey); a kövérfarkú futóegérnél a források ellentmondása miatt nincs életszakasz. */
const RO_VET1=d=>({key:'vet1',t:'Első állatorvosi vizsgálat',d,ageM:0,always:1,dueFn:AT_ADD});
const RO_SEP=(d,a,b)=>({key:'sep',t:'Ivarok szétválasztása',d,ageM:a,byM:b});
const RO_NOVACC='Vásárlás után néhány napon belül, kisemlősökhöz értő állatorvosnál: általános állapot, testsúly, bélsárvizsgálat. Védőoltás nem kell neki.';
Object.assign(MS,{
 eger:[RO_SEP('A nőstény egér már 5 hetesen ivarérett lehet: a hímeket és a nőstényeket addigra külön kell választani.',.9,1.15),RO_VET1(RO_NOVACC),CHECK,SENIOR],
 patkany:[RO_SEP('A patkány kb. 5 hetesen már szaporodhat: a nemeket 5 hetes korig szét kell választani.',.9,1.15),RO_VET1(RO_NOVACC),CHECK,SENIOR],
 futoeger:[RO_SEP('Kb. 9–12 hetesen ivarérett: az ellenkező nemű fiatalokat addigra külön kell választani.',1.5,2.1),RO_VET1(RO_NOVACC),CHECK,SENIOR],
 'futoeger:kover':[RO_VET1('Kisemlősökhöz értő állatorvosnál: általános állapot, testsúly, fogak.'),EXCHECK],
 degu:[RO_SEP('Kb. 75 napos korában ivarérett: az ellenkező nemű fiatalokat addigra külön kell választani.',1.5,2.4),RO_VET1('Egzotikus állatokhoz értő állatorvosnál: általános állapot, testsúly, fogak.'),CHECK,SENIOR],
 torpesun:[RO_SEP('A fiatal sünök kb. 8 hetes korukban külön ketrecbe kerülhetnek; a nőstény már 2 hónaposan ivarérett lehet.',1.8,2),RO_VET1('Vásárlás után néhány napon belül, egzotikus állatokhoz értő állatorvosnál: általános állapot, testsúly, bélsárvizsgálat. Védőoltás nem kell neki.'),CHECK,SENIOR],
 cukormokus:[RO_VET1('Vásárlás után 48 órán belül, egzotikus állatokhoz értő állatorvosnál: általános állapot, étrend, bélsárvizsgálat. Védőoltás nem kell neki.'),
  {key:'neuter',t:'A hím ivartalanításának megbeszélése',d:'A hímek ivartalanítása ajánlott, főleg ha társakkal él: az ivaros hím hajlamos az öncsonkításra. Bármely életkorban elvégezhető.',ageM:4,cond:p=>p.sex!=='nosteny'&&p.neutered!=='igen'},CHECK,SENIOR]});
Object.assign(FLAG,{torpesun:'A hazai sün (keleti sün) Magyarországon védett faj: engedély nélkül befogni és tartani tilos. Hobbiállatként az afrikai fehérhasú törpesünt tartják.'});
Object.assign(VIT,{eger:'Teljes értékű egértáp mellett általában nincs szükség külön vitaminra. Kiegészítőt csak állatorvosi javaslatra adj.',
 patkany:'Teljes értékű patkánytáp mellett általában nincs szükség külön vitaminra. Kiegészítőt csak állatorvosi javaslatra adj.',
 futoeger:'Teljes értékű futóegér-eleség mellett általában nincs szükség külön vitaminra. Kiegészítőt csak állatorvosi javaslatra adj.',
 degu:'Széna és degutáp mellett általában nincs szükség külön vitaminra. Kiegészítőt csak állatorvosi javaslatra adj.',
 torpesun:'Kiegyensúlyozott étrend mellett a sünnek nincs szüksége külön vitaminra. Kiegészítőt csak állatorvosi javaslatra adj.',
 cukormokus:'A cukormókusnak kalcium- és D3-vitamin-pótlás kell: a hiánya remegéshez és csontbetegséghez vezet. A készítményt és az adagot egzotikus állatokhoz értő állatorvossal egyeztesd.'});
Object.assign(TIPS,{
 eger:{kolyok:['A nőstény már 5 hetesen ivarérett: a nemeket időben válaszd szét.'],
  all:['Fajtárs kell neki: a nőstények csoportban jól megvannak, az idegen hímek verekednek.','Egérnek készült táp legyen az alap; szőlőt, mazsolát és rebarbarát soha ne adj.','Rácsos ketrecnél a rácsok legfeljebb 6 mm-re legyenek egymástól.','Pormentes, papíralapú almot használj: a faforgács és a fűrészpor légúti bajt okozhat.'],
  idos:['A daganat egérnél nagyon gyakori: minden csomót mutass meg az állatorvosnak.']},
 patkany:{kolyok:['Kb. 5 hetesen már szaporodhat: a nemeket addigra válaszd szét.'],
  all:['Egyedül nem tartható: azonos nemű párt vagy csoportot tarts.','Naponta legalább egy órát mozogjon a ketrecen kívül, felügyelet mellett.','Patkánytáp legyen az alap, kimért adagban: könnyen elhízik.','A farkánál soha ne emeld fel: a mellkasa alatt fogd, és támaszd meg a hátsó lábait.'],
  idos:['Az emlődaganat gyakori, és gyorsan nő: minden csomót mutass meg az állatorvosnak.']},
 futoeger:{all:['Társas állat: azonos nemű, együtt felnőtt párost tarts, idegen felnőttet ne tegyél mellé.','Üvegterrárium kell neki 20–30 cm mély alommal, hogy járatot áshasson.','A farkánál soha ne fogd meg: a bőr lecsúszhat róla.','Tömör futófelületű kerék kell: a léces kerékbe beakadhat a farka.','Szőlőt és rebarbarát ne adj: mérgező.']},
 'futoeger:kover':{all:['A természetben főleg rovarevő: a magkeverék mellé rendszeresen adj rovart.','A farka zsírt és vizet raktároz: a kerekded farok a jól táplált állat jele.','Gyakran jól megvan egyedül; a páros figyelmeztetés nélkül összeveszhet.','Homokfürdő kell neki, különben zsíros lesz a szőre.','A farkát soha ne fogd meg.']},
 degu:{all:['Egyedül soha ne tartsd: azonos nemű párt vagy csoportot tarts.','Széna korlátlanul, mellé kevés táp; gyümölcsöt és cukros csemegét ne adj, mert hajlamos a cukorbetegségre.','A farkánál soha ne fogd meg: ledobhatja a bőrét.','A meleget rosszul tűri: az ideális hőmérséklet 18–21 °C.','Hetente két-három alkalommal kínálj homokfürdőt.']},
 torpesun:{all:['Meleg kell neki: 24–29 °C. 18 °C alatt lelassul, és megbetegedhet.','Éjszakai és magányos állat: egyedül tartsd, és este foglalkozz vele.','Hajlamos az elhízásra: az adagot mérd ki, és legyen tömör futókereke.','Tejet, nyers húst és nyers tojást ne adj neki.','Fogás után moss kezet: szalmonellát hordozhat.'],
  idos:['Három éves kor fölött gyakori a daganat: fogyásnál, étvágytalanságnál vidd állatorvoshoz.']},
 cukormokus:{all:['Társas állat: egyedül nem tartható.','Naponta 1–2 órát foglalkozz vele, este: éjszaka aktív.','Az étrendje összetett: táp, nektárpótló keverék, rovar, zöldség és gyümölcs, kalciumpótlással. Egzotikus állatokhoz értő állatorvossal állítsd össze.','Magas ketrec kell, legfeljebb 2,5 × 1,3 cm-es rácstávolsággal: a legkisebb résen is kibújik.','Csokoládét és tejterméket soha ne adj.']}});
const RO_SW='Új eleségre fokozatosan, több nap alatt térj át, az újat a régihez keverve.';
Object.assign(FOOD,{
 eger:{h:'Az étrend alapja',base:['Egérnek készült, teljes értékű táp (pellet) legyen az alap. Ha magkeveréket kap, és kiválogatja belőle a kedvenc szemeit, válts pelletre.','Egy felnőtt egér naponta kb. 3–5 g eleséget eszik.','Kevés friss zöldség és gyümölcs a napi adag részeként adható, pl. sárgarépa, brokkoli, paprika, uborka, borsó, alma, körte.','Az adag egy részét szórd szét az alomban, hogy keresgélnie kelljen.','Friss víz mindig legyen fémcsöves itatóban: az egér rövid vízhiányba is belepusztulhat. Naponta ellenőrizd, hogy nem dugult-e el.'],
  freqAll:'A táp legyen mindig előtte; a friss adagot naponta egyszer, este add, mert éjszaka aktív. A romlandó maradékot naponta vedd ki.',sw:RO_SW,
  bad:['szőlő és mazsola (mérgező)','rebarbara (mérgező)','saláta (hasmenést okozhat)','zsíros és cukros csemege','sajt és más tejtermék (nincs rá szüksége)'],
  extra:'A saját ürülékét megeszi: ez természetes, így jut fontos vitaminokhoz. Napraforgómagot csak ritkán adj.'},
 patkany:{h:'Az étrend alapja',base:['Patkánynak készült, teljes értékű táp (kemény pellet) legyen az alap: koptatja a folyamatosan növő metszőfogait. A magkeverékből kiválogatja a magokat.','Az adagot a csomagolás szerint, naponta kimérve add: a patkány könnyen elhízik.','Mindenevő: kis mennyiségben zöldség, gyümölcs, főtt tojás, gabona és mag is adható, de a napi adag részeként, nem ráadásként.','Az eleséget szórd az alomba, vagy rejtsd kartoncsőbe, papírzacskóba: szeret keresgélni.','Friss víz mindig legyen itatóban; több patkánynak több itató kell. Naponta kétszer ellenőrizd.'],
  freqAll:'Naponta kétszer etesd, reggel és este: hajnalban és alkonyatkor eszik a legszívesebben. A romlandó maradékot vedd ki. Kerámiatálat használj.',sw:RO_SW,
  bad:['hagyma','citrusfélék','dió','rebarbara','szőlő és mazsola','csokoládé','cukros, zsíros étel (pl. tejtermék), legfeljebb ritka jutalomként'],
  extra:'A saját friss ürülékét megeszi: ez természetes, ne akadályozd meg. A földimogyoró és a napraforgómag zsíros: csak ritkán adj.'},
 futoeger:{h:'Az étrend alapja',base:['Futóegérnek készült, teljes értékű eleség legyen az alap, a gyártó adagolása szerint; egy forrás napi kb. 5 g pelletet ír. A magkeverékből kiválogatja a magokat, ezért a pellet a biztosabb.','Kevés friss zöldség és gyümölcs adható, pl. sárgarépa, uborka, sütőtök, édeskömény, brokkoli, alma, körte, dinnye.','Csemegének tökmag való; napraforgómagot csak ritkán adj, mert zsíros.','Az eleséget szórd az alomra: így keresgélhet, és kevesebb a civakodás.','Friss víz mindig legyen fémcsöves itatóban, akkor is, ha keveset iszik (egy felnőtt átlag napi 4 ml-t). Naponta ellenőrizd.'],
  freqAll:'A napi adagot szórd szét az alomban. Raktároz: a romlandó maradékot naponta vedd ki.',sw:'Hirtelen ne válts eleséget, mert gyomorpanaszt okozhat: az újat fokozatosan keverd a régihez.',
  bad:['szőlő (mérgező)','rebarbara (mérgező)','burgonya','paradicsomlevél','sok napraforgómag (zsíros, elhízáshoz vezet)','cukros, zsíros étel','saláta, legfeljebb nagyon kevés'],
  extra:'Ritkán lisztkukac is adható. Ha a szokottnál többet vagy kevesebbet eszik, iszik, vagy nedves az ürüléke, azonnal vidd állatorvoshoz.'},
 'futoeger:kover':{h:'Az étrend alapja',base:['A természetben főleg rovarevő, de növényt is eszik.','Fogságban jó minőségű futóegér- vagy hörcsögkeverék legyen az alap, kevés zöldséggel.','Rendszeresen adj rovart is: élő vagy szárított lisztkukacot, tücsköt. A cél kb. 18% fehérje az étrendben.','A farka zsírt és vizet raktároz: a kerekded farok a jól táplált állat jele. Ha a farka sovány, összeesett, keveset kap; ha kidudorodik, és a teste kövér, túl sok a zsíros csemege.','Friss víz mindig legyen.'],
  freqAll:'Az adagot mérd ki: a korlátlanul adott magkeverék elhízáshoz vezet. A farka vastagságát rendszeresen figyeld.',sw:false,bad:[],
  extra:'A túl sok gyümölcs és zöldség a források szerint fogproblémához vezethet. A rágáshoz mindig legyen előtte biztonságos fa.'},
 degu:{h:'Az étrend alapja',base:['Jó minőségű széna legyen mindig előtte, korlátlanul: ez az étrend nagy része, a bélműködéséhez és a fogai koptatásához is kell.','Degutáp naponta kis, kimért adagban: napi 1–2 evőkanál (kb. 10 g). Ha nincs degutáp, melaszmentes csincsilla- vagy tengerimalactáp is megfelel.','Leveles zöldség és pitypanglevél kis mennyiségben adható; egy forrás szerint legfeljebb hetente 1–2 alkalommal.','A tápot és a csemegét szórd szét a ketrecben: keresgél, és kevesebb a civakodás.','Friss víz mindig legyen itatóban, akkor is, ha keveset iszik.'],
  freqAll:'A széna és a víz legyen mindig előtte; a tápot naponta egyszer, kimérve add.',sw:'Új ételt mindig fokozatosan vezess be, különben megfájdul a hasa.',
  bad:['gyümölcs (sok benne a cukor)','cukros rágcsálócsemege','melaszt tartalmazó táp','aszalt gyümölcsös keverék','nyúl-, hörcsög- és futóegértáp','kukorica, borsó, burgonya','emberi étel'],
  extra:'A degu hajlamos a cukorbetegségre, ezért cukor- és zsírszegény étrend kell neki. A sárgarépa, a cékla, az édesburgonya és a paszternák is cukros: csak nagyon kis darabot adj, ritkán. A saját ürülékét megeszi: ez természetes.'},
 torpesun:{h:'Az étrend alapja',base:['Az alap sünnek vagy rovarevőnek készült táp, vagy jó minőségű, zsírszegény (súlykontrollos) macskatáp: naponta kb. 3–4 teáskanál; más forrás 2–3 teáskanál macskatápot ír.','Mellé naponta kb. 1–2 teáskanál apróra vágott zöldség vagy gyümölcs adható, pl. alma, körte, banán, főtt sárgarépa.','Rovar hetente 2–4 alkalommal: pl. 5–6 lisztkukac vagy 1–2 tücsök alkalmanként. Kerti rovart ne adj: növényvédő szer érhette.','Az étrend fehérjetartalma 30–50%, zsírtartalma 10–20% legyen (szárazanyagra számítva).','Friss víz mindig legyen; ha itatót használsz, ellenőrizd, hogy iszik-e belőle. Naponta cseréld.'],
  freqAll:'Éjszakai állat: este etesd. Az adagot mérd ki, mert hajlamos az elhízásra; a növésben lévő fiatal többet kaphat.',sw:false,
  bad:['tej és tejtermék (nem tudja megemészteni, hasmenést okoz)','nyers hús és nyers tojás (szalmonella)','avokádó (mérgező)','dió, magvak, földimogyoró (beszorulhat a szájpadlásába)','kemény étel, pl. nyers sárgarépa','csokoládé, cukorka, keksz','saláta és zeller (kevés a tápértéke)'],
  extra:'Kemény tojás hetente egyszer-kétszer adható csemegének. Kiegyensúlyozott étrend mellett vitamin nem kell.'},
 cukormokus:{h:'Az étrend alapja',base:['Mindenevő: a természetben fanedvet, mézgát, nektárt, virágport és rovarokat eszik.','A napi adag a testsúlya kb. 15–20%-a legyen.','Az étrend három fő része: cukormókusnak való, kiegyensúlyozott táp; nektárt és fanedvet pótló keverék; valamint kevés rovar, friss zöldség és gyümölcs. Az arányokról a források eltérnek (egyharmad-egyharmad, illetve fele részben nektárpótló), ezért az étrendet egzotikus állatokhoz értő állatorvossal állítsd össze.','Kalcium- és D3-vitamin-pótlás kell: a rovarokat tápláld fel, vagy szórd be kalciumporral.','Gyümölcsöt csak keveset adj: az édeset kiválogatja, a többit otthagyja.','Friss víz mindig legyen, tálban vagy itatóban; naponta cseréld.'],
  freqAll:'Éjszaka aktív: este etesd; egy forrás napi két etetést ír.',sw:false,
  bad:['csokoládé (mérgező)','tejtermék, joghurtos csemege','gyümölcskonzerv, cukorka, üdítő, kávé, tea','nyers hús és nyers tojás','gyümölcsmag','kint fogott rovar','növényvédő szerrel kezelt zöldség, gyümölcs'],
  extra:'A dió zsíros: csak ritkán adj. Egyes növények (pl. spenót, málna, eper, cékla, saláta) rontják a kalcium felszívódását: ezekből keveset adj. A helytelen étrend elhízáshoz, csontbetegséghez és fogbetegséghez vezet.'}});
const RO_VETC=['Állatorvos','Évente egyszer-kétszer vidd kisemlősökhöz értő állatorvoshoz; védőoltás nem kell neki.'];
const EG_Y=[['Megérkezés','Az első napokban hagyd megszokni az új helyét. Kicsi, gyors és ijedős állat: a ketrecet csendes helyre tedd, huzattól, közvetlen hőtől és más háziállattól távol.'],
 ['Társ','Fajtárs kell neki. A nőstények párban vagy csoportban jól megvannak; a hímek verekednek, hacsak nem együtt nőttek fel. Idegen hímeket ne szoktass össze, és patkánnyal vagy más rágcsálóval soha ne tartsd együtt.'],
 ['Ivarérés','Nagyon korán ivarérett: a nőstény már 5 hetesen vemhesülhet, és ellés után 24 órán belül újra. A nemeket időben válaszd szét; az ivartalanított hím élhet nőstényekkel.'],
 ['Szoktatás','Nem szereti a rendszeres fogdosást, de a korai, gyengéd szoktatás megkönnyíti a takarítást és az egészségügyi ellenőrzést. Hagyd, hogy megszagolja a kezed.']];
const PA_Y=[['Megérkezés','Hazavinni legalább 6 hetes korában szabad. Az első napokban hagyd megszokni az új helyét; a ketrec álljon csendes helyen, huzattól és közvetlen naptól távol.'],
 ['Társ','Egyedül nem tartható: a magányos patkány depressziós lehet. Azonos nemű párt vagy csoportot tarts, lehetőleg egy alomból. A nőstények gond nélkül megvannak együtt; a hímek akkor, ha együtt nőttek fel.'],
 ['Ivarérés','Kb. 5 hetesen már szaporodhat, és ellés után 24 órán belül újra vemhesülhet: a nemeket 5 hetes korig szét kell választani. Vegyes csoportban a hímet ivartalanítani kell.'],
 ['Szoktatás','Okos, kíváncsi állat: gyengéd, korai szoktatással könnyen kezelhető, és ritkán harap. Naponta foglalkozz vele.']];
const GE_Y=[['Megérkezés','6 hetes kora előtt nem kerülhet új gazdához. Az első napokban hagyd megszokni a helyét: a hirtelen stressz és az új környezet az arra hajlamos állatnál görcsrohamot válthat ki.'],
 ['Társ','Nagyon társas, egyedül ne tartsd: azonos nemű, egy alomból való páros vagy kis csoport a legjobb. A 10 hetesnél idősebb futóegér az idegen fajtársat megtámadhatja, ezért a társát fiatalon válaszd mellé.'],
 ['Ivarérés','Kb. 9–12 hetesen ivarérett, és ellés után 24 órán belül újra vemhesülhet: az ellenkező nemű fiatalokat időben válaszd szét.'],
 ['Szoktatás','Szelíd, de gyors, és nagyot ugrik. Hagyd, hogy magától a tenyeredre másszon; alvó állatot ne vegyél fel, és a farkánál soha ne fogd meg.']];
const DG_Y=[['Megérkezés','Az első napokban hagyd megszokni az új helyét. Nappal aktív, éjjel alszik, ezért jól megfigyelhető.'],
 ['Társ','Egyedül soha ne tartsd: egyedül szorong, és a szőrét rágja. Azonos nemű párt vagy csoportot tarts, vagy egy ivartalanított hímet nőstényekkel.'],
 ['Ivarérés','Kb. 75 napos korában ivarérett: az ellenkező nemű fiatalokat addigra válaszd külön.'],
 ['Szoktatás','Általában nem szereti, ha felemelik és hordozzák, de fiatal korától gyengéden szoktasd a kezedhez. A farkánál soha ne fogd meg.'],
 ['Étrend','A cukorbetegséget kiskorától helyes étrenddel lehet a legjobban megelőzni: széna, kevés táp, gyümölcs és cukros csemege nélkül.']];
const HH_Y=[['Megérkezés','Vásárlás után néhány napon belül vidd egzotikus állatokhoz értő állatorvoshoz. Éjszakai állat: csendes, félhomályos helyet szeret.'],
 ['Szoktatás','A fiatalon, gyengéden, naponta kézbe vett sün később kevésbé gömbölyödik össze. Ha megijed, összegömbölyödik és sziszeg: várd meg, amíg kienged.'],
 ['Tüskeváltás','A fiatalkori tüskéit kb. egy hónapos kora körül kezdi lecserélni; a maradó tüskék egyenként cserélődnek.'],
 ['Egyedül','Magányos állat: egyedül tartsd. Együtt tartva verekednek, főleg a hímek.'],
 ['Meleg','24–29 °C körüli hőmérséklet kell neki; 18 °C alatt lelassul, és legyengül.']];
const SG_Y=[['Megérkezés','Vásárlás után 48 órán belül vidd egzotikus állatokhoz értő állatorvoshoz. Éjszakai állat: nappal hagyd aludni, mert megzavarva ingerült lesz.'],
 ['Társ','Társas állat: egyedül nem tartható. Az új állatot a csoport megtámadhatja, ezért a társakat lehetőleg fiatalon, együtt válaszd.'],
 ['Szoktatás','Naponta 1–2 órát foglalkozz vele, este. A jól szoktatott állat szívesen alszik a ruhád zsebében vagy egy hordozózsákban.'],
 ['Ivartalanítás','A hímek ivartalanítása ajánlott, főleg ha társakkal él: az ivaros hím hajlamos az öncsonkításra. Bármely életkorban elvégezhető, egzotikus állatokhoz értő állatorvosnál.']];
Object.assign(CARE,{
 eger:{g:{kolyok:EG_Y,novendek:EG_Y,
  felnott:[['Napirend','Éjszaka aktív: napközben hagyd pihenni, és a ketrecet olyan helyre tedd, ahol az éjszakai mozgása nem zavar.'],['Társak','Az összeszokott csoportot ne bolygasd. A domináns egér lerághatja a társai bajszát és szőrét: ez gyakori a nőstények között. Ha verekednek, és vér folyik, azonnal válaszd szét őket.'],['Foglalkoztatás','Mászáshoz gyümölcsfaágat és kötelet, alagútnak karton- vagy műanyag csövet, rágnivalónak kartont és almafaágat adj. Az eleség egy részét rejtsd el.'],RO_VETC],
  idos:[['Idős kor','Idős korban lelassul, nehezebben mozog, és gyakoribb a szívbetegség, az ízületi gyulladás, a látásromlás.'],['Csomók','A daganat az egérnél nagyon gyakori, főleg az emlődaganat: minden csomót mutass meg mielőbb az állatorvosnak.'],['Ellenőrzés','Évente egyszer-kétszer vidd állatorvoshoz, és figyeld a súlyát, az étvágyát, a légzését.']]},
  i:['Rácsos ketrecnél a rácsok legfeljebb 6 mm-re legyenek egymástól, különben kibújik.','A kerék belül sima legyen, rés és lyuk nélkül, és akkora, hogy ne kelljen görbe háttal futnia.','Takarításkor a tiszta régi alom egy részét tedd vissza: az ismerős szag megnyugtatja.','Fészeknek papírt vagy szénát adj; vattaszerű anyagot ne, mert a lábára tekeredhet.'],
  p:[['Tüsszög, szaporán vagy nehezen lélegzik','Légúti betegség jele lehet, ami egérnél gyakori. Mielőbb vidd állatorvoshoz.'],['Csomót találtam rajta','A daganat nagyon gyakori, főleg az emlődaganat. Minden csomót mutass meg az állatorvosnak.'],['Vakarózik, hullik a szőre','Atka, bőrfertőzés vagy a társai szőrrágása okozhatja. Ha sokat vakarózik, vagy piros, sebes a bőre, vidd állatorvoshoz.'],['Nehezen eszik, fogy, nyáladzik','Fogprobléma jele lehet: a metszőfogai folyamatosan nőnek. Vidd állatorvoshoz, és adj rágnivalót.'],['Hasmenése van','A hasmenés, az étvágytalanság és a borzas, fénytelen szőr bélbetegséget jelezhet. Vidd állatorvoshoz; a salátát hagyd el.'],['Verekednek a hímek','A hímek általában verekednek, ha nem együtt nőttek fel. Válaszd szét őket, és kérdezd meg az állatorvost az ivartalanításról.'],['Erős a szaga','Az egér vizelete erős szagú. Naponta távolítsd el a nedves almot és az ürüléket, és hetente takarítsd ki a ketrecet, de a tiszta régi alom egy részét tedd vissza.']]},
 patkany:{g:{kolyok:PA_Y,novendek:PA_Y,
  felnott:[['Mozgás','Naponta legalább egy órát töltsön a ketrecen kívül, felügyelet mellett, biztonságos helyen: csukd be az ajtót és az ablakot, takard el a vezetékeket, tedd el a mérgező növényeket.'],['Társak','Az összeszokott csoportba ne tegyél be új állatot, és ne vegyél ki belőle, mert verekedéshez vezethet. Az ismeretlen felnőtt hímek verekednek. Ha a hímek összevesznek, az állatorvos az ivartalanításról tud tanácsot adni.'],['Napirend','Főleg éjszaka aktív, de napközben is van ébren. Erős fénytől és magas hangoktól (tévé, porszívó) távol tartsd.'],['Állatorvos','Évente vidd állatorvoshoz; védőoltás nem kell neki. Hajlamos a légúti betegségekre és a daganatokra: a tüsszögést, a nehéz légzést és minden csomót vizsgáltass meg.']],
  idos:[['Csomók','Az emlődaganat gyakori, főleg az idősödő nőstényeknél, és gyorsan nő. Minden csomót mutass meg mielőbb az állatorvosnak.'],['Súly','Az idősebb patkány hízékony: zsíros csemegét ne adj, és mérd rendszeresen a súlyát.'],['Ellenőrzés','Évente egyszer-kétszer vidd állatorvoshoz.']]},
  i:['Eggyel több búvóhely legyen, mint ahány patkány, több kijárattal.','Függőágy, kötél, létra és cső a mászáshoz; a berendezés ne foglalja el az egész ketrecet.','Takarításkor egy marék tiszta, használt fészekanyagot tegyél vissza: az ismerős szag megnyugtatja.','Az albínó (piros szemű) patkány különösen érzékeny az erős fényre.','Rágnivalónak adj rágófát: a metszőfogai folyamatosan nőnek.'],
  p:[['Tüsszög, szörcsög, nehezen lélegzik','A légúti betegség a patkány leggyakoribb fertőző betegsége. Mielőbb vidd állatorvoshoz, mert gyorsan rosszabbodhat. A piszkos ketrec és a poros alom ront rajta.'],['Piros váladék van a szeme vagy az orra körül','Ez festékanyag, nem vér: stressz vagy betegség jele. Mutasd meg az állatorvosnak.'],['Csomót találtam rajta','Az emlődaganat gyakori, és gyorsan nő. Minden csomót mielőbb vizsgáltass meg.'],['Vakarózik, hullik a szőre','Atka, bőrfertőzés vagy a társa szőrrágása okozhatja. Vidd állatorvoshoz.'],['Nehezen eszik, nyáladzik, fogy','Túlnőtt metszőfog jele lehet. Vidd állatorvoshoz.'],['Verekednek','Legyen elég étel és víz, külön tál, több szint és több kijáratú búvóhely. Ha valamelyik megsérül, vagy a verekedés pár napnál tovább tart, válaszd szét őket. Összeszokott csoportban a szokatlan verekedés betegséget vagy fájdalmat is jelezhet.'],['Ferdén tartja a fejét','A források a légúti betegség tünetei között említik. Mielőbb vidd állatorvoshoz.']]},
 futoeger:{g:{kolyok:GE_Y,novendek:GE_Y,
  felnott:[['Ásás','Ásó állat: mély alom kell neki, amelyben járatot építhet, és sok rágható, széttéphető anyag (karton, papír, széna).'],['Homokfürdő','Naponta kínálj sekély tálban tiszta, finom fürdőhomokot: ettől marad szép a bundája. Használat után vedd ki. A nagyon finom csincsillaport egy forrás a légutak miatt nem ajánlja.'],['Társak','Az összeszokott párt ne válaszd szét, és ne tegyél melléjük idegen felnőttet: verekedhetnek. Az összeszoktatás csak fokozatosan, elválasztó ráccsal próbálható meg.'],RO_VETC],
  idos:[['Idős kor','Egyéves kor fölött gyakori a vesebetegség: ha sokat iszik, sokat vizel vagy fogy, vidd állatorvoshoz.'],['Csomók','Idős korban daganat alakulhat ki, gyakran a hasi szagmirigyen: a hasán lévő csomót vagy sebet mutasd meg az állatorvosnak.'],['Ellenőrzés','Idős korban évente kétszer érdemes állatorvoshoz vinni.']]},
  i:['Rágnivaló: fűz-, mogyoró-, bükk-, nyír- vagy gyümölcsfaág; borostyánt, tiszafát és magyalt ne adj, mert mérgező.','Érdes kő a terráriumban: koptatja a karmait.','A terrárium álljon távol a tévétől, a monitortól és a porszívótól: érzékeny az ultrahangra.','Takarításkor a tiszta régi alom kb. harmadát tedd vissza.','Műanyag játékot és házat ne adj: szétrágja.'],
  p:[['Görcsrohama volt','A futóegerek kb. 20–40%-ánál fordul elő görcsroham, általában 2–3 hónapos kortól; hirtelen stressz, rossz megfogás vagy új környezet válthatja ki. Ritkán halálos, és nem okoz maradandó károsodást; a források szerint gyógyszer nem kell rá. Ha bizonytalan vagy, kérdezd meg az állatorvost.'],['Megsérült a farka, lejött róla a bőr','A farkánál megfogva a bőr lecsúszhat róla; a csupasz rész elhal, és amputálni kell. Azonnal vidd állatorvoshoz, és soha ne fogd meg a farkánál.'],['Sebes, kopasz az orra','Stressz jele lehet: összeférhetetlen társ, zsúfoltság, magas páratartalom. Vidd állatorvoshoz, és tartsd száraz helyen (50% alatti páratartalom).'],['Hasmenése van, borzas a szőre','Fertőző bélbetegség (Tyzzer-betegség) jele lehet: levert, görnyedten ül, nem eszik. Különítsd el a társaitól, és azonnal vidd állatorvoshoz.'],['Nem eszik, túl hosszú a foga','A metszőfogai folyamatosan nőnek; a túlnőtt fog fájdalmat okoz, és az állat nem eszik. Vidd állatorvoshoz, és adj rágófát.'],['Verekednek','Azonnal válaszd szét őket. Az idegen felnőtt futóegerek megtámadhatják egymást; egy forrás szerint a hímek különösen.'],['Folyik az orra vagy a szeme, levert','Betegség jele: vidd állatorvoshoz.']]},
 'futoeger:kover':{g:{all:[['Megérkezés','Hagyd megszokni az új helyét. Szelíd állat: lassú, gyengéd, rendszeres kézbevétellel könnyen megszelídül.'],['Egyedül vagy párban','Gyakran jól megvan egyedül. Azonos nemű páros is működhet, de figyelmeztetés nélkül összeveszhetnek: ha verekednek, azonnal válaszd szét őket.'],['Napirend','Főleg szürkületkor és éjszaka aktív: napközben hagyd nyugodtan pihenni, este foglalkozz vele.'],['Homokfürdő','Külön homokfürdő kell neki, különben zsíros, csomós lesz a szőre.'],['Élettartam','A források eltérnek: 2–4, illetve 5–7 évet írnak. Ezért az app ennél a fajnál nem számol életszakaszt, csak az életkort követi.'],['Állatorvos','Keress kisemlősökhöz értő állatorvost. Azonnal vidd el, ha nem eszik, levert, sípolva vagy nehezen lélegzik, hirtelen fogy, és összeesik a farka, nyáladzik, vagy kopasz, sebes foltja van.']]},
  i:['Tömör futókerék; egy forrás 20 cm átmérőt ír.','Biztonságos fa a rágáshoz: a fogai folyamatosan nőnek.','Műanyag játékot ne adj; kókuszhéj, fa és karton való neki.','A farkát soha ne fogd meg: megsérülhet.'],
  p:[['Sovány, összeesett a farka','A farka zsír- és vízraktár: az összeesett farok alultápláltságot vagy betegséget jelez. Ha közben hirtelen fogy vagy levert, vidd állatorvoshoz.'],['Kövér, kidudorodik a farka','Túl sok a zsíros csemege vagy a magkeverék, és kevés a mozgás. Mérd ki az adagot, és legyen futókereke.'],['Nyáladzik, kiejti az ételt, fogy','Túlnőtt fog jele lehet. Vidd állatorvoshoz, és legyen mindig rágnivaló fája.'],['Sípolva, kattogva vagy nehezen lélegzik','Légúti fertőzés jele lehet. Vidd állatorvoshoz; a terráriumot tartsd szárazon, jól szellőzve, poros és nyirkos alom nélkül.'],['Zsíros, csomós a szőre','Homokfürdő kell neki. Ha a bőre hámlik vagy sebes, vidd állatorvoshoz.'],['Vakarózik, hullik a szőre','Atka okozhatja: állatorvosi vizsgálat és kezelés kell.']]},
 degu:{g:{kolyok:DG_Y,novendek:DG_Y,
  felnott:[['Mozgás','Sokat ás, mászik és rág. Naponta fél óra vagy több mozgás jár neki a ketrecen kívül, felügyelet mellett.'],['Homokfürdő','Hetente két-három alkalommal kínálj homokfürdőt 20–30 percre, utána vedd ki: ha állandóan bent van, kiszárad a bőre.'],['Hőmérséklet','A meleget rosszul tűri, 30 °C fölött könnyen hőgutát kap. Az ideális 18–21 °C.'],['Állatorvos','Keress egzotikus állatokhoz értő állatorvost, és évente vidd el ellenőrzésre: súly, fogak, szem.']],
  idos:[['Szem','A szem elhomályosodása (szürkehályog) cukorbetegség jele lehet: vidd állatorvoshoz.'],['Súly','Tartsd a súlyát: a források szerint a hím legfeljebb kb. 275 g, a nőstény kb. 250 g legyen.'],['Fogak','A foga sárgás-narancs színű: ez a természetes. Ha kifehéredik, ha nyáladzik vagy nem eszik, vidd állatorvoshoz.']]},
  i:['Rágnivaló: alma-, körte-, kőris-, bükk- vagy tölgyág.','Ásóláda földdel és homokkal.','Tömör futókerék, kb. 35 cm átmérővel.','A ketrec fémből legyen: a műanyagot és a fát átrágja.','Takarításkor a tiszta régi alom kb. harmadát tedd vissza.'],
  p:[['Sokat iszik és vizel, homályos a szeme','Cukorbetegség jele lehet. Vidd állatorvoshoz, és nézd át az étrendjét: gyümölcs és cukros csemege ne legyen benne.'],['Nyáladzik, könnyezik a szeme, nem eszik','Fogbetegség jele lehet; a fog színének változása és a duzzadt arc is erre utal. Vidd állatorvoshoz.'],['Megsérült a farka, lejött róla a bőr','Ijedtében vagy rossz fogásnál „ledobhatja” a farka bőrét. Mielőbb vidd állatorvoshoz: amputálni kellhet. A farkánál soha ne fogd meg.'],['Meleg van a lakásban','30 °C fölött könnyen hőgutát kap. Tedd hűvös helyre, ablaktól és radiátortól távol; ha rosszul van, azonnal hívd az állatorvost.'],['Rágja a saját vagy a társa szőrét','Magány vagy unalom jele lehet. Legyen társa, rágnivalója, ásási lehetősége.'],['Tüsszög, folyik a szeme vagy az orra','Légúti betegség jele lehet. Vidd állatorvoshoz.'],['Verekednek','Legyen elég étel, víz és búvóhely, több helyen. Kisebb civakodás előfordul, de ha komoly a verekedés, válaszd szét őket.']]},
 torpesun:{g:{kolyok:HH_Y,novendek:HH_Y,
  felnott:[['Napirend','Éjszaka aktív: napközben alszik, este és éjjel mozog, eszik. Naponta engedd ki felügyelet mellett, biztonságos helyen.'],['Súly','Hajlamos az elhízásra: mérd rendszeresen. Ha összegömbölyödve is látszik az arca, a füle vagy a lába, túl kövér.'],['Önbekenés','Új vagy erős szagú anyagot megnyal, habos nyálat képez, és a tüskéire keni. Ez természetes viselkedés, nem betegség.'],['Higiénia','Szalmonellát és bőrgombát hordozhat: fogás és takarítás után moss kezet.'],['Állatorvos','Évente (egyes források szerint félévente) vidd ellenőrzésre; védőoltás nem kell neki. A karmait szükség szerint az állatorvos vágja le.']],
  idos:[['Daganat','Három éves kor fölött a daganat nagyon gyakori. Fogyás, étvágytalanság, levertség, bűzös száj vagy véres váladék esetén mielőbb vidd állatorvoshoz.'],['Fogak','A fogkő és az ínygyulladás gyakori: ha nem eszik, rossz a lehelete, vagy a száját kaparja, vizsgáltasd meg.'],['Ellenőrzés','Idős korban félévente érdemes állatorvoshoz vinni.']]},
  i:['Tömör futófelületű kerék: a rácsos kerékbe beszorul a lába.','Nehéz kerámiatál: a könnyűt felborítja.','Búvóhely: doboz, cső vagy kis házikó.','A lábára tekeredő hajszál elszoríthatja a lábát: rendszeresen nézd meg.','Rosszul lát, de kiválóan hall és szagol.'],
  p:[['Hideg, mozdulatlan, alig reagál','18 °C alatt tetszhalott állapotba (torporba) kerülhet, ami veszélyes: a több órás lehűléstől súlyosan megbetegedhet. Tedd melegebb helyre, és hívd az állatorvost. Téli álmot nem kell aludnia.'],['Meleg van a lakásban','29 °C fölött hőgutát kaphat. Tartsd 24–29 °C között, közvetlen naptól távol.'],['Hullik a tüskéje, hámlik a bőre','Tüskeatka vagy bőrgomba okozhatja: állatorvosi kezelés kell. Néhány tüske cserélődése természetes.'],['Imbolyog, oldalra dől, nem tud összegömbölyödni','Az „imbolygó sün szindróma” nevű idegrendszeri betegség jele lehet. Vidd állatorvoshoz.'],['Nem eszik, a száját kaparja','Fogbetegség, szájüregi daganat vagy a szájpadlásába szorult kemény falat okozhatja. Vidd állatorvoshoz.'],['Túl kövér','Mérd ki az adagot, és legyen futókereke. A fogyókúrát az állatorvossal egyeztesd.'],['Duzzadt, sebes a lába','Rátekeredett hajszál, rácsos kerék vagy rácsos aljzat okozhatja. Mielőbb vidd állatorvoshoz.'],['Sérült, könnyezik a szeme','A szemsérülés és a szaruhártya-fekély gyakori. Vidd állatorvoshoz.']]},
 cukormokus:{g:{kolyok:SG_Y,novendek:SG_Y,
  felnott:[['Foglalkozás','Naponta 1–2 óra (egy forrás szerint legalább 2 óra) közös idő kell neki. A kevés figyelmet kapó, magányos állat depressziós lehet, és viselkedési zavarai alakulhatnak ki.'],['Ketrecen kívül','Soha ne hagyd felügyelet nélkül a ketrecen kívül: könnyen megsérül, a legkisebb résen is átbújik, és mindent megrág, lenyel.'],['Súly','Mérd rendszeresen: a nőstény kb. 80–130 g, a hím kb. 100–160 g; egy forrás az egészséges súlyt 80–110, illetve 90–120 g-ra teszi. A túl sok cukor és szénhidrát elhízáshoz vezet.'],['Állatorvos','Évente vidd ellenőrzésre, bélsárvizsgálattal; védőoltás nem kell neki.']],
  idos:[['Idős kor','5–7 éves korától idősnek számít, de jó tartásban 10–14 évig is él.'],['Fogak','Figyeld a fogait és az arcát: a duzzanat az arcán vagy a szeme alatt fogtályog jele lehet, ami életveszélyes.'],['Ellenőrzés','Évente vidd állatorvoshoz, és mérd rendszeresen a súlyát.']]},
  i:['Fészekdoboz vagy alvózsák a nappali alváshoz.','Mászóágak: almafa vagy kezeletlen citrusfa; mandula-, kajszi-, cseresznye- és őszibarackfát, fekete diót ne adj.','Tömör futókerék, hinták, polcok.','Pamut fészekanyagot ne adj: a szálak az ujjára tekeredhetnek.','Könnyen szétrágható játékot ne adj: lenyeli a darabjait.'],
  p:[['Remeg a lába vagy a teste, sovány','Kalciumhiány jele lehet, ami a helytelen étrend következménye. Azonnal vidd állatorvoshoz.'],['Túl kövér','A normálisnál 10%-kal nagyobb testsúly túlsúlyt, 20%-kal nagyobb elhízást jelent: zsírmájhoz és szívbetegséghez vezet. Állatorvosi vizsgálat és étrendváltás kell.'],['Duzzadt az arca vagy a szeme alja','Fogtályog jele lehet; a cukros étrend és a rács rágása okozhatja. Azonnal vidd állatorvoshoz: életveszélyes lehet.'],['Hasmenése van','Fertőzés vagy élősködő okozhatja; kezeletlenül halálos lehet. Vidd állatorvoshoz, és utána mindig moss kezet.'],['Tépi a szőrét, harapja magát','Stressz, magány vagy az ivaros hímeknél jellemző öncsonkítás jele lehet. Vidd állatorvoshoz; legyen társa, és kapjon elég figyelmet.'],['Harap, hangoskodik','Idegen kézben, erőszakos megfogásnál vagy nappal megzavarva haraphat, hangoskodhat. Este, nyugodtan, fokozatosan foglalkozz vele.']]}});
Object.assign(HOME,{
 eger:[['Ketrec','Két egérnek legalább 80 × 50 cm alapterületű, 50 cm magas ketrec kell (más forrás 2–3 egérnek legalább 45 × 45 × 25 cm-t ír): minél nagyobb, annál jobb. A legjobb a rácsos ketrec műanyag tálcával, több szinttel; a rácsok legfeljebb 6 mm-re legyenek egymástól. Mély akváriumot (rossz a szellőzése) és fa ketrecet (beissza a vizeletet) ne használj.'],['Hely és hőmérséklet','18–22 °C az ideális (a források 18–26 °C-ot tartanak elfogadhatónak). Huzattól, közvetlen naptól és fűtőtesttől távol tartsd.'],['Alom és fészek','Pormentes, papír- vagy cellulózalapú almot használj, mély rétegben. Faforgácsot, fűrészport és illatosított almot ne: légúti bajt okozhat. Fészeknek papírt vagy szénát adj.'],['Kerék és berendezés','Belül sima, rés nélküli futókerék, búvóhelyek, csövek, létrák, mászóágak kellenek.'],['Itató','Fémcsöves itató, naponta ellenőrizve és frissen töltve.'],['Takarítás','Naponta távolítsd el az ürüléket és a nedves almot; a teljes takarítás hetente, legfeljebb kéthetente esedékes. A tiszta régi alom kb. harmadát tedd vissza: a túl gyakori takarítás megterheli.']],
 patkany:[['Ketrec','2–5 patkánynak legalább 90 × 60 × 120 cm-es (hossz × mélység × magasság), többszintes rácsos ketrec kell, tömör aljjal: a rácsos alj megsérti a lábát. Az üvegterrárium rosszul szellőzik, a hörcsögketrec kicsi, a fa ketrec beissza a vizeletet.'],['Hely és hőmérséklet','19–23 °C az ideális. Huzattól, közvetlen naptól és párás helyiségtől távol tartsd; nappal ne legyen túl világos, éjjel legyen sötét.'],['Alom és fészek','Vastag réteg pormentes, papír- vagy cellulózalapú alom kell. Fűrészport, poros faforgácsot, cédrust, fenyőt, illatosított almot és vattát ne használj. Fészeknek papírt vagy szénát adj.'],['Búvóhely és mászás','Eggyel több búvóhely, mint ahány patkány; függőágy, kötél, létra, cső. Futókerék csak nagy, legalább 30–35 cm átmérőjű és belül sima legyen.'],['Itató és tál','Több itató, naponta kétszer ellenőrizve, és nehéz kerámiatál: a fémtál a patkánynak zavaró, magas hangot ad.'],['Takarítás','A piszkos almot néhány naponta szedd ki, az almot hetente legalább kétszer cseréld, és hetente egyszer mosd ki a ketrecet. A piszkos ketrec légúti betegséghez vezethet.']],
 futoeger:[['Terrárium','Üvegfalú terrárium kell biztos hálótetővel és tömör aljjal, nem rácsos ketrec. 2–4 futóegérnek legalább 100 × 40 cm alapterület és 40 cm magasság kell; ideálisan kb. 50 cm magas. A hörcsögketrec nem alkalmas.'],['Alom','Az ásáshoz 20–30 cm mély alom kell: durva faforgács szénával keverve, vagy pormentes alom. Fűrészport ne használj. Fészeknek kartont, papírt, szénát adj; vattát és bolyhos fészekanyagot ne.'],['Hely és hőmérséklet','A források 18–22, illetve 20–24 °C-ot írnak. Száraz (kb. 50% vagy az alatti páratartalmú), huzatmentes helyre tedd, közvetlen naptól és radiátortól távol.'],['Kerék és berendezés','Tengely nélküli, nagy átmérőjű, tömör futófelületű kerék: a léces kerékbe beakadhat a lába vagy a farka. Fa alagút, kartoncső, rágófa, érdes kő.'],['Homokfürdő','Sekély tál tiszta, finom fürdőhomokkal.'],['Itató','Fémcsöves itató a terráriumon belül rögzítve; naponta ellenőrizd, mert a műanyagot megrágja.'],['Takarítás','Az ürüléket és a maradékot néhány naponta szedd ki; a nagytakarítás 2–3 hetente (egy forrás szerint 3–6 hetente) esedékes. A tiszta régi alom egy részét tedd vissza.']],
 'futoeger:kover':[['Terrárium','Biztonságosan zárható üvegterrárium vagy nagy rácsos ketrec kell, tömör aljjal; egy forrás legalább kb. 120 × 30 cm-es alapterületű üvegterráriumot ír.'],['Aljzat','Száraz homok vagy homok és föld keveréke kell, legalább 15–20 cm mélyen, hogy áshasson.'],['Hely és hőmérséklet','A források kb. 18–22, illetve 20–25 °C-ot írnak. Száraz (35–50% páratartalmú), jól szellőző helyre tedd, közvetlen naptól távol: a nyirkot rosszul tűri.'],['Kerék és búvóhely','Tömör futókerék (egy forrás 20 cm átmérőt ír), búvóhelyek, rágnivaló fa.'],['Homokfürdő','Külön tál tiszta fürdőhomokkal.'],['Tisztaság','Az aljzatot tartsd szárazon és tisztán, a homokfürdőt rendszeresen cseréld.']],
 degu:[['Ketrec','2–5 degunak legalább 90 × 60 × 120 cm-es, sokszintes fémketrec kell; a műanyagot átrágja. Az alja tömör legyen, ásható alommal.'],['Hely és hőmérséklet','18–21 °C az ideális; 30 °C fölött könnyen hőgutát kap. Ablaktól, közvetlen naptól és radiátortól távol tartsd.'],['Alom','Mély réteg széna, papírcsík és pormentes, nedvszívó alom.'],['Kerék és berendezés','Tömör futókerék kb. 35 cm átmérővel, hogy egyenes háttal futhasson; agyagcső alagútnak, ágak, polcok, fa búvóhely.'],['Homokfürdő','Sekély tál csincsilla- vagy hörcsöghomokkal, hetente két-három alkalommal, 20–30 percre.'],['Takarítás','A piszkos almot és a maradékot néhány naponta (lehetőleg naponta) szedd ki; a nagytakarítás kéthetente–havonta esedékes.']],
 torpesun:[['Ketrec','Legalább 60 × 90 cm alapterület kell, sima, magas fallal (jól mászik) és biztos tetővel. Rácsos aljat ne használj, mert megsérül a lába; rácsos oldalnál a rácsok legfeljebb 2,5 cm-re legyenek egymástól. Az üvegterráriumról a források eltérnek: van, amelyik megfelelőnek tartja (legalább kb. 110 literes), más a rossz szellőzés miatt nem ajánlja.'],['Hőmérséklet','24–29 °C az optimális (a források 21–32 °C-ot tartanak elfogadhatónak). 18 °C alatt kiegészítő fűtés kell; 29 °C fölött hőgutát kaphat. A páratartalom legyen 40% alatt.'],['Alom','8–10 cm puha, nedvszívó alom kell az ásáshoz: újrahasznosított papír vagy nyárfaforgács. Poros vagy illatosított almot, cédrust és kukoricacsutka-almot ne használj.'],['Kerék és búvóhely','Sünnek vagy csincsillának való, tömör futófelületű kerék, és legalább egy búvóhely.'],['Tálak és itató','Nehéz kerámiatálak; itató vagy tál friss vízzel.'],['Fény','Félhomályos, csendes hely; a források 12 óra világos, 12 óra sötét napirendet írnak.'],['Takarítás','Az ürüléket és a maradékot naponta távolítsd el; hetente mosd ki a ketrecet.']],
 cukormokus:[['Ketrec','Legalább 61 × 91 × 91 cm-es, magas ketrec kell, de minél nagyobb, annál jobb. A rácstávolság legfeljebb 2,5 × 1,3 cm legyen: a legkisebb résen is kibújik.'],['Hőmérséklet','15–32 °C-ot tűr, de a 27–31 °C-ot kedveli; télen kiegészítő fűtés kellhet. Szellőzőnyílástól és közvetlen naptól távol tartsd.'],['Fészek','Fészekdoboz vagy alvózsák a nappali alváshoz. Ha magasan van, maradjon fölötte hely, hogy a siklóhártyája ne súrlódjon a tetőhöz.'],['Alom','Papír, újrahasznosított papír vagy nyárfaforgács. Fenyő- és más puhafa-forgácsot (irritáló olajok) és pamutot ne használj.'],['Berendezés','Ágak, polcok, hinták, tömör futókerék.'],['Tisztaság','A tálakat és az itatót naponta mosd el; a nyers zöldséget és gyümölcsöt alaposan mosd meg.']]});
{const HBR={eger:{Ketrec:'Ferplast, Savic, Kerbl','Alom és fészek':'Chipsi','Kerék és berendezés':'Trixie'},patkany:{Ketrec:'Ferplast, Savic, Kerbl','Alom és fészek':'Chipsi','Búvóhely és mászás':'Trixie'},futoeger:{Alom:'Chipsi','Kerék és berendezés':'Trixie','Homokfürdő':'Trixie'},'futoeger:kover':{'Kerék és búvóhely':'Trixie','Homokfürdő':'Trixie'},
  degu:{Ketrec:'Ferplast, Savic, Kerbl',Alom:'Chipsi','Kerék és berendezés':'Trixie','Homokfürdő':'JR Farm'},torpesun:{Ketrec:'Ferplast, Savic',Alom:'Chipsi','Kerék és búvóhely':'Trixie'},cukormokus:{Ketrec:'Ferplast, Savic',Alom:'Chipsi'}};
 for(const k in HBR)HOME[k].forEach(c=>{if(HBR[k][c[0]])c[2]=HBR[k][c[0]]})}
const RO_YS=['kolyok','novendek'];
Object.assign(LESSONS,{
 eger:[{k:'kez',t:'Kézhez szoktatás',st:RO_YS,s:['Tedd a kezed a ketrecbe, és hagyd, hogy megszagolja.','Ha nyugodt, simogasd meg óvatosan.','Két kezedből formálj csészét a teste két oldalán, és így emeld fel.','Tartsd alacsonyan, egy felület fölött: könnyen leugrik.','Közben kínálj egy falatot.'],tip:'Kicsi, gyors és törékeny: ne szorítsd. Gyerek csak felnőtt felügyeletével fogja meg.'},L_CARRIER],
 patkany:[{k:'kez',t:'Kézhez szoktatás',st:RO_YS,s:['Hagyd, hogy megszagolja a kezed.','Egyik kezed tedd a mellkasa alá, a mellső lábai mögé; ne szorítsd.','A másik kezeddel támaszd meg a hátsó lábait.','Tartsd a testedhez közel.','Ha megszokta, hordd magadnál a pulóvered alatt, hogy megszokja a szagod.'],tip:'A farkánál soha ne emeld fel. Kisgyerek csak felügyelettel, a földön ülve fogja meg.'},L_CARRIER],
 futoeger:[{k:'kez',t:'Kézhez szoktatás',st:RO_YS,s:['Tedd a kezed a terráriumba, és hagyd, hogy megszagolja.','Ha nyugodt, simogasd meg óvatosan.','Hagyd, hogy a tenyeredre másszon, vagy fogd át a testét a mellső lábai mögött.','A másik kezeddel támaszd meg a hátsó lábait.','Tartsd alacsonyan, egy felület fölött: nagyot ugrik.'],tip:'A farkánál soha ne fogd meg: a bőr lecsúszhat róla. Alvó állatot ne vegyél fel.'},L_CARRIER],
 'futoeger:kover':[{k:'kez',t:'Kézhez szoktatás',s:['Lassan, gyengéden, rendszeresen foglalkozz vele.','Este próbálkozz, amikor ébren van.','A testét támaszd meg a tenyereddel.','A farkát soha ne fogd meg.'],tip:'Szelíd állat, ritkán harap.'},L_CARRIER],
 degu:[{k:'kez',t:'Kézhez szoktatás',st:RO_YS,s:['Tedd a kezed a ketrecbe, és hagyd, hogy megszagolja.','Ha nyugodt, simogasd meg óvatosan.','Két tenyérrel emeld fel: egyik kezed a mellkasa körül, a másik a hátsó lábait támasztja.','Tartsd alacsonyan, egy felület vagy az öled fölött: törékeny.','Közben adj egy falatot, hogy jó élmény legyen.'],tip:'A farkánál soha ne fogd meg: ijedtében ledobhatja a bőrét. Kézbevétel után kínálj homokfürdőt.'},L_CARRIER],
 torpesun:[{k:'kez',t:'Kézhez szoktatás',s:['Este próbálkozz, amikor ébren van.','Két tenyérrel, alulról emeld fel; ha összegömbölyödik, ne feszegesd.','Tartsd nyugodtan a tenyeredben, és várd meg, amíg kienged.','A háta tüskéinek finom simogatása segíthet, hogy ellazuljon.','Naponta foglalkozz vele: a rendszeresen kézbe vett sün kevésbé gömbölyödik össze.'],tip:'A tüskéi általában nem szúrják át a bőrt, de ha fél, vékony bőrkesztyűt használhatsz. Utána moss kezet.'},L_CARRIER],
 cukormokus:[{k:'kez',t:'Kötődés kialakítása',s:['Este foglalkozz vele, amikor ébren van.','Hordd magadnál alvózsákban vagy a ruhád zsebében, hogy megszokja a szagod.','Naponta 1–2 órát tölts vele.'],tip:'Ne fogd meg erőszakkal, mert megharaphat. Kisgyerek mellett légy óvatos: csíphet.'}]});
Object.assign(PLAY,{
 eger:{need:{all:'Nagyon mozgékony: futókerék, csövek, létrák és mászóágak kellenek neki, és akkora ketrec, amelyben ezek mellett is kényelmesen mozog.'},games:['Belül sima futókerék','Karton- vagy műanyag cső alagútnak','Gyümölcsfaág és kötél mászáshoz','Elszórt vagy papírzacskóba rejtett eleség','Karton és almafaág rágnivalónak'],engage:'Este foglalkozz vele, amikor magától aktív. Megfigyelni való állat: a társaságot a fajtársai adják.'},
 patkany:{need:{all:'Naponta legalább egy óra játék kell neki a ketrecen kívül, felügyelet mellett, patkánybiztos helyen. Ha szereti, napi legalább egy órát kézben is tölthet.'},games:['Kötél, létra, függőágy','Kartoncső és kartondoboz','Elrejtett eleség: papírzacskóban, csőben, az alomba szórva','Főtt, kihűlt tojás héjastul: ki kell találnia, hogyan nyitja ki','Rágófa'],engage:'Okos és társas állat: naponta foglalkozz vele. A jutalomfalat a napi adag része legyen.'},
 futoeger:{need:{all:'Sokat ás, rág és szalad: mély alom, tömör futókerék és sok rágható anyag kell neki.'},games:['Járatépítés a mély alomban','Kartoncső, kartondoboz, tojástartó széttépni','Szénával töltött kókuszhéj, gyümölcsfaág','Homokfürdő','Alomra szórt eleség keresése'],engage:'Nappal is van ébren, ezért jól megfigyelhető. Időnként rendezd át a berendezést, hogy legyen mit felfedeznie.'},
 'futoeger:kover':{need:{all:'Ásó állat: mély, száraz aljzat és tömör futókerék kell neki.'},games:['Ásás a mély aljzatban','Élő rovar: a vadászat mozgásra készteti','Kókuszhéj, fa és karton búvóhely','Homokfürdő'],engage:'Este foglalkozz vele, amikor magától aktív.'},
 degu:{need:{all:'Nappal aktív, sokat ás, mászik és rág. Sokszintes ketrec, tömör futókerék és naponta fél óra vagy több ketrecen kívüli mozgás kell neki, felügyelet mellett.'},games:['Ásóláda földdel és homokkal','Agyagcső alagútnak','Gyümölcsfaág és rágófa','Homokfürdő','Szétszórt eleség és széna keresése'],engage:'Nappal foglalkozz vele, amikor ébren van. A játékokat rendszeresen nézd át, és a megrongálódottat cseréld ki.'},
 torpesun:{need:{all:'Éjszaka sokat mozog: tömör futókerék kell neki, és naponta felügyelt mozgás egy biztonságos szobában.'},games:['Tömör futófelületű kerék','Csövek és búvóhelyek','Felügyelt felfedezés biztonságos helyen'],engage:'Játékkal ritkán játszik; a mozgás és a felfedezés köti le. Este foglalkozz vele.'},
 cukormokus:{need:{all:'Fán élő, sikló állat: magas ketrec, ágak, polcok és tömör futókerék kell neki, és naponta felügyelt idő a ketrecen kívül.'},games:['Mászás ágakon és polcokon','Hinta','Tömör futókerék','Kemény páncélú rovar: a rágása a fogkő ellen is jó'],engage:'Naponta 1–2 órát foglalkozz vele, este. A ketrecen kívül soha ne hagyd felügyelet nélkül.'}});
const TR_RO=n=>[['Állatorvoshoz','Zárt, jól szellőző, rágásbiztos hordozóban vidd, a megszokott almával és búvóhellyel.'],TR_HEAT,TR_HOME,TR_NOPASS(n)];
Object.assign(TRIP,{eger:TR_RO('Rágcsálóra'),patkany:TR_RO('Rágcsálóra'),futoeger:TR_RO('Rágcsálóra'),'futoeger:kover':TR_RO('Rágcsálóra'),degu:TR_RO('Rágcsálóra'),
 torpesun:[['Állatorvoshoz','Zárt, jól szellőző hordozóban vidd, puha alommal és búvóhellyel.'],['Hőmérséklet','Szállítás közben se hűljön le, és ne is melegedjen túl: 18 °C alatt legyengül, 29 °C fölött hőgutát kaphat. Soha ne hagyd az autóban.'],TR_HOME,TR_NOPASS('Sünre')],
 cukormokus:[['Állatorvoshoz','Zárt, szökésbiztos hordozóban vidd, a megszokott alvózsákjában.'],['Hőmérséklet','Szállítás közben se hűljön le: a 27–31 °C-ot kedveli. Soha ne hagyd az autóban.'],TR_HOME,TR_NOPASS('Erszényesmókusra')]});
Object.assign(SRC,{
 rspcaMouseD:['RSPCA: What To Feed Pet Mice','https://www.rspca.org.uk/adviceandwelfare/pets/rodents/mice/diet'],bcMouse:['Blue Cross: Pet Mice Care','https://www.bluecross.org.uk/advice/mouse/pet-mice-care'],
 pdsaMouse:['PDSA: Mice as pets','https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/small-pets/mice-as-pets'],merckMouse:['Merck Veterinary Manual: Providing a Home for Mice','https://www.merckvetmanual.com/all-other-pets/mice/providing-a-home-for-mice'],
 merckMR:['Merck Veterinary Manual: Mice and Rats as Pets','https://www.merckvetmanual.com/exotic-and-laboratory-animals/rodents/mice-and-rats-as-pets'],vcaRodO:['VCA Animal Hospitals: Owning a Rodent','https://vcahospitals.com/know-your-pet/rodents-owning'],
 rspcaRatD:['RSPCA: What To Feed Pet Rats','https://www.rspca.org.uk/adviceandwelfare/pets/rodents/rats/diet'],rspcaRatE:['RSPCA: Creating a good home for rats','https://www.rspca.org.uk/adviceandwelfare/pets/rodents/rats/environment'],
 bcRat:['Blue Cross: Caring for Your Pet Rat','https://www.bluecross.org.uk/advice/rat/caring-for-your-rat'],pdsaRat:['PDSA: Rats as pets','https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/small-pets/rats-as-pets'],
 merckRat:['Merck Veterinary Manual: Providing a Home for a Rat','https://www.merckvetmanual.com/all-other-pets/rats/providing-a-home-for-a-rat'],
 lvGerb:['LafeberVet: Basic Information Sheet – Gerbil','https://lafeber.com/vet/basic-information-for-gerbils/'],rspcaGerbE:['RSPCA: Creating a Good Home For Gerbils','https://www.rspca.org.uk/adviceandwelfare/pets/rodents/gerbils/environment'],
 rspcaGerbD:['RSPCA: What To Feed Your Gerbils','https://www.rspca.org.uk/adviceandwelfare/pets/rodents/gerbils/diet'],rspcaGerbH:['RSPCA: Caring For Your Pet Gerbils','https://www.rspca.org.uk/adviceandwelfare/pets/rodents/gerbils/health'],
 bcGerb:['Blue Cross: Caring for your gerbil','https://www.bluecross.org.uk/advice/gerbil/caring-for-your-gerbil'],merckGerb:['Merck Veterinary Manual: Providing a Home for a Gerbil','https://www.merckvetmanual.com/all-other-pets/gerbils/providing-a-home-for-a-gerbil'],
 merckGerbD:['Merck Veterinary Manual: Disorders and Diseases of Gerbils','https://www.merckvetmanual.com/all-other-pets/gerbils/disorders-and-diseases-of-gerbils'],vcaGerb:['VCA Animal Hospitals: Owning a Pet Gerbil','https://vcahospitals.com/know-your-pet/owning-a-pet-gerbil'],
 rvcDup:['Royal Veterinary Center: Duprasi (Fat-Tailed Gerbil) Care Sheet','https://royalveterinarycenter.com/en/care-sheets/duprasi'],adwDup:['Animal Diversity Web: Pachyuromys duprasi','https://animaldiversity.org/accounts/Pachyuromys_duprasi/'],
 wikiDup:['Wikipedia: Fat-tailed gerbil','https://en.wikipedia.org/wiki/Fat-tailed_gerbil'],bacDup:['Bacchus Residents: Duprasi Gerbil Care','https://www.bacchusresidents.org/duprasi-care.html'],
 lvDegu:['LafeberVet: Basic Information Sheet – Degu','https://lafeber.com/vet/basic-information-for-degus/'],rspcaDegu:['RSPCA: Keeping Degus as Pets','https://www.rspca.org.uk/adviceandwelfare/pets/rodents/degus'],
 rspcaDeguD:['RSPCA: What To Feed a Pet Degu','https://www.rspca.org.uk/adviceandwelfare/pets/rodents/degus/diet'],bcDegu:['Blue Cross: Degu Care and Wellbeing Advice','https://www.bluecross.org.uk/advice/degu/degu-care'],
 pdsaDegu:['PDSA: Degus as pets','https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/small-pets/degus-as-pets'],
 lvHh:['LafeberVet: Basic Information Sheet – African Pygmy Hedgehog','https://lafeber.com/vet/basic-information-for-hedgehogs/'],vcaHhF:['VCA Animal Hospitals: Feeding Hedgehogs','https://vcahospitals.com/know-your-pet/hedgehogs---feeding'],
 vcaHhH:['VCA Animal Hospitals: Hedgehogs – Housing','https://vcahospitals.com/know-your-pet/hedgehogs---housing'],vcaHhO:['VCA Animal Hospitals: Hedgehogs – Owning','https://vcahospitals.com/know-your-pet/hedgehogs---owning'],
 vcaHhP:['VCA Animal Hospitals: Hedgehogs – Problems','https://vcahospitals.com/know-your-pet/hedgehogs-problems'],merckHh:['Merck Veterinary Manual: Management of Hedgehogs','https://www.merckvetmanual.com/exotic-and-laboratory-animals/hedgehogs/management-of-hedgehogs'],
 lvSg:['LafeberVet: Basic Information Sheet – Sugar Glider','https://lafeber.com/vet/basic-information-for-sugar-gliders/'],vcaSgO:['VCA Animal Hospitals: Owning Sugar Gliders','https://vcahospitals.com/know-your-pet/sugar-gliders-owning'],
 vcaSgF:['VCA Animal Hospitals: Sugar Gliders – Feeding','https://vcahospitals.com/know-your-pet/sugar-gliders-feeding'],vcaSgD:['VCA Animal Hospitals: Sugar Gliders – Common Diseases','https://vcahospitals.com/know-your-pet/sugar-gliders-common-diseases'],
 merckSg:['Merck Veterinary Manual: Providing a Home for a Sugar Glider','https://www.merckvetmanual.com/all-other-pets/sugar-gliders/providing-a-home-for-a-sugar-glider']});
Object.assign(GSRC,{
 eger:{food:['rspcaMouseD','bcMouse','merckMouse','pdsaMouse'],care:['bcMouse','pdsaMouse','merckMouse','merckMR','vcaRodO'],trip:['euPets']},
 patkany:{food:['rspcaRatD','merckRat','pdsaRat','bcRat'],care:['rspcaRatE','bcRat','pdsaRat','merckRat','merckMR','vcaRodO'],trip:['euPets']},
 futoeger:{food:['rspcaGerbD','bcGerb','merckGerb','vcaGerb'],care:['rspcaGerbE','rspcaGerbH','bcGerb','merckGerb','merckGerbD','lvGerb','vcaGerb'],trip:['euPets']},
 'futoeger:kover':{food:['rvcDup','adwDup','wikiDup','bacDup'],care:['rvcDup','bacDup','adwDup','wikiDup'],trip:['euPets']},
 degu:{food:['rspcaDeguD','bcDegu','pdsaDegu','lvDegu'],care:['bcDegu','pdsaDegu','lvDegu','rspcaDegu'],trip:['euPets']},
 torpesun:{food:['vcaHhF','lvHh','merckHh'],care:['vcaHhH','vcaHhO','vcaHhP','lvHh','merckHh'],trip:['vcaHhH','euPets']},
 cukormokus:{food:['vcaSgF','merckSg','lvSg'],care:['vcaSgO','merckSg','lvSg','vcaSgD'],trip:['merckSg','euPets']}});
/* terméklisták: csak a márka oldalán vagy magyar webshopban megtalált tételek (ellenőrizve: 2026-10-11); sünnek és cukormókusnak nincs ellenőrzött márkás táp */
{const cage=[['Ferplast','többszintes ketrec','p'],['Savic','ketrec','p'],['Kerbl','ketrec','k']],bed=[['Chipsi','Carefresh cellulózalom','k']],toy=[['Trixie','fa rágójáték, alagút','k'],['JR Farm','rágnivaló','k']];
 Object.assign(PROD,{
  eger:{tap:[['Versele-Laga Rat & Mouse Complete','p'],['Beaphar Care+ futóegér- és egértáp','p']],alom:bed,felsz:[...cage,['Trixie','házikó, futókerék, itató','k']],jatek:toy},
  patkany:{tap:[['Versele-Laga Rat & Mouse Complete','p'],['Beaphar Care+ patkánytáp','p']],alom:bed,felsz:[...cage,['Trixie','házikó, itató','k']],jatek:[['Trixie','függőágy, alagút, fa rágójáték','k'],['JR Farm','rágnivaló','k']]},
  futoeger:{tap:[['Versele-Laga Hamster & Gerbil Complete','p'],['Beaphar Care+ futóegér- és egértáp','p']],alom:[['Chipsi','faforgács, Carefresh cellulózalom','k']],felsz:[['Trixie','futókerék, házikó, homokfürdő','k']],jatek:toy},
  degu:{tap:[['Versele-Laga Chinchilla & Degu Complete','p'],['Beaphar Care+ degutáp','p'],['Bunny degutáp (DeguTraum)','p'],['Széna: JR Farm, Vitakraft Vita Verde vagy Bunny','k']],alom:[...bed,['JR Farm','csincsillahomok a homokfürdőhöz','k']],felsz:[...cage,['Trixie','házikó, futókerék, itató','k']],jatek:toy},
  torpesun:{tap:[],alom:bed,felsz:[['Ferplast','nagy alapterületű ketrec','p'],['Savic','ketrec','p'],['Trixie','házikó, futókerék','k']],jatek:[]},
  cukormokus:{tap:[],alom:bed,felsz:[['Ferplast','többszintes ketrec','p'],['Savic','ketrec','p']],jatek:[]}});
 Object.assign(ROWL,{'Versele-Laga Rat & Mouse Complete':VL+'complete/term%C3%A9kek/complete-ratmouse','Versele-Laga Hamster & Gerbil Complete':VL+'complete/term%C3%A9kek/complete-hamstergerbil','Versele-Laga Chinchilla & Degu Complete':VL+'complete/term%C3%A9kek/complete-chinchilladegu',
  'Beaphar Care+ patkánytáp':BP+'care-plus','Beaphar Care+ futóegér- és egértáp':BP+'care-plus','Beaphar Care+ degutáp':BP+'care-plus','Bunny degutáp (DeguTraum)':'https://bunny-nature.de/produkte'});
 PL.Chipsi['Carefresh cellulózalom']='https://okosgazdi.hu/chipsi-carefresh-confetti-alom-kisallatoknak';
 const noFood='Ehhez a fajhoz nem találtunk ellenőrizhető, márkás tápot. Az étrendet a Táplálkozás lap és egy egzotikus állatokhoz értő állatorvos tanácsa szerint állítsd össze.';
 Object.assign(PNONE,{torpesun:{tap:noFood,jatek:'Játékkal ritkán játszik: futókerék és búvóhely kell neki (lásd a Felszerelés kategóriát).'},cukormokus:{tap:noFood,jatek:'Könnyen szétrágható játékot ne adj neki. Mászóágnak almafa vagy kezeletlen citrusfa való.'}})}
/* ---------- emlősök bővítése, B kör: tüskésegér, afrikai csíkos fűegér, afrikai törpeegér, afrikai törpepele ----------
   Ritkábban tartott fajok: a források főleg tenyésztői, menhelyi és ismeretterjesztő oldalak (lásd SRC és GSRC), ezért gyengébbek az A kör forrásainál.
   Életszakasz egyik fajnál sincs: a források nem adnak szakaszonként eltérő tanácsot, és az élettartamról több helyen eltérnek. */
const RB_VET=RO_VET1('Egzotikus kisemlősökhöz értő állatorvosnál: általános állapot, testsúly.');
Object.assign(MS,{tuskeseger:[RB_VET,EXCHECK],csikosfueger:[RB_VET,EXCHECK],torpeeger:[RB_VET,EXCHECK],torpepele:[RB_VET,EXCHECK]});
Object.assign(VIT,Object.fromEntries(['tuskeseger','csikosfueger','torpeeger','torpepele'].map(k=>[k,'Ennél a fajnál a vitaminigényről nincs megbízható forrásunk: kiegészítőt csak egzotikus kisemlősökhöz értő állatorvos javaslatára adj.'])));
Object.assign(TIPS,{
 tuskeseger:{all:['Társas állat: egyedül soha ne tartsd.','A farkánál soha ne fogd meg: nagyon törékeny, a bőr lecsúszhat róla.','Meleget igényel: 22–27 °C.','Hajlamos az elhízásra: a zsíros magvakat korlátozd.','Hetente egyszer-kétszer adj rovart vagy főtt tojást.']},
 csikosfueger:{all:['Nappal aktív, élénk állat: inkább megfigyelni való, mint kézbe való.','Párban vagy kis, azonos nemű csoportban tartható, de figyeld, nem verekednek-e.','Nagy, jól szellőző, szökésbiztos terrárium kell sok búvóhellyel.','Az étrend nagy része mag és gabona; mellé széna, alkalmanként rovar és zöld.']},
 torpeeger:{all:['Megfigyelni való állat: kézbe ne vedd, könnyen megsérül.','Mindig párban vagy kis csoportban tartsd.','Fedett üvegterrárium kell: a rácson kiszökik.','Mély vizestálat ne adj: belefulladhat.','Rendszeresen adj állati fehérjét, pl. szárított rovart.']},
 torpepele:{all:['Legalább 21 °C kell neki: hidegebben tetszhalott állapotba (torporba) kerülhet.','Kolóniában élő állat: egyedül ne tartsd.','Magas, mászásra berendezett, szökésbiztos terrárium kell, állatonként egy fészekodúval.','Nagyon gyors: inkább megfigyelni való, mint kézbe való.','Az étrendjébe rovar, gyümölcs, mag és nektárpótló is kell.']}});
Object.assign(FOOD,{
 tuskeseger:{h:'Az étrend alapja',base:['Mindenevő: a természetben magot, gyümölcsöt, száraz növényt, rovart, pókot és csigát eszik.','Fogságban jó minőségű rágcsálótáp (pellet) legyen az alap; a magot korlátozd.','Hetente egyszer-kétszer adj állati fehérjét: lisztkukacot, más rovart vagy főtt tojást. Állati fehérje nélkül a források szerint megrághatják egymás farkát.','Kevés leveles zöld, sárgarépa, tök adható; ritkán alma, körte, bogyós gyümölcs.','Friss víz mindig legyen, lehetőleg itatóban.'],
  freqAll:'Hajlamos az elhízásra: az adagot mérd ki, és adj neki sok mozgáslehetőséget.',sw:false,bad:[],
  extra:'A zsíros magvakon (napraforgó-, tök-, szezámmag) tartott tüskésegereknél elhízást és cukorbetegséghez hasonló állapotot írtak le: ezekből csak keveset adj. Cukros, zsíros emberi ételt ne kapjon.'},
 csikosfueger:{h:'Az étrend alapja',base:['A természetben főleg növény- és magevő: fűszárat, levelet, gyökeret, magot, gyümölcsöt eszik, rovart ritkábban.','Fogságban az étrend nagy része mag és gabona legyen: egy forrás jó minőségű egéreleséget ajánl vadmadár-eleséggel keverve.','Alkalmanként rovar, gyümölcs, zöldség, szárított virág, fűszernövény és levél adható.','Szénát és szalmát is adj: fészket épít belőle.','Friss víz mindig legyen.'],
  sw:false,bad:[],extra:'Az étrendjéről kevés a megbízható forrás: adj változatos étrendet, és kérj tanácsot egzotikus kisemlősökhöz értő állatorvostól.'},
 torpeeger:{h:'Az étrend alapja',base:['Mindenevő: növényi és állati eredetű táplálék is kell neki.','Az alap egér- vagy kisrágcsáló-táp, illetve apró magvak (pl. köles) keveréke; egy forrás madáreleség-keveréket ajánl.','Rendszeresen adj állati fehérjét: szárított rovart vagy apró lisztkukacot. Elegendő fehérje nélkül a források szerint megtámadhatják egymást.','Kevés leveles zöld vagy apróra vágott zöldség adható.','Vizet csak sekély tálban vagy apró itatóban adj: a mély tálba belefulladhat.'],
  freqAll:'Naponta adj friss eleséget és vizet. A méretéhez képest meglepően sokat eszik és iszik, de ne etesd túl: hajlamos az elhízásra.',sw:false,bad:[],
  extra:'A természetben kavicsokat halmoz a járata elé, és a rajtuk összegyűlő harmatot issza.'},
 torpepele:{h:'Az étrend alapja',base:['A természetben rovart és más gerinctelent, levelet, virágot, magot, gyümölcsöt, nektárt és fanedvet eszik.','Fehérje: rovar (tücsök, lisztkukac), főtt tojás vagy főtt csirkehús.','Gyümölcs és zöldség mértékkel: alma, banán, mangó, dinnye, bogyós gyümölcs, sárgarépa.','Mag: köles, pintyeleség, kevés napraforgó- és tökmag; váltogasd, hogy ne válogasson.','Nektárpótló is kell: pl. cukormókusnak vagy gekkónak való nektártáp, vagy hígított juharszirup.','Friss víz sekély tálban; van, amelyik az itatót is megszokja.'],
  freqAll:'Éjszaka aktív: este etesd. A friss étel maradékát 12 órán belül vedd ki.',sw:false,bad:[],
  extra:'Citrusfélét ne adj. Az étrendje összetett: kérj tanácsot egzotikus kisemlősökhöz értő állatorvostól.'}});
Object.assign(CARE,{
 tuskeseger:{g:{all:[['Megérkezés','Hagyd megszokni az új helyét. Éjszaka és szürkületkor aktív.'],['Társ','Nagyon társas: egyedül soha ne tartsd, kis, azonos fajú csoportban érzi jól magát. A zsúfoltság és a túl sok hím farokrágáshoz vezethet; legyen több búvóhely.'],['Farok','A farkánál soha ne emeld fel: nagyon törékeny, a bőr lecsúszhat róla.'],['Szaporodás','Kb. 2 hónaposan ivarérett; a vemhesség 5–6 hét, a kicsinyek szőrösen, nyitott szemmel születnek. Ha nem akarsz szaporulatot, azonos nemű csoportot tarts.'],['Élettartam','A források nagyon eltérnek: 2–3, 3–5, illetve 4–7 évet írnak. Ezért az app ennél a fajnál nem számol életszakaszt, csak az életkort követi.'],['Állatorvos','Keress egzotikus kisemlősökhöz értő állatorvost, és rendszeresen vidd el ellenőrzésre.']]},
  i:['Mászóágak, rágható ágak, futókerék: mászik és rág, de ritkán ás.','Szorosan záró hálótető: ügyesen megszökik.','Papíralapú alom vagy puha széna; cédrust és fenyőt ne használj.','Sok mozgáslehetőség kell neki, mert hajlamos az elhízásra.'],
  p:[['Megsérült a farka','A farka nagyon törékeny, a bőr lecsúszhat róla. Vidd állatorvoshoz, és soha ne fogd meg a farkánál.'],['Rágják egymás farkát','Zsúfoltság, túl sok hím vagy az állati fehérje hiánya okozhatja. Adj több helyet és búvóhelyet, és hetente egyszer-kétszer rovart vagy főtt tojást.'],['Túl kövér','Hajlamos az elhízásra. Mérd ki az adagot, korlátozd a zsíros magvakat, és adj több mozgáslehetőséget.'],['Sebes a bőre','Verekedés vagy éles tárgy okozhatja: a bőre sérülékeny. Vidd állatorvoshoz, és nézd át a csoportot és a berendezést.'],['Tüsszög, nehezen lélegzik','Légúti fertőzés jele lehet; a nyirkos alom és a rossz szellőzés hajlamosít rá. Vidd állatorvoshoz.'],['Verekednek','Összeszoktatáskor figyeld őket, és legyen több búvóhely. Ha megsebzik egymást, válaszd szét őket.']]},
 csikosfueger:{g:{all:[['Megfigyelni való állat','Nappal és szürkületkor aktív, élénk, kíváncsi, ezért jól megfigyelhető. Ideges természetű, és nem mindegyik szelídíthető: inkább nézni való, mint kézbe való.'],['Társ','Párban vagy kis, azonos nemű csoportban tartható, de egymással szemben agresszívek lehetnek: figyeld őket, és legyen sok búvóhely.'],['Szaporodás','A hím kb. 10 hetesen ivarérett; a vemhesség 21 nap.'],['Élettartam','A források eltérnek: átlagosan 2–3 évet, illetve kb. 4 évet írnak (fogságban 3–4,5 évet is feljegyeztek). Ezért az app ennél a fajnál nem számol életszakaszt.'],['Állatorvos','Az egészségügyi igényei összetettek lehetnek: keress egzotikus kisemlősökhöz értő állatorvost.']]},
  i:['Sok mászóág, rönk és fészek.','Széna és szalma, mint a füves élőhelyén.','Jól szellőző, szökésbiztos tető.'],
  p:[['Verekednek','Egymással szemben agresszívek lehetnek. Legyen sok búvóhely; ha megsebzik egymást, válaszd szét őket.'],['Nem hagyja magát megfogni','Nem mindegyik szelídíthető: zsákmányállat, nyílt helyen fenyegetve érzi magát. Ne erőltesd; a kézhez szoktatás tapasztalt tartónak való.'],['Betegnek tűnik','Az egészségügyi igényei összetettek lehetnek: vidd egzotikus kisemlősökhöz értő állatorvoshoz.']]},
 torpeeger:{g:{all:[['Megfigyelni való állat','Kézbe ne vedd: mindössze kb. 5 cm-es és 5 g-os, megriadva ugrik, és könnyen belső sérülést szenved.'],['Társ','Mindig párban vagy kis csoportban tartsd. A hímek egymással agresszívebbek.'],['Szaporodás','6–8 hetesen már szaporodhat; a vemhesség kb. 20 nap, az elválasztás 3 hetesen történik. Ha nem akarsz szaporulatot, azonos nemű csoportot tarts.'],['Napirend','Főleg éjszaka aktív, de napközben is látható. Kiváló mászó.'],['Élettartam','Kb. 2 évig él; a források 1–2 évtől 4 évig írnak.'],['Állatorvos','Keress egzotikus kisemlősökhöz értő állatorvost.']]},
  i:['Fedett üvegterrárium: a rácson és a legkisebb résen is kiszökik.','Kavics, ág, fa híd, kókuszhéj a berendezéshez.','Széna vagy szalma a fészekhez.'],
  p:[['Megtámadják egymást','Kevés fehérje vagy összeférhetetlen hímek állhatnak mögötte. Adj rendszeresen állati fehérjét; ha megsebzik egymást, válaszd szét őket.'],['Tüsszög, nehezen lélegzik','Légúti fertőzés jele lehet; a nyirkos, piszkos hely hajlamosít rá. Vidd állatorvoshoz.'],['Túl kövér','Hajlamos az elhízásra: a magvakat mértékkel add.'],['Leesett, megsérült','Apró és törékeny: az esés is megsebesítheti. Vidd állatorvoshoz.']]},
 torpepele:{g:{all:[['Megfigyelni való állat','Nagyon gyors és ügyes: csak nagy óvatossággal fogható meg, és a legtöbb példány nem szelídül meg. Éjszaka, szürkületkor és hajnalban a legaktívabb.'],['Társ','Kolóniában élő állat: egyedül ne tartsd. Egy forrás szerint a párban tartott állat is félénkebb, mint a nagyobb csoport tagja. Az ivar kb. 5 hónapos korig nehezen állapítható meg.'],['Meleg','Legalább 21 °C kell neki (a források 21–24 °C-ot írnak): hidegebben tetszhalott állapotba (torporba) kerülhet, ami tartósan ártalmas.'],['Élettartam','Átlagosan 4–6 évig él.'],['Állatorvos','A betegségét rejti, és az egészségügyi igényei összetettek: keress egzotikus kisemlősökhöz értő állatorvost. Levertség, légzési nehézség, szem- vagy orrfolyás, sérülés esetén azonnal vidd el.']]},
  i:['Állatonként egy fészekodú, és még egy tartalék.','Mászóágak, polcok, rönkök; tálka homokkal a hempergéshez.','Zárt vagy tányér alakú futókerék, kb. 20 cm-es vagy nagyobb: védi a farkát.','Fürdetni, ápolni nem kell: tisztán tartja magát.'],
  p:[['Hideg, mozdulatlan','21 °C alatt tetszhalott állapotba (torporba) kerülhet, ami tartósan ártalmas. Emeld a hőmérsékletet 21–24 °C-ra, és hívd az állatorvost.'],['Fogy, borzas a szőre, kevésbé aktív','A betegségét rejti: a súly, a szőr és az aktivitás változása már figyelmeztető jel. Vidd állatorvoshoz.'],['Nem használja a futókereket','Van, amelyik egyszerűen nem szereti: ez nem baj, ha van elég mászási lehetősége.']]}});
Object.assign(HOME,{
 tuskeseger:[['Terrárium','Üveg- vagy rácsos terrárium tömör aljjal és szorosan záró hálótetővel. Egy forrás kis csoportnak legalább 30 × 30 × 30 cm-t ír, egy másik 12–15 egérnek kb. 90 × 30 × 45 cm-t: a nagyobb a jobb, mert sok mozgás kell neki.'],['Hőmérséklet','Meleget igényel: a források 22–27 °C-ot, illetve kb. 27 °C-ot írnak. Huzattól óvd.'],['Alom','Papíralapú alom, puha széna vagy papírcsík; nem kell mély réteg, mert ritkán ás. Cédrust és fenyőt ne használj.'],['Berendezés','Több búvóhely, mászóágak, rágható ágak, futókerék.'],['Itató','Friss víz naponta, lehetőleg itatóból.'],['Takarítás','Naponta folttisztítás, hetente teljes takarítás.']],
 csikosfueger:[['Terrárium','Nagy, jól szellőző, szökésbiztos üvegterrárium kell hálós tetővel; egy forrás kb. 120 × 30 cm-eset ír.'],['Berendezés','Sok biztos búvóhely és házikó, mászóágak, rönkök, fészkek.'],['Alom és fészek','Széna és szalma a fészekhez.'],['Hőmérséklet','A felhasznált források nem adnak meg hőmérséklet-tartományt: kérdezd meg a tenyésztőt vagy az állatorvost.']],
 torpeeger:[['Terrárium','Fedett üvegterrárium kell: a rácsos ketrecből kiszökik. Egy forrás legalább kb. 60 cm hosszú terráriumot ír, egy másik kis kolóniának legalább 30 × 30 × 30 cm-t.'],['Hőmérséklet','21–26 °C, egyenletesen, huzat nélkül.'],['Alom és fészek','Papíralapú, apró szemű alom, amelyben mozogni és fészkelni tud; széna vagy szalma a fészekhez. Cédrust és fenyőt ne használj.'],['Berendezés','Kavics, ágak, fa híd és alagút, kókuszhéj búvóhely.'],['Víz','Sekély tál vagy apró itató; mély tálat ne adj.'],['Takarítás','Naponta folttisztítás, hetente teljes takarítás.']],
 torpepele:[['Terrárium','Magas, mászásra berendezett, szökésbiztos terrárium kell. Egy párnak legalább 45 × 45 × 60 cm; egy 90 cm magas terráriumban 4–6 állatos kis kolónia fér el.'],['Hőmérséklet','21–24 °C; ennél hidegebben nő a torpor veszélye.'],['Fészekodú','Állatonként egy, és még egy tartalék, papíralommal bélelve.'],['Aljzat','Legalább 5 cm puha aljzat: nyárfaforgács vagy papíralapú alom.'],['Berendezés','Ágak, polcok, rönkök; zárt vagy tányér alakú futókerék.'],['Takarítás','Folttisztítás néhány naponta; teljes alomcsere 3–6 hetente.']]});
{const HBR={tuskeseger:{Alom:'Chipsi',Berendezés:'Trixie'},torpeeger:{'Alom és fészek':'Chipsi'},torpepele:{Aljzat:'Chipsi'}};for(const k in HBR)HOME[k].forEach(c=>{if(HBR[k][c[0]])c[2]=HBR[k][c[0]]})}
Object.assign(LESSONS,{tuskeseger:[{k:'kez',t:'Kézhez szoktatás',s:['Két tenyeredből formált csészével emeld fel.','Ne szorítsd: a bőre és a farka sérülékeny.','Rövid, rendszeres alkalmakkal szoktasd.'],tip:'A farkánál soha ne fogd meg.'}]});
Object.assign(PLAY,{
 tuskeseger:{need:{all:'Sok mozgás kell neki, mert hajlamos az elhízásra: tágas hely, mászóágak és futókerék.'},games:['Mászóágak','Rágható ágak','Futókerék','Több búvóhely'],engage:'Este foglalkozz vele, amikor aktív.'},
 csikosfueger:{need:{all:'Nagyon aktív és kíváncsi: nagy terrárium, sok mászóág, rönk és búvóhely kell neki.'},games:['Mászóágak és rönkök','Fészeképítés szénából, szalmából','Búvóhelyek, házikók'],engage:'Nappal figyeld meg: ilyenkor a legélénkebb. Ne erőltesd a kézbevételt.'},
 torpeeger:{need:{all:'Kiváló mászó, és nagyon mozgékony: ágak, hidak, alagutak kellenek neki.'},games:['Ágak és fa hidak','Fa alagút','Kókuszhéj búvóhely','Kavicsok'],engage:'Megfigyelni való állat: ne vedd kézbe.'},
 torpepele:{need:{all:'A természetben nagy távolságokat jár be: magas terrárium, mászóágak, polcok és futókerék kell neki.'},games:['Mászóágak, polcok, rönkök','Zárt vagy tányér alakú futókerék','Tálka homokkal a hempergéshez','Élő rovar'],engage:'Este és éjszaka figyeld meg: ilyenkor aktív. A legtöbb példány nem szelídül meg.'}});
Object.assign(TRIP,{tuskeseger:TR_RO('Rágcsálóra'),csikosfueger:TR_RO('Rágcsálóra'),torpeeger:TR_RO('Rágcsálóra'),
 torpepele:[['Állatorvoshoz','Zárt, szökésbiztos, jól szellőző hordozóban vidd, a megszokott fészekanyagával.'],['Hőmérséklet','Szállítás közben se hűljön le: 21 °C alatt torporba kerülhet. Soha ne hagyd az autóban.'],TR_HOME,TR_NOPASS('Rágcsálóra')]});
Object.assign(SRC,{
 adwAco:['Animal Diversity Web: Acomys cahirinus','https://animaldiversity.org/accounts/Acomys_cahirinus/'],wikiAco:['Wikipedia: Spiny mouse','https://en.wikipedia.org/wiki/Spiny_mouse'],
 ssAco:['S & S Exotic Animals: Spiny Mouse Care Sheet','https://www.sandsexoticanimals.com/care/spiny-mouse.html'],ppAco:['PetPlace: Choosing a Spiny Mouse','https://www.petplace.com/article/small-mammals/general/choosing-a-spiny-mouse'],
 wikiPyg:['Wikipedia: African pygmy mouse','https://en.wikipedia.org/wiki/African_pygmy_mouse'],bacPyg:['Bacchus Residents: African Pygmy Mice','https://www.bacchusresidents.org/african-pygmy-mice.html'],
 ssPyg:['S & S Exotic Animals: Pygmy Mouse Care Sheet','https://www.sandsexoticanimals.com/care/pygmy-mouse.html'],
 adwLem:['Animal Diversity Web: Lemniscomys barbarus','https://animaldiversity.org/accounts/Lemniscomys_barbarus/'],critLem:['Crittery Exotics: Zebra Mice','https://crittery.co.uk/species-list/zebra-mice'],
 bacLem:['Bacchus Residents: Zebra Mice Care','https://www.bacchusresidents.org/zebra-mice-care.html'],
 critDor:['Crittery Exotics: African Pygmy Dormice','https://crittery.co.uk/species-list/african-pygmy-dormice'],apdDor:['AfricanPygmyDormice.com: Care','https://www.africanpygmydormice.com/care.php'],
 wikiDor:['Wikipedia: Woodland dormouse','https://en.wikipedia.org/wiki/Woodland_dormouse']});
Object.assign(GSRC,{tuskeseger:{food:['adwAco','ssAco','ppAco','wikiAco'],care:['wikiAco','ssAco','ppAco','adwAco'],trip:['euPets']},
 csikosfueger:{food:['adwLem','bacLem','critLem'],care:['critLem','bacLem','adwLem'],trip:['euPets']},
 torpeeger:{food:['bacPyg','ssPyg','wikiPyg'],care:['wikiPyg','bacPyg','ssPyg'],trip:['euPets']},
 torpepele:{food:['apdDor','critDor','wikiDor'],care:['critDor','apdDor','wikiDor'],trip:['euPets']}});
{const bed=[['Chipsi','Carefresh cellulózalom','k']],noFood='Ehhez a fajhoz nem találtunk ellenőrizhető, márkás tápot. Az étrendet a Táplálkozás lap és egy egzotikus kisemlősökhöz értő állatorvos tanácsa szerint állítsd össze.';
 Object.assign(PROD,{tuskeseger:{tap:[],alom:bed,felsz:[['Trixie','házikó, futókerék, itató','k']],jatek:[]},csikosfueger:{tap:[],alom:[],felsz:[['Trixie','házikó','k']],jatek:[]},torpeeger:{tap:[],alom:bed,felsz:[['Trixie','házikó','k']],jatek:[]},torpepele:{tap:[],alom:bed,felsz:[['Trixie','házikó','k']],jatek:[]}});
 Object.assign(PNONE,{tuskeseger:{tap:noFood},csikosfueger:{tap:noFood,alom:'Fészekanyagnak széna és szalma való.'},torpeeger:{tap:noFood},torpepele:{tap:noFood}})}
/* ---------- útmutatók 3/b kör: kétéltűek ----------
   Kilenc faj; a levelibéka (korallujjú, vörösszemű) és az unka (kínai tűzhasú, vöröshasú) változatai külön útmutatót kapnak (GVAR, gkey).
   Ha a változat nincs megadva, a lap a változat megadását kéri (VARPICK). Minden számadat forrásból van (SRC, GSRC; petvia-utmutatok-3b-keteltuek.md);
   ahol a források eltérnek, a szöveg a tartományt adja meg, vagy megnevezi az eltérést. A vöröshasú unka védett faj: az útmutató csak a meglévő
   állat tartásáról szól, beszerzésről és szaporításról nem. Leckék és játék fül nincs. */
Object.assign(GVAR,{'Korallujjú levelibéka':'levelibeka:korall','Vörösszemű levelibéka':'levelibeka:vorosszemu','Kínai tűzhasú unka':'unka:kinai','Vöröshasú unka':'unka:voroshasu'});
const VARPICK={levelibeka:'A korallujjú és a vörösszemű levelibéka igényei eltérnek (hőmérséklet, páratartalom, etetés).',unka:'A kínai tűzhasú és a vöröshasú unka tartása eltér (vízmélység, jogi helyzet).'};
const varPick=p=>`<div class="card" style="margin-top:14px" id="varPick"><p>${VARPICK[p.species]}</p><p class="sub">Add meg a profilban, melyik változat a tiéd, és megmutatom a hozzá tartozó útmutatót.</p><button class="btn" data-act="varEdit" data-id="${p.id}">Változat megadása</button></div>`;
const AM_LAW='A vöröshasú unka Magyarországon védett faj: a természetből befogni tilos, a tartásához és a szaporításához a természetvédelmi hatóság engedélye kell.';
Object.assign(FLAG,{'levelibeka:vorosszemu':`${FLAG.levelibeka} ${citesFlag('A vörösszemű levelibéka')}`,'unka:voroshasu':AM_LAW});
Object.assign(TIPS,{
 'levelibeka:korall':{all:['Nappal 24–29 °C, éjszaka 18–24 °C kell neki, a meleg végén sütkérezőhellyel.','Könnyen elhízik: a felnőttet hetente 2–3-szor etesd, és mérd a súlyát.','A rovarokat vitamin- és ásványianyag-porral szórd be.','Klórmentesített vizet használj a permetezéshez és a vizestálba.']},
 'levelibeka:vorosszemu':{all:['Könnyen túlmelegszik: tartsd 27 °C alatt, és figyeld hőmérővel.','Magas, párás (60–90%) terrárium kell neki nagy levelű növényekkel.','Éjszakai állat: este etesd, nappal hagyd aludni.','Kézbe csak akkor vedd, ha muszáj, benedvesített kesztyűben.']},
 'unka:kinai':{all:['Félig vízi terrárium kell neki: 2,5–10 cm mély vízzel és szárazulattal.','18–28 °C között érzi jól magát; sütkérezőlámpa nem kell.','A bőrváladéka irritáló: fogás után moss kezet, és ne nyúlj a szemedhez.','Társas állat: csoportban tartsd, de más fajjal ne keverd.']},
 'unka:voroshasu':{all:['Védett faj: a tartásához a természetvédelmi hatóság engedélye kell.','A leginkább vízi unka: mély (közel 25 cm-es) vízrész kell neki, kimászóval.','A bőrváladéka enyhén mérgező: fogás után moss kezet.','A természetben talált unkát hagyd a helyén.']}});
const AM_WATER='Klórmentesített vizet használj (vízkezelő szerrel kezelt csapvíz vagy forrásvíz); desztillált vizet ne.';
const AM_LID='Biztosan záró, de szellőző tető kell rá.';
const AM_MBDN='A csak tücsökből álló, kiegészítő nélküli étrend csontanyagcsere-betegséghez vezethet.';
const AM_UVB6='A forrás az UVB-fényforrás cseréjét félévente írja.';
const AM_ARR=['Megérkezés','A terráriumot még az állat érkezése előtt rendezd be, és ellenőrizd a hőmérsékletet és a páratartalmat.'];
const AM_ARRCB=['Megérkezés',AM_ARR[1]+' Fogságban tenyésztett állatot válassz: a befogott gyakran beteg vagy élősködőt hordoz.'];
const AM_ARRW=['Megérkezés','Beüzemelt (ciklusolt) akváriumba telepítsd: a vízben az ammónia és a nitrit 0 legyen.'];
const AM_HAND=['Kézbevétel','A kétéltűek bőre nagyon érzékeny, és a kéz melege is megterheli őket: inkább nézni való állat. Ha muszáj megfogni, benedvesített, púdermentes kesztyűben, röviden tedd; utána moss kezet, mert szalmonellát hordozhat.'];
const AM_HANDTOX=tox=>['Kézbevétel',`A bőrmirigyei ${tox} váladékot termelnek: inkább nézni való állat. Ha muszáj megfogni, benedvesített, púdermentes kesztyűben tedd; a váladék ne jusson szembe, szájba vagy sebbe, és előtte-utána moss kezet.`];
const AM_VET=['Állatorvos','Mutasd meg kétéltűekhez értő (egzotikus) állatorvosnak. A rossz étrend, a zsúfoltság, a túl sok kézbevétel és a rossz vízminőség a források szerint betegséghez vezet: a megelőzés a legjobb védekezés.'];
const AM_QEATT=['Nem eszik','Ellenőrizd hőmérővel és páramérővel a terráriumot: a rossz hőmérséklet és a stressz is elveheti az étvágyát. Az étvágytalanság betegség jele is lehet: ha tartósan nem eszik, vagy fogy, vidd állatorvoshoz.'];
const AM_QEATW=['Nem eszik','Mérd meg a vízhőmérsékletet és a vízértékeket: a túl meleg vagy rossz minőségű víz a leggyakoribb ok. Ha tartósan nem eszik, vagy fogy, vidd állatorvoshoz.'];
const AM_QFAT=['Elhízott','A fő ok a túletetés: adj kisebb adagot és több helyet a mozgáshoz.'];
const AM_QMBD=['Puha az állkapcsa, görbül a gerince, remeg','Csontanyagcsere-betegség jele lehet: kalcium, D3-vitamin vagy UVB-fény hiányában alakul ki, főleg ha csak tücsköt kap kiegészítő nélkül. Vidd kétéltűekhez értő állatorvoshoz, és nézd át az étrendet.'];
const AM_QRED=['Vörös a lába vagy a hasa','A „vörösláb” bakteriális fertőzés jele lehet (a lábak, néha a has kivörösödése, duzzanat): mielőbb vidd állatorvoshoz.'];
const AM_QCHY=['Sokat vedlik, fakó vagy szürkés a bőre, nem eszik','Bőrgombás fertőzés (chytridiomycosis) jele lehet, amely napok alatt az egész állományt megbetegítheti: azonnal vidd állatorvoshoz.'];
const AM_QMOLD=['Fehér, vattaszerű csomók a bőrén','Vízipenész (gombás fertőzés) jele lehet. Ellenőrizd a vízértékeket és a hőmérsékletet, és vidd állatorvoshoz.'];
const AM_QSHED=['Rajta maradt a levedlett bőr','A bennmaradt bőr (főleg az ujjakon) betegség jele lehet: mutasd meg állatorvosnak.'];
const AM_QSTONE=['Kavicsot vagy aljzatot nyelt','A lenyelt kavics bélelzáródást okozhat, ami halálos is lehet: vidd állatorvoshoz, és cseréld le az aljzatot.'];
const amFood=(base,young,adult,extra)=>({h:'Az étrend alapja',base,freq:{kolyok:young,novendek:young,felnott:adult,idos:adult},sw:false,bad:[],extra});
const amCare=(young,adult,i,p)=>({g:{kolyok:young,novendek:young,felnott:adult,idos:adult},i,p});
Object.assign(FOOD,{
 axolotl:amFood(['Húsevő: gilisztát (a nagyot feldarabolva), szúnyoglárvát, feketeférget, tubifexet, sórákot és süllyedő pisztráng- vagy lazacpelletet eszik.','Egy alkalommal annyit adj, amennyit kb. 15 perc alatt megeszik; a maradékot vedd ki, mert rontja a vizet.','Az eleséghalat az egyik forrás említi, a másik az élősködők miatt nem ajánlja: inkább kerüld. Sózott vagy tengeri halat ne adj.'],
  'A fiatal axolotlt naponta etesd.','A felnőttet hetente 2–3-szor (2–3 naponta) etesd. Könnyen elhízik: ne etesd túl.','Evés közben az aljzatot is lenyelheti: ezért ne legyen az akváriumban apró kavics.'),
 'levelibeka:korall':amFood(['Rovarevő: az alap a feltáplált tücsök; mellé giliszta, csótány és selyemhernyó adható. Viaszmoly-lárva és lisztkukac csak csemegének.','Egy alkalommal annyi tücsköt adj, amennyit 10–15 perc alatt megeszik (felnőttnek a források 2–8 tücsköt írnak).',LZ_GUT,'A rovarokat vitamin- és ásványianyag-porral szórd be: a források szerint fiatalnál hetente legalább kétszer, felnőttnél kb. hetente (2–4 etetésenként).'],
  'A fiatal békát naponta vagy másnaponta etesd.','A felnőttet hetente 2–3-szor etesd.','Fogságban gyakran elhízik: a fő ok a túletetés. '+AM_MBDN),
 'levelibeka:vorosszemu':amFood(['Rovarevő: az alap a feltáplált tücsök; mellé csótány, selyemhernyó, katonalégy-lárva és kis giliszta adható. A viaszmoly zsíros: csak ritkán.','A zsákmány ne legyen szélesebb a béka fejénél. Alkalmanként 3–8 rovart adj.',LZ_GUT,'Kiegészítők: a források kalciumot (D-vitaminnal) felnőttnél hetente 2–3-szor, fiatalnál naponta, multivitamint hetente egyszer írnak.'],
  'A fiatal békát naponta etesd.','A felnőttet a források szerint 1–3 naponta etesd, este: éjszaka aktív.',AM_MBDN),
 'unka:kinai':amFood(['Rovarevő: tücsköt, csótányt, kis gilisztát, lisztkukacot, viaszmolyt, selyemhernyót és katonalégy-lárvát eszik.','A zsákmány ne legyen szélesebb a fejénél; annyit adj, amennyit 15 perc alatt megeszik.',LZ_GUT,'Kiegészítők: az egyik forrás kalciumot (D-vitaminnal) minden etetéskor és multivitamint hetente 1–2-szer ír, a másik vitamin- és ásványianyag-port minden harmadik etetésnél.'],
  'A fiatal unkát naponta vagy másnaponta etesd.','A felnőttet a források szerint hetente 1–2-szer, illetve 3 naponta etesd.',AM_MBDN),
 'unka:voroshasu':amFood(['Rovarevő: a természetben rovarokat és más vízi gerincteleneket eszik. Fogságban az unkáknak tücsköt, legyet, lisztkukacot és férgeket adnak.','A forrás szerint a rovarokat minden harmadik etetésnél vitamin- és ásványianyag-porral kell beszórni.'],
  'A fiatal unkát naponta etesd.','A felnőttet 3 naponta etesd.','Az etetési adatok az unkák (Bombina nem) tartásáról szóló forrásból származnak: a vöröshasú unkára külön etetési útmutatót nem találtunk.'),
 nyilmeregbeka:amFood(['Apró élő eleséget eszik: röpképtelen muslicát, frissen kelt tücsköt, ugróvillást és ászkát.','A források békánként 20–50 muslicát, illetve annyit írnak, amennyit egy órán belül megeszik.','Kiegészítők: kalciumpor minden vagy minden második etetéskor, multivitamin hetente 1–2-szer.'],
  'A fiatal békát naponta etesd.','A felnőttet a források szerint hetente 3–4-szer, illetve naponta–másnaponta etesd.','A fogságban tenyésztett nyílméregbéka nem mérgező: a méreganyagot a vadon élők a táplálékukból szerzik.'),
 szarvasbeka:amFood(['Húsevő: az alap a feltáplált tücsök és csótány, mellé giliszta. A lisztkukac és a viaszmoly zsíros: csak ritkán.','A felnőtt kéthetente fagyasztott, felengedett egeret is kaphat; élő rágcsálót soha ne adj.','Etetőcsipesszel etesd, hogy ne az ujjadat nézze ennivalónak.','Kiegészítők: a forrás kalciumot (D-vitaminnal) naponta, multivitamint hetente ír.'],
  'A fiatal békát naponta etesd.','A felnőttet hetente 1–2-szer etesd.','Legyen kerek, de ne természetellenesen nagy: ha túl kövér, adj kevesebbet.'),
 torpekarmosbeka:amFood(['Húsevő: süllyedő békapelletet, fagyasztott szúnyoglárvát és sórákot, vízibolhát, élő feketeférget eszik. Az eleség legalább 40–50%-a fehérje legyen.','Rosszul lát: az ételt ejtsd elé, vagy csipesszel, pipettával add; kis agyagtányérról könnyebben megtalálja.','Annyit adj, amennyit pár perc alatt megeszik, és a maradékot vedd ki: rontja a vizet.'],
  'Naponta vagy másnaponta etesd, lehetőleg este.','Naponta vagy másnaponta etesd, lehetőleg este.','Lassan eszik: ha halakkal él együtt, figyeld, hogy neki is jusson.'),
 tigrisszalamandra:amFood(['Húsevő: az ideális eleség a giliszta (a kicsiknek feldarabolva), mellé feltáplált tücsök és csótány. A viaszmoly és az egérbébi zsíros: csak nagyon ritkán. Lisztkukacot az egyik forrás nem ajánl.','Annyit adj, amennyit 10–15 perc alatt megeszik (felnőttnek kb. két nagy giliszta).','A tücsköt hetente 1–2-szer szórd be kalcium- és vitaminkészítménnyel, és etetés előtt 24–48 órával tápláld fel. (Az egyik forrás szerzője szerint a porozás fölösleges; a másik kettő ajánlja.)'],
  'A fiatalt 1–2 naponta etesd.','A felnőttet szobahőmérsékleten hetente 2–3-szor etesd; hűvösebb helyen (kb. 16 °C alatt) elég hetente–kéthetente.','Könnyen elhízik: ne etesd túl. Etetés előtt kopogtass a terrárium falán: megtanulja a jelet, és gyakran megszelídül.'),
 tuzhasugote:amFood(['Húsevő: gilisztát (a nagyot feldarabolva), szúnyoglárvát, sórákot és tubifexet eszik, élőt vagy fagyasztottat. A száraz gőtetáp csak kiegészítés, és nem minden állat fogadja el. Lisztkukacot ne adj.','A maradékot 10–15 percen belül vedd ki.'],
  'A fiatalt naponta etesd.','A felnőttet másnaponta etesd.','Az újonnan vett gőte gyakran napokig nem eszik, és nem megy vízbe: ez többnyire a szállítás és a korábbi rossz tartás következménye. Ha más betegségjel nincs, adj neki nagyon sekély vizű pihenőhelyet.'),
 bordasgote:amFood(['Húsevő: süllyedő gőte- vagy halpelletet (40–50% fehérje), garnélapelletet, feldarabolt gilisztát, fagyasztott szúnyoglárvát, sórákot és feketeférget eszik.','Annyit adj, amennyit kb. 20 perc alatt megeszik; a maradékot fél órán belül vedd ki.','Eleséghalat rendszeresen ne adj: betegséget hordozhat.'],
  'A fiatalt naponta többször, keveset etesd, heti egy koplalónappal.','A felnőttet másnaponta etesd.','A felnőttek megeszik a lárvákat és a fiatalokat: különböző méretű állatokat ne tarts együtt.')});
Object.assign(CARE,{
 axolotl:amCare([['Megérkezés','Az akváriumot a betelepítés előtt legalább két héttel indítsd be, és ellenőrizd vízteszttel: az ammónia és a nitrit 0 legyen.'],['Fiatalon','A fiatal axolotl naponta eszik. A fiatalok megcsíphetik, megehetik egymást: csak hasonló méretűeket tarts együtt.'],['Kézbevétel','Kézbe ne vedd: a bőre és a kopoltyúja sérülékeny. Ha át kell helyezni, puha hálóval, röviden tedd, vagy tereld akváriumvízzel töltött edénybe.']],
  [['Társak','Csak fajtársaival tartsd: a kis halat megeszi, a nagyobb vagy agresszív hal megsérti a kopoltyúját. Felnőttek elég hellyel együtt tarthatók; hímeket csak bő búvóhellyel.'],['Nyári meleg','24 °C fölött túlmelegszik: nyáron figyeld hőmérővel. A hálós fedél és egy ventilátor hűti a vizet.'],AM_VET],
  ['Búvóhely (barlang, cső): nem kötelező, de jó neki.','Strapabíró növények: a gyengébbeket kiássa.','Kevés fény: az erős fény stresszeli.','Permetezőcső vagy dekoráció a szűrő kifolyója elé, hogy megtörje az áramlást.'],
  [['Nem eszik','A leggyakoribb ok a túl meleg vagy rossz minőségű víz; lehet fertőzés vagy lenyelt tárgy is. Mérd meg a vízhőmérsékletet és a vízértékeket; ha nem javul, vidd állatorvoshoz.'],['A felszínen lebeg, nem eszik','Túlmelegedés jele lehet: mérd meg a vizet. Ha 24 °C fölött van, hűtsd fokozatosan, és ha nem javul, vidd állatorvoshoz.'],AM_QMOLD,AM_QSTONE,['Puffadt','A puffadás betegség jele: vidd állatorvoshoz.'],AM_QFAT]),
 'levelibeka:korall':amCare([AM_ARRCB,['Etetés fiatalon','A fiatal béka naponta vagy másnaponta eszik, és a rovarait gyakrabban kell vitaminporral beszórni, mint a felnőttét.'],['Kézbevétel','A nagyobb, jobban kézbe vehető békák közé tartozik, de a bőre így is érzékeny: a lehető legkevesebbet fogd meg, szappan- és krémmentes, nedves kézzel vagy benedvesített kesztyűben. Utána moss kezet.']],
  [['Társak','Társas: több hasonló méretű béka együtt tartható. Nagyon kicsi békát ne tegyél nagyobbak mellé, mert megehetik.'],['Vedlés','Időnként levedli és megeszi a bőrét; előtte a bőre zavarosnak látszik. Ez természetes.'],['Elhízás','Fogságban gyakran elhízik: mérd rendszeresen a súlyát, és ha hízik, adj kevesebbet.'],AM_VET],
  ['Vastag ágak ülőhelynek: legalább olyan vastagok legyenek, mint a béka teste.','Növények takarásnak.','Agyagcserép ülő- és búvóhelynek.','Nagy, sekély vizestál, amelybe beleülhet.'],
  [AM_QEATT,AM_QFAT,AM_QMBD,AM_QRED,AM_QCHY,['Nehezen lélegzik','A rosszul szellőző terrárium légúti bajt okozhat: javíts a szellőzésen, és vidd állatorvoshoz.']]),
 'levelibeka:vorosszemu':amCare([AM_ARRCB,['Etetés fiatalon','A fiatal béka naponta eszik, és a rovarait naponta kell kalciummal beszórni.'],AM_HAND],
  [['Társak','Hasonló méretű békák együtt tarthatók; felnőtt hímeket ne tarts együtt, és más fajjal ne keverd.'],['Éjszakai állat','Nappal a leveleken alszik, este kel fel: nappal ne zavard, és este etesd.'],['Vedlés','Naponta–néhány hetente vedlik, és megeszi a levedlett bőrét.'],AM_VET],
  ['Átlós ágak és nagy levelű növények a talajtól a tetőig, amelyek elbírják a békát.','Legalább két búvóhely.','Sekély, fel nem borítható vizestál.','Digitális hő- és páramérő, naponta ellenőrizve.'],
  [['Túlmelegedés','Könnyen túlmelegszik: az egyik forrás szerint már a rövid ideig tartó, 27 °C fölötti meleg is végzetes lehet. Nyáron figyeld hőmérővel.'],AM_QEATT,['Száraz a bőre, levert','Kiszáradás jele lehet: ellenőrizd a páratartalmat és a vizestálat, és vidd állatorvoshoz.'],AM_QMBD,AM_QRED,AM_QCHY]),
 'unka:kinai':amCare([AM_ARR,['Etetés fiatalon','A fiatal unka naponta vagy másnaponta eszik.'],AM_HANDTOX('mérgező')],
  [['Társak','Társas: csoportban érzi jól magát. Más unkafajjal vagy más kétéltűvel ne tartsd együtt.'],['Szökés','Ügyes szökő: a tető zárjon szorosan.'],AM_VET],
  ['Kimászó a vízből: lapos kő vagy parafakéreg.','Búvóhelyek a szárazulaton.','Két hőmérő: egy a szárazon, egy a vízben.'],
  [AM_QEATT,AM_QSHED,AM_QRED,AM_QMBD,['Beesett vagy puffadt a hasa','Élősködők vagy bélelzáródás (pl. lenyelt kavics, kéregdarab) jele lehet: vidd állatorvoshoz.'],AM_QCHY]),
 'unka:voroshasu':amCare([['Jogi tudnivalók',AM_LAW+' Ez az útmutató a már engedéllyel tartott állat gondozásáról szól.'],['Etetés fiatalon','A fiatal unka naponta eszik.'],AM_HANDTOX('csípős, enyhén mérgező')],
  [['Jogi tudnivalók',AM_LAW+' Ez az útmutató a már engedéllyel tartott állat gondozásáról szól.'],['Éves ritmus','A természetben március végén, április elején jön elő, egész nyáron a vízben vagy a közelében marad, és ősszel húzódik szárazföldi zugba telelni. A teleltetésről kérj tanácsot kétéltűekhez értő állatorvostól.'],AM_HANDTOX('csípős, enyhén mérgező'),AM_VET],
  ['Sűrű vízinövényzet: a természetben is a növényzettel benőtt vizet kedveli.','Kimászó és szárazföldi búvóhely.','Kis szűrő a vízrészbe.'],
  [AM_QEATT,AM_QSHED,AM_QRED,AM_QCHY,['Különös pózba merevedik','Ha megriad, védekező pózt vesz fel („unkareflex”): ilyenkor hagyd békén.']]),
 nyilmeregbeka:amCare([['Megérkezés',AM_ARR[1]+' A kezdőknek ajánlott fajok fogságban tenyésztve kaphatók.'],['Etetés fiatalon','A fiatal béka naponta eszik, apró eleséget (muslicát, ugróvillást).'],AM_HAND],
  [['Társak','Fajonként eltér: a Dendrobates auratus és a D. leucomelas csoportban tartható, a D. tinctorius territoriális, ezért párban vagy egyedül való.'],['Meleg','28 °C fölött a meleg halálos lehet: nyáron figyeld hőmérővel. Fűtés többnyire nem kell.'],AM_VET],
  ['Vastag avarréteg az aljzaton.','Élő növények és búvóhelyek.','Sekély vízfelület: a mély vízbe belefulladhat.'],
  [AM_QEATT,['Penészedik a terrárium','A nagyon párás terráriumban a jó légmozgás kulcsfontosságú: javíts a szellőzésen.'],AM_QMBD,AM_QRED,AM_QCHY]),
 szarvasbeka:amCare([AM_ARR,['Növekedés','Gyorsan nő: 6–18 hónapos korára eléri a felnőtt méretét. A hím 6–10 cm-es, a nőstény 10–20 cm-es lesz.'],['Kézbevétel','Éles fogai vannak, és harap: inkább nézni való állat. Csak akkor vedd kézbe, ha feltétlenül szükséges, kesztyűben; utána moss kezet.']],
  [['Egyedül tartsd','Territoriális, és a fajtársát is megeheti: egyedül kell tartani.'],['Ha betokozódik','Ha az aljzat kiszárad vagy kevés az eleség, kemény külső bőrrétegbe burkolózik, és halottnak tűnhet. Nedvesítsd újra az aljzatot: a burkot levedli és megeszi.'],AM_VET],
  ['Vastag, nyirkos aljzat, amelybe beáshatja magát.','Búvóhely és élő növény (pl. szobai futóka).','Akkora sekély vizestál, amelybe beleülhet.'],
  [AM_QEATT,AM_QSTONE,AM_QFAT,AM_QRED,AM_QMBD,['Megharapott','A nagy példány harapása vérezhet: a sebet tisztítsd ki, és etetéshez mindig csipeszt használj.']]),
 torpekarmosbeka:amCare([['Megérkezés',AM_ARRW[1]+' Társas állat: párban vagy csoportban tartsd.'],['Kézbevétel','Kézbe ne vedd: teljesen vízi, a vízen kívül 15–20 percnél tovább nem marad életben. Áthelyezéshez akváriumi hálót használj; az akvárium körüli munka után moss kezet.']],
  [['Társak','Békés halakkal tartható, pl. guppival, neonhallal, zebradánióval, páncélosharcsával; garnélával és csigával is.'],['Vedlés','Havonta 2–3-szor vedlik: előtte a bőre fehéres, egy darabban jön le, és megeheti. Ha ennél gyakrabban vedlik, ellenőrizd a vízminőséget.'],AM_VET],
  ['Búvóhelyek: barlang, fa.','Éles szél nélküli növények.','Agyagtányér etetőhelynek.'],
  [AM_QEATW,AM_QMOLD,['Puffadt a hasa, zavaros vagy duzzadt a szeme','Betegség jele: vidd állatorvoshoz.'],['Tartósan a felszínen lebeg','Betegség jele lehet: ellenőrizd a vízértékeket, és vidd állatorvoshoz.'],AM_QRED]),
 tigrisszalamandra:amCare([AM_ARR,['Etetés fiatalon','A fiatal szalamandra 1–2 naponta eszik; a gilisztát darabold fel neki.'],['Kézbevétel','A lehető legkevesebbet fogd meg: előtte moss kezet, öblítsd le alaposan, és nedves kézzel vagy kesztyűben nyúlj hozzá. A bőrváladéka mérgező lehet: ne jusson szembe, szájba, sebbe.']],
  [['Társak','Magányos állat. Két hasonló méretű felnőtt elfér egy nagyobb terráriumban, de kicsit naggyal ne tarts együtt, és etetéskor megharaphatják egymást.'],['Meleg','A hűvöset jobban tűri, mint a meleget: a források szerint tartósan 25–27 °C fölött veszélybe kerül. Fűtés nem kell.'],AM_VET],
  ['Felnőttenként legalább egy nagy búvóhely.','Nedvességgrádiens: az egyik vég legyen nedvesebb, a másik szárazabb.','Vastag aljzat, amelybe beáshatja magát.'],
  [AM_QEATT,AM_QFAT,AM_QSTONE,['Sebes a bőre, fekély van az orrán','A túl nedves, rosszul szellőző terrárium bőrfertőzést okozhat. Vidd állatorvoshoz, és javíts a szellőzésen.'],AM_QMBD]),
 tuzhasugote:amCare([AM_ARRW,['Fiatalon','Az átalakulás után a fiatal gőte rendszerint szárazföldön él; az ivarérésig 1–3 év telik el.'],AM_HANDTOX('mérgező')],
  [['Társak','Több gőte együtt tartható, ha van elég hely; más kétéltűvel ne tartsd együtt.'],['Meleg','Hűvös vizet igényel: 24 °C fölé ne menjen (az egyik forrás szerint már 23 °C fölött kerülendő).'],AM_VET],
  ['Sűrű vízinövényzet és úszó növények (pl. jávai moha).','Vízből kiálló kő vagy úszó sziget pihenőhelynek.','Hálós fedél: kiszökik.'],
  [AM_QEATW,['Nem megy vízbe','Az újonnan vett gőténél gyakori, a szállítás és a korábbi rossz tartás következménye. Ha más betegségjel nincs, adj neki nagyon sekély vizű pihenőhelyet.'],AM_QMOLD,['Beesett a hasa, duzzadt a szeme vagy rózsaszín fekély van rajta','Betegség jele: vidd kétéltűekhez értő állatorvoshoz.']]),
 bordasgote:amCare([AM_ARRW,['Növekedés','Gyorsan nő: kb. 10 hónaposan ivarérett. Fogságban jellemzően 15–23 cm-esre nő.'],['Kézbevétel','Kézbe ne vedd; áthelyezéshez puha hálót használj. Védekezésül éles bordái az oldalán lévő szemölcsökön át kiszúrhatnak; fogságban ez ritka.']],
  [['Társak','Csak fajtársaival tartsd: más gőtét megehet. Az egyik forrás szerint békés halak (guppi, molli, platti) mellé tehető.'],['Meleg','A hideget jól tűri, a meleget nem: a víz ne legyen tartósan 23 °C fölött.'],AM_VET],
  ['Sűrű növényzet, jávai moha búvóhelynek.','Kis úszó sziget pihenőhelynek.','A vízszint legyen kb. 5 cm-rel a perem alatt: kiszökhet.'],
  [AM_QEATW,AM_QMOLD,AM_QSTONE,AM_QCHY])});
const AM_TERR='Exo Terra, Trixie',AM_TECH='Exo Terra, Zoo Med',AM_TANK='JUWEL, AQUAEL',AM_FILT='EHEIM, AQUAEL',AM_TEST='Tetra, JBL, sera';
Object.assign(HOME,{
 axolotl:[['Akvárium','Egy felnőttnek legalább 45 cm hosszú akvárium kell; a források kifejlett állatnak 78 litert vagy többet ajánlanak. Két felnőttnek egy 60 × 30 × 37 cm-es akvárium elég. A víz legalább 15 cm mély legyen. Fedél kell rá: kiugorhat.',AM_TANK],
  ['Vízhőmérséklet','10–22 °C között tartsd; a források szerint 16–18 °C körül érzi magát a legjobban, 24 °C fölött túlmelegszik. Fűtő ritkán kell; a fél napon belüli, néhány foknál nagyobb ingás is megterheli.'],
  ['Vízminőség','A pH 6,5–8,0 legyen (ideális 7,4–7,6); ammónia 0, nitrit 0, nitrát 10 ppm alatt, klór és klóramin 0. A források heti 10–30% vízcserét írnak. '+AM_WATER,AM_TEST],
  ['Szűrő és áramlás','Jó szűrés kell, de az erős áramlás stresszeli: permetezőcsővel vagy dekorációval törd meg. Etetés után (vagy legalább hetente kétszer) szívd le a maradékot és az ürüléket.',AM_FILT],
  ['Aljzat','Finom akváriumi homok (legfeljebb 1 mm-es szemcse) vagy csupasz alj; ha kő, akkor a fejénél jóval nagyobb. Közönséges akváriumi kavics ne legyen benne: lenyeli, és bélelzáródást okoz.'],
  ['Fény','Külön világítás nem kell; az erős fény stresszeli.']],
 'levelibeka:korall':[['Terrárium','1–4 békának legalább 75 literes terrárium kell; a magasabb, mászóágakkal berendezett terrárium jobb. '+AM_LID,AM_TERR],
  ['Hőmérséklet','Nappal 24–29 °C legyen a terráriumban, a meleg végén akár 32 °C; az egyik forrás 35 °C-os sütkérezőhelyet is ír. Éjszaka 18–24 °C-ra hűlhet.',AM_TECH],
  ['Páratartalom','A források 60–70%-ot, illetve a terrárium részei szerint 30–70%-ot írnak. Naponta vagy néhány naponta permetezz; az aljzat nyirkos legyen, ne tocsogjon. Jobb a szárazabb, jól szellőző terrárium, mint a vizes.'],
  ['Fény','Gyenge UVB-fény ajánlott (segíti a kalcium hasznosítását), napi 10–12 óra világítással. '+AM_UVB6,AM_TECH],
  ['Aljzat','Kókuszrost, finom föld, nagy folyami kő vagy nedves papírtörlő. Kavics, homok, apró kéreg és hüllőszőnyeg ne legyen benne.'],
  ['Víz','Nagy, sekély tál tiszta vízzel, naponta cserélve. '+AM_WATER]],
 'levelibeka:vorosszemu':[['Terrárium','Magas terrárium kell: egy békának legalább 45 × 45 × 60 cm-es, ez 2–4 felnőttnek is megfelel. A tető részben háló legyen a szellőzésért. '+AM_LID,AM_TERR],
  ['Hőmérséklet','Nappal 24–27 °C legyen; éjszaka 21–24 °C-ra hűlhet. Két forrás szerint ne menjen 27 °C fölé, mások nappalra 29 °C-ig írják: a 27 °C alatti a biztonságos. Fűtőlap csak termosztátról menjen; fűtőkő ne legyen.',AM_TECH],
  ['Páratartalom','A források 60–70%, 70–80%, illetve 70–90% közötti értéket írnak: tartsd 60–90% között, naponta permetezve.'],
  ['Fény','10–12 óra világítás; gyenge UVB-fény ajánlott, úgy, hogy a béka el tudjon húzódni előle. '+AM_UVB6,AM_TECH],
  ['Aljzat','Kókuszrost vagy nedves tőzegmoha; kavics, apró kéreg és hüllőszőnyeg ne legyen. Hetente folttisztítás, legalább havonta teljes csere.'],
  ['Víz','Sekély (2,5–5 cm), fel nem borítható tál, naponta tisztítva. '+AM_WATER]],
 'unka:kinai':[['Terrárium','2–3 unkának 38–57 literes (kb. 45 × 45 × 45 cm-es) terrárium kell; hat állatig a forrás legalább 60 × 30 × 30 cm-eset ír. Minden további állatnak legalább 15 liter jár. '+AM_LID,AM_TERR],
  ['Víz és szárazulat','Félig vízi: a források a terület felét, illetve kétharmadát írják víznek. A víz 2,5–10 cm mély legyen, kimászóval. A forrás háromhetente részleges vízcserét ír; kis szűrő segít. '+AM_WATER],
  ['Hőmérséklet','18–28 °C között tartsd (az egyik forrás szerint 24–26 °C az ideális, egy másik nappalra 21–24 °C-ot ír); éjszaka 16 °C-ig hűlhet. Sütkérezőlámpa nem kell; a fűtés csak termosztátról menjen.',AM_TECH],
  ['Páratartalom','50–80%.'],
  ['Fény','Az egyik forrás gyenge UVB-fényt ajánl napi 10–12 órára, félévente cserélve.',AM_TECH],
  ['Aljzat','A szárazulaton nagy, lapos kövek, kókuszrost, nedves tőzegmoha vagy parafakéreg. Kavics és apró kéreg ne legyen: lenyelheti.'],
  ['Tisztítás','Naponta folttisztítás, hetente alapos takarítás.']],
 'unka:voroshasu':[['Terrárium','A forrás az unkáknak hat állatig legalább 60 × 30 × 30 cm-es, jól szellőző terráriumot ír, amelynek kb. kétharmada víz, egyharmada szárazulat. '+AM_LID,AM_TERR],
  ['Víz','A vöröshasú unka a leginkább vízi unka: a forrás közel 25 cm mély vizet és kis szűrőt ajánl neki, háromhetente részleges vízcserével. '+AM_WATER],
  ['Hőmérséklet','A forrás az unkáknak 18–28 °C-ot ír; a víz szobahőmérsékletű legyen.']],
 nyilmeregbeka:[['Terrárium','2–3 békának 45 × 45 × 45 cm-es üvegterrárium kell, nagyobb csoportnak 60 × 45 × 60 cm-es vagy nagyobb. '+AM_LID,AM_TERR],
  ['Hőmérséklet','21–27 °C között tartsd; éjszaka 20–21 °C-ra hűlhet. 28 °C fölött a meleg halálos lehet. Fűtés többnyire nem kell.',AM_TECH],
  ['Páratartalom','70–100%: naponta legalább egyszer permetezz (a források napi háromszori permetezést is írnak), jó szellőzés mellett.'],
  ['Fény','12 órás nappal LED- vagy gyenge UVB-fénnyel; az UVB a források szerint nem feltétlenül szükséges.'],
  ['Aljzat','Alul drénréteg (agyaggolyó vagy kavics) hálóval letakarva, rá kókuszrost, orchideakéreg és tőzegmoha keveréke, a tetején vastag avarréteg.',AM_TECH],
  ['Víz','Sekély medence vagy tál, hogy ne fulladhasson bele. '+AM_WATER]],
 szarvasbeka:[['Terrárium','Egy békának 38–75 literes, inkább széles, mint magas terrárium kell, szorosan záró hálótetővel.',AM_TERR],
  ['Hőmérséklet','Nappal 24–29 °C, éjszaka 21–24 °C legyen. (Az egyik forrás 18–29 °C közötti szobahőmérsékletet ír.)',AM_TECH],
  ['Páratartalom','70–80%: naponta legalább egyszer permetezz; az aljzat nyirkos legyen, ne vizes.'],
  ['Fény','A forrás gyenge UVB-fényt ajánl napi 10–12 órára, félévente cserélve.'],
  ['Aljzat','Kókuszrost vagy tőzegmoha, felnőttnek 7,5–10 cm vastagon. Kavics, kő és hüllőszőnyeg ne legyen benne.',AM_TECH],
  ['Víz','Akkora sekély tál, amelybe beleülhet; naponta tisztítsd. '+AM_WATER]],
 torpekarmosbeka:[['Akvárium','Egy békának kb. 10, kettőnek kb. 19 liter kell, többnek 38–75 literes akvárium. A víz ne legyen 30 cm-nél mélyebb. Fedél kell rá (a hálós a legjobb): kiugorhat.',AM_TANK],
  ['Vízhőmérséklet','18–27 °C (a források 22–26, 18–25, illetve 22–27 °C-ot írnak). Közvetlen napra ne tedd: a víz ott 5 °C-kal is melegebb lehet a szobánál.',AM_FILT],
  ['Vízminőség','A pH 6,5–7,8 legyen. 2–4 hetente cserélj 10–25% vizet, szűrő nélkül legalább hetente; teljes vízcserét ne végezz. A pótvíz hőmérséklete legfeljebb 2 °C-kal térjen el. '+AM_WATER,AM_TEST],
  ['Szűrő','Álló vagy gyenge áramlású víz kell neki; a nagy, erős szűrőt kerüld, mert érzékeny a zajra és a rezgésre.'],
  ['Aljzat','Homok vagy nagy szemű akváriumi kavics; az apró kavicsot lenyelheti, ami bélelzáródást okoz.'],
  ['Fény','10–12 óra világítás; UVB-fény nem kell.']],
 tigrisszalamandra:[['Terrárium','Egy felnőttnek legalább 50 × 25 cm alapterületű (kb. 38–57 literes), kettőnek 75 × 30 cm-es (kb. 75 literes) terrárium kell; az alapterület fontosabb a magasságnál. '+AM_LID,AM_TERR],
  ['Hőmérséklet','10–24 °C között aktív és jó étvágyú: szobahőmérsékleten (kb. 22 °C) vagy hűvösebben tartsd. Fűtés nem kell.'],
  ['Aljzat és nedvesség','Legalább 10 cm vastag, adalékmentes föld vagy kókuszrost: nyirkos legyen, de összenyomva ne csöpögjön. Kavics, cédrus- és fenyőkéreg ne legyen benne. A tőzeget az egyik forrás a savassága miatt kerülendőnek tartja, egy másik ajánlja.',AM_TECH],
  ['Páratartalom','Az egyik forrás 70% körüli páratartalmat és napi permetezést ír.'],
  ['Fény','Különleges világítás nem kell: elég a szoba nappali fénye. Közvetlen nap és napozólámpa ne érje. (Az egyik forrás gyenge UVB-fényt ajánl, egy másik szerint az UV árthat a szemének és a bőrének.)'],
  ['Víz','Sekély, nehéz tál, amelybe könnyen be- és kimászik; pár naponta cseréld. '+AM_WATER],
  ['Tisztítás','Naponta folttisztítás; az aljzatot a források 2–4 havonta cserélik teljesen.']],
 tuzhasugote:[['Akvárium','Egy gőtének legalább 57, kettőnek legalább 75 literes, inkább hosszú, mint magas akvárium kell, hálós fedéllel. A víz legalább másfélszer olyan mély legyen, mint a leghosszabb gőte; legyen benne kimászó (kiálló kő, úszó növény).',AM_TANK],
  ['Vízhőmérséklet','14–24 °C; az egyik forrás szerint már 23 °C fölött kerülendő a meleg.'],
  ['Vízminőség','2–4 hetente cserélj 10–25% vizet. '+AM_WATER,AM_TEST],
  ['Szűrő','Lassú vagy mérsékelt áramlás kell: sodrásban rosszul úszik.',AM_FILT],
  ['Aljzat','Nagy, sima kavics vagy pala, amelyet nem tud lenyelni.'],
  ['Fény','10–12 óra világítás; a forrás gyenge UVB-fényt ajánl.']],
 bordasgote:[['Akvárium','Gőténként 15–19 liter víz kell: egy 38 literes akvárium 1–2 gőtének elég. A víz 15–20 cm mély legyen, a vízszint kb. 5 cm-rel a perem alatt.',AM_TANK],
  ['Vízhőmérséklet','Az egyik forrás 19–23 °C-ot ír a legjobbnak, egy másik szerint 21 °C alatt kell tartani; a hideget jól tűri. Fűtő nem kell; közvetlen nap ne érje.'],
  ['Vízminőség','Hetente cserélj vizet (a forrás egy helyen legalább 10, másutt legalább 50%-ot ír). '+AM_WATER,AM_TEST],
  ['Szűrő','Kevés áramlás kell, vagy semmi: szűrő nem kötelező; ha van, csökkentsd az áramlását.'],
  ['Aljzat','Nem kötelező. Ha van, homok vagy nagy, durva kavics legyen: a borsónyi kavicsot lenyeli.'],
  ['Fény','Különleges világítás nem kell.']]});
const TR_AM=(wet,papers)=>[['Állatorvoshoz',wet?'Az akvárium vizével töltött, biztosan zárható edényben vagy zacskóban vidd; kiemeléshez puha hálót használj.':'Jól szellőző műanyag dobozban vidd, benedvesített papírtörlővel kibélelve.'],
  ['Hőmérséklet','A meleg és a hideg is megterheli: tedd a dobozt hűtőtáskába vagy hőszigetelt táskába, így a hőmérséklet stabil marad. Soha ne hagyd az autóban.'],
  ['Ha elutazol',wet?'Az akváriumot ne vidd magaddal: a legjobb, ha megbízható ismerős gondozza otthon. Hagyd meg neki írásban az etetés és a vízcsere rendjét.':'A terráriumot ne vidd magaddal: a legjobb, ha megbízható ismerős gondozza otthon. Hagyd meg neki írásban az etetés és a permetezés rendjét.'],
  ...(papers?[papers]:[]),TR_NOPASS('Kétéltűre')];
Object.assign(TRIP,{axolotl:TR_AM(1,TT_CITES),'levelibeka:korall':TR_AM(),'levelibeka:vorosszemu':TR_AM(0,TT_CITES),'unka:kinai':TR_AM(),'unka:voroshasu':TR_AM(0,['Papírok','Védett faj: szállítás vagy külföldi út előtt kérdezd meg a természetvédelmi hatóságot, milyen engedély kell hozzá.']),
 nyilmeregbeka:TR_AM(0,TT_CITES),szarvasbeka:TR_AM(),torpekarmosbeka:TR_AM(1),tigrisszalamandra:TR_AM(),tuzhasugote:TR_AM(1),bordasgote:TR_AM(1)});
{const RM='https://reptilesmagazine.com/',PM='https://www.petmd.com/',CC='https://www.caudata.org/cc/',MV='https://www.merckvetmanual.com/',TOL='https://treeoflifeexotics.vet/education-resource-center/for-clients/amphibians/';
 Object.assign(SRC,{
 lvAxo:['LafeberVet: Basic Information Sheet – Axolotl','https://lafeber.com/vet/basic-information-sheet-axolotl/'],ccAxo:['Caudata Culture: Ambystoma mexicanum (John Clare)',CC+'species/Ambystoma/A_mexicanum.shtml'],axoOrg:['axolotl.org: Housing (John P. Clare)','https://www.axolotl.org/housing.htm'],
 lvWhite:['LafeberVet: Basic Information Sheet – White’s Tree Frog','https://lafeber.com/vet/basic-information-for-whites-tree-frog/'],rmWhite:['Reptiles Magazine: White’s Treefrog Care Sheet',RM+'whites-treefrog-care-sheet/'],acWhite:['Amphibian Care (Devin Edmonds): White’s Tree Frog','https://amphibiancare.com/2005/06/24/whites-tree-frog/'],
 pmRed:['PetMD: Red-Eyed Tree Frog Care Sheet',PM+'reptile/red-eyed-tree-frog-care-sheet'],rmRed:['Reptiles Magazine: Keeping and Breeding Red-eyed Treefrogs',RM+'keeping-and-breeding-red-eyed-treefrogs/'],acRed:['Amphibian Care (Devin Edmonds): Red-eyed Tree Frog','https://amphibiancare.com/2007/11/19/redeyedtreefrog/'],
 tolRed:['Tree of Life Exotic Pet Medical Center: Red-Eyed Tree Frog Care',TOL+'red-eyed-tree-frog-care'],jfRed:['Josh’s Frogs: How to Care for Red Eye Tree Frogs','https://joshsfrogs.com/care-sheet/red-eye-tree-frog-captive-bred-agalychnis-callidryas'],
 pmFbt:['PetMD: Fire Bellied Toad Care Sheet',PM+'exotic/fire-bellied-toad-care-sheet'],jfFbt:['Josh’s Frogs: Fire-Bellied Toad Care Sheet','https://joshsfrogs.com/care-sheet/fire-bellied-toad-care-sheet'],rmBomb:['Reptiles Magazine: Care and Breeding Fire-bellied Toads',RM+'care-and-breeding-fire-bellied-toads/'],
 hnpUnka:['Hortobágyi Nemzeti Park Igazgatóság: Vöröshasú unka (Natura 2000 fajtár)','https://www.hnp.hu/hu/szervezeti-egyseg/termeszetvedelem/natura2000/fajtar/voroshasu-unka-'],
 hmUnka:['Hüllő Magazin: Magyarországi kétéltűfajok – vöröshasú unka','https://hullomagazin.hu/hu/blog/keteltuek/magyarorszagi-keteltufajok-23-voroshasu-unka-bombina-bombina.221.ahtml'],njtTvt:['Nemzeti Jogszabálytár: a természet védelméről szóló törvény','https://njt.jog.gov.hu/jogszabaly/1996-53-00-00'],
 rmDart:['Reptiles Magazine: Beginner’s Guide To Poison Frog Care',RM+'beginners-guide-to-poison-frog-care/'],tolDart:['Tree of Life Exotic Pet Medical Center: Poison Dart Frog Care',TOL+'poison-dart-frog-care'],
 pmPac:['PetMD: Pacman Frog Care Sheet',PM+'reptile/pacman-frog-care-sheet'],rmPac:['Reptiles Magazine: Pac Man Frog Care Sheet',RM+'pac-man-frog-care-sheet/'],
 rmAdf:['Reptiles Magazine: Caring For The African Dwarf Frog',RM+'caring-for-the-african-dwarf-frog/'],acoAdf:['Aquarium Co-Op: Care Guide for African Dwarf Frogs','https://www.aquariumcoop.com/blogs/aquarium/caring-african-dwarf-frogs'],cbAdf:['Carolina Biological Supply: Care Guide – Dwarf Aquarium Frogs','https://www.carolina.com/teacher-resources/Interactive/care-guide-dwarf-aquarium-frogs/tr10496.tr'],
 ccTiger:['Caudata Culture: Tiger Salamander 101 (Janice Williams)',CC+'articles/tiger_sal_101.shtml'],rmTiger:['Reptiles Magazine: Tiger Salamander Care Sheet',RM+'tiger-salamander-care-sheet/'],pmTiger:['PetMD: Tiger Salamander Care Sheet',PM+'exotic/tiger-salamander-care-sheet'],
 pmNewt:['PetMD: Fire Bellied Newt Care Sheet',PM+'exotic/fire-bellied-newt-care-sheet'],ccCynops:['Caudata Culture: Cynops orientalis (Nate Nelson)',CC+'species/Cynops/C_orientalis.shtml'],
 ccPleuro:['Caudata Culture: Pleurodeles waltl',CC+'species/Pleurodeles/P_waltl.shtml'],rmPleuro:['Reptiles Magazine: Spanish Ribbed Newt Care Information',RM+'spanish-ribbed-newt-care-information/'],
 merckAmH:['Merck Veterinary Manual: Housing for Amphibians',MV+'all-other-pets/amphibians/housing-for-amphibians'],merckAmI:['Merck Veterinary Manual: Common Infectious Diseases of Amphibians',MV+'all-other-pets/amphibians/common-infectious-diseases-of-amphibians'],
 merckAmN:['Merck Veterinary Manual: Nutritional Diseases of Amphibians',MV+'all-other-pets/amphibians/nutritional-diseases-of-amphibians'],merckAmC:['Merck Veterinary Manual: Clinical Techniques in Amphibians',MV+'en-us/veterinary/exotic-and-laboratory-animals/amphibians/clinical-techniques-in-amphibians'],
 vcaFrog:['VCA Animal Hospitals: Frogs as Pets','https://vcahospitals.com/know-your-pet/frogs-as-pets']})}
Object.assign(GSRC,{
 axolotl:{food:['lvAxo','ccAxo'],care:['lvAxo','ccAxo','axoOrg','merckAmH','merckAmI'],trip:['merckAmC','citesII']},
 'levelibeka:korall':{food:['lvWhite','rmWhite','acWhite','merckAmN'],care:['lvWhite','rmWhite','acWhite','vcaFrog','merckAmH','merckAmI'],trip:['merckAmC']},
 'levelibeka:vorosszemu':{food:['pmRed','rmRed','acRed','tolRed','merckAmN'],care:['pmRed','rmRed','acRed','tolRed','jfRed','merckAmH','merckAmI'],trip:['merckAmC','citesII']},
 'unka:kinai':{food:['pmFbt','rmBomb','merckAmN'],care:['pmFbt','rmBomb','jfFbt','vcaFrog','merckAmH','merckAmI'],trip:['merckAmC']},
 'unka:voroshasu':{food:['rmBomb','hnpUnka','merckAmN'],care:['rmBomb','hnpUnka','hmUnka','njtTvt','merckAmH','merckAmI'],trip:['merckAmC','njtTvt']},
 nyilmeregbeka:{food:['rmDart','tolDart','merckAmN'],care:['rmDart','tolDart','vcaFrog','merckAmH','merckAmI'],trip:['merckAmC','citesII']},
 szarvasbeka:{food:['pmPac','rmPac','merckAmN'],care:['pmPac','rmPac','vcaFrog','merckAmH','merckAmI'],trip:['merckAmC']},
 torpekarmosbeka:{food:['rmAdf','acoAdf','cbAdf'],care:['rmAdf','acoAdf','cbAdf','vcaFrog','merckAmH','merckAmI'],trip:['merckAmC']},
 tigrisszalamandra:{food:['ccTiger','rmTiger','pmTiger','merckAmN'],care:['ccTiger','rmTiger','pmTiger','merckAmH','merckAmI'],trip:['merckAmC']},
 tuzhasugote:{food:['pmNewt','ccCynops'],care:['pmNewt','ccCynops','merckAmH','merckAmI'],trip:['merckAmC']},
 bordasgote:{food:['ccPleuro','rmPleuro'],care:['ccPleuro','rmPleuro','merckAmH','merckAmI'],trip:['merckAmC']}});
/* ---------- útmutatók 4/a kör: halak és vízparaméter-napló ----------
   Közös útmutató az édesvízi és a tengeri díszhalaknak, saját útmutató a harcoshalnak; a 20 édesvízi és a 6 tengeri halfajhoz fajlap (FISH).
   Gyűjtőneveknél (páncélosharcsa, razbóra, törpesügér, szivárványhal, gurámi, Malawi-sügér) a fajlap megnevezi, mely faj(ok) adatait mutatja;
   a díszsügérnek csak általános szövege van. Minden számadat forrásból van (SRC, GSRC, FISH.src; petvia-utmutatok-4a-halak.md); két forrásnál a
   tartományok egyesítése. A vízértékek naplója: S.events, kind:'water' {date, temp?, ph?, nh3?, no2?, no3?, gh?, kh?, sg?}, napi egy mérés;
   a vízcsere: kind:'wchg' {date, pct?}, az emlékeztető időköze állatonként állítható (p.wcW: 1, 2 vagy 4 hét). */
const FISH={
 Guppi:{n:'Guppi (Poecilia reticulata)',cm:'legfeljebb 5–6 cm',tank:'legalább 45 × 30 cm alapterületű, kb. 41 literes',t:[17,28],ph:[6.8,8.5],gh:[8,30],soc:'Nagyon békés; csoportban tartsd, egy hímre 2–3 nőstény jusson. Úszócsipkedő halak (pl. szumátrai díszmárna) mellé ne tedd.',feed:'Szinte minden eleséget elfogad.',note:'Keményvízi hal. Elevenszülő: a vemhesség 4–6 hét, egy alomban 5–100 ivadék lehet, és a nőstény hím nélkül is fél évig vagy tovább szaporodhat; a felnőttek megeszik az ivadékot.',src:['sfGuppy','pmGuppy']},
 Neonhal:{n:'Neonhal (Paracheirodon innesi)',cm:'3 cm',tank:'legalább 60 × 30 cm alapterületű, kb. 54 literes',t:[21,25],ph:[4,7.5],gh:[1,12],soc:'Békés rajhal: legalább 8–10 példányt tarts.',feed:'Mindenevő: a száraz eleség mellé élő vagy fagyasztott szúnyoglárvát, vízibolhát is adj.',note:'Stabil hőmérséklet, gyenge fény és növények kellenek neki. Hajlamos a neonhalbetegségre, amely előrehaladott állapotban gyakorlatilag gyógyíthatatlan: gondosan válaszd ki a halakat.',src:['sfNeon']},
 Aranyhal:{n:'Aranyhal (Carassius auratus)',cm:'fajtától függően akár 45 cm',tank:'fiatalnak legalább kb. 75 liter; ökölszabály: kb. 19 liter a testhossz minden 2,5 centiméterére (egy másik forrás szerint halanként legalább 60 liter)',t:[10,24],ph:[6.5,7.5],soc:'Egyedül vagy csoportban is tartható; társnak hidegvízi halak valók (más aranyhal, zebradánió).',feed:'Aranyhalnak készült eleséget adj (trópusi lemezest ne), mellé zöldséget (borsó, spenót). A süllyedő pellet csökkenti a levegőnyelést. Naponta egyszer, 1–2 perc alatt elfogyó adagot kapjon.',note:'Sok szennyezést termel: a szűrő óránként legalább a víz négyszeresét forgassa át. Megeszi a növényeket; lenyelhető méretű kavics ne legyen az aljzatban. Fűtés általában nem kell.',src:['pmGold','rspcaFishE','rspcaFishD']},
 'Páncélosharcsa':{n:'Páncélosharcsa – a bronz páncélosharcsa (Osteogaster aenea) adatai',cm:'7,5 cm',tank:'legalább 80 × 30 cm alapterületű, kb. 72 literes',t:[21,27],ph:[6,8],gh:[2,15],soc:'Békés, társas fenéklakó: legalább 4–6 példányt tarts.',feed:'Süllyedő száraz eleség és kis élő vagy fagyasztott eleség (szúnyoglárva, tubifex).',note:'Finom homok való neki (a lekerekített kavics is jó, ha nagyon tiszta). Időnként a felszínre jön levegőért: ez természetes. A mellúszója tüskéje megszúrhat: hálózáskor vigyázz. Albínó színváltozata is van (tenyésztett forma).',src:['sfCory','sfCoryAlb']},
 /* v86 (tesztelői javaslat, dec. 3.): páncélosharcsa-fajok – Seriously Fish (2024-től új nemzetségnevek: Hoplisoma, Gastrodermus) */
 'Borsos páncélosharcsa':{n:'Borsos (foltos) páncélosharcsa (Hoplisoma paleatum, korábban Corydoras paleatus)',cm:'7 cm',tank:'legalább 61 × 38 cm alapterületű, kb. 70 literes',t:[22,26],ph:[6,7],gh:[0,12],soc:'Békés, csoportban érzi jól magát: több példányt tarts.',feed:'Mindenevő: jó minőségű süllyedő száraz eleség, mellé rendszeresen kis élő és fagyasztott eleség.',note:'Finom homok vagy lekerekített, tiszta aljzat való neki; a felszínre néha feljön levegőért, ez természetes.',src:['sfPaleatum']},
 'Panda páncélosharcsa':{n:'Panda páncélosharcsa (Hoplisoma panda, korábban Corydoras panda)',cm:'5 cm',tank:'legalább 45 × 30 cm alapterületű, kb. 41 literes',t:[22,25],ph:[6,7.4],gh:[1,12],soc:'Békés: legalább 6 példányt tarts.',feed:'Mindenevő: süllyedő száraz eleség, mellé kis élő és fagyasztott eleség.',note:'Hűvösebb vizet kedvel: a tartósan meleg víz jelentősen megrövidítheti az életét.',src:['sfPanda']},
 'Sterba páncélosharcsa':{n:'Sterba páncélosharcsa (Hoplisoma sterbai, korábban Corydoras sterbai)',cm:'6,5 cm',tank:'kis csapatnak legalább 45 × 30 cm alapterületű, kb. 41 literes',t:[24,28],ph:[6,7.6],gh:[1,15],soc:'Békés: legalább 6 példányt tarts. Kis pontylazacok, pontyfélék, labirintkopoltyúsok, törpesügérek és más békés harcsák mellé való.',feed:'Mindenevő: süllyedő száraz eleség, mellé kis élő és fagyasztott eleség.',note:'Melegebb, egyenletes hőmérsékletű vizet kér (24–28 °C).',src:['sfSterbai']},
 'Törpe páncélosharcsa':{n:'Törpe páncélosharcsa (Gastrodermus pygmaeus, korábban Corydoras pygmaeus)',cm:'3 cm',tank:'legalább 45 × 30 cm alapterületű, kb. 41 literes',t:[22,26],ph:[6.4,7.4],gh:[0,8],soc:'Békés, szorosan együtt úszó rajhal: legalább 6, inkább 10 vagy több példányt tarts. Más apró halakkal is jól rajzik.',feed:'Apró szemcséjű süllyedő eleség, mellé apró élő és fagyasztott eleség.',note:'A legtöbb rokonától eltérően a víz középső rétegében úszik, nem csak a talajon.',src:['sfPygmaeus']},
 'Díszsügér':{n:'Díszsügér',gen:'A „díszsügér” gyűjtőnév: a fajok mérete, vízigénye és vérmérséklete nagyon eltér, ezért ehhez a névhez nincs fajlap és célérték. Ha a halad a listában szerepel (törpesügér, Malawi-sügér, vitorláshal, diszkoszhal), válaszd azt a profilban; egyébként nézz utána a saját fajodnak.',src:[]},
 'Szivárványhal':{n:'Szivárványhal – a Boeseman- és a törpe szivárványhal adatai',cm:'8 cm (törpe), illetve 11 cm (Boeseman)',tank:'legalább 60 × 30 × 30 cm-es (törpe), illetve 120 × 30 × 30 cm-es (Boeseman)',t:[23,30],ph:[6.8,8],gh:[5,20],soc:'Nagyon békés, mozgékony rajhal: legalább 6–8 példányt tarts.',feed:'Szinte minden eleséget elfogad.',note:'Sűrű növényzet és szabad úszótér kell neki, jó vízminőséggel. A Boeseman-szivárványhal 27–30 °C-os, keményebb vizet kíván, a törpe szivárványhal 23–28 °C-osat.',src:['sfBoes','sfPraecox']},
 Platti:{n:'Platti (Xiphophorus maculatus)',cm:'5 cm',tank:'legalább 60 × 30 cm alapterületű, kb. 54 literes',t:[20,26],ph:[7,8.2],gh:[10,30],soc:'Nagyon békés; egy hímre több nőstény jusson.',feed:'Nem válogatós: a száraz, a fagyasztott és az élő eleséget is elfogadja.',note:'Közepesen kemény vagy keményebb, lúgos víz kell neki: lágy, savas vízben nem érzi jól magát.',src:['sfPlaty']},
 Molli:{n:'Molli (Poecilia sphenops)',cm:'8 cm',tank:'legalább 90 × 30 cm alapterületű, kb. 81 literes',t:[21,28],ph:[7,8.5],gh:[15,30],soc:'Békés, de csak kemény, lúgos vizet tűrő halak mellé való; legalább 4 példányt tarts, egy hímre három nőstény jusson.',feed:'Mindenevő, sok növényi eleséggel (növényi lemezes, algatabletta, forrázott spenót).',note:'Lágy vagy savas vízben megbetegszik (billegő úszás, gombásodás, összecsukott úszók). Só nem szükséges, a kemény víz a fontos.',src:['sfMolly','pmMolly']},
 'Xifó (kardfarkú hal)':{n:'Xifó (Xiphophorus hellerii)',cm:'14 cm',tank:'legalább 120 × 30 cm alapterületű, kb. 108 literes',t:[16,28],ph:[7,8],gh:[10,25],soc:'Csoportban tartsd; szűk helyen a hímek sokat marakodnak a rangsorért.',feed:'Mindenevő: jó száraz eleség, mellé kis élő vagy fagyasztott eleség.',note:'Sűrű növényzet és némi vízmozgás kell neki.',src:['sfSword']},
 'Vörös neonhal':{n:'Vörös neonhal (Paracheirodon axelrodi)',cm:'3,5 cm',tank:'legalább 60 × 30 cm alapterületű, kb. 54 literes',t:[23,29],ph:[3.5,7.5],gh:[1,12],soc:'Békés rajhal: legalább 8–10 példányt tarts.',feed:'A száraz eleség mellé élő vagy fagyasztott eleséget is adj.',note:'Homok, gyökerek, sűrű növényzet és gyenge fény való neki.',src:['sfCard']},
 'Zebradánió':{n:'Zebradánió (Danio rerio)',cm:'5 cm',tank:'legalább 90 × 30 cm alapterületű, kb. 81 literes',t:[18,25],ph:[6,8],gh:[5,20],soc:'Nagyon békés, mozgékony rajhal: legalább 8–10 példányt tarts.',feed:'Szinte mindent megeszik.',note:'Némi vízmozgást és növényes akváriumot szeret.',src:['sfDanio']},
 'Szumátrai díszmárna':{n:'Szumátrai díszmárna (Puntigrus tetrazona)',cm:'6 cm',tank:'legalább 80 × 30 cm alapterületű, kb. 72 literes',t:[20,26],ph:[5,8],gh:[1,20],soc:'Legalább 8–10 példányt tarts: kevesebb hal vagy szűk hely mellett agresszív, és megcsipkedi más halak úszóit. Lassú, félénk, hosszú úszójú halak (vitorláshal, harcoshal, gurámi, sok elevenszülő) mellé nem való.',feed:'Mindenevő: növényi tartalmú száraz eleség, mellé élő vagy fagyasztott.',src:['sfTiger','pmBarb']},
 /* v88 (dec. 3., tesztelői javaslat): 12 rajhal és pontylazac – Seriously Fish (2026-12-03). Akvárium: alapterület × 30 cm. */
 /* v90 (dec. 4., tesztelői javaslat): 13 faj – gurámik, törpesügérek, algaevők, nano razbórák. Seriously Fish (2026-12-04); agassizi pH/GH: Practical Fishkeeping. */
 'Mézgurámi':{n:'Mézgurámi (Trichogaster chuna)',cm:'5,5 cm',tank:'legalább 60 × 30 cm alapterületű, kb. 54 literes (egy párnak vagy kis csoportnak)',t:[22,27],ph:[6,7.5],gh:[2,15],soc:'Lassú, félénk hal: a nagyobb vagy élénkebb társak könnyen megfélemlítik, és elveszik előle az eleséget. Békés, nyíltvízi kis pontyfélék és nyugodt csíkfélék mellé való; területvédő vagy agresszív hal mellé nem. Legalább 4–6 példányt tarts: a csapatban rangsor alakul ki, etetéskor a domináns halak kergetik a többit.',feed:'A száraz eleséget elfogadja, de a színéhez és kondíciójához rendszeresen kis élő vagy fagyasztott eleség kell (vízibolha, sórák, szúnyoglárva).',note:'Szorosan záró fedő kell (kiugorhat), és ne töltsd színültig az akváriumot: a víz feletti párás levegőt is használja. Sűrűn növényes, árnyékos akvárium úszónövényekkel és gyenge (például levegős szivacs-) szűrővel. A színváltozatok (red, sunset, golden) igénye ugyanez.',src:['sfChuna']},
 'Gyöngygurámi':{n:'Gyöngygurámi (Trichopodus leerii)',cm:'12 cm',tank:'legalább 90 × 30 cm alapterületű, kb. 81 literes',t:[24,30],ph:[5.5,8],gh:[2,30],soc:'Az egyik legbékésebb gurámi, kiváló közösségi hal. A hímek egymással területvédők, ívás idején a nősténnyel is durvák lehetnek: sok búvóhely kell. Agresszív vagy nagyon élénk halak mellett visszahúzódik.',feed:'Nem válogatós, a legtöbb eleséget elfogadja.',note:'Szívós, kezdőknek is jó; akváriumban 8 évig vagy tovább is élhet. Habfészket rak az úszónövények közé, az ikrákat és az ivadékot a hím gondozza.',src:['sfLeerii']},
 'Paradicsomhal':{n:'Paradicsomhal (Macropodus opercularis)',cm:'8 cm',tank:'legalább 80 × 30 cm alapterületű, kb. 72 literes (egy párnak)',t:[10,22],ph:[6,8],gh:[5,20],soc:'A hímek területvédők, ívás idején még inkább: nagyon nagy akvárium nélkül csak egy hímet tarts, mellé legalább 2 nőstényt. Hasonló testalkatú halak (például gurámik, harcoshal) mellé nem való; a hasonló vízigényű, békés rajhalak jó társak.',feed:'Élő vagy fagyasztott eleség (vízibolha, sórák, fehérféreg, grindálféreg); a jó minőségű száraz eleséget gyakran elfogadja.',note:'Fűtés nélküli akváriumban is tartható, és egy hűvösebb téli időszak jót tehet neki. Habfészket rak; szorosan záró fedő kell. Sárga, albínó, vörös, kék és csíkmentes változata is kapható.',src:['sfMacro']},
 'Csókos gurámi (nagyra nő)':{n:'Csókos gurámi (Helostoma temminckii) – nagyra nő',cm:'akár 25 cm (testhossz, farok nélkül)',tank:'legalább 150 × 45 cm alapterületű, kb. 304 literes',t:[22,30],ph:[6,8],gh:[1,20],soc:'Csak nagy közösségi akváriumba, erős halak mellé való: elég hely mellett a rajhalak, nagyobb harcsák, pontylazacok, sügérek és más labirintkopoltyúsok általában nem zavarják. Szűk helyen agresszív lehet; hasonló testalkatú, főleg vele egyforma vagy nagyobb halak mellé nem való. Felnőttként nem csapathal: kettőt soha ne tarts együtt, mert az erősebb állandóan bántja a másikat; kis akváriumban egyetlen domináns példány is halálra üldözheti a társait.',feed:'Szűrögető, nagy falatot nem tud elharapni: jó lemezes eleség, apró pellet, rendszeresen élő vagy fagyasztott eleség (szúnyoglárva, tubifex, sórák), és magas növényi tartalmú (spirulinás) száraz eleség.',note:'⚠ Nagyra nő, és 20 évnél tovább is élhet: a forrás szerint a legtöbb otthoni akváriumba nem való. Kicsiként árulják, ezért vásárlás előtt gondold át. A „ballon” változat szándékosan torzított és rövidebb életű, ne vedd meg. A felszínről is vesz levegőt (ne töltsd színültig); gyenge áramlás, hetente 30–50% vízcsere.',src:['sfHelo']},
 'Kakadu törpesügér':{n:'Kakadu törpesügér (Apistogramma cacatuoides)',cm:'7,5 cm (hím), 5 cm (nőstény)',tank:'legalább 60 × 30 cm alapterületű, kb. 54 literes (egy párnak; csoportnak nagyobb)',t:[22,29],ph:[5,6],gh:[0,15],soc:'A tenyésztett példányok közösségi akváriumba is valók; a vadon fogottak inkább egyedül vagy apró, nyugodt rajhalakkal. Más Apistogramma-fajjal ne tartsd. Kis akváriumban ívás idején a nőstény nagyon agresszív lehet (a hímet ilyenkor ki kell venni); az ikrákat és az ivadékot a nőstény gondozza.',feed:'Húsevő: élő vagy fagyasztott sórák, vízibolha, szúnyoglárva; a legtöbb megszokja a száraz eleséget (inkább pelletet, mint lemezest).',note:'Savas, stabil víz kell neki. Gyenge fény, gyenge áramlás, avar vagy búvóhely; ritkán telepített akvárium, hetente csak 10–15% vízcsere. Sok tenyésztett színváltozata kapható (double red, triple red, orange flash).',src:['sfCaca']},
 'Agassizi törpesügér':{n:'Agassizi törpesügér (Apistogramma agassizii)',cm:'7,5 cm (hím), 5 cm (nőstény)',tank:'legalább 60 × 30 cm alapterületű, kb. 54 literes (egy párnak; csoportnak nagyobb)',t:[22,29],ph:[4,7],gh:[0,12],soc:'A tenyésztett példányok közösségi akváriumba valók; a vadon fogottak inkább egyedül vagy apró, nyugodt rajhalakkal. Más Apistogramma-fajjal lehetőleg ne tartsd. Kis akváriumban ívás idején a nőstény nagyon agresszív lehet (a hímet ilyenkor ki kell venni); az ikrákat és az ivadékot a nőstény gondozza.',feed:'Főleg húsevő: rendszeresen élő vagy fagyasztott sórák, vízibolha, szúnyoglárva; a legtöbb megszokja a száraz eleséget (inkább pelletet, mint lemezest).',note:'Beérett akvárium és stabil víz kell neki. A pH- és keménységtartomány a tenyésztett halakra vonatkozik: a vadon fogott példányoknak egészen savas, nagyon lágy víz kellhet (egy forrás szerint pH 3–4). A hím nagyobb, színesebb, úszói hosszabbak.',src:['sfAgass','pfkApisto']},
 'Bolíviai pillangósügér':{n:'Bolíviai pillangósügér (Mikrogeophagus altispinosus)',cm:'8 cm',tank:'legalább 90 × 45 cm alapterületű, kb. 182 literes (egy halnak vagy egy párnak)',t:[24,28],ph:[6,7.5],gh:[1,10],soc:'Általános közösségi akváriumba nem ajánlott: kifogástalan vizet igényel, és a táplálékért rosszul versenyez. Tartható egyedül, összeszokott párban, vagy legalább 120 cm-es akváriumban 6–8 fős vegyes csapatban; szűk helyen a hímek agresszívak lehetnek. Békés, nyíltvízi pontylazacok és más kis rajhalak, páncélosharcsák, kisebb algaevő harcsák mellé való; területvédő vagy agresszív hal, a legtöbb más sügér és a keményebb vizet igénylő fajok mellé nem.',feed:'Az aljzatot szitálja: élő és fagyasztott eleség (szúnyoglárva, sórák, vízibolha, grindálféreg), mellé apró süllyedő száraz eleség.',note:'Puha, homokos aljzat elengedhetetlen: a durva kavics sértheti a kopoltyúját. Új, be nem érett akváriumba ne tedd; rossz vízben fej- és oldalvonal-erózió alakulhat ki. Mérsékelt szűrés, rendszeres 10–15%-os vízcsere.',src:['sfAlti']},
 'Kribensis':{n:'Kribensis (Pelvicachromis pulcher)',cm:'10 cm',tank:'legalább 60 × 37,5 cm alapterületű, kb. 71 literes (egy párnak)',t:[24,27],ph:[5,7.5],gh:[0,12],soc:'Párban tartsd; 6 vagy több fiatal halból a párok maguktól kialakulnak, több párhoz nagy akvárium kell. Általában félénk, visszahúzódó, de ívás idején nagyon területvédő. Kis pontylazacok, márnák, dániók, razbórák, páncélosharcsák, gurámik, algaevő harcsák és nyugat-afrikai törpesügérek mellé való; nagyon élénk vagy nagy fajok mellé nem. Ívás idején más fenéklakó halak (főleg a harcsák) megehetik az ikrát vagy az ivadékot.',feed:'A legtöbb eleséget elfogadja: alapnak jó sügérpellet, mellé élő és fagyasztott eleség.',note:'Barlangban ívik: agyagcserép, barlang vagy gyökér, és homok vagy finom kavics kell neki, amiben áshat. Gyenge (például szivacs-) szűrő jobb, mert az erős szűrő beszívhatja az ivadékot. Szinte mindig tenyésztett, ezért jól alkalmazkodik a vízösszetételhez; albínó változata is kapható.',src:['sfPulcher']},
 'Otocinclus':{n:'Otocinclus (gyakran O. affinis vagy O. vittatus néven árulják; az adatok: O. macrospilus)',cm:'3,5 cm',tank:'legalább 45 × 30 cm alapterületű, kb. 41 literes',t:[21,26],ph:[5.5,7.5],gh:[1,12],soc:'Nagyon félénk: az élénkebb halak könnyen elveszik előle az eleséget. Kis, békés pontylazacok, törpesügérek (például Apistogramma) és kisebb páncélosharcsák mellé való. Legalább 6 példányt tarts.',feed:'Főleg növényi: friss (cukkini, uborka, forrázott spenót) és száraz (algatabletta, spirulina); kis élő vagy fagyasztott eleséget (szúnyoglárva, vízibolha) csak mértékkel.',note:'Az importált halak gyakran legyengültek (a szállítás alatti éhezés miatt), az elhullás nem ritka. Többnyire vadon fogott és a vízminőségre érzékeny: beérett, növényes akváriumba való.',src:['sfOto']},
 'Algaevő márna (SAE)':{n:'Algaevő márna, SAE (Crossocheilus langei)',cm:'15 cm',tank:'legalább 150 × 45 cm alapterületű, kb. 304 literes (egy csapatnak)',t:[20,26],ph:[6,7.5],gh:[1,15],soc:'Általában békés, sok népszerű fajjal tartható (a délkelet-ázsiai társak az ideálisak). Csapathal, rangsorral: legalább 6 példányt tarts, mert kisebb csapatban a gyengébbeket bántják, és félénkké válnak.',feed:'Algát és biofilmet legel: jó spirulinás száraz eleség, mellé friss zöldség (borsó, cukkini, spenót) és apróra vágott gyümölcs; magas fehérjetartalmú eleséget kerülj.',note:'Nagyra nő (15 cm), kis akváriumba nem való. A „Crossocheilus siamensis” kereskedelmi név nem érvényes: SAE néven több, szinte egyforma fajt árulnak. A C. langei-t a farok alatti úszó előtti sötét folt és a sötét testcsíkon egyenesen átfutó oldalvonal azonosítja.',src:['sfLangei']},
 'Törpe razbóra':{n:'Törpe razbóra (Boraras maculatus)',cm:'2,5 cm',tank:'legalább 45 × 30 cm alapterületű, kb. 41 literes',t:[20,28],ph:[4,6.5],gh:[1,5],soc:'Nagyon békés, de félénk, ezért átlagos közösségi akváriumba nem ideális. Egyedül vagy hasonlóan apró fajokkal (kis razbórák, törpe páncélosharcsa, kis otocinclus), félénk labirintkopoltyúsokkal tartsd; növényes akváriumban garnélával is megfér. Legalább 8–10 példányt tarts.',feed:'Csak száraz eleségen ne tartsd: naponta adj apró élő vagy fagyasztott eleséget is (vízibolha, sórák).',note:'Beérett, stabil akvárium kell, új akváriumba ne tedd. Lágy, savas víz, gyenge fény, sűrű növényzet és gyenge szűrés; az avar jót tesz neki.',src:['sfBorM']},
 'Szúnyograzbóra':{n:'Szúnyograzbóra (Boraras brigittae)',cm:'2 cm',tank:'legalább 45 × 30 cm alapterületű, kb. 41 literes',t:[20,28],ph:[4,7],gh:[1,10],soc:'Nagyon békés, de félénk, ezért átlagos közösségi akváriumba nem ideális. Egyedül vagy hasonlóan apró fajokkal (kis razbórák, törpe páncélosharcsa, otocinclus), félénk labirintkopoltyúsokkal tartsd; növényes akváriumban garnélával is megfér. Rajhal: legalább 8–10 példányt tarts.',feed:'Apró ragadozó: a száraz eleséget elfogadja, de ne csak azt kapja: naponta adj apró élő vagy fagyasztott eleséget is (vízibolha, sórák).',note:'Beérett, stabil akvárium kell, új akváriumba ne tedd. Gyenge fény és sűrű növényzet való neki.',src:['sfBorB']},
 'Hengeli razbóra':{n:'Hengeli razbóra (Trigonostigma hengeli)',cm:'3 cm',tank:'legalább 60 × 30 cm alapterületű, kb. 54 literes (ennél kisebb ne legyen)',t:[23,28],ph:[5,7.5],gh:[1,10],soc:'Nagyon békés rajhal, jól karbantartott közösségi akváriumba való: más kis pontyfélék, pontylazacok, elevenszülők, törpesügérek, harcsák és csíkfélék mellé. A kis termetét vedd figyelembe a társak választásánál. Legalább 8–10 példányt tarts.',feed:'Mindenevő: jó minőségű lemezes vagy granulált eleség, mellé kis élő vagy fagyasztott eleség (szúnyoglárva, vízibolha, sórák).',note:'Hasonlít az ékfoltos razbórára, de kisebb és szürkésebb, a fekete folt felső és elülső szélén élénk narancs. „Glowlight rasbora” néven egy másik fajt is árulnak.',src:['sfHengeli']},
 /* v95 (dec. 7., tesztelői javaslat): 13 faj – pontylazacok, márnák, elevenszülők, csíkok, harcsák, közép-amerikai sügérek. Seriously Fish (2026-12-07). */
 'Kongólazac':{n:'Kongólazac (Phenacogrammus interruptus)',cm:'8 cm',tank:'kifejlett halaknak legalább 120 × 30 cm alapterületű, kb. 108 literes (fiataloknak kisebb is elég)',t:[23,28],ph:[6,7.5],gh:[3,18],soc:'Békés, de élénk rajhal, a félénk fajokat zavarhatja. Vegyes ivarú csapatban tartsd: kevés példány mellett könnyen megriad. Más pontylazacok, szivárványhalak, páncélosharcsák, algaevő harcsák és békés sügérek (például kribensis) mellé való; úszócsipkedő vagy túl hevesen úszó halak mellé nem.',feed:'Mindenevő, a legtöbb eleséget elfogadja; a szép színhez az élő és fagyasztott eleség legyen az étrend jelentős része.',note:'Érzékeny a vízminőségre: rossz vízben a hímek úszói nem fejlődnek ki, és fakulnak a színek. Fiatalon szürkés, a színeit felnőve kapja meg.',src:['sfInterr']},
 'Lángvörös pontylazac':{n:'Lángvörös pontylazac (Hyphessobrycon flammeus)',cm:'2,5 cm',tank:'legalább 60 × 30 cm alapterületű, kb. 54 literes (ennél kisebb ne legyen)',t:[20,26],ph:[5.5,7.5],gh:[1,12],soc:'Nagyon békés rajhal: legalább 8–10 példányt tarts, hímeket és nőstényeket vegyesen. Hasonló méretű pontylazacok, kisebb páncélosharcsák és algaevő harcsák, nem ragadozó kis és közepes sügérek mellé való.',feed:'Mindenevő: a száraz eleség mellé élő vagy fagyasztott szúnyoglárvát, vízibolhát is adj.',note:'Nem tűri a szerves szennyeződést: hetente cserélj vizet, és be nem járatott akváriumba soha ne tedd. A kereskedelemben tenyésztett példányok kaphatók.',src:['sfFlammeus']},
 'Gyémántlazac':{n:'Gyémántlazac (Moenkhausia pittieri, újabban Makunaima pittieri)',cm:'6 cm',tank:'legalább 60 × 38 cm alapterületű, kb. 68 literes (egy kis csapatnak)',t:[24,28],ph:[5.5,7],gh:[5,12],soc:'Békés közösségi hal: elevenszülők, dániók, razbórák, más pontylazacok, páncélosharcsák, kisebb algaevő harcsák, a legtöbb gurámi és a törpesügérek mellé való. Legalább 6–8 példányt tarts: úszócsipkedő hírű, de ekkora csapatban ez általában nem jelentkezik; kevés példány mellett félénk.',feed:'Könnyen etethető: száraz lemezes és granulált eleség, mellé rendszeresen kis élő vagy fagyasztott eleség (szúnyoglárva, vízibolha, sórák).',note:'Fiatalon ezüstös; a gyémántszerű csillogást jó tartás mellett, felnőve kapja meg. A tenyésztett példányok lúgosabb vizet is elviselnek, de semleges alatt a legszínesebbek.',src:['sfPittieri']},
 'Rózsás lazac':{n:'Rózsás lazac – a rózsalazac (Hyphessobrycon rosaceus) és a nagyon hasonló H. bentosi közös adatai',cm:'4–4,5 cm',tank:'legalább 90 × 30 cm alapterületű, kb. 81 literes (egy kis csapatnak)',t:[24,28],ph:[5.5,7.5],gh:[1,12],soc:'Nagyon békés rajhal: legalább 8–10 példányt tarts, hímeket és nőstényeket vegyesen. Nagyon heves vagy sokkal nagyobb halak mellett nem jut eleséghez; a testalkata miatt nagyobb sügérek (vitorláshal, diszkoszhal) mellett is biztonságban van.',feed:'Nem válogatós: száraz lemezes és granulált eleség, mellé kis élő vagy fagyasztott eleség.',note:'A két faj annyira hasonlít, hogy a H. rosaceust korábban a H. bentosi alfajának tartották: a H. bentosinak a kopoltyúfedő mögött sötét foltja van, a H. rosaceusnak nincs. Savas vízben színesebb.',src:['sfRosaceus','sfBentosi']},
 'Ötöves díszmárna':{n:'Ötöves díszmárna (Desmopuntius pentazona)',cm:'5,5 cm',tank:'legalább 80 × 30 cm alapterületű, kb. 72 literes',t:[21,26],ph:[4,7],gh:[1,5],soc:'Békés közösségbe való, hasonló méretű, nyíltvízi pontyfélék, csíkfélék és egyes labirintkopoltyúsok mellé. Túl heves, nagyon élénk halak mellé nem, mert elveszik előle az eleséget. Rajhal: legalább 8–10 példányt tarts.',feed:'Apró ragadozó: a száraz eleséget elfogadja, de ne csak azt kapja – naponta adj kis élő vagy fagyasztott eleséget is (vízibolha, sórák).',note:'Ritkán kapható: az ötöves díszmárna néven árult halak többsége a közeli rokon hatöves díszmárna (D. hexazona). Lágy, savas vizet kíván.',src:['sfPenta']},
 'Kolibrihal':{n:'Kolibrihal (Tanichthys albonubes)',cm:'4 cm',tank:'legalább 60 × 30 cm alapterületű, kb. 54 literes',t:[14,22],ph:[6,8.5],gh:[5,20],soc:'Nagyon békés, jó közösségi hal: például rózsás díszmárna és paradicsomhal mellé való, patakszerű akváriumban dániók és sok csíkféle mellé is. Aranyhal mellé nem való. Rajhal: legalább 10 példányt tarts.',feed:'Mindenevő: szúnyoglárva, vízibolha, sórák, mellé jó minőségű száraz eleség növényi vagy algás összetevővel.',note:'Hűvös vizet kedvel: a tartósan meleg víz valószínűleg megrövidíti az életét, sok lakásban fűtés nélkül is tartható. A tenyésztett állomány gyakran beltenyésztett, ezért gyengébb lehet: válassz egészséges, ép példányokat.',src:['sfTanich']},
 'Endler guppi':{n:'Endler guppi (Poecilia wingei)',cm:'2,5 cm',tank:'legalább 45 × 30 cm alapterületű, kb. 41 literes',t:[24,30],ph:[7,8.5],gh:[15,35],soc:'Apró termete miatt általános közösségi akváriumba nem való; társnak törpe páncélosharcsák, kis szivárványhalak és békés pontylazacok jók. Guppival ne tartsd: kereszteződnek, és termékeny hibridek születnek. A hímek egymással békések, a nőstények területvédők lehetnek, ezért több nőstényt tarts; egy hímre több nőstény jusson.',feed:'Mindenevő, a legtöbb eleséget elfogadja; növényi eleség is kell neki.',note:'Kemény, lúgos vizet kíván. A természetes élőhelyén valószínűleg kihalt; az akvarisztikai állomány nagy része beltenyésztett.',src:['sfWingei']},
 'Vitorlás fogasponty':{n:'Vitorlás fogasponty (Poecilia velifera)',cm:'15 cm',tank:'legalább 91 × 38 cm alapterületű, kb. 104 literes',t:[22,28],ph:[7,8.5],gh:[15,35],soc:'Békés, de csak kemény vizet tűrő társak mellé való: például xifó, platti, egyes gurámik, szívós páncélosharcsák és algaevő harcsák, egyes márnák és pontylazacok. Más mollival ne tartsd, mert kereszteződhetnek. Egy hímre 2 nőstény jusson, mert a hímek hevesen udvarolnak.',feed:'Mindenevő: jó minőségű száraz eleség és algatabletta, mellé növényi eleség (forrázott spenót, uborka, növényi lemezes).',note:'A kemény, ásványi anyagokban gazdag víz a fontos; só nem szükséges, de brakkvízben is jól tartható. A „ballon” változat teste torz, úszóhólyag- és emésztési gondjai lehetnek. Kis vagy túlzsúfolt akváriumban a hímek hátúszója nem fejlődik ki.',src:['sfVelifera']},
 'Kuli-kuli':{n:'Kuli-kuli csík (Pangio kuhlii és rokonai)',cm:'10 cm',tank:'legalább 60 × 30 cm alapterületű, kb. 54 literes',t:[21,26],ph:[3.5,7],gh:[0,8],soc:'Békés a fajtársaival és más halakkal is, de az ikrát és az ivadékot megeheti. Legalább 5–6 példányt tarts. Apró razbórák és más békés, kis halak mellé való; egyes homoklakó csíkfélék túl versengők vagy agresszívak lehetnek mellette.',feed:'Süllyedő száraz eleség, mellé rendszeresen élő vagy fagyasztott eleség (vízibolha, sórák, szúnyoglárva, mikroféreg, grindálféreg).',note:'Puha homokot kér, mert szeret beásni magát; a durva kavics stresszeli. Kiugorhat: jól záró fedő kell, és a kis példányok ne férjenek a szűrő szívónyílásához. A kereskedelemben a kuli-kuli néven árult halak gyakran rokon fajok. A szeme alatti hegyes tüskéi miatt óvatosan hálózd.',src:['sfKuhlii']},
 'Üvegharcsa':{n:'Üvegharcsa (Kryptopterus vitreolus)',cm:'6,5 cm',tank:'legalább 90 × 30 cm alapterületű, kb. 81 literes (ennél kisebb ne legyen)',t:[20,26],ph:[4,7],gh:[1,10],soc:'Általában békés, de kissé félénk: sokkal nagyobb, robusztus vagy heves halak mellett nem jut eleséghez. Az ikrát és az ivadékot megeheti. Legalább 6 példányt tarts. Jó társak például az ékfoltos razbóra és rokonai.',feed:'Apró ragadozó: a megfelelő méretű száraz eleséget elfogadja, de naponta adj kis élő vagy fagyasztott eleséget is (sórák-lárva, vízibolha, grindálféreg).',note:'Be nem járatott akváriumba ne tedd: érzékeny a vízkémia ingadozására. Régebben K. bicirrhis vagy K. minor néven írták le.',src:['sfVitreolus']},
 'Tűzfejű tarkasügér':{n:'Tűzfejű tarkasügér (Thorichthys meeki)',cm:'12 cm',tank:'egy párnak legalább 120 × 30 cm alapterületű, kb. 108 literes (nagyobb akváriumban jobban érzi magát)',t:[20,32],ph:[6.5,8.5],gh:[2,15],soc:'Nem különösebben agresszív, de ívás idején területvédő. Párban a legjobb; ívás nélkül nagyobb akváriumban 8 vagy több fős csoportban is tartható. A sokkal kisebb halakat megeheti: a társakat gondosan válaszd. Hasonló méretű közép-amerikai sügérek mellé való, ha mindegyiknek jut terület.',feed:'Főleg a fenékről táplálkozó mindenevő: változatos, finom szemcséjű száraz eleség, mellé élő vagy fagyasztott eleség (szúnyoglárva, sórák) és némi növényi eleség (spirulina).',note:'Puha homok, sima kövek, gyökér és barlangok valók neki. Csak bejáratott akváriumba tedd. Felnőtt korára a feje alja élénk piros-narancs.',src:['sfMeeki']},
 'Zebrasávos sügér (agresszív)':{n:'Zebrasávos sügér (Amatitlania nigrofasciata) – agresszív',cm:'15 cm',tank:'egy párnak legalább 90 × 30 cm alapterületű, kb. 81 literes',t:[24,28],ph:[6,8],gh:[5,25],soc:'Nem közösségi hal: inkább csak a saját fajával, külön akváriumban tartsd. Agresszív és területvédő, ívás idején kifejezetten erőszakos; a nála többszörösen nagyobb halakat is megtámadja. Párban tartják; ha kialakult a pár, a többi halat ki kell venni. Csak nagyon nagy akváriumban fér meg robusztus közép-amerikai sügérekkel.',feed:'Nagyon igénytelen, a legtöbb eleséget elfogadja; változatos étrendet adj.',note:'Az egyik legkönnyebben szaporodó sügér: a nőstény akár 300 ikrát rak. Gondold át előre, mi lesz az ivadékkal, mert a kereskedések gyakran nem veszik át.',src:['sfConvict']},
 'Szivárványsügér':{n:'Szivárványsügér (Herotilapia multispinosa)',cm:'17,5 cm',tank:'legalább 90 × 38 cm alapterületű, kb. 103 literes',t:[22,28],ph:[7,8],gh:[0,20],soc:'Békés – közép-amerikai sügérhez képest különösen –, hasonlóan békés társak mellé való: pontylazacok, márnák, kisebb békés sügérek, a fenéken kisebb algaevő harcsák.',feed:'Nem válogatós: jó minőségű sügértáp az alap, mellé fagyasztott és élő eleség (főleg sórák), növényi vagy spirulinás lemezes.',note:'Jó választás annak, aki közép-amerikai sügért szeretne, de a nagyon agresszív fajokat kerülné. Szaporításhoz sima kő vagy palalap kell ívóhelynek.',src:['sfMulti']},
 'Fekete neonhal':{n:'Fekete neonhal (Hyphessobrycon herbertaxelrodi)',cm:'3,5 cm',tank:'legalább 80 × 30 cm alapterületű, kb. 72 literes',t:[20,28],ph:[5,7.5],gh:[1,12],soc:'Nagyon békés rajhal: legalább 8–10 példányt tarts, hímeket és nőstényeket vegyesen. Hasonló méretű pontylazacok, kisebb páncélosharcsák és algaevő harcsák, nem ragadozó kis és közepes sügérek mellé való.',feed:'Mindenevő: a száraz eleség mellé élő vagy fagyasztott szúnyoglárvát, vízibolhát is adj.',src:['sfHerbert']},
 'Izzófényű pontylazac':{n:'Izzófényű pontylazac (Hemigrammus erythrozonus)',cm:'4 cm',tank:'legalább 60 × 38 cm alapterületű, kb. 68 literes',t:[24,28],ph:[5.5,7.5],gh:[2,15],soc:'Békés rajhal: legalább 6, inkább 10 vagy több példányt tarts. Elevenszülők, dániók, razbórák, más pontylazacok, páncélosharcsák, a legtöbb gurámi és törpesügér mellé való; nagyobb, őt megevő halak (például vitorláshal) mellé nem.',feed:'Szinte mindent megeszik: a lemezes vagy granulált eleség mellé rendszeresen kis élő vagy fagyasztott eleséget is adj.',note:'Kezdőknek is jó választás. Savas vízben szebb a színe.',src:['sfErythro']},
 'Rézlazac':{n:'Rézlazac (Hasemania nana)',cm:'5 cm',tank:'legalább 60 × 38 cm alapterületű, kb. 68 literes',t:[23,28],ph:[6,8],gh:[5,20],soc:'Békés rajhal: legalább 6, inkább 10 vagy több példányt tarts; egyedül tartva csipkedhet, csapatban ez jóval ritkább. Elevenszülők, dániók, razbórák, más pontylazacok, páncélosharcsák, a legtöbb gurámi és törpesügér mellé való; nagyobb, őt megevő halak (például vitorláshal) mellé nem.',feed:'Szinte mindent megeszik: a lemezes vagy granulált eleség mellé rendszeresen kis élő vagy fagyasztott eleséget is adj.',note:'Igénytelen a vízösszetételre. A hímek színesebbek és karcsúbbak.',src:['sfNana']},
 'Vörösorrú pontylazac':{n:'Vörösorrú pontylazac (Petitella rhodostoma, korábban Hemigrammus rhodostomus)',cm:'5 cm',tank:'legalább 90 cm hosszú',t:[24,27],ph:[5.5,7],gh:[2,15],soc:'Békés rajhal: legalább 10, inkább több példányt tarts. Kis dél-amerikai halak (pontylazacok, törpesügérek, páncélosharcsák, kisebb algaevő harcsák), vegyes akváriumban kisebb razbórák, márnák és labirintkopoltyúsok mellé való; nagyon élénk vagy jóval nagyobb halak mellé nem.',feed:'Mindenevő, de kicsi a szája: apró szemcséjű száraz eleséget adj, mellé kis élő és fagyasztott eleséget.',note:'Lúgos vagy rossz minőségű vízben elveszíti a színét: hetente cserélj részleges vizet. Ezen a néven gyakran a nagyon hasonló Hemigrammus bleheri-t árulják.',src:['sfRummy']},
 'Citromlazac':{n:'Citromlazac (Hyphessobrycon pulchripinnis)',cm:'4 cm',tank:'legalább 80 × 30 cm alapterületű, kb. 72 literes',t:[20,28],ph:[5,7.5],gh:[1,12],soc:'Békés rajhal: legalább 8–10 példányt tarts, hímeket és nőstényeket vegyesen, mert a hímek csapatban mutatják a legszebb színüket. Hasonló méretű pontylazacok, kisebb páncélosharcsák és algaevő harcsák, nem ragadozó kis és közepes sügérek mellé való.',feed:'Mindenevő: a száraz eleség mellé élő vagy fagyasztott szúnyoglárvát, vízibolhát is adj.',src:['sfPulchri']},
 'Vörös fantomlazac':{n:'Vörös fantomlazac (Hyphessobrycon sweglesi)',cm:'3,5 cm',tank:'legalább 80 × 30 cm alapterületű, kb. 72 literes',t:[20,28],ph:[4.5,7.5],gh:[1,12],soc:'Nagyon békés rajhal: legalább 8–10 példányt tarts, hímeket és nőstényeket vegyesen. Hasonló méretű pontylazacok, kisebb páncélosharcsák és algaevő harcsák, nem ragadozó kis és közepes sügérek mellé való.',feed:'Mindenevő: a száraz eleség mellé élő vagy fagyasztott szúnyoglárvát, vízibolhát is adj.',src:['sfSweglesi']},
 'Fekete fantomlazac':{n:'Fekete fantomlazac (Hyphessobrycon megalopterus)',cm:'3,5 cm',tank:'legalább 80 × 30 cm alapterületű, kb. 72 literes',t:[20,28],ph:[5,7],gh:[1,12],soc:'Nagyon békés rajhal: legalább 8–10 példányt tarts, hímeket és nőstényeket vegyesen. Hasonló méretű pontylazacok, kisebb páncélosharcsák és algaevő harcsák, nem ragadozó kis és közepes sügérek mellé való.',feed:'Mindenevő: a száraz eleség mellé élő vagy fagyasztott szúnyoglárvát, vízibolhát is adj.',note:'A hímek úszói nagyobbak és feketék, a nőstények teltebbek, vöröses úszójúak.',src:['sfMegalo']},
 'Vörösszemű pontylazac':{n:'Vörösszemű pontylazac (Moenkhausia sanctaefilomenae)',cm:'7 cm',tank:'legalább 90 × 38 cm alapterületű, kb. 103 literes',t:[22,26],ph:[6,8],gh:[3,20],soc:'Legalább 6–8 példányt tarts: kisebb csapatban csipkedheti más halak úszóit. Hasonló méretű pontylazacok, szivárványhalak, nagyobb razbórák, márnák, a legtöbb dánió, páncélosharcsák és kisebb algaevő harcsák mellé való; a nyugodt labirintkopoltyúsokat és törpesügéreket megfélemlítheti.',feed:'Szinte mindent megeszik: kis élő vagy fagyasztott eleség, lemezes vagy granulált eleség, mellé némi növényi táplálék.',note:'Kezdőknek is ajánlott. Sűrűn növényesített akváriumban mutat a legjobban.',src:['sfSancta']},
 'Fekete tetra':{n:'Fekete tetra (Gymnocorymbus ternetzi)',cm:'6 cm',tank:'legalább 75 × 30 cm alapterületű, kb. 68 literes',t:[20,26],ph:[6,7],gh:[5,20],soc:'Legalább 12 példányt tarts: kisebb csapatban csipkedheti más halak úszóit. Elevenszülők, dániók, razbórák, más pontylazacok, páncélosharcsák és erősebb törpesügérek mellé való.',feed:'Igénytelen mindenevő: lemezes és granulált eleség mellé kis élő vagy fagyasztott eleséget is adj.',note:'A fiatalok fekete színe az életkorral halványul. Mesterségesen festett példányt ne vegyél: a festés megterheli a halat, és gyakran jelentősen megrövidíti az életét.',src:['sfTernetzi']},
 'Cseresznyemárna':{n:'Cseresznyemárna (Puntius titteya)',cm:'5 cm',tank:'legalább 60 × 30 cm alapterületű, kb. 54 literes',t:[20,27],ph:[6,8],gh:[2,20],soc:'Általában nagyon békés rajhal: legalább 6–10 példányt tarts. Kis pontyfélék, pontylazacok, elevenszülők, szivárványhalak, labirintkopoltyúsok, harcsák és csíkfélék mellé való.',feed:'Könnyen etethető: rendszeresen kis élő vagy fagyasztott eleséget, mellé növényi vagy algás összetevőjű száraz eleséget adj.',src:['sfTitteya']},
 'Rózsás díszmárna':{n:'Rózsás díszmárna (Pethia conchonius)',cm:'10 cm',tank:'legalább 100 × 30 cm alapterületű, kb. 90 literes',t:[16,24],ph:[6,8],gh:[5,20],soc:'Általában békés rajhal: legalább 8–10 példányt tarts. Kis pontyfélék, pontylazacok, elevenszülők, szivárványhalak, labirintkopoltyúsok, harcsák és csíkfélék mellé való.',feed:'Mindenevő: rendszeresen kis élő vagy fagyasztott eleséget, mellé növényi vagy algás összetevőjű száraz eleséget adj.',note:'Az egyik legszívósabb kis pontyféle, kezdőknek is jó. Hőmérséklet-igénye (16–24 °C) alacsonyabb a legtöbb trópusi halénál.',src:['sfConch']},
 'Gyöngydánió':{n:'Gyöngydánió / galaxy razbóra (Danio margaritatus)',cm:'2 cm',tank:'legalább 45 × 30 cm alapterületű, kb. 41 literes',t:[20,26],ph:[6.5,7.5],gh:[5,15],soc:'Félénk rajhal: minél több példányt tarts, ideálisan 20-at vagy többet. A hímek gyakran csipkedik egymást, ez a társakra általában nem terjed ki. Nagyobb vagy élénkebb halak mellé nem való: megfélemlítik, és elveszik előle az eleséget.',feed:'Csak száraz eleségen ne tartsd: naponta adj kis élő vagy fagyasztott eleséget is (vízibolha, sórák).',note:'Sűrűn növényesített akvárium, sötét aljzat és gyenge szűrés kell neki.',src:['sfMargar']},
 'Vitorláshal':{n:'Vitorláshal (Pterophyllum scalare)',cm:'a teste 15 cm hosszú, a magassága 20 cm vagy több',tank:'legalább 100 × 40 × 50 cm-es, kb. 200 literes; felnőttnek legalább 50 cm magas',t:[24,30],ph:[6,7.4],gh:[0,15],soc:'Általában békés, de a fajtársaival civakodik: kis csoportban tartsd. Íváskor territoriális, és a kis halakat (pl. neonhalakat) megeheti.',feed:'Mindenevő: jó száraz eleség, mellé élő vagy fagyasztott.',note:'Magas levelű növények és gyenge áramlás való neki.',src:['sfAngel']},
 'Diszkoszhal':{n:'Diszkoszhal (Symphysodon)',cm:'14–15 cm vagy több',tank:'legalább 120 × 45 × 45 cm-es, kb. 255 literes (néhány fiatalnak vagy egy párnak)',t:[27,30],ph:[6,7.6],gh:[null,8],soc:'Félénk, társas hal: 5–6 példánnyal kezdj. Társnak meleget tűrő, békés halak valók (pl. vörös neonhal, ancistrus).',feed:'Kis szemű granulátum és fagyasztott eleség, naponta legalább háromszor keveset.',note:'Meleg, lágy vizet és kifogástalan vízminőséget igényel, beérett akváriumban; a nitrát maradjon 20 mg/l alatt (növényes akváriumban 40 alatt). A pH-ra a források eltérnek: 6,0–6,5, illetve 6,8–7,6.',src:['sfDiscus','maDiscus','acoDiscus']},
 'Gurámi':{n:'Gurámi – a kék és a törpegurámi adatai',cm:'8,8 cm (törpe), illetve 15 cm (kék)',tank:'legalább 60 × 30 × 30 cm-es (törpe, egy párnak), illetve 90 × 30 cm alapterületű (kék)',t:[22,30],ph:[5.5,8.5],gh:[2,35],soc:'A hímek territoriálisak: két hímet csak nagyon nagy akváriumban tarts. A kék gurámi idősebb korára összeférhetetlenné válhat, mellé robusztus társak valók; a törpegurámi félénk.',feed:'Mindenevő: jó száraz eleség, mellé élő vagy fagyasztott.',note:'Labirintszervvel a felszínről is vesz levegőt. Növényes akvárium való neki úszónövénnyel, gyenge áramlással. A törpegurámi 22–27 °C-ot és 6,0–7,5-ös pH-t kíván, a kék gurámi 24–30 °C-ot. A törpegurámit fertőző, nem kezelhető vírusbetegség (iridovírus) sújtja: vásárláskor kerüld a levert, besötétedett halakat.',src:['sfGourB','sfGourD']},
 'Algaevő harcsa (ancistrus)':{n:'Algaevő harcsa (Ancistrus)',cm:'12,5 cm',tank:'legalább 60 × 30 cm alapterületű, kb. 54 literes (egy példánynak vagy párnak)',t:[21,26],ph:[5.5,7.5],gh:[1,15],soc:'Viszonylag békés, de a fajtársaival és a hasonló alakú halakkal territoriális.',feed:'Süllyedő száraz eleség, zöldség, előfőzött burgonya, fagyasztott eleség.',note:'Sok búvóhely és oxigéndús víz kell neki.',src:['sfAnc']},
 'Razbóra':{n:'Razbóra – az ékfoltos razbóra (Trigonostigma heteromorpha) adatai',cm:'4,5 cm',tank:'legalább 60 × 30 cm alapterületű, kb. 54 literes',t:[21,28],ph:[5,7.5],gh:[1,12],soc:'Nagyon békés rajhal: legalább 8–10 példányt tarts.',feed:'Jó száraz eleség, mellé élő vagy fagyasztott.',note:'Gyenge fény, növények és gyökerek valók neki.',src:['sfRasb']},
 'Törpesügér':{n:'Törpesügér – a pillangó törpesügér (Mikrogeophagus ramirezi) adatai',cm:'4 cm',tank:'legalább 60 × 30 cm alapterületű, kb. 54 literes (egy párnak)',t:[27,30],ph:[4,7],gh:[1,10],soc:'Párban tartsd. Társnak békés, meleget tűrő rajhalak valók (pl. vörös neonhal); más sügér és agresszív hal mellé ne tedd.',feed:'Élő és fagyasztott eleség, kis szemű süllyedő száraz eleség.',note:'Kifogástalan vízminőséget igényel: új, be nem érett akváriumba soha ne tedd. Kis, 10–15%-os rendszeres vízcserék valók neki. Homok, barlangok és gyenge áramlás kell.',src:['sfRam']},
 /* v100: három Malawi-tavi sziklalakó (mbuna) faj – Seriously Fish */
 'Arany sügér (Malawi)':{n:'Arany sügér (Melanochromis auratus)',cm:'11 cm',tank:'legalább 120 × 45 cm alapterületű, kb. 205 literes',t:[24,28],ph:[7.6,8.8],gh:[10,25],soc:'Az egyik legagresszívabb, leginkább területvédő mbuna, kezdőknek nem ajánlott. Egy hímre legalább három nőstény jusson; a hímek nem tűrik egymást. Békés halak (pl. Aulonocara, utaka) mellé nem való, és más Melanochromis-fajjal kereszteződhet. Eltérő mintázatú, robusztus mbunákkal tartható.',feed:'Főleg növényi eleség (spirulinás lemezes, forrázott spenót), mellé élő vagy fagyasztott eleség.',note:'Kemény, lúgos víz, sok sziklabarlang, homok kell neki.',src:['sfAuratus']},
 'Demasoni (Malawi)':{n:'Demasoni (Chindongo demasoni)',cm:'7,5 cm',tank:'legalább 120 × 45 cm alapterületű, kb. 205 literes',t:[24,28],ph:[7.6,8.8],gh:[10,25],soc:'Kis termete ellenére az egyik legagresszívabb mbuna, kezdőknek nem ajánlott: a saját fajtársait és a nála többszörte nagyobb halakat is megtámadja. Sűrűn telepítve – sok fajtárssal vagy más, eltérő mintázatú mbunákkal – kevesebb a területi harc. Békés halak (pl. Aulonocara, utaka) mellé nem való.',feed:'Főleg növényi eleség (spirulinás lemezes, forrázott spenót, nori), mellé élő vagy fagyasztott eleség; marhaszívet vagy más vörös húst soha ne adj.',note:'Kemény, lúgos víz, sok sziklabarlang kell neki. Tenyésztéshez 6–8 fiatal hallal érdemes kezdeni, egy hímre több nőstény jusson.',src:['sfDemasoni']},
 'Zebra sügér (Malawi)':{n:'Zebra sügér (Maylandia zebra)',cm:'15 cm',tank:'legalább 120 × 38 cm alapterületű, kb. 205 literes',t:[22,28],ph:[7.6,8.6],gh:[10,25],soc:'Az agresszívabb mbunák közé tartozik, általános közösségi akváriumba nem való. Malawi-sügérekkel többnyire tartható, de békés fajok (pl. Aulonocara) mellé nem. Egy hímre kb. három nőstény jusson; 200 liter alatt csak egy hímet tarts.',feed:'Főleg növényi eleség (spirulinás lemezes, forrázott spenót, nori, más zöld); hetente 1–2-szer szúnyoglárva vagy sórák is adható. Marhaszívet, húst ne adj. Hajlamos az elhízásra: ne etesd túl.',note:'Kemény, lúgos víz, sok sziklabarlang kell neki. Nem azonos a közép-amerikai zebrasávos sügérrel.',src:['sfMZebra']},
 'Malawi-sügér':{n:'Malawi-sügér – két sziklalakó faj (sárga mbuna, vörös zebrasügér) adatai',cm:'10 cm, illetve 13,5 cm',tank:'legalább 90 × 45 × 38 cm-es (kb. 154 literes), illetve 120 × 38 cm alapterületű',t:[24,28],ph:[7.6,8.8],gh:[10,25],soc:'A sziklalakó (mbuna) fajokat az agresszió és a territóriumok csökkentésére sűrűn telepítik; egy hímre több nőstény jusson. Békés halak mellé nem valók.',feed:'Főleg növényi eleség (spirulinás lemezes, forrázott spenót, nori); marhaszívet vagy más húst ne adj. Hajlamos az elhízásra.',note:'Barlangos sziklaépítmény, homok, stabil pH és hőmérséklet kell neki.',src:['sfLab','sfZebra']},
 Koi:{n:'Koi (kerti tóba való)',pond:1,cm:'akár 90 cm',tank:'felnőttnek kb. 38 liter a testhossz minden 2,5 centiméterére (egy 60 cm-es halnak kb. 950 liter); a tó legalább 0,9–1,8 m mély legyen',t:[18,24],ph:[7,8.6],soc:'Társas: legalább öt koit tarts együtt.',feed:'Koinak készült eleség. A vízhőmérséklet szerint etesd: 13 °C alatt néhány naponta, 13–21 °C között naponta egyszer, 21 °C fölött naponta kétszer.',note:'A szűrő legalább kétóránként forgassa át a tó vizét. Télen tófűtő vagy jégmentesítő kell; a tavat védd a ragadozóktól. Az új halat 4–6 hétig tartsd karanténban.',src:['pmKoi']},
 'Bohóchal':{n:'Bohóchal (Amphiprion ocellaris)',cm:'9–11 cm',tank:'egy felnőttnek legalább kb. 110 liter',t:[23,27],soc:'Territoriális: átlagos akváriumban egy összeszokott párt tarts, más bohóchalfajjal ne keverd. Mind hímnek születik; a pár nagyobb tagja lesz a nőstény.',feed:'Mindenevő: lemezes, pellet és fagyasztott eleség (Mysis, krill), naponta 2–3-szor keveset.',note:'Tengeri rózsa nem kell neki. A fogságban tenyésztett példány szívósabb. Rézalapú szerekre nagyon érzékeny.',src:['pmClown','maClown']},
 'Palettás doktorhal':{n:'Palettás doktorhal (Paracanthurus hepatus)',cm:'31 cm',tank:'ideálisan 1,8 m-nél hosszabb, beérett akvárium',t:[23,27],soc:'Felnőttből akváriumonként egyet tarts (hacsak nem nagyon nagy a rendszer); rokon doktorhalak mellé ne tedd.',feed:'Kis húsos eleség és növényi rész (spirulina, nori), naponta háromszor keveset, vitaminpótlással.',note:'Kezdőknek nem ajánlott. Stressz hatására hajlamos a tengeri darakórra; betelepítés előtt legalább két hétig figyeld külön akváriumban. Erős áramlás, túlméretezett szűrés és habzó kell. A farka tövén éles tüske van: hálózáskor vigyázz.',src:['maRegal']},
 'Sárga doktorhal':{n:'Sárga doktorhal (Zebrasoma flavescens)',cm:'20 cm',tank:'tágas akvárium (a forrás literszámot nem ad)',t:[24,28],soc:'Kis akváriumban agresszív lehet.',feed:'Főleg növényi eleség (zöld tengeri lemezes, spirulina, nori), naponta többször keveset; a fagyasztott húsos eleség mellé is kell zöld.',note:'Beérett akvárium kell neki sok algával, jó áramlással, elöl szabad úszótérrel.',src:['maYellow']},
 'Mandarinhal':{n:'Mandarinhal (Synchiropus splendidus)',cm:'8 cm',tank:'régóta működő, sok élő követ tartalmazó zátonyakvárium (a forrás literszámot nem ad)',t:[24,27],soc:'Egy példányt vagy egy hím–nőstény párt tarts: a hímek hevesen verekednek.',feed:'Az élő kövön és az aljzaton élő apró rákokat, férgeket eszi, órákig vadászik; a sórák önmagában kevés neki.',note:'Kezdőknek nem ajánlott: új akváriumban éhen hal. Vásárláskor nézd meg, hogy nem sovány-e, és keresgél-e.',src:['maMand']},
 'Királygramma':{n:'Királygramma (Gramma loreto)',cm:'8 cm',tank:'sok élő kővel, stabil sziklaépítménnyel (a forrás literszámot nem ad)',t:[23,27],soc:'Általában békés, de a pihenőhelyét hevesen védi; több példány csak 1,8 m-nél nagyobb akváriumba való.',feed:'Kis húsos eleség (Mysis, sórák, apróra vágott krill, kagyló); egyes példányok a lemezest és a pelletet is elfogadják.',note:'Kiválóan ugrik: szorosan záró fedél kell.',src:['maGramma']},
 'Zöld korallsügér':{n:'Zöld korallsügér (Chromis viridis)',cm:'9 cm',tank:'a forrás literszámot nem ad',t:[23,27],soc:'Békés rajhal: 6 vagy több példányt tarts, egyedül stresszes.',feed:'Száraz eleség és kis fagyasztott eleség (sórák, Mysis, krill), naponta háromszor keveset.',note:'Szívós, kezdőknek is való.',src:['maChromis']}};
const fishOf=p=>stock(p)&&p.breed!=='mix'&&FISH[p.breed]||null;
/* vízértékek: mezők, általános határok (Merck: ammónia és nitrit 0; nitrát édesvízben 20, tengervízben 70 mg/l alatt), [null,b] = csak felső határ */
const WF={temp:['Hőmérséklet','°C','hőmérséklet',45,'pl. 25,5'],sg:['Sűrűség','','sűrűség',1.05,'pl. 1,023'],ph:['pH','','pH',14,'pl. 7,2'],nh3:['Ammónia','mg/l','ammónia',20,'pl. 0'],no2:['Nitrit','mg/l','nitrit',20,'pl. 0'],no3:['Nitrát','mg/l','nitrát',500,'pl. 10'],gh:['Összkeménység (GH)','°dH','GH',60,'pl. 8'],kh:['Karbonátkeménység (KH)','°dH','KH',40,'pl. 5']};
const WGEN={edesvizi:{nh3:[null,0],no2:[null,0],no3:[null,20]},garnela:{nh3:[null,0],no2:[null,0],no3:[null,20]},rak:{nh3:[null,0],no2:[null,0],no3:[null,20]},csiga:{nh3:[null,0],no2:[null,0],no3:[null,20]},harcoshal:{temp:[24,27],ph:[6.5,7.8],nh3:[null,0],no2:[null,0],no3:[null,20]},tengeri:{sg:[1.02,1.025],ph:[7.8,8.5],nh3:[null,0],no2:[null,0],no3:[null,70]}};
const wFields=p=>p.species==='tengeri'?['temp','sg','ph','nh3','no2','no3']:['temp','ph','nh3','no2','no3','gh','kh'];
const wGoals=p=>{const f=fishOf(p)||(INVS.has(p.species)&&INVD[fkey(p)])||{};return Object.assign({},WGEN[p.species],f.t&&{temp:f.t},p.species!=='tengeri'&&f.ph&&{ph:f.ph},f.gh&&{gh:f.gh})};
const aqNum=(f,v)=>(f==='sg'?v.toFixed(3):String(Math.round(v*(f==='nh3'||f==='no2'?100:10))/(f==='nh3'||f==='no2'?100:10))).replace('.',',');
const wGoal=(f,r)=>r[0]==null?(r[1]===0?'0':`legfeljebb ${aqNum(f,r[1])}`):`${aqNum(f,r[0])}–${aqNum(f,r[1])}`;
const wStat=(v,r)=>!r||v==null?'':r[0]!=null&&v<r[0]?'lo':v>r[1]?'hi':'ok';
const wcWeeks=p=>p.wcW||(p.species==='harcoshal'?1:2);
const wcNext=p=>{const last=recs(p,'wchg')[0];if(!last)return null;const d=D(last.date);d.setDate(d.getDate()+7*wcWeeks(p));return d};
const wcDue=p=>{if(grp(p)!=='hal')return null;const d=wcNext(p);return d&&d-today()<=DAY?d:null};
/* ---------- Halak: akváriumméret, létszám, társíthatóság (v69, nov. 21.) ----------
   Minden szám és szabály a FISH adatlapok forrásolt szövegéből (tank, soc, t/ph/gh) és a harcoshal útmutatójából van;
   ahol a forrás nem ad számot, nincs ellenőrzés. Csak figyelmeztet, soha nem tilt (a mentés mindig engedélyezett). */
/* ---------- v85: akváriumi gerinctelenek (garnéla, rák, csiga) – fajlap, vízigény, társítás ----------
   Minden szám a forráslistában szereplő oldalakról (dec. 3.); ahol a forrás nem ad számot, nincs ellenőrzés. Csak figyelmeztet, nem tilt. */
const INVS=new Set(['garnela','rak','csiga']);
const INVGEN={garnela:'Törpegarnéla',rak:'Akváriumi rák',csiga:'Akváriumi csiga'};
const INV_CU='A rézre (rézalapú gyógyszer, csigairtó, egyes növénytápok) rendkívül érzékeny: már nyomokban is halálos lehet.';
const INVD={
 'Törpegarnéla':{g:'garnela',gen:'Válaszd ki a profilban a garnéla faját (red cherry, kristály vagy amano), és itt a fajlapját látod. Közös szabály: beállt, ciklusolt akvárium, stabil vízértékek, garnélaeleség kalciummal; a fiatal garnélákat szinte minden hal megeszi.'},
 'Neocaridina (red cherry és színváltozatai)':{g:'garnela',t:[22,24],ph:[6.5,8.5],tank:'Kolóniához legalább kb. 38 literes akvárium ajánlott; kisebbben is elél, de szaporításhoz nem ajánlott. Régóta beállt, érett akvárium a legjobb.',
   soc:'Legalább 10-et tarts, hogy biztosan legyen hím és nőstény. Más törpegarnélák, csigák, otocinclus és békés, apró halak mellé való. A fiatal garnélákat szinte minden hal megeszi: szaporításhoz csak garnélás akvárium.',
   feed:'Garnélaeleség kalciummal és ásványi anyagokkal (a vedléshez), hosszabb legelésre zselés eleség vagy forrázott cukkini; a fiatal és a petés nőstény több fehérjét igényel. A kicsiknek porszerű eleség és biofilm (pl. katappalevél) való.',
   note:'16–28 °C-ot tűr, 22–24 °C a legjobb: melegebb vízben gyorsabban nő, de rövidebb ideig él. A GH legalább 6 °dH, a KH legalább 2 °dH legyen; lágy vízben pótold az ásványi anyagokat. '+INV_CU},
 'Kristálygarnéla (Caridina)':{g:'garnela',cm:'kb. 3 cm',t:[20,25],ph:[5.5,7],gh:[4,6],
   soc:'A red cherry és más Neocaridina-színváltozatok mellé tehető; más Caridina-változatokkal kereszteződhet. Apró halak (pl. neonhal) néha elférnek mellette, de a hal megeheti, főleg a kicsiket: szaporításhoz hal nélkül tartsd.',
   feed:'Garnélaeleség kalciummal és ásványi anyagokkal; mellé biofilm és porszerű eleség a kicsiknek.',
   note:'Közepesen nehéz faj: alacsony KH (0–2 °dH) kell, ehhez pufferelő (aktív) aljzat ajánlott, hogy a pH ne ingadozzon; ez a vedlési gondokat is csökkenti. Élettartama 1–2 év. '+INV_CU},
 'Amanogarnéla':{g:'garnela',cm:'kb. 5 cm',t:[18,28],ph:[6.5,7.5],
   soc:'Békés: békés közösségi halak, más garnélák és csigák mellé való.',
   feed:'Algát és biofilmet legel; mellé garnélaeleség.',
   note:'Melegebb vízben aktívabb, de rövidebb ideig élhet. Édesvízben nem szaporítható: a lárváknak sós vagy brakkvíz kell. '+INV_CU},
 'Akváriumi rák':{g:'rak',gen:'Válaszd ki a profilban a rák faját, és itt a fajlapját látod. Közös szabály: szökésbiztos fedél, sok búvóhely (vedléskor a páncélja puha), stabil vízértékek; a nagy rákok a halat, a garnélát és a csigát is megfoghatják.'},
 'Kubai kék rák':{g:'rak',cm:'5–7 cm',
   soc:'Kevés megbízható tartási adat van róla. A rokon Procambarus-rákokhoz hasonlóan inkább külön akváriumban tartsd: a halat, a garnélát és a csigát megfoghatja.',
   feed:'Mindenevő: süllyedő rákeleség, mellé zöldség.',
   note:'Kubában őshonos faj; Európában (pl. Németországban, Csehországban) díszállatként kapható. Vedléskor búvóhely kell neki.'},
 'Floridai kék rák':{g:'rak',cm:'kb. 13 cm',t:[18,28],ph:[7,8],tank:'Legalább kb. 113 literes, saját akvárium.',
   soc:'Magányosan, saját akváriumban tartsd: agresszív és területvédő, a növényeket kitépi, a halat és más rákot megtámad.',
   feed:'Mindenevő: süllyedő rákeleség, mellé zöldség.',
   note:'Élettartama kb. 5 év. Szökésbiztos fedél és búvóhely kell neki; vedléskor ne zavard. '+INV_CU},
 'Mexikói törperák (CPO)':{g:'rak',cm:'kb. 5 cm',t:[18.5,26.5],ph:[6.5,8],tank:'Kb. 38 literes akvárium jó kezdés.',
   soc:'Békés halak és garnélák mellé tehető, de olyan hal mellé ne, amely lenyelheti. Ha szaporítani szeretnéd, hal nélkül tartsd.',
   feed:'Mindenevő: süllyedő eleség, mellé zöldség.',
   note:'Beállt, ciklusolt akvárium és stabil víz kell neki. Rendszeresen vedlik, utána a páncélja egy ideig puha: legyen sok búvóhely (élő növény, garnélacső). '+INV_CU},
 'Akváriumi csiga':{g:'csiga',gen:'Válaszd ki a profilban a csiga faját, és itt a fajlapját látod. Közös szabály: a házhoz kalcium kell (savas vízben kopik), túletetésnél elszaporodik, a rézre rendkívül érzékeny.'},
 'Postakürt csiga':{g:'csiga',t:[22,28],ph:[6.5,8],
   soc:'Békés; a csigaevő csiga megeszi.',
   feed:'Elhalt növényi részeket, maradék eleséget és algát eszik, az egészséges növényt ritkán bántja. Közösségi akváriumban a kalciumon kívül alig kell etetni.',
   note:'Túletetésnél elszaporodik: etess kevesebbet, és vedd ki a maradékot. Savas vízben a háza kopik: ilyenkor kalciumpótlás segít. Ne keverd össze az óriás tekercscsigával (Marisa cornuarietis): az az EU-ban tiltott. '+INV_CU},
 'Neritacsiga':{g:'csiga',t:[22,28],ph:[7.5,8.5],gh:[6,12],tank:'Egy kis csigának legalább kb. 19 literes, beállt akvárium; többnek nagyobb.',
   soc:'Békés, a növényeket nem bántja.',
   feed:'Algát, maradék eleséget és elhalt növényi részt eszik; ha kevés az alga, pótold (pl. algatablettával).',
   note:'Édesvízben lerakhat petét, de a lárvák csak sós vagy brakkvízben fejlődnek, ezért nem szaporodik el. Szorosan záró fedél kell: kimászhat. '+INV_CU},
 'Tornyos csiga (maláj)':{g:'csiga',
   soc:'Békés; a csigaevő csiga megeszi.',
   feed:'Az aljzatban maradék eleséget és szerves törmeléket eszik.',
   note:'Nappal az aljzatban turkál: átforgatja és szellőzteti. Egyetlen nőstény is népességet alapíthat, ezért ha egyszer bekerül, nehéz megszabadulni tőle. '+INV_CU},
 /* v86 (tesztelői javaslat, dec. 3.) – egyik sincs az uniós inváziós listán */
 'Szellemcsiga (Filopaludina martensi)':{g:'csiga',cm:'kb. 5 cm',t:[23,26],ph:[7,8.5],tank:'Legalább kb. 38 literes akvárium.',
   soc:'Békés, a társakat és a növényeket nem bántja.',
   feed:'Mindenevő dögevő: biofilmet, puha algát és bomló szerves anyagot legel.',
   note:'Elevenszülő: a kicsik az anya testében fejlődnek. 6,5 alatti pH-n a háza oldódik. Ne keverd össze a rokon kínai mocsáricsigával (Cipangopaludina chinensis): az az uniós inváziós listán van, tartása tilos. '+INV_CU},
 'Lávacsiga (Faunus ater)':{g:'csiga',cm:'legfeljebb 9 cm',t:[21.5,25],ph:[7,8.5],tank:'Legalább kb. 38 literes akvárium.',
   soc:'Békés, a növényeket nem bántja.',
   feed:'Mindenevő: algát, szerves törmeléket és eleséget is eszik.',
   note:'Édesvízben nem szaporodik el: a szaporodásához valószínűleg brakk- vagy sós víz kell. Savas vízben a háza kopik, ezért semleges vagy enyhén lúgos víz való neki. '+INV_CU},
 'Herkules csiga (Brotia herculea)':{g:'csiga',cm:'akár 10 cm',t:[22,28],ph:[6.5,8],gh:[5,15],tank:'Legalább kb. 38 literes akvárium.',
   soc:'Teljesen békés: a társakat és az egészséges élő növényt nem bántja.',
   feed:'Sokat eszik: zöldséget és haleleség-tablettát adj neki; jól etetve a növényeket nem bántja.',
   note:'Oxigéndús, mozgó vizet kér: ha folyton a vízfelszínen ül, a víz túl meleg vagy túl álló. Külön ivarú, de az ivarok nem különböztethetők meg; kb. 2 évesen (kb. 6 cm-esen) ivarérett. '+INV_CU},
 'Csigaevő csiga':{g:'csiga',
   soc:'Más csigákat (pl. postakürt, tornyos csiga) vadászik és megeszik: csak akkor tedd be, ha a csigák számát csökkenteni szeretnéd.',
   feed:'Elsősorban csigát eszik; ha nincs, haleleséget és fagyasztott, húsos eleséget is.',
   note:'Trópusi, mérsékelten kemény vizet kedvel. '+INV_CU}};
const invG=k=>INVD[k]&&INVD[k].g;
const INV_BIG=k=>invG(k)==='rak'&&k!=='Mexikói törperák (CPO)';
/* nagyobb, ragadozó vagy mindenevő halak: a garnélát (a felnőttet is) megehetik; a törperákot lenyelhetik */
const FT_EATINV=['Aranyhal','Koi','Díszsügér','Vitorláshal','Diszkoszhal','Malawi-sügér',/* v100 */ 'Arany sügér (Malawi)','Demasoni (Malawi)','Zebra sügér (Malawi)','Gurámi','Törpesügér','harcoshal','Szumátrai díszmárna',/* v90 */'Gyöngygurámi','Paradicsomhal','Csókos gurámi (nagyra nő)','Kakadu törpesügér','Agassizi törpesügér','Bolíviai pillangósügér','Kribensis',/* v95 */'Tűzfejű tarkasügér','Zebrasávos sügér (agresszív)','Szivárványsügér'];
function invPair(a,b){const r=[],ga=invG(a),gb=invG(b);
  if(INV_BIG(a)&&b)r.push('a nagy rák megfoghatja: a rákot külön akváriumban tartsd');
  else if(INV_BIG(b))r.push('a nagy rák megfoghatja');
  if(ga==='garnela'&&FT_EATINV.includes(b))r.push('megeheti a garnélát');
  if(gb==='garnela'&&FT_EATINV.includes(a))r.push('a garnélát megeheti');
  if(a==='Mexikói törperák (CPO)'&&FT_EATINV.includes(b))r.push('lenyelheti a törperákot');
  if(b==='Mexikói törperák (CPO)'&&FT_EATINV.includes(a))r.push('a törperákot lenyelheti');
  if(a==='Csigaevő csiga'&&gb==='csiga'&&b!=='Csigaevő csiga')r.push('megeszi');
  if(b==='Csigaevő csiga'&&ga==='csiga'&&a!=='Csigaevő csiga')r.push('megeszi őt');
  return r}
const invCard=p=>{const k=fkey(p),f=INVD[k]||{},G=wGoals(p),row=(n,v)=>v?`<li><div style="flex:1"><b>${n}</b><span class="when">${v}</span></div></li>`:'',rg=(x,u)=>G[x]?wGoal(x,G[x])+(u?' '+u:''):'';
  return`<div class="card" id="fishCard" style="margin-top:14px">${aqWarn(p,'careAq')}<b>Fajlap: ${esc(k)}</b>${f.gen?`<p style="margin-bottom:0">${f.gen}</p>`:`<ul class="list" style="margin-top:8px">${row('Kifejlett méret',f.cm)}${row('Akvárium',f.tank)}${row('Hőmérséklet',rg('temp','°C'))}${row('pH',rg('ph'))}${row('Keménység',rg('gh','°dH'))}${row('Viselkedés és társak',f.soc)}${row('Eleség',f.feed)}${row('Növények',esc(fplantT(k)))}${row('Jó tudni',f.note)}</ul>`}${f.gen?'':fishGood(k)}<b style="display:block;margin-top:10px">Kivel nem tartható?</b>${fishNoList(k)}</div>`};
const FISHX={Guppi:{l:41},Neonhal:{l:54,n:8},Aranyhal:{l:75,lt:'fiatalnak legalább kb. 75 literes'},'Páncélosharcsa':{l:72,n:4},'Borsos páncélosharcsa':{l:70},'Panda páncélosharcsa':{l:41,n:6},'Sterba páncélosharcsa':{l:41,n:6},'Törpe páncélosharcsa':{l:41,n:6,nt:'inkább 10 vagy több'},'Szivárványhal':{l:54,lt:'legalább kb. 54 literes (a törpe szivárványhalnak; a Boeseman-félének 120 cm hosszú)',n:6},
  Platti:{l:54},Molli:{l:81,n:4},'Xifó (kardfarkú hal)':{l:108},'Vörös neonhal':{l:54,n:8},'Zebradánió':{l:81,n:8},'Szumátrai díszmárna':{l:72,n:8,nt:'kevesebb hal mellett agresszív, és megcsipkedi más halak úszóit'},
  /* v88 */ 'Fekete neonhal':{l:72,n:8},'Izzófényű pontylazac':{l:68,n:6,nt:'inkább 10 vagy több'},'Rézlazac':{l:68,n:6,nt:'inkább 10 vagy több'},'Vörösorrú pontylazac':{n:10},'Citromlazac':{l:72,n:8},'Vörös fantomlazac':{l:72,n:8},'Fekete fantomlazac':{l:72,n:8},'Vörösszemű pontylazac':{l:103,n:6,nt:'kisebb csapatban csipkedheti más halak úszóit'},'Fekete tetra':{l:68,n:12,nt:'kisebb csapatban csipkedheti más halak úszóit'},'Cseresznyemárna':{l:54,n:6},'Rózsás díszmárna':{l:90,n:8},'Gyöngydánió':{l:41,n:20,nt:'minél több, ideálisan 20 vagy több'},
  /* v90 */ 'Mézgurámi':{l:54,n:4,nt:'inkább 6'},'Gyöngygurámi':{l:81},'Paradicsomhal':{l:72,n:3,nt:'egy hímre legalább 2 nőstény'},'Csókos gurámi (nagyra nő)':{l:304},'Kakadu törpesügér':{l:54,n:2,nt:'egy párnak; csoportnak nagyobb akvárium kell'},'Agassizi törpesügér':{l:54,n:2,nt:'egy párnak; csoportnak nagyobb akvárium kell'},'Bolíviai pillangósügér':{l:182},'Kribensis':{l:71,n:2,nt:'párban'},'Otocinclus':{l:41,n:6},'Algaevő márna (SAE)':{l:304,n:6,nt:'kisebb csapatban a gyengébbeket bántják'},'Törpe razbóra':{l:41,n:8},'Szúnyograzbóra':{l:41,n:8},'Hengeli razbóra':{l:54,n:8},
  /* v95 */ 'Kongólazac':{l:108},'Lángvörös pontylazac':{l:54,n:8},'Gyémántlazac':{l:68,n:6,nt:'inkább 8; kisebb csapatban csipkedheti más halak úszóit'},'Rózsás lazac':{l:81,n:8,nt:'inkább 10 vagy több'},'Ötöves díszmárna':{l:72,n:8},'Kolibrihal':{l:54,n:10},'Endler guppi':{l:41,n:3,nt:'egy hímre több nőstény'},'Vitorlás fogasponty':{l:104,n:3,nt:'egy hímre 2 nőstény'},'Kuli-kuli':{l:54,n:5,nt:'inkább 6'},'Üvegharcsa':{l:81,n:6},'Tűzfejű tarkasügér':{l:108,n:2,nt:'egy párnak'},'Zebrasávos sügér (agresszív)':{l:81,n:2,nt:'egy párnak, külön akváriumban'},'Szivárványsügér':{l:103},
  'Vitorláshal':{l:200},'Diszkoszhal':{l:255,n:5},'Gurámi':{l:54,lt:'legalább kb. 54 literes (a törpegurámi egy párjának)'},'Algaevő harcsa (ancistrus)':{l:54},'Razbóra':{l:54,n:8},'Törpesügér':{l:54,n:2,nt:'párban tartsd'},
  'Malawi-sügér':{l:154},/* v100 */ 'Arany sügér (Malawi)':{l:205},'Demasoni (Malawi)':{l:205},'Zebra sügér (Malawi)':{l:205},Koi:{pond:1,n:5},'Bohóchal':{l:110},'Zöld korallsügér':{n:6,nt:'egyedül stresszes'},
  harcoshal:{l:10,li:19}};
/* v85: gerinctelenek akváriummérete/létszáma külön táblában (a FISHX csak halfajlapra mutat) */
const INVX={'Neocaridina (red cherry és színváltozatai)':{l:38,n:10,nt:'hogy biztosan legyen hím és nőstény'},'Amanogarnéla':{l:38},'Floridai kék rák':{l:113},'Mexikói törperák (CPO)':{l:38}};
const FT={cold:['Aranyhal','Koi'],coldOk:['Aranyhal','Zebradánió','Koi','Paradicsomhal',/* v95: hűvös vizet kedvel (Seriously Fish: T. albonubes) */'Kolibrihal'],nip:['Szumátrai díszmárna','Fekete tetra','Vörösszemű pontylazac'],long:['Vitorláshal','Gurámi','Guppi','harcoshal','Gyöngygurámi','Paradicsomhal',/* v95: úszócsipkedő mellé nem való (Seriously Fish: P. interruptus) */'Kongólazac'],
  eats:{'Vitorláshal':['Neonhal','Vörös neonhal','Izzófényű pontylazac','Rézlazac']},
  /* v88: a forrás szerint megfélemlíti őket (Seriously Fish: M. sanctaefilomenae) */ scare:{'Vörösszemű pontylazac':['Gurámi','harcoshal','Törpesügér']},
  /* v88: félénk, apró faj – nagyobb (≥ 6 cm) halak mellé nem való (Seriously Fish: D. margaritatus) */ timid:['Gyöngydánió',/* v90: a forrás szerint félénk, nagyobb társ elveszi előle az eleséget */'Mézgurámi','Otocinclus','Törpe razbóra','Szúnyograzbóra'],
  /* v90: törpesügérek; a „strict” fajok más sügér mellé nem valók, az Apistogramma-fajok egymás mellé nem (Seriously Fish) */ dwarf:['Törpesügér','Kakadu törpesügér','Agassizi törpesügér','Bolíviai pillangósügér','Kribensis'],strictC:{'Törpesügér':'törpesügér','Bolíviai pillangósügér':'bolíviai pillangósügér'},apisto:['Kakadu törpesügér','Agassizi törpesügér'],
  /* v90: hasonló testalkatú halakkal területvédő (Seriously Fish: M. opercularis, H. temminckii) */ shape:['Paradicsomhal','Csókos gurámi (nagyra nő)'],anab:['Gurámi','Mézgurámi','Gyöngygurámi','Paradicsomhal','Csókos gurámi (nagyra nő)','harcoshal'],cichl:['Vitorláshal','Diszkoszhal','Malawi-sügér',/* v100 */ 'Arany sügér (Malawi)','Demasoni (Malawi)','Zebra sügér (Malawi)',/* v95 */'Tűzfejű tarkasügér','Zebrasávos sügér (agresszív)','Szivárványsügér'],
  /* v95: kereszteződő fajpárok (Seriously Fish: P. wingei, P. velifera) */ hyb:[['Endler guppi','Guppi'],['Vitorlás fogasponty','Molli']],
  /* v95: a sokkal kisebb halakat megeheti (Seriously Fish: T. meeki) – „sokkal kisebb” = a testhossz harmadánál kisebb */ bigeat:['Tűzfejű tarkasügér'],
  /* v95: agresszív, fajakváriumba való; csak nagy, robusztus közép-amerikai sügér mellé (Seriously Fish: A. nigrofasciata) */ aggr:'Zebrasávos sügér (agresszív)',robustCA:['Tűzfejű tarkasügér'],doktor:['Palettás doktorhal','Sárga doktorhal']};
/* v106 (tesztelői kérdés, #57): halak és növények. Csak ott van bejegyzés, ahol a fajlap forrása kimondja; máshol nem állítunk semmit.
   k: 'eat' = megeszi/csipkedi, 'dig' = kitúrja, 'ok' = növényes akvárium ajánlott. Források (lekérve 2026-12-19): PetMD Goldfish és Koi Care Sheet,
   Seriously Fish: H. temminckii, A. nigrofasciata, P. interruptus, P. sphenops, P. velifera, H. multispinosa. A vízijácintot (EU-s invazív faj) szándékosan nem nevezzük meg. */
const FPLANT={
  'Aranyhal':{k:'eat',t:'Megeszi az akvárium növényeit. Strapabíró növények valók mellé (pl. anubiász, jávai páfrány, tócsagaz), jól rögzítve az aljzatban.'},
  'Koi':{k:'eat',t:'Megeheti a tóba ültetett növényeket. Nem mérgező, nem invazív vízinövényt válassz (pl. tündérrózsa).'},
  'Csókos gurámi (nagyra nő)':{k:'eat',t:'Csipkedi a növények leveleit, ezért gondosan berendezett növényes akváriumba nem való. Kemény levelű növények (anubiász, jávai páfrány) és úszónövények valók mellé.'},
  'Zebrasávos sügér (agresszív)':{k:'dig',t:'Szenvedélyesen túr az aljzatban, ezért kitúrhatja a növényeket.'},
  'Kongólazac':{k:'ok',t:'Jól beültetett akváriumban mutatja a legszebb színeit; anubiász és úszónövények illenek hozzá.'},
  'Molli':{k:'ok',t:'Növényes akvárium ajánlott; a sűrű növényzet a nőstényeket is védi a hímek zaklatásától.'},
  'Vitorlás fogasponty':{k:'ok',t:'Sűrűn beültetett akvárium ajánlott, úszónövénnyel és szabad úszótérrel.'},
  'Szivárványsügér':{k:'ok',t:'Szereti a növényes részeket, ahol elbújhat.'}};
const fplantT=k=>FPLANT[k]&&FPLANT[k].t||'';
/* a közös akváriumban élő társak közül a növényevők és a túrók figyelmeztetése (a saját fajé a fajlap „Növények” sorában van) */
const plantWarns=mates=>[...new Set((mates||[]).map(q=>fkey(q)).filter(x=>x&&FPLANT[x]&&FPLANT[x].k!=='ok'))].map(x=>`${az(fname(x))} ${fname(x).toLowerCase()} ${FPLANT[x].k==='eat'?'megeheti a növényeket':'kitúrhatja a növényeket'}: ${FPLANT[x].k==='eat'?'strapabíró, kemény levelű növényt válassz, vagy más halat':'a növényeket jól rögzítsd, vagy köveken, gyökéren neveld'}.`);
const fkey=p=>p.species==='harcoshal'?'harcoshal':INVS.has(p.species)?((BREEDS[p.species]||[]).includes(p.breed)?p.breed:INVGEN[p.species]):stock(p)&&p.breed&&p.breed!=='mix'&&FISH[p.breed]&&!FISH[p.breed].gen?p.breed:null;
const fname=k=>k==='harcoshal'?'Harcoshal':k;
/* v88: kifejlett méret cm-ben (a fajlap első száma; ha nincs, NaN) */
const fcm=k=>{const f=k==='harcoshal'?null:FISH[k]||INVD[k];const m=f&&f.cm&&/(\d+(?:,\d+)?)\s*cm/.exec(f.cm);return m?parseFloat(m[1].replace(',','.')):NaN};
const fsea=k=>BREEDS.tengeri.includes(k);
const az=w=>/^[aáeéiíoóöőuúüű]/i.test(w)?'Az':'A';
const frg=(k,x)=>k==='harcoshal'?WGEN.harcoshal[x==='t'?'temp':x]:INVD[k]?INVD[k][x]:FISH[k]&&FISH[k][x];
const fgap=(a,b)=>!!(a&&b&&a[0]!=null&&b[1]!=null&&a[1]!=null&&b[0]!=null&&(a[1]<b[0]||b[1]<a[0]));
/* a és b párosításának okai, a szemszögéből (az „ok” rövid, a listában a társ neve mellé kerül) */
function fishPair(a,b){if(a===b)return[];const r=[];
  if(fsea(a)!==fsea(b)){r.push(fsea(a)?'édesvízi hal':'tengeri hal');return r}
  if(fgap(frg(a,'t'),frg(b,'t')))r.push('eltérő hőmérséklet-igény');
  if(fgap(frg(a,'ph'),frg(b,'ph')))r.push('eltérő pH-igény');
  if(fgap(frg(a,'gh'),frg(b,'gh')))r.push('eltérő vízkeménység-igény');
  if(invG(a)||invG(b)){/* v85: gerinctelennél a hőmérséklet-tartomány dönt (fgap fent) */}
  else if((a==='Kolibrihal'&&b==='Aranyhal')||(b==='Kolibrihal'&&a==='Aranyhal'))r.push(a==='Kolibrihal'?'aranyhal mellé nem való':'a kolibrihal aranyhal mellé nem való');
  else if(FT.cold.includes(a)&&!FT.coldOk.includes(b))r.push('nem hidegvízi hal (mellé csak hidegvízi társ való)');
  else if(FT.cold.includes(b)&&!FT.coldOk.includes(a))r.push('hidegvízi hal, csak hidegvízi társ mellé való');
  if(FT.nip.includes(a)&&FT.long.includes(b))r.push('hosszú úszójú: megcsipkedné az úszóit');
  if(FT.long.includes(a)&&FT.nip.includes(b))r.push('megcsipkedi az úszóit');
  if(a==='harcoshal'&&FT.long.includes(b))r.push('hosszú úszójú hal: a harcoshal mellé nem való');
  if(b==='harcoshal'&&FT.long.includes(a))r.push('a harcoshal hosszú úszójú hal mellé nem való');
  if((FT.scare[a]||[]).includes(b))r.push('megfélemlítheti');
  if((FT.scare[b]||[]).includes(a))r.push('megfélemlítheti őt');
  if(FT.timid.includes(a)&&!FT.timid.includes(b)&&fcm(b)>=6)r.push('nagyobb hal: megfélemlíti, és elveszi előle az eleséget');
  if(FT.timid.includes(b)&&!FT.timid.includes(a)&&fcm(a)>=6)r.push('félénk, apró hal: nagyobb társ mellé nem való');
  if((FT.eats[a]||[]).includes(b))r.push('megeheti');
  if((FT.eats[b]||[]).includes(a))r.push('megeheti őt');
  /* v100: a Malawi-tavi fajok egymással tarthatók (a fajlap szerint), mással nem */ {const MW=['Malawi-sügér','Arany sügér (Malawi)','Demasoni (Malawi)','Zebra sügér (Malawi)'];
  if(MW.includes(a)&&!MW.includes(b))r.push('a Malawi-sügér békés halak mellé nem való');
  else if(MW.includes(b)&&!MW.includes(a))r.push('agresszív: békés halak mellé nem való');}
  {const C=[...FT.cichl,...FT.dwarf];
  if(FT.strictC[a]&&C.includes(b))r.push('más sügér: a '+FT.strictC[a]+' mellé nem való');
  if(FT.strictC[b]&&C.includes(a))r.push('a '+FT.strictC[b]+' más sügér mellé nem való');}
  if(FT.apisto.includes(a)&&FT.apisto.includes(b))r.push('másik Apistogramma-faj: ne tartsd együtt');
  if(FT.shape.includes(a)&&FT.anab.includes(b))r.push('hasonló testalkatú hal: területvédő vele szemben');
  if(FT.shape.includes(b)&&FT.anab.includes(a))r.push('hasonló testalkatú hal mellé nem való');
  /* v95 */ if(FT.hyb.some(([x,y])=>(a===x&&b===y)||(a===y&&b===x)))r.push('kereszteződnek: ne tartsd együtt');
  if(FT.bigeat.includes(a)&&fcm(b)<fcm(a)/3)r.push('sokkal kisebb hal: megeheti');
  if(FT.bigeat.includes(b)&&fcm(a)<fcm(b)/3)r.push('megeheti őt (sokkal nagyobb sügér)');
  if(a===FT.aggr&&!FT.robustCA.includes(b))r.push('a zebrasávos sügér agresszív: inkább külön akváriumban tartsd');
  else if(b===FT.aggr&&!FT.robustCA.includes(a))r.push('agresszív sügér: mellé nem való');
  if(FT.doktor.includes(a)&&FT.doktor.includes(b))r.push('rokon doktorhal');
  r.push(...invPair(a,b));
  return[...new Set(r)]}
/* v87 (Csaba kérése, dec. 3.): „Jó társak” – ugyanabból a szabályrendszerből: nincs ütközés (fishPair üres), azonos víztípus,
   a hőmérséklet-tartomány legalább 2 °C-kal, a pH legalább 0,5-tel átfed; csak ahol mindkét fajnál van hőmérséklet-adat. Tájékoztató jellegű. */
const ovl=(a,b)=>a&&b&&a[0]!=null&&a[1]!=null&&b[0]!=null&&b[1]!=null?Math.min(a[1],b[1])-Math.max(a[0],b[0]):null;
function fishGoodKeys(k){const all=[...Object.keys(FISH).filter(x=>!FISH[x].gen),'harcoshal',...Object.keys(INVD).filter(x=>!INVD[x].gen)];
  return all.filter(o=>{if(o===k||fsea(o)!==fsea(k))return false;if(fishPair(k,o).length)return false;
    const tv=ovl(frg(k,'t'),frg(o,'t'));if(tv==null||tv<2)return false;const pv=ovl(frg(k,'ph'),frg(o,'ph'));return pv==null||pv>=.5})}
function fishGood(k){const g=fishGoodKeys(k);if(!g.length)return'';const fish=g.filter(x=>!invG(x)).map(fname),inv=g.filter(x=>invG(x));
  const part=(lab,l)=>{if(!l.length)return'';const a=l.slice(0,12),b=l.slice(12);return`<li><b>${lab}:</b> ${esc(a.join(', '))}${b.length?` <details class="more"><summary>+${b.length} további</summary>${esc(b.join(', '))}</details>`:''}</li>`};
  return`<b style="display:block;margin-top:10px">Jó társak</b><ul class="tips" id="fishGood" style="margin:6px 0 0">${part('Halak',fish)}${part('Gerinctelenek',inv)}</ul><p class="sub" style="margin:6px 0 0">A lista a fajlapok adataiból készült. Közös akvárium előtt is nézd meg, elég nagy-e az akvárium mindegyik fajnak.</p>`}
/* „Kivel nem tartható?”: okok szerint csoportosítva (a tengeri/édesvízi különbség egy sorban) */
function fishNoList(k){const all=[...Object.keys(FISH).filter(x=>!FISH[x].gen),'harcoshal',...Object.keys(INVD).filter(x=>!INVD[x].gen)],by={};
  all.forEach(o=>{const r=fishPair(k,o);if(r[0]==='édesvízi hal'||r[0]==='tengeri hal')return;r.forEach(x=>(by[x]=by[x]||[]).push(fname(o)))});
  const rows=Object.entries(by).map(([ok,l])=>`<li>${esc(l.join(', '))}: ${esc(ok)}</li>`);
  rows.push(`<li>${fsea(k)?'Édesvízi halakkal':'Tengeri halakkal'} nem tartható együtt.</li>`);
  return`<ul class="tips" id="fishNo" style="margin:6px 0 0">${rows.join('')}</ul><p class="sub" style="margin:6px 0 0">A lista a fajlapok adataiból (vízigény, viselkedés) készült, tájékoztató jellegű. A Petavira halfajlistáján nem szereplő halakat nem vizsgálja.</p>`}
/* méret- és létszámfigyelmeztetés egy halcsoportra (a felvételi űrlap értékeiből is) */
/* v70: hímek száma ott, ahol a forrás szerint számít (f: legalább hány nőstény jusson egy hímre) */
const SEXK={harcoshal:{},Guppi:{f:2,t:'Guppinál egy hímre 2–3 nőstény jusson'},Platti:{f:2,t:'Plattinál egy hímre több nőstény jusson'},Molli:{f:3,t:'Mollinál egy hímre három nőstény jusson'},
  'Malawi-sügér':{f:2,t:'Malawi-sügérnél egy hímre több nőstény jusson'},/* v100 */ 'Arany sügér (Malawi)':{f:3,t:'Arany sügérnél egy hímre legalább három nőstény jusson'},'Demasoni (Malawi)':{f:2,t:'Demasoninál egy hímre több nőstény jusson'},'Zebra sügér (Malawi)':{f:3,t:'Zebra sügérnél egy hímre kb. három nőstény jusson'},'Gurámi':{m:'A gurámihímek territoriálisak: két hímet csak nagyon nagy akváriumban tarts.'},
  Mandarinhal:{m:'A mandarinhal-hímek hevesen verekednek: egy példányt vagy egy hím–nőstény párt tarts.'},'Xifó (kardfarkú hal)':{m:'Szűk helyen a xifóhímek sokat marakodnak a rangsorért: bőséges hely kell nekik.'}};
const intOr=(v,d=null)=>{const n=typeof v==='number'?v:parseInt(String(v==null?'':v).trim(),10);return Number.isInteger(n)&&n>=0?n:d};
function fishWarns(k,count,tankL,males){const X=FISHX[k]||INVX[k]||{},S2=SEXK[k],w=[],n=fname(k),c=intOr(count),m=intOr(males),L=typeof tankL==='number'?tankL:numHU(String(tankL||''));
  if(X.pond)w.push('A koi kerti tóba való: felnőttnek kb. 38 liter víz kell a testhossza minden 2,5 centiméterére, és a tó legalább 0,9–1,8 m mély legyen.');
  if(L>0&&X.l&&L<X.l)w.push(k==='harcoshal'?`A harcoshalnak legalább kb. 10 literes akvárium kell; a megadott ${fmtKg(L)} liter ennél kevesebb.`:`${az(n)} ${n.toLowerCase()} számára ${X.lt||'legalább kb. '+X.l+' literes'} akváriumot ajánlanak; a megadott ${fmtKg(L)} liter ennél kevesebb.`);
  else if(L>0&&X.li&&L<X.li)w.push(`A harcoshalnak az ideális akvárium 19–38 liter vagy több; a megadott ${fmtKg(L)} liter a legkisebb ajánlott méretet eléri, de ennél kevesebb.`);
  if(c>0&&X.n&&c<X.n)w.push(`${az(n)} ${n.toLowerCase()}: legalább ${X.n} példányt ajánlanak együtt tartani${X.nt?' ('+X.nt+')':''}; a megadott ${c}.`);
  if(k==='harcoshal'&&c>1){if(m==null)w.push('Ha közülük kettő vagy több hím, soha ne tartsd őket együtt: megsebezhetik, megölhetik egymást. Nőstények csoportban tarthatók. Ha megadod, hány hím van, pontosabban jelzünk.');
    else if(m>=2)w.push('Két hím harcoshalat soha ne tarts együtt: megsebezhetik, megölhetik egymást.')}
  if(S2&&m!=null&&c>0&&m<=c){if(S2.f&&m>0&&c-m<S2.f*m)w.push(`${S2.t}; most ${m} hímre ${c-m} nőstény jut.`);if(S2.m&&m>=2)w.push(S2.m)}
  return w}
/* v70: közös akvárium. Az azonosító a tankId; ha nincs, a halcsoport saját azonosítója (régi profilok: külön akvárium) */
const tankOf=p=>p.tankId||p.id;
const isFishPet=p=>sp(p).g==='hal';
const tankMates=(p,exclId)=>{const T=tankOf(p);return S.pets.filter(q=>q.id!==p.id&&q.id!==exclId&&isFishPet(q)&&tankOf(q)===T)};
const fishLab=q=>{const k=fkey(q);return k?fname(k)+(q.name?` („${q.name}”)`:''):petName(q)};
function aqCompat(k,mates){const w=[];if(!k)return w;
  mates.forEach(q=>{const kq=fkey(q);if(!kq)return;const lab=fishLab(q);
    if(k==='harcoshal'&&kq==='harcoshal'){w.push(`${lab}: másik harcoshal-csoport is van az akváriumban; két hím harcoshalat soha ne tarts együtt.`);return}
    const r=fishPair(k,kq);if(!r.length)return;
    w.push(r[0]==='édesvízi hal'||r[0]==='tengeri hal'?`${lab}: ${r[0]}, nem tartható együtt (más a víz).`:`${lab}: ${r.join('; ')}.`)});
  return w}
const fishWarnHtml=(k,count,tankL,id,wz,males,mates)=>{const a=[...fishWarns(k,count,tankL,males),...plantWarns(mates)],b=aqCompat(k,mates||[]),li=x=>`<li>${esc(x)}</li>`;
  return a.length||b.length?`<div class="note fw" id="${id}" role="status" style="margin-top:10px"><b>Figyelem</b>${a.length?`<ul style="margin:6px 0 0;padding-left:18px">${a.map(li).join('')}</ul>`:''}${b.length?`<p style="margin:8px 0 0"><b>Ugyanebben az akváriumban, nem ajánlott társ:</b></p><ul class="aqc" style="margin:4px 0 0;padding-left:18px">${b.map(li).join('')}</ul>`:''}<p style="margin:6px 0 0">Tájékoztató jellegű${wz?', a felvételt nem akadályozza':''}.</p></div>`:`<div id="${id}" hidden></div>`};
const aqWarn=(p,id)=>{const k=fkey(p);return k?fishWarnHtml(k,p.count,p.tankL,id,0,p.males,tankMates(p)):''};
/* felvétel: a választható akváriumok (a szerkesztett csoport nélkül) */
function aqTanks(exclId){const m=new Map();S.pets.filter(q=>isFishPet(q)&&q.id!==exclId).forEach(q=>{const T=tankOf(q);if(!m.has(T))m.set(T,{id:T,pets:[],L:q.tankL});m.get(T).pets.push(q)});return[...m.values()]}
const wzMates=w=>w.tank&&w.tank!=='new'?S.pets.filter(q=>isFishPet(q)&&q.id!==w.id&&tankOf(q)===w.tank):[];
function wzFish(w){const k=fkey(w),T=aqTanks(w.id),sex=k&&SEXK[k];
  const cl=w.species==='harcoshal'?'Hány harcoshal van?':INVS.has(w.species)?'Hány darab van?':k?'Hány ilyen hal van?':'Hány hal van ebben a csoportban?';
  return`${T.length?`<label class="f"><span>Melyik akváriumban van?</span><select name="tank" id="wzTank"><option value="new"${!w.tank||w.tank==='new'?' selected':''}>Új akvárium</option>${T.map(t=>`<option value="${esc(t.id)}"${w.tank===t.id?' selected':''}>${esc(t.pets.map(q=>q.name||(fkey(q)?fname(fkey(q)):petName(q))).join(', ')+(t.L?` (${fmtKg(t.L)} l)`:''))}</option>`).join('')}</select><span class="hint" style="font-weight:400;margin-top:6px">Ha több halfaj él egy akváriumban, mindegyiket külön halcsoportként vedd fel, és válaszd ki itt a közös akváriumot.</span></label>`:''}
    <label class="f"><span>${cl}</span><input type="number" inputmode="numeric" min="1" max="999" name="count" value="${esc(w.count)}" placeholder="pl. 6">${w.species==='harcoshal'?'<span class="hint" style="font-weight:400;margin-top:6px">A többi halat külön halcsoportként vedd fel.</span>':''}</label>
    ${sex?`<label class="f"><span>Ebből hány hím? (nem kötelező)</span><input type="number" inputmode="numeric" min="0" max="999" name="males" value="${esc(w.males==null?'':w.males)}" placeholder="ha nem tudod, hagyd üresen"></label>`:''}
    <label class="f"><span>Az akvárium mérete literben${w.tank&&w.tank!=='new'?' (közös: a módosítás az akvárium minden halcsoportjánál érvényes)':''}</span><input name="tankL" inputmode="decimal" value="${esc(w.tankL)}" placeholder="pl. 60"></label>
    ${k?fishWarnHtml(k,w.count,w.tankL,'wzAq',1,w.males,wzMates(w)):''}`}
const fishCard=p=>{if(INVS.has(p.species))return invCard(p);if(p.species==='harcoshal')return`<div class="card" id="fishCard" style="margin-top:14px">${aqWarn(p,'careAq')}${fishGood('harcoshal')}<b style="display:block;margin-top:10px">Kivel nem tartható?</b>${fishNoList('harcoshal')}</div>`;const f=fishOf(p);
  if(!f)return stock(p)?`<div class="card guide" id="fishCard"><b>Vegyes állomány</b><p>Vegyes állománynál minden halfaj igényét külön nézd meg: a szükséges akváriumméret, a hőmérséklet és a vízértékek tartománya fajonként eltér. Olyan fajokat tarts együtt, amelyeknek az igényei átfedik egymást. Ha a profilban megadod a fő halfajt, itt a fajlapját látod, és a vízértékek naplója ahhoz igazodik.</p></div>`:'';
  const G=wGoals(p),row=(k,v)=>v?`<li><div style="flex:1"><b>${k}</b><span class="when">${v}</span></div></li>`:'',rg=(k,u)=>G[k]?wGoal(k,G[k])+(u?' '+u:''):'';
  return`<div class="card" id="fishCard" style="margin-top:14px">${aqWarn(p,'careAq')}<b>Fajlap: ${f.n}</b>${f.gen?`<p style="margin-bottom:0">${f.gen}</p>`:`<ul class="list" style="margin-top:8px">${row('Kifejlett méret',f.cm)}${row(f.pond?'Kerti tó':'Akvárium',f.tank)}${row('Hőmérséklet',rg('temp','°C'))}${row('Sűrűség',rg('sg'))}${row('pH',rg('ph'))}${row('Keménység',rg('gh','°dH'))}${row('Viselkedés és társak',f.soc)}${row('Eleség',f.feed)}${row('Növények',esc(fplantT(fkey(p))))}${row('Jó tudni',f.note)}</ul>${fkey(p)?`${fishGood(fkey(p))}<b style="display:block;margin-top:10px">Kivel nem tartható?</b>${fishNoList(fkey(p))}`:''}`}</div>`};
const fishFeed=p=>{const f=fishOf(p);return f&&f.feed?`<h2>${esc(p.breed)}</h2><p id="fishFeed">${f.feed}</p>`:''};
function wcHtml(p){const l=recs(p,'wchg'),last=l[0],next=wcNext(p),late=!!(next&&next<today());
  return`<h2>Részleges vízcsere</h2><div class="card" id="wcCard">${last?`<p style="margin:0"><b>Utolsó vízcsere:</b> ${fmtDate(D(last.date))}${last.pct?`, ${esc(last.pct)}%`:''}</p><p class="${late?'err':'sub'}" id="wcNext">Következő: ${fmtDate(next)}${late?', már lejárt':''}</p>`:'<p class="sub" style="margin:0">Még nincs rögzített vízcsere. Rögzítsd az utolsót, és az app emlékeztet a következőre.</p>'}
  <div class="f"><span>Emlékeztető a vízcsere után</span>${radio('wcW',[['1','1 hét'],['2','2 hét'],['4','4 hét']],String(wcWeeks(p)))}</div>
  <button class="btn small" data-act="wcNew">Vízcsere rögzítése</button>
  ${l.length?`<ul class="list" style="margin-top:8px">${l.slice(0,6).map(e=>`<li><div style="flex:1;min-width:0">${fmtDate(D(e.date))}${e.pct?`<span class="when">${esc(e.pct)}%</span>`:''}</div>${delBtn(e.id)}</li>`).join('')}</ul>`:''}</div>`}
function waterHtml(p){
  const G=wGoals(p),F=wFields(p),l=recs(p,'water'),last=l[0],asc=[...l].reverse(),unit=f=>WF[f][1]?' '+WF[f][1]:'',sea=p.species==='tengeri',f2=v=>aqNum('nh3',v);
  const cell=(e,f)=>{const v=e[f],r=G[f];return`<div><span class="when">${WF[f][0]}</span><div class="num">${v==null?'–':aqNum(f,v)+unit(f)}</div>${r?`<span class="when">cél: ${wGoal(f,r)}${unit(f)}</span>`:''}${TSTAT[wStat(v,r)]||''}</div>`};
  const row=e=>F.filter(f=>e[f]!=null).map(f=>{const st=TBAD[wStat(e[f],G[f])];return`${WF[f][2]} ${aqNum(f,e[f])}${unit(f)}${st?` <span class="tbad">(${st})</span>`:''}`}).join(', ');
  const fx=fishOf(p),noSp=stock(p)&&(!fx||fx.gen);
  return`<div class="card" style="margin-top:14px" id="wLast">${last?`<span class="when">Utolsó mérés: ${fmtDate(D(last.date))}</span><div class="tv" style="margin:8px 0 4px">${F.map(f=>cell(last,f)).join('')}</div>`:'<p class="sub" style="margin:0">Még nincs rögzített mérés.</p>'}</div>
  <p style="margin-top:12px"><button class="btn" data-act="waterNew">Mérés rögzítése</button></p>
  ${asc.length>1?`<h2>Mérések alakulása</h2><div class="card" id="wCharts">${tChart(asc,[['temp',WF.temp[0]]],'°C')}${tChart(asc,[['ph','pH']],'')}${tChart(asc,[['nh3',WF.nh3[0]],['no2',WF.no2[0]]],'mg/l',f2)}${tChart(asc,[['no3',WF.no3[0]]],'mg/l')}</div>`:''}
  <h2>Célértékek</h2><ul class="list" id="wGoals">${F.filter(f=>G[f]).map(f=>`<li><div style="flex:1"><b>${WF[f][0]}</b><span class="when">${wGoal(f,G[f])}${unit(f)}</span></div></li>`).join('')}</ul>
  <p class="sub" style="margin-top:8px">Az ammónia és a nitrit célja 0: ha bármelyik mérhető, cserélj vizet, és mérj naponta, amíg el nem tűnik. A nitrát ${sea?'tengervízben 70':'édesvízben 20'} mg/l alatt legyen.${sea?' A sűrűség egy nap alatt legfeljebb 0,001-et változzon.':' A karbonátkeménységre (KH) nincs fajonkénti célérték: a legtöbb édesvízi akváriumban 4–8 °dH a jellemző, 2 °dH alatt a pH könnyen összeomlik.'}${noSp?' A hőmérséklet'+(sea?'':', a pH és a keménység')+' célértéke a tartott fajtól függ: add meg a fő halfajt a profilban, és a napló ahhoz igazodik.':''}</p>
  ${l.length?`<h2>Mérések</h2><ul class="list" id="wList">${l.slice(0,14).map(e=>`<li><div style="flex:1;min-width:0"><b>${fmtDate(D(e.date))}</b><span class="when">${row(e)}</span></div>${delBtn(e.id)}</li>`).join('')}</ul>`:''}
  ${wcHtml(p)}${srcBox(p,'care')}
  <p class="sub" style="margin-top:14px">A célértékek tájékoztató jellegűek. Ha az értékek tartósan a célon kívül vannak, vagy a halak viselkedése megváltozik, kérj tanácsot halakhoz értő állatorvostól.</p>`}
function waterSheet(){const p=pet();openSheet(`<h2>Mérés rögzítése</h2><p class="sub">Elég azt beírni, amit mértél.</p>${wFields(p).map(f=>`<label class="f"><span>${WF[f][0]}${WF[f][1]?` (${WF[f][1]})`:''}</span><input id="wt_${f}" inputmode="decimal" maxlength="6" placeholder="${WF[f][4]}"></label>`).join('')}${dateF('hDate','Mérés dátuma')}${sheetEnd('waterSave','Mérés mentése')}`)}
function wcSheet(){openSheet(`<h2>Vízcsere rögzítése</h2>${dateF('hDate','A vízcsere dátuma')}<label class="f"><span>A kicserélt víz aránya (%, nem kötelező)</span><input id="wcPct" inputmode="numeric" maxlength="3" placeholder="pl. 20"></label>${sheetEnd('wcSave','Vízcsere mentése')}`)}
/* --- közös szövegek --- */
const FI_CYCLE=['Beüzemelés','Halat csak beérett (ciklusolt) akváriumba telepíts. A szűrőben megtelepedő baktériumok a halak által termelt ammóniát nitritté, azt nitráttá alakítják; ez magától 4–6 hét alatt áll be (baktériumindító készítmény gyorsíthatja). Akkor kész, ha az ammónia és a nitrit megugrott, majd nullára esett.'];
const FI_ADD=['Betelepítés','A halakat fokozatosan, egyszerre egyet-kettőt telepítsd, hogy a szűrő bírja a terhelést. A zacskót 20–30 percig úsztasd az akváriumban lekapcsolt világítás mellett, aztán hálóval emeld át a halat: a szállítóvíz ne kerüljön az akváriumba.'];
const FI_QUAR=['Megfigyelés','Az új halat érdemes külön akváriumban megfigyelni, mielőtt a többi közé kerül: a forrás értékes halaknál legalább 30–60 nap karantént ír.'];
const FI_FILTER=['Szűrő','Szűrő nélkül ne tarts halat. A szűrőszivacsot a kivett akváriumvízben öblítsd ki, soha ne csap alatt: a csapvíz elpusztítja a hasznos baktériumokat.'];
const FI_VET=['Állatorvos','Betegség gyanújánál először a vízértékeket ellenőrizd: a legtöbb bajt a rossz vízminőség okozza. Ha nem javul, keress halakhoz értő állatorvost; ha lehet, hívd házhoz, mert a szállítás megterheli a halat.'];
const FI_LOG=' Az értékeket az Egészség → Vízértékek fülön naplózhatod.';
const FI_QNH=['Ammónia vagy nitrit mérhető','Mindkettő mérgező: a cél a 0. Az egyik forrás szerint ilyenkor naponta a víz felét cseréld, amíg az érték nem javul; ha az összes ammónia 2 mg/l vagy több, azonnal cseréld le legalább a víz felét. Új akváriumban ez jellemzően az első 1–3 hétben fordul elő.'];
const FI_QSPOT=['Apró fehér pöttyök a halon','Darakór (élősködő) jele lehet: fehér pöttyök a bőrön, a kopoltyún és az úszókon. Ellenőrizd a vízminőséget, és kérj tanácsot halakhoz értő állatorvostól.'];
const FI_QFUNG=['Fehér, vattaszerű kinövés','Gombás vagy bakteriális fertőzés jele lehet. Ellenőrizd a vízminőséget, és kérj tanácsot halakhoz értő állatorvostól.'];
const FI_QFIN=['Rojtosodik az úszója','Úszórothadás jele lehet (a véletlen szakadás magától gyógyul). Ellenőrizd a vízminőséget; ha romlik, állatorvos kell.'];
const FI_QDROP=['Puffadt, elállnak a pikkelyei','Hasvízkór jele: mielőbb kérj tanácsot halakhoz értő állatorvostól.'];
const FI_HOL='Nyaralás idejére kérj meg valakit, hogy naponta nézzen rá a halakra és a technikára, és hagyj neki kimért adagokat; az automata etető is jó, napi ellenőrzéssel. A lassan oldódó „etetőtömböt” a forrás nem ajánlja: megrohad a vízben.';
const fiFood=(base,freqAll,extra)=>({h:'Az étrend alapja',base,freqAll,sw:false,bad:[],extra});
Object.assign(FOOD,{
 edesvizi:fiFood(['A fajnak megfelelő eleséget adj: a lemezes vagy granulált eleség mellé változatosságnak fagyasztott eleség (pl. vízibolha, sórák) is kell.','Annyit adj, amennyit 2–5 perc alatt megesznek (egy másik forrás szerint 1–2 perc alatt). Inkább kevesebbet adj, mint többet: a maradék rontja a vizet.','A fenéklakóknak süllyedő tabletta való; az éjszaka aktív fajokat (egyes harcsákat) este etesd.','A bontott száraz eleséget legfeljebb két hónapig használd: kis kiszerelést vegyél.'],
  'Naponta 1–3-szor (az egyik forrás szerint inkább 2–3-szor) etess keveset. A maradékot naponta vedd ki.',FI_HOL+' Az élő eleség élősködőt, betegséget hozhat be.'),
 harcoshal:fiFood(['Húsevő: magas fehérjetartalmú, harcoshalnak készült eleséget adj.','Változatosságnak fagyasztott eleség (pl. vízibolha, sórák) is adható.','Annyit adj, amennyit pár perc alatt megeszik; a maradékot vedd ki, mert rontja a vizet.'],
  'Naponta 1–2-szer etesd.',FI_HOL),
 tengeri:fiFood(['A fajnak megfelelő tengeri eleséget adj: a legtöbb faj a száraz eleség (lemezes, pellet) mellé fagyasztott eleséget (pl. Mysis, sórák, apróra vágott krill) is igényel.','A növényevő fajoknak (pl. a doktorhalaknak) zöld eleség kell: tengeri növényi lemezes, spirulina, nori.','A fagyasztott eleséget etetés előtt olvaszd fel; a vitaminnal dúsítás segít megelőzni a hiánybetegségeket (pl. a fej- és oldalvonal-eróziót).'],
  'Naponta 2–3-szor adj keveset: 1–2 perc alatt fogyjon el. A maradékot naponta vedd ki.',FI_HOL)});
Object.assign(CARE,{
 edesvizi:{g:{all:[FI_CYCLE,FI_ADD,FI_QUAR,['Vízcsere','Rendszeresen cserélj részlegesen vizet: a források hetente 10–30%-ot, illetve 2–4 hetente 10–25%-ot írnak. Az új víz legyen klórmentesített és az akváriuméval azonos hőmérsékletű. Teljes vízcserét ne végezz.'],FI_FILTER,['Vízteszt','Kéthetente mérd a vízértékeket (beüzemeléskor és új hal után gyakrabban): az ammónia és a nitrit legyen 0, a nitrát 20 mg/l alatt.'+FI_LOG],FI_VET]},
  i:['Napi 8–10 óra világítás, éjszakára lekapcsolva.','Az akvárium ne álljon napon, ablakban vagy radiátor mellett.','Dohányfüst és aeroszol ne érje: mérgező lehet a halakra.','Naponta nézd meg a halakat, a hőmérőt és a szűrőt.'],
  p:[['Kapkodnak a felszínen','Oxigénhiány vagy rossz vízminőség jele (a gurámik és más labirinthalak kivételek: ők a felszínről is vesznek levegőt). Mérd meg a vízértékeket, és cserélj vizet.'],FI_QNH,FI_QSPOT,FI_QFUNG,FI_QFIN,FI_QDROP,['Régóta nem volt vízcsere','Ha sokáig csak a párolgást pótoltad, a víz elsavasodhat, és a pH hirtelen leeshet. Ilyenkor a nagy vízcsere veszélyes lehet (a pH emelkedése mérgezővé teszi a felgyűlt ammóniát): kérj tanácsot halakhoz értő szakembertől.']]},
 harcoshal:{g:{all:[FI_CYCLE,['Egyedül vagy társakkal','A hím egyedül vagy kis, békés halak közösségében tartható; két hímet ne tarts együtt. Úszócsipkedő halak (pl. szumátrai díszmárna) és más hosszú úszójú halak mellé ne tedd. A nőstények csoportban is tarthatók, legalább kb. 38 literes, sok búvóhelyes akváriumban.'],['Levegővétel','Labirintszerve van: rendszeresen a felszínről vesz levegőt. A vízfelszínt ne zárja el teljesen növény, és legyen fedél az akváriumon: kiugorhat.'],['Vízcsere','Hetente cserélj 15–25% vizet, az aljzatot leszívva. Az új víz legyen klórmentesített és azonos hőmérsékletű. Kis akváriumban még gyakrabban kell.'],['Vízteszt','Hetente mérd az ammóniát, a nitritet, a nitrátot és a pH-t.'+FI_LOG],FI_VET]},
  i:['Sima szélű növények, barlang, gyökér: az éles dísz felsérti az úszóját.','Szivacsszűrő vagy gyenge áramlású szűrő.','Tengerparti kagyló, korall ne kerüljön az akváriumba: megváltoztatja a pH-t.','Naponta nézd meg a halat, a hőmérőt és a szűrőt.'],
  p:[['Nem eszik, levert','Ellenőrizd a vízértékeket és a hőmérsékletet (24–27 °C kell neki), és cserélj vizet. Ha nem javul, kérj tanácsot halakhoz értő állatorvostól.'],FI_QFIN,FI_QNH,FI_QSPOT,FI_QFUNG,FI_QDROP]},
 tengeri:{g:{all:[['Beüzemelés','Tengeri halat csak beérett akváriumba telepíts: a szűrőbaktériumoknak itt is hetek kellenek, hogy az ammónia és a nitrit nullára essen. Az élő kő búvóhelyet és biológiai szűrést ad; behelyezés előtt érlelni kell, különben megemeli az ammóniát.'],['Betelepítés','A halakat fokozatosan telepítsd. A tengeri akvárium kevesebb halat bír el, mint az ugyanakkora édesvízi: ökölszabály 1 cm hal kb. 8 liter vízre.'],['Megfigyelés','Az új halat érdemes külön akváriumban megfigyelni, mielőtt a többi közé kerül: az egyik forrás legalább két hetet, a másik értékes halaknál 30–60 nap karantént ír.'],['Vízcsere','2–4 hetente cserélj 10–25% vizet. Az új víz sűrűsége és hőmérséklete egyezzen az akváriuméval.'],['Vízteszt','Új hal vagy új eszköz után legalább két hónapig hetente, utána havonta mérd a vízértékeket (naponta a hőmérsékletet): az ammónia és a nitrit legyen 0.'+FI_LOG],FI_VET]},
  i:['Stabil sziklaépítmény sok búvóhellyel.','Szorosan záró fedél: egyes fajok (pl. a királygramma) kiugranak.','Rézalapú szert csak szakember tanácsára használj: a bohóchal például nagyon érzékeny rá.','Naponta nézd meg a halakat, a hőmérőt és a technikát.'],
  p:[['Fehér pöttyök, dörzsölőzés','Tengeri darakór jele lehet; a palettás doktorhal stressz hatására különösen hajlamos rá, és zátonyakváriumban nehéz kezelni. Kérj tanácsot halakhoz értő állatorvostól.'],['Gyorsan lélegzik, levert, furcsán úszik','Betegség vagy rossz vízminőség jele: mérd meg a vízértékeket, és kérj tanácsot halakhoz értő állatorvostól.'],['Kifakul, kisebesedik a feje és az oldalvonala','Fej- és oldalvonal-erózió: hiányos táplálásnál alakul ki. Adj több zöld eleséget és vitaminnal dúsított eleséget, és kérj tanácsot.'],FI_QNH,['Nem eszik','Az egy napnál tovább tartó étvágytalanság a forrás szerint már ok arra, hogy állatorvoshoz fordulj.'],FI_QFIN]}});
Object.assign(HOME,{
 edesvizi:[['Akvárium','Legalább 45 × 30 × 30 cm-es (kb. 40 literes) akvárium kell, de a nagyobb jobb: stabilabb benne a víz. Gömbakvárium és befőttesüveg nem alkalmas. A széles akvárium jobb a magasnál, mert az oxigén a felszínen jut a vízbe. A halfajod igénye a fajlapon van (Útmutató fül).',AM_TANK],
  ['Hány hal fér el?','Ökölszabály trópusi halakra: 1,5–2 liter víz a hal testhosszának minden centiméterére (farok nélkül); aranyhalnál 2 liter minden fél centiméterre. A kifejlett méretet nézd, és inkább kevesebb halat tarts.'],
  ['Szűrő és levegőztetés','Jól beállított, karbantartott szűrő nélkül nem szabad halat tartani. A vízfelszín mozgatása (pl. porlasztókővel) növeli az oxigént.',AM_FILT],
  ['Fűtés és hőmérő','A trópusi halaknak termosztátos fűtő kell; a hőmérőt naponta nézd meg. Az aranyhal szobahőmérsékleten, fűtés nélkül is megvan.',AM_FILT],
  ['Víz','A csapvíz klórja mérgező a halakra és a szűrőbaktériumokra: minden új vizet kezelj vízelőkészítővel.',AM_TEST],
  ['Világítás','Napi 8–10 óra, éjszakára lekapcsolva: a halaknak nappal–éjszaka ritmus kell.'],
  ['Hely','Közvetlen naptól, ablaktól és radiátortól távol, stabil felületre tedd: a megtöltött akvárium nagyon nehéz (literenként kb. 1 kg).']],
 harcoshal:[['Akvárium','Legalább kb. 10 literes akvárium kell, de az ideális 19–38 liter vagy több. Fedél kell rá: kiugorhat. Pohárban, gömbakváriumban ne tartsd.',AM_TANK],
  ['Hőmérséklet','24–27 °C; a stabilitás fontosabb a pontos értéknél. Fűtő meleg lakásban is kell, hőmérővel ellenőrizve.',AM_FILT],
  ['Víz','A pH 6,5–7,8 között legyen (ideálisan 7 körül). A csapvizet kezeld vízelőkészítővel: a klór mérgező a halra és a szűrőbaktériumokra.',AM_TEST],
  ['Szűrő','Gyenge vagy állítható áramlású szűrő kell: az erős áramlás kifárasztja a hosszú úszójú halat. A szivacsszűrő ideális.',AM_FILT],
  ['Berendezés','Élő vagy műnövények, barlang, gyökér, mind sima szélű. A vízfelszín egy része maradjon szabad a levegővételhez.'],
  ['Világítás','Napi 8–10 óra, éjszakára lekapcsolva.']],
 tengeri:[['Akvárium','A tengeri akvárium kevesebb halat bír el, mint az ugyanakkora édesvízi: ökölszabály 1 cm hal kb. 8 liter vízre. Egy bohóchalnak legalább kb. 110 liter kell, a doktorhalaknak ennél jóval nagyobb akvárium. A halfajod igénye a fajlapon van (Útmutató fül).','Red Sea, JUWEL'],
  ['Sós víz','Tengeri sóból kevert víz kell: a sűrűsége 1,020–1,025 legyen (kb. 30–33 ezrelék sótartalom), és egy nap alatt legfeljebb 0,001-et változzon. A pH 7,8–8,5 között normális.','Tropic Marin, Red Sea'],
  ['Hőmérséklet','A legtöbb fajnak 23–27 °C kell (a fajlap szerint); a napi ingás legfeljebb kb. 1 °C legyen. Termosztátos fűtő és hőmérő kell.','EHEIM, AQUAEL'],
  ['Szűrés és áramlás','A szűrő óránként legalább a víz négyszeresét forgassa át. A doktorhalaknak erős áramlás, túlméretezett szűrés és habzó (fehérjelefölöző) való; a bohóchal a gyenge–közepes áramlást szereti.','EHEIM'],
  ['Élő kő és búvóhelyek','Az élő kő búvóhelyet és biológiai szűrést ad; behelyezés előtt érlelni kell. A sziklaépítmény legyen stabil.'],
  ['Világítás','A halaknak nappal–éjszaka ritmus kell: éjszakára kapcsold le a világítást.']]});
const TR_FISH=[['Állatorvoshoz','A forrás szerint jobb, ha a halakhoz értő állatorvos házhoz jön: a szállítás megterheli a halat, és így az akváriumot is látja. Ha vinni kell, az akvárium vizével töltött, zárható edényben vagy zacskóban vidd (a zacskó kb. harmada víz, kétharmada levegő legyen).'],
  ['Hőmérséklet','Hidegben csomagold be a zacskót, és a legrövidebb úton menj: a víz hőmérséklete óránként legfeljebb kb. 1 °C-ot változzon.'],
  ['Ha elutazol','Kérj meg egy megbízható embert, hogy naponta nézzen rá a halakra és a technikára; hagyj neki írásos, kimért adagolást. Az automata etető is jó, napi ellenőrzéssel.'],
  ['Ne engedd szabadon','Akváriumi halat ne engedj természetes vízbe vagy kerti tóba: kárt tehet az élővilágban, és betegséget terjeszthet.'],TR_NOPASS('Díszhalra')];
Object.assign(TRIP,{edesvizi:TR_FISH,harcoshal:TR_FISH,tengeri:TR_FISH});
/* v85: akváriumi gerinctelenek – étrend, gondozás, otthon, utazás (források: GSRC.garnela/rak/csiga) */
const INV_CYCLE=['Beüzemelés','Csak beállt (ciklusolt) akváriumba telepítsd: az ammónia és a nitrit 0 legyen. A garnélának a régóta működő, érett akvárium a legjobb (biofilm, apró élőlények).'];
const INV_ADD=['Betelepítés','Lassan szoktasd az akvárium vizéhez (a zacskó vizét fokozatosan keverd az akváriuméval), a szállítóvizet ne öntsd az akváriumba.'];
const INV_CUW=['Réz és vegyszer','Réztartalmú gyógyszert, csigairtót és rezes növénytápot ne használj: már nyomokban is halálos. Halbetegség kezelése előtt nézd meg a szer leírását, vagy kérdezz szakembert.'];
const INV_WC=['Vízcsere','Rendszeresen cserélj kis mennyiségű vizet (klórmentesített, azonos hőmérsékletű vízzel); a hirtelen nagy változás megterheli az állatokat. A stabil víz fontosabb a pontos értékeknél.'];
const INV_TEST=['Vízteszt','Mérd rendszeresen az ammóniát, a nitritet, a nitrátot, a pH-t és a keménységet.'+FI_LOG];
const INV_VET=['Szakember','Ha baj van, először a vízértékeket ellenőrizd. Gerinctelenekhez kevés állatorvos ért: kérdezz egzotikus állatorvost vagy tapasztalt akvaristát.'];
Object.assign(FOOD,{
 garnela:fiFood(['Garnélának készült eleséget adj, amely kalciumot és ásványi anyagokat is tartalmaz (a vedléshez).','Hosszabb legelésre zselés eleség vagy forrázott cukkini jó; a fiatal és a petés nőstény több fehérjét igényel.','Az újszülötteknek porszerű eleség való, a biofilmhez katappalevél vagy cholla-fa segít.','Keveset adj: a maradék rontja a vizet, vedd ki.'],
  'Kis adagokat adj; ha néhány óra alatt nem fogy el, vedd ki a maradékot. Az amanogarnéla az algát is legeli.',FI_HOL),
 rak:fiFood(['Mindenevő: süllyedő rákeleséget adj, mellé zöldséget.','A vedléshez kalcium kell: válassz kalciumot is tartalmazó eleséget.','Keveset adj, a maradékot vedd ki: rontja a vizet.'],
  'Naponta vagy kétnaponta adj kis adagot.',FI_HOL),
 csiga:fiFood(['A legtöbb akváriumi csiga elhalt növényi részt, maradék eleséget és algát eszik; ha kevés az alga, adj algatablettát vagy forrázott zöldséget.','A házhoz kalcium kell: lágy, savas vízben pótold (pl. kalciumtartalmú eleséggel).','A csigaevő csiga csigát, mellette haleleséget és fagyasztott, húsos eleséget eszik.'],
  'Közösségi akváriumban a csigákat alig kell külön etetni; túletetésnél elszaporodnak.',FI_HOL)});
Object.assign(CARE,{
 garnela:{g:{all:[INV_CYCLE,INV_ADD,['Csoport','A red cherryből legalább 10-et tarts, hogy legyen hím és nőstény. Szaporításhoz garnélás akvárium kell: a kicsiket szinte minden hal megeszi.'],INV_WC,INV_TEST,INV_CUW,INV_VET]},
  i:['Sok növény és moha: búvóhely és legelő.','A szűrő szívónyílására tegyél szivacsot, hogy a kicsiket ne szívja be.','A levedlett páncélt hagyd bent néhány napig: visszaeszik az ásványi anyagokért.'],
  p:[['Elpusztulnak vedléskor','Gyakran a víz ásványianyag-hiánya vagy hirtelen vízértékváltozás az ok: mérd a keménységet, és csak kis vízcseréket végezz.'],['Hirtelen több elhullás','Mérd meg a vízértékeket, és gondolj a rézre (gyógyszer, növénytáp).']]},
 rak:{g:{all:[INV_CYCLE,INV_ADD,['Társak','A nagy rákot (pl. floridai kék rák) magában, saját akváriumban tartsd: megtámadja a halat, a garnélát és más rákot, a növényt kitépi. A mexikói törperák békésebb.'],['Vedlés','Rendszeresen vedlik; utána a páncélja egy ideig puha. Legyen sok búvóhely, és ilyenkor ne zavard.'],INV_WC,INV_TEST,INV_CUW,INV_VET]},
  i:['Szökésbiztos, szorosan záró fedél: a rák kimászik a vezetékeken is.','Barlangok, csövek, gyökerek búvóhelynek.'],
  p:[['Nem mozdul, elbújt','Vedlés előtt és után ez normális; ha napokig nem eszik, mérd meg a vízértékeket.']]},
 csiga:{g:{all:[INV_CYCLE,['Kalcium','A ház kalciumból épül: savas, lágy vízben kopik. Ilyenkor kalciumpótlás segít.'],['Elszaporodás','Túletetésnél elszaporodnak: etess kevesebbet, és vedd ki a maradékot. A csigaevő csiga csökkenti a számukat.'],INV_WC,INV_TEST,INV_CUW,INV_VET]},
  i:['Szorosan záró fedél: egyes csigák kimásznak.','A csigaevő csigát csak akkor tedd be, ha a többi csiga számát csökkenteni szeretnéd.'],
  p:[['Kopik, fehéredik a háza','Savas, lágy víz vagy kalciumhiány: mérd a pH-t és a keménységet, és pótold a kalciumot.']]}});
Object.assign(HOME,{
 garnela:[['Akvárium','Beállt, lehetőleg régóta működő akvárium; a red cherry kolóniához legalább kb. 38 liter ajánlott. Fedél, sok növény és moha.',AM_TANK],['Szűrő','Gyenge áramlású szűrő, a szívónyíláson szivaccsal (szivacsszűrő is jó).',AM_FILT],['Vízteszt','Ammónia, nitrit, nitrát, pH és keménység mérésére.',AM_TEST]],
 rak:[['Akvárium','A floridai kék ráknak legalább kb. 113 literes saját akvárium, a mexikói törperáknak kb. 38 liter jó kezdés. Szökésbiztos fedél kell.',AM_TANK],['Búvóhely','Barlangok, csövek, gyökerek: vedléskor ide húzódik.',''],['Vízteszt','Ammónia, nitrit, nitrát, pH és keménység mérésére.',AM_TEST]],
 csiga:[['Akvárium','Beállt akvárium; egy kis neritacsigának legalább kb. 19 liter. Szorosan záró fedél.',AM_TANK],['Kalcium','Lágy, savas víznél kalciumpótlás kell a házhoz.',''],['Vízteszt','pH és keménység mérésére is.',AM_TEST]]});
Object.assign(TRIP,{garnela:TR_FISH,rak:TR_FISH,csiga:TR_FISH});
Object.assign(SRC,{
 invAcoCherry:['Aquarium Co-Op: Care Guide for Cherry Shrimp','https://aquariumcoop.com/blogs/aquarium/cherry-shrimp-care'],
 invSsCrs:['Shrimp Science: Crystal Red Shrimp – Care Guide','https://www.shrimpscience.com/species/caridina/crystal-red-shrimp/'],
 invWikiAmano:['Wikipedia: Caridina multidentata (amanogarnéla)','https://en.wikipedia.org/wiki/Caridina_multidentata'],
 invMfAlleni:['Modest Fish: Blue Crayfish Care Guide','https://modestfish.com/blue-crayfish-care/'],
 invFwsCub:['U.S. Fish and Wildlife Service: Procambarus cubensis – Ecological Risk Screening Summary','https://www.fws.gov/sites/default/files/documents/Ecological-Risk-Screening-Summary-Procambarus-cubensis-crayfish.pdf'],
 invTsfCpo:['The Shrimp Farm: Dwarf Orange Crayfish (CPO) care','https://www.theshrimpfarm.com/posts/mexican-dwarf-crayfish/'],
 invTsfRam:['The Shrimp Farm: Ramshorn Snail Care Guide','https://www.theshrimpfarm.com/posts/ramshorn-snail-care/'],
 /* v100 */ chewyBeardieSize:['Chewy: How Big Can a Bearded Dragon Get?','https://www.chewy.com/education/reptile-and-amphibian/bearded-dragon/how-big-can-a-bearded-dragon-get'],
 invChewyNer:['Chewy: Nerite Snail Care Guide','https://www.chewy.com/education/fish/general/nerite-snail-care-guide'],
 invAqueonSn:['Aqueon: Types of Aquarium Snails','https://aqueon.com/articles/types-of-aquarium-snails'],
 invChewyAss:['Chewy: Keeping Assassin Snails','https://www.chewy.com/education/fish/general/keeping-assassin-snails'],
 invPaWiz:['Planted Aquaria: White Wizard Snail (Filopaludina martensi)','https://plantedaquaria.ca/shop/livestock/snails/white-wizard-snail/'],
 invGensouWiz:['Gensou: White Wizard Snail Care Guide','https://gensou.sg/?p=23747'],
 invAdFaunus:['Aquariadise: Black Devil Snail (Faunus ater) Care Guide','https://aquariadise.com/caresheet-faunus-ater/'],
 invFkFaunus:['Fishkeeper: Lava Snail','https://www.fishkeeper.co.uk/fish/freshwater/miscellaneous/lava-snail'],
 invWhBrotia:['Whitlyn Aquatics: White Hercules Snail (Brotia herculea)','https://whitlynaquatics.com/products/white-hercules-snail-brotia-herculea'],
 invAlBrotia:['AquaLibs: Brotia herculea (Hercules Snail)','https://aqualibs.com/aquarium-snails/brotia-herculea-hercules-snail/'],
 invAgBrotia:['Aquarium Glaser: Brotia herculea','https://www.aquariumglaser.de/en/fish-archives/brotia_herculea_en/'],
 invAmBrotia:['Aquatic Motiv: Hercules Snail','https://aquaticmotiv.com/a/careguides/inverts/hercules-snail'],
 invEuIas:['EUR-Lex: az uniós szempontból veszélyes inváziós idegenhonos fajok jegyzéke (2016/1141, egységes szerkezet)','https://eur-lex.europa.eu/eli/reg_impl/2016/1141/2025-08-07/eng'],
 invEuPom:['EUR-Lex: 2012/697/EU határozat a Pomacea nemzetségről','https://eur-lex.europa.eu/eli/dec_impl/2012/697/oj']});
Object.assign(GSRC,{
 garnela:{food:['invAcoCherry','invSsCrs'],care:['invAcoCherry','invSsCrs','invWikiAmano'],trip:['rspcaFishE','merckAqEnv']},
 rak:{food:['invTsfCpo','invMfAlleni'],care:['invMfAlleni','invTsfCpo','invFwsCub','invEuIas'],trip:['rspcaFishE','merckAqEnv']},
 csiga:{food:['invTsfRam','invChewyNer','invChewyAss','invGensouWiz','invAdFaunus','invAgBrotia'],care:['invTsfRam','invChewyNer','invAqueonSn','invChewyAss','invPaWiz','invGensouWiz','invAdFaunus','invFkFaunus','invWhBrotia','invAlBrotia','invAgBrotia','invAmBrotia','invEuIas','invEuPom'],trip:['rspcaFishE','merckAqEnv']}});

{const SF='https://www.seriouslyfish.com/species/',PM='https://www.petmd.com/fish/',MA='https://www.fishkeeper.co.uk/fish/',MV='https://www.merckvetmanual.com/',RS='https://www.rspca.org.uk/adviceandwelfare/pets/fish/';
 Object.assign(SRC,{
 sfGuppy:['Seriously Fish: Poecilia reticulata (guppi)',SF+'poecilia-reticulata'],sfNeon:['Seriously Fish: Paracheirodon innesi (neonhal)',SF+'paracheirodon-innesi/'],sfCory:['Seriously Fish: Osteogaster aenea (bronz páncélosharcsa)',SF+'osteogaster-aenea'],sfCoryAlb:['Seriously Fish: Osteogaster aenea – albínó forma (Notes)',SF+'osteogaster-aenea/'],sfPaleatum:['Seriously Fish: Hoplisoma paleatum (borsos páncélosharcsa)',SF+'hoplisoma-paleatum'],sfPanda:['Seriously Fish: Hoplisoma panda (panda páncélosharcsa)',SF+'hoplisoma-panda'],sfSterbai:['Seriously Fish: Hoplisoma sterbai (Sterba páncélosharcsa)',SF+'hoplisoma-sterbai'],sfPygmaeus:['Seriously Fish: Gastrodermus pygmaeus (törpe páncélosharcsa)',SF+'gastrodermus-pygmaeus'],
 sfHerbert:['Seriously Fish: Hyphessobrycon herbertaxelrodi (fekete neonhal)',SF+'hyphessobrycon-herbertaxelrodi/'],sfErythro:['Seriously Fish: Hemigrammus erythrozonus (izzófényű pontylazac)',SF+'hemigrammus-erythrozonus/'],sfNana:['Seriously Fish: Hasemania nana (rézlazac)',SF+'hasemania-nana/'],sfRummy:['Seriously Fish: Petitella rhodostoma (vörösorrú pontylazac)',SF+'petitella-rhodostoma/'],sfPulchri:['Seriously Fish: Hyphessobrycon pulchripinnis (citromlazac)',SF+'hyphessobrycon-pulchripinnis/'],sfSweglesi:['Seriously Fish: Hyphessobrycon sweglesi (vörös fantomlazac)',SF+'hyphessobrycon-sweglesi/'],sfMegalo:['Seriously Fish: Hyphessobrycon megalopterus (fekete fantomlazac)',SF+'hyphessobrycon-megalopterus/'],sfSancta:['Seriously Fish: Moenkhausia sanctaefilomenae (vörösszemű pontylazac)',SF+'moenkhausia-sanctaefilomenae/'],sfTernetzi:['Seriously Fish: Gymnocorymbus ternetzi (fekete tetra)',SF+'gymnocorymbus-ternetzi/'],sfTitteya:['Seriously Fish: Puntius titteya (cseresznyemárna)',SF+'puntius-titteya/'],sfConch:['Seriously Fish: Pethia conchonius (rózsás díszmárna)',SF+'pethia-conchonius/'],sfMargar:['Seriously Fish: Danio margaritatus (gyöngydánió)',SF+'danio-margaritatus/'],
 /* v92 */ mmIssues:['MorphMarket közösség: Morph Issues – Bearded Dragons (tenyésztői összesítés)','https://community.morphmarket.com/t/morph-issues-bearded-dragons/29242'],mmBeardie:['MorphMarket Morphpedia: szakállas agáma – morphok listája','https://morphmarket.com/morphpedia/bearded-dragons/white'],
 /* v95 */ sfInterr:['Seriously Fish: Phenacogrammus interruptus (kongólazac)',SF+'phenacogrammus-interruptus/'],sfFlammeus:['Seriously Fish: Hyphessobrycon flammeus (lángvörös pontylazac)',SF+'hyphessobrycon-flammeus/'],sfPittieri:['Seriously Fish: Makunaima (Moenkhausia) pittieri (gyémántlazac)',SF+'moenkhausia-pittieri/'],sfRosaceus:['Seriously Fish: Hyphessobrycon rosaceus (rózsalazac)',SF+'hyphessobrycon-rosaceus/'],sfBentosi:['Seriously Fish: Hyphessobrycon bentosi',SF+'hyphessobrycon-bentosi/'],sfPenta:['Seriously Fish: Desmopuntius pentazona (ötöves díszmárna)',SF+'desmopuntius-pentazona/'],sfTanich:['Seriously Fish: Tanichthys albonubes (kolibrihal)',SF+'tanichthys-albonubes/'],sfWingei:['Seriously Fish: Poecilia wingei (endler guppi)',SF+'poecilia-wingei/'],sfVelifera:['Seriously Fish: Poecilia velifera (vitorlás fogasponty)',SF+'poecilia-velifera/'],sfKuhlii:['Seriously Fish: Pangio kuhlii (kuli-kuli)',SF+'pangio-kuhlii/'],sfVitreolus:['Seriously Fish: Kryptopterus vitreolus (üvegharcsa)',SF+'kryptopterus-vitreolus/'],sfMeeki:['Seriously Fish: Thorichthys meeki (tűzfejű tarkasügér)',SF+'thorichthys-meeki/'],sfConvict:['Seriously Fish: Amatitlania nigrofasciata (zebrasávos sügér)',SF+'amatitlania-nigrofasciata/'],sfMulti:['Seriously Fish: Herotilapia multispinosa (szivárványsügér)',SF+'herotilapia-multispinosa/'],
 /* v90 */ sfChuna:['Seriously Fish: Trichogaster chuna (mézgurámi)',SF+'trichogaster-chuna/'],sfLeerii:['Seriously Fish: Trichopodus leerii (gyöngygurámi)',SF+'trichopodus-leerii/'],sfMacro:['Seriously Fish: Macropodus opercularis (paradicsomhal)',SF+'macropodus-opercularis/'],sfHelo:['Seriously Fish: Helostoma temminckii (csókos gurámi)',SF+'helostoma-temminckii/'],sfCaca:['Seriously Fish: Apistogramma cacatuoides (kakadu törpesügér)',SF+'apistogramma-cacatuoides/'],sfAgass:['Seriously Fish: Apistogramma agassizii (agassizi törpesügér)',SF+'apistogramma-agassizii/'],pfkApisto:['Practical Fishkeeping: The essential guide to the Apistogramma dwarf cichlids','https://www.practicalfishkeeping.co.uk/features/the-essential-guide-to-the-apistogramma-dwarf-cichlids/'],sfAlti:['Seriously Fish: Mikrogeophagus altispinosus (bolíviai pillangósügér)',SF+'mikrogeophagus-altispinosus/'],sfPulcher:['Seriously Fish: Pelvicachromis pulcher (kribensis)',SF+'pelvicachromis-pulcher/'],sfOto:['Seriously Fish: Otocinclus macrospilus (otocinclus)',SF+'otocinclus-macrospilus/'],sfLangei:['Seriously Fish: Crossocheilus langei (algaevő márna, SAE)',SF+'crossocheilus-langei/'],sfBorM:['Seriously Fish: Boraras maculatus (törpe razbóra)',SF+'boraras-maculatus/'],sfBorB:['Seriously Fish: Boraras brigittae (szúnyograzbóra)',SF+'boraras-brigittae/'],sfHengeli:['Seriously Fish: Trigonostigma hengeli (hengeli razbóra)',SF+'trigonostigma-hengeli/'],
 sfPlaty:['Seriously Fish: Xiphophorus maculatus (platti)',SF+'xiphophorus-maculatus'],sfSword:['Seriously Fish: Xiphophorus hellerii (xifó)',SF+'xiphophorus-hellerii'],sfMolly:['Seriously Fish: Poecilia sphenops (molli)',SF+'poecilia-sphenops'],
 sfCard:['Seriously Fish: Paracheirodon axelrodi (vörös neonhal)',SF+'paracheirodon-axelrodi'],sfTiger:['Seriously Fish: Puntigrus tetrazona (szumátrai díszmárna)',SF+'puntigrus-tetrazona'],sfDanio:['Seriously Fish: Danio rerio (zebradánió)',SF+'danio-rerio'],
 sfRasb:['Seriously Fish: Trigonostigma heteromorpha (ékfoltos razbóra)',SF+'trigonostigma-heteromorpha'],sfAngel:['Seriously Fish: Pterophyllum scalare (vitorláshal)',SF+'pterophyllum-scalare/'],sfAnc:['Seriously Fish: Ancistrus (algaevő harcsa)',SF+'ancistrus-cf-cirrhosus/'],
 sfBoes:['Seriously Fish: Melanotaenia boesemani (Boeseman-szivárványhal)',SF+'melanotaenia-boesemani'],sfPraecox:['Seriously Fish: Melanotaenia praecox (törpe szivárványhal)',SF+'melanotaenia-praecox'],sfRam:['Seriously Fish: Mikrogeophagus ramirezi (pillangó törpesügér)',SF+'mikrogeophagus-ramirezi'],
 sfGourB:['Seriously Fish: Trichopodus trichopterus (kék gurámi)',SF+'trichopodus-trichopterus'],sfGourD:['Seriously Fish: Trichogaster lalius (törpegurámi)',SF+'trichogaster-lalius/'],sfDiscus:['Seriously Fish: Symphysodon aequifasciatus (diszkoszhal)',SF+'symphysodon-aequifasciatus/'],
 sfLab:['Seriously Fish: Labidochromis caeruleus (sárga mbuna)',SF+'labidochromis-caeruleus/'],/* v100 */ sfAuratus:['Seriously Fish: Melanochromis auratus (arany sügér)',SF+'melanochromis-auratus/'],sfDemasoni:['Seriously Fish: Chindongo demasoni (demasoni)',SF+'chindongo-demasoni/'],sfMZebra:['Seriously Fish: Maylandia zebra (zebra sügér)',SF+'maylandia-zebra/'],sfZebra:['Seriously Fish: Pseudotropheus estherae (vörös zebrasügér)',SF+'pseudotropheus-estherae/'],
 pmBetta:['PetMD: Betta Fish Care Sheet',PM+'betta-fish-care-sheet'],pmGold:['PetMD: Goldfish Care Sheet',PM+'goldfish-care-sheet'],pmKoi:['PetMD: Koi Fish Care Sheet',PM+'koi-fish-care-sheet'],pmGuppy:['PetMD: Guppy Fish Care Sheet',PM+'guppy-fish-care-sheet'],
 pmMolly:['PetMD: Molly Fish Care Sheet',PM+'molly-fish-care-sheet'],pmBarb:['PetMD: Barb Fish Care Sheet',PM+'barb-fish-care-sheet'],pmClown:['PetMD: Clownfish Care Sheet',PM+'clownfish-care-sheet'],
 rspcaFishE:['RSPCA: Choosing an Aquarium for Pet Fish',RS+'environment'],rspcaFishD:['RSPCA: What To Feed Your Fish',RS+'diet'],rspcaFishH:['RSPCA: Pet Fish Health',RS+'health'],
 merckFishH:['Merck Veterinary Manual: Providing a Home for Fish',MV+'all-other-pets/fish/providing-a-home-for-fish'],merckFishR:['Merck Veterinary Manual: Routine Health Care of Fish',MV+'all-other-pets/fish/routine-health-care-of-fish'],
 merckFishD:['Merck Veterinary Manual: Disorders and Diseases of Fish',MV+'all-other-pets/fish/disorders-and-diseases-of-fish'],merckAqEnv:['Merck Veterinary Manual: Environmental Diseases of Aquatic Animals in Aquatic Systems',MV+'exotic-and-laboratory-animals/aquatic-systems/environmental-diseases-of-aquatic-animals-in-aquatic-systems'],
 maClown:['Maidenhead Aquatics (szaküzlet): Common Clownfish',MA+'marine/damselfish/common-clownfish'],maRegal:['Maidenhead Aquatics (szaküzlet): Regal Tang',MA+'marine/tangs/regal-tang-hippo-tang-'],maYellow:['Maidenhead Aquatics (szaküzlet): Yellow Tang',MA+'marine/tangs/yellow-tang'],
 maMand:['Maidenhead Aquatics (szaküzlet): Mandarin',MA+'marine/blennies-gobies/mandarin'],maGramma:['Maidenhead Aquatics (szaküzlet): Royal Gramma',MA+'marine/dottybacks-grammas/royal-gramma-'],maChromis:['Maidenhead Aquatics (szaküzlet): Green Chromis',MA+'marine/damselfish/green-chromis-'],
 maDiscus:['Maidenhead Aquatics (szaküzlet): Discus',MA+'freshwater/cichlids/discus'],acoDiscus:['Aquarium Co-Op (szaküzlet): Care Guide for Discus Fish','https://www.aquariumcoop.com/blogs/aquarium/discus-care-guide'],acoPh:['Aquarium Co-Op (szaküzlet): The Fish Keeper’s Guide to pH, GH, and KH','https://www.aquariumcoop.com/blogs/aquarium/ph-gh-kh']})}
Object.assign(GSRC,{
 edesvizi:{food:['rspcaFishD','merckFishH'],care:['merckFishH','merckFishR','merckFishD','merckAqEnv','rspcaFishE','rspcaFishH','acoPh'],trip:['rspcaFishE','merckAqEnv']},
 harcoshal:{food:['pmBetta','rspcaFishD'],care:['pmBetta','merckFishH','merckFishD','merckAqEnv','rspcaFishE','rspcaFishH','acoPh'],trip:['rspcaFishE','merckAqEnv']},
 tengeri:{food:['pmClown','merckFishH','rspcaFishD'],care:['merckFishH','merckFishR','merckFishD','merckAqEnv','pmClown','maRegal'],trip:['rspcaFishE','merckAqEnv']}});
/* ---------- útmutatók 4/b kör: gerinctelenek ----------
   Hat faj: madárpók (általános útmutató és öt faj saját adatai), ugrópók, császárskorpió, botsáska (általános, indiai, ausztrál óriás),
   imádkozó sáska, óriás achátcsiga. A fajváltozatok kulcsa a GVAR-ban van (gkey). Minden számadat forrásból van (SRC, GSRC;
   petvia-utmutatok-4b-gerinctelenek.md); ahol a források eltérnek, a szöveg megnevezi az eltérést, és az óvatosabb változatot ajánlja.
   Életszakaszra bontás nincs (a csiga kivételével szakasz sincs): az életkor szerinti etetés a szövegben áll. Szaporítási tanács nincs,
   a petékről csak annyi, hogy mi a teendő a nem kívánt petékkel. Leckék és játék fül nincs. */
Object.assign(GVAR,{'Chilei rózsaszín madárpók':'madarpok:rosea','Mexikói vöröstérdű madárpók':'madarpok:hamorii','Göndörszőrű madárpók':'madarpok:albo','Fehértérdű madárpók':'madarpok:genic','Brazil fekete madárpók':'madarpok:pulchra','Indiai botsáska':'botsaska:indiai','Ausztrál óriás botsáska':'botsaska:ausztral'});
Object.assign(FLAG,{'madarpok:hamorii':citesFlag('A mexikói vöröstérdű madárpók'),'madarpok:albo':citesFlag('A göndörszőrű madárpók')});
const IV_ARR=['Megérkezés','A terráriumot még az állat érkezése előtt rendezd be, és ellenőrizd a hőmérsékletet és a páratartalmat.'];
const ivFood=(base,freqAll,extra)=>({h:'Az étrend alapja',base,freqAll,sw:false,bad:[],extra});
const ivCare=(g,i,p)=>({g:{all:g},i,p});
const TR_IV=(papers,box)=>[['Állatorvoshoz',box||'Jól szellőző, biztosan zárható, kis műanyag dobozban vidd, papírtörlővel kibélelve, hogy ne csúszkáljon benne.'],
  ['Hőmérséklet','A meleg és a hideg is megterheli: tedd a dobozt hűtőtáskába vagy hőszigetelt táskába, így a hőmérséklet stabil marad. Soha ne hagyd az autóban.'],
  ['Ha elutazol','A terráriumot ne vidd magaddal: a legjobb, ha megbízható ismerős gondozza otthon. Hagyd meg neki írásban az etetés, az itatás és a permetezés rendjét.'],
  ...(papers?[papers]:[]),TR_NOPASS('Gerinctelen állatra')];

/* --- madárpók: közös szövegek, fajonként saját adatokkal (MP) --- */
const MP={
 rosea:{about:'Chile, Bolívia és Argentína félszáraz vidékeiről származik. A lábfesztávja kb. 15 cm. A nőstény akár 20 évig, a hím kb. 5 évig él. Az egyik legnyugodtabb madárpók, de figyelmeztetés nélkül védekezővé válhat; csalánszőrt ritkán szór.',
  temp:'Ennek a fajnak a tartási útmutató 20–23 °C-os szobahőmérsékletet ír.',hum:'Ennél a fajnál a kereskedői forrás 40–55%-ot ír: száraz vidékről származik.',sub:'Jól szikkadó, inkább száraz aljzat kell neki: a túl nedves aljzatot kerüld. A fiatal pók aljzata legyen enyhén nyirkos.',
  fast:' A chilei rózsaszín madárpók hónapokig is koplalhat egészségesen: ennél a fajnál ez önmagában nem ok az aggodalomra.',T:{cool:[20,30],hum:[40,65]},src:['ivTtcRosea','ivDubRosea']},
 hamorii:{about:'Mexikó nyugati partvidékéről származik. A lábfesztávja kb. 14 cm (egy másik forrás 14–16,5 cm-t ír). Lassan nő. A nőstény akár 25–30 évig, a hím kb. 10 évig él. Nyugodt, fiatalon ijedősebb; megriadva csalánszőrt rúg, amely irritálja a bőrt.',
  temp:'Ennek a fajnak a tartási útmutató 21–25 °C-ot ír (a kereskedői forrás 21–27 °C-ot).',hum:'Ennél a fajnál a kereskedői forrás 40–60%-ot ír.',sub:'Az aljzata jórészt száraz legyen, egy része enyhén nyirkos. A fiatal pók aljzata legyen enyhén nyirkos.',
  fast:'',T:{cool:[20,30],hum:[40,65]},src:['ivTtcHam','ivDubHam'],cites:['ivTlilWiki','ivCec']},
 albo:{about:'Honduras, Nicaragua és Costa Rica esőerdeiből származik. A teste kb. 8 cm, a lábfesztávja kb. 17 cm. Lassan nő. A nőstény akár 25 évig, a hím kb. 5 évig él. Kifejletten nyugodt és strapabíró; fiatalon ijedős, és mélyre ássa magát. Megzavarva csalánszőrt szór.',
  temp:'Ennek a fajnak a tartási útmutató 20–24 °C-ot ír (a kereskedői forrás 26–29 °C-ot).',hum:'Ennél a fajnál a kereskedői forrás 65–85%-ot ír: esőerdei faj.',sub:'Az aljzat alsó rétege legyen nyirkos, a teteje száraz.',
  fast:'',T:{cool:[20,30],hum:[60,85]},src:['ivTtcAlbo','ivDubAlbo'],cites:['ivTlilWiki']},
 genic:{about:'Észak-Brazília erdeiből származik. Nagy testű faj: a teste kb. 9 cm, a lábfesztávja akár 21 cm. Gyorsan nő. A nőstény akár 20 évig, a hím kb. 4 évig él. Fiatalon ideges; a csalánszőre erősen irritálja a bőrt és a szemet. Nagyon jó étvágyú: a zsákmányra erővel ráveti magát.',
  temp:'Ennek a fajnak a tartási útmutató 20–24 °C-ot ír.',hum:'',sub:'Az aljzat alsó rétege legyen nyirkos, a teteje két öntözés között száradjon ki.',
  fast:'',T:{cool:[20,30]},src:['ivTtcGen']},
 pulchra:{about:'Brazíliából származik. A lábfesztávja 15–18 cm. A nőstény akár 20–30 évig él; a hím az ivarérés után jellemzően egy évnél nem él tovább. Nyugodt természetű, csalánszőrt ritkán szór. Nehéz testű: már kis eséstől is megrepedhet a potroha.',
  temp:'Ennek a fajnak a tartási útmutató 20–23 °C-os szobahőmérsékletet ír.',hum:'',sub:'A kifejlett pók aljzata jórészt száraz legyen, időnként egy sarkát nedvesítsd meg; a fiatalé legyen enyhén nyirkos.',
  fast:' A brazil fekete madárpók vedlés előtt hosszabb ideig is koplalhat.',T:{cool:[20,30]},src:['ivTtcPul']}};
const mpFood=v=>ivFood(['Húsevő: élő, tenyésztett rovarokat eszik: tücsköt, sáskát, csótányt, legyet, viaszmoly-lárvát; a fiatal pók muslicát. Változatosan, kis adagokban etesd.',
  'Lisztkukacot az állatorvosi forrás nem ajánl (kevés a tápértéke, és beássa magát az aljzatba). Húst és újszülött egeret ne adj: a forrás szerint elhízáshoz és más egészségi bajhoz vezet.',
  'A fiatal póknak a saját méretének kétharmadánál nagyobb zsákmányt leölve add.',
  'A meg nem evett zsákmányt vedd ki: az állatorvosi forrás szerint percek múlva, a tartási útmutató szerint legkésőbb 24 óra után. Az éhes rovar megsebezheti a pókot, ezért egyszerre ne tegyél be sokat.',
  'Figyeld a potrohát: ha keskenyebb a fejtor legszélesebb részénél, etesd gyakrabban; ha szélesebb, ritkábban, mert az elhízás is árt.'],
 'A fiatal, néhány centis pókot hetente kétszer etesd; a növendéket 7–10 naponta 2–3 kisebb tücsökkel; a kifejlettet 2–3 hetente 4–5 nagy tücsökkel vagy egy nagy csótánnyal. (Az állatorvosi forrás hetente néhány etetést ír.)',
 'Vedlés előtt napokig, hetekig nem eszik: ez természetes. Vedlés után várj az etetéssel, amíg a méregkarmai megfeketednek: fiatal póknál 1–2, növendéknél 3–7, kifejlettnél 5–10 napot.'+(v?v.fast:''));
const mpCare=v=>ivCare([...(v?[['A fajról',v.about]]:[]),
  ['Megérkezés',IV_ARR[1]+' Csendes, félhomályos helyre tedd, erős fénytől és közvetlen naptól távol.'],
  ['Egyedül tartsd','Minden madárpókot külön terráriumban kell tartani: megeszik egymást.'],
  ['Kézbevétel','A lehető legkevesebbet vedd kézbe: a pók és a gazda is megsérülhet. Ha muszáj, előtte alaposan moss kezet (a kézen maradt nikotin vagy más vegyszer megmérgezheti), és alacsonyan, puha felület fölött tartsd: már egy kis esés is végzetes lehet.'],
  ['Csalánszőr és marás','Sok faj a potrohán lévő csalánszőröket szórja védekezésül: ezek irritálják a bőrt és a szemet, egyeseknél erős reakciót váltanak ki. Kesztyű és szemvédő viselése ajánlott. Minden madárpók fájdalmasan marhat, a nyugodt fajok is.'],
  ['Vedlés','Vedlés előtt nem eszik, és fakóbb lesz; vedléskor a hátán fekszik mozdulatlanul, ami 15 perctől egy teljes napig tarthat. Ne mozgasd, ne fordítsd meg, és ne legyen bent eleségállat. A levetett bőr természetes. Friss vize legyen.'],
  ...(v?[]:[['Élettartam','Az állatorvosi forrás szerint a hím akár 10, a nőstény 30 évnél is tovább élhet. A hímek az ivarérés után jellemzően már csak rövid ideig élnek.']]),
  ['Állatorvos','Pókokhoz értő (egzotikus) állatorvost keress. Vidd el, ha a vedlése elakad, vagy ha étvágytalan, és fehér váladék látszik a szájszervei körül: ez szájüregi fonálférgesség jele lehet.']],
 ['Búvóhely: fél parafakéreg-cső vagy oldalára fordított fél virágcserép.','Minimum–maximum hőmérő és páramérő a terráriumban.','A terrárium külsejét a búvóhely felől takard le, hogy a póknak nyugta legyen.'],
 [['Nem eszik','Vedlés előtt a koplalás természetes, és egyes fajok egészségesen is sokáig kihagyják az evést. Friss vize mindig legyen. Ha fehér váladék látszik a szájszervei körül, vidd állatorvoshoz.'],
  ['A hátán fekszik','Ez a vedlés testhelyzete, nem betegség: ne nyúlj hozzá, és ne fordítsd meg. 15 perctől egy napig tarthat.'],
  ['Elakadt a vedlése','Vedlési gonddal fordulj pókokhoz értő állatorvoshoz.'],
  ['Kopasz a potroha','A csalánszőrök kiszórása okozza, ami stressz jele lehet. Nézd át, mi zavarhatja: erős fény, gyakori bolygatás, kézbevétel.'],
  ['Leesett','A nehéz testű, talajlakó pók potroha már kis eséstől is megrepedhet. Mielőbb keress pókokhoz értő állatorvost, és a terráriumban csökkentsd az esésmagasságot (több aljzat, alacsonyabb terrárium).'],
  ['Csalánszőr került a bőrödre vagy a szemedbe','A csalánszőr irritációt okoz, egyeseknél erős reakciót. Ha a szemedbe került, vagy erős a reakció, fordulj orvoshoz.'],
  ['Atka a terráriumban','A faforgács és a kéregdarabos aljzat atkát hozhat: cseréld kókuszrostra vagy műtrágyamentes virágföldre.']]);
const mpHome=v=>[['Terrárium','A talajlakó madárpóknak fekvő, inkább széles, mint magas terrárium kell: az alapterülete legalább a lábfesztáv háromszorosa legyen (kifejlettnél inkább négy-ötszöröse). Ne legyen magas: ha felmászik és leesik, megsérülhet. Üvegből vagy műanyagból legyen, szökésbiztos, szorosan záró tetővel; a hálós tetőbe beakadhat a lába.',AM_TERR],
  ['Aljzat','Kókuszrost vagy műtrágyamentes virágföld, a terrárium feléig–kétharmadáig töltve: így áshat, és kisebb az esésmagasság. Homok, kavics, faforgács és kéregdarab ne legyen benne.'+(v?' '+v.sub:''),AM_TECH],
  ['Búvóhely','Fél parafakéreg-cső vagy oldalára fordított fél virágcserép. Kő és kaktusz ne legyen a terráriumban: sérülést okozhat.'],
  ['Hőmérséklet','Fűtött szobában többnyire nem kell külön fűtés: az állatorvosi forrás inkább meleg szobát ajánl, mint fűtőlapot vagy lámpát, mert azok kiszárítják a pókot. A madárpókokra sokat idézett tartomány 23–30 °C (egy másik állatorvosi forrás 21–29 °C-ot ír).'+(v?' '+v.temp:'')+' Kerüld a nagy ingadozást.'],
  ['Páratartalom','Az állatorvosi forrás szerint a legtöbb fajnak 60–65% körüli, állandó páratartalom való'+(v?'.':', a párás vidékről származóknak 75%.')+(v&&v.hum?' '+v.hum:'')+' Ha permetezel, az aljzatot permetezd, a pókot soha.'],
  ['Fény','UV-fény és hőlámpa nem kell: elég a szoba fénye. Erős fénytől tartsd távol.'],
  ['Víz','Sekély vizestál legyen bent, mert a mélyben megfulladhat; vizes vattát vagy szivacsot ne tegyél bele, mert baktérium telepszik meg rajta. Az állatorvosi források szerint naponta, illetve legalább hetente kétszer cseréld a vizet.']];
const MP_SRC=['ivRvcTar','ivIlTar'];
Object.assign(FOOD,{madarpok:mpFood()});Object.assign(CARE,{madarpok:mpCare()});Object.assign(HOME,{madarpok:mpHome()});Object.assign(TRIP,{madarpok:TR_IV()});
Object.assign(GSRC,{madarpok:{food:[...MP_SRC,'ivTtcRosea','ivThMolt'],care:[...MP_SRC,'ivTtcRosea','ivThMolt']}});
Object.keys(MP).forEach(k=>{const v=MP[k],id='madarpok:'+k;FOOD[id]=mpFood(v);CARE[id]=mpCare(v);HOME[id]=mpHome(v);TRIP[id]=TR_IV(v.cites&&TT_CITES);
  GSRC[id]={food:[...MP_SRC,...v.src,'ivThMolt'],care:[...MP_SRC,...v.src,'ivThMolt',...(v.cites||[])],...(v.cites?{trip:v.cites}:{})}});

/* --- botsáska: közös szövegek, fajonként saját adatokkal (BS) --- */
const BS={
 indiai:{plants:'Az indiai botsáska a szedren kívül a fagyalt és a borostyánt is megeszi, emellett a rózsát, a galagonyát, a tölgyet és a mogyorót.',
  life:['Méret és élettartam','Kifejletten 7–10 cm hosszú, szárnyatlan. A teljes élettartama kb. egy év. Éjszaka aktív.'],
  eggs:' Az indiai botsáska nősténye párzás nélkül is életképes petét rak, élete során több százat; szobahőmérsékleten 10–12 hét alatt kelnek ki. Több országban a szabadba került petékből lett kártevő.',
  cage:' Kifejlett indiai botsáskának legalább 20 × 20 × 30 cm-es terrárium kell, több állatnak nagyobb.',
  temp:'17–25 °C: szobahőmérsékleten jól megvan, fűtés nem kell. Nyáron ne melegedjen túl, és közvetlen nap ne érje.',
  hum:'A páratartalomra nem érzékeny, nyitott ketrecben is megvan. Esténként enyhén permetezd meg a terráriumot: ebből iszik.',
  extra:[],idea:[],T:{cool:[17,25]},src:['ivDubInd','ivUcStick']},
 ausztral:{plants:'Az ausztrál óriás botsáska szedret, málnát, tölgyet, rózsát, mogyorót, galagonyát és eukaliptuszt eszik.',
  life:['Méret és élettartam','A nőstény 12–15 cm-es, testes, tüskés, a szárnya csökevényes; a hím 9–13 cm-es, karcsú, hosszú szárnyú, és repül. Kb. egy évig él: melegebben rövidebb, hűvösebben hosszabb ideig. Éjszaka aktív.'],
  eggs:' Az ausztrál óriás botsáska nősténye hím nélkül is rakhat életképes petét. A megtermékenyített peték 4–6, a hím nélkül rakottak 6–12 hónap alatt kelnek ki.',
  cage:' Kifejlett nősténynek legalább 30 × 30 × 45 cm-es terrárium kell. Az oldala legyen érdes vagy hálós: a nehéz nőstény a sima üvegen nem tud megkapaszkodni.',
  temp:'20–30 °C (a kereskedői forrás 21–27 °C-ot ír); éjszaka hűvösebb lehet. A szobahőmérséklet többnyire elég. Ha lámpával fűtesz, a rovar ne érhesse el, mert megég; éjszakára kapcsold ki.',
  hum:'A kereskedői forrás 60–80%-ot ír; a fiatal állatoknak kb. 60% kell a könnyebb vedléshez. Szinte naponta permetezd meg enyhén a leveleket: ebből iszik. A jó szellőzés létfontosságú: a pangó, párás levegő gyakori halálok.',
  extra:[['Védekezés','Fenyegetve a potrohát a háta fölé hajlítja, mint a skorpió: ez megtévesztés. A szakegyesületek szerint a faj csíphet, ha nem szokta a kézbevételt, és védekező váladékot is kibocsáthat: gyerek csak felnőtt mellett vegye kézbe.']],
  idea:['Páramérő a terráriumban.'],T:{cool:[20,30],hum:[60,80]},src:['ivPsg9','ivKiPrick','ivDubPrick']}};
const bsFood=v=>ivFood(['Növényevő: friss leveleket eszik. A megmosott szedret szinte minden faj megeszi; sok faj a rózsát, a galagonyát és a tölgyet is.'+(v?' '+v.plants:''),
  'Mindig legyen bent friss, leveles ág, vízbe állítva: így napokig friss marad. Az edény száját fedd le, hogy a rovar ne essen a vízbe.',
  'Csak vegyszermentes növényt adj: kertészetből vagy virágboltból származó levelet ne, és forgalmas út mellől se szedj. Etetés előtt mosd meg.',
  'Esténként permetezd meg a leveleket: a cseppekből iszik.'],
 'Folyamatosan legyen előtte friss levél; a hervadt, kiszáradt ágat cseréld le.',
 v?'A szederből az idősebb leveleket add. Télen a szeder többnyire zöld marad; a tölgylevél lefagyasztva is eltartható.':'A tápnövény fajonként eltér: add meg a profilban a botsáska faját, vagy nézz utána a saját fajodnak.');
const bsCare=v=>ivCare([...(v?[v.life]:[]),IV_ARR,
  ['Társak','Több példány együtt tartható, ha elég a hely: a zsúfoltság vedléskor lábvesztéshez vezet.'],
  ['Vedlés','Vedléskor fejjel lefelé lóg, ezért kell a magas terrárium, fölül szabad térrel. Ilyenkor ne zavard. Az elvesztett láb csak a következő vedléskor nő vissza; a kifejlett állaté már nem.'],
  ['Kézbevétel','Ne a lábánál fogd, és ne húzd le az ágról, mert elveszítheti a lábát: tedd a tenyered az első lábai elé, és hátulról finoman tereld rá. A kicsiket ecsettel mozgasd. Megriadva megmerevedhet és leeshet. Utána moss kezet.'],
  ...(v?v.extra:[]),
  ['Peték','A nőstény kb. nyolc héttel a kifejlés után petézni kezd. A peték magra vagy ürülékre hasonlítanak, ezért takarításkor könnyen a szemétbe kerülnek.'+(v?v.eggs:'')+' A ketrec almát zacskóba zárva egy hétre tedd a fagyasztóba, csak utána dobd ki. Sem az állatot, sem a petéit ne engedd szabadon.']],
 ['Mászóágak és parafakéreg, különböző szögben rögzítve.','Hőmérő a terrárium közepén.',...(v?v.idea:[])],
 [['Elvesztette a lábát','Zsúfoltság, rossz fogás vagy nehéz vedlés okozhatja. A fiatal állat lába a következő vedléskor visszanő, a kifejletté már nem. Adj több helyet, és ne a lábánál fogd.'],
  ['Vedlés közben leesett','A szakegyesület szerint megmenthető, ha a régi bőrénél, a potroha végénél fogva, fejjel lefelé felakasztod.'],
  ['Penész a terráriumban','Gombás fertőzés gyanújánál takarítsd ki alaposan a terráriumot, és különítsd el az érintett állatokat.'],
  ['Nem eszik','Cseréld frissre a leveleket, és ellenőrizd, hogy a fajának megfelelő, vegyszermentes növényt kap-e: a vegyszerrel kezelt levél árt neki.'],
  ['Vízbe esett','A vízbe állított ág edényét fedd le, és szellőztess, hogy ne csapódjon le a pára: a botsáska a kevés vízbe is belefulladhat.']]);
const bsHome=v=>[['Terrárium','Magas terrárium kell: a magassága legalább a kifejlett állat hosszának háromszorosa legyen (legalább 30 cm), mert vedléskor lelóg. Jól szellőzzön.'+(v?v.cage:''),AM_TERR],
  ['Hőmérséklet',v?v.temp:'Szobahőmérsékleten vagy kicsit melegebben tartsd; a szakegyesület szerint a legtöbb fajnak 25 °C körül a legjobb. Közvetlen napra ne tedd.'],
  ['Páratartalom és permetezés',v?v.hum:'Esténként permetezd meg a terráriumot és a leveleket: a botsáska a cseppekből iszik. A páraigény fajonként eltér.'],
  ['Aljzat','2,5–5 cm nedvességet tartó aljzat (pl. kókuszrost); hetente cseréld, és a terráriumot forró vízzel öblítsd ki.',AM_TECH],
  ['Fény','Külön világítás nem kell, ha a szoba napi kb. 12 órán át világos.']];
const BS_SRC=['ivAesStick','ivPsgStick'];
Object.assign(FOOD,{botsaska:bsFood()});Object.assign(CARE,{botsaska:bsCare()});Object.assign(HOME,{botsaska:bsHome()});Object.assign(TRIP,{botsaska:TR_IV()});
Object.assign(GSRC,{botsaska:{food:[...BS_SRC],care:[...BS_SRC,'ivUcStick','ivDubInd']}});
Object.keys(BS).forEach(k=>{const v=BS[k],id='botsaska:'+k,s=[...new Set([...BS_SRC,...v.src,'ivUcStick','ivDubInd'])];FOOD[id]=bsFood(v);CARE[id]=bsCare(v);HOME[id]=bsHome(v);TRIP[id]=TR_IV();GSRC[id]={food:s,care:s}});

/* --- ugrópók, császárskorpió, imádkozó sáska, óriás achátcsiga --- */
Object.assign(FOOD,{
 ugropok:ivFood(['Húsevő: élő rovarokat eszik. A fiatal póknak röpképtelen muslica való, a nagyobbnak kis tücsök, kis csótány, viaszmoly-lárva.',
   'A zsákmány legyen kisebb a pók testénél: legfeljebb a mérete kétharmada.',
   'A meg nem evett zsákmányt 24 óra után vedd ki. Vadon fogott rovart ne adj.',
   'Figyeld a potrohát: ha keskenyebb a fejtor legszélesebb részénél, etesd gyakrabban; ha szélesebb, ritkábban. Az elhízás megnehezíti a vedlést.'],
  'A fiatal pókot hetente 2–3-szor etesd, a növendéket 3–4 naponta, a kifejlettet hetente 1–2-szer. (A kereskedői forrás 5–7 naponta egy etetést ír.)',
  'Vedlés után várj az etetéssel, amíg újra járkál: fiatalnál ez 1–3 nap, kifejlettnél akár egy hét.'),
 csaszarskorpio:ivFood(['Rovarevő: tücsköt, csótányt, lisztkukacot, sáskát eszik. Egy etetésre 3–4 tücsök vagy hasonló mennyiségű más rovar való.',
   'Az eleségrovart az etetés előtti 48 órában tápláld fel jó minőségű eleséggel.',
   'Este etesd, mert éjszaka aktív; a meg nem evett zsákmányt másnap reggel vedd ki.',
   'Vedlés idején ne etesd: ilyenkor puha a páncélja, és sérülékeny.'],
  'A források eltérnek: az állatorvosi rendelő a fiatalt naponta (kisebb zsákmánnyal), a kifejlettet kétnaponta eteti; a kereskedői útmutató hetente egy etetést ír. Ha nagyon jóllakott, és nehezen mozog, tarts 5–7 nap szünetet.',
  'Friss vize mindig legyen, sekély tálban.'),
 imadkozosaska:ivFood(['Csak élő rovart eszik. A fiatal sáskának muslica vagy más apró rovar való, annyi, amennyit megeszik; a nagyobbnak légy, tücsök, sáska, csótány.',
   'A meg nem evett tücsköt, sáskát, csótányt vedd ki: megrághatják a lábát vagy a szárnyát.',
   'A gyorsan mozgó zsákmányt (pl. a legyet) könnyebben elkapja. Ha nem látod enni, kínáld csipesszel.',
   'A kifejlett nőstény többet eszik, mint a hím.'],
  '1–4 naponta etesd, a faj, a méret és a kondíció szerint; egyes fajoknak a napi etetés árt.',
  'Vizet a permetezett cseppekből iszik: külön itató nem kell.'),
 achatcsiga:ivFood(['Növényevő: leveles zöldeket (saláta, spenót, káposzta, vízitorma, zsázsa, pitypang, fű), zöldséget és gyümölcsöt (uborka, cukkini, alma, banán, dinnye, szőlő) eszik.',
   'Mindent alaposan moss meg, hogy ne maradjon rajta vegyszer, és aprítsd fel; sekély tálban vagy az aljzatra téve kínáld.',
   'A maradékot 24 óra után vedd ki, a penészes ételt azonnal.',
   'Kalcium mindig legyen előtte a háza épüléséhez: szépiacsont, természetes kréta, tört tojáshéj vagy az ételre szórt kalciumpor.'],
  'Naponta adj friss ételt: a 24 óránál régebbi maradékot ki kell venni.',
  'A rovarász egyesület szerint az étrend része lehet fehérje is (csigáknak szánt fehérjekeverék).')});
Object.assign(CARE,{
 ugropok:ivCare([['Megérkezés',IV_ARR[1]+' Világos helyre tedd, de ne közvetlen napra: napi 10–12 óra fényre van szüksége.'],
   ['Egyedül tartsd','Magányos állat: együtt tartva megtámadják, megeszik egymást.'],
   ['Kézbevétel','Türelemmel, óvatosan kézre engedhető, de soha ne erőltesd. Kiszámíthatatlanul ugrik. Ritkán mar, főleg ha megijed.'],
   ['Vedlés','Vedlés előtt szövedékből „függőágyat” sző, és abban marad: fiatalon egy napnál rövidebb ideig, később egy-két napig. Ne érj hozzá, ne zavard, és tartsd fenn a páratartalmat. A kifejlett pók már nem vedlik.'],
   ['Méret és élettartam','A teste 1,2–2,3 cm; a nőstény a nagyobb. Rövid életű: a források 1–3 évet írnak, a nőstény él tovább.'],
   ['Állatorvos','Az ugrópókok állatorvosi ellátása korlátozott, de egyes egzotikus állatorvosok pókokat is ellátnak: érdemes előre megkérdezni.']],
  ['Függőleges ágak, parafakéreg, mű- vagy élő növény a mászáshoz.','Ne zsúfold tele: az ugráshoz szabad tér kell.','Hő- és páramérő a terráriumban.'],
  [['Beragadt a vedlése','A forrás szerint ilyenkor a páratartalmat kell emelni. A vedlő pókot ne érintsd meg.'],
   ['Nem vadászik, bizonytalanul mozog','Kiszáradás jele lehet: permetezz a terrárium falára, hogy ihasson a cseppekből, és ellenőrizd a páratartalmat.'],
   ['Rángatózik, koordinálatlanul mozog, nem eszik','Az ugrópókoknál leírt mozgászavar (DKS) jele lehet: a forrás szerint az oka nem ismert, kezelése nincs, és gyakran végzetes.'],
   ['Apró élősködők a pókon','Atkák lehetnek; a jelük a nyugtalan, ingerült pók. Kérj tanácsot pókokhoz értő állatorvostól.'],
   ['Nem eszik','Vedlés körül természetes. Ha a potroha telt, várj az etetéssel.']]),
 csaszarskorpio:ivCare([IV_ARR,
   ['Társak','A források eltérnek: a szakegyesület szerint hasonló méretű példányok elég hely és több búvóhely mellett együtt tarthatók (a folyton támadót ki kell venni, nagyot kicsivel nem szabad összetenni); a kereskedői útmutató a kannibalizmus veszélye miatt nem ajánlja. Ha most kezded, tartsd egyedül.'],
   ['Kézbevétel','Nem szelídíthető, és a források nem ajánlják a kézbevételét. Inkább az ollójával csíp, mint szúr, de a csípése is fájdalmas, és felsértheti a bőrt.'],
   ['Szúrás','A mérge enyhe: egészséges felnőttre nem veszélyes, a fájdalom a méhcsípéséhez hasonló. Gyerekre, idősre, allergiásra és legyengült immunrendszerűre veszélyes lehet: ilyenkor, vagy erős reakció esetén fordulj orvoshoz.'],
   ['Vedlés','Vedléskor puha a páncélja, és sérülékeny: ne zavard, és ne etesd.'],
   ['Méret és élettartam','15–18 cm-re nő, ritkán 20 cm-re. Jó tartás mellett akár 8 évig él. Éjszaka aktív.'],
   ['Állatorvos','Az állatorvosi rendelő évente ellenőrzést ajánl. Vidd egzotikus állatorvoshoz, ha étvágytalan, levert, fogy, megváltozik a színe, vagy megsérült a páncélja.']],
  ['Legalább két búvóhely: parafakéreg, cső vagy lapos kő.','Ágak és kéreg mászáshoz.','Éjszakai megfigyeléshez gyenge, éjszakai (vörös) fény.','Hő- és páramérő a terráriumban.'],
  [['Megsérült a páncélja','Sürgős eset: a sérülésen át gyorsan kiszárad. Azonnal vidd egzotikus állatorvoshoz.'],
   ['Nem eszik','Vedlés idején és nagy evés után természetes. Ha tartósan étvágytalan, levert vagy fogy, vidd állatorvoshoz.'],
   ['Levert, vagy magasra tartott ollóval folyton járkál','A szakegyesület szerint az ilyen állat ritkán egészséges. Ellenőrizd a hőmérsékletet és a páratartalmat, és kérj tanácsot egzotikus állatorvostól.'],
   ['Rovarirtó érte','A rovarirtó szer megmérgezi: fordulj azonnal állatorvoshoz.'],
   ['Penész vagy szag a terráriumban','Takarítsd ki soron kívül: a forrás havonta ír alapos takarítást, penész vagy szag esetén hamarabb.']]),
 imadkozosaska:ivCare([IV_ARR,
   ['Egyedül tartsd','A legtöbb faj megeszi a társát, főleg ha az egyik nagyobb. A kis nimfák csak a második–harmadik vedlésig tarthatók együtt, bő hely, sok búvóhely és bőséges eleség mellett.'],
   ['Vedlés','Vedléskor egy ágról lóg le, ezért kell a magas terrárium. A pára ilyenkor a legfontosabb: túl száraz levegőn nehezen vedlik, és a lábát veszítheti. Az elvesztett láb csak a következő vedléskor nő vissza; a kifejlett (szárnyas) sáskáé már nem.'],
   ['Méret és élettartam','A források szerint kb. 12–18 hónapig él. A rovarász egyesület által kezdőknek ajánlott nyugat-afrikai faj (Sphodromantis viridis) kb. 8 cm-re nő.']],
  ['Ágak, vesszők, műnövény a mászáshoz és a függeszkedéshez: ragasztótól és rovarirtótól mentesek legyenek.','Szellőző tető: minél több a szellőzőnyílás, annál gyakrabban kell permetezni.'],
  [['Nehezen vedlik','A túl száraz levegő okozza: permetezz rendszeresen, főleg vedlés idején. A fiatal sáska elvesztett lába a következő vedléskor visszanő.'],
   ['Megrágta az eleségállat','A bent hagyott tücsök, sáska vagy csótány megrághatja a lábát, a szárnyát: a maradékot mindig vedd ki.'],
   ['Nem eszik','Sokáig bírja evés nélkül. Kínálj neki gyorsan mozgó zsákmányt (legyet), vagy add csipesszel.'],
   ['A kis nimfa vízcseppbe ragadt','Finoman permetezz: a nagy cseppekbe a kicsik beleragadhatnak, és megfulladhatnak.']]),
 achatcsiga:ivCare([['Megérkezés',IV_ARR[1]+' Közvetlen naptól, fűtőtesttől és huzattól távol legyen a helye.'],
   ['Társak','Egyedül és csoportban is tartható. Hímnős: két hasonló méretű csiga nagy eséllyel szaporodik, és egyetlen csiga is rakhat petét.'],
   ['Peték','2–3 havonta rakhat petecsomót. A nem kívánt petéket 48 órára tedd a fagyasztóba, csak utána dobd ki. Sem a csigát, sem a petéit ne engedd szabadon: a faj a világ sok táján kártevő, több mint 500-féle növényt megeszik.'],
   ['Kézbevétel','A házánál fogva, óvatosan emeld fel, lehetőleg amikor az aljzaton van, nem az üvegre tapadva. A fiatal csiga háza nagyon törékeny: a legbiztosabb, ha egy levélre csalogatod, és azzal együtt viszed. Vegyszeres kézzel ne nyúlj hozzá: a vegyszer a bőrén át felszívódik.'],
   ['Higiénia','Szalmonellát hordozhat: fogás és takarítás után moss kezet.'],
   ['Méret és élettartam','Akár 20 cm-re nő. Az állatorvosi forrás szerint átlagosan 5–7 évig él, jó körülmények között akár 10 évig. Éjszaka aktív.'],
   ['Állatorvos','Mutasd meg egzotikus állatorvosnak, ha kis fehér foltok jelennek meg a bőrén, vagy megsérül a háza.']],
  ['Nagy kéregdarab búvóhelynek (ha magad gyűjtöd, előtte áztasd be egy éjszakára).','Avar és moha az aljzatra: segít nyirkosan tartani.','Minimum–maximum hőmérő és páramérő.','Árnyékos rész a tartályban: az erős fényt kerüli.'],
  [['Visszahúzódott, lezárta a házát','Túl hideg, túl meleg vagy rossz körülmények között hártyával lezárja a háza száját, és nyugalmi állapotba vonul: ez hónapokig tarthat, és bele is pusztulhat. Állítsd be a hőmérsékletet és a páratartalmat: ha rendben vannak, újra aktív lesz.'],
   ['Sokat van a házában','Kiszáradás jele lehet: ellenőrizd a páratartalmat, permetezz, és legyen sekély vize. A túlmelegedés és a tűző nap is kiszárítja.'],
   ['Eltört vagy sérült a háza','A törött ház és a kalciumhiány a forrás szerint gyakori baj. Mutasd meg egzotikus állatorvosnak, és mindig legyen előtte kalciumforrás. A fiatalok háza különösen törékeny.'],
   ['Fehér foltok a bőrén','A forrás szerint állatorvosi kezelést igényelhet: mutasd meg egzotikus állatorvosnak.'],
   ['Vegyszer érte','A háztartási tisztítószerek, a rovarirtók és a vegyszeres kerti föld mérgezők neki. A tartály közelében ne használj vegyszert, és csak forró vízzel takaríts.']])});
Object.assign(HOME,{
 ugropok:[['Terrárium','Fán lakó pók: kicsi, de álló terrárium kell neki, amely magasabb, mint amilyen széles. A kereskedői forrás legalább 10 × 10 × 18 cm-t ír. Jól szellőzzön: az álló levegő árt neki.',AM_TERR],
  ['Aljzat','2,5–5 cm kókuszrost vagy tőzegmoha (egy másik forrás a terrárium alsó harmadát írja), enyhén nyirkosan, de nem vizesen.',AM_TECH],
  ['Hőmérséklet','A források eltérnek: a tartási útmutató 20–24 °C-os szobahőmérsékletet ír, a kereskedői forrás nappalra 24–29, éjszakára 21–24 °C-ot. Szobahőmérsékleten tartsd, és ne érje tűző nap.'],
  ['Páratartalom','A források 40–70%, illetve 65–75% közötti értéket írnak. A terrárium falát permetezd finoman, a pókot soha.'],
  ['Fény','Napi 10–12 óra fény kell neki: elég a szoba szórt fénye vagy egy időzített lámpa. Közvetlen napra ne tedd.'],
  ['Víz','A fiatal pók a falra permetezett cseppekből iszik. A nagyobbnak tegyél be kis, sekély vizestálat (pl. kupakot apró kavicsokkal), hogy biztonságosan ihasson.']],
 csaszarskorpio:[['Terrárium','Egy példánynak legalább 50 × 25 × 30 cm-es (kb. 37 literes) terrárium kell, biztosan záró tetővel. A szakegyesület 2–3 példánynak 75 × 30 × 30 cm-est ír.',AM_TERR],
  ['Aljzat','Vastag, nyirkos, ásható aljzat kell: kókuszrost, vagy termőföld és tőzeg keveréke. A források 5–10, illetve 13–15 cm-t írnak: a vastagabb jobban tartja a párát, és jobban áshat benne.',AM_TECH],
  ['Hőmérséklet','26–32 °C közötti hőgrádiens kell a terrárium két vége között (a források 26–28, illetve 27–32 °C-ot írnak; 32 °C fölött nincs előnye). A kereskedői útmutató szerint a fűtőlapot az oldalfalra tedd, ne a terrárium aljára, és termosztátról menjen.',AM_TECH],
  ['Páratartalom','A források 60–80, 70–90, illetve 80–90%-ot írnak: az aljzat legyen nyirkos, de ne tocsogjon; szükség szerint permetezz langyos vízzel.'],
  ['Fény','UVB-fény nem kell; 12 órás nappal–éjszaka ritmus legyen.'],
  ['Víz','Sekély vizestál, amelybe nem fulladhat bele; naponta cseréld.'],
  ['Tisztítás','A maradék eleséget másnap reggel vedd ki; a terráriumot havonta takarítsd ki alaposan, penész vagy szag esetén hamarabb.']],
 imadkozosaska:[['Terrárium','Magas terrárium kell: a függeszkedő ág tetejétől a padlóig legalább a testhossz négyszerese legyen (egy másik forrás legalább háromszoros magasságot és kétszeres szélességet ír). Ahogy nő, költöztesd nagyobba. Szellőző teteje legyen.',AM_TERR],
  ['Hőmérséklet','20–25 °C, minél állandóbban; ha kell, termosztátról működő fűtőlappal. Az igény fajonként eltér: nézz utána a saját fajodnak.',AM_TECH],
  ['Páratartalom és permetezés','Naponta egyszer permetezd meg tiszta vízzel (egyes fajoknál ritkábban is elég): ebből iszik, és ez adja a párát is.'],
  ['Aljzat','Nedvességet tartó, nem penészedő aljzat: papírtörlő, vermikulit vagy virágföld.'],
  ['Tisztítás','A félig megevett zsákmányt vedd ki. Csak forró vízzel takaríts, tisztítószer nélkül: az árt a sáskának.']],
 achatcsiga:[['Tartály','Jól szellőző, biztosan záródó üveg- vagy műanyag tartály. Két csigának legalább 60 × 45 × 40 cm kell, többnek nagyobb. Fából ne legyen: megrágja, és a szálka megsebzi.',AM_TERR],
  ['Aljzat','Legalább 4–6 cm vastag tőzegpótló vagy tőzegmentes virágföld, nyirkosan, de nem tocsogósan. Kerti földet ne használj: vegyszer és kő lehet benne.',AM_TECH],
  ['Hőmérséklet','21–23 °C az ideális (a rovarász egyesület 20–25 °C-ot ír); 18 °C alá ne hűljön, és 29 °C fölé ne melegedjen. Ha a szoba hűvösebb, tegyél termosztátos fűtőlapot a tartály fele alá.',AM_TECH],
  ['Páratartalom','75–90% (a rovarász egyesület 70–80%-ot ír): permetezz naponta vagy kétnaponta langyos vízzel.'],
  ['Fény','Külön világítás nem kell; közvetlen nap ne érje.'],
  ['Víz','Nagyon sekély vizestál, legfeljebb 5 mm mély vízzel, mert a mélyebbe belefulladhat; naponta cseréld.'],
  ['Tisztítás','A falakat rendszeresen mosd le. Az aljzatot az állatorvosi forrás hetente cseréli; a rovarász egyesület szerint egyszerre legfeljebb a negyedét. Csak forró vízzel takaríts, tisztítószer nélkül.']]});
Object.assign(TRIP,{ugropok:TR_IV(),csaszarskorpio:TR_IV(TT_CITES),imadkozosaska:TR_IV(),
 achatcsiga:TR_IV(null,'Erős, jól szellőző fedelű műanyag dobozban vidd, nyirkos, tiszta papírtörlővel kibélelve, hogy ne száradjon ki.')});
{const TC='https://www.thetarantulacollective.com/caresheets/',DU='https://dubiaroaches.com/blogs/invert-care/',RVC='https://rvc.ac.uk/Media/Default/Beaumont%20Sainsbury%20Animal%20Hospital/EXOTICS/Animal%20Care%20Factsheets/',AES='https://www.amentsoc.org/insects/caresheets/',PSG='https://phasmidstudygroup.org/';
 Object.assign(SRC,{
 ivRvcTar:['Royal Veterinary College (Beaumont Sainsbury Animal Hospital): Tarantula care',RVC+'Tarantula%20care%202024%20jh.pdf'],
 ivIlTar:['University of Illinois College of Veterinary Medicine: Tarantulas May Live 10 to 30 Years','https://vetmed.illinois.edu/?p=5428'],
 ivThMolt:['Tarantula Heaven: How To Care For Your Tarantula After A Molt (hobbi szakoldal)','https://tarantulaheaven.com/how-to-care-for-your-tarantula-after-a-molt'],
 ivTtcRosea:['The Tarantula Collective: Chilean Rose Hair (hobbi szakoldal)',TC+'grammostola-rosea'],ivTtcHam:['The Tarantula Collective: Mexican Red Knee Tarantula (hobbi szakoldal)',TC+'brachypelma-hamorii'],
 ivTtcAlbo:['The Tarantula Collective: Curly Hair Tarantula (hobbi szakoldal)',TC+'tliltocatl-albopilosus'],ivTtcGen:['The Tarantula Collective: Brazilian White Knee Tarantula (hobbi szakoldal)',TC+'acanthoscurria-geniculata'],
 ivTtcPul:['The Tarantula Collective: Brazilian Black Tarantula (hobbi szakoldal)',TC+'grammostola-pulchra'],
 ivDubRosea:['Dubia.com: Chilean Rosehair Tarantula Care Sheet (kereskedő)',DU+'chilean-rosehair-tarantula-care-sheet'],ivDubHam:['Dubia.com: Mexican Red Knee Tarantula Care Sheet (kereskedő)',DU+'mexican-red-knee-tarantula-care-sheet'],
 ivDubAlbo:['Dubia.com: Curly Hair Tarantula Care Sheet (kereskedő)',DU+'curly-hair-tarantula-care-sheet'],
 ivTlilWiki:['Wikipedia: Tliltocatl epicureanus (a Brachypelma és a Tliltocatl nem CITES-besorolása)','https://en.wikipedia.org/wiki/Tliltocatl_epicureanus'],
 ivCec:['Commission for Environmental Cooperation: Sustainable Trade in Tarantulas','https://www.cec.org/publications/sustainable-trade-in-tarantulas-action-plan-for-north-america/'],
 ivTtcJump:['The Tarantula Collective: Phidippus regius (hobbi szakoldal)','https://thetarantulacollective.com/care-sheets-2/phidippus-regius'],
 ivPsJump:['PetSmart: Regal Jumping Spider Care Guide (kereskedő)','https://www.petsmart.com/learning-center/reptile-care/regal-jumping-spider-care-guide'],
 ivBtsScorp:['British Tarantula Society: The Emperor Scorpion, Pandinus imperator','https://thebts.co.uk/Pandinus_imperator.htm'],
 ivAzScorp:['azeah.com (egzotikus állatorvosi rendelő): Basic Care – Emperor Scorpion','https://azeah.com/node/402'],
 ivDubScorp:['Dubia.com: Emperor Scorpion Care Sheet (kereskedő)',DU+'emperor-scorpion-care-sheet'],ivPandWiki:['Wikipedia: Pandinus (CITES-besorolás, méreg)','https://en.wikipedia.org/wiki/Pandinus'],
 ivAesStick:['Amateur Entomologists’ Society: Stick Insect caresheet',AES+'stick-insect.html'],ivPsgStick:['Phasmid Study Group: Looking After Stick Insects',PSG+'phasmids/species-care/looking-after-stick-insects'],
 ivPsg9:['Phasmid Study Group: Extatosoma tiaratum (fajlap)',PSG+'phasmid-info/psg-culture-list/species-info?psg_no=9'],ivUcStick:['University of California IPM: Indian Walking Stick','https://ipm.ucanr.edu/home-and-landscape/indian-walking-stick/'],
 ivDubInd:['Dubia.com: Indian Stick Insect Care Sheet (kereskedő)',DU+'indian-stick-insect-care-sheet'],ivDubPrick:['Dubia.com: Giant Prickly Stick Insect Care Sheet (kereskedő)',DU+'giant-prickly-stick-insect-care-sheet'],
 ivKiPrick:['Keeping Insects: Giant Prickly Stick Insect (hobbi szakoldal)','https://www.keepinginsects.com/stick-insect/species/giant-prickly-stick-insect/'],
 ivAesMant:['Amateur Entomologists’ Society: Praying Mantids caresheet',AES+'praying-mantids.html'],ivKiMant:['Keeping Insects: Caring for a mantis (hobbi szakoldal)','https://keepinginsects.com/praying-mantis/care/'],
 ivRvcSnail:['Royal Veterinary College (Beaumont Sainsbury Animal Hospital): Giant African land snail',RVC+'Giant%20african%20land%20snail%202024%20jh.pdf'],
 ivRspcaSnail:['RSPCA: Giant African land snails','https://www.rspca.org.uk/documents/1494939/7712578/Giant+African+land+snails'],
 ivAesSnail:['Amateur Entomologists’ Society: Giant African Land Snails caresheet',AES+'giant-african-land-snails.html'],
 ivAphisSnail:['USDA APHIS: Giant African Snail','https://www.aphis.usda.gov/plant-pests-diseases/mollusks']})}
Object.assign(GSRC,{
 ugropok:{food:['ivTtcJump','ivPsJump'],care:['ivTtcJump','ivPsJump']},
 csaszarskorpio:{food:['ivAzScorp','ivBtsScorp','ivDubScorp'],care:['ivAzScorp','ivBtsScorp','ivDubScorp','ivPandWiki'],trip:['ivPandWiki']},
 imadkozosaska:{food:['ivAesMant','ivKiMant'],care:['ivAesMant','ivKiMant']},
 achatcsiga:{food:['ivRvcSnail','ivRspcaSnail','ivAesSnail'],care:['ivRvcSnail','ivRspcaSnail','ivAesSnail','ivAphisSnail'],trip:['ivRspcaSnail']}});
const CT={guide:'Útmutató',home:'Otthon',les:'Leckék',play:'Játék és mozgás',prob:'Problémák',trip:'Utazás'};
const TOPIC={path:'az életút, a mérföldkövek és az oltások',health:'az egészség, a tünetek és a megelőzés',food:'a táplálkozás és a tápválasztás',care:'a tartás, az otthoni felszerelés, a tanítás, a játék és a mozgás',prod:'a termékek és a felszerelés',vets:'az állatorvosi vizsgálatok és az állatorvos-választás'};
const TOPIC_HU={home:'Általános',hub:'Gondozás',path:'Életút',health:'Egészség',food:'Táplálkozás',care:'Tartás és nevelés',prod:'Termékek',vets:'Állatorvosok',more:'Általános'};
const TOPIC_Q={path:['Milyen oltások és vizsgálatok várhatók a következő évben?','Mire készüljek a következő életszakaszban?'],health:['Milyen jelekre figyeljek ebben a korban?','Milyen vitamin vagy kiegészítő jöhet szóba?'],food:['Milyen tápot válasszak neki?','Hányszor és mennyit etessem?'],care:['Mivel foglaljam le napközben?','Mit tanítsak neki most?'],prod:['Milyen felszerelés kell neki most?','Milyen játékot ajánlasz?'],vets:['Milyen gyakran vigyem állatorvoshoz?','Mit kérdezzek az első vizsgálaton?']};

/* ---------- állapot és mentés ---------- */
const LS='petlife.v1';
const blank=()=>({pets:[],events:[],chat:{},ai:{},settings:{theme:'auto',activePetId:null,city:''},updatedAt:0,owner:null,pend:false});
let S=blank(),tab='home';
/* BIZTONSÁG/KORHATÁR (okt. 24., B változat): az egész app 18 éves kortól használható.
   Egyszeri nyilatkozat az eszközön (külön kulcs, a felhőbe nem kerül, az „adatok törlése” nem törli);
   ha a tárhely nem írható (privát ablak), a nyilatkozat csak erre a munkamenetre szól. */
const AGE_LS='petavira.age18';let ageMem=false;
const adultOk=()=>{if(ageMem)return true;try{return!!localStorage.getItem(AGE_LS)}catch(e){return false}};
const AGE_ACTS=new Set(['age18','privAge','privBack']);/* okt. 26.: a 'tab' kikerült – a kapunál nincs menü */
/* BIZTONSÁG (B1–B2, okt. 24.): a betöltött állapot (helyi tárhely vagy felhő) alakellenőrzése, mielőtt bármi kirajzolódna.
   A bevitelnél már szűrünk, de a tárolt adat kívülről (pl. ellopott munkamenettel a felhőbe írva) is jöhet:
   azonosító csak betű/szám/_/- lehet (HTML-attribútumba kerül), a mért értékek számok, ismeretlen kategória → „egyéb”,
   hibás dátumú vagy gazdátlan bejegyzés kimarad. Nem töröl érvényes adatot; a hibás azonosítót újra cseréli. */
const ID_OK=/^[A-Za-z0-9_-]{1,64}$/,DATE_OK=/^\d{4}-\d{2}-\d{2}$/,NUM_OK=/^-?\d{1,6}([.,]\d{1,4})?$/;
/* D kör (nov. 2., F7): az objektum-kulcsként is használt azonosító nem lehet a JS beépített neve; a dátum valódi naptári nap legyen;
   a mérföldkő-kulcs csak biztonságos formájú lehet; a szövegként tárolt szám ("1,5") számmá alakul */
const ID_BAD=new Set(['__proto__','constructor','prototype','hasOwnProperty','toString','valueOf']);
const idOk=v=>ID_OK.test(String(v))&&!ID_BAD.has(String(v));
const dateOk=v=>{if(!DATE_OK.test(String(v)))return false;const[y,m,d]=String(v).split('-').map(Number),t=new Date(Date.UTC(y,m-1,d));return y>=1900&&y<=2200&&t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d};
const MS_KEY=/^(?!(?:constructor|prototype|hasOwnProperty|toString|valueOf)$)[A-Za-z][A-Za-z0-9_-]{0,39}$/;/* a valódi kulcsok: pl. chip, rabies1, rabiesY, vaccY, molt1; J kör (nov. 9., F7 maradék): a JS beépített nevei nem lehetnek kulcsok */
const EV_NUM=['ft','min','kg','cm','pct','temp','ph','nh3','no2','no3','gh','kh','sg','hot','cool','hum','water'],PET_NUM=['weight','count','tankL','kcal100','uvbM','wcW','males'];
const numFix=(o,ks)=>ks.forEach(k=>{const v=o[k];if(v==null||v==='')return;if(typeof v==='number'?!Number.isFinite(v):!(typeof v==='string'&&NUM_OK.test(v)))delete o[k];else if(typeof v==='string')o[k]=Number(v.replace(',','.'))});
const isObj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
/* okt. 29.: a betöltéskor (fixState) használt állandók ITT, a fixState előtt – később definiálva az induláskori betöltés hibára futott (TDZ), és az app üresen indult */
const REM_MAX=20,REM_LOG=50,REM_EV={once:'Egyszer',d:'naponta',w:'hetente',m:'havonta'},REM_N={d:10,w:4,m:6};   /* v105 (tesztelői ötlet): 4 hetente is választható */
const COST_CAT={food:'Táp és eleség',vet:'Állatorvos',med:'Gyógyszer és kiegészítő',gear:'Felszerelés',groom:'Ápolás',board:'Panzió és utazás',ins:'Biztosítás',other:'Egyéb'};
const COST_MAX=5000000;
const WALK_MAX=600,WALK_Q=[15,30,45,60];
/* v99: azonosítók formátuma (a fixState is használja, ezért itt elöl) */
/* v103 (tesztelői javaslat): own = saját azonosítókód (pl. ZG260512/07), betű, szám, / és - */
const ID_RE={own:/^[A-Za-z0-9][A-Za-z0-9\-\/]{0,19}$/,chip:/^\d{15}$/,pass:/^[A-Z]{2}[A-Z0-9]{6,12}$/,book:/^[A-Za-z0-9][A-Za-z0-9\-\/]{0,19}$/};
const idNorm=(k,v)=>{let t=String(v??'').normalize('NFC').replace(/\s+/g,'');if(k==='pass')t=t.toUpperCase();return t.slice(0,40)};
function fixState(st){
  if(!isObj(st))return blank();
  const pets=Array.isArray(st.pets)?st.pets.filter(isObj):[],map=Object.create(null);
  for(const p of pets){if(!idOk(p.id)){const n=newId();map[String(p.id)]=n;p.id=n}numFix(p,PET_NUM);
    if(p.birth!=null&&!dateOk(p.birth)){const c=String(p.createdAt||'').slice(0,10);p.birth=dateOk(c)?c:iso(today());p.est=true}
    for(const k of ['name','speciesName','breed','species','size','sex','neutered','photo','birth','createdAt'])if(p[k]!=null&&typeof p[k]!=='string'&&typeof p[k]!=='number')delete p[k];
    {const ok=o=>isObj(o)&&+o.g>0&&+o.g<=100000&&+o.d>0&&+o.d<=5000&&dateOk(o.start)&&(o.name==null||typeof o.name==='string')&&(o.u==null||(o.u==='db'&&+o.g<=10000));   /* v107: u csak 'db' lehet */
     if(p.sitter!=null&&!(isObj(p.sitter)&&(p.sitter.note==null||typeof p.sitter.note==='string')&&(p.sitter.vet==null||typeof p.sitter.vet==='string')))delete p.sitter;
     if(p.marks!=null&&typeof p.marks!=='string')delete p.marks;
     /* v92: morph-kombináció csak a listából */ if(p.morphs!=null){const m=morphFix(p.species,p.breed,p.morphs);if(m.length)p.morphs=m;else delete p.morphs}
     if(p.tankId!=null&&!idOk(p.tankId))delete p.tankId;if(p.males!=null&&!(Number.isInteger(p.males)&&p.males>=0&&p.males<=999))delete p.males;
     if(p.home!=null&&!dateOk(p.home))delete p.home;
     /* v99: azonosítók csak érvényes formában */ if(p.ids!=null){const o={};if(p.ids&&typeof p.ids==='object')Object.keys(ID_RE).forEach(k=>{const v=idNorm(k,p.ids[k]);if(v&&ID_RE[k].test(v))o[k]=v});if(Object.keys(o).length)p.ids=o;else delete p.ids}
     if(p.stock!=null&&!ok(p.stock))delete p.stock;if(p.stockHist!=null)p.stockHist=Array.isArray(p.stockHist)?p.stockHist.filter(h=>ok(h)&&dateOk(h.end)).slice(0,5):[];
     /* v97: zsák ára és a hozzá tartozó kiadás azonosítója */ [p.stock,...(p.stockHist||[])].forEach(o=>{if(!o)return;if(o.ft!=null){const v=+o.ft;if(Number.isInteger(v)&&v>=1&&v<=COST_MAX)o.ft=v;else delete o.ft}if(o.costId!=null&&!idOk(o.costId))delete o.costId})}}
  const ids=new Set(pets.map(p=>p.id)),re=k=>map[k]||k;pets.forEach(p=>{if(p.tankId!=null)p.tankId=re(String(p.tankId))});
  const events=(Array.isArray(st.events)?st.events:[]).filter(isObj).filter(e=>{e.petId=re(String(e.petId));
    if(!ids.has(e.petId)||!dateOk(e.date)||typeof e.kind!=='string')return false;
    if(!idOk(e.id))e.id=newId();numFix(e,EV_NUM);
    if(e.kind==='ms'&&!MS_KEY.test(String(e.key)))return false;
    if(e.kind==='own'&&!EVCAT[e.cat])e.cat='other';
    if(e.kind==='rem'){if(typeof e.title!=='string'||!REM_EV[e.ev])return false;if(e.until!=null&&!dateOk(e.until))delete e.until}
    if(e.kind==='remlog'&&typeof e.rem!=='string')return false;
    if(e.cm!=null&&!(e.kind==='w'&&typeof e.cm==='number'&&e.cm>=LEN_MIN&&e.cm<=LEN_MAX))delete e.cm;
    if(e.kind==='walk'){if(!(Number.isInteger(+e.min)&&+e.min>0&&+e.min<=WALK_MAX))return false;e.min=+e.min}
    if(e.kind==='cost'){if(!(Number.isInteger(+e.ft)&&+e.ft>0&&+e.ft<=COST_MAX))return false;e.ft=+e.ft;if(!COST_CAT[e.cat])e.cat='other'}return true});
  const byPet=o=>{const r={};if(isObj(o))for(const[k,v]of Object.entries(o)){const k2=re(k);if(ids.has(k2))r[k2]=v}return r};
  const chat=byPet(st.chat);for(const k in chat)if(!Array.isArray(chat[k]))delete chat[k];else chat[k]=chat[k].filter(m=>isObj(m)&&typeof m.t==='string');
  const ai=byPet(st.ai);for(const k in ai)if(!isObj(ai[k]))delete ai[k];
  const settings=Object.assign(blank().settings,isObj(st.settings)?st.settings:{});
  settings.activePetId=ids.has(re(String(settings.activePetId)))?re(String(settings.activePetId)):(pets[0]?pets[0].id:null);
  if(typeof settings.city!=='string')settings.city='';
  return Object.assign(blank(),st,{pets,events,chat,ai,settings,sync:fixSync(st.sync)});
}
/* okt. 29.: ha a mentett adat betöltése hibára fut, a tárolt adatot NEM írjuk felül üres állapottal (loadFail: a mentés tiltva, figyelmeztetés látszik);
   belépett felhasználónál a felhőből sikeresen betöltött állapot feloldja */
let loadFail=false;
try{const r=localStorage.getItem(LS);if(r){try{S=fixState(JSON.parse(r))}catch(e){loadFail=true;console.warn('[Betöltés]',e)}}}catch(e){}
const LOCAL_FAIL_MSG='A telefon tárhelye megtelt, a legutóbbi módosítás nem mentődött ezen az eszközön. Szabadíts fel helyet, vagy törölj régi fotókat.';
const LOAD_FAIL_MSG='A mentett adatok betöltése nem sikerült. Az adataid megvannak a telefonon; ne töröld az appot, és szólj nekünk (petavira@csabastudio.com).';
const HOST_THEME=document.documentElement.getAttribute('data-theme');
/* ---------- fiók és szinkron (Supabase) ----------
   SB_URL: a projekt címe. SB_KEY: a NYILVÁNOS (publishable / anon) kulcs. Titkos (secret / service_role) kulcs ide soha nem kerülhet. */
const SB_URL='https://vxinkrltltlfcgjhoqqj.supabase.co',SB_KEY='sb_publishable_44tAo7cyttqU3BTpirE4PA_zdtrcuLE';
/* a fiókkezelő könyvtár saját tárhelyről, sértetlenségi lenyomattal (SRI): ha a fájl megváltozik, a böngésző nem futtatja (biztonság, A kör) */
const SB_LIB='./vendor/supabase-js-2.112.4.js',SB_SRI='sha384-fSjuuvOtAQLomBhXUBFpf6kcO+s63i9hu0eyFVIVFZMkJA+4e3mz3cvLERKKTQy/',SB_TABLE='petlife_docs';
const APP_URL=location.origin+location.pathname;
const keyOk=k=>{if(!k||/^sb_secret_/.test(k))return false;const p=k.split('.');if(p.length===3)try{if(/service_role/.test(atob(p[1].replace(/-/g,'+').replace(/_/g,'/'))))return false}catch(e){}return true};
const CFG_OK=/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(SB_URL)&&keyOk(SB_KEY);
/* H kör (nov. 5., F12): a megerősítő és a jelszócserélő levél linkje.
   ÚJ: {{ .SiteURL }}/?token_hash=…&type=email|recovery (a Supabase levélsablonjában) → az app váltja be (verifyOtp).
     Bármelyik böngészőben működik (nem kell hozzá ugyanaz a böngésző, mint a sima PKCE-nél), és a levelezők
     előzetes linkmegnyitása sem használja el, mert a beváltás csak az app kódjával történik.
   ÁTMENET: ?code=… (PKCE, a régi sablonnal) → exchangeCodeForSession, ha ugyanebben a böngészőben kérték.
   RÉGI (implicit): #access_token=… → NEM fogadjuk el (flowType: 'pkce', detectSessionInUrl: false), csak „lejárt link” üzenet.
   BIZTONSÁG: a jelzéseket a könyvtár és minden külső erőforrás betöltése ELŐTT kivesszük a címből (előzmény, megosztás, Referer). */
const QS=new URLSearchParams(location.search),HASH=new URLSearchParams(location.hash.slice(1));
const LINK_T={signup:'email',email:'email',recovery:'recovery'};
let linkPend=(()=>{const h=QS.get('token_hash'),t=QS.get('type'),c=QS.get('code');
  if(h!==null)return/^[A-Za-z0-9_-]{8,200}$/.test(h)&&LINK_T[t]?{h,t:LINK_T[t]}:{bad:1};
  if(c!==null)return/^[A-Za-z0-9_-]{8,200}$/.test(c)?{c}:{bad:1};
  if(HASH.get('error_code')||HASH.get('error')||HASH.get('access_token')||HASH.get('refresh_token'))return{bad:1};
  return null})();
let linkKind='',linkLast=null;
if(linkPend)try{const q=new URLSearchParams(location.search);['token_hash','type','code','error','error_code','error_description'].forEach(k=>q.delete(k));
  history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:''))}catch(e){}
/* nov. 24. (Z10): az Android-app (versionCode 3) a TWA címének # részébe teszi: pv_v=3 (mindig), és ha kért, a Play Integrity indítási
   tokent (pv_pit, pv_pin, pv_pts); az újraindító link ?pv_pi=1 jelzője. Ezeket azonnal kivesszük a címből (előzmény, megosztás).
   A token ellenőrzése csak a szerveren van; itt csak a formátumot szűrjük. */
const PI_LAUNCH=(()=>{const t=HASH.get('pv_pit'),p=HASH.get('pv_pin'),s=HASH.get('pv_pts');
  return t&&/^[A-Za-z0-9_\-.=]{20,8000}$/.test(t)&&p&&/^[A-Za-z0-9_-]{22,43}$/.test(p)&&/^\d{12,14}$/.test(s||'')?{pit:t,pin:p,pts:+s}:null})();
const PI_V3=HASH.get('pv_v')==='3';
/* nov. 27. (v76, Z12): az Android v4 okkódja – miért (nem) jött token: pv_pie (ugyanaz a minta, mint a szerver PIE_RE-je) és
   pv_pim (eltelt idő ms, 0–60000). Csak diagnosztika; hibás érték eldobva. Egyszer megy el (piDiagTake), token nélkül is. */
const PI_DIAG=(()=>{const e=HASH.get('pv_pie'),m=HASH.get('pv_pim');
  if(!e||!/^(?:ok|skip|t_prep|t_req|e_(?:prep|req)_(?:-?\d{1,4}|x))$/.test(e))return null;
  const o={pie:e};if(m&&/^\d{1,5}$/.test(m)&&+m<=60000)o.pim=+m;return o})();
const PI_HASH_KEYS=['pv_v','pv_pit','pv_pin','pv_pts','pv_pie','pv_pim'];
if(PI_HASH_KEYS.some(k=>HASH.has(k))||new URLSearchParams(location.search).has('pv_pi'))try{
  const q=new URLSearchParams(location.search),h=new URLSearchParams(location.hash.slice(1));q.delete('pv_pi');PI_HASH_KEYS.forEach(k=>h.delete(k));
  history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+(h.toString()?'#'+h:''))}catch(e){}
/* állapotok: off = nincs beállítva vagy nem tölthető be, pending = ellenőrzés, out = nincs belépve, sync = első letöltés, cloud = mentve, error = sikertelen mentés */
const cloud={sb:null,uid:null,email:'',ok:false,state:CFG_OK?'pending':'off',err:'',leaving:false,pulling:false,checked:0,dirty:new Set(),busy:false,timer:0};
const plain=o=>JSON.parse(JSON.stringify(o));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const un=r=>{if(r&&r.error){const e=r.error;try{if(e&&typeof e==='object'&&r.status&&!e.status)e.status=r.status}catch(x){}throw e}return r};
const errCode=e=>String((e&&(e.code||e.status))||(navigator.onLine===false?'nincs kapcsolat':'ismeretlen')).slice(0,40);
/* egy felhasználó egy dokumentuma: main (állatok, események, beállítások), chat (beszélgetések, AI-ajánlások), photo_<állat> */
const cdoc=(k,uid=cloud.uid)=>{const q=()=>cloud.sb.from(SB_TABLE);return{
  get:async()=>{const{data}=un(await q().select('data').eq('user_id',uid).eq('key',k).maybeSingle());return{exists:!!data,data:()=>data.data}},
  set:async v=>{un(await q().upsert({user_id:uid,key:k,data:v,updated_at:new Date().toISOString()},{onConflict:'user_id,key'}))},
  /* C kör (nov. 2.): verziós olvasás – null, ha nincs ilyen dokumentum */
  getV:async()=>{if(!cloud.legacy){const r=await q().select('data,ver').eq('user_id',uid).eq('key',k).maybeSingle();
      if(!(r&&r.error&&noVer(r.error))){const{data}=un(r);return data?{data:data.data,ver:Number(data.ver)||0}:null}cloud.legacy=true}
    const{data}=un(await q().select('data').eq('user_id',uid).eq('key',k).maybeSingle());return data?{data:data.data,ver:null}:null},
  /* feltételes írás: csak akkor ír, ha a felhőben azóta senki nem módosított (base = az utoljára látott verzió; null = még nincs ilyen sor).
     Visszaad: az új verzió, vagy null = ütközés (a felhőben újabb változat van). Régi szervernél (nincs ver oszlop) sima felülírás. */
  put:async(v,base)=>{if(!cloud.legacy){
      const r=base==null?await q().insert({user_id:uid,key:k,data:v}).select('ver'):await q().update({data:v}).eq('user_id',uid).eq('key',k).eq('ver',base).select('ver');
      if(r&&r.error&&String(r.error.code)==='23505')return null;
      if(!(r&&r.error&&noVer(r.error))){un(r);return r.data&&r.data.length?Number(r.data[0].ver)||0:null}cloud.legacy=true}
    un(await q().upsert({user_id:uid,key:k,data:v,updated_at:new Date().toISOString()},{onConflict:'user_id,key'}));return 0},
  delete:async()=>{un(await q().delete().eq('user_id',uid).eq('key',k))}}};
/* B kör (nov. 1., F10): a helyi mentés hibája (pl. megtelt tárhely) nem lehet csendes – egyszer szólunk, a Beállításokban látszik */
let localFail=false;
function saveLocal(){if(loadFail)return;try{localStorage.setItem(LS,JSON.stringify(S));localFail=false}catch(e){if(!localFail){localFail=true;try{toast(LOCAL_FAIL_MSG)}catch(x){}}}}
function save(...keys){if(loadFail){toast(LOAD_FAIL_MSG);return}S.updatedAt=Date.now();S.pend=true;saveLocal();cloud.dirty.add('main');keys.forEach(k=>cloud.dirty.add(k));clearTimeout(cloud.timer);cloud.timer=setTimeout(flush,1200);try{pushLater()}catch(e){}}
/* a Tanácsadó fülön csak akkor rajzolunk újra, ha épp nem ír és nem vár válaszra */
const soft=()=>{if(!$('#sheet').hidden||(tab==='ai'&&(chatBusy||document.activeElement===$('#chatIn'))))renderTop();else render()};
/* ---------- C kör (nov. 2.): szinkronütközés – verzió + háromutas összefésülés ----------
   A szerver minden mentésnél növeli a dokumentum verzióját (ver). Az app megjegyzi, melyik verziót látta utoljára (S.sync),
   és csak akkor ír, ha a felhőben azóta nem változott semmi. Ha igen (másik eszköz írt közben), NEM ír felül, hanem:
   letölti a felhőbeli változatot, és tételenként összefésüli a sajátjával. Az „ős” (az utoljára közösen látott állapot)
   tételenkénti lenyomatából derül ki, ki mit változtatott vagy törölt:
   - csak az egyik oldalon változott → az a változat marad; mindkettőn → a helyi nyer;
   - az egyik oldalon törölték, a másikon nem változott → törölve marad; a másikon módosították → a módosítás nyer;
   - új tétel bármelyik oldalon → megmarad. A Tanácsadó-üzenetek időbélyeg szerint fésülődnek.
   Az S.sync csak ezen az eszközön van (a felhőbe és az adatletöltésbe nem kerül). */
const noVer=e=>String(e&&e.code)==='42703'||/column .*ver.* does not exist/i.test(String(e&&e.message));
const canon=v=>Array.isArray(v)?'['+v.map(canon).join(',')+']':isObj(v)?'{'+Object.keys(v).filter(k=>v[k]!==undefined&&typeof v[k]!=='function').sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}':(typeof v==='number'&&!Number.isFinite(v))||v===undefined?'null':JSON.stringify(v);
const hsh=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)};
const hPet=p=>{const{photo,hasPhoto,...r}=p;return hsh(canon(r))},hEv=e=>hsh(canon(e)),hSet=x=>{const{activePetId,...r}=isObj(x)?x:{};return hsh(canon(r))};
const msgKey=(pid,m)=>pid+'|'+m.ts+'|'+m.r;
function mainBase(m,ver){const P={},E={};(Array.isArray(m&&m.pets)?m.pets:[]).forEach(p=>{if(isObj(p)&&p.id!=null)P[p.id]=hPet(p)});
  (Array.isArray(m&&m.events)?m.events:[]).forEach(e=>{if(isObj(e)&&e.id!=null)E[e.id]=hEv(e)});return{ver,P,E,s:hSet(m&&m.settings)}}
function chatBase(c,ver){const m=[];const b=isObj(c&&c.byPet)?c.byPet:{};for(const pid in b)if(Array.isArray(b[pid]))b[pid].forEach(x=>{if(isObj(x))m.push(msgKey(pid,x))});return{ver,m}}
function fixSync(x){const o={};if(!isObj(x))return o;const ver=v=>v==null?null:(Number.isInteger(v)&&v>=0?v:null),strs=v=>{const r={};if(isObj(v))for(const k in v)if(typeof v[k]==='string')r[k]=v[k];return r};
  if(isObj(x.main))o.main={ver:ver(x.main.ver),P:strs(x.main.P),E:strs(x.main.E),s:typeof x.main.s==='string'?x.main.s:null};
  if(isObj(x.chat))o.chat={ver:ver(x.chat.ver),m:Array.isArray(x.chat.m)?x.chat.m.filter(v=>typeof v==='string').slice(0,5000):[]};return o}
const syncOf=k=>(isObj(S.sync)&&S.sync[k])||null;
function setSync(k,b){if(!isObj(S.sync))S.sync={};S.sync[k]=b}
/* tételenkénti háromutas összefésülés (B: ős lenyomatai, L: helyi, R: felhőbeli) */
function merge3(B,L,R,h){const lm=new Map(L.map(x=>[x.id,x])),rm=new Map(R.map(x=>[x.id,x])),out=[];
  for(const x of L){const b=B[x.id],r=rm.get(x.id);
    if(r)out.push(b!=null&&h(x)===b?r:x);
    else if(b==null||h(x)!==b)out.push(x)}
  for(const r of R)if(!lm.has(r.id)){const b=B[r.id];if(b==null||h(r)!==b)out.push(r)}
  return out}
/* a felhőbeli main összefésülése a helyi állapottal; visszaadja azokat az állatokat, amelyeknek a fotóját le kell tölteni */
function mergeMain(R){const B=syncOf('main')||{P:{},E:{},s:null},rp=(Array.isArray(R&&R.pets)?R.pets:[]).filter(x=>isObj(x)&&x.id!=null),re=(Array.isArray(R&&R.events)?R.events:[]).filter(x=>isObj(x)&&x.id!=null);
  const photo=new Map(S.pets.map(p=>[p.id,p.photo])),fromR=new Set(rp),need=[];
  const pets=merge3(B.P||{},S.pets,rp,hPet).map(p=>{if(!fromR.has(p))return p;const q={...p},ph=photo.get(p.id);delete q.hasPhoto;delete q.photo;
    if(p.hasPhoto){if(ph)q.photo=ph;need.push(q.id)}return q});
  const events=merge3(B.E||{},S.events,re,hEv);
  const settings=B.s!=null&&hSet(S.settings)===B.s&&isObj(R.settings)?Object.assign(blank().settings,R.settings,{activePetId:S.settings.activePetId}):S.settings;
  S=fixState({...S,pets,events,settings,updatedAt:Math.max(S.updatedAt||0,+R.updatedAt||0)});return need}
function mergeChat(C){const B=new Set((syncOf('chat')||{m:[]}).m),rb=isObj(C&&C.byPet)?C.byPet:{},ra=isObj(C&&C.ai)?C.ai:{},chat={},ai={};
  for(const pid of new Set([...Object.keys(S.chat),...Object.keys(rb)])){
    const L=S.chat[pid]||[],R=(Array.isArray(rb[pid])?rb[pid]:[]).filter(m=>isObj(m)&&typeof m.t==='string'),rk=new Set(R.map(m=>msgKey(pid,m))),seen=new Set(),out=[];
    for(const m of L){const k=msgKey(pid,m);if(B.has(k)&&!rk.has(k))continue;seen.add(k);out.push(m)}
    for(const m of R){const k=msgKey(pid,m);if(seen.has(k)||B.has(k))continue;seen.add(k);out.push(m)}
    out.sort((a,b)=>(+a.ts||0)-(+b.ts||0));if(out.length)chat[pid]=out.slice(-CHAT_KEEP)}
  for(const pid of new Set([...Object.keys(S.ai),...Object.keys(ra)]))ai[pid]=Object.assign({},isObj(ra[pid])?ra[pid]:{},S.ai[pid]||{});
  S=fixState({...S,chat,ai})}
async function photosFor(ids,uid){if(!ids.length)return;const ph=await Promise.all(ids.map(id=>cdoc('photo_'+id,uid).get().catch(()=>null)));
  if(cloud.uid!==uid)return;ids.forEach((id,i)=>{const p=S.pets.find(x=>x.id===id);if(p&&ph[i]&&ph[i].exists){const v=ph[i].data().data;if(okPhoto(v))p.photo=v}})}
let mergedAt=0;const mergedNote=()=>{if(Date.now()-mergedAt>60000){mergedAt=Date.now();toast('Másik eszközön is módosítottál, a kettőt összefésültem.')}};
/* ütközéskor: a felhőbeli változat letöltése és összefésülése; az ős ezután a felhőbeli változat */
async function resolve(k,uid){const r=await cdoc(k,uid).getV();if(cloud.uid!==uid)return;
  if(!r){setSync(k,Object.assign({},syncOf(k)||{},{ver:null}));return}
  if(k==='main'){const need=mergeMain(r.data);setSync('main',mainBase(r.data,r.ver));await photosFor(need,uid);cloud.dirty.add('chat')}
  else{mergeChat(r.data);setSync('chat',chatBase(r.data,r.ver))}
  S.pend=true;saveLocal();mergedNote();soft()}

/* ---------- B kör (nov. 1.): felhőmentés hibakezelése ----------
   K2: a véglegesen elutasított kulcs (túl nagy, tárhely megtelt, rossz formátum) nem megy újra végtelenül: a cloud.bad listára kerül,
       érthető üzenettel; az átmeneti hibánál (hálózat, 5xx) egyre ritkábban próbálkozunk (30 mp → 10 perc).
   F9: a mentés elején rögzítjük a fiókot és az adatok pillanatképét; fiókváltás közben semmi nem kerülhet a másik fiókba.
   Chat (b): mentés előtt méretellenőrzés; a határ fölött a legrégebbi üzenetek esnek ki. */
const CHAT_KEEP=30,CHAT_MAX_BYTES=900000,RETRY_MS=[30000,60000,120000,300000,600000];
cloud.bad=new Map();cloud.fails=0;
const PERM_CODES=new Set(['54000','23514','22P02','22001','23502']);
/* 'perm' = végleges, 'auth' = munkamenet-gond (új belépés kell), 'temp' = átmeneti */
function errKind(e){const c=String((e&&e.code)||''),st=Number(e&&e.status)||0;if(c==='conflict')return'temp';
  if(c==='PGRST301'||c==='PGRST303'||st===401)return'auth';
  if(PERM_CODES.has(c)||st===413)return'perm';
  if(st>=400&&st<500&&st!==408&&st!==429&&st!==403)return'perm';
  return'temp'}
function badWhy(e){const m=String((e&&e.message)||'');return/total/.test(m)?'total':/limit/.test(m)?'limit':Number(e&&e.status)===413||/size/.test(m)||String(e&&e.code)==='54000'?'size':'other'}
const jsonBytes=o=>new TextEncoder().encode(JSON.stringify(o)).length;
/* a Tanácsadó-beszélgetések rövidítése: állatonként legfeljebb CHAT_KEEP üzenet, és az egész dokumentum a méretkorlát alatt */
function chatTrim(){let cut=false;
  for(const k in S.chat){const l=S.chat[k];if(Array.isArray(l)&&l.length>CHAT_KEEP){l.splice(0,l.length-CHAT_KEEP);cut=true}}
  for(let i=0;i<5000&&jsonBytes({byPet:S.chat,ai:S.ai})>CHAT_MAX_BYTES;i++){
    let big=null,bb=0;for(const k in S.chat){const l=S.chat[k];if(!l.length)continue;const n=jsonBytes(l);if(n>bb){bb=n;big=k}}
    if(!big)break;S.chat[big].splice(0,Math.min(2,S.chat[big].length));cut=true}
  return cut}
function docFor(k){
  if(k==='main')return plain({pets:S.pets.map(({photo,...p})=>({...p,hasPhoto:!!photo})),events:S.events,settings:S.settings,updatedAt:S.updatedAt});
  if(k==='chat'){if(chatTrim())saveLocal();return plain({byPet:S.chat,ai:S.ai})}
  const p=S.pets.find(x=>'photo_'+x.id===k);return p&&p.photo?{data:p.photo}:null}
async function flush(){
  if(!cloud.ok||cloud.busy||!cloud.dirty.size)return;
  cloud.busy=true;const keys=[...cloud.dirty],uid=cloud.uid,was=cloud.state;cloud.dirty.clear();
  /* F9: pillanatkép a mentés elején, még minden várakozás előtt */
  const snap=keys.map(k=>[k,docFor(k)]);
  let temp=0,auth=false;
  for(const [k,v] of snap){
    if(cloud.uid!==uid)break;
    try{
      if((k==='main'||k==='chat')&&v){let cur=v,done=false;
        for(let i=0;i<3&&!done&&cloud.uid===uid;i++){const base=(syncOf(k)||{}).ver,nv=await cdoc(k,uid).put(cur,base==null?null:base);
          if(cloud.uid!==uid)break;
          if(nv!=null){if(!cloud.legacy)setSync(k,k==='main'?mainBase(cur,nv):chatBase(cur,nv));else setSync(k,k==='main'?mainBase(cur,null):chatBase(cur,null));done=true}
          else{await resolve(k,uid);cur=docFor(k)}}
        if(!done&&cloud.uid===uid)throw{code:'conflict'};if(done)saveLocal()}
      else if(v)await cdoc(k,uid).set(v);else await cdoc(k,uid).delete();
      cloud.bad.delete(k)}
    catch(e){if(cloud.uid!==uid)break;const kind=errKind(e);
      if(kind==='perm'){cloud.bad.set(k,badWhy(e));console.warn('[Mentés] nem menthető:',k,errCode(e))}
      else{cloud.dirty.add(k);if(kind==='auth')auth=true;else temp++;cloud.err=errCode(e)}}}
  if(cloud.uid===uid){
    if(!temp&&!auth){cloud.state='cloud';cloud.err='';cloud.fails=0;if(!cloud.dirty.size){S.pend=false;saveLocal()}}
    else{cloud.state='error';cloud.fails=Math.min(cloud.fails+1,RETRY_MS.length)}}
  cloud.busy=false;
  if(cloud.state!==was&&tab==='more'&&$('#sheet').hidden)render();
  if(cloud.ok&&cloud.dirty.size&&!auth){clearTimeout(cloud.timer);cloud.timer=setTimeout(flush,cloud.state==='cloud'?400:RETRY_MS[Math.max(0,cloud.fails-1)])}
}
/* a nem menthető kulcsok érthető felsorolása (Beállítások) */
function badHtml(){if(!cloud.uid||!cloud.bad.size)return'';const why={size:'túl nagy',total:'a fiók tárhelye megtelt',limit:'túl sok bejegyzés a fiókban',other:'a szerver nem fogadta el'};
  const items=[...cloud.bad].map(([k,w])=>{const n=k==='main'?'Az állatok adatai':k==='chat'?'A Tanácsadó-beszélgetések':(()=>{const p=S.pets.find(x=>'photo_'+x.id===k);return(p?esc(petName(p)):'Egy állat')+' fotója'})();return`<li>${n}: ${why[w]||why.other}</li>`}).join('');
  return`<div class="note warn" id="cloudBad" role="status"><b>Nem menthető a felhőbe:</b><ul>${items}</ul>Ezen az eszközön megvannak. Kisebb fotóval, régi beszélgetések törlésével vagy régi bejegyzések törlésével újra menthető.</div>`}
/* A fiók és az eszköz adatainak összefésülése.
   - más fiók adatai maradtak az eszközön: eldobjuk, soha nem töltjük fel;
   - fiók nélkül felvett adatok (első belépés): a fiók adatai mellé kerülnek;
   - ugyanaz a fiók: a frissebb változat nyer; ha itt még fel nem töltött módosítás van, az itt felvett új állatok megmaradnak. */
async function pull(){
  const uid=cloud.uid;if(!uid||cloud.pulling)return false;cloud.pulling=true;
  try{
    const snap=await cdoc('main').getV(),R=snap?snap.data:null,hasR=!!(R&&Array.isArray(R.pets)),rv=snap?snap.ver:null;
    if(cloud.uid!==uid)return false;
    const foreign=!!S.owner&&S.owner!==uid,anon=!S.owner;
    /* B kör (nov. 1., F5/I2 + F6): kérdés nélkül sem beolvasztás, sem törlés nincs.
       - idegen fiók adatai vannak az eszközön: törlés előtt megerősítés + adatletöltés lehetősége;
       - fiók nélkül felvett állatok és a fiókban is vannak adatok: hozzáadjuk-e a fiókhoz? */
    const ask=foreign&&S.pets.length?'foreign':(anon&&S.pets.length&&hasR&&R.pets.length?'anon':'');
    if(ask){const r=await syncAskOpen(ask);if(cloud.uid!==uid)return false;
      if(r!=='go'){cloud.uid=null;cloud.state='out';cloud.ok=false;try{await cloud.sb.auth.signOut({scope:'local'})}catch(e){}soft();toast('Nem léptél be, az adatok ezen az eszközön maradtak');return false}}
    if(foreign){const th=S.settings.theme;S=blank();S.settings.theme=th;cloud.dirty.clear()}
    /* C kör: a felhő változott-e, amióta utoljára láttuk? (a szerver verziója dönt; régi szervernél a régi, óra szerinti mód) */
    const sm=syncOf('main'),noBase=!sm||sm.ver==null,known=!anon&&!foreign&&!noBase&&sm.ver===rv,clock=!!R&&(R.updatedAt||0)>(S.updatedAt||0),newer=cloud.legacy?clock:!known;
    /* összefésülés: mindkét oldalon változás (helyi feltöltetlen módosítás + újabb felhő), vagy első futás ős nélkül (frissítés után),
       ha a helyi állapot nem régebbi az óra szerint – így a frissítéskor sem vész el semmi */
    const both=!cloud.legacy&&hasR&&!anon&&!foreign&&!!S.updatedAt&&newer&&(S.pend||(noBase&&!clock));
    if(both){
      /* mindkét oldalon változás: összefésülés, nem felülírás */
      const cs=await cdoc('chat').getV();if(cloud.uid!==uid)return false;
      S.owner=uid;const need=mergeMain(R);setSync('main',mainBase(R,rv));
      if(cs){mergeChat(cs.data);setSync('chat',chatBase(cs.data,cs.ver))}else setSync('chat',Object.assign({m:[]},syncOf('chat')||{},{ver:null}));
      await photosFor(need,uid);if(cloud.uid!==uid)return false;
      loadFail=false;S.pend=true;cloud.dirty.add('main').add('chat');mergedNote();
    }else if(hasR&&(anon||foreign||!S.updatedAt||newer)){
      const pets=R.pets,[cs,...ph]=await Promise.all([cdoc('chat').getV(),...pets.map(p=>p.hasPhoto?cdoc('photo_'+p.id).get():null)]);
      if(cloud.uid!==uid)return false;
      pets.forEach((p,i)=>{if(ph[i]&&ph[i].exists){const v=ph[i].data().data;if(okPhoto(v))p.photo=v}delete p.hasPhoto});
      const mine=S,keep=anon||mine.pend;
      S={pets,events:R.events||[],chat:(cs&&cs.data&&cs.data.byPet)||{},ai:(cs&&cs.data&&cs.data.ai)||{},settings:Object.assign(blank().settings,R.settings),updatedAt:R.updatedAt||Date.now(),owner:uid,pend:false,
        sync:{main:mainBase(R,rv),chat:cs?chatBase(cs.data,cs.ver):{ver:null,m:[]}}};S=fixState(S);loadFail=false;/* B1–B2 */
      cloud.dirty.clear();
      const have=new Set(S.pets.map(p=>p.id)),extra=keep?mine.pets.filter(p=>!have.has(p.id)):[];
      if(extra.length){S.pets.push(...extra);S.events.push(...mine.events.filter(e=>!have.has(e.petId)));
        extra.forEach(p=>{if(mine.chat[p.id])S.chat[p.id]=mine.chat[p.id];if(mine.ai[p.id])S.ai[p.id]=mine.ai[p.id];if(p.photo)cloud.dirty.add('photo_'+p.id)});
        S.settings.activePetId=extra[0].id;S.updatedAt=Date.now();S.pend=true;cloud.dirty.add('main').add('chat')}
    }else{
      S.owner=uid;
      if(!hasR&&syncOf('main'))setSync('main',Object.assign({},syncOf('main'),{ver:null}));/* a felhőben nincs (pl. törölték): beszúrással megy fel */
      if(S.updatedAt&&(S.pend||!hasR||(cloud.legacy&&S.updatedAt>(R.updatedAt||0)))){S.pend=true;cloud.dirty.add('main').add('chat');S.pets.forEach(p=>p.photo&&cloud.dirty.add('photo_'+p.id))}
    }
    saveLocal();applyTheme();return true;
  }finally{cloud.pulling=false}
}
/* B kör (nov. 1.): megerősítő kérdés belépéskor (F5/I2, F6). A lap bezárása = mégse (nem marad függő szinkron). */
let syncAsk=null;
function syncAskOpen(kind){return new Promise(res=>{if(syncAsk){const f=syncAsk;syncAsk=null;f('cancel')}
  const n=S.pets.length,warn=S.pend?' <b>Figyelem:</b> ezeknek egy része még nem került fel a felhőbe.':'';
  openSheet(kind==='foreign'
    ?`<h2>Másik fiók adatai vannak ezen az eszközön</h2><p>Ezen a telefonon ${n} állat adatai egy másik fiókhoz tartoznak. Ha folytatod, ezek erről az eszközről törlődnek (az előző fiókban a feltöltött adatok megmaradnak), és a te fiókod adatai jelennek meg.${warn}</p><button class="btn ghost" data-act="exportData">Előbb letöltöm az adatokat</button><button class="btn danger" style="margin-top:10px" data-act="syncAskGo">Folytatás</button><button class="btn ghost" style="margin-top:10px" data-act="syncAskNo">Mégse, nem lépek be</button>`
    :`<h2>Hozzáadjam a fiókodhoz?</h2><p>Ezen a telefonon fiók nélkül ${n} állatot vettél fel, a fiókodban pedig már vannak adatok. Hozzáadjam ezeket az állatokat a fiókodhoz?</p><button class="btn" data-act="syncAskGo">Igen, hozzáadom</button><button class="btn ghost" style="margin-top:10px" data-act="syncAskNo">Nem, kilépek. Maradjanak csak ezen a telefonon</button>`);
  syncAsk=res})}
function syncAskDone(r){const f=syncAsk;syncAsk=null;closeSheet();if(f)f(r)}
async function startSync(){
  const uid=cloud.uid;if(!uid)return;if(cloud.pulling){setTimeout(startSync,500);return}cloud.state='sync';soft();
  try{const done=await pull();if(cloud.uid!==uid)return;if(done){cloud.ok=true;cloud.state='cloud';cloud.err='';cloud.checked=Date.now();flush()}}
  catch(e){if(cloud.uid!==uid)return;cloud.state='error';cloud.err=errCode(e)}
  soft();
}
/* visszatéréskor és kapcsolat helyreálltakor: elmaradt mentés pótlása, illetve a másik eszközön történt változás letöltése */
function recheck(){
  if(!cloud.sb||!cloud.uid||document.hidden)return;
  if(!cloud.ok){if(cloud.state==='error')startSync();return}
  if(cloud.dirty.size||S.pend){if(S.pend&&!cloud.dirty.size)cloud.dirty.add('main').add('chat');flush();return}
  if(cloud.busy||Date.now()-cloud.checked<60000||!$('#sheet').hidden)return;
  cloud.checked=Date.now();const before=S.updatedAt;pull().then(()=>{if(S.updatedAt!==before)soft()}).catch(()=>{});
}
function onAuth(ev,sess){
  const u=sess&&sess.user;
  if(u){
    cloud.email=u.email||'';
    if(cloud.uid!==u.id){cloud.uid=u.id;
      /* J kör (nov. 9., F5 maradék): ha az eszközön még nincs állat, a belépő fiók azonnal tulajdonos lesz – így az első, esetleg hibás letöltés
         után felvett állatok ennek a fióknak a nevén vannak, és egy később belépő másik fiók nem kapja meg őket kérdés nélkül.
         Ha már vannak (fiók nélkül felvett) állatok, a tulajdonos marad üres, hogy a pull() megkérdezze, hozzáadjuk-e őket a fiókhoz (I2). */
      if(!S.owner&&!S.pets.length){S.owner=u.id;saveLocal()}
      cloud.ok=false;cloud.bad.clear();cloud.fails=0;cloud.leaving=false;startSync();planGet();setTimeout(()=>{try{pushSync()}catch(e){}},5000);setTimeout(()=>{piExchange()},1500)}   /* Z10: indítási token → igazolás */
    else if(!cloud.ok&&cloud.state==='error')startSync();
    if(ev==='PASSWORD_RECOVERY')pwSheet();
    else if(ev==='SIGNED_IN'&&linkKind==='email'&&!cloud.greeted){cloud.greeted=true;toast('E-mail-cím megerősítve, beléptél')}
  }else{
    const left=cloud.leaving;cloud.uid=null;cloud.email='';cloud.ok=false;cloud.leaving=false;cloud.state='out';cloud.err='';cloud.dirty.clear();cloud.bad.clear();cloud.fails=0;clearTimeout(cloud.timer);
    if(left){try{if(aiRate.unl){aiRate.unl=false;aiRateSave()}}catch(e){}planClear();vqDropAll();const th=S.settings.theme,gone=cloud.deleted;cloud.deleted=false;S=blank();S.settings.theme=th;saveLocal();tab='home';closeSheet();render({top:true});toast(gone?'A fiókodat és az adataidat töröltük':'Kiléptél');return}
    soft();
  }
}
const loadLib=()=>new Promise((ok,no)=>{if(window.supabase&&window.supabase.createClient)return ok();const el=document.createElement('script');el.src=SB_LIB;el.integrity=SB_SRI;el.crossOrigin='anonymous';el.onload=()=>window.supabase&&window.supabase.createClient?ok():no(new Error('lib'));el.onerror=()=>no(new Error('lib'));document.head.appendChild(el)});
async function initCloud(){
  if(!CFG_OK)return;
  try{await loadLib();cloud.sb=window.supabase.createClient(SB_URL.replace(/\/$/,''),SB_KEY,{auth:{flowType:'pkce',detectSessionInUrl:false}});
    /* a könyvtár kérése szerint a visszahívásban nem várunk másik Supabase-hívásra, ezért időzítve dolgozzuk fel */
    cloud.sb.auth.onAuthStateChange((ev,sess)=>setTimeout(()=>onAuth(ev,sess),0));
    linkGo();
  }catch(e){cloud.state='off';cloud.err='lib';soft()}
}
/* H kör: a levélből kapott link beváltása – csak a 18+ megerősítés után (a kapunál a lapok gombjai nem működnének) */
const LINK_OLD='<h2>A link már nem érvényes</h2><p>A levélben kapott link lejárt, vagy már felhasználtad. Ha már megerősítetted a címed, egyszerűen lépj be. Ha új jelszót kértél, kérj új levelet.</p><button class="btn" data-act="auOpen" data-m="in">Belépés</button><button class="btn ghost" data-act="close">Bezárás</button>';
const LINK_NET='<h2>Most nem sikerült</h2><p>A levélben kapott linket most nem tudtuk beváltani. Ellenőrizd az internetkapcsolatot, és próbáld újra.</p><button class="btn" data-act="linkRetry">Újra</button><button class="btn ghost" data-act="close">Bezárás</button>';
/* lejárt, felhasznált, hibás: nincs értelme újrapróbálni; hálózati hiba, 429, 5xx: újrapróbálható */
const linkGone=e=>{const c=String((e&&e.code)||''),st=Number(e&&e.status)||0;return/otp_expired|flow_state|code_verifier|validation_failed|not_found|invalid/.test(c)||(st>=400&&st<500&&st!==429)};
async function linkGo(){
  if(!linkPend||!cloud.sb||!adultOk())return;
  const l=linkPend;linkPend=null;linkLast=null;
  if(l.bad)return openSheet(LINK_OLD);
  linkKind=l.h?l.t:'';   /* a beváltás eseménye (SIGNED_IN) időzítve fut le: előre jelöljük, mi volt a link */
  let r;try{r=l.h?await cloud.sb.auth.verifyOtp({token_hash:l.h,type:l.t}):await cloud.sb.auth.exchangeCodeForSession(l.c)}catch(e){r={error:e}}
  if(r&&r.error){linkKind='';if(linkGone(r.error))return openSheet(LINK_OLD);linkLast=l;return openSheet(LINK_NET)}
  /* siker: a PASSWORD_RECOVERY esemény nyitja az új jelszó lapját (onAuth), megerősítésnél köszöntő */
}
function applyTheme(){const t=S.settings.theme,r=document.documentElement;
  if(t==='light'||t==='dark')r.setAttribute('data-theme',t);else if(HOST_THEME)r.setAttribute('data-theme',HOST_THEME);else r.removeAttribute('data-theme');
  const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=getComputedStyle(r).getPropertyValue('--bg').trim()||'#F2F6F1'}
const pet=()=>S.pets.find(p=>p.id===S.settings.activePetId)||S.pets[0]||null;
/* egy állat bejegyzései típus szerint, a legújabb elöl: w = súly, sym = tünet, par = parazitakezelés, own = saját esemény */
const recs=(p,kind)=>S.events.filter(e=>e.petId===p.id&&e.kind===kind).sort((a,c)=>a.date<c.date?1:a.date>c.date?-1:0);
const parDue=p=>Object.keys(PAR).map(t=>{const last=recs(p,'par').find(e=>e.ptype===t);return last&&last.next?{t,date:D(last.next)}:null}).filter(Boolean);
function syncWeight(p){const l=recs(p,'w');if(l[0])p.weight=l[0].kg}

/* ---------- életút-logika ---------- */
function buildItems(p){
  const b=D(p.birth),created=D(p.createdAt),done=Object.create(null),items=[];/* J kör (F7): prototípus nélküli térkép – a kulcs nem ütközhet beépített névvel */
  S.events.filter(e=>e.petId===p.id&&e.kind==='ms').sort((a,c)=>a.date<c.date?-1:1).forEach(e=>(done[e.key]=done[e.key]||[]).push(e));
  for(const m of msFor(p)){
    if(m.every){
      (done[m.key]||[]).forEach(e=>items.push({m,done:e,date:D(e.date)}));
      const anchors=[m.key,...(m.anchors||[])].flatMap(k=>done[k]||[]).map(e=>D(e.date)).sort((a,c)=>c-a);
      let due,unknown=false;
      if(anchors.length)due=addM(anchors[0],val(m.every,p));
      else if(val(m.needsAnchor,p))continue;
      else if(m.mand){due=created;unknown=true}
      else{const from=val(m.fromM,p);if(from==null)continue;for(let k=0;k<80;k++){due=addM(b,from+k*val(m.every,p));if(due>=created)break}}
      const until=val(m.untilM,p);if(until!=null&&due>=addM(b,until))continue;
      items.push({m,date:due,pending:true,unknown});
    }else{
      const d=(done[m.key]||[])[0];
      if(d){items.push({m,done:d,date:D(d.date)});continue}
      if(m.cond&&!m.cond(p))continue;
      const date=m.dueFn?m.dueFn(p,done):addM(b,m.byM??m.ageM),start=m.byM!=null?addM(b,m.ageM):null;
      if(!m.always&&date<addM(created,-6))continue;
      items.push({m,date,start,pending:true,unknown:!!m.always&&date<created});
    }
  }
  return items;
}
function statusOf(i){if(i.done)return'done';if(i.unknown)return'now';const t=today(),dd=Math.round((i.date-t)/DAY);
  if(dd<0)return i.m.mand?'late':dd<-90?'missed':'now';
  return dd<=30||(i.start&&i.start<=t)?'now':'later'}
const dueList=(p,items)=>items.filter(i=>i.pending&&['late','now'].includes(statusOf(i))).sort((a,c)=>a.date-c.date);
function whenText(i){
  if(i.unknown)return'Ha már megvolt, jelöld be a dátumával.';
  const dd=Math.round((i.date-today())/DAY),tail=dd<0?(i.m.mand?', lejárt':', már lejárt'):dd===0?', ma':`, ${span(dd)} múlva`;
  if(i.start&&dd>=0)return`${i.m.mand?'Határidő':'Ajánlott'}: ${fmtDate(i.start)} és ${fmtDate(i.date)} között`;
  return`${i.m.mand?'Határidő':'Ajánlott'}: ${fmtDate(i.date)}${tail}`}
const tags=m=>`<span class="tag">tájékoztató</span>${m.mand?'<span class="tag must">jogszabály írja elő</span>':''}`;

/* ---------- nézetek ---------- */
/* fajképek (okt. 16.): Csaba képei, 320×320 WebP; ha nincs saját fotó, ez a profilkép */
/* a fajkártyán rövid név: zárójeles rész nélkül, a hosszú összetett szavakban feltételes elválasztással (a teljes név az aria-label-ben) */
const spShort=(k,n)=>k==='cukormokus'?'Cukormókus':k==='parduckameleon'?'Párduc&shy;kaméleon':k==='tigrisszalamandra'?'Tigris&shy;szalamandra':n.replace(/ \(.*\)$/,'');
const spImg=k=>k==='egyeb'?'img/tile-egyeb.webp':SPECIES[k]?`img/faj/${k}.webp`:'';
const ava=(p,big)=>okPhoto(p.photo)?`<img class="ava${big?' big':''}" src="${esc(p.photo)}" alt="">`:spImg(p.species)?`<img class="ava${big?' big':''}" src="${spImg(p.species)}" alt="" decoding="async">`:`<span class="ava${big?' big':''}" aria-hidden="true">${ic(tileInfo(tileOf(p)).i)}</span>`;
function trail(p){
  const L=limitsFor(p);if(!L)return'<p class="next">Ennél a fajnál nem számolunk életszakaszt, csak az életkort követjük. A fajra szabott tanácsokat a Tanácsadó adja.</p>';
  const st=stageOf(p),i=STAGES.indexOf(st),m=ageM(p),lo=[0,...L][i],hi=i<3?L[i]:L[2]*1.5,f=Math.min(.9,Math.max(.08,(m-lo)/(hi-lo)));
  let next='Idős korban a kényelem és a rendszeres ellenőrzés a legfontosabb.';
  if(i<3){const d=Math.round((addM(D(p.birth),L[i])-today())/DAY);next=`Kb. ${span(Math.max(d,1))} múlva lép ${STAGE_INTO[STAGES[i+1]]}.`}
  return`<div class="trail" role="img" aria-label="Életszakasz: ${stHU(p,st)}"><div class="trail-bar">${STAGES.map((s,k)=>`<span class="seg ${k<i?'past':k===i?'cur':''}"${k===i?` style="--f:${Math.round(f*100)}%"`:''}></span>`).join('')}<span style="position:absolute;left:${((i+f)/4*100).toFixed(1)}%;top:50%">${BALL}</span></div>
  <div class="trail-lab">${STAGES.map((s,k)=>`<span class="${k===i?'on':''}">${stHU(p,s)}</span>`).join('')}</div></div>
  <p class="next">${next} A szakaszhatárok tájékoztató jellegűek.</p>`}
function vAge(){return`<div class="empty start"><img class="startpic" src="img/kezdo.webp" alt="Petavira – Okos gazdi, boldog családtag." width="720" height="1279"><h1 class="sr-only">Korhatár</h1>
  <p><b>A Petavira 18 éves kortól használható.</b></p>
  <p><button class="btn" data-act="age18">Elmúltam 18 éves, tovább</button></p>
  <p class="hint">Az adataid kezeléséről: <button type="button" class="lnk" data-act="privAge">adatkezelési tájékoztató</button></p></div>`}
/* ÁSZF (nov. 4., ASZF_ON): a fiókos felhasználó egyszer elfogadja az aktuális változatot; elutasítás helyett kiléphet vagy törölheti a fiókját */
function vAszf(){return`<div class="empty start"><h1>Felhasználási feltételek</h1>
  <p>A Petavira fiókos használatához el kell fogadnod a Felhasználási feltételeket (ÁSZF).</p>
  ${aszfHtml('','aszfCk')}<p class="err aszfErr" role="alert" hidden>Jelöld be a négyzetet az elfogadáshoz.</p>
  <p><button class="btn" data-act="aszfOk">Elfogadom</button></p>
  ${privLinkHtml('privAge')}
  <p class="sub">Ha nem fogadod el, kiléphetsz (fiók nélkül tovább használhatod az appot), vagy törölheted a fiókodat.</p>
  <p><button class="btn ghost" data-act="outAsk">Kilépés</button></p><p><button class="btn text" style="color:var(--alert)" data-act="delAsk">Fiók törlése</button></p></div>`}
function vEmpty(){return`<div class="empty start"><img class="startpic" src="img/kezdo.webp" alt="Petavira – Okos gazdi, boldog családtag." width="720" height="1279"><h1 class="sr-only">Kövesd végig a kedvenced életét</h1>
  <p class="sub">Életút, egészség, táplálkozás, gondozás és tanácsadó, több mint 60 állatfajra</p>
  <p><button class="btn" data-act="petNew">Állat felvétele</button></p><p><button class="btn ghost" data-act="tab" data-tab="nopet">Még nincs állatom</button></p>${cloud.state==='sync'?'<p class="hint">Keressük a korábban mentett adataidat…</p>':''}</div>`}
/* v82 (tesztelői javaslat, dec. 2.): „Állataim” oldal kártyákkal és külön Profil oldal; a Főoldal csak kis fejlécet kap.
   Minden név és szöveg esc()-kel megy ki; az azonosító csak a saját S.pets-ből jön. */
let profId=null;
const nextTask=p=>{try{const d=dueList(p,buildItems(p))[0];return d?d.m.t:''}catch(e){return''}};
function vPets(){const cur=pet();
  return`<h1>Állataim</h1>${S.pets.length?`<ul class="petcards">${S.pets.map(p=>{const st=stageOf(p),nx=nextTask(p);
    return`<li class="card petcard${cur&&cur.id===p.id?' on':''}"><div class="who">${ava(p,1)}<div style="min-width:0"><h2>${esc(petName(p))}${cur&&cur.id===p.id?' <span class="tag">aktív</span>':''}</h2>
    <div class="meta">${esc([p.name?speciesLabel(p):'',breedLabel(p)].filter(Boolean).join(', '))}</div>
    <div class="meta"><b>${fmtAge(p)}</b>${st?', '+stHU(p,st).toLowerCase():''}</div>${nx?`<div class="meta nx">Következő: ${esc(nx)}</div>`:''}</div></div>
    <button class="btn ghost small" data-act="profOpen" data-id="${p.id}">Bővebben</button></li>`}).join('')}</ul>`:'<p class="sub">Még nincs felvett állat.</p>'}
  <p style="margin-top:14px"><button class="btn" data-act="petNew">Új állat felvétele</button></p><p><button class="btn ghost" data-act="tab" data-tab="nopet">${S.pets.length?'Újabb állatot keresek':'Még nincs állatom'}</button></p>`}
function heroHtml(p){const st=stageOf(p),size=sizeOf(p),sex={him:'hím',nosteny:'nőstény'}[p.sex];
  return`<section class="hero"><div class="who">${ava(p,1)}<div style="min-width:0"><h1>${esc(petName(p))}</h1>
   <div class="meta">${esc([p.name?speciesLabel(p).toLowerCase():'',breedLabel(p),size?SIZE_HU[size]:'',sex,p.count?p.count+' db':'',p.tankL?fmtKg(p.tankL)+' literes akvárium':''].filter(Boolean).join(', '))}</div>
   <div class="meta"><b>${fmtAge(p)}</b>${p.est?' (becsült)':''}${st?', '+stHU(p,st).toLowerCase():''}</div>${hyTxt(p)?`<div class="meta hy">${hyTxt(p)} (becslés)</div>`:''}</div>
   <button class="edit" data-act="petEdit" data-id="${p.id}" aria-label="Profil szerkesztése">${ic('pen')}</button></div>${trail(p)}</section>`}
function vProfile(){const p=S.pets.find(x=>x.id===profId);if(!p){tab='pets';return vPets()}
  const cur=pet();
  return`<button class="btn text back" data-act="tab" data-tab="pets">‹ Állataim</button>${heroHtml(p)}
  ${cur&&cur.id===p.id?'<p class="sub" style="margin-top:12px">Most őt nézed. A Főoldalon, az Életúton, a Gondozásban és az Egészségben is az ő adatait látod.</p>':`<p style="margin-top:14px"><button class="btn" data-act="petUse" data-id="${p.id}">Ezt az állatot nézem</button></p>`}
  ${isFishPet(p)?`<p><button class="btn ghost" data-act="fishAdd" data-id="${p.id}">Halfaj hozzáadása ehhez az akváriumhoz</button></p>`:''}
  ${adultNote(p)}${morphNote(p)}<p><button class="btn ghost" data-act="profAi" data-id="${p.id}">Kérdezd a Tanácsadót</button></p>`}
/* v100 (tesztelői javaslat, #44): felnőttkori méret tájékoztatásként – figyelmeztetés nélkül (a források és az egyedek szórnak). Forrás: SRC.chewyBeardieSize */
const ADULT_SIZE={agama:{t:'kb. 45–60 cm (orrtól a farok végéig), 300–550 g',src:'chewyBeardieSize'}};
function adultNote(p){const a=ADULT_SIZE[p.species];if(!a)return'';
  return`<div class="card" style="margin:14px 0" id="adultNote"><b>Felnőttkori méret (tájékoztató)</b><p style="margin:6px 0 0">A felnőtt szakállas agáma általában ${a.t}. A hím többnyire nagyobb. Egyedenként eltérhet.</p><p class="sub" style="margin:8px 0 0">Forrás: <a href="${esc(SRC[a.src][1])}" target="_blank" rel="noopener noreferrer">${esc(SRC[a.src][0])}</a></p></div>`}
/* v92: morphhoz kötött tudnivaló (szakállas agáma) – forrás: MorphMarket közösségi összesítő (tenyésztők), lásd SRC.mmIssues */
const MORPH_NOTE={agama:{Silkback:'A silkback bőre pikkelyek nélkül sérülékenyebb. A bőr krémezése, olajozása tenyésztők között vitatott: túlzásba víve többet árthat, mint használ. Bőrprobléma esetén egzotikus állatorvoshoz fordulj.',Translucent:'Egyes translucent vonalakban remegés, görcsroham és más idegrendszeri tünet fordult elő, főleg szoros beltenyésztés mellett. Vásárláskor kérdezz rá a származásra.'}};
function morphNote(p){const N=MORPH_NOTE[p.species];if(!N)return'';const all=[p.breed,...(p.morphs||[])].filter(m=>N[m]);if(!all.length)return'';
  return`<div class="card" style="margin:14px 0"><b>A morphjáról</b>${all.map(m=>`<p style="margin:6px 0 0"><b>${esc(m)}:</b> ${N[m]}</p>`).join('')}<p class="sub" style="margin:8px 0 0">Forrás: <a href="${esc(SRC.mmIssues[1])}" target="_blank" rel="noopener noreferrer">${esc(SRC.mmIssues[0])}</a></p></div>`}
/* v80 (tesztelői javaslat, dec. 1.): állat nélkül a többi fül ne a kezdőképernyőt ismételje, hanem mondja meg, mi a teendő */
const NEED_T={path:'Életút',ai:'Tanácsadó',hub:'Gondozás',health:'Egészség',food:'Táplálkozás',care:'Tartás és nevelés',prod:'Ajánlott termékek',cost:'Költségnapló',walk:'Sétanapló'};
function vNeedPet(){return`<h1>${NEED_T[tab]||'Petavira'}</h1><div class="card needpet" style="margin-top:14px"><p>Ehhez előbb mutasd be az állatodat. Ha tudjuk, ki ő és hány éves, mindent rá szabunk.</p>
  <p><button class="btn" data-act="petNew">Állat felvétele</button></p><p><button class="btn ghost" data-act="tab" data-tab="nopet">Még nincs állatom</button></p>${cloud.state==='sync'?'<p class="hint">Keressük a korábban mentett adataidat…</p>':''}</div>`}
function vHome(p){
  const st=stageOf(p),items=buildItems(p),due=dueList(p,items),t=today();
  const soon=S.events.filter(e=>e.petId===p.id&&e.kind==='own'&&D(e.date)>=t&&D(e.date)-t<=30*DAY).sort((a,c)=>a.date<c.date?-1:1);
  const tips=tipsFor(p,st),size=sizeOf(p),par=parDue(p).filter(x=>x.date-t<=30*DAY),wc=wcDue(p),sk=stockDue(p),rem=remsOf(p).map(r=>[r,remNext(r)]).filter(([,d])=>d&&d-t<=30*DAY).sort((a,c)=>a[1]-c[1]);
  const sex={him:'hím',nosteny:'nőstény'}[p.sex];
  return`${annivHtml(p)}${p.lastStage&&st&&p.lastStage!==st?`<div class="banner"><div style="flex:1">${esc(petName(p))} ${STAGE_LETT[st]||'új életszakaszba lépett'}! Mostantól ehhez a korhoz igazítjuk a teendőket és a tippeket.</div><button class="btn small" data-act="stageAck">Rendben</button></div>`:''}
  <section class="hero mini"><div class="who">${ava(p)}<div style="min-width:0"><h1>${esc(petName(p))}</h1><div class="meta"><b>${fmtAge(p)}</b>${p.est?' (becsült)':''}${st?', '+stHU(p,st).toLowerCase():''}</div></div>
   <button class="profbtn" data-act="profOpen" data-id="${p.id}">Profil ›</button></div></section>${flagHtml(FLAG[gkey(p)]?gkey(p):p.species)}${aqWarn(p,'homeAq')}
  <h2>Teendők és emlékeztetők</h2>
  ${due.length||soon.length||par.length||wc||rem.length||sk?`<ul class="tasks">${due.map(i=>`<li class="${statusOf(i)}"><div><b>${esc(i.m.t)}</b><span class="when">${whenText(i)}</span>${tags(i.m)}</div><button class="btn small" data-act="tick" data-key="${i.m.key}">Megvolt</button></li>`).join('')}${wc?`<li class="${wc<t?'late':''}" id="wcDue"><div><b>Itt az ideje egy kis vízcserének</b><span class="when">${fmtDate(wc)}${wc<t?', már lejárt':''}</span></div><button class="btn small" data-act="wcNew">Rögzítés</button></li>`:''}
   ${par.map(x=>`<li class="${x.date<t?'late':''}"><div><b>${PAR_SHORT[x.t]} esedékes</b><span class="when">${fmtDate(x.date)}${x.date<t?', már lejárt':''}</span></div><button class="btn small" data-act="parNew" data-t="${x.t}">Rögzítés</button></li>`).join('')}
   ${sk?`<li class="${sk.left<=0?'late':''}" id="stockDue"><div><b>${stockMsg(p,sk)}</b><span class="when">${esc(p.stock.name||'')}${p.stock.name?' · ':''}várhatóan ${fmtDate(sk.end)}</span></div><button class="btn small" data-act="stockNew">Új zsák</button></li>`:''}${rem.map(([r,d])=>`<li class="${d<t?'late':''}"><div><b>${esc(r.title)}</b><span class="when">${remWhen(d,t)}</span></div><button class="btn small" data-act="remDone" data-id="${r.id}">Kész</button></li>`).join('')}${soon.map(e=>`<li><div><b>${(EVCAT[e.cat]||EVCAT.other)[0]} ${esc(e.title)}</b><span class="when">${fmtDate(D(e.date))}</span></div><button class="btn ghost small" data-act="evEdit" data-id="${e.id}">Megnyitás</button></li>`).join('')}</ul>`
   :'<p class="sub">A következő 30 napban nincs esedékes teendő. A teljes tervet az Életút fülön látod.</p>'}
  ${watchHtml(p)}<h2>Tippek ${st?stHU(p,st).toLowerCase()+' korra':TIPS[p.species]?'a tartáshoz':'a kezdéshez'}</h2>
  <ul class="tips">${tips.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
  <button class="btn ghost" style="margin-top:6px" data-act="tab" data-tab="ai">Kérdezd a Tanácsadót</button>
  ${PLACES[p.species]?`<div class="hub"><button id="homePlaces" data-act="tab" data-tab="places"><i>${ic('pin')}</i><span><b>Állatbarát helyek</b><small>${PLACES_TXT[p.species].s}</small></span></button></div>`:''}${infoNote('home',p)}`}
function vPath(p){
  const b=D(p.birth),L=limitsFor(p),arr=buildItems(p);
  S.events.filter(e=>e.petId===p.id&&e.kind==='own').forEach(e=>arr.push({own:e,date:D(e.date)}));
  arr.push({birth:1,date:b},{now:1,date:today()});
  /* halaknál a rögzített vízcserék és a következő esedékes vízcsere is az idővonalra kerül */
  if(grp(p)==='hal'){recs(p,'wchg').forEach(e=>arr.push({wc:e,date:D(e.date)}));const n=wcNext(p);if(n)arr.push({wcn:1,date:n})}
  if(L)L.forEach((m,i)=>arr.push({stage:STAGES[i+1],date:addM(b,m)}));
  const ord=x=>x.birth?0:x.stage?1:x.now?3:x.pending||x.wcn?4:2;
  arr.sort((a,c)=>a.date-c.date||ord(a)-ord(c));
  const row=x=>{
    if(x.birth)return`<li class="stage">${hatch(p)?(p.est?'Becsült kelés':'Kelés'):p.est?'Becsült születés':'Születés'}<small>${fmtDate(x.date)}</small></li>`;
    if(x.stage)return`<li class="stage">${STAGE_START[x.stage]}<small>${x.date>today()?'várhatóan ':''}${fmtDate(x.date)}</small></li>`;
    if(x.now)return`<li class="today" id="tlToday">${BALL}Ma</li>`;
    if(x.own){const e=x.own,c=EVCAT[e.cat]||EVCAT.other;return`<li class="it own"><div class="card"><b>${c[0]} ${esc(e.title)}</b><span class="when">${fmtDate(x.date)}, ${c[1].toLowerCase()}</span>${e.note?`<p>${esc(e.note)}</p>`:''}<div class="acts"><button class="btn text" data-act="evEdit" data-id="${e.id}">Szerkesztés</button></div></div></li>`}
    if(x.wc)return`<li class="it done wc"><span>Részleges vízcsere${x.wc.pct?`, ${esc(x.wc.pct)}%`:''}</span><small>${fmtDate(x.date)}</small></li>`;
    if(x.wcn){const late=x.date<today(),soon=x.date-today()<=DAY;return`<li class="it ${late?'late':soon?'now':'later'}" id="tlWc"><div class="card"><b>Itt az ideje egy kis vízcserének</b><span class="when">${fmtDate(x.date)}${late?', már lejárt':''}</span><div class="acts"><button class="btn small${soon?'':' ghost'}" data-act="wcNew">Rögzítés</button></div></div></li>`}
    const s=statusOf(x),m=x.m;
    if(x.done)return`<li class="it done"><div class="card"><b>${esc(m.t)}</b><span class="when">${fmtDate(x.date)}</span>${x.done.note?`<p>${esc(x.done.note)}</p>`:''}${tags(m)}<div class="acts"><span class="ok">✓ Megvolt</span><button class="btn text" data-act="untick" data-id="${x.done.id}">Visszavonás</button></div></div></li>`;
    return`<li class="it ${s}"><div class="card"><b>${esc(m.t)}</b><span class="when">${s==='missed'?'Ha megvolt, jelöld be.':whenText(x)}</span><p>${esc(m.d)}</p>${tags(m)}<div class="acts"><button class="btn small${s==='later'||s==='missed'?' ghost':''}" data-act="tick" data-key="${m.key}">Megvolt</button></div></div></li>`};
  return`<h1>Életút</h1>
  <p class="sub" style="margin-top:6px">${esc(petName(p))} életének fontos pillanatai és a saját bejegyzéseid, időrendben.${p.est?' A születési dátum becsült, ezért az időpontok hozzávetőlegesek.':''}</p>
  <ul class="tl">${arr.map(row).join('')}</ul>
  <p class="note">A mérföldkövek tájékoztató jellegűek, a magyarországi előírások és az általános ajánlások alapján.</p>${infoNote('path',p,1)}`}
let hTab='vacc';
const delBtn=id=>`<button class="btn text" data-act="recDel" data-id="${id}">Törlés</button>`;
function chart(l,p,o){ /* l: régi → új; o: {num, txt, lab} – v96: a testhossz-görbéhez is (a kg mezőbe tett értékkel) */
  o=o||{};const N=o.num||(v=>wNum(p,v)),T=o.txt||(v=>wTxt(p,v));
  if(l.length<2)return'<p class="sub" style="margin:10px 0 0">Legalább két mérés kell a grafikonhoz.</p>';
  l=l.slice(-24);const W=320,H=150,px=40,pr=10,pt=12,pb=24,xs=l.map(e=>+D(e.date)),ys=l.map(e=>e.kg),hi=Math.max(...ys),lo=Math.min(...ys);
  const x0=xs[0],x1=xs[xs.length-1]===x0?x0+DAY:xs[xs.length-1],pad=(hi-lo)*.15||hi*.05,y0=lo-pad,y1=hi+pad;
  const X=x=>px+(x-x0)/(x1-x0)*(W-px-pr),Y=y=>pt+(1-(y-y0)/(y1-y0))*(H-pt-pb),pts=l.map((e,k)=>[X(xs[k]).toFixed(1),Y(e.kg).toFixed(1)]);
  const grid=v=>`<line x1="${px}" x2="${W-pr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--line)"/><text x="${px-6}" y="${(Y(v)+4).toFixed(1)}" text-anchor="end">${N(v)}</text>`;
  return`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.lab||'Súlygörbe'}: ${l.length} mérés, ${T(ys[0])}-tól ${T(ys[ys.length-1])}-ig" font-size="11" fill="var(--muted)">
  ${grid(hi)}${hi!==lo?grid(lo):''}<polyline points="${pts.map(q=>q.join(',')).join(' ')}" fill="none" stroke="var(--brand)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
  ${pts.map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="3.5" fill="var(--card)" stroke="var(--brand)" stroke-width="2"/>`).join('')}
  <text x="${px}" y="${H-6}">${fmtDate(D(l[0].date))}</text><text x="${W-pr}" y="${H-6}" text-anchor="end">${fmtDate(D(l[l.length-1].date))}</text></svg>`}
/* ---------- terráriumnapló (hőmérséklet, páratartalom, UVB-csere) ----------
   A mérések: S.events, kind:'terra' {date, tod:'d'|'n', hot?, cool?, water?, hum?}; egy napra és napszakra egy mérés.
   Az UVB-csere a meglévő 'uvb' mérföldkő (kind:'ms'); az emlékeztető időköze állatonként állítható (p.uvbM: 6, 9 vagy 12 hónap).
   TERRA: célértékek az útmutatók forrásaiból (petvia-utmutatok-2-gyikok.md, petvia-utmutatok-2-teknosok.md), a források tartományainak
   egyesítésével; a sütkérezőhelynél a levegő és a felület hőmérséklete együtt. [a,b] tartomány, [a,null] alsó határ, [a] hozzávetőleges
   érték (nincs jelzés). night: éjszakai hőmérséklet; nhum, nwater: éjszakai pára és víz. Ahol nincs sor, ott nincs célérték. */
const TERRA={
 leopardgekko:{hot:[28,36],cool:[21,26],hum:[30,40],night:[18,null]},
 zsirfarkugekko:{hot:[26,34],cool:[20,25],hum:[50,80],night:[17,25]},
 agama:{hot:[38,42],cool:[22,26],hum:[30,60],night:[20,null]}, /* v101 (tesztelői javaslat): RSPCA – meleg vég 38–42 °C, hűvös vég 22–26 °C */
 vitorlasgekko:{hot:[26,29],cool:[20,24],hum:[40,80],night:[18,22]},
 nappaligekko:{hot:[29,32],cool:[25,28],hum:[40,75],night:[21,25]},
 sisakoskameleon:{hot:[29],cool:[22,25],hum:[40,60],night:[13,18],nhum:[80,100]},
 parduckameleon:{hot:[29,35],cool:[22,25],hum:[50,80],night:[15,21],nhum:[75,100]},
 keknyelvuszkink:{hot:[30,46],cool:[21,27],hum:[40,60],night:[20,22]},
 zoldleguan:{hot:[33,50],cool:[24,31],hum:[60,80],night:[23,28]},
 viziagama:{hot:[32,35],cool:[25,30],hum:[60,90],night:[21,25]},
 gorogteknos:{hot:[30,35],cool:[20,30],hum:[40,75],night:[18,null]},
 morteknos:{hot:[30,35],cool:[20,30],night:[18,null]},
 szegelyesteknos:{hot:[30,35],cool:[18,30],night:[18,null]},
 sarkantyusteknos:{hot:[38,41],cool:[27,32],night:[21,null],note:'A célértékek a fiatal, bent tartott teknősre vonatkoznak.'},
 szenesteknos:{hot:[32,35],cool:[24,29],hum:[70,90],night:[20,null]},
 diszteknos:{hot:[30,40],water:[22,26],nwater:[20,null]},
 'diszteknos:hiero':{hot:[29],water:[22,26]},
 'diszteknos:pezsma':{hot:[29,32],water:[22,26]},
 kiralypiton:{hot:[30,32],cool:[22,27],hum:[50,80],night:[21,26]},
 kukoricasiklo:{hot:[28,32],cool:[20,27],hum:[40,75],night:[16,24]},
 kiralyboa:{hot:[30,32],cool:[24,26],hum:[55,75],night:[20,24]},
 szivarvanyosboa:{hot:[30,32],cool:[26,29],hum:[70,90],night:[21,24]},
 homokiboa:{hot:[34,35],cool:[26,28]},
 tejsiklo:{hot:[29,32],cool:[23,27],hum:[40,60],night:[21,23]},
 patkanysiklo:{hot:[29,32],cool:[22,25],hum:[50,70]},
 szalagossiklo:{hot:[28,32],cool:[22,27],hum:[35,60],night:[16,24]},
 hazikigyo:{hot:[32],cool:[21,24],hum:[40,60]},
 torpepiton:{hot:[29,38],cool:[24,27],hum:[20,80]},
 zoldfapiton:{hot:[27,31],cool:[21,26],hum:[40,70],night:[20,22]},
 /* kétéltűek (petvia-utmutatok-3b-keteltuek.md): vízi fajoknál csak vízhőmérséklet; ahol nincs sütkérezőhely, egyetlen hőmérséklet („cool" mező);
    [null,b]: csak felső határ */
 axolotl:{water:[10,22],note:'A források szerint 16–18 °C körül érzi magát a legjobban; 24 °C fölött túlmelegszik.'},
 torpekarmosbeka:{water:[18,27]},
 bordasgote:{water:[null,23],note:'Az egyik forrás 19–23 °C-ot ír a legjobbnak, egy másik szerint 21 °C alatt kell tartani; a hideget jól tűri.'},
 tuzhasugote:{water:[14,24],note:'Az egyik forrás szerint már 23 °C fölött kerülendő a meleg.'},
 'levelibeka:korall':{hot:[29,35],cool:[24,29],hum:[30,70],night:[18,24]},
 'levelibeka:vorosszemu':{cool:[24,27],hum:[60,90],night:[21,24],note:'Két forrás szerint ne menjen 27 °C fölé; mások nappalra 29 °C-ig írják.'},
 'unka:kinai':{cool:[18,28],hum:[50,80],night:[16,null],note:'A vízre a források nem adnak külön célértéket: szobahőmérsékletű legyen.'},
 'unka:voroshasu':{cool:[18,28],note:'A vízre a forrás nem ad külön célértéket: szobahőmérsékletű legyen.'},
 nyilmeregbeka:{cool:[21,27],hum:[70,100],night:[20,27],note:'28 °C fölött a meleg halálos lehet.'},
 szarvasbeka:{cool:[24,29],hum:[70,80],night:[21,24]},
 tigrisszalamandra:{cool:[10,24],hum:[70],note:'A hűvöset jobban tűri, mint a meleget: a források szerint tartósan 25–27 °C fölött veszélybe kerül.'}};
/* 4/b kör: a gerinctelenek célértékei. A madárpókfajoknál a hőmérséklet a források tartományait fogja össze (20–30 °C), a fajra szabott érték az útmutatóban áll. */
Object.assign(TERRA,{madarpok:{cool:[21,30],hum:[60,75]},
 ugropok:{cool:[20,29],hum:[40,75],note:'A források eltérnek: a tartási útmutató 20–24 °C-ot, a kereskedői forrás nappalra 24–29 °C-ot ír.'},
 csaszarskorpio:{hot:[29,32],cool:[26,28],hum:[60,90]},
 imadkozosaska:{cool:[20,25],note:'Az igény fajonként eltér: nézz utána a saját fajodnak.'},
 achatcsiga:{cool:[20,25],hum:[70,90],note:'Az állatorvosi forrás szerint 21–23 °C az ideális; 18 °C alá ne hűljön, és 29 °C fölé ne melegedjen.'}});
Object.keys(MP).forEach(k=>TERRA['madarpok:'+k]=Object.assign({note:'A célérték a források tartományait fogja össze; a fajra szabott értékek az útmutatóban vannak.'},MP[k].T));
Object.keys(BS).forEach(k=>TERRA['botsaska:'+k]=BS[k].T);
const TF={hot:['Meleg pont','°C'],cool:['Hűvös oldal','°C'],water:['Víz','°C'],hum:['Páratartalom','%']};
const hasTerra=p=>['hullo','keteltu','gerinctelen'].includes(grp(p));
const AMB=new Set(['levelibeka:vorosszemu','nyilmeregbeka','szarvasbeka','tigrisszalamandra','madarpok','ugropok','botsaska','imadkozosaska','achatcsiga']); /* nincs sütkérezőhely: egyetlen hőmérséklet */
const terraKind=p=>({vizi:'viz',viziteknos:'vt'})[kitOf(p)]||(p.species==='unka'?'fv':AMB.has(gkey(p))||AMB.has(p.species)?'amb':'sz');
const terraFields=p=>({viz:['water'],vt:['hot','water'],sz:['hot','cool','hum'],amb:['cool','hum'],fv:['cool','water','hum']})[terraKind(p)];
const tLabel=(p,f)=>{const k=terraKind(p);return f==='hot'&&k==='vt'?'Napozóhely':f==='cool'&&k==='amb'?'Hőmérséklet':f==='cool'&&k==='fv'?'Levegő':TF[f][0]};
const htName=(p,k)=>k==='terra'&&terraKind(p)==='viz'?'Vízhőmérséklet':HT[k];
const tNum=v=>String(Math.round(v*10)/10).replace('.',',');
const tNight=(T,f)=>{const r=f==='hum'?T.nhum:f==='water'?T.nwater||T.water:T.night;if(!r)return null;const d=T[f];return r.length===2&&r[1]==null&&d&&d.length===2&&d[1]!=null&&d[1]>r[0]?[r[0],d[1]]:r}; /* csak alsó határú éjszakai célnál a felső határ a nappali felső érték (következtetés, nem forrásadat) */
const tRange=(T,f,tod)=>!T?null:tod==='n'?tNight(T,f):T[f]||null;
const tCapped=T=>!!T&&['hot','cool','water'].some(f=>{const r=f==='water'?T.nwater:T.night,n=tNight(T,f);return r&&r[1]==null&&n&&n[1]!=null&&T[f]});
const tSwap=e=>e.hot!=null&&e.cool!=null&&(e.tod==='n'?e.cool-e.hot>=2:e.cool>e.hot); /* éjjel, kikapcsolt fűtésnél a két oldal közel azonos lehet */
const TBAD={lo:'alacsony',hi:'magas'};
const tGoal=r=>!r?'':r.length===1?`kb. ${tNum(r[0])}`:r[0]==null?`legfeljebb ${tNum(r[1])}`:r[1]==null?`legalább ${tNum(r[0])}`:`${tNum(r[0])}–${tNum(r[1])}`;
const tStat=(v,r)=>!r||r.length===1||v==null?'':v<r[0]?'lo':r[1]!=null&&v>r[1]?'hi':'ok';
const TSTAT={ok:'<span class="tag ok">célon belül</span>',lo:'<span class="tag off">alacsony</span>',hi:'<span class="tag off">magas</span>'};
function tChart(l,ser,unit,fmt=tNum){ /* l: régi → új; ser: [[kulcs, felirat], …], legfeljebb két vonal */
  const use=l.filter(e=>ser.some(([k])=>e[k]!=null)),vals=ser.flatMap(([k])=>use.map(e=>e[k]).filter(v=>v!=null));
  if(use.length<2||!ser.some(([k])=>use.filter(e=>e[k]!=null).length>1))return'';
  const W=320,H=150,px=38,pr=10,pt=10,pb=22,xs=use.map(e=>+D(e.date)),x0=xs[0],x1=xs[xs.length-1]||x0+1;let lo=Math.min(...vals),hi=Math.max(...vals);if(hi===lo){hi+=1;lo-=1}
  const X=x=>px+(x1===x0?.5:(x-x0)/(x1-x0))*(W-px-pr),Y=y=>pt+(1-(y-lo)/(hi-lo))*(H-pt-pb);
  const grid=v=>`<line x1="${px}" x2="${W-pr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--line)"/><text x="${px-6}" y="${(Y(v)+4).toFixed(1)}" text-anchor="end">${fmt(v)}</text>`;
  const line=([k],n)=>{const q=use.map((e,j)=>e[k]==null?null:[X(xs[j]).toFixed(1),Y(e[k]).toFixed(1)]).filter(Boolean),c=n?'var(--muted)':'var(--brand)';
    return q.length?`${q.length>1?`<polyline points="${q.map(z=>z.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"${n?' stroke-dasharray="6 5"':''}/>`:''}${q.map(z=>`<circle cx="${z[0]}" cy="${z[1]}" r="3.5" fill="var(--card)" stroke="${c}" stroke-width="2"/>`).join('')}`:''};
  return`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${ser.map(x=>x[1]).join(' és ')}: ${use.length} mérés, ${fmt(lo)} és ${fmt(hi)}${unit?' '+unit:''} között" font-size="11" fill="var(--muted)">${grid(hi)}${grid(lo)}${ser.map(line).join('')}
  <text x="${px}" y="${H-6}">${fmtDate(D(use[0].date))}</text><text x="${W-pr}" y="${H-6}" text-anchor="end">${fmtDate(D(use[use.length-1].date))}</text></svg>
  <div class="leg">${ser.map(([k,n],j)=>`<span><i${j?' class="b"':''}></i>${n}${unit?` (${unit})`:''}</span>`).join('')}</div>`}
function uvbHtml(p){
  if(terraKind(p)==='viz')return'';
  const def=(MS[p.species]||MS.egyeb).some(m=>m.key==='uvb');
  if(!def&&!p.uvbOn)return`<h2>UVB-fényforrás</h2><p class="sub">Ha használsz UVB-fényforrást, itt követheted a cseréjét: az app emlékeztet, amikor esedékes.</p><button class="btn ghost" data-act="uvbOn">UVB-csere követése</button>`;
  const it=buildItems(p).filter(i=>i.m.key==='uvb'),done=it.filter(i=>i.done).sort((a,c)=>c.date-a.date),last=done[0],next=it.find(i=>i.pending),late=!!(last&&next&&next.date<today());
  return`<h2>UVB-fényforrás cseréje</h2><div class="card" id="uvbCard">${last?`<p style="margin:0"><b>Utolsó csere:</b> ${fmtDate(last.date)}${last.done.note?', '+esc(last.done.note):''}</p>${next?`<p class="${late?'err':'sub'}" id="uvbNext">Következő: ${fmtDate(next.date)}${late?', már lejárt':''}</p>`:''}`:'<p class="sub" style="margin:0">Még nincs rögzített csere. Rögzítsd az utolsót, és az app emlékeztet a következőre.</p>'}
  <div class="f"><span>Emlékeztető a csere után</span>${radio('uvbM',[['6','6 hónap'],['9','9 hónap'],['12','12 hónap']],String(p.uvbM||12))}</div>
  <button class="btn small" data-act="tick" data-key="uvb">Csere rögzítése</button>
  ${done.length?`<ul class="list" style="margin-top:8px">${done.slice(0,6).map(i=>`<li><div style="flex:1;min-width:0">${fmtDate(i.date)}${i.done.note?`<span class="when">${esc(i.done.note)}</span>`:''}</div><button class="btn text" data-act="untick" data-id="${i.done.id}">Törlés</button></li>`).join('')}</ul>`:''}</div>
  <p class="sub" style="margin-top:10px">Az UVB-kibocsátás akkor is csökken, ha a lámpa még világít. Az időközt a gyártó ajánlása szerint állítsd be.${def?'':' <button class="btn text" style="padding:0;min-height:0" data-act="uvbOff">Követés kikapcsolása</button>'}</p>`}
function terraHtml(p){
  const T=TERRA[gkey(p)],F=terraFields(p),tod=e=>e.tod||'d',l=recs(p,'terra').sort((a,c)=>a.date<c.date?1:a.date>c.date?-1:tod(a)===tod(c)?0:tod(a)==='n'?-1:1),day=[...l].filter(e=>tod(e)==='d').reverse();
  const cell=(e,f)=>{const v=e[f],r=tRange(T,f,tod(e)),u=TF[f][1];return`<div><span class="when">${tLabel(p,f)}</span><div class="num">${v==null?'–':tNum(v)+' '+u}</div>${r?`<span class="when">cél: ${tGoal(r)} ${u}</span>`:''}${TSTAT[tStat(v,r)]||''}</div>`};
  const SWAP='A hűvös oldal melegebb a meleg pontnál. Ellenőrizd a mérést, és azt, hogy nem cserélted-e fel a két értéket.';
  const block=(e,id,n)=>e?`<div id="${id}"><span class="when">Utolsó ${n} mérés: ${fmtDate(D(e.date))}</span><div class="tv" style="margin:8px 0 4px">${F.map(f=>cell(e,f)).join('')}</div>${tSwap(e)?`<p class="err">${SWAP}</p>`:''}</div>`:'';
  const lastD=l.find(e=>tod(e)==='d'),lastN=l.find(e=>tod(e)==='n');
  const ngoal=f=>{const raw=f==='hum'?T.nhum:f==='water'?T.nwater:T.night;if(raw&&raw.length===2&&raw[1]==null&&T[f])return`, éjjel legalább ${tNum(raw[0])} ${TF[f][1]}`;/* v89: csak alsó határú éjszakai cél (tesztelői jelzés) */const n=tRange(T,f,'n');return n&&n!==T[f]?`, éjjel ${tGoal(n)} ${TF[f][1]}`:''};
  const goals=T?`<h2>Célértékek</h2><ul class="list" id="tGoals">${F.filter(f=>T[f]).map(f=>`<li><div style="flex:1"><b>${tLabel(p,f)}</b><span class="when">nappal ${tGoal(T[f])} ${TF[f][1]}${ngoal(f)}</span></div></li>`).join('')}</ul>${T.note?`<p class="sub" style="margin-top:8px">${T.note}</p>`:''}<p class="sub" style="margin-top:8px">${F.includes('hot')?`${terraKind(p)==='vt'?'A napozóhely':'A meleg pont (a sütkérezőhely)'} célértéke a levegő és a felület hőmérsékletét együtt fedi le; a részletek`:'A részletek'} az útmutatóban vannak (Gondozás → Tartás és nevelés → Otthon).${tCapped(T)?' Éjszakára a források csak alsó határt adnak.':''}</p>`
    :'<p class="sub" id="tNoGoal" style="margin-top:14px">Ehhez a fajhoz az appban még nincs célérték. A méréseidet így is rögzítheted, és a változásukat a grafikonon követheted.</p>';
  const row=e=>F.filter(f=>e[f]!=null).map(f=>{const st=TBAD[tStat(e[f],tRange(T,f,tod(e)))];return`${tLabel(p,f).toLowerCase()} ${tNum(e[f])} ${TF[f][1]}${st?` <span class="tbad">(${st})</span>`:''}`}).join(', ')+(tSwap(e)?' <span class="tbad">– ellenőrizd a mérést</span>':'');
  return`<div class="card" style="margin-top:14px" id="tLast">${l.length?block(lastD,'tLastD','nappali')+(lastD&&lastN?'<div style="height:10px"></div>':'')+block(lastN,'tLastN','éjszakai'):'<p class="sub" style="margin:0">Még nincs rögzített mérés.</p>'}</div>
  <p style="margin-top:12px"><button class="btn" data-act="terraNew">Mérés rögzítése</button></p>
  ${day.length>1?`<h2>Nappali mérések</h2><div class="card" id="tCharts">${tChart(day,F.filter(f=>f!=='hum').map(f=>[f,tLabel(p,f)]),'°C')}${F.includes('hum')?tChart(day,[['hum',TF.hum[0]]],'%'):''}</div>`:''}
  ${goals}
  ${l.length?`<h2>Mérések</h2><ul class="list" id="tList">${l.slice(0,14).map(e=>`<li><div style="flex:1;min-width:0"><b>${fmtDate(D(e.date))}, ${tod(e)==='n'?'éjjel':'nappal'}</b><span class="when">${row(e)}</span></div>${delBtn(e.id)}</li>`).join('')}</ul>`:''}
  ${uvbHtml(p)}${T?srcBox(p,'care'):''}
  <p class="sub" style="margin-top:14px">A célértékek tájékoztató jellegűek. Ha az értékek tartósan a célon kívül vannak, vagy az állat viselkedése megváltozik, kérj tanácsot a fajhoz értő állatorvostól.</p>`}
function vHealth(p){
  const t=today(),tabs=htFor(p);let b='';if(!tabs.includes(hTab))hTab=tabs[0];
  if(hTab==='vacc'){
    const it=buildItems(p).filter(i=>VACC.has(i.m.key)).sort((a,c)=>a.date-c.date),pend=it.filter(i=>i.pending);
    const got=[...it.filter(i=>i.done).map(i=>({d:i.done.date,t:i.m.t,n:i.done.note,ms:i.done.id})),...recs(p,'own').filter(e=>e.cat==='vacc').map(e=>({d:e.date,t:e.title,n:e.note,ev:e.id}))].sort((a,c)=>a.d<c.d?1:-1);
    const none={eger:'Egérnél nincs rutinszerű védőoltás.',patkany:'Patkánynál nincs rutinszerű védőoltás.',futoeger:'Futóegérnél nincs rutinszerű védőoltás.',degu:'Degunál nincs rutinszerű védőoltás.',torpesun:'Törpesünnél nincs rutinszerű védőoltás.',cukormokus:'Cukormókusnál nincs rutinszerű védőoltás.',tuskeseger:'Tüskésegérnél nincs rutinszerű védőoltás.',csikosfueger:'Csíkos fűegérnél nincs rutinszerű védőoltás.',torpeeger:'Törpeegérnél nincs rutinszerű védőoltás.',torpepele:'Törpepelénél nincs rutinszerű védőoltás.',csincsilla:'Csincsillánál nincs rutinszerű védőoltás.',tengerimalac:'Tengerimalacnál nincs rutinszerű védőoltás.',horcsog:'Hörcsögnél nincs rutinszerű védőoltás.',egyeb:'Az oltási igényt a fajhoz értő állatorvos határozza meg.'}[p.species]||'Most nincs várható oltás a tervben.';
    b=`<h2>Esedékes és várható</h2>${pend.length?`<ul class="tasks">${pend.map(i=>`<li class="${statusOf(i)}"><div><b>${esc(i.m.t)}</b><span class="when">${statusOf(i)==='missed'?'Ha megvolt, jelöld be.':whenText(i)}</span>${tags(i.m)}</div><button class="btn small" data-act="tick" data-key="${i.m.key}">Megvolt</button></li>`).join('')}</ul>`:`<p class="sub">${none}</p>`}
    <h2>Beadott oltások</h2>${got.length?`<ul class="tasks">${got.map(g=>`<li><div><b>${esc(g.t)}</b><span class="when">${fmtDate(D(g.d))}${g.n?', '+esc(g.n):''}</span></div>${g.ms?`<button class="btn text" data-act="untick" data-id="${g.ms}">Visszavonás</button>`:`<button class="btn text" data-act="evEdit" data-id="${g.ev}">Szerkesztés</button>`}</li>`).join('')}</ul>`:'<p class="sub">Még nincs rögzített oltás.</p>'}
    <p style="margin-top:12px"><button class="btn ghost" data-act="evNew" data-cat="vacc">Egyéb oltás rögzítése</button></p>`}
  if(hTab==='par'){
    const all=recs(p,'par'),gen='A készítményt és az ismétlés gyakoriságát az állatorvos, illetve a készítmény tájékoztatója adja meg. ';
    const info={kutya:gen+'A veszettség elleni oltással együtt a féreghajtás is előírás (81/2002. FVM rendelet).',macska:gen+'Kutyáknak szánt készítményt soha ne használj macskán: egyes hatóanyagok (pl. a permetrin) a macskára mérgezők.',egyeb:'A parazitakezelés szükségességét a fajhoz értő állatorvos dönti el.'}[p.species]||'Ennél a fajnál nincs rutinszerű parazitakezelés: csak állatorvosi javaslatra kezeld. Kutyának vagy macskának szánt készítményt ne használj rajta.';
    b=Object.entries(PAR).map(([k,n])=>{const l=all.filter(e=>e.ptype===k),last=l[0],late=last&&last.next&&D(last.next)<t;
      return`<h2>${n}</h2><div class="card">${last?`<p><b>Utolsó kezelés:</b> ${fmtDate(D(last.date))}${last.product?', '+esc(last.product):''}</p><p class="${late?'err':'sub'}">${last.next?`Következő: ${fmtDate(D(last.next))}${late?', már lejárt':''}`:'Nincs beállított emlékeztető.'}</p>`:'<p class="sub">Még nincs rögzített kezelés.</p>'}
      <button class="btn small" data-act="parNew" data-t="${k}">Kezelés rögzítése</button>
      ${l.length?`<ul class="list" style="margin-top:8px">${l.slice(0,6).map(e=>`<li><div style="flex:1;min-width:0">${fmtDate(D(e.date))}<span class="when">${esc(e.product||'készítmény nincs megadva')}</span></div>${delBtn(e.id)}</li>`).join('')}</ul>`:''}</div>`}).join('')+`<p class="sub" style="margin-top:14px">${info}</p>`}
  if(hTab==='w'){
    const l=recs(p,'w'),last=l[0],prev=l[1],d=last&&prev?Math.round((last.kg-prev.kg)*1e4)/1e4:null;
    const diff=d===null?'':d?`, ${d>0?'+':'−'}${wTxt(p,Math.abs(d))} az előző méréshez képest`:', változatlan';
    const ls=lenSp(p)?l.filter(e=>e.cm>0):[],lab=lenSp(p)?lenLab(p):'',lc=ls.length>1?Math.round((ls[0].cm-ls[1].cm)*10)/10:null;
    const lenCard=ls.length?`<div class="card" id="lenCard" style="margin-top:14px"><b>${lab}</b><div class="num">${cmTxt(ls[0].cm)}</div><span class="when">${fmtDate(D(ls[0].date))}${lc===null?'':lc?`, ${lc>0?'+':'−'}${cmTxt(Math.abs(lc))} az előző méréshez képest`:', változatlan'}</span>${ls.length>1?chart([...ls].reverse().map(e=>({date:e.date,kg:e.cm})),p,{num:v=>String(Math.round(v*10)/10).replace('.',','),txt:cmTxt,lab:lab+'-görbe'}):''}</div>`:'';
    b=`<div class="card" style="margin-top:14px">${last?`<div class="num">${wTxt(p,last.kg)}</div><span class="when">${fmtDate(D(last.date))}${diff}</span>${chart([...l].reverse(),p)}`:'<p class="sub" style="margin:0">Még nincs rögzített mérés.</p>'}</div>${lenCard}
    <p style="margin-top:12px"><button class="btn" data-act="wNew">${lenSp(p)?'Mérés rögzítése':'Súly rögzítése'}</button></p>
    ${l.length?`<h2>Mérések</h2><ul class="list">${l.slice(0,12).map(e=>`<li><div style="flex:1"><b>${wTxt(p,e.kg)}${e.cm?` · ${cmTxt(e.cm)}`:''}</b><span class="when">${fmtDate(D(e.date))}</span></div>${delBtn(e.id)}</li>`).join('')}</ul>`:''}
    ${lenSp(p)?`<p class="sub" style="margin-top:14px" id="lenTip">A súlyt és a ${lab.toLowerCase()}t érdemes együtt követni: ha a súly gyorsan nő, a ${lab.toLowerCase()} viszont alig, elhízhat; ha a súlya csökken, kérj állatorvosi tanácsot. ${lenHow(p)}</p>`:''}
    <p class="sub" style="margin-top:14px">Hirtelen fogyás vagy hízás esetén kérj állatorvosi tanácsot.</p>`}
  if(hTab==='rem')b=remHtml(p);
  if(hTab==='terra')b=terraHtml(p);
  if(hTab==='water')b=waterHtml(p);
  if(hTab==='sym'){
    const l=recs(p,'sym');
    b=`<p class="note warn">Sürgős tünetnél (pl. légzési nehézség, görcs, mérgezés gyanúja, erős vérzés) azonnal fordulj állatorvoshoz vagy ügyelethez.</p><button class="btn" data-act="symNew">Tünet rögzítése</button>
    ${l.length?`<ul class="tasks" style="margin-top:14px">${l.map(e=>{const k=p.id+':sym:'+e.id,run=aiRun&&aiRun.key===k;return`<li style="display:block"><div class="row"><div style="flex:1;min-width:0"><b>${esc(e.text)}</b><span class="when">${fmtDate(D(e.date))}, ${SEV[e.sev]||'nincs besorolva'}</span></div>${delBtn(e.id)}</div>
      ${run?`<div class="aitext" id="aiOut" style="margin-top:8px">${esc(aiRun.text)||'Gondolkodom…'}</div><p style="margin:10px 0 0"><button class="btn ghost small" data-act="aiStop">Leállítás</button></p>`
      :e.ai?`<details class="acc" style="margin:8px 0 0"${e.id===symOpen?' open':''}><summary>Lehetséges okok (nem diagnózis)</summary><div class="aitext">${esc(e.ai)}</div>${skipHtml(e.aiSkip)}<small class="disc" style="margin-bottom:10px">${DISC}</small>${repHtml('s:'+e.id,{t:e.ai,sig:e.aiSig,rep:e.aiRep})}</details>`
      :`<p style="margin:8px 0 0"><button class="btn ghost small" data-act="symAi" data-id="${e.id}"${aiRun?' disabled':''}>Lehetséges okok kérése</button></p>`}${aiErr&&aiErr.key===k?`<p class="err">${esc(aiErr.t)}</p>`:''}</li>`}).join('')}</ul>`
    :'<p class="sub" style="margin-top:14px">Még nincs rögzített tünet. Mentéskor kérheted, hogy a Tanácsadó felsorolja a lehetséges okokat, és megírja, mire figyelj.</p>'}`}
  if(hTab==='vit')b=`<h2>Vitaminok és kiegészítők</h2><p>${vitFor(p)}</p>${aiBox(p,'vit','Személyre szabott ajánlás kérése')}<p class="sub" style="margin-top:12px">Az ajánlás típusokat és létező, Magyarországon kapható márkákat említ, adagolás nélkül. Mielőtt bármit adnál, egyeztess az állatorvossal.</p>`;
  if(hTab==='vet'){
    const l=recs(p,'own').filter(e=>e.cat==='vet');
    b=`<p style="margin-top:14px"><button class="btn" data-act="evNew" data-cat="vet">Látogatás rögzítése</button></p>
    ${l.length?`<ul class="tasks" style="margin-top:14px">${l.map(e=>`<li><div><b>${esc(e.title)}</b><span class="when">${fmtDate(D(e.date))}${D(e.date)>t?', tervezett':''}</span>${e.note?`<span class="when">${esc(e.note)}</span>`:''}</div><button class="btn text" data-act="evEdit" data-id="${e.id}">Szerkesztés</button></li>`).join('')}</ul>`:'<p class="sub" style="margin-top:14px">Még nincs rögzített látogatás. A jövőbeli időpont emlékeztetőként megjelenik a Főoldalon.</p>'}
    <p style="margin-top:12px"><button class="btn ghost" data-act="tab" data-tab="vets">Állatorvos keresése</button></p>`}
  return`<h1>Egészség</h1>${vpBtn(p)}<div class="seg2" role="group" aria-label="Az Egészség részei">${tabs.map(k=>[k,htName(p,k)]).map(([k,n])=>`<button data-act="hTab" data-k="${k}" aria-pressed="${hTab===k}">${n}</button>`).join('')}</div>${b}${infoNote(hTab==='terra'||hTab==='water'?'health:'+hTab:'health',p,1)}`}
/* ---------- Állatorvosi összesítő (okt. 28.; 1. prémium funkció) ----------
   A4-es összesítő a böngésző nyomtatásával („Mentés PDF-ként” / megosztás), szerver nélkül. Mindig világos: a #print saját színeket kap (index.html, @media print).
   Nem kerül bele: a gazdi neve és e-mail-címe, a fotó, a Tanácsadó „lehetséges okai”. A „Kérdéseim” szöveg nem mentődik (csak az összesítőbe kerül).
   Prémium jelölés: amíg nincs PLAN_START, mindenkinek elérhető (a zárt tesztelők is kipróbálják). */
const PREM_FEAT=new Set(['vetPdf','remind','watch','cost','food','sitter','walk']);
const premOK=f=>!PREM_FEAT.has(f)||!planOn()||!!(plan&&['premium','trial','test'].includes(plan.tier));
const VP_PER=[['3','3 hónap'],['6','6 hónap'],['12','12 hónap'],['0','Összes']];
const VP_SEC={vacc:'Oltások',par:'Parazita elleni kezelések',w:'Súly',sym:'Tünetnapló',vet:'Állatorvosi látogatások',terra:'Terrárium',water:'Vízértékek'};
const vpName=(p,k)=>k==='terra'&&terraKind(p)==='viz'?'Vízhőmérséklet':VP_SEC[k];
/* a terrárium- és vízértékek csak akkor választhatók, ha van rögzített mérés */
const vpSecs=p=>htFor(p).filter(k=>k in VP_SEC&&(k!=='terra'&&k!=='water'||recs(p,k).length>0));
/* BIZTONSÁG – A réteg: a kérdés szövegéből a vezérlő-, láthatatlan és irányváltó karakterek kimaradnak, csak betű, szám, szóköz, sortörés és alapvető írásjel marad, legfeljebb 300 karakter; megjelenítés esc()-pel */
const qClean=s=>String(s??'').normalize('NFC').replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F­​-‏‪-‮⁠-⁩﻿]/g,'').replace(/[^\p{L}\p{N} \n.,;:!?'"()\-–\/%+]/gu,'').replace(/ +/g,' ').replace(/\n{3,}/g,'\n\n').trim().slice(0,300);
/* ---------- v99 (dec. 9., Csaba): egészségkártya – azonosítók + alap állatorvosi kérdőív ----------
   Azonosítók (nem kötelező): a profilon (p.ids), a fiókmentésbe is bekerülnek; a Tanácsadóhoz NEM jutnak el (az aiPayload nem küldi).
   Kérdőív: a válaszok CSAK EZEN AZ ESZKÖZÖN (localStorage 'petvia.vq', állatonként), a fiókmentésbe, a felhőbe és a Tanácsadóhoz nem kerülnek.
   Törlődnek: az állat törlésekor, az „Adatok törlése” gombra, kijelentkezéskor és a „Válaszok törlése” gombbal. Csak listaérték + qClean-nel szűrt rövid szöveg. */
const ID_LAB={own:'Saját azonosítókód',chip:'Mikrochipszám',pass:'Útlevélszám',book:'Oltási könyv száma'};
const ID_HINT={own:'pl. ZG260512/07; legfeljebb 20 betű, szám, / vagy -',chip:'15 számjegy',pass:'országkód + 6–12 betű vagy szám, pl. HU…',book:'legfeljebb 20 betű, szám vagy kötőjel'};
const VQ_LS='petvia.vq',VQ_TXT=150;
const VQ_FROM=[['tenyeszto','tenyésztő'],['menhely','menhely, állatvédő'],['bolt','kereskedés'],['magan','magánszemély'],['sajat','saját szaporulat'],['nemtudom','nem tudom']];
const VQ_SYM=[['etv_le','csökkent étvágy'],['etv_fel','megnőtt étvágy'],['ivas','megváltozott ivás'],['hany','hányás'],['hasm','hasmenés'],['nincs_sz','nincs széklet'],['fogy','fogyás'],['hiz','hízás'],['kohog','köhögés, tüsszögés'],['legz','nehézlégzés'],['bagy','bágyadtság'],['sant','sántítás'],['bor','bőr-, szőr-, toll- vagy pikkelyelváltozás'],['szem','szem- vagy orrfolyás'],['visel','viselkedésváltozás']];
const vqFix=o=>{if(!o||typeof o!=='object'||Array.isArray(o))return null;const r={};if(VQ_FROM.some(x=>x[0]===o.from))r.from=o.from;if(dateOk(o.since)&&o.since<=iso(today()))r.since=o.since;
  ['supp','hist'].forEach(k=>{const v=qClean(o[k]).replace(/\n+/g,' ').slice(0,VQ_TXT);if(v)r[k]=v});if(Array.isArray(o.sym)){const y=VQ_SYM.map(x=>x[0]).filter(k=>o.sym.includes(k));if(y.length)r.sym=y}
  {const m=vqFixM(o.m);if(m)r.m=m} /* v100: fajcsoport-modul */
  return Object.keys(r).length?r:null};
/* v100 (tesztelői javaslat, #40): fajcsoport-modulok az állatorvosi kérdőívhez – a tartási körülmények.
   Hüllőknél egy tesztelő hüllő-egészségügyi sablonja alapján, saját megfogalmazásban. A kérdőív kérdez, nem értékel.
   Csak listaérték, ellenőrzött tartományú szám vagy múltbeli dátum – szabad szöveg nincs. Ugyanúgy CSAK ezen az eszközön ('petvia.vq' .m mező). */
const VQ_YN=[['igen','igen'],['nem','nem'],['nt','nem tudom']];
const VQ_F={
  tH:['A terrárium hossza','n',[5,500,'cm']],tSz:['A terrárium szélessége','n',[5,500,'cm']],tM:['A terrárium magassága','n',[5,500,'cm']],
  heat:['Fűtés','s',[['lampa','hőlámpa, sütkérező izzó'],['lap','fűtőlap, fűtőszőnyeg'],['kabel','fűtőkábel'],['keramia','kerámia hősugárzó'],['tobb','többféle'],['nincs','nincs fűtés']]],
  tHot:['Meleg pont, napozóhely','n',[10,60,'°C']],tCool:['Hűvös oldal nappal','n',[5,45,'°C']],tDay:['Hőmérséklet nappal','n',[5,45,'°C']],tNight:['Hőmérséklet éjjel','n',[5,45,'°C']],
  thermo:['Van hőmérő a terráriumban?','y'],hum:['Páratartalom','n',[0,100,'%']],hygro:['Van páramérő?','y'],
  uvb:['UVB-fényforrás','s',[['t5','T5 (nagy teljesítményű) fénycső'],['t8','T8 fénycső (gyengébb UVB)'],['mvb','higanygőzlámpa (UVB-t is adó)'],['kompakt','kompakt UVB-izzó'],['nincs','nincs'],['nt','nem tudom']]],
  uvbD:['Az UVB-fényforrás utolsó cseréje','d'],light:['Világítás naponta','n',[0,24,'óra']],
  sub:['Aljzat','s',[['papir','papír, papírtörlő'],['csempe','csempe, kőlap'],['szonyeg','terráriumszőnyeg'],['homok','homok, homokkeverék'],['talaj','föld, talajkeverék'],['koko','kókuszrost'],['kereg','fakéreg, mulcs'],['egyeb','egyéb']]],
  multi:['Több állat él egy terráriumban?','y'],outside:['Tölt időt a terráriumon kívül?','y'],
  origin:['Származás','s',[['tenyesztett','fogságban tenyésztett'],['befogott','vadon befogott'],['nt','nem tudom']]],
  feed:['Etetés','s',[['napi','naponta'],['2nap','2–3 naponta'],['het','hetente 1–2-szer'],['ritk','ritkábban']]],
  calc:['Kap kalcium- vagy vitaminport?','y'],gut:['A rovarokat etetés előtt feltöltöd (gut loading)?','y'],
  bath:['Fürdetés, áztatás','s',[['nem','nem szokott'],['gyak','hetente többször'],['het','hetente'],['ritk','ritkábban']]],
  shedD:['Utolsó vedlés','d'],shedOk:['Volt vedlési probléma?','y'],egg:['Rakott már tojást?','y'],parTest:['Volt bélparazita-vizsgálat?','y'],
  stool:['Székletürítés','s',[['napi','naponta'],['tobbnap','néhány naponta'],['het','hetente vagy ritkábban'],['nt','nem tudom']]],
  wL:['A víz mennyisége','n',[1,10000,'liter']],filt:['Van szűrő?','y'],wHeat:['Van vízmelegítő?','y'],wT:['A víz hőmérséklete','n',[0,40,'°C']],
  wChg:['Vízcsere','s',[['het','hetente részleges'],['2het','2 hetente részleges'],['ritk','ritkábban'],['teljes','teljes vízcsere']]],wTest:['Méred a vízminőséget?','y'],
  aqD:['Mióta üzemel az akvárium?','d'],newFish:['Került új állat az akváriumba az elmúlt hónapban?','y'],
  fdFish:['Fő eleség','s',[['lemez','lemezes'],['granul','granulátum'],['fagy','fagyasztott'],['elo','élő eleség'],['vegyes','vegyes']]],
  drink:['Itatás','s',[['itato','itatótál'],['paras','párásítás'],['mindketto','mindkettő'],['nincs','egyik sem']]],
  home:['Tartás','s',[['lakas','lakásban'],['kert','lakásban és kertben'],['kint','főleg kint']]],move:['Mozgás, séta, játék naponta','n',[0,1440,'perc']],
  fdPet:['Fő eleség','s',[['szaraz','száraz táp'],['nedves','nedves táp'],['vegyes','vegyes'],['hazi','házi koszt'],['nyers','nyers etetés (BARF)']]],
  others:['Van más állat a háztartásban?','y'],abroad:['Járt külföldön az elmúlt évben?','y'],
  cH:['A ketrec, kifutó hossza','n',[10,1000,'cm']],cSz:['A ketrec, kifutó szélessége','n',[10,1000,'cm']],cM:['A ketrec, kalitka magassága','n',[10,500,'cm']],
  free:['Szabad mozgás a ketrecen kívül naponta','n',[0,24,'óra']],fly:['Szabad repülés naponta','n',[0,24,'óra']],
  bed:['Alom','s',[['forgacs','faforgács'],['papir','papíralom'],['kender','kender, len'],['szena','széna, szalma'],['textil','textil'],['egyeb','egyéb']]],
  hay:['Mindig van előtte széna?','y'],mate:['Van társa?','y'],chew:['Van rágnivalója, fogkoptatója?','y'],
  fdSmall:['Fő eleség','s',[['tap','táp, pellet'],['mag','magkeverék'],['friss','friss zöld, zöldség'],['vegyes','vegyes']]],
  fdBird:['Fő eleség','s',[['mag','magkeverék'],['pellet','pellet'],['vegyes','vegyes'],['friss','sok friss zöld, gyümölcs']]],
  uvl:['Kap UV-fényt (napfény vagy madárlámpa)?','y'],grit:['Van szépiacsont, ásványi kő?','y']};
const VQ_TERRA=['tH','tSz','tM'];
const VQ_MOD={
  kmg:{n:'Tartás és életmód',f:['home','move','fdPet','others','abroad']},
  kis:{n:'Tartás és életmód',f:['cH','cSz','bed','free','fdSmall','hay','chew','mate']},
  madar:{n:'Tartás és életmód',f:['cH','cSz','cM','fly','fdBird','uvl','grit','mate']},
  hullo:{n:'Tartási körülmények (terrárium)',f:[...VQ_TERRA,'heat','tHot','tCool','tNight','thermo','hum','hygro','uvb','uvbD','light','sub','multi','outside','origin','feed','calc','gut','bath','shedD','shedOk','egg','parTest','stool']},
  hulloV:{n:'Tartási körülmények (terrárium, víz)',f:[...VQ_TERRA,'heat','tHot','tNight','thermo','uvb','uvbD','light','wL','filt','wHeat','wT','wChg','wTest','multi','origin','feed','calc','egg','parTest','stool']},
  ket:{n:'Tartási körülmények (terrárium)',f:[...VQ_TERRA,'heat','tDay','tNight','thermo','hum','hygro','uvb','light','sub','drink','multi','origin','feed','calc','gut']},
  ketV:{n:'Tartási körülmények (víz)',f:['wL','filt','wT','wChg','wTest','light','multi','origin','feed']},
  hal:{n:'Az akvárium',f:['wL','aqD','filt','wHeat','wT','wChg','wTest','light','fdFish','feed','newFish']},
  ger:{n:'Tartási körülmények (terrárium)',f:[...VQ_TERRA,'tDay','tNight','thermo','hum','hygro','sub','drink','feed','shedD','shedOk','origin']}};
const VQ_HAY=new Set(['nyul','tengerimalac','csincsilla','degu']);
function vqMod(p){const g=grp(p),k=kitOf(p);
  if(g==='emlos')return['kutya','macska','goreny'].includes(p.species)?'kmg':'kis';
  if(g==='madar')return'madar';if(g==='hal')return'hal';if(g==='gerinctelen')return'ger';
  if(g==='hullo')return k==='viziteknos'?'hulloV':'hullo';if(g==='keteltu')return k==='vizi'?'ketV':'ket';return null}
/* a modul mezői az adott állatra (hím vagy ivartalan állatnál tojásrakás nincs; széna csak a szénaevőknél) */
const vqKeys=p=>{const m=VQ_MOD[vqMod(p)];return m?m.f.filter(k=>!(k==='egg'&&p.sex==='him')&&!(k==='hay'&&!VQ_HAY.has(p.species))):[]};
/* egy válasz ellenőrzése: csak a mezőnek megfelelő listaérték, tartományon belüli szám vagy nem jövőbeli dátum */
function vqVal(k,v){const F=VQ_F[k];if(!F||v==null||v==='')return null;
  if(F[1]==='s')return F[2].some(o=>o[0]===v)?v:null;if(F[1]==='y')return VQ_YN.some(o=>o[0]===v)?v:null;
  if(F[1]==='d')return dateOk(v)&&v<=iso(today())?v:null;
  if(F[1]==='n'){const n=typeof v==='number'?v:numHU(String(v).slice(0,12));if(!Number.isFinite(n))return null;const r=Math.round(n*10)/10;return r>=F[2][0]&&r<=F[2][1]?r:null}return null}
function vqFixM(o){if(!o||typeof o!=='object'||Array.isArray(o))return null;const r={};Object.keys(VQ_F).forEach(k=>{if(Object.prototype.hasOwnProperty.call(o,k)){const v=vqVal(k,o[k]);if(v!=null)r[k]=v}});return Object.keys(r).length?r:null}
/* előtöltés az app már rögzített adataiból (terráriumnapló, víznapló, akváriumméret) – csak üres mezőbe */
function vqPre(p){const o={},T=recs(p,'terra'),d=T.find(e=>(e.tod||'d')==='d'),n=T.find(e=>e.tod==='n'),W=recs(p,'water').find(e=>e.temp!=null);
  if(d){if(d.hot!=null)o.tHot=d.hot;if(d.cool!=null){o.tCool=d.cool;o.tDay=d.cool}if(d.hum!=null)o.hum=d.hum;if(d.water!=null)o.wT=d.water}
  if(n){const v=n.cool!=null?n.cool:n.hot;if(v!=null)o.tNight=v}if(W&&o.wT==null)o.wT=W.temp;
  const L=typeof p.tankL==='number'?p.tankL:numHU(String(p.tankL||''));if(Number.isFinite(L)&&L>0)o.wL=L;return vqFixM(o)||{}}
const vqNum=v=>String(v).replace('.',',');
function vqTxt(k,v){const F=VQ_F[k];if(!F)return'';if(F[1]==='s')return(F[2].find(o=>o[0]===v)||[])[1]||'';if(F[1]==='y')return(VQ_YN.find(o=>o[0]===v)||[])[1]||'';
  if(F[1]==='d')return fmtDate(D(v));if(F[1]==='n')return`${vqNum(v)} ${F[2][2]}`;return''}
function vqModForm(p,m){const id=vqMod(p),keys=vqKeys(p);if(!keys.length)return'';const pre=vqPre(p),val=k=>m[k]!=null?m[k]:pre[k],anyPre=keys.some(k=>m[k]==null&&pre[k]!=null);
  const fld=k=>{const F=VQ_F[k],v=val(k),lab=F[1]==='n'?`${F[0]} (${F[2][2]})`:F[0];
    if(F[1]==='n')return`<label class="f"><span>${lab}</span><input id="vqm_${k}" class="vqM" data-k="${k}" inputmode="decimal" maxlength="8" value="${v!=null?esc(vqNum(v)):''}"></label>`;
    if(F[1]==='d')return`<label class="f"><span>${lab}</span><input type="date" id="vqm_${k}" class="vqM" data-k="${k}" max="${iso(today())}" value="${v!=null?esc(v):''}"></label>`;
    const O=F[1]==='y'?VQ_YN:F[2];return`<label class="f"><span>${lab}</span><select id="vqm_${k}" class="vqM" data-k="${k}"><option value="">nincs megadva</option>${O.map(([a,b])=>`<option value="${a}"${v===a?' selected':''}>${b}</option>`).join('')}</select></label>`};
  return`<div class="f" id="vqMod" data-mod="${id}"><span><b>${VQ_MOD[id].n}</b></span>${anyPre?'<p class="sub">Ahol az appban már van mérésed vagy adatod, azt előre beírtuk; átírhatod.</p>':''}${keys.map(fld).join('')}</div>`}
const vqModRead=()=>{const o={};document.querySelectorAll('#sheet .vqM').forEach(e=>{if(e.value!=='')o[e.dataset.k]=e.value});return o};
const vqAll=()=>{try{const o=JSON.parse(localStorage.getItem(VQ_LS)||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:{}}catch(e){return{}}};
const vqGet=id=>vqFix(vqAll()[id])||{};
function vqSet(id,o){const a=vqAll(),live=new Set(S.pets.map(x=>x.id)),out={};Object.keys(a).forEach(k=>{if(live.has(k)&&k!==id){const v=vqFix(a[k]);if(v)out[k]=v}});const v=vqFix(o);if(v&&live.has(id))out[id]=v;
  try{Object.keys(out).length?localStorage.setItem(VQ_LS,JSON.stringify(out)):localStorage.removeItem(VQ_LS)}catch(e){}}
const vqDrop=id=>vqSet(id,null);
const vqDropAll=()=>{try{localStorage.removeItem(VQ_LS)}catch(e){}};
const vqFood=p=>{const s=p.stock;return s&&stockInfo(p)?`${clean(s.name||'',40)||stockWord(p)}, napi ${s.d} g (a készletfigyelőből)`:''};
const vqSince=p=>dateOk(p.home)?p.home:'';
function vqForm(p){const v=vqGet(p.id),on=Object.keys(v).length>0,since=v.since||vqSince(p),fd=vqFood(p);
  return`<details class="acc" id="vqBox"${on?' open':''}><summary>Állatorvosi kérdőív (nem kötelező)</summary>
  <p class="sub">Ha kinyitod, a kérdőív is bekerül az összesítőbe. Az app adataiból automatikusan rákerül a faj, fajta, kor, ivar, súly${lenSp(p)?', hossz':''}${fd?', az étrend':''}; a többit itt pótolhatod.</p>
  <label class="f"><span>Honnan van?</span><select id="vqFrom"><option value="">nincs megadva</option>${VQ_FROM.map(([k,t])=>`<option value="${k}"${v.from===k?' selected':''}>${t}</option>`).join('')}</select></label>
  <label class="f"><span>Mióta van nálad?</span><input type="date" id="vqSince" value="${since}" max="${iso(today())}"></label>
  ${fd?`<p class="sub">Étrend: ${esc(fd)}</p>`:''}
  <label class="f"><span>Kiegészítők (vitamin, kalcium stb.)</span><input id="vqSupp" maxlength="${VQ_TXT}" value="${esc(v.supp||'')}"></label>
  <label class="f"><span>Korábbi betegség, műtét</span><input id="vqHist" maxlength="${VQ_TXT}" value="${esc(v.hist||'')}"></label>
  ${vqModForm(p,v.m||{})}
  <div class="f"><span>Mit tapasztaltál mostanában?</span>${VQ_SYM.map(([k,t])=>`<label class="ck"><input type="checkbox" class="vqSym" value="${k}"${(v.sym||[]).includes(k)?' checked':''} style="min-height:0"><span>${t}</span></label>`).join('')}</div>
  <p class="sub">A válaszokat az app csak ezen a telefonon őrzi meg a következő vizitig: a fiókmentésbe és a Tanácsadóhoz nem kerülnek. Telefoncserénél, az app vagy a böngészőadatok törlésekor elvesznek.</p>
  <button class="btn text small" data-act="vqDel">Válaszok törlése</button></details>`}
function idForm(p){const o=p.ids||{};
  return`<div class="f"><span>Azonosítók (nem kötelező, a profilban megmaradnak)</span>${Object.keys(ID_RE).map(k=>`<label class="f"><span>${ID_LAB[k]} <small>(${ID_HINT[k]})</small></span><input id="vpId_${k}" maxlength="40" inputmode="${k==='chip'?'numeric':'text'}" autocomplete="off" value="${esc(o[k]||'')}"></label>`).join('')}
  <label class="ck"><input type="checkbox" id="vpIds" ${Object.keys(o).length?'checked':''} style="min-height:0"><span>Az azonosítók kerüljenek az összesítőre</span></label></div>`}
const vpBtn=p=>p?`<p style="margin:10px 0 0"><button class="btn ghost small" data-act="vpOpen">Állatorvosi összesítő (PDF)</button></p>`:'';
function vpSheet(){const p=pet();if(!p)return;
  if(!premOK('vetPdf'))return openSheet('<h2>Állatorvosi összesítő</h2><p>Ez a Petavira prémium funkciója.</p><button class="btn ghost" data-act="close">Bezárás</button>');
  openSheet(`<h2>Állatorvosi összesítő</h2><p class="sub">${esc(petName(p))} adataiból A4-es összesítő készül. A megnyíló nyomtatási ablakban PDF-ként mentheted vagy megoszthatod. A neved és az e-mail-címed nem kerül bele.</p>
  <div class="f"><span>Időszak</span>${radio('vpPer',VP_PER,'6')}</div>
  <div class="f"><span>Mi kerüljön bele?</span>${vpSecs(p).map(k=>`<label class="ck"><input type="checkbox" class="vpSec" value="${k}" checked style="min-height:0"><span>${vpName(p,k)}</span></label>`).join('')}</div>
  ${idForm(p)}${vqForm(p)}
  <label class="f"><span>Kérdéseim az állatorvoshoz (nem kötelező)</span><textarea id="vpQ" rows="3" maxlength="300" placeholder="pl. Normális, hogy sokat vakarózik?"></textarea></label>
  <p class="sub">A kérdéseidet az app nem menti el, csak az összesítőbe kerülnek.</p>${sheetEnd('vpGo','Összesítő készítése')}`)}
function vpHtml(p,per,secs,q,x={}){
  const t=today(),from=+per?iso(addM(t,-per)):'',inP=d=>!from||d>=from,fd=s=>fmtDate(D(s)),g=grp(p),st=stageOf(p),lw=recs(p,'w')[0];
  const tbl=(head,rows)=>rows.length?`<table><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`:'<p class="pe">Ebben az időszakban nincs rögzített adat.</p>';
  const bad=s=>s?` <span class="bad">(${s})</span>`:'',sec={};
  sec.vacc=()=>{const it=buildItems(p).filter(i=>VACC.has(i.m.key)),
    got=[...it.filter(i=>i.done).map(i=>[i.done.date,i.m.t,i.done.note]),...recs(p,'own').filter(e=>e.cat==='vacc').map(e=>[e.date,e.title,e.note])].filter(r=>inP(r[0])).sort((a,c)=>a[0]<c[0]?1:-1),
    pend=it.filter(i=>i.pending).sort((a,c)=>a.date-c.date),SL={late:'lejárt',missed:'elmaradt?',now:'esedékes',later:'tervezett'};
    return`<h3>Beadott</h3>${tbl(['Dátum','Oltás','Megjegyzés'],got.map(r=>[fd(r[0]),esc(r[1]),esc(r[2]||'')]))}
    ${pend.length?`<h3>Esedékes és várható (tájékoztató)</h3>${tbl(['Időpont','Oltás','Állapot'],pend.map(i=>[i.unknown?'nincs rögzítve':fmtDate(i.date),esc(i.m.t),i.unknown?'ha megvolt, nincs rögzítve':SL[statusOf(i)]]))}`:''}`};
  sec.par=()=>tbl(['Dátum','Kezelés','Készítmény','Következő'],recs(p,'par').filter(e=>inP(e.date)).map(e=>[fd(e.date),PAR_SHORT[e.ptype]||'Kezelés',esc(e.product||'–'),e.next?fd(e.next):'–']));
  sec.w=()=>{const l=recs(p,'w').filter(e=>inP(e.date)),hl=lenSp(p)&&l.some(e=>e.cm>0);return(l.length>1?chart([...l].reverse(),p):'')+tbl(hl?['Dátum','Súly',lenLab(p)]:['Dátum','Súly'],l.slice(0,12).map(e=>hl?[fd(e.date),wTxt(p,e.kg),e.cm?cmTxt(e.cm):'–']:[fd(e.date),wTxt(p,e.kg)]))+(l.length>12?`<p class="pe">Az utolsó 12 mérés (összesen ${l.length}).</p>`:'')};
  sec.sym=()=>tbl(['Dátum','Tünet','Súlyosság'],recs(p,'sym').filter(e=>inP(e.date)).map(e=>[fd(e.date),esc(e.text),SEV[e.sev]||'nincs besorolva']));
  sec.vet=()=>tbl(['Dátum','Látogatás','Megjegyzés'],recs(p,'own').filter(e=>e.cat==='vet'&&inP(e.date)).map(e=>[fd(e.date)+(D(e.date)>t?' (tervezett)':''),esc(e.title),esc(e.note||'')]));
  sec.terra=()=>{const T=TERRA[gkey(p)],F=terraFields(p),tod=e=>e.tod||'d',l=recs(p,'terra').filter(e=>inP(e.date));
    return(T?`<p class="pe">Célértékek (tájékoztató, nappal): ${F.filter(f=>T[f]).map(f=>`${tLabel(p,f).toLowerCase()} ${tGoal(T[f])} ${TF[f][1]}`).join('; ')}.</p>`:'')+
    tbl(['Dátum','Napszak',...F.map(f=>`${tLabel(p,f)} (${TF[f][1]})`)],l.slice(0,12).map(e=>[fd(e.date),tod(e)==='n'?'éjjel':'nappal',...F.map(f=>e[f]==null?'–':tNum(e[f])+bad(TBAD[tStat(e[f],tRange(T,f,tod(e)))]))]))+(l.length>12?`<p class="pe">Az utolsó 12 mérés (összesen ${l.length}).</p>`:'')};
  sec.water=()=>{const G=wGoals(p),F=wFields(p),l=recs(p,'water').filter(e=>inP(e.date)),u=f=>WF[f][1]?` (${WF[f][1]})`:'',U=F.filter(f=>l.some(e=>e[f]!=null));
    return(F.some(f=>G[f])?`<p class="pe">Célértékek (tájékoztató): ${F.filter(f=>G[f]).map(f=>`${WF[f][2]} ${wGoal(f,G[f])}${WF[f][1]?' '+WF[f][1]:''}`).join('; ')}.</p>`:'')+
    tbl(['Dátum',...U.map(f=>WF[f][0]+u(f))],l.slice(0,12).map(e=>[fd(e.date),...U.map(f=>e[f]==null?'–':aqNum(f,e[f])+bad(TBAD[wStat(e[f],G[f])]))]))+(l.length>12?`<p class="pe">Az utolsó 12 mérés (összesen ${l.length}).</p>`:'')};
  const sex={him:'hím',nosteny:'nőstény'}[p.sex],size=sizeOf(p),kv=[['Név',esc(petName(p))],['Faj',esc(speciesLabel(p))],['Fajta',esc(breedLabel(p))],['Méret',size&&SIZE_HU[size]],['Ivar',sex],
    ['Ivartalanított',(g==='emlos'||g==='egyeb')&&{igen:'igen',nem:'nem'}[p.neutered]],['Születési dátum',fmtDate(D(p.birth))+(p.est?' (becsült)':'')],['Életkor',fmtAge(p)+(p.est?' (becsült)':'')],
    ['Életszakasz',st&&stHU(p,st)],['Állomány',g==='hal'&&p.count&&`${p.count} db${p.tankL?', '+fmtKg(p.tankL)+' literes akvárium':''}`],
    ['Utolsó súly',!noWeight(p)&&(lw?`${wTxt(p,lw.kg)} (${fd(lw.date)})`:p.weight?`${wTxt(p,p.weight)} (a profilban megadott)`:'')],
    ...(x.ids?Object.keys(ID_RE).filter(k=>x.ids[k]).map(k=>[ID_LAB[k],esc(x.ids[k])]):[])].filter(r=>r[1]);
  const vq=x.vq,lc=lenSp(p)&&recs(p,'w').find(e=>e.cm>0),vqRows=vq?[['Honnan van',(VQ_FROM.find(f=>f[0]===vq.from)||[])[1]],['Mióta van a gazdinál',vq.since&&fd(vq.since)],
    [lenLab(p),lc&&`${cmTxt(lc.cm)} (${fd(lc.date)})`],['Étrend',esc(vqFood(p))],['Kiegészítők',esc(vq.supp||'')],['Korábbi betegség, műtét',esc(vq.hist||'')],
    ['Tapasztalt tünetek',(vq.sym||[]).map(k=>(VQ_SYM.find(f=>f[0]===k)||[])[1]).filter(Boolean).join(', ')||'nincs bejelölve']].filter(r=>r[1]):null;
  const vqMRows=vq&&vq.m?vqKeys(p).filter(k=>vq.m[k]!=null).map(k=>[esc(VQ_F[k][0]),esc(vqTxt(k,vq.m[k]))]).filter(r=>r[1]):null,vqMR=vqMRows&&vqMRows.length?vqMRows:null;
  const perTxt=+per?`az utolsó ${per} hónap (${fmtDate(D(from))} – ${fmtDate(t)})`:'az összes rögzített adat';
  return`<div class="ph"><img src="img/paw-144.webp" alt="" width="40" height="40"><div><h1>Állatorvosi összesítő</h1><div class="pm">Petavira · készült: ${fmtDate(t)} · időszak: ${perTxt}</div></div></div>
  <p class="pe">Tájékoztató összesítő, nem helyettesíti az oltási könyvet és a kisállatútlevelet.</p>
  <h2>Az állat adatai</h2><table class="kv"><tbody>${kv.map(([k,v])=>`<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</tbody></table>
  ${secs.map(k=>`<section><h2>${vpName(p,k)}</h2>${sec[k]()}</section>`).join('')}
  ${vqMR?`<section><h2>${VQ_MOD[vqMod(p)].n}</h2><table class="kv"><tbody>${vqMR.map(([k,v])=>`<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</tbody></table><p class="pe">A gazdi adatai (tájékoztató, a kérdőív nem értékel).</p></section>`:''}
  ${vqRows?`<section><h2>Állatorvosi kérdőív</h2><table class="kv"><tbody>${vqRows.map(([k,v])=>`<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</tbody></table><p class="pe">A kérdőívet a gazdi töltötte ki.</p></section>`:''}
  ${q?`<section><h2>Kérdéseim az állatorvoshoz</h2><div class="pq">${esc(q)}</div></section>`:''}
  <p class="pf">Az adatokat a gazdi rögzítette. A Petavira nem helyettesíti az állatorvosi vizsgálatot.</p>`}
let vpT=0,vpT0='';
function vpPrint(html,p,kind='osszesito'){let el=$('#print');if(!el){el=document.createElement('div');el.id='print';document.body.appendChild(el)}
  el.innerHTML=html;clearTimeout(vpT);const t0=vpT0||(vpT0=document.title),slug=String(petName(p)).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,30)||'allat';
  document.title=`Petavira-${kind}-${slug}-${iso(today())}`; /* a „Mentés PDF-ként” ezt ajánlja fájlnévnek */
  addEventListener('afterprint',()=>{clearTimeout(vpT);vpT=setTimeout(()=>{document.title=t0;const x=$('#print');if(x)x.innerHTML=''},1500)},{once:true});/* D kör (I5): nyomtatás után a rejtett lap kiürül */
  setTimeout(()=>{try{window.print()}catch(e){toast('A nyomtatás most nem érhető el.')}},60)}
/* ---------- Saját ismétlődő emlékeztetők (okt. 28.; 2. prémium funkció) ----------
   Csaba döntése: a következő alkalom a legutóbbi pipálástól számol (mint a parazitakezelésnél); gyors sablonok fajcsoportonként + szabad megnevezés.
   Adat: S.events, kind:'rem' {date: első alkalom, title, ev:'once'|'d'|'w'|'m', n, until?, note?}; pipálás: kind:'remlog' {date, rem}.
   Állatonként legfeljebb 20 emlékeztető, emlékeztetőnként a legutóbbi 50 pipálás marad meg. Az értesítés a meglévő 19 órás push-tervben megy (pushPlan),
   szerverváltozás nincs. A sablonok általános gondozási teendők, időköz nélkül (a gyakoriságot a gazdi adja meg). */
const REM_TPL={emlos:['Karomvágás','Fogmosás','Szőrápolás','Fekhely mosása','Alomcsere','Nagytakarítás'],
 madar:['Kalitka takarítása','Etető- és itatótál mosása','Ülőrudak tisztítása','Fürdetés'],
 hullo:['Terrárium takarítása','Itatótál cseréje','Aljzatcsere','Hőmérők ellenőrzése'],
 keteltu:['Terrárium takarítása','Víz cseréje','Aljzatcsere','Hőmérők ellenőrzése'],
 hal:['Szűrőtisztítás','Üvegtisztítás','Vízpróba','Aljzat szívózása'],
 gerinctelen:['Párásítás','Terrárium takarítása','Itatótál cseréje','Aljzatcsere'],
 egyeb:['Takarítás','Fekhely tisztítása']};
const remTpl=p=>REM_TPL[grp(p)]||REM_TPL.egyeb; /* okt. 28.: gyógyszer-sablon nincs (Csaba döntése; ÁSZF 4.1: egészségügyi funkció nem fizetős) */
const remsOf=p=>S.events.filter(e=>e.petId===p.id&&e.kind==='rem').sort((a,c)=>a.title<c.title?-1:1);
const remLogs=r=>S.events.filter(e=>e.kind==='remlog'&&e.rem===r.id).sort((a,c)=>a.date<c.date?1:a.date>c.date?-1:0);
const remN=r=>Math.min(REM_N[r.ev]||1,Math.max(1,Math.round(+r.n)||1));
const remStep=(r,d)=>r.ev==='d'?new Date(d.getFullYear(),d.getMonth(),d.getDate()+remN(r)):r.ev==='w'?new Date(d.getFullYear(),d.getMonth(),d.getDate()+7*remN(r)):r.ev==='m'?addM(d,remN(r)):null;
/* a következő alkalom: pipálás nélkül az első dátum, utána a legutóbbi pipálástól; egyszerinél pipálás után nincs; a befejezés utáni nincs */
function remNext(r){const l=remLogs(r)[0];let d=l?remStep(r,D(l.date)):D(r.date);if(!d)return null;if(l&&D(l.date)<D(r.date)&&r.ev!=='once')d=D(r.date);return r.until&&iso(d)>r.until?null:d}
const remEvTxt=r=>r.ev==='once'?'Egyszeri':remN(r)>1?`${remN(r)} ${{d:'naponta',w:'hetente',m:'havonta'}[r.ev]}`:{d:'Naponta',w:'Hetente',m:'Havonta'}[r.ev];
/* okt. 28. (Csaba kérésére): a gyakoriság egyetlen legördülő listából, természetes megfogalmazással */
const REM_FREQ=[['once','Csak egyszer'],['d:1','Minden nap'],...[2,3,4,5,6,7,10].map(n=>['d:'+n,n+' naponta']),['w:1','Minden héten'],...[2,3,4].map(n=>['w:'+n,n+' hetente']),['m:1','Minden hónapban'],...[2,3,4,6].map(n=>['m:'+n,n+' havonta'])];
const remKey=r=>r.ev==='once'?'once':r.ev+':'+remN(r);
/* egy korábban mentett, listán kívüli gyakoriság (pl. 9 naponta) is megmarad szerkesztéskor */
const remFreqOpts=r=>{const k=r&&remKey(r);return k&&!REM_FREQ.some(x=>x[0]===k)?[...REM_FREQ,[k,remEvTxt(r)]]:REM_FREQ};
const remWhen=(d,t=today())=>{const dd=Math.round((d-t)/DAY);return`${fmtDate(d)}${dd<0?', elmaradt':dd===0?', ma':dd===1?', holnap':''}`};
/* a push-tervhez: az alkalmak egy napon belül; a következő alkalomtól lépteti az időközt (feltételezve, hogy a gazdi elvégzi) */
function remOnDay(r,day){let d=remNext(r);if(!d)return false;const k=iso(day);for(let i=0;i<120&&d&&iso(d)<=k;i++){if(iso(d)===k)return!(r.until&&k>r.until);if(r.ev==='once')return false;d=remStep(r,d)}return false}
function remHtml(p){const t=today(),l=remsOf(p),on=l.filter(r=>remNext(r)),off=l.filter(r=>!remNext(r)),prem=premOK('remind');
  const row=r=>{const n=remNext(r),g=remLogs(r);return`<li class="${n&&n<t?'late':n&&n-t<=DAY?'now':''}" style="display:block"><div class="row"><div style="flex:1;min-width:0"><b>${esc(r.title)}</b>
    <span class="when">${remEvTxt(r)}${n?' · következő: '+remWhen(n,t):' · befejezve'}${r.until&&n?` · eddig: ${fmtDate(D(r.until))}`:''}</span>${r.note?`<span class="when">${esc(r.note)}</span>`:''}</div>
    ${n?`<button class="btn small" data-act="remDone" data-id="${r.id}">Kész</button>`:''}</div>
    ${g.length?`<details class="acc" style="margin:8px 0 0"><summary>Napló (${g.length})</summary><ul class="list">${g.slice(0,10).map(e=>`<li><div style="flex:1">${fmtDate(D(e.date))}</div>${delBtn(e.id)}</li>`).join('')}</ul></details>`:''}
    <p style="margin:8px 0 0"><button class="btn text" style="padding:0;min-height:0" data-act="remEdit" data-id="${r.id}">Szerkesztés</button></p></li>`};
  return`<p class="sub" style="margin-top:14px">Saját teendőid (pl. karomvágás, takarítás) ismétlődő emlékeztetővel. A következő alkalom a legutóbbi „Kész” jelöléstől számol. Ha be vannak kapcsolva az értesítések, 19 órakor szólunk.</p>
  ${prem?l.length<REM_MAX?`<p style="margin-top:12px"><button class="btn" data-act="remNew">Új emlékeztető</button></p>`:`<p class="sub">Állatonként legfeljebb ${REM_MAX} emlékeztető lehet.</p>`:'<p class="sub">Új emlékeztetőt a prémium csomagban vehetsz fel.</p>'}
  ${on.length?`<ul class="tasks" id="remList" style="margin-top:14px">${on.sort((a,c)=>remNext(a)-remNext(c)).map(row).join('')}</ul>`:l.length?'':'<p class="sub" style="margin-top:14px">Még nincs emlékeztetőd.</p>'}
  ${off.length?`<h2>Befejezett</h2><ul class="tasks">${off.map(row).join('')}</ul>`:''}`}
function remSheet(id){const p=pet(),r=id?S.events.find(e=>e.id===id&&e.kind==='rem'):null;if(!p||(!r&&(!premOK('remind')||remsOf(p).length>=REM_MAX)))return;
  openSheet(`<h2>${r?'Emlékeztető szerkesztése':'Új emlékeztető'}</h2>
  ${r?'':`<div class="chips" id="remTpl">${remTpl(p).map(x=>`<button type="button" class="chip" data-act="remTpl" data-t="${esc(x)}">${esc(x)}</button>`).join('')}</div>`}
  <label class="f"><span>Megnevezés</span><input id="remTitle" maxlength="40" value="${esc(r?r.title:'')}" placeholder="Válassz fent, vagy írd be"></label>
  <label class="f"><span>Mikor esedékes először?</span><input type="date" id="remDate" value="${r?r.date:iso(today())}"></label>
  <label class="f"><span>Milyen gyakran?</span><select id="remFreq">${remFreqOpts(r).map(([v,n])=>`<option value="${v}"${v===(r?remKey(r):'w:1')?' selected':''}>${n}</option>`).join('')}</select></label>
  <label class="f"><span>Meddig ismételjük? (nem kötelező; ha üresen hagyod, nincs vége)</span><input type="date" id="remUntil" value="${r&&r.until?r.until:''}"></label>
  <label class="f"><span>Megjegyzés (nem kötelező)</span><textarea id="remNote" rows="2" maxlength="100">${esc(r?r.note:'')}</textarea></label>
  <p class="err" id="remErr" role="alert" hidden></p>
  <button class="btn" data-act="remSave" data-id="${r?r.id:''}">Mentés</button>${r?`<button class="btn ghost" style="color:var(--alert)" data-act="remDelAsk" data-id="${r.id}">Emlékeztető törlése</button>`:''}<button class="btn ghost" data-act="close">Mégse</button>`)}
/* ---------- Okos figyelő (okt. 28.; 3. prémium funkció) ----------
   A naplókból jelez, NEM diagnosztizál. Minden a telefonon fut (AI-hívás, szerver és SQL nincs). Csaba döntése (a): küszöb csak forrásból;
   ahol nincs megbízható forrás, ott nincs jelzés.
   Források (megnyitva 2026. okt. 28.):
   - kutya, macska: VCA Animal Hospitals, „Abnormal Weight Loss in Dogs” / „… in Cats”: a testsúly 10%-ot meghaladó csökkenése klinikailag jelentős
     (a folyadékvesztés okozta nem számít). https://vcahospitals.com/know-your-pet/weight-loss-abnormal-in-dogs , …/abnormal-weight-loss-in-cats
   - nyúl: MediRabbit (Dr. Amir Maurer): havi mérés javasolt; a stabil testsúly 10%-os csökkenésénél állatorvosi vizsgálat. https://www.medirabbit.com/EN/Transport/Weigh/owner_help.htm
   - terrárium és víz: az app meglévő, forrásolt célértékei (TERRA, wGoals); tünetnapló: a gazdi saját bejegyzései.
   A „normál” súly itt: az utolsó mérést megelőző 180 nap legnagyobb mért értéke (következtetés, nem forrásadat). */
const WATCH_W={kutya:'VCA',macska:'VCA',nyul:'MediRabbit'},WATCH_GAP={nyul:31};
/* okt. 28. (Csaba kérésére): súlynövekedés – kutya, macska, csak felnőtt és idős korban (a növekedés kölyökkorban természetes).
   Forrás: VCA „Obesity in Dogs” / „Obesity in Cats”: az ideális testsúlynál 10–20%-kal nagyobb súly túlsúly, 20% fölött elhízás.
   https://vcahospitals.com/ark/know-your-pet/obesity-in-dogs , https://vcahospitals.com/know-your-pet/obesity-in-cats
   Az ideális súlyt az app nem ismeri: az összevetés alapja az előző 180 nap legkisebb mért értéke (következtetés, nem forrásadat). */
const WATCH_GAIN={kutya:1,macska:1};
/* kutya: a megadott testméret szerinti tájékoztató súlysávtól (SIZE_HINT) nagyon eltérő mérésnél egyszer rákérdezünk (nem tiltjuk: a fajták eltérnek);
   a sáv fele alatti / másfélszerese feletti érték számít nagyon eltérőnek; kölyök- és növendékkorban csak a felső határt nézzük */
const DOG_KG={kicsi:[0,10],kozepes:[10,25],nagy:[25,45],orias:[45,null]};
function dogWarn(p,kg,d){if(!p||p.species!=='kutya')return'';const z=sizeOf(p),r=DOG_KG[z];if(!r)return'';const st=stageAt(p,D(d)),young=st==='kolyok'||st==='novendek';
  return r[1]!=null&&kg>r[1]*1.5||!young&&r[0]&&kg<r[0]*.5?`Ez szokatlan súly egy ${SIZE_HU[z]} kutyánál (${SIZE_HINT[z].replace(/^\S+ /,'').replace(/[()]/g,'')}). Ellenőrizd a beírt számot. Ha biztosan jó, nyomd meg újra a mentést.`:''}
function watchFor(p,t=today()){const out=[],sp=p.species,tdS=iso(t);
  /* súlycsökkenés */
  if(WATCH_W[sp]){const l=recs(p,'w'),last=l[0];
    if(last){const from=iso(new Date(D(last.date)-180*DAY)),prev=l.slice(1).filter(e=>e.date>=from);
      if(prev.length){const ref=Math.max(...prev.map(e=>e.kg)),pct=(ref-last.kg)/ref*100;
        const lo=Math.min(...prev.map(e=>e.kg)),gain=(last.kg-lo)/lo*100,st=stageAt(p,D(last.date));
        if(WATCH_GAIN[sp]&&(st==='felnott'||st==='idos')&&gain>10)out.push({k:'wup',tab:'w',d:last.date,t:`Súlynövekedés: ${wTxt(p,lo)} → ${wTxt(p,last.kg)} (+${Math.round(gain)}%)`,b:'A forrás szerint az ideális testsúlynál 10–20%-kal nagyobb súly már túlsúly (VCA). Kérdezd meg az állatorvost, mennyi az ideális súlya, és ellenőrizd a beírt értéket.'});
        if(pct>10)out.push({k:'w',tab:'w',d:last.date,t:`Súlycsökkenés: ${wTxt(p,ref)} → ${wTxt(p,last.kg)} (−${Math.round(pct)}%)`,b:`A források szerint a testsúly 10%-ot meghaladó csökkenése miatt érdemes állatorvoshoz fordulni (forrás: ${WATCH_W[sp]}).`})}}
    const gap=WATCH_GAP[sp];if(gap&&last){const dd=Math.round((t-D(last.date))/DAY);if(dd>gap)out.push({k:'wgap',tab:'w',d:iso(new Date(D(last.date).getFullYear(),D(last.date).getMonth(),D(last.date).getDate()+gap+1)),t:'Több mint egy hónapja nincs súlymérés',b:`Az utolsó mérés: ${fmtDate(D(last.date))}. A forrás szerint nyúlnál havi mérés javasolt (MediRabbit).`})}}
  /* terrárium: ugyanaz az érték az utolsó 3 mérésben mind a célon kívül */
  if(hasTerra(p)){const T=TERRA[gkey(p)],l=recs(p,'terra').slice(0,3),tod=e=>e.tod||'d';
    if(T&&l.length===3)terraFields(p).forEach(f=>{const st=l.map(e=>tStat(e[f],tRange(T,f,tod(e))));if(st.every(s=>s==='lo'||s==='hi')){const r=T[f];
      out.push({k:'terra:'+f,tab:'terra',d:l[0].date,t:`${tLabel(p,f)}: az utolsó 3 mérés a célértéken kívül`,b:`Mért értékek: ${l.map(e=>tNum(e[f])+' '+TF[f][1]).join(', ')}; nappali cél: ${tGoal(r)} ${TF[f][1]}. Ellenőrizd a beállítást és a mérőeszközt.`})}})}
  /* víz: az utolsó mérésben a célon kívüli értékek */
  if(grp(p)==='hal'){const G=wGoals(p),e=recs(p,'water')[0];
    if(e){const bad=wFields(p).filter(f=>e[f]!=null&&G[f]&&['lo','hi'].includes(wStat(e[f],G[f])));
      if(bad.length)out.push({k:'water',tab:'water',d:e.date,t:`Vízértékek a célon kívül (${fmtDate(D(e.date))})`,b:bad.map(f=>`${WF[f][2]} ${aqNum(f,e[f])}${WF[f][1]?' '+WF[f][1]:''} (cél: ${wGoal(f,G[f])})`).join('; ')+'.'})}}
  /* tünetnapló: az utolsó 7 nap */
  const from7=iso(new Date(t-7*DAY)),sym=recs(p,'sym').filter(e=>e.date>=from7&&e.date<=tdS),cnt={};
  sym.forEach(e=>{const k=String(e.text||'').trim().toLowerCase();if(k)(cnt[k]=cnt[k]||[]).push(e)});
  Object.values(cnt).filter(a=>a.length>1).forEach(a=>out.push({k:'sym:'+a[0].id,tab:'sym',d:a[0].date,t:`Ismétlődő tünet: „${a[0].text}” (${a.length}× az utolsó 7 napban)`,b:'Ha nem múlik el, kérdezd az állatorvost.'}));
  const sev=sym.find(e=>e.sev==='sulyos');if(sev)out.push({k:'sev',tab:'sym',d:sev.date,t:`Súlyos tünetet rögzítettél (${fmtDate(D(sev.date))})`,b:'Ha még fennáll, fordulj állatorvoshoz vagy ügyelethez.'});
  return out}
function watchHtml(p){if(!premOK('watch'))return'';const l=watchFor(p);if(!l.length)return'';
  return`<h2>Figyelő</h2><ul class="tasks" id="watchList">${l.map(a=>`<li class="late"><div style="flex:1;min-width:0"><b>${esc(a.t)}</b><span class="when">${esc(a.b)}</span></div><button class="btn ghost small" data-act="watchGo" data-k="${a.tab}">Megnézem</button></li>`).join('')}</ul>
  <p class="sub" style="margin-top:8px">A figyelő a naplóidból jelez, nem diagnosztizál. ${DISC}</p>`}
const BACK='<button class="btn text back" data-act="tab" data-tab="hub">‹ Gondozás</button>';
/* ---------- Tápkészlet-figyelő (okt. 28.; prémium) ----------
   Adat az állaton: p.stock {name?, g (összes gramm), d (napi gramm), start (kibontás napja), w (figyelmeztetés ennyi nappal előtte: 3|5|7|10)},
   p.stockHist: az utolsó 5 lezárt zsák {name?, g, d, start, end}. Számítás: elég = g/d nap; elfogy = start + floor(g/d) nap.
   A napi adag javaslata a Táplálkozás lap meglévő becsléséből (kcalRange + kcal/100 g), ha van; a gazdi átírhatja. Szerver és AI nincs. */
const STOCK_W=[3,5,7,10];
const stockWord=p=>grp(p)==='emlos'?'táp':'eleség';
/* v107 (tesztelői javaslat, #59): rovareleséghez darab is. p.stock.u==='db' → g = darabszám, d = napi darab; hiányzó u = gramm (régi zsákok változatlanok) */
const stDb=o=>!!o&&o.u==='db';
const stQty=(o,v)=>stDb(o)?v+' db':v>=1000?fmtKg(v/1000)+' kg':v+' g';
const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
function stockInfo(p,t=today()){const s=p.stock;if(!s||!(s.g>0)||!(s.d>0)||!DATE_OK.test(String(s.start)))return null;
  const days=Math.floor(s.g/s.d),end=addDays(D(s.start),days),left=Math.round((end-t)/DAY),w=STOCK_W.includes(+s.w)?+s.w:7;
  return{days,end,left,w,warnDay:addDays(end,-w),pct:Math.max(0,Math.min(100,Math.round(left/days*100)))}}
const stockSugg=p=>{const kc=kcalRange(p),k=+p.kcal100||0;return kc&&k?Math.round((kc[0]+kc[1])/2/k*100/5)*5:0};
const stockDue=(p,t=today())=>{if(!premOK('food'))return null;const i=stockInfo(p,t);return i&&i.left<=i.w?i:null};
const stockMsg=(p,i)=>i.left<0?`Elfogyott a ${stockWord(p)} (becslés)`:i.left===0?`Ma fogy el a ${stockWord(p)} (becslés)`:`Fogyóban a ${stockWord(p)}: kb. ${i.left} napra elég`;
/* v97 (Csaba kérése, dec. 7.): tápkészlet és költségek összekötése. A zsákhoz tartozó kiadás egy 'cost' esemény (food); a zsák a
   costId-vel hivatkozik rá. Az ár forrása a kiadás (ha törölték, a zsákon tárolt ft). Napi költség = ár / a zsák napjainak száma. */
const stockCost=(p,o)=>o&&o.costId?S.events.find(e=>e.id===o.costId&&e.kind==='cost'&&e.petId===p.id):null;
const stockFt=(p,o)=>{const e=stockCost(p,o);return e?e.ft:o&&o.ft>0?o.ft:0};
const stockNote=o=>clean(`${o.name||(stDb(o)?'Eleség':'Táp')} - ${stQty(o,o.g)}`,60);
function stockLinkCost(p,o,ft){/* ár megadva: kiadás létrehozása vagy frissítése; üres: a meglévő kapcsolat megmarad, ár nélkül */
  const e=stockCost(p,o);if(!(ft>0)){if(e)o.ft=e.ft;return}
  if(e)Object.assign(e,{ft,date:o.start,note:stockNote(o)});else{const id=newId();S.events.push({id,petId:p.id,kind:'cost',cat:'food',ft,date:o.start,note:stockNote(o)});o.costId=id}o.ft=ft}
const stockClose=(p,edit)=>{if(edit||!p.stock)return;const old=p.stock,end=iso(today())>=old.start?iso(today()):old.start,ft=stockFt(p,old);p.stockHist=[{name:old.name,g:old.g,d:old.d,start:old.start,end,...(ft?{ft}:{}),...(stDb(old)?{u:'db'}:{})},...(Array.isArray(p.stockHist)?p.stockHist:[])].slice(0,5)};
/* v98 (Csaba ötlete, dec. 7.): a Tanácsadó lássa a készletet. Egy profilsor, csak az aktuális állat, csak premOK('food') mellett;
   ár nélkül (a standing utasítás szerint árat nem adunk), a név a clean(…,40)-nel szűrt mező; az aiPayload aiClean(…,200)-zal vágja. */
const stockAi=p=>{if(!premOK('food'))return null;const s=p.stock,i=stockInfo(p);if(!i)return null;const w=stockWord(p),nm=clean(s.name||'',40);
  return`- ${w[0].toUpperCase()+w.slice(1)}készlet (az app becslése): ${nm?nm+' – ':''}${stQty(s,s.g)}, napi ${stQty(s,s.d)}, kibontva ${s.start}, ${i.left>0?`kb. ${i.left} napra elég (várhatóan ${iso(i.end)}-ig)`:i.left===0?'ma fogy el':'a becslés szerint elfogyott'}`};
const ftDay=(ft,days)=>ft>0&&days>0?ftTxt(Math.round(ft/days)):'';
function stockHtml(p){const s=p.stock,i=stockInfo(p),w=stockWord(p),H=Array.isArray(p.stockHist)?p.stockHist:[];
  if(!premOK('food')&&!s)return'';
  return`<h2>${w[0].toUpperCase()+w.slice(1)}készlet</h2><div class="card" id="stockCard">${i?`<b>${esc(s.name||(stDb(s)?'Aktuális kiszerelés':'Aktuális zsák'))}</b><span class="when">${stQty(s,s.g)}, napi ${stQty(s,s.d)} · kibontva: ${fmtDate(D(s.start))}</span>
    <div class="num" style="margin-top:8px">${i.left>0?`kb. ${i.left} napra elég`:i.left===0?'ma fogy el':'elfogyott'}</div><span class="when">várhatóan ${fmtDate(i.end)}-ig tart (összesen kb. ${i.days} nap)</span>${stockFt(p,s)?`<p class="sub" style="margin:6px 0 0" id="stockFt">Ár: ${ftTxt(stockFt(p,s))} · kb. ${ftDay(stockFt(p,s),i.days)} naponta${stockCost(p,s)?' (a Költségekben is szerepel)':''}</p>`:''}
    <div style="height:8px;border-radius:4px;background:var(--soft);margin:10px 0 4px"><div style="height:8px;border-radius:4px;background:${i.left<=i.w?'var(--alert)':'var(--brand)'};width:${Math.max(2,i.pct)}%"></div></div>
    <p class="sub" style="margin:6px 0 10px">${i.w} nappal előtte szólunk. Ez becslés a beírt napi adagból: ha többet vagy kevesebbet adsz, módosítsd.</p>
    ${premOK('food')?`<button class="btn small" data-act="stockNew">Új zsák</button> <button class="btn text" data-act="stockEdit">Szerkesztés</button>`:''}`
    :`<p class="sub" style="margin:0 0 10px">Írd be, mekkora zsákot bontottál, és mennyit adsz belőle naponta. Kiszámoljuk, meddig tart, és szólunk, mielőtt elfogy.</p>${premOK('food')?`<button class="btn small" data-act="stockNew">Zsák rögzítése</button>`:''}`}
  ${H.length?`<details class="acc" style="margin:10px 0 0"><summary>Előző zsákok (${H.length})</summary><ul class="list">${H.map(h=>{const real=Math.round((D(h.end)-D(h.start))/DAY),plan=Math.floor(h.g/h.d);return`<li><div style="flex:1;min-width:0">${esc(h.name||'Zsák')}<span class="when">${fmtDate(D(h.start))} – ${fmtDate(D(h.end))}: ${real} nap (a beírt adaggal ${plan} nap lett volna)${h.ft>0?`, ${ftTxt(h.ft)}${real>0?`, kb. ${ftDay(h.ft,real)} naponta`:''}`:''}</span></div></li>`}).join('')}</ul></details>`:''}</div>`}
function stockSheet(edit){const p=pet();if(!p||!premOK('food'))return;const s=edit&&p.stock?p.stock:null,sg=stockSugg(p),big=s?s.g>=1000:true;
  openSheet(`<h2>${s?'Zsák szerkesztése':'Új zsák'}</h2>${!s&&p.stock?`<p class="sub">Az előző zsák lezárul a mai nappal, és bekerül az előzmények közé.</p>`:''}
  <label class="f"><span>Megnevezés (nem kötelező)</span><input id="stName" maxlength="40" value="${esc(s?s.name:'')}" placeholder="pl. márka és fajta"></label>
  <div class="f"><span>Kiszerelés</span><div class="row" style="gap:8px"><input id="stG" inputmode="decimal" maxlength="7" style="flex:1" value="${s?(stDb(s)?s.g:big?fmtKg(s.g/1000):s.g):''}" placeholder="${big?'pl. 12':'pl. 400'}"><select id="stU" style="width:96px">${[['kg','kg'],['g','g'],['db','db']].map(([v,n])=>`<option value="${v}"${(stDb(s)?'db':big?'kg':'g')===v?' selected':''}>${n}</option>`).join('')}</select></div></div>
  <label class="f"><span id="stDL">Napi adag (${stDb(s)?'darab':'gramm'})</span><input id="stD" inputmode="numeric" maxlength="4" value="${s?s.d:sg||''}"${!s&&sg?` data-sg="${sg}"`:''} placeholder="${stDb(s)?'pl. 5':'pl. 250'}"></label>
  <p class="sub" id="stDbHint" style="margin-top:-6px"${stDb(s)?'':' hidden'}>Rovareleségnél (pl. tücsök, sáska) add meg a dobozban lévő darabszámot és a napi darabot.</p>
  ${sg&&!s?`<p class="sub" id="stSg" style="margin-top:-6px">A Táplálkozás lap becslése alapján kb. ${sg} g; ha mást adsz, írd át.</p>`:''}
  <label class="f"><span>Ár (Ft, nem kötelező)</span><input id="stFt" inputmode="numeric" maxlength="9" value="${s&&stockFt(p,s)?stockFt(p,s):''}" placeholder="pl. 18990"></label><p class="sub" style="margin-top:-6px">Ha megadod, a Költségekbe is bekerül, és kiszámoljuk a napi költséget.</p>
  <label class="f"><span>Mikor bontottad ki?</span><input type="date" id="stStart" value="${s?s.start:iso(today())}" max="${iso(today())}"></label>
  <label class="f"><span>Mikor szóljunk?</span><select id="stW">${STOCK_W.map(n=>`<option value="${n}"${(s?+s.w:7)===n?' selected':''}>${n} nappal előtte</option>`).join('')}</select></label>
  <p class="err" id="stErr" role="alert" hidden></p><button class="btn" data-act="stockSave" data-edit="${s?1:''}">Mentés</button>${s?'<button class="btn ghost" style="color:var(--alert)" data-act="stockDel">Készletfigyelés törlése</button>':''}<button class="btn ghost" data-act="close">Mégse</button>`)}
function vFood(p){
  const F=FOOD[gkey(p)],st=stageOf(p),L=limitsFor(p);
  if(!F&&VARPICK[p.species])return`${BACK}<h1>Táplálkozás</h1>${varPick(p)}${infoNote('food',p,1)}`;
  if(!F)return`${BACK}<h1>Táplálkozás</h1><div class="card" style="margin-top:14px"><p>Ehhez a fajhoz (${esc(speciesLabel(p))}) nincs beépített etetési útmutató.</p><p class="sub">Az étrendről a fajhoz értő állatorvost kérdezd, általános tájékozódáshoz pedig a Tanácsadót.</p><button class="btn" data-act="tab" data-tab="ai">Kérdezd a Tanácsadót</button></div>${stockHtml(p)}${foods(p).length?`<h2>Ajánlott eleségek és kiegészítők</h2>${tierChips()}<div style="height:10px"></div>${prodList(p,foods(p))}<p class="sub" style="margin-top:10px">${PNOTE}</p>`:PEMPTY[kitOf(p)]?`<p class="sub" style="margin-top:14px">${PEMPTY[kitOf(p)]}</p>`:''}${infoNote('food',p,1)}`;
  /* adatvezérelt adatlap: ami az adott fajnál hiányzik (táplista, szakasz szerinti gyakoriság), az a lapról is kimarad */
  const kc=kcalRange(p),k100=+p.kcal100||0,meals=F.meals&&st?F.meals[st]:0,fl=foods(p),freq=(F.freq&&st&&F.freq[st])||F.freqAll||'';let portion;
  if(F.base)portion=`<ul class="tips" style="margin-bottom:-12px">${F.base.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
  else if(!kc)portion=`<p class="sub">Add meg ${esc(petName(p))} súlyát, és megbecsülöm a napi energiaigényét.</p><button class="btn small" data-act="wNew">Súly rögzítése</button>`;
  else{const g=k100?kc.map(v=>Math.round(v/k100*100/5)*5):null;
    portion=`<div class="num">kb. ${kc[0]}–${kc[1]} kcal</div><span class="when">naponta, ${fmtKg(+p.weight)} kg testsúlyra</span>
    <label class="f"><span>A táp energiatartalma (kcal / 100 g, a csomagolásról)</span><input id="kcalIn" inputmode="decimal" value="${k100?fmtKg(k100):''}" placeholder="pl. 360"></label>
    ${g?`<p><b>Ez kb. ${g[0]}–${g[1]} g naponta</b> ebből a tápból${meals?`, ${meals} étkezésre osztva alkalmanként kb. ${Math.round(g[0]/meals)}–${Math.round(g[1]/meals)} g`:''}. A jutalomfalatot is számold bele.</p>`:'<p class="sub">Írd be az értéket, és grammra váltom.</p>'}
    <p class="sub" style="margin:0">Tájékoztató becslés a testsúlyból, az életszakaszból és az ivartalanításból. Az egyéni igény eltérhet: a táp etetési táblázata és az állatorvos az irányadó.${st==='kolyok'||st==='novendek'?' Növésben a súly gyorsan változik, mérd és frissítsd gyakran.':''}</p>`}
  return`${BACK}<h1>Táplálkozás</h1><p class="sub" style="margin-top:4px">${esc(petName(p))}, ${fmtAge(p)}${st?', '+stHU(p,st).toLowerCase():''}</p>
  <h2>${F.h||'Napi adag'}</h2><div class="card">${portion}</div>${stockHtml(p)}${fishFeed(p)}
  ${fl.length?`<h2>Ajánlott ${grp(p)==='emlos'?'tápok':'eleségek'}${STAGED_FOOD.has(p.species)&&st?` ${stHU(p,st).toLowerCase()} korra`:''}</h2>${tierChips()}<div style="height:10px"></div>${prodList(p,fl)}<p class="sub" style="margin-top:10px">${PNOTE}</p>${aiBox(p,'food','Személyre szabott tápajánlás kérése')}`:''}
  ${freq?`<h2>Etetési gyakoriság</h2><p>${freq}</p>`:''}
  ${F.sw===false?'':`<h2>Tápváltás</h2>${F.sw?`<p>${F.sw}</p>`:F.base?'<p>Kisemlősnél lassan, legalább 2 hét alatt válts, az új eleséget fokozatosan a régihez keverve.</p>'
    :`<p>Új tápra fokozatosan, 7–10 nap alatt válts, a régihez keverve.</p><div class="plan">${[['1–3. nap',25],['4–6. nap',50],['7–9. nap',75],['10. naptól',100]].map(([d,n])=>`<div><i style="--h:${n}%"></i><b>${n}%</b><span>${d}</span></div>`).join('')}</div>
    <p class="sub">Az oszlop az új táp arányát mutatja. Felnőtt tápra kb. ${L[1]} hónapos kor körül érdemes áttérni; a szenior tápról az állatorvossal egyeztess.</p>`}`}
  ${F.bad.length?`<h2>Tilos vagy kerülendő ételek</h2><ul class="bad">${F.bad.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:F.extra?'<h2>Jó tudni</h2>':''}${F.extra?`<p class="sub" style="margin-top:10px">${F.extra}</p>`:''}
  ${F.bad.length?'<p class="note warn">Ha mégis evett valamelyikből, vagy mérgezésre gyanakszol, azonnal fordulj állatorvoshoz.</p>':''}${srcBox(p,'food')}${infoNote('food',p,1)}`}
let tier='all',pCat='tap',careSt=null,aiRun=null,aiErr=null,symOpen='';
const tierChips=()=>`<div class="seg2" role="group" aria-label="Árkategória">${[['all','Mind'],['k','Közép'],['p','Prémium']].map(([v,n])=>`<button data-act="tier" data-v="${v}" aria-pressed="${tier===v}">${n}</button>`).join('')}</div>`;
/* egy ajánlás: konkrét terméknél az egész sor a termék oldalát nyitja; gyűjtősornál a márkanév és minden ellenőrzött tétel külön link */
function prodRow(p,x){const sg=ROWSEG[x[0]],pit=(t,u)=>u?`<a class="pit" ${ext(u)}>${esc(t)}</a>`:`<span class="pit off">${esc(t)}</span>`;
  if(sg)return`<div><b>${esc(sg.t)}</b><span class="pits">${sg.l.map(([t,u])=>pit(t,u)).join('')}</span></div>`;
  if(x.length<3)return`<a class="plink" ${ext(rowUrl(x))}><b>${esc(x[0])}</b></a>`;
  return`<div><a class="plink" ${ext(brandHome(p,x[0]))}><b>${esc(x[0])}</b></a><span class="pits">${parts(x[1]).map(t=>pit(t,plGet(p,x[0],t.replace(/\s*\(.*\)$/,'')))).join('')}</span></div>`}
function prodList(p,l,all){const f=l.filter(x=>all||tier==='all'||x[x.length-1]===tier);
  return f.length?`<ul class="tasks">${f.map(x=>{const pr=x[x.length-1]==='p';return`<li>${prodRow(p,x)}<span class="tag${pr?' prem':''}" style="margin:0">${pr?'prémium':'közép'}</span></li>`}).join('')}</ul>`:'<p class="sub">Ebben a szűrésben nincs találat.</p>'}
function aiBox(p,key,label){
  const r=(S.ai[p.id]||{})[key],k=p.id+':'+key,run=aiRun&&aiRun.key===k;
  return`<div class="card" style="margin-top:12px">${run?`<div class="aitext" id="aiOut">${esc(aiRun.text)||'Gondolkodom…'}</div><p style="margin:10px 0 0"><button class="btn ghost small" data-act="aiStop">Leállítás</button></p>`
    :r?`<div class="aitext">${esc(r.t)}</div>${skipHtml(r.skip)}<small class="disc">${DISC}</small>${repHtml('b:'+key,r)}<p style="margin:10px 0 0"><button class="btn ghost small" data-act="aiGo" data-key="${key}"${aiRun?' disabled':''}>Új ajánlás kérése</button></p>`
    :aiGate()?`<p class="sub" style="margin:0 0 10px">Személyre szabott ajánláshoz lépj be a fiókodba.</p><button class="btn ghost" data-act="auOpen" data-m="in">Belépés</button>`
    :`<button class="btn" data-act="aiGo" data-key="${key}"${aiRun?' disabled':''}>${label}</button>`}${aiErr&&aiErr.key===k?`<p class="err" style="margin-bottom:0">${esc(aiErr.t)}</p>`:''}</div>`}
/* feladatgombok (táp, vitamin, otthon, játék, termék): a feladat szövege a szerveren van, innen csak a neve és a listák mennek */
function aiTaskData(p,key){const pl=c=>((prodOf(p)||{})[c]||[]).map(x=>`${x[0]} (${x[1]})`),it=l=>({items:l.map(s=>aiClean(s,160)).filter(Boolean).slice(0,40)});
  if(key==='food')return it(foods(p).map(x=>x[0]));
  if(key==='home')return it([...pl('alom'),...pl('felsz')]);
  if(key==='play')return it(pl('jatek'));
  if(key.startsWith('prod_')){const c=key.slice(5),l=c==='tap'?foods(p):(prodOf(p)||{})[c]||[];return{task:'prod',cat:aiClean(pcat(p)[c],40),tier,...it(l.map(x=>x.slice(0,-1).join(' – ')+(x[x.length-1]==='p'?' (prémium)':' (közép)')))}}
  return{}}
async function runAi(key,body,store){
  const p=pet();if(!p||aiRun)return;aiErr=null;const k=p.id+':'+key;
  const lim=aiLimit();if(lim){aiErr={key:k,t:aiErrText(lim)};render();return}
  aiRun={key:k,text:'',ctl:new AbortController()};render();
  try{const res=await aiCall(body,{signal:aiRun.ctl.signal});store(res.text,res.sig,res.skip)}
  catch(e){if(!e||e.code!=='cancelled')aiErr={key:k,t:aiErrText(e,{key})}}
  aiRun=null;save('chat');render()}
const symAsk=e=>{symOpen=e.id;const p=pet();aiConsent(()=>runAi('sym:'+e.id,aiPayload(p,'sym',{sym:noteClean(e.text),symDate:e.date,symSev:e.sev||''}),(t,sig,sk)=>{e.ai=t;e.aiSig=sig||'';delete e.aiRep;if(sk)e.aiSkip=sk;else delete e.aiSkip}))};
/* v105 (tesztelői javaslat, #52): „Tudtad?” érdekesség fajonként, csak igazolt forrással.
   A szöveg statikus (nem felhasználói adat), mégis esc()-pel írjuk ki. A Tanácsadó szerveroldalon (advisor Z15) ugyanezt kapja. */
const TUDTAD={kanari:{t:'A kanári a Kanári-szigetekről kapta a nevét, ahol vadon is él. A szigetek neve a latin Canaria (insula) szóból ered, amelyet az ókori Idősebb Plinius a szigeten élő sok, nagy termetű kutyával magyarázott (latinul canis = kutya). Ez a magyarázat nem biztos: a név egy ott élt nép nevéből is eredhet.',
  src:[['Etymonline: canary (szófejtés)','https://www.etymonline.com/word/Canary']]}};
const tudtadCard=p=>{const x=TUDTAD[p.species];return x?`<div class="card guide" id="tudtad"><b>Tudtad?</b><p>${esc(x.t)}</p><details class="acc" style="margin:6px 0 0;padding:0;border:0;background:none"><summary style="min-height:44px">Forrás</summary><ul class="srcs">${x.src.map(([n,u])=>`<li><a ${ext(u)}>${esc(n)}</a></li>`).join('')}</ul></details></div>`:''};
let cTab='guide',lesOpen='';
function vCare(p){
  const k=gkey(p),C=CARE[k],cur=stageOf(p);
  if(!C&&VARPICK[p.species])return`${BACK}<h1>Tartás és nevelés</h1>${varPick(p)}`;
  if(!C)return`${BACK}<h1>Tartás és nevelés</h1><div class="card" style="margin-top:14px"><p>Ehhez a fajhoz (${esc(speciesLabel(p))}) nincs beépített útmutató.</p><p class="sub">A tartásáról a jobb alsó Kérdezz gombbal a Tanácsadót kérdezheted.</p></div>${prodOf(p)?['felsz','alom','jatek'].filter(c=>(prodOf(p)[c]||[]).length).map(c=>`<h2>${pcat(p)[c]}</h2>${prodList(p,prodOf(p)[c],1)}`).join('')+`<p class="sub" style="margin-top:10px">${PNOTE}</p>`:''}`;
  const ask=(q,l='Kérdezd erről a Tanácsadót')=>`<button class="btn text" style="padding:0" data-act="askQ" data-q="${esc(q)}">${l}</button>`;
  const card=([t,d,br])=>`<div class="card guide"><b>${t}</b><p>${d}</p>${br?`<p style="color:var(--ink)"><span class="tag" style="margin:0 6px 0 0">bevált márkák</span>${brs(br,p)}</p>`:''}</div>`;
  /* adatvezérelt adatlap: csak azok a fülek látszanak, amelyekhez az adott fajnál van tartalom */
  const has={guide:C.g,home:HOME[k],les:(LESSONS[k]||[]).length,play:PLAY[k],prob:C.p,trip:TRIP[k]},tabs=Object.keys(CT).filter(x=>has[x]),ct=tabs.includes(cTab)?cTab:tabs[0];
  let b='';
  /* v94 (Csaba döntése, dec. 4.): a „Kinek való?” kártya itt már nem kell (az állat megvan), és csak az aktuális életszakasz útmutatója látszik, szakaszváltó nélkül */
  if(ct==='guide'){const st=cur&&C.g[cur]?cur:null,list=(st&&C.g[st])||C.g.all||[];
    b=`${fishCard(p)}${tudtadCard(p)}${st?`<h2>Útmutató ${stHU(p,st).toLowerCase()} korra</h2>`:'<h2>Útmutató</h2>'}${moreCards(list,card)}
    ${C.i?`<h2>Ötletek a mindennapokra</h2>${moreTips(C.i,x=>`<li>${x}</li>`)}`:''}`}
  if(ct==='home')b=`<h2>Mire van szüksége otthon?</h2>${moreCards(HOME[k],card)}
    ${HOME[k].some(c=>c[2])?`<p class="sub" style="margin-top:10px">${PNOTE}</p>`:''}<h2>Személyre szabott ajánlás</h2>${aiBox(p,'home','Mi kell neki pontosan? Ajánlás kérése')}`;
  if(ct==='les'){const done=p.lessons||{};
    b=`<p class="sub" style="margin-top:14px">Rövid, napi gyakorlásra szánt leckék. Jutalmazással taníts, büntetés nélkül; egy alkalom néhány perc legyen.</p>${LESSONS[k].map(x=>{const ok=done[x.k],now=!ok&&(!x.st||x.st.includes(cur));
      return`<details class="acc"${lesOpen===x.k?' open':''}><summary>${ok?'<span class="ok">✓</span>':''}${x.t}${now?'<span class="tag" style="margin:0">most időszerű</span>':''}</summary><ol class="steps2">${x.s.map(t=>`<li>${t}</li>`).join('')}</ol>${x.tip?`<p class="sub">${x.tip}</p>`:''}
      <p><button class="btn small${ok?' ghost':''}" data-act="lesDone" data-k="${x.k}">${ok?'Még gyakoroljuk':'Megtanulta'}</button></p><p>${ask(x.t+': hogyan tanítsam meg neki lépésről lépésre, és mit tegyek, ha elakadunk?','Elakadtatok? Kérdezd a Tanácsadót')}</p></details>`}).join('')}`}
  if(ct==='play'){const P=PLAY[k],J=(prodOf(p)||{}).jatek;
    b=`<h2>Mozgásigény${cur?` ${stHU(p,cur).toLowerCase()} korban`:''}</h2><p>${(cur&&P.need[cur])||P.need.all}</p>${P.walk?`<h2>Séta</h2><p>${P.walk}</p>`:''}
    ${P.games?`<h2>Játékok</h2>${moreTips(P.games,x=>`<li>${x}</li>`)}`:''}${J&&J.length?`<p class="sub">Bevált játékmárkák: ${J.map(x=>`${blink(x[0],p)} (${parts(x[1]).map(t=>{const u=plGet(p,x[0],t);return u?`<a class="blink" ${ext(u)}>${esc(t)}</a>`:esc(t)}).join(', ')})`).join('; ')}.</p>`:''}
    <h2>Így foglalkozz vele</h2><p>${P.engage}</p><h2>Személyre szabott terv</h2>${aiBox(p,'play','Napi mozgás- és játékterv kérése')}`}
  if(ct==='prob')b=`<h2>Gyakori problémák</h2>${C.p.map(([q,a])=>`<details class="acc"><summary>${q}</summary><p>${a}</p><p>${ask(q+': mit tegyek?')}</p></details>`).join('')}`;
  if(ct==='trip')b=`<h2>Utazás és szállítás</h2>${TRIP[k].map(card).join('')}${TRIP_ON(k)?tripMore(p,k):''}
    <p class="sub" style="margin-top:10px">Tájékoztató összefoglaló. A szabályok változhatnak: külföldi út előtt mindig ellenőrizd a hatályos feltételeket a Nébihnél és a célország hatóságánál.</p><p>${ask('Mire figyeljek, ha utazom vele, vagy szállítanom kell?')}</p>`;
  return`${BACK}<h1>Tartás és nevelés</h1><p class="sub" style="margin-top:4px">${esc(petName(p))}, ${fmtAge(p)}${cur?', '+stHU(p,cur).toLowerCase():''}</p>
  <div class="seg2" role="group" aria-label="A Tartás és nevelés részei">${tabs.map(x=>`<button data-act="cTab" data-v="${x}" aria-pressed="${ct===x}">${CT[x]}</button>`).join('')}</div>${b}${infoNote('care:'+ct,p,ct==='prob')}${srcBox(p,ct==='trip'?'trip':'care')}`}
function vProd(p){
  const P=prodOf(p),st=stageOf(p),C=pcat(p);
  if(!P)return`${BACK}<h1>Ajánlott termékek</h1><div class="card" style="margin-top:14px"><p>Ehhez a fajhoz (${esc(speciesLabel(p))}) nincs beépített terméklista.</p><p class="sub">Felszerelésről a jobb alsó Kérdezz gombbal a Tanácsadót kérdezheted.</p></div>`;
  const l=pCat==='tap'?foods(p):P[pCat]||[];
  return`${BACK}<h1>Ajánlott termékek</h1><p class="sub" style="margin-top:4px">${esc(petName(p))}, ${fmtAge(p)}${st?', '+stHU(p,st).toLowerCase():''}</p>
  <div class="seg2" role="group" aria-label="Kategória">${Object.entries(C).map(([k,n])=>`<button data-act="pCat" data-v="${k}" aria-pressed="${pCat===k}">${n}</button>`).join('')}</div>${tierChips()}<div style="height:10px"></div>
  ${l.length?prodList(p,l):`<p class="sub">${(pCat==='tap'&&!PROD[p.species]&&PEMPTY[kitOf(p)])||(PNONE[p.species]||{})[pCat]||'Ebben a kategóriában nincs beépített ajánlás.'}</p>`}<p class="sub" style="margin-top:10px">${PNOTE}</p>
  ${l.length?`<h2>Személyre szabott ajánlás</h2>${aiBox(p,'prod_'+pCat,'AI-ajánlás kérése ebben a kategóriában')}`:''}${infoNote('prod',p)}`}
/* v105 + v108 (tesztelői javaslat, #53): állatbarát helyek a Google Térképen – saját listánk nincs, a helyeket nem ellenőrizzük.
   A keresőszó rögzített (data-q), a település a meglévő cityIn mezőből jön, a mapUrl encodeURIComponent-tel kódol.
   v108: település nélkül (vagy az „Országszerte” kapcsolóval) az egész országban keres. A strandnál szándékos a többes szám:
   egyes számban a Google Térkép országos keresésnél egyetlen helyre ugrik, nem listát ad (kipróbálva dec. 22.). */
const PLACES={
 kutya:[['kutyabarát kávézó','Kutyabarát kávézó'],['kutyabarát étterem','Kutyabarát étterem'],['kutyafuttató','Kutyafuttató'],['kutyabarát strandok','Kutyabarát strand']],
 macska:[['macskakávézó','Macskakávézó'],['macskabarát szállás','Macskabarát szállás']]};
/* v109: szálláshoz és üzlethez nem a Térkép – ott sok találatnál nincs jele, hogy bevihető a kutya (kipróbálva dec. 22.), a bevásárlóközpont-
   keresés általános plázákat adott. Helyette külső gyűjtemény, kutyabarátként bejegyzett helyekkel. Rögzített https-címek,
   megnyitva és ellenőrizve: 2026. dec. 22. Macskához nem találtunk ilyen gyűjteményt. */
const PLACES_EXT={kutya:[['https://kutyabarathelyek.hu/hu/szallasok/','Kutyabarát szállások'],['https://kutyabarathelyek.hu/hu/kutyas-helyek/','Kutyabarát üzletek, más helyek']]};
const placesExt=k=>PLACES_EXT[k]?`<div id="placeExt"><h3 style="margin:18px 0 6px">Szállás és üzlet: kutyabarathelyek.hu</h3><p class="sub" style="margin:0 0 10px">Ezeknél a Térkép találatai nem elég megbízhatók, ezért egy külön gyűjteményt nyitunk meg, kutyabarátként bejegyzett helyekkel. Üzlethez ott szűrj a „Kutyabarát üzletek” típusra. Nem a mi listánk és nem fizetett ajánlás: indulás előtt itt is kérdezz rá.</p>
  <div class="places">${PLACES_EXT[k].map(([u,t])=>`<a class="btn ghost" target="_blank" rel="noopener noreferrer" href="${u}">${t}</a>`).join('')}</div></div>`:'';
const PLACES_TXT={
 kutya:{t:'Kutyabarát',s:'Kávézó, étterem, futtató, strand, szállás és üzlet egy helyen',n:'Indulás előtt kérdezd meg, beengedik-e a kutyát, és milyen feltételekkel.'},
 macska:{t:'Macskabarát',s:'Macskakávézó és macskabarát szállás a térképen',n:'Indulás előtt kérdezd meg, vihetsz-e macskát, és milyen feltételekkel: sok szállás csak kutyát fogad. A macskakávézóban a ház macskái fogadnak: a sajátodat csak előzetes egyeztetés után vidd.'}};
const PL_ALL='Magyarország';
let plAll=false; /* „Országszerte” kapcsoló: csak a memóriában, nem mentődik */
const plCity=()=>plAll||!S.settings.city?PL_ALL:S.settings.city;
const plWhere=()=>plCity()===PL_ALL?'Keresés: egész Magyarország'+(S.settings.city?'':'. Ha beírod a településed, a közelben keresünk.'):'Keresés: '+S.settings.city;
const placesSec=(p,h)=>{const l=p&&PLACES[p.species],x=l&&PLACES_TXT[p.species];return l?`${h?`<h2>${h}</h2>`:''}<p class="sub" style="margin:${h?'-4px':'0'} 0 10px">A Petavira nem ellenőrzi és nem ajánlja ezeket a helyeket, és a térkép olyat is mutathat, ahová nem vihetsz be állatot. ${x.n}</p>
  <label class="ck" id="plAllBox"${S.settings.city?'':' hidden'}><input type="checkbox" id="plAll"${plAll?' checked':''} style="min-height:0"><span>Országszerte keressen</span></label>
  <p class="sub" id="plWhere" style="margin:0 0 10px">${esc(plWhere())}</p>
  <div class="places" id="placeBtns">${l.map(([q,t])=>`<a class="btn ghost" data-q="${q}" target="_blank" rel="noopener noreferrer" href="${esc(mapUrl(q,plCity()))}">${t}</a>`).join('')}</div>${placesExt(p.species)}`:''};
/* a település vagy a kapcsoló változásakor a linkek és a felirat frissítése újrarajzolás nélkül (a mezőben marad a fókusz) */
function plSync(){if(!S.settings.city)plAll=false;const b=$('#plAllBox'),i=$('#plAll'),w=$('#plWhere');if(!w)return;
  b.hidden=!S.settings.city;i.checked=plAll;w.textContent=plWhere();document.querySelectorAll('#placeBtns a').forEach(a=>{a.href=mapUrl(a.dataset.q,plCity())})}
function vPlaces(p){
  return`<button class="btn text back" data-act="tab" data-tab="home">‹ Főoldal</button><h1>Állatbarát helyek</h1><p class="sub" style="margin-top:6px">${PLACES_TXT[p.species].t} helyek keresése a Google Térképen${PLACES_EXT[p.species]?' és egy külön gyűjteményben':''}.</p>
  <label class="f"><span>Település (nem kötelező)</span><input id="cityIn" value="${esc(S.settings.city||'')}" maxlength="60" placeholder="pl. Szeged vagy Budapest XI. kerület" autocomplete="address-level2"></label>
  ${placesSec(p)}<p class="sub" style="margin-top:12px">A keresés új lapon nyílik meg.</p>`}
function vVets(){
  const p=pet(),ex=!!p&&['hullo','keteltu','hal','madar','gerinctelen'].includes(grp(p)),c=S.settings.city||'',a=(q,l,cls)=>`<a class="btn ${cls}" data-q="${q}" target="_blank" rel="noopener noreferrer" ${c?`href="${esc(mapUrl(q,c))}"`:'aria-disabled="true"'}>${l}</a>`;
  return`${BACK}<h1>Állatorvosok</h1><p class="sub" style="margin-top:6px">Írd be a településed, és a Google Térkép megmutatja a közeli rendelőket. A Petavira nem ajánl és nem tárol állatorvosokat.${ex?' Ennél a fajnál egzotikus állatokhoz értő állatorvost keresünk.':''}</p>${vpBtn(p)}
  <label class="f"><span>Település</span><input id="cityIn" value="${esc(c)}" maxlength="60" placeholder="pl. Szeged vagy Budapest XI. kerület" autocomplete="address-level2"></label>
  <div id="mapBtns">${a(ex?'egzotikus állatorvos':'állatorvos',ex?'Egzotikus állatorvos keresése a térképen':'Állatorvos keresése a térképen','')}<div style="height:10px"></div>${a('állatorvosi ügyelet','Ügyelet keresése a térképen','ghost')}</div>
  ${placesSec(p,'Állatbarát helyek')}
  <p class="sub" style="margin-top:12px">A térkép új lapon nyílik meg. Az állatorvos kereséséhez add meg a települést.</p>`}
/* ---------- „Még nincs állatom": örökbefogadás ----------
   Csak létező szervezet. A cím a szervezet saját oldala, ahol a gazdit kereső állatait mutatja be
   (ahol ilyen aloldalt nem találtunk, a főoldala). A linkek nem fizetett hirdetések.
   Sor: [megye, név, település, kutyás cím, macskás cím, megjegyzés?]; a macskás címnél '=' : ugyanaz, mint a kutyás, '' : nincs.
   Átnézve: 2026. október; a források és az ellenőrzés módja a projekt petvia-nincs-allatom.md dokumentumában. */
const MEGYEK=['Budapest','Bács-Kiskun','Baranya','Békés','Borsod-Abaúj-Zemplén','Csongrád-Csanád','Fejér','Győr-Moson-Sopron','Hajdú-Bihar','Heves','Jász-Nagykun-Szolnok','Komárom-Esztergom','Nógrád','Pest','Somogy','Szabolcs-Szatmár-Bereg','Tolna','Vas','Veszprém','Zala'];
const SHELTERS=[
 ['Budapest','Illatos úti Állategészségügyi Szolgálat','Budapest, IX. kerület','https://ebtelep.hu/allatok/','='],
 ['Budapest','Noé Állatotthon Alapítvány','Budapest','https://www.noeallatotthon.hu/index.php?pid=1&faj=0&statusz=0','='],
 ['Budapest','Rex Kutyaotthon Alapítvány','Budapest, IV. kerület','https://www.rex.hu/hu/orokbefogadas/','='],
 ['Budapest','HEROSZ Budapesti Állatotthon','Budapest, XXII. kerület','https://herosz.hu/allatfajok/kutya/','https://herosz.hu/allatfajok/macska/'],
 ['Budapest','Vigyél Haza Alapítvány','Budapest','https://vigyelhaza.hu/kutyalista/',''],
 ['Budapest','Állatmentő Liga','Budapest','https://allatmentoliga.com/','='],
 ['Budapest','Ebremény Kutyavédő Egyesület','Budapest','https://www.ebremeny.hu/gazdikeresoink-kutyak/','https://www.ebremeny.hu/gazdikeresoink-macskak/'],
 ['Budapest','Kismaszat Állatmentő Egyesület','Budapest','https://kismaszat.hu/gazdikereso-kutyak/','https://kismaszat.hu/gazdikereso-macskak/'],
 ['Budapest','Eszkuláp Állatvédő Egyesület','Budapest','https://eszkulap.hu/vedenceink/',''],
 ['Budapest','Macskamentők Alapítvány','Budapest','','https://www.macskamentok.hu/gazdikeresok/'],
 ['Bács-Kiskun','Menhely az Állatokért','Kecskemét','https://menhely.eu/menhelyes-orokbefogadhato-allatok','='],
 ['Bács-Kiskun','Állatvédelmi Centrum Alapítvány','Helvécia','https://allatvedelmi-centrum.hu/elementor-82/',''],
 ['Bács-Kiskun','Kelebiai Kutyamentő Alapítvány','Kelebia','https://kelebiaikutyamentok.hu/gazdira-varunk',''],
 ['Bács-Kiskun','Jeromos Állatmentő és Természetvédelmi Egyesület','Baja','https://bajaikutyak.hu/',''],
 ['Baranya','Misina Természet- és Állatvédő Egyesület','Pécs','https://misina.hu/allataink/','='],
 ['Baranya','Komlói Állatvédő Közhasznú Egyesület','Komló','https://komloiallatvedok.hu/allatok/orokbefogadhato','='],
 ['Baranya','EBADTA Állat- és Természetvédők Egyesülete','Siklós','https://sosallatok.hu/gazdira-varnak/','='],
 ['Békés','Csabai Állatvédők','Békéscsaba','https://www.csabaiallatvedok.hu/orokbefogadhato/kutyak?category%5B%5D=24','https://www.csabaiallatvedok.hu/orokbefogadhato/macskak?category%5B%5D=25'],
 ['Békés','Battonyai Állatmentők Alapítványa','Battonya','https://kutyamento.hu/orokbefogadhato',''],
 ['Békés','Békési Állatvédők (Esély Állatvédő Egyesület)','Békés','http://www.bekesiallatvedok.hu/',''],
 ['Borsod-Abaúj-Zemplén','Miskolci Állatsegítő Alapítvány (MÁSA)','Miskolc','https://www.allatsegito.hu/gazdikereso/kutyak',''],
 ['Borsod-Abaúj-Zemplén','Miskolci Kóborkák Állatvédő Alapítvány','Miskolc','https://miskolcikoborkak.hu/','='],
 ['Borsod-Abaúj-Zemplén','Zemplén Gazdátlan Állataiért Alapítvány','Sátoraljaújhely','https://www.gazdatlankutya.hu/orokbe-fogadhato.html',''],
 ['Borsod-Abaúj-Zemplén','Angyalok a Cicákért Alapítvány','Kazincbarcika','','https://angyalokacicakert.hu/gazdikereso'],
 ['Csongrád-Csanád','Tappancs Állatvédő Alapítvány','Szeged','https://tappancs.hu/gazdit-keresunk/orokbefogadhato-kutyak','https://tappancs.hu/gazdit-keresunk/orokbefogadhato-cicak'],
 ['Csongrád-Csanád','Orpheus Állatvédő Egyesület','Szeged','https://ebangyal.hu/gazdikereso-kutya-cica-allatmenhely/','='],
 ['Csongrád-Csanád','Mogyoró Menedék','Szentes','http://www.mogyoro-haselnuss-szentes.hu/liste',''],
 ['Fejér','Fehérvári Állatotthon (HEROSZ)','Székesfehérvár','https://fehervariallatotthon.hu/gazdikereso.html','='],
 ['Fejér','Etyeki Állatvédők Egyesülete','Etyek','https://etyekimenhely.hu/kutyaink/',''],
 ['Fejér','Fema Állatmentők','Lovasberény','https://femaallatmentok.hu/gazdikereso-kutyak-2/',''],
 ['Győr-Moson-Sopron','Győri Állatmenhely (Emberek az Állatokért Alapítvány)','Győr','https://menhelygyor.hu/kutyak/','https://menhelygyor.hu/macskak/'],
 ['Győr-Moson-Sopron','Menedék Állatvédő Alapítvány','Mosonmagyaróvár','https://menedekmovar.hu/gazdikereso-kutyak/','https://menedekmovar.hu/gazdikereso-cicak/'],
 ['Hajdú-Bihar','„Együtt az Állatokért” Állatvédő Közhasznú Egyesület','Debrecen','https://debrecenikutyahaz.hu/orokbefogadhato-faj-szerint/kutyak/',''],
 ['Hajdú-Bihar','Hajdúszoboszlói Kutyabarátok Egyesület','Hajdúszoboszló','https://szoboszloimentes.hu/',''],
 ['Heves','Füzesabonyi Állatvédő Alapítvány','Füzesabony','https://fuzallatvedelem.hu/index.php?option=com_content&task=view&id=16&Itemid=36','='],
 ['Heves','Papamaci Árvái Alapítvány','Kál','https://www.papamaciarvai.hu/index.php?pageid=query',''],
 ['Jász-Nagykun-Szolnok','Szolnok Városi Állatotthon','Szolnok','https://szolnokvarosiallatotthon.hu/orokbe-fogadhato-kutyusaink/',''],
 ['Jász-Nagykun-Szolnok','Kóbor Szívek Állatmentő és Környezetvédő Alapítvány','Karcag','https://koborszivek.hu/gazdat-keres.php',''],
 ['Komárom-Esztergom','Bogáncs Kutya- és Kisállatotthon Alapítvány','Esztergom','https://www.bogancsotthon.hu/kutyaink','https://www.bogancsotthon.hu/macskak/macska-orokbefogadas/'],
 ['Komárom-Esztergom','Rex Komáromi Állatvédő Egyesület','Komárom','https://rexkomarom.hu/gazdikereso-kutyak/','https://rexkomarom.hu/gazdikereso-cicak/'],
 ['Komárom-Esztergom','Tappancs Állatotthon Alapítvány','Tatabánya','https://tappancsotthon.hu/gazditkeresunk',''],
 ['Nógrád','Mancs a Szívben Állatvédő Egyesület','Salgótarján','https://www.mancsaszivben.hu/gazdikeresok/',''],
 ['Nógrád','Lassie Állatmenhely','Salgótarján','https://www.lassieallatmenhely.hu/ebrendeszeti-telep/gazdit-keresunk',''],
 ['Pest','Szentendrei Árvácska Állatvédő Egyesület','Szentendre','https://arvacska.hu/fogadj-orokbe/orokbefogadhato-kutyak/','https://arvacska.hu/fogadj-orokbe/orokbefogadhato-cicak/'],
 ['Pest','Zöld Menedék Állatvédő Alapítvány','Vác','https://zoldmenedek.hu/kutya_macska/Gazdira_varo_kutyak.html','https://zoldmenedek.hu/kutya_macska/Macskak.html'],
 ['Pest','Elek-Ágh Állatmenhely Alapítvány','Tököl','https://www.elek-agh.hu/gazdikereso',''],
 ['Pest','Lelenc Kutyamentő Egyesület','Őrbottyán','https://www.lelenc.hu/kutyaink/gazdara-varo-kutyak/',''],
 ['Somogy','Kutyatár Természet- és Állatvédő Egyesület','Kaposvár','https://kutyatarkaposvar.hu/orokbefogadhato-kutyak/','https://kutyatarkaposvar.hu/orokbefogadhato-macskak/'],
 ['Somogy','Siófoki Állatvédő Alapítvány','Siófok','https://siofokiallatvedo.hu/orokbefogadas/',''],
 ['Szabolcs-Szatmár-Bereg','Állatbarát Alapítvány','Nyíregyháza','https://www.allatbarat.com/fogadj-orokbe-nyiregyhaza','='],
 ['Szabolcs-Szatmár-Bereg','Ugatlak Alapítvány','Kisvárda','https://ugatlakalapitvany.com/adopt.html',''],
 ['Szabolcs-Szatmár-Bereg','A Hangtalanokért Állatvédő Egyesület','Ibrány','https://a-hangtalanokert-allatvedo-egyesulet.webnode.hu/fotogaleria/',''],
 ['Tolna','Szekszárdi Kutyamenhely','Szekszárd','https://kutyamenhely.info/kutyatar',''],
 ['Tolna','Tamási Állatvédő Egyesület','Tamási','https://www.tamasiallatvedok.hu/gazdikeresok',''],
 ['Vas','Fekete István Állatvédő Egyesület','Szombathely','https://kutyamentok.hu/hu/gazdira-varunk/','='],
 ['Vas','Meggyeserdei Menedék Alapítvány','Celldömölk','https://www.kemenesaljakutyai.hu/gazdikeresoink/',''],
 ['Veszprém','Állatvédő Egyesület Veszprém','Veszprém','https://veszpremiallatvedok.hu/menhelyunk-lakoi',''],
 ['Veszprém','Assisi Szent Ferenc Állatmenhely Alapítvány','Tapolca','https://www.menhely-tapolca.hu/hu/orokbeadhato-kutyak/',''],
 ['Veszprém','Északbalatoni Ebmentő Egyesület','Balatonfüred','https://www.ebmenhely.eu/','','német nyelvű oldal'],
 ['Zala','Élettér Állat- és Természetvédő Egyesület','Nagykanizsa','https://eletter-kanizsa.hu/gazdit-keresunk/kutyak/','https://eletter-kanizsa.hu/gazdit-keresunk/cicak/'],
 ['Zala','Bogáncs Zalaegerszegi Állatvédő Egyesület','Zalaegerszeg','https://bogancsmenhely.hu/orokbe-fogadhato-kutyaink',''],
 ['Zala','Szimat Állatvédő Egyesület','Zalaszentgrót','https://www.szimat-ave.hu/','']];
/* ---------- „Még nincs állatom": fajtatiszta állat (fajtaklubok, tenyésztőlisták) ----------
   Egyes tenyésztőket nem ajánlunk: a link a hivatalos magyar szervezet (fajtaklub, MEOE Szövetség, Felis Hungarica)
   oldalára visz, ahol a tenyésztők listája van. A klub–fajta megfeleltetés forrása a MEOE Szövetség fajtaklub-listája.
   Csak ellenőrzött cím szerepel (2026. október): letöltéssel, vagy ahol az oldal a gépi letöltést tiltja, Csaba megnyitotta; részletek: petvia-nincs-allatom.md.
   KLUB: azonosító → [név, cím, mit nyit a link: t = tenyésztők listája, k = kennelek listája, o = a klub oldala] */
const KLUBL={t:'tenyésztők listája',k:'kennelek listája',o:'a klub oldala'};
const KLUB={
 pte:['Pannon Terrier Egyesület','https://www.pannonterrier.hu/index.php?link=tagok&m=29','t'],
 hbk:['Hungária Bulldog Klub','https://bulldogclubhungary.com/index.php/hu/tenyesztok-fejlec/tenyesztok','t'],
 hbs:['Hungária Bulldog Szekció Fajtagondozó Egyesület','https://www.bulldogsection.eu/','o'],
 ste:['Spániel Tenyésztők Egyesülete','https://spanielclubhungary.com/','o'],
 aapk:['Angol és Ausztrál Pásztorkutya Klub Egyesület','https://www.aapkk.hu/','o'],
 hcsc:['Hungária Collie Sheltie Corgi Tenyésztők Egyesülete','https://hcsc.hu/','o'],
 hbjk:['Hungária Belga Juhászkutya Klub','https://hbjk.hu/tenyesztok/','t'],
 hmc:['Hungária Malinois Club','https://www.hungariamalinoisclub.hu/','o'],
 mbe:['Magyar Bernipásztor Egyesület','https://www.bshc.fw.hu/','o'],
 abe:['Ázsiai Törpekutyák és Bichonok Fajtagondozó Egyesülete','https://www.abeinfo2014.com/tenyesztoink/','t'],
 ctpe:['Chihuahua és Törpespániel Tartók Kynológiai Egyesülete','https://www.meoectpe.com/','o'],
 htm:['Hungária Toymolosser Kutyások Egyesülete','https://www.meoectpe.com/','o'],
 hbox:['Hungária Boxer Klub','https://hungariaboxerklub.hu/tenyesztok/','t'],
 mbox:['Magyar Boxer Klub','https://boxerklub.hu/hu','o'],
 rrc:['Rhodesian Ridgeback Club Hungary','https://www.rrclubhungary.hu/','o'],
 hdk:['Hungária Dobermann Klub','https://www.hdk.hu/hu/','o'],
 mdm:['Magyarországi Drótszőrű Magyarvizsla Tenyésztők Egyesülete','https://drotszorumagyarvizsla.hu/magyar-kennelek/','k'],
 mekk:['Magyarországi Erdélyi Kopó Klub','https://www.erdelyikopo.net/kennelek/','k'],
 mrve:['Magyar Retriever és Vízikutya Egyesület','https://retrieveregyesulet.hu/','o'],
 agk:['Agár Klub','https://agarklub.hu/tenyesztok-2/','t'],
 mafe:['Magyarországi Agarasok Fajtagondozó Egyesülete','https://iwclub.hu/rolunk/tenyesztok/','t'],
 mafeo:['Magyarországi Agarasok Fajtagondozó Egyesülete','https://iwclub.hu/','o'],
 magfe:['Magyar Agár Fajtagondozó Egyesület','https://iwclub.hu/magyar-agar/tenyesztok/','t'],
 kar:['Karakán Klub Egyesület','https://www.karakan.hu/hu/klub-tenyesztoi/tenyesztok','t'],
 hkk:['Hungária Komondor Klub','https://komondorklub.hu/kennelek/aktivkennelek/','k'],
 mkke:['Magyar Komondor és Kuvasz Egylet','https://www.komondoregylet.hu/','o'],
 mkfe:['Magyar Kuvasz Fajtagondozó Egyesület','https://www.magyarkuvasz.hu/','o'],
 lfoe:['Leonbergi Fajtagondozó Országos Egyesület','https://www.leonbergiklub.hu/adatbazis/tenyesztok/','t'],
 mvke:['Magyar Vizsla Klub Egyesület','https://magyarvizslaklub.hu/kennelek/','k'],
 fmk:['Fényes Mudi Klub','https://www.fenyesmudiklub.hu/tagjaink-kenneljei/','k'],
 mme:['Magyar Mudi Egyesület','https://magyarmudi.weebly.com/kennelek.html','k'],
 mndk:['Magyarországi Német Dog Klub','https://www.mndkclub.com/','o'],
 hnje:['Hunnia-Rex Német Juhászkutya Egyesület','https://hnje.hu/tenyesztok/','t'],
 hpk:['Hungária Puli Klub','https://puli.hu/tenyeszetek/','t'],
 mpk:['Magyar Puli Klub','https://puliklub.hu/hu/tenyesztoink/tenyesztok','t'],
 pumi:['Magyar Pumi Klub','https://www.pumiklub.eu/hu/tenyesztes/tenyeszetek/pumi-tenyeszetek','t'],
 npe:['Nemzetközi Pumi Egyesület','https://pumik.hu/pumit-szeretnek/','t'],
 hmre:['Hírös Magyar Rottweiler Egyesület','https://www.rottweiler-hungary.hu/','o'],
 mtoe:['Magyar Tacskósok Országos Egyesülete','https://www.tacskosok.hu/','o'],
 mtte:['Magyar Tacskótenyésztők Egyesülete','https://magyartacsko.hu/','o'],
 mut:['Magyarországi Uszkárbarátok Társasága','https://www.poodleclub.hu/','o'],
 /* a következő címeket gépi letöltéssel nem lehetett ellenőrizni; Csaba nyitotta meg őket 2026. október 11-én */
 szk:['Szánhúzó Kutyások Kynológiai Egyesülete','https://szanhuzoklub.hu/','o'],
 spz:['Magyar Spitz Egyesület','https://www.spitz.hu/','o'],
 mmk:['Magyar Molosser Kedvelők Egyesülete','http://2016mmke.hu','o'],
 hsp:['Hungária Schnauzer Pinscher Klub','http://www.hspk.hu/','o'],
 msp:['Magyarországi Schnauzer Pinscher Dobermann Klub','https://www.mspdk.hu/','o'],
 nvk:['Német Vizsla Klub Magyarország','https://nemetvizslaklub.eu/','o'],
 tkk:['Társasági Kutyások Kynológiai Egyesülete','http://www.tkke.hu/hirek.html','o']};
/* fajta (a BREEDS.kutya nevei szerint) → klubok; amelyik fajta nincs itt, annál csak a MEOE Szövetség listája jelenik meg */
const FAJTAKLUB={'Akita':['szk'],'Amerikai staffordshire terrier':['pte'],'Angol bulldog':['hbk','hbs'],'Angol cocker spániel':['ste'],'Ausztrál juhászkutya':['aapk','hcsc'],
 'Belga juhászkutya (malinois)':['hbjk','hmc'],'Bernáthegyi':['mmk'],'Berni pásztorkutya':['mbe'],'Bichon frisé':['abe','tkk'],'Bichon havanese':['abe','tkk'],'Bolognai pincsi':['abe','tkk'],
 'Border collie':['aapk','hcsc'],'Boston terrier':['htm'],'Boxer':['hbox','mbox'],'Bullterrier':['pte'],'Cane corso':['mmk'],'Cavalier King Charles spániel':['ctpe'],'Csivava':['ctpe'],
 'Dalmata':['rrc'],'Dobermann':['hdk'],'Drótszőrű magyar vizsla':['mdm'],'Erdélyi kopó':['mekk'],'Francia bulldog':['htm'],'Golden retriever':['mrve'],
 'Ír farkaskutya':['mafe','agk'],'Kaukázusi juhászkutya':['kar','mmk'],'Komondor':['hkk','mkke'],'Közép-ázsiai juhászkutya':['kar','mmk'],'Kuvasz':['mkfe','mkke'],
 'Labrador retriever':['mrve'],'Leonbergi':['lfoe'],'Magyar agár':['magfe','agk'],'Magyar vizsla':['mvke'],'Máltai selyemkutya':['abe','tkk'],'Mopsz':['htm'],
 'Mudi':['fmk','mme'],'Német dog':['mndk'],'Német juhászkutya':['hnje'],'Óriás schnauzer':['hsp','msp'],'Pekingi palotakutya':['abe','tkk'],'Pomerániai törpespicc':['spz'],'Puli':['hpk','mpk'],'Pumi':['pumi','npe'],
 'Rottweiler':['hmre'],'Schnauzer (közép)':['hsp','msp'],'Shar-pei':['mmk','tkk'],'Shiba inu':['spz'],'Shih tzu':['abe','tkk'],'Staffordshire bullterrier':['pte'],'Szamojéd':['szk'],'Szibériai husky':['szk'],
 'Tacskó':['mtoe','mtte'],'Törpe pincser':['hsp','msp'],'Törpe schnauzer':['hsp','msp'],'Törpe uszkár':['mut'],'Újfundlandi':['mmk'],'Uszkár (közép)':['mut'],
 'Weimari vizsla':['nvk'],'Welsh corgi':['aapk','hcsc'],'Whippet':['agk','mafeo']};
const MEOE_KLUBOK='https://www.kennelclub.hu/index.php?modul=szervezetek&szuro=fajta',MEOE_HIRD='http://apro.meoesz.hu/';
/* macska: a Felis Hungarica (a FIFe magyarországi tagja) tenyésztőlistái kategóriánként; fajtánkénti aloldal nincs */
const FH_HOME='https://www.felishungarica.eu/',FH_KAT=k=>`https://www.felishungarica.eu/hu/tenyesztok/tenyesztok-${k}-kategoria`;
const FHKAT={'Perzsa':'i','Ragdoll':'i','Szent birman':'i','Maine coon':'ii','Norvég erdei':'ii','Szibériai':'ii','Bengáli':'iii','Brit rövidszőrű':'iii','Burma':'iii',
 'Európai rövidszőrű (házi macska)':'iii','Abesszin':'iv','Devon rex':'iv','Orosz kék':'iv','Szfinx':'iv','Sziámi':'iv'};
/* a felelős tenyésztő ismertetőjelei: minden pont a BRSRC forrásaiból van */
const BRSIGN={kutya:['A kölyök legalább 8 hetes, és addig az anyjával élt.',
  'Mikrochippel van megjelölve: kutyát életkortól függetlenül csak chippel szabad átadni.',
  'Megkapod a kisállat-egészségügyi könyvét (oltási könyv), benne az oltásokkal és a féreghajtással.',
  'Ott nézheted meg, ahol felnőtt, az anyjával és a testvéreivel együtt, akár többször is.',
  'A tenyésztő téged is kérdez, válaszol a szülők egészségéről és a fajtára jellemző örökletes betegségekről, a szűrésekről pedig papírt mutat.',
  'Fajtatiszta kutyánál regisztrált, FCI kennelnévvel rendelkező tenyésztőt keress. A törzskönyv a származást igazolja, a jó tartást önmagában nem.',
  'Intő jel, ha sürget a fizetéssel, nem mutatja meg az anyát, parkolóban vagy más közterületen adná át a kölyköt, vagy házhoz hozná.'],
 macska:['A kölyök legalább 12 hetes, amikor új gazdához kerül.',
  'Be van oltva fertőző gyomor- és bélgyulladás és macskanátha ellen, féregtelenítve van, és nincs élősködője.',
  'A tenyésztő írásos megállapodást köt veled.',
  'Minden kölyköt bejelent törzskönyvezésre. A tenyészmacskák mikrochipesek, a chip száma a törzskönyvben szerepel.',
  'A tenyészmacskákon elvégezteti a fajtára előírt genetikai szűréseket: kérdezz rá.',
  'A macskákat lakásban tartja, nem ketrecben.']};
const BRSRC={kutya:[['Nébih: Kutyakötelesség. Útmutató a felelős kutyatartás jogszabályi előírásaihoz','https://portal.nebih.gov.hu/documents/10182/1055767/kutyatartasi_kezikonyv_2018_2kiad_ON.pdf/6139612a-1f45-305d-93f5-9e103cc3a970'],
  ['RSPCA: How to Find a Good Puppy Breeder','https://www.rspca.org.uk/adviceandwelfare/pets/dogs/puppy/breeder'],
  ['MEOE Szövetség: Fajtatiszta kiskutyát szeretne?','https://www.kennelclub.hu/index.php?link=Fajtatiszta_kiskutyat_szeretne__de_eddig_nem_tudta_hol_keresse_'],
  ['MEOE Szövetség: fajtaklubok',MEOE_KLUBOK]],
 macska:[['Felis Hungarica: Tenyésztési szabályzat','https://www.felishungarica.eu/hu/szabalyzatok/tenyesztesi-szabalyzat'],
  ['FIFe: tagszervezetek','https://fifeweb.org/about-fife/members/']]};
let npSp='kutya',npMegye='',npTab='adopt',npBreed={kutya:'',macska:''};
const megyeHU=m=>m==='Budapest'?m:m+' megye';
const shOf=(m,sp)=>SHELTERS.filter(s=>s[0]===m&&(sp==='kutya'?s[3]:s[4])).map(s=>({n:s[1],t:s[2],u:sp==='kutya'||s[4]==='='?s[3]:s[4],x:s[5]||''}));
/* I kör (F13): ahol a szervezetnek nincs működő https-oldala (2026-11-05: tanúsítványhiba vagy nem tölt be), a http-link marad,
   de a sor jelölést kap. Új http-cím csak a teszt HTTP_OK listájának bővítésével kerülhet be. */
const INSEC_TXT='nem titkosított oldal',isInsec=u=>/^http:\/\//i.test(u);
const npRow=(n,u,w)=>`<li><a class="plink" ${ext(u)}><b>${esc(n)}</b><span class="when">${esc(w)}</span>${isInsec(u)?`<span class="tag insec">${INSEC_TXT}</span>`:''}</a></li>`;
const INSEC_NOTE=' A „nem titkosított oldal” jelölésű címek titkosítás nélkül (http) nyílnak meg: ott ne adj meg jelszót vagy fizetési adatot.';
function npAdoptHtml(){
  const c=S.settings.city||'',l=npMegye?shOf(npMegye,npSp):[],mit=npSp==='kutya'?'kutyát':'macskát';
  const a=(q,t,cls)=>`<a class="btn ${cls}" data-q="${q}" target="_blank" rel="noopener noreferrer" ${c?`href="${esc(mapUrl(q,c))}"`:'aria-disabled="true"'}>${t}</a>`;
  return`<h2>Menhelyek és állatvédő szervezetek</h2><p class="sub">Válassz megyét. A szervezet nevére koppintva az az oldala nyílik meg, ahol a gazdit kereső állatait bemutatja.</p>
  <label class="f"><span>Megye</span><select id="npMegye"><option value="">Válassz megyét…</option>${MEGYEK.map(m=>`<option value="${m}"${m===npMegye?' selected':''}>${megyeHU(m)}</option>`).join('')}</select></label>
  ${!npMegye?'':l.length?`<ul class="tasks" id="npList">${l.map(s=>npRow(s.n,s.u,s.t+(s.x?', '+s.x:''))).join('')}</ul><p class="sub" style="margin-top:8px">${l.length} szervezet. A link új lapon nyílik meg.</p>`
    :`<p class="sub" id="npNone">Itt most nincs a listánkon olyan szervezet, amelyik ${mit} ad örökbe. Nézz körül a szomszédos megyékben, vagy keress lent a térképen.</p>`}
  <h2>Keresés a térképen</h2><p class="sub">Írd be a településed, és a Google Térkép megmutatja a közeli menhelyeket. Ezeket a találatokat a Petavira nem nézte át.</p>
  <label class="f"><span>Település</span><input id="cityIn" value="${esc(c)}" maxlength="60" placeholder="pl. Szeged vagy Budapest XI. kerület" autocomplete="address-level2"></label>
  <div id="mapBtns">${a('állatmenhely','Állatmenhely keresése a térképen','')}<div style="height:10px"></div>${a('állatvédő egyesület','Állatvédő szervezet keresése a térképen','ghost')}</div>
  <p class="note">A listán csak létező szervezet szerepel, az oldalukat 2026 októberében néztük át; az elérhetőségük és az oldaluk címe változhat. A linkek nem fizetett hirdetések, a Petavira nem áll kapcsolatban a szervezetekkel, és nem tartja nyilván az örökbe fogadható állatokat. Örökbefogadás előtt mindig egyeztess a szervezettel.${l.some(x=>isInsec(x.u))?INSEC_NOTE:''}</p>`}
function npBreedHtml(){
  const sp=npSp,b=npBreed[sp],dog=sp==='kutya';let res='';
  if(b&&dog){const ids=FAJTAKLUB[b]||[];
    res=`${ids.length?'':'<p class="sub" id="npNoClub">Ehhez a fajtához most nincs olyan klublinkünk, amelyet ellenőrizni tudtunk. A MEOE Szövetség listájában megtalálod a fajta klubjait.</p>'}
    <ul class="tasks" id="npClubs">${ids.map(i=>npRow(KLUB[i][0],KLUB[i][1],KLUBL[KLUB[i][2]])).join('')}${npRow('MEOE Szövetség: kölyökhirdetések',MEOE_HIRD,'regisztrált, FCI kennelnévvel rendelkező tenyésztők hirdetései')}${npRow('MEOE Szövetség: fajtaklubok',MEOE_KLUBOK,'az összes hivatalos fajtaklub listája')}</ul>`}
  if(b&&!dog){const k=FHKAT[b];
    res=`${b.startsWith('Európai')?'<p class="note" id="npHazi" style="margin-top:0">A házi macskák többsége nem törzskönyvezett. Ha nem kifejezetten törzskönyvezett európai rövidszőrűt keresel, nézz körül a menhelyeken. <button class="btn text" style="padding:0;min-height:0" data-act="npTab" data-v="adopt">Örökbefogadás megnyitása</button></p>':''}
    ${k?'':'<p class="sub" id="npNoClub">Ez a fajta nem szerepel a Felis Hungarica kategórialistáin, ezért ehhez nem tudunk hivatalos tenyésztőlistát mutatni. Az egyesületnél érdeklődhetsz.</p>'}
    <ul class="tasks" id="npClubs">${k?npRow(`Felis Hungarica: tenyésztők, ${k.toUpperCase()}. kategória`,FH_KAT(k),'a táblázat a fajtát és az országot is mutatja'):''}${npRow('Felis Hungarica (Magyar Macskások Egyesülete)',FH_HOME,'a FIFe magyarországi tagegyesülete')}</ul>`}
  return`<h2>Fajtaklubok és tenyésztőlisták</h2><p class="sub">Válassz fajtát. A link a hivatalos magyar szervezet oldalára visz, ahol a tenyésztők listáját találod.</p>
  <label class="f"><span>Fajta</span><select id="npBreed"><option value="">Válassz fajtát…</option>${BREEDS[sp].map(x=>`<option value="${esc(x)}"${x===b?' selected':''}>${esc(x)}</option>`).join('')}</select></label>
  ${fajtaCard(sp,b,'npFajta')}
  ${res}
  <h2>Miről ismered fel a felelős tenyésztőt?</h2>${dog?'':'<p class="sub">A Felis Hungarica tagjaira vonatkozó tenyésztési szabályzat szerint:</p>'}
  <ul class="steps2" id="npSigns" style="margin-top:8px">${BRSIGN[sp].map(x=>`<li>${x}</li>`).join('')}</ul>
  <details class="acc" id="npSrc" style="margin-top:14px"><summary>Források</summary><ul class="srcs">${BRSRC[sp].map(([n,u])=>`<li><a ${ext(u)}>${esc(n)}</a></li>`).join('')}</ul><p class="sub" style="margin:0 0 12px">A felsorolás tájékoztató jellegű, a pontjai ezekből a forrásokból származnak.</p></details>
  <p class="note">A linkek nem fizetett hirdetések. A Petavira egyes tenyésztőket nem ajánl és nem ellenőriz: a listákat a szervezetek vezetik, és az oldaluk címe változhat. A klubok oldalát 2026 októberében néztük át.${dog&&b?INSEC_NOTE:''}</p>`}
/* „Mielőtt döntesz": felelős állatvállalás. A számok és az állítások az NPRSRC forrásaiból vannak
   (élettartam: PDSA; a visszaadások 70 százaléka, a kiadások fajtái, az ajándékozás, a nagykorúság: Nébih, „Fogadj örökbe!"). */
const NPRESP={kutya:['Egy állat befogadása életre szóló döntés. A kutyák fajtától függően átlagosan 5,5–14 évig élnek (a kis testűek 7–14, a közepesek 8–13,5, a nagy testűek 5,5–13 évig): ennyi időre vállalod az etetését, az állatorvosi ellátását, a nevelését és a napi törődést.',
  'Rendszeres kiadás a táp, az oltások, a féregtelenítés és az állatorvos, ehhez jön a felszerelés, a kutyaiskola és az elhelyezés, amikor elutazol. A menhelyre visszavitt kutyáknál legtöbbször megváltozott körülményekre hivatkoznak, pedig ezek mintegy 70 százaléka előre látható, például a költözés vagy a megnövekvő kiadások. Ne dönts első felindulásból, és ne vegyél állatot ajándékba.'],
 macska:['Egy állat befogadása életre szóló döntés. A macskák átlagosan 12–14 évig élnek: ennyi időre vállalod az etetését, az állatorvosi ellátását és a napi törődést.',
  'Rendszeres kiadás a táp, az alom, az oltások, az élősködők elleni kezelés és az állatorvos. Gondold végig, mi lesz vele, ha költözöl, gyereked születik, vagy megnőnek a kiadásaid. Ne dönts első felindulásból, és ne vegyél állatot ajándékba.']};
const NPRESP_TAB={adopt:'A menhelyi állatnak múltja van, és idő kellhet, mire megbízik benned. Kérdezd meg a gondozóit a természetéről és az igényeiről. Örökbefogadási szerződést csak nagykorú köthet, és a döntés legyen az egész család közös döntése.',
 breed:'A fajtát az életmódodhoz válaszd, ne a külseje alapján: nézz utána a mozgásigényének, a gondozásának és a fajtára jellemző betegségeknek. Ha a tartás körülményei rosszak, sajnálatból se vásárolj.'};
const NPR_NEBIH=['Nébih: Fogadj örökbe! Útmutató kutyák örökbefogadásához','https://portal.nebih.gov.hu/documents/10182/886114/nebih_orokbefogadasi_kiadvany_A4_web.pdf/b58e5020-ac07-009a-3d40-dc27b2001e71'];
const NPRSRC={kutya:[NPR_NEBIH,['PDSA: The cost of owning a dog (élettartam)','https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/puppies-dogs/the-cost-of-owning-a-dog']],
 macska:[['PDSA: The cost of owning a cat (élettartam, kiadások)','https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/kittens-cats/the-cost-of-owning-a-cat'],NPR_NEBIH]};
const npRespHtml=()=>`<div class="card" id="npResp" style="margin-top:16px"><b>Mielőtt döntesz</b>${[...NPRESP[npSp],NPRESP_TAB[npTab]].map(x=>`<p style="margin:8px 0 0">${x}</p>`).join('')}
  <details class="acc" id="npRespSrc" style="margin:10px 0 0;padding:0;border:0;background:none"><summary style="min-height:44px">Források</summary><ul class="srcs">${NPRSRC[npSp].map(([n,u])=>`<li><a ${ext(u)}>${esc(n)}</a></li>`).join('')}</ul></details></div>`;
function vNoPet(){
  const has=S.pets.length>0,seg=(act,cur,l,lab)=>`<div class="seg2" role="group" aria-label="${lab}">${l.map(([v,n])=>`<button data-act="${act}" data-v="${v}" aria-pressed="${cur===v}">${n}</button>`).join('')}</div>`;
  return`<button class="btn text back" data-act="tab" data-tab="${has?'more':'home'}">‹ ${has?'Beállítások':'Vissza'}</button><h1>Még nincs állatom</h1>
  <p class="sub" style="margin-top:6px">Válaszd ki, kutyát vagy macskát keresel, és hogy örökbe fogadnál, vagy fajtatiszta állatot szeretnél.</p>
  <button class="btn ghost" id="fitBtn" data-act="tab" data-tab="fit" style="margin-top:12px">Melyik állat illik hozzám?</button>
  ${seg('npSp',npSp,[['kutya','Kutya'],['macska','Macska']],'Milyen állatot keresel?')}${seg('npTab',npTab,[['adopt','Örökbefogadás'],['breed','Fajtatiszta']],'Honnan szeretnéd?')}
  ${npRespHtml()}${npTab==='breed'?npBreedHtml():npAdoptHtml()}
  <h2>Megvan az új családtag?</h2><p class="sub">Vedd fel, és a Petavira végigkíséri az életét.</p><button class="btn" data-act="petNew">Állat felvétele</button>`}
/* ---------- „Kinek való?” fajkártyák (nov. 21., 1/a kör: emlősök és madarak; egy tesztelő ötlete) ----------
   Csak statikus, forrásból vett szöveg (forrás: KINEK[faj].src, letöltéssel ellenőrizve 2026-11-21). Felhasználói bevitel nincs,
   a szűrők állapota (fitF) nem mentődik, szerver és AI nem kell. A „kezdőknek” és az „időigény” csak ott van kitöltve,
   ahol a forrás kifejezetten kimondja; a „gyerek mellé” szűrő azokat mutatja, ahol a forrás felügyelettel engedi.
   Mezők: t jellemzés, a napi ritmus, s társigény, e élettartam, i időigény ('sok'|'keves'), k kezdőknek ('igen'|'nem'),
   g gyerek mellé (csak ha a forrás ír róla), f mire figyelj, src források, few: kevés ellenőrzött forrás, n megjegyzés. */
const KS={pdsa:'https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/small-pets/',rvc:'https://rvc-web-app01.live01.azure.rvc.ac.uk/Media/Default/Beaumont%20Sainsbury%20Animal%20Hospital/EXOTICS/Animal%20Care%20Factsheets/',vca:'https://vcahospitals.com/know-your-pet/',crit:'https://crittery.co.uk/species-list/'};
const KINEK={
  kutya:{t:'Hűséges, társas állat, akinek mindennapi közös programra van szüksége.',a:'A gazda napirendjéhez igazodik: naponta séta és mozgás minden időben, emellett tanítás és játék (szellemi lekötés).',s:'A kölyök nem hagyható órákig egyedül; az egyedüllétet fokozatosan kell megszoktatni.',e:'fajtától függően átlagosan kb. 5,5–14 év',i:'sok',g:'A gyerek és a kutya együttlétét mindig felnőtt felügyelje.',f:['Gondold végig a következő éveket: költözés, gyerek, új munkahely, utazás.','A költségek (táp, állatorvos, biztosítás, kutyaiskola, kutyasétáltató) az idővel nőhetnek.'],src:[['Dogs Trust: Are you dog ready?','https://www.dogstrust.org.uk/dog-advice/getting-dog/dog-ready/are-you-dog-ready'],['PDSA: The cost of owning a dog (élettartam)','https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/puppies-dogs/the-cost-of-owning-a-dog']]},
  macska:{t:'Viszonylag önálló, de rutint igénylő, a területéhez kötődő társ.',s:'Bár önálló, nem maradhat túl sokáig egyedül; egyes fajták (például a sziámi) kifejezetten sok figyelmet igényelnek.',e:'átlagosan kb. 12–14 év, de 18 évnél tovább is élhet',f:['Lakásban tartva mászófa, magas pihenőhelyek és rendszeres aktív játék kell, különben unatkozik, stresszes lesz és hízik.','A gyakori költözés megviseli.','Kijáró macskánál a forgalmas út veszélyes; a mikrochip és az éjszakai bent tartás segít.'],src:[['Cats Protection (Petplan): Should I get a cat?','https://www.petplan.co.uk/pet-information/cat/advice/should-i-get-a-cat/'],['PDSA: The cost of owning a cat (élettartam)','https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/kittens-cats/the-cost-of-owning-a-cat']]},
  nyul:{t:'Társas, a földön élő növényevő, legalább párban tartandó.',s:'Legalább párban (ivartalanított hím–nőstény pár a legjobb). Egyedül tartva napi foglalkozás kell, és viselkedési zavarok alakulhatnak ki.',e:'jellemzően 8–12 év',g:'Nagyobb, gyengéden bánó gyereknek való, felnőtt felügyelettel; gyerek ne legyen az egyetlen gondozója.',f:['A ketrec önmagában nem elég: kb. 3 × 2 × 1 méteres mozgástér kell.','Nem kis gondozást igénylő állat: nyúlhoz értő állatorvos, idő és folyamatos költség kell.','Soha ne emeld fel a fülénél fogva, és ne fordítsd a hátára.'],src:[['RSPCA: Pet rabbits','https://www.rspca.org.uk/adviceandwelfare/pets/rabbits']]},
  tengerimalac:{t:'Szelíd, csoportban élő növényevő.',a:'Hajnalban és alkonyatkor a legaktívabb.',s:'Legalább hármasban: azonos ivarú csoport, vagy ivartalanított hím nőstényekkel.',e:'kb. 4–8 év',g:'Felügyelettel; a gyerek inkább a földön simogassa és etesse, ne emelgesse.',f:['Nem tud C-vitamint előállítani, az étrendnek kell fedeznie.','Ne tartsd nyúllal együtt: bánthatja, és betegséget adhat át neki.'],src:[['PDSA: Guinea pigs as pets',KS.pdsa+'guinea-pigs-as-pets']]},
  horcsog:{t:'Magányos, éjszakai rágcsáló, inkább nézni, mint ölelgetni való.',a:'Nappal alszik, este és éjjel aktív; csak ébren vedd kézbe.',s:'A legtöbb faj egyedül tartandó, külön ketrecben.',e:'jellemzően 2–3 év (a szíriai tovább él, mint az orosz törpe)',g:'Felügyelettel; a gyerek inkább a ketrecben etesse és simogassa, mint kézben tartsa.',f:['Legalább 100 × 50 cm-es, egyszintes ketrec és vastag alom kell.','Ha megijed, haraphat.','Kiváló szökevény.'],src:[['PDSA: Hamsters as pets',KS.pdsa+'hamsters-as-pets']]},
  csincsilla:{t:'Hosszú életű, társas rágcsáló, amely nem szereti, ha kézben tartják.',a:'Kora reggel, este és éjjel aktív.',s:'Párban, lehetőleg azonos ivarú alomtestvérekkel.',e:'akár 15 év',f:['Nagyon sajátos igényei vannak; tartása nagy érzelmi és anyagi vállalás.','Inkább maga fedez fel, a megfogás nagyon megterhelő neki. Aki kézben tartható állatot szeretne, annak a patkány vagy a görény jobb választás.'],src:[['PDSA: Are chinchillas the right pet for you?',KS.pdsa+'are-chinchillas-the-right-pet-for-you']]},
  goreny:{t:'Játékos, társas, sok foglalkozást igénylő kis ragadozó.',a:'Napi akár 20 órát alszik; a gazda napirendjéhez igazodva reggel és este játszik.',s:'Párban vagy kis csoportban; egyedül magányos és stresszes lesz.',e:'kb. 6–10 év',i:'sok',g:'Kisgyerekkel a földön, jutalomfalattal és gyengéd simogatással kezdjenek; kézbe venni csak akkor, ha már megszokta az érintést.',f:['Naponta több óra játék és mozgás kell a ketrecen kívül; párosával legalább 10 m² hely.','A megijedt görény nagyon erősen haraphat.','Pézsmaszaga van (az ivartalanítás csökkenti), és a meleget rosszul bírja.'],src:[['PDSA: Ferrets as pets',KS.pdsa+'ferrets-as-pets']]},
  eger:{t:'Kicsi, éjszakai, inkább megfigyelni való rágcsáló.',a:'Főleg éjjel aktív.',s:'Fajtársakkal: a nőstények általában elfogadják egymást, a hímek ritkán.',e:'átlagosan 1–3 év',g:'Csak felügyelettel: óvatos bánásmód kell, és haraphat.',f:['A boltban kapható ketrecek általában kicsik.','A fűrészpor és a faforgács alom légúti bajt okozhat; a vattaszerű fészekanyag lenyelve veszélyes.'],src:[['PDSA: Mice as pets',KS.pdsa+'mice-as-pets']]},
  patkany:{t:'Okos, jól kezelhető, sok figyelmet igénylő rágcsáló.',a:'Este és éjjel a legaktívabb, ilyenkor zajos lehet.',s:'Nem tartható egyedül: azonos ivarú pár vagy kis csoport (az alomtestvérek jobban kijönnek egymással).',e:'jellemzően 2–3 év',i:'sok',g:'Kisgyerek felügyelettel, a földön simogassa és fogja.',f:['Sok figyelem és játék kell neki, különben levertté válik.','Ritkán harap, és fiatalon szoktatva könnyen kezelhető.','A lehető legnagyobb ketrec és napi mozgás kell egy biztonságos szobában; hajlamos légúti betegségre és daganatra.'],src:[['PDSA: Rats as pets',KS.pdsa+'rats-as-pets']]},
  futoeger:{t:'Gyors, csoportban élő rágcsáló, nem kézbe való.',s:'Soha nem tartható egyedül: két-három együtt nevelkedett, azonos ivarú állat.',f:['Kicsi és gyors, nehéz biztonságosan megfogni; a kezedből elfogadhat jutalomfalatot, de ennél többet nem kíván.','Ha megijed, harap; az unalom gondot okozhat.'],n:'A források eltérnek abban, hogy nappal vagy éjjel aktív, ezért ezt nem írjuk ki. Élettartamára nincs ellenőrzött adatunk.',src:[['PDSA: Is a gerbil the right pet for you?',KS.pdsa+'is-a-gerbil-the-right-pet-for-you'],['RSPCA: Keeping gerbils together','https://www.rspca.org.uk/adviceandwelfare/pets/rodents/gerbils/company']]},
  degu:{t:'Nappal aktív, társas, sok időt igénylő rágcsáló.',a:'Nappal ébren van, éjjel alszik.',s:'Párban vagy kis csoportban (azonos ivar, vagy ivartalanított hím nőstényekkel).',e:'átlagosan 6–8 év',i:'sok',f:['Naponta sok idő és figyelem kell neki, és legalább fél óra a ketrecen kívül.','Nem szereti, ha felveszik; durva bánásmódnál a farka bőre leszakadhat.','A cukros, szénhidrátdús étel cukorbetegséget okozhat.'],src:[['PDSA: Degus as pets',KS.pdsa+'degus-as-pets']]},
  torpesun:{t:'Éjszakai, magányos vadállat; nehéz jól tartani.',a:'Éjszakai: nappal hagyni kell aludni.',s:'Egyedül tartandó (kettő együtt valószínűleg verekedne).',e:'átlagosan 3–5 év',k:'nem',f:['Az RSPCA nem ajánlja házi kedvencnek: vadállat, igényei egy átlagos otthonban nem elégíthetők ki.','A vadonban nagy távolságokat jár be, a kis ketrec alkalmatlan számára.','Hajlamos elhízásra, daganatra és szívbetegségre; ellátása drága lehet.'],src:[['RSPCA: Keeping African pygmy hedgehogs as pets','https://www.rspca.org.uk/adviceandwelfare/pets/other/africanpygmyhedgehogs'],['RVC: African pygmy hedgehog care (élettartam)',KS.rvc+'African-pygmy-hedgehog-care-and-advice-Dec-2022-NS-1.pdf']]},
  cukormokus:{t:'Éjszakai, fán élő, nagyon társas erszényes.',a:'Éjszakai: nappal aludnia kell.',s:'Soha nem tartható egyedül.',e:'több mint 10 év',k:'nem',f:['Az RSPCA szerint nem alkalmas házi kedvencnek: igényei egy átlagos lakásban nem elégíthetők ki.','Nagyon különleges gondozást igényel; a vadonban 50 méternél is messzebbre siklik.'],src:[['MRCVS: az RSPCA nyilatkozata a cukormókusokról (1)','https://mrcvs.co.uk/en/news-story.php?id=17562'],['MRCVS: az RSPCA nyilatkozata a cukormókusokról (2)','https://mrcvs.co.uk/en/news-story.php?id=21183']]},
  tuskeseger:{t:'Nagyon társas, kis csoportban élő rágcsáló.',a:'Éjszakai.',s:'Azonos ivarú társakkal, lehetőleg alomtestvérekkel; idegen állatok összeszoktatása nehéz.',e:'fogságban legfeljebb kb. 4 év',f:['Meleget igényel (kb. 27 °C).','Hajlamos elhízásra, ezért sok mozgástér és megfelelő étrend kell.'],few:1,src:[['Animal Diversity Web (Michigani Egyetem): Acomys cahirinus','https://animaldiversity.org/accounts/Acomys_cahirinus/'],['Crittery: Egyptian spiny mice',KS.crit+'egyptian-spiny-mice'],['Crittery: Spiny mice',KS.crit+'spiny-mice']]},
  csikosfueger:{t:'Nappal aktív, ideges, inkább megfigyelni való rágcsáló.',a:'Főleg nappal aktív.',s:'Pár vagy kis, azonos ivarú csoport, szoros figyelemmel: egymással agresszívek lehetnek.',e:'átlagosan 2–3 év',f:['Nem mindegyik szelídíthető.','Tágas, jól szellőző terrárium, mászóhelyek és változatos étrend kell.'],few:1,src:[['Crittery: Zebra mice','https://www.crittery.co.uk/species-list/zebra-mice']]},
  torpeeger:{t:'Az egyik legkisebb rágcsáló; csak megfigyelésre való.',a:'Főleg éjszakai, néha nappal is látható.',s:'Csak társakkal tartható.',e:'kb. 2 év',i:'keves',f:['Kézbe venni nem szabad, mert könnyen megsérül.','Ha megijed, nagyot ugrik, és kiválóan mászik.','A forrás szerint kevés gondozást igényel, de a berendezés kezdeti költsége magas lehet.'],few:1,src:[['Crittery: African pygmy mice',KS.crit+'african-pygmy-mice']]},
  torpepele:{t:'Éjszakai, gyors, kolóniában élő rágcsáló.',a:'Főleg éjszakai, szürkületkor a legaktívabb, ezért ritkán látni.',s:'Nem tartható egyedül.',e:'átlagosan 4–6 év',k:'nem',f:['Összetett igényei miatt nem ajánlott kezdőknek.','Nagyon nagy, magas, mászásra alkalmas terrárium és legalább 21 °C kell.','A legtöbb vad marad; kézbe venni csak nagy óvatossággal lehet.'],few:1,src:[['Crittery: African pygmy dormice',KS.crit+'african-pygmy-dormice']]},
  hullamos:{t:'Barátságos, társas kis papagáj, amely utánozni is tud.',s:'Legalább egy fajtárs mellé.',e:'kb. 10–15 év',f:['Naponta repülnie kell egy biztonságos szobában.','Fiatalon szelídíthető, idősebb korban nehezebb.','A cink, a teflonos edény gőze, a dohányfüst és a légfrissítők veszélyesek neki.'],src:[['RVC: Budgie care',KS.rvc+'Budgie%20care%20Nov%202023%20vb.pdf'],['VCA: Budgies – general',KS.vca+'budgies---general']]},
  nimfa:{t:'Szelíd, csendes, fütyülős kis papagáj.',s:'Fajtárs mellé ajánlott, de egyedül is jól megvan, ha elég figyelmet kap.',e:'kb. 10–15 év (akár 24 év)',k:'igen',g:'Gyakran első családi madárnak ajánlják, gyerekes családba is jó.',f:['Naponta repülnie kell a kalitkán kívül.','A cink, a teflonos edény gőze és a dohányfüst veszélyes neki.'],src:[['VCA: Cockatiels – general information',KS.vca+'cockatiels---general-information'],['RVC: Cockatiel care',KS.rvc+'Cockatiel%20care%20Nov%202023%20vb.pdf']]},
  kanari:{t:'Rendezett, könnyen gondozható énekesmadár, nem kézbe való.',e:'jellemzően 6–10 év',k:'igen',g:'A gyerek felnőtt felügyelettel tanulhatja rajta az állatgondozást; kicsi, törékeny madár.',f:['Általában nem szereti, ha kézbe veszik.','Főleg a hím énekel, a tojó ritkán vagy egyáltalán nem.','A teflonos edény gőze, a dohányfüst és a cink veszélyes neki.'],src:[['VCA: Canaries – general',KS.vca+'canaries-general'],['RVC: Canary care','https://www.rvc.ac.uk/Media/Default/Beaumont%20Sainsbury%20Animal%20Hospital/EXOTICS/Animal%20Care%20Factsheets/Canary-care-and-advice-Dec-2022-vb.pdf']]},
  pinty:{t:'Félénk, csapatban élő kis madár: nézni való, nem kézbe.',s:'Fajtársak között, párban vagy csoportban; a zebrapinty életre szóló párt alkot.',e:'átlagosan 4–6 év',i:'keves',k:'igen',f:['A forrás szerint könnyen gondozható és kevés figyelmet igényel.','Ijedős, szoros kapcsolat ritkán alakul ki vele.','Egyes pintyfajok egymással agresszívek lehetnek.'],src:[['VCA: Finches – general',KS.vca+'finches---general'],['RSPCA: Pet birds','https://www.rspca.org.uk/adviceandwelfare/pets/birds']]},
};
/* 1/b kör (nov. 21.): hüllők, kétéltűek, halak, gerinctelenek – 46 faj. Források letöltéssel ellenőrizve 2026-11-21
   (tervezet: petavira-kinek-valo-1b-tervezet.md, Csaba jóváhagyta). A jogi jelzés a meglévő FLAG-ből jön (kinekBody). */
const KR={rs:'https://www.rspca.org.uk/adviceandwelfare/pets/other/',rvc:'https://rvc.ac.uk/Media/Default/Beaumont%20Sainsbury%20Animal%20Hospital/EXOTICS/Animal%20Care%20Factsheets/',rf:'https://reptifiles.com/',db:'https://dubiaroaches.com/blogs/snake-care/'};
const KMED=['A különböző teknősfajokat ne tartsd együtt (betegségátadás veszélye).','Nyáron biztonságos kinti kifutó és erős UV-világítás kell.','Az étrend nagy része gyomnövény legyen; gyümölcsöt ne adj.'];
const KMEDSRC=[['RVC: Mediterranean tortoise care',KR.rvc+'Mediterranean%20tortoise%20care%202024%20jh.pdf']];
Object.assign(KINEK,{
  leopardgekko:{t:'Nyugodt, szürkületkor aktív kis gekkó.',a:'Hajnalban és alkonyatkor aktív.',s:'Egyedül tartandó, mert agresszív lehet.',e:'akár 20 év',f:['A farka leválhat: soha ne fogd meg rajta, és az első héten ne vedd kézbe.','A laza homok vagy forgács aljzat bélelzáródást okozhat.','UVB-világítás nélkül csontbetegség alakulhat ki.'],src:[['RSPCA: Leopard gecko',KR.rs+'leopardgecko']]},
  agama:{t:'Nappal aktív, jól kezelhető gyík.',a:'Nappal aktív.',s:'Egyedül tartandó: egymást súlyosan megsebezhetik.',e:'10–15 év vagy több',f:['Nagy terrárium kell (legalább 120 × 60 × 60 cm), erős UVB-vel és melegponttal.','Rovarokat és zöldséget eszik.','Az aljzatot gondosan válaszd meg: a homokos föld jó választás, de egyes aljzatok (pl. kalciumhomok, granulátum) lenyelve veszélyesek.'],src:[['RSPCA: Bearded dragon',KR.rs+'beardeddragon']]},
  vitorlasgekko:{t:'Szürkületkor aktív, mászó gekkó.',a:'Alkonyatkor és hajnalban aktív, nappal rejtőzik.',s:'Egyedül a legjobb; hímet soha ne tarts tartósan mással.',e:'15–20 év',f:['A farkát elhullajthatja, és az nem nő vissza.','Kevés mászóhelynél „lógó farok” alakulhat ki.'],src:[['RSPCA: Crested gecko',KR.rs+'crestedgecko']]},
  zsirfarkugekko:{t:'Éjszakai, nyugodt, tűrő természetű gekkó.',a:'Éjszakai.',s:'Egyedül tartandó: a hímek súlyosan megsebezhetik egymást.',e:'15–20 év',f:['Érkezés után 2 hétig ne vedd kézbe, utána rövid alkalmakkal kezdj.','A farka leválhat, soha ne fogd meg rajta.'],src:[['ReptiFiles: African fat-tailed gecko',KR.rf+'african-fat-tailed-gecko-care-sheet/']]},
  nappaligekko:{t:'Nappal aktív, látványos, inkább megfigyelni való gekkó.',a:'Nappal aktív.',s:'Egyedül vagy csak nőstényekből álló csoportban.',e:'15–20 év',f:['Nagyon finom a bőre: ne fogd meg, legfeljebb kézből vagy csipeszből etesd.','Magas terrárium kell (legalább 60 × 60 × 120 cm).'],src:[['ReptiFiles: Giant day gecko',KR.rf+'giant-day-gecko-care-sheet/']]},
  sisakoskameleon:{t:'Fán élő, magányos kaméleon.',s:'Magányos életmódú.',e:'4–7 év',k:'nem',f:['A forrás szerint nem első hüllőnek való: minden kaméleon nagy gondozásigényű.','Magas, hálós oldalú terrárium, 75–80% páratartalom és rendszeres permetezés kell: főleg a levelekről iszik.'],src:[['RVC: Veiled chameleon care',KR.rvc+'Veiled%20chameleon%20care%202024%20jh.pdf']]},
  parduckameleon:{t:'Fán élő, magányos kaméleon.',s:'Magányos életmódú.',e:'4–7 év',k:'nem',f:['A forrás szerint nem első hüllőnek való.','60–80% páratartalom, rendszeres permetezés és erős UV-világítás kell.'],src:[['RVC: Panther chameleon care','https://www.rvc.ac.uk/Media/Default/Beaumont%20Sainsbury%20Animal%20Hospital/EXOTICS/Animal%20Care%20Factsheets/Panther%20chameleon%20care%202024%20jh.pdf']]},
  keknyelvuszkink:{t:'Nappal aktív, kezelhető gyík, de erősen harap.',a:'Nappal aktív.',s:'Egyedül tartandó: területvédő.',e:'több mint 10 év',f:['Nagy terrárium kell (legalább 120 × 75 × 75 cm).','Hajlamos az elhízásra.'],src:[['RSPCA: Blue-tongued skink',KR.rs+'bluetongueskink']]},
  zoldleguan:{t:'Nagyra növő, fán élő növényevő gyík.',e:'10–15 év (25 évet is feljegyeztek)',k:'nem',f:['Otthon általában 1–1,5 méteres, a hím akár 1,8 méterre is megnő.','A forrás szerint kisgyereknek és fiatal kamasznak nem való, tapasztalt tartónak ajánlott.','Karmolhat, haraphat; az ivarérett hím agresszív lehet.'],src:[['VCA: Iguanas – owning','https://vcahospitals.com/know-your-pet/iguanas---owning']]},
  viziagama:{t:'Nappal aktív, magányos gyík; inkább megfigyelni, mint kézbe venni való.',a:'Nappal aktív.',s:'Magányos.',e:'10–15 év',f:['A hím 90 cm-esre is megnő.','Nagyon nagy terrárium kell (legalább 180 × 90 × 180 cm), magas páratartalommal és jó szellőzéssel.'],src:[['ReptiFiles: Chinese water dragon',KR.rf+'chinese-water-dragon-care-sheet/']]},
  kiralypiton:{t:'Óvatos kezeléssel nyugodt, közepes termetű kígyó.',a:'Hajnalban és alkonyatkor aktív.',s:'Egyedül tartandó.',e:'több mint 20 év',f:['Kb. 150 cm-esre nő.','A fiatal inkább harap; búvóhely nélkül stresszes.','Előfordul, hogy hetekig nem eszik.'],src:[['RSPCA: Royal python',KR.rs+'royalpython']]},
  kukoricasiklo:{t:'Nyugodt, szürkületkor aktív sikló.',a:'Hajnalban és alkonyatkor aktív.',s:'Egyedül tartandó.',e:'10–15 év',f:['Szökésbiztos terrárium kell.','Etetés után 48 óráig ne vedd kézbe.'],src:[['RSPCA: Corn snake',KR.rs+'cornsnake']]},
  kiralyboa:{t:'Nagy termetű, nyugodt óriáskígyó.',e:'több mint 30 év',k:'nem',f:['A forrás szerint nem első kígyónak való.','1,5–2,4 méteres, egyes példányok 3 méter fölé nőnek; a felnőtt terráriuma kb. 180 × 90 × 120 cm.','30 évnél is hosszabb vállalás.'],src:[['ReptiFiles: Boa constrictor',KR.rf+'boa-constrictor-care/']]},
  szivarvanyosboa:{t:'Éjszakai, elég nyugodt boa; a fiatal ideges és csíphet.',a:'Éjszakai.',s:'Egyedül tartandó.',e:'kb. 30 év',f:['1,5–2 méteresre nő, nagy terrárium kell.','Nagyon magas páratartalmat igényel (éjjel 90–100%), különben kiszárad.'],src:[['ReptiFiles: Brazilian rainbow boa',KR.rf+'brazilian-rainbow-boa-care-sheet/']]},
  homokiboa:{t:'Kis termetű, beásva élő, nyugodt kígyó.',a:'Éjjel és szürkületkor aktív.',s:'Egyedül tartandó.',e:'kb. 30 év',k:'igen',f:['30–60 cm-esre nő, ritkán harap.','Az aljzatba nyúló kézre lecsaphat: kézbe vétel előtt jelezz egy tárggyal.'],src:[['ReptiFiles: Kenyan sand boa',KR.rf+'kenyan-sand-boa-care-sheet/']]},
  tejsiklo:{t:'Éjszakai, jól kezelhető sikló.',a:'Főleg éjszakai.',s:'Egyedül tartandó: más kígyót megeszik.',e:'20 év vagy több',k:'igen',f:['Túletetésnél vagy túl nagy zsákmánynál elhízik.'],src:[['ReptiFiles: Milksnake',KR.rf+'milksnake-care-sheet/']]},
  patkanysiklo:{t:'Aktív, nagyra növő sikló.',a:'Főleg nappal aktív.',s:'Egyedül tartandó.',e:'15 év vagy több',f:['1,1–1,8 méteresre nő; sok hely kell (180 × 90 × 90 cm).','Túletetésnél elhízik.'],src:[['ReptiFiles: Black ratsnake',KR.rf+'black-ratsnake-care-sheet']]},
  szalagossiklo:{t:'Nappal aktív, nagyon élénk sikló.',a:'Nappal aktív.',s:'Egyedül vagy csoportban is tartható.',e:'10 év vagy több',f:['Nem szereti a hosszú kézben tartást (5–10 perc elég).'],src:[['RSPCA: Garter snake',KR.rs+'gartersnake']]},
  hazikigyo:{t:'Éjszakai, szívós, nyugodt kis kígyó.',a:'Éjszakai.',s:'Egyedül tartandó: egymást megehetik.',e:'kb. 9 év',k:'igen',f:['60–120 cm-esre nő.','Nagyon szökékeny: a tolóajtó résén is kibújik.'],src:[['Dubia Roaches: African house snake',KR.db+'african-house-snake-care-sheet']]},
  torpepiton:{t:'Éjszakai, tűrő, de félénk kis piton.',a:'Éjszakai.',s:'Egyedül; csoport legfeljebb nőstényekből.',e:'akár 30 év',k:'igen',f:['60–90 cm-esre nő.','Szökékeny; ne húzd ki a búvóhelyéből.'],src:[['Dubia Roaches: Children’s python',KR.db+'children-s-python-care-sheet']]},
  zoldfapiton:{t:'Fán élő piton; harapósnak tartják, a fiatal ideges.',a:'A felnőtt hajnalban és alkonyatkor, a fiatal nappal is aktív.',s:'Egyedül tartandó.',e:'15–20 év',f:['1–1,6 méteresre nő.','Igényes tartás: magas terrárium, pontos pára- és hőszabályozás.'],src:[['ReptiFiles: Green tree python',KR.rf+'green-tree-python-care-sheet/']]},
  gorogteknos:{t:'Szárazföldi, mediterrán teknős.',s:'Nincs szüksége társra.',f:[...KMED,'Nem minden alfaj telel: ha bizonytalan vagy, nézesse meg teknősökhöz értő állatorvossal.'],src:KMEDSRC},
  morteknos:{t:'Szárazföldi, mediterrán teknős.',s:'Nincs szüksége társra.',f:[...KMED,'A déli (pl. törökországi, észak-afrikai) alfajok általában nem telelnek.'],src:KMEDSRC},
  szegelyesteknos:{t:'Az egyik legnagyobb mediterrán teknős.',s:'Kis csoportban is tartható; a hímek tolakodóak lehetnek.',f:['A felnőtt általában 2–3 kg.','Nagy, napos nyári kifutó kell (6–10 m²).','Évente 2–3 hónap telelés, gondos hőmérséklet-figyeléssel; kutya- vagy macskaeledelt soha ne adj neki.'],src:[['Tortoise Club: Marginated tortoise care sheet','https://www.tortoiseclub.org/wp-content/uploads/2026/05/MARGINATED_TORTOISE_CARE_SHEET_spring2014.pdf']]},
  mocsariteknos:{t:'Vízi teknős, amelynek tó vagy medence kell.',f:['Szűrt víz és napozóhely kötelező.','Nagyon hajlamos kalcium- és D3-vitamin-hiányra.','Kiválóan szökik, a falon is felmászik.'],src:[['Tortoise Trust: Emys orbicularis','https://www.tortoisetrust.org/articles/orbicularis.htm']]},
  diszteknos:{t:'Aktív, kíváncsi vízi teknős; nem simogatni való.',e:'30–40 év',k:'nem',f:['A forrás szerint nem szeszélyből tartandó, nagy gondozásigényű állat.','Tányérnyira megnő; nagyon nagy víztér kell (kb. 80 liter páncélhossz 5 centiméterenként), erős szűrés és heti vízcsere.'],src:[['RSPCA: Terrapin',KR.rs+'terrapin']]},
  sarkantyusteknos:{t:'Nagyon nagyra növő szárazföldi teknős.',s:'Egyedül a legboldogabb.',f:['Nem telel.','A hely- és költségigényét gyakran alábecsülik.','A páratartalom maradjon 50% alatt.'],src:[['RVC: Sulcata tortoise care','https://www.rvc.ac.uk/Media/Default/small-animal/documents/Sulcata-tortoise-care%202016-1.pdf']]},
  szenesteknos:{t:'Trópusi szárazföldi teknős.',s:'Nincs szüksége társra.',f:['Nem telel.','50–60% páratartalom és párás búvóhely kell.','Növények mellett kevés állati fehérjét is eszik.'],src:[['RVC: Red-footed tortoise care','https://www.rvc.ac.uk/Media/Default/Beaumont%20Sainsbury%20Animal%20Hospital/EXOTICS/Animal%20Care%20Factsheets/Red%20foot%20tortoise%20care%202024%20jh.pdf']]},
  axolotl:{t:'Vízben élő, hűvös vizet kedvelő kétéltű.',s:'Egyedül a legjobb: az eltérő méretűek megehetik egymást.',e:'10–12 év (20 év fölött is)',f:['A 24 °C feletti víz veszélyes neki.','Kavics helyett finom homok kell: a lenyelt kavics halálos lehet.','Kerüld az erős vízáramlást, és csak a legszükségesebb esetben vedd kézbe.'],src:[['RVC: Axolotl care',KR.rvc+'Axolotl%20care%20sheet%202024%20jh.pdf']]},
  levelibeka:{t:'Éjszakai, nem túl aktív trópusi levelibéka.',a:'Éjszakai.',k:'igen',f:['A forrás szerint jó első kétéltű, viszonylag szívós.','Gyakori hiba a túletetés; a zsákmány ne legyen nagyobb a két szeme közti távolságnál.'],n:'Az adatok a hobbiállatként tartott trópusi White-levelibékára vonatkoznak.',src:[['RVC: White’s tree frog care','https://www.rvc.ac.uk/Media/Default/Beaumont%20Sainsbury%20Animal%20Hospital/EXOTICS/Animal%20Care%20Factsheets/White\'s%20Tree%20Frog%20care%20sheet%202024%20jh.pdf']]},
  unka:{t:'Nappal aktív, kis csoportban tartható béka.',a:'Nappal aktív.',s:'Kis csoportban is tartható, ha elég a hely.',e:'7–15 év',k:'igen',f:['Szökékeny: szorosan záródó fedő kell.'],n:'Az adatok a hobbiállatként tartott tűzhasú unkára vonatkoznak.',src:[['Josh’s Frogs: Fire-bellied toad care sheet','https://joshsfrogs.com/care-sheet/fire-bellied-toad-care-sheet']]},
  nyilmeregbeka:{t:'Apró, látványos, megfigyelni való béka.',s:'Kis csoportban tartható.',e:'fajtól függően 7–15 év vagy több',f:['A tenyésztett példány nem mérgező, de nagyon törékeny: ne fogd meg.','Nagyon magas páratartalom (kb. 95%) kell, szellőzéssel.'],src:[['Bowling Green State University herpetárium: Poison dart frogs','https://www.bgsu.edu/content/dam/BGSU/college-of-arts-and-sciences/biological-sciences/Herpetarium-documents/Frogs/poison-dart-frogs-general-bgsu-herpetarium.pdf']]},
  szarvasbeka:{t:'Mozdulatlanul leső, magányos béka.',s:'Egyedül tartandó.',e:'16 év vagy több',f:['Etetéskor készséggel harap (nem agresszióból), és a harapása fájdalmas.','Érzékeny a bőre: csak a legszükségesebb esetben vedd kézbe.'],src:[['LafeberVet: Ornate horned frog','https://lafeber.com/vet/?p=4408']]},
  torpekarmosbeka:{t:'Teljesen vízben élő kis béka.',f:['A vízből kivéve elpusztul.','Lassan és válogatósan eszik, halak mellett éhen maradhat.','A kicsi akvárium egészségtelen számára.'],src:[['Aquarium Co-op: African dwarf frogs','https://www.aquariumcoop.com/blogs/aquarium/caring-african-dwarf-frogs']]},
  tigrisszalamandra:{t:'Főleg éjszakai, szárazföldi farkos kétéltű.',a:'Főleg éjszakai.',s:'Egyedül tartandó: területvédő, a nagyobb megeheti a kisebbet.',e:'fajtól függően 10–20 év',f:['Puszta kézzel ne fogd meg: a bőre érzékeny, és sok faj bőre mérgező váladékot termel.','Hajlamos az elhízásra.'],src:[['RVC: Salamander care','https://rvc.ac.uk/Media/Default/Beaumont%20Sainsbury%20Animal%20Hospital/EXOTICS/Animal%20Care%20Factsheets/Salamander%20care%20sheet%202024%20jh.pdf']]},
  bordasgote:{t:'Szinte teljesen vízben élő, nagy termetű gőte.',f:['Fogságban általában 15–20 cm-esre nő.','A víz maradjon 21 °C alatt.','A felnőtt megeszi a lárvákat és a fiatalokat.'],src:[['Caudata.org: Pleurodeles waltl','https://caudata.org/cc/species/Pleurodeles/P_waltl.shtml']]},
  tuzhasugote:{t:'Vízben élő kis gőte.',s:'Kis csoportban (pl. két pár) tartható.',e:'fogságban kb. 10 év (30 év fölött is)',f:['Kiválóan szökik: zárható fedő kell.','A szélsőséges hőmérsékletet rosszul bírja.'],src:[['Reptiles Magazine: Japanese fire-bellied newt','https://reptilesmagazine.com/?p=8029']]},
  edesvizi:{t:'Állandó figyelmet és rendszeres gondozást igénylő akváriumi állatok.',f:['Az akváriumot halak nélkül kell beindítani, legalább 2 hétig.','A rajhalak csoportban érzik biztonságban magukat, mások a fajtársaikkal is verekedhetnek.','Az aranyhal akár 25 évig él és 30 cm fölé nő; halat postán vagy vásári nyereményként ne szerezz.'],src:[['RSPCA: Pet fish','https://www.rspca.org.uk/adviceandwelfare/pets/fish']]},
  tengeri:{t:'Látványos, de nehezen tartható akváriumi halak.',f:['A forrás szerint a kezdők kb. fele hat hónapon belül feladja.','Napi figyelem és heti vízvizsgálat kell; a beindítás egy héttől egy hónapig tart.','Érdemes előbb édesvízi akváriummal kezdeni.'],src:[['UC Santa Barbara: Is the marine aquarium hobby right for you?','https://reeffriendlyaquariums.msi.ucsb.edu/node/5']]},
  garnela:{t:'Nézni való, apró akváriumi állat, kis kolóniában.',s:'Csoportban tartandó; a red cherryből legalább 10.',f:['Beállt, érett akvárium és stabil víz kell neki.','A fiatal garnélákat szinte minden hal megeszi.','A rézre rendkívül érzékeny.'],src:[['Aquarium Co-Op: Care Guide for Cherry Shrimp','https://aquariumcoop.com/blogs/aquarium/cherry-shrimp-care']]},
  rak:{t:'Érdekes, de területvédő akváriumi állat. A nagy fajokat magányosan tartsd.',s:'A floridai kék rákot magában, saját akváriumban tartsd; a mexikói törperák békésebb.',f:['Szökésbiztos fedél és sok búvóhely kell.','Több rákfaj az EU-ban tiltott: vásárlás előtt ellenőrizd a faj nevét.'],src:[['Modest Fish: Blue Crayfish Care Guide','https://modestfish.com/blue-crayfish-care/'],['The Shrimp Farm: Dwarf Orange Crayfish (CPO) care','https://www.theshrimpfarm.com/posts/mexican-dwarf-crayfish/']]},
  csiga:{t:'Csendes takarító az akváriumban.',s:'Egyedül vagy csoportban is tartható; a csigaevő csiga a többi csigát megeszi.',f:['A házhoz kalcium kell.','Túletetésnél elszaporodik.','Az almacsiga és az óriás tekercscsiga az EU-ban tiltott vagy korlátozott.'],src:[['The Shrimp Farm: Ramshorn Snail Care Guide','https://www.theshrimpfarm.com/posts/ramshorn-snail-care/']]},
  harcoshal:{t:'Látványos, magányosan tartandó hal, és nem tálba való.',s:'Két harcoshalat soha ne tarts együtt: megsebezhetik, megölhetik egymást.',f:['Legalább kb. 19 literes akvárium, fűtő és gyenge áramlású szűrő kell.','Túletetésnél elhízik.'],src:[['Illinoisi Egyetem állatorvosi kar: Bettas need more than bowls','https://vetmed.illinois.edu/pet-health-columns/betta-fish/']]},
  madarpok:{t:'Nézni való, nem kézbe vehető pók.',s:'Egyedül tartandó (kannibalizmus).',f:['Csak a legszükségesebb esetben vedd kézbe: egyes fajok csalánzó szőrt szórnak, és az esés megsebezheti.','Szökésbiztos terrárium kell.'],src:[['RVC: Tarantula care','https://www.rvc.ac.uk/Media/Default/Beaumont%20Sainsbury%20Animal%20Hospital/EXOTICS/Animal%20Care%20Factsheets/Tarantula%20care%202023%20vb.pdf']]},
  ugropok:{t:'Nappal aktív, kezelhető, de kiszámíthatatlanul ugró pók.',a:'Nappal aktív.',e:'1–3 év (a nőstény tovább él)',k:'igen',f:['A pókfiókák megeszik egymást, külön kell tartani őket.','Túletetésnél vedlési gondok alakulhatnak ki.'],src:[['The Tarantula Collective: Phidippus regius','https://thetarantulacollective.com/care-sheets-2/phidippus-regius']]},
  csaszarskorpio:{t:'Éjszakai, csoportban is élő nagy skorpió.',a:'Éjszakai.',s:'A természetben csoportokban él.',e:'fogságban 5–8 év',f:['A csípése általában enyhe, de az ollója fájdalmasan csíp.'],src:[['Animal Diversity Web (Michigani Egyetem): Pandinus imperator','https://animaldiversity.org/accounts/Pandinus_imperator/']]},
  botsaska:{t:'Éjszakai, nyugodt rovar.',a:'Éjszakai.',f:['A jó szellőzés hiánya gyakori halálok.','A vásárolt levelek rovarirtóval kezeltek lehetnek: etetés előtt ellenőrizd.'],src:[['KeepingInsects: Giant prickly stick insect','https://www.keepinginsects.com/stick-insect/species/giant-prickly-stick-insect/']]},
  imadkozosaska:{t:'Csak élő rovart evő, megfigyelni való rovar.',f:['A forrás szerint tartása nem nehéz, de az alapvető igényeit biztosítani kell.','Az elbújó vagy elszökő eleségrovar miatt éhen maradhat.','Vedléshez elég magas terrárium kell.'],src:[['KeepingInsects: Praying mantis care','https://keepinginsects.com/praying-mantis/care/']]},
  achatcsiga:{t:'Éjszakai, csendes, megfigyelni való csiga.',a:'Főleg éjszakai.',s:'Egyedül vagy csoportban is tartható.',e:'átlagosan 5–7 év (akár 10)',f:['Két csiga együtt szinte biztosan szaporodik (hímnősek).','A háztartási tisztítószerek mérgezőek neki.','Az itatótál legfeljebb 5 mm mély legyen, különben megfulladhat.'],src:[['RVC: Giant African land snail',KR.rvc+'Giant%20african%20land%20snail%202024%20jh.pdf']]},
});
const KFILT=[['kezdo','Kezdőknek is',x=>x.k==='igen'],['ido','Kevesebb napi foglalkozás',x=>x.i==='keves'],['gyerek','Gyerek mellé (felügyelettel)',x=>!!x.g&&x.k!=='nem']];
const KINFO='Tájékoztató jellegű, forrásokból összeállított áttekintés. Az egyes állatok egyénisége eltérhet; döntés előtt kérj tanácsot állatorvostól, menhelytől vagy tenyésztőtől is.';
const KFEW='Kevés ellenőrzött forrás érhető el erről a fajról.';
let fitF='';
/* egy faj kártyájának tartalma (a „Melyik állat illik hozzám?” nézet és a Tartás és nevelés oldal közös része) */
function kinekBody(x,k){const row=(l,v)=>v?`<p style="margin:8px 0 0"><b>${l}:</b> ${esc(v)}</p>`:'';
  return`${x.w?`<p class="note warn kwarn" style="margin:4px 0 0">${esc(x.w)}</p>`:''}${row('Napi ritmus',x.a)}${row('Társ és egyedüllét',x.s)}${row('Élettartam',x.e)}${x.i?row('Időigény',x.i==='sok'?'sok':'kevés'):''}${x.k?row('Kezdőknek',x.k==='igen'?'igen':'nem ajánlott'):''}${row('Gyerek mellé',x.g)}
  ${x.f&&x.f.length?`<p style="margin:10px 0 0"><b>Mire figyelj:</b></p><ul class="tips" style="margin-top:4px">${x.f.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:''}${x.n?`<p class="sub" style="margin:6px 0 0">${esc(x.n)}</p>`:''}${x.few?`<p class="note warn" style="margin:8px 0 0">${KFEW}</p>`:''}${k&&FLAG[k]?`<p class="note warn kflag" style="margin:8px 0 0">${esc(FLAG[k]+' '+FLAG_GEN)}</p>`:''}<p class="sub kinfo" style="margin:8px 0 0">${KINFO}</p>
  <details class="acc" style="margin:10px 0 0;padding:0;border:0;background:none"><summary style="min-height:44px">Források</summary><ul class="srcs">${x.src.map(([n,u])=>`<li><a ${ext(u)}>${esc(n)}</a></li>`).join('')}</ul></details>`}
/* Tartás és nevelés: összecsukható „A fajról” kártya, ha van adat */
/* v72: felvételkor, a faj kiválasztása után a fajkártya (összecsukva); a jogi jelzés már fölötte áll, ezért itt nem ismétlődik */
const wzFit=w=>{const x=KINEK[w.species];return x?`<details class="acc" id="wzFit" style="margin-top:14px"><summary><span style="display:flex;flex-direction:column;gap:2px;padding:10px 0"><b>A fajról: kinek való?</b><span class="sub" style="font-weight:400;margin:0">${esc(x.t)}</span></span></summary><div style="padding-bottom:12px">${kinekBody(x)}</div></details>`:''};
function fitCard(p){const x=KINEK[p.species];if(!x)return'';
  return`<details class="acc" id="fitCard" style="margin-top:14px"><summary><span style="display:flex;flex-direction:column;gap:2px;padding:10px 0"><b>A fajról: kinek való?</b><span class="sub" style="font-weight:400;margin:0">${esc(x.t)}</span></span></summary><div style="padding-bottom:12px">${kinekBody(x,p.species)}</div></details>${p.species==='macska'&&String(p.breed||'').startsWith('Európai')?'':fajtaCard(p.species,p.breed,'fajtaCard')}`}
function vFit(){const f=KFILT.find(z=>z[0]===fitF),keys=Object.keys(KINEK).filter(k=>!f||f[2](KINEK[k]));
  const grpH={emlos:'Emlősök',madar:'Madarak',hullo:'Hüllők',keteltu:'Kétéltűek',hal:'Akváriumi állatok',gerinctelen:'Terráriumi gerinctelenek'},list=g=>Object.keys(SPECIES).filter(k=>SPECIES[k].g===g&&keys.includes(k));
  return`<button class="btn text back" data-act="tab" data-tab="nopet">‹ Még nincs állatom</button><h1>Melyik állat illik hozzám?</h1>
  <p class="sub" style="margin-top:6px">Rövid áttekintés fajonként: milyen társ, mennyi időt kíván, meddig él, és mire figyelj. Koppints egy fajra a részletekért. Minden adat forrásból van; ahol nincs ellenőrzött adat, ott a mező kimarad.</p>
  <div class="chips" id="fitF" role="group" aria-label="Szűrés" style="margin-top:12px">${KFILT.map(([v,n])=>`<button type="button" class="chip" data-act="fitF" data-v="${v}" aria-pressed="${fitF===v}">${n}</button>`).join('')}</div>
  ${keys.length?Object.keys(grpH).filter(g=>list(g).length).map(g=>`<h2>${grpH[g]}</h2>${list(g).map(k=>`<details class="acc fitsp" data-sp="${k}"><summary><span style="display:flex;flex-direction:column;gap:2px;padding:10px 0"><b>${esc(SPECIES[k].n)}</b><span class="sub" style="font-weight:400;margin:0">${esc(KINEK[k].t)}</span></span></summary><div style="padding-bottom:12px">${kinekBody(KINEK[k],k)}</div></details>`).join('')}`).join(''):`<p class="sub" id="fitNone" style="margin-top:12px">Ehhez a szűréshez nincs forrással alátámasztott faj.</p>`}
  `}
/* ---------- Fajtakártyák (v67, nov. 21.; egy tesztelő ötlete) ----------
   16 macska- és 30 kutyafajta. Minden állítás a src forrásokból van; ahol nincs adat, a sor kimarad.
   A Royal Canin kereskedelmi tápgyártó; az 1–5 skálájú besorolásait csak irányadónak vesszük át szövegesen.
   Minden kártyán ott a KINFO („tájékoztató jellegű”) és a Források. */
const RCC=s=>['Royal Canin (UK): fajtaleírás','https://www.royalcanin.com/uk/cats/breeds/breed-library/'+s],
  RCD=s=>['Royal Canin (UK): fajtaleírás','https://www.royalcanin.com/uk/dogs/breeds/breed-library/'+s],
  RKC=s=>['Royal Kennel Club: fajtaadatok','https://www.royalkennelclub.com/search/breeds-a-to-z/breeds/'+s];
const FAJTA={
  /* --- macskák --- */
  'Abesszin':{t:'Társaságkedvelő, aktív és hűséges macska.',s:'Egy másik macska társaságában jól érzi magát.',e:'kb. 12–16 év',f:['Kevés szőrápolást igényel.'],src:[RCC('abyssinian')]},
  'Bengáli':{t:'Magabiztos, kíváncsi, energikus macska.',a:'Sok mozgást és játékot igényel.',s:'Nem szereti, ha sokáig egyedül van.',g:'Családba jól illik (felügyelettel).',f:['Erős a vadászösztöne: kisemlőst, madarat tarts tőle biztonságos távolságban.'],src:[RCC('bengal')]},
  'Brit rövidszőrű':{t:'Nyugodt, visszafogott, hűséges macska.',a:'Nem különösebben mozgékony; főleg benti életre való.',e:'kb. 12–20 év',k:'igen',f:['Hetente kefélni kell.','Hajlamos lehet ínygyulladásra, szívizom-megvastagodásra (HCM) és hízásra.','A sűrű bunda miatt könnyen túlmelegszik.'],src:[RCC('british-shorthair')]},
  'Burma':{t:'Játékos, ragaszkodó macska.',s:'Párban a legboldogabb; nem szereti, ha sokáig egyedül van.',src:[RCC('burmese')]},
  'Devon rex':{t:'Ragaszkodó, okos, játékos macska.',s:'Nem szereti, ha sokáig egyedül van.',e:'kb. 10–15 év',g:'Családba jól illik (felügyelettel).',f:['A szőrét ne keféld, mert törékeny.','Érzékeny a hidegre.','Előfordulhat térdkalácsficam és öröklött szőrhiány.','Van vadászösztöne: nyúl, rágcsáló ne legyen a közelében felügyelet nélkül.'],src:[RCC('devon-rex')]},
  'Maine coon':{t:'Emberközpontú, szelíd, nagy testű macska.',a:'Naponta 20–60 perc játékot igényel.',s:'Nem szereti, ha sokáig egyedül van.',e:'kb. 12–15 év',g:'Családba jól illik (felügyelettel).',f:['Hajlamos lehet szívizom-megvastagodásra (HCM), csípőízületi diszpláziára és hízásra.'],src:[RCC('maine-coon')]},
  'Norvég erdei':{t:'Ragaszkodó, de önálló macska; lehet félénk.',s:'Nem szereti, ha sokáig egyedül van.',e:'kb. 14–16 év',f:['Hetente kétszer kefélni kell.','Örökletes anyagcsere-betegség (GSD IV) fordulhat elő; erre DNS-teszt van.','Figyelj a fogaira és a szemére.','Akkor érzi magát a legjobban, ha kijárhat.'],src:[RCC('norwegian-forest-cat')]},
  'Orosz kék':{t:'Szelíd, ragaszkodó macska; idegennel eleinte félénk.',a:'Közepesen aktív, szeret apportírozni és magasra mászni.',s:'Szereti a társaságot; ne maradjon sokáig egyedül.',e:'akár 20 év',g:'Családba és gyerek mellé is jó (felügyelettel).',f:['Nyugodt, csendes otthonban érzi jól magát.','Általában egészséges fajta; a fogágybetegségre figyelj.'],src:[['Royal Canin: fajtaleírás (angol nyelvű)','https://www.royalcanin.com/is/is_is/cats/breeds/breed-library/russian']]},
  'Perzsa':{t:'Nyugodt, önálló macska.',a:'Kevés mozgást igényel; benti életre való.',f:['Naponta fésülni kell.','Gyakori lehet az örökletes vesebetegség (PKD).','A lapos arc miatt légzési nehézségei lehetnek.'],src:[RCC('persian')]},
  'Ragdoll':{t:'Nyugodt, simulékony macska.',s:'Nem szereti, ha sokáig egyedül van.',e:'kb. 12–17 év',g:'Családba jól illik (felügyelettel).',f:['Figyelj az ízületeire, a fogaira és a szívére (HCM).'],src:[RCC('ragdoll')]},
  'Skót lógófülű':{t:'Csendes, barátságos macska.',e:'kb. 12–15 év',w:'A lógó fület egy porc- és csontfejlődési rendellenesség (osteochondrodysplasia) okozza. A Cats Protection szerint ez minden lógófülű szülőtől származó macskát érint, fájdalmas ízületi betegséggel jár, és nem gyógyítható. Állatjóléti szervezetek nem javasolják a lógófülű macska vásárlását.',f:['Hosszú távon fájdalmas ízületi gyulladás, sántaság, a mászás és ugrás kerülése jelezheti a bajt.','Előfordulhat örökletes vesebetegség (PKD) és fülbetegség.','Ha már van ilyen macskád, rendszeresen vidd állatorvosi ellenőrzésre.'],src:[RCC('scottish-fold'),['Cats Protection: Scottish Folds','https://www.cats.org.uk/help-and-advice/getting-a-cat/scottish-folds']]},
  'Szent birman':{t:'Barátságos, megbízható, szelíd macska.',a:'Játékos, de nem igényel túl sok foglalkozást; benti életre való.',s:'Szeret az emberek közelében lenni.',e:'kb. 12–16 év',g:'Gyerekes családba is jó (felügyelettel).',f:['Közepes szőrápolást igényel.'],src:[RCC('sacred-birman')]},
  'Szfinx':{t:'Nagyon ragaszkodó, „tapadós” macska.',a:'Benti életre való.',s:'Nem szereti, ha sokáig egyedül van.',f:['A bőrét ápolni kell: hidratálás, heti fürdetés, napvédelem.','Hajlamos lehet bőrproblémákra, leégésre és szívizom-megvastagodásra (HCM).'],src:[RCC('sphynx')]},
  'Sziámi':{t:'Ragaszkodó, beszédes, okos macska.',s:'Hajlamos a szeparációs szorongásra; második sziámi társ javasolt.',e:'kb. 12–15 év, akár 20 is',f:['Figyelj a fogaira (fogfelszívódás, FORL).','Éjszaka gyengébben lát.'],src:[RCC('siamese')]},
  'Szibériai':{t:'Ragaszkodó, játékos, mégis nyugodt macska.',s:'Ne maradjon sokáig egyedül.',g:'Gyerekkel és más állattal is jól kijön (felügyelettel).',f:['Hetente kétszer kefélni kell, vedléskor gyakrabban.','Hajlamos lehet szívizom-megvastagodásra (HCM) és hízásra.'],src:[RCC('siberian')]},
  /* --- kutyák: magyar fajták --- */
  'Magyar vizsla':{t:'Élénk, sportos, okos, emberközpontú vadászkutya.',a:'Legalább napi 2 óra mozgás több részletben, pórázmentes futással és napi szellemi lekötéssel.',s:'Erősen kötődik; hajlamos a szeparációs szorongásra, ideális, ha egész nap van vele valaki.',e:'12 év fölött',k:'nem',g:'Inkább nagyobb gyerek mellé; a kicsiket a lendületével feldöntheti (felügyelettel).',f:['Előfordulhat csípőízületi diszplázia, entrópium (befelé forduló szemhéj), epilepszia.','Tenyésztés előtt ajánlott a csípő-, könyök- és szemszűrés.'],src:[['PDSA: Hungarian Vizsla','https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/puppies-dogs/large-dogs/hungarian-vizsla'],RKC('gundog/hungarian-vizsla'),RCD('vizsla')]},
  'Drótszőrű magyar vizsla':{t:'Erős, drótszőrű vadászkutya, a rövidszőrű vizsla rokona.',a:'Napi 2 óránál több mozgás.',e:'10 év fölött',f:['Nagy ház, nagy kert illik hozzá.','A szőrét hetente többször kell ápolni; vedlik.','Öröklött húgykőképződésre (HUU) DNS-teszt van; ajánlott a csípő- és könyökszűrés.'],src:[RKC('gundog/hungarian-wirehaired-vizsla'),['PDSA: Hungarian Vizsla (HUU)','https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/puppies-dogs/large-dogs/hungarian-vizsla']]},
  'Komondor':{t:'Önálló, magabiztos, védelmező nyájőrző.',a:'Sok mozgást, sok helyet és sok tanítást igényel.',e:'kb. 10–12 év (a Royal Kennel Club szerint 10 év alatt)',k:'nem',f:['Idegenekkel bizalmatlan és erősen territoriális; tapasztalt gazdát kíván.','A zsinóros szőrt hetente többször ápolni kell; nem vedlik.','Inkább vidékre, nagy kertes házba való.'],src:[RCD('komondor'),RKC('pastoral/komondor')]},
  'Kuvasz':{t:'Magabiztos, védelmező, hűséges őrzőkutya.',e:'kb. 10–12 év',f:['Kinti teret igényel.','Idegenekkel tartózkodó.','Közepes szőrápolást igényel.'],src:[RCD('kuvasz')]},
  'Puli':{t:'Élénk, barátságos, éber pásztorkutya.',a:'Napi legfeljebb 1 óra mozgás.',e:'kb. 12–16 év',g:'Gyerekes, más állatos családba is beilleszkedik (felügyelettel).',f:['A zsinóros szőrt hetente többször kell ápolni; nem vedlik.','Ajánlott a szem- és csípőszűrés.'],src:[RCD('puli'),RKC('pastoral/hungarian-puli')]},
  'Pumi':{t:'Barátságos, élénk pásztorkutya, terrieres vonásokkal.',a:'Napi legfeljebb 1 óra mozgás; a benti élethez könnyen alkalmazkodik.',e:'kb. 12–14 év',g:'Jó családi kutya (felügyelettel).',f:['Rendszeres szőrápolást igényel; nem vedlik.','Ajánlott a csípő- és könyökszűrés.'],src:[RCD('pumi'),RKC('pastoral/hungarian-pumi')]},
  'Mudi':{t:'Élénk, bátor, figyelmes pásztorkutya.',a:'Sok mozgást igényel; benti tartásra is alkalmas.',e:'kb. 13–14 év',g:'Kedves családi kutya (felügyelettel).',f:['Közepes szőrápolást igényel.'],src:[RCD('mudi')]},
  'Magyar agár':{t:'Kitartó, gyors, edzett és erős látóvadász.',few:1,f:['Eredetileg látás alapján vadászó és versenykutya.'],src:[['FCI-standard: Magyar agár (240)','https://fci.be/Nomenclature/Standards/240g10-en.pdf']]},
  'Erdélyi kopó':{t:'Nyugodt, kiegyensúlyozott, de határozott és élénk kopó.',few:1,f:['Eredetileg önállóan, a gazdától távol is vadászó kopó.'],src:[['FCI-standard: Erdélyi kopó (241)','https://www.fci.be/Nomenclature/Standards/241g06-en.pdf']]},
  /* --- kutyák: egyéb gyakori fajták --- */
  'Labrador retriever':{t:'Játékos, odaadó, barátságos.',a:'Naponta sok mozgást igényel.',s:'Nem szereti, ha sokáig egyedül van.',g:'Jó családi kutya (felügyelettel).',f:['Hajlamos az elhízásra.','Előfordulhat csípő- és könyökdiszplázia, fülgyulladás, keresztszalag-szakadás.','Erősen vedlik.'],src:[RCD('labrador-retriever')]},
  'Golden retriever':{t:'Szelíd, barátságos, hűséges.',a:'Felnőttként legalább napi 1, inkább 2 vagy több óra mozgás.',s:'Nem szereti, ha sokáig egyedül van.',g:'Jó családi kutya (felügyelettel).',f:['Előfordulhat fülgyulladás, csípőízületi diszplázia és többféle daganat.','Erősen vedlik.'],src:[RCD('golden-retriever')]},
  'Német juhászkutya':{t:'Okos, hűséges, jól tanítható.',a:'Naponta nagyon sok mozgást igényel: futás, hosszú séta, nyomkövetés, agility.',s:'Nem való sokáig egyedül hagyni.',g:'Jó családi kutya (felügyelettel).',f:['Nem mindenkinek való: elkötelezett, aktív gazdát kíván.','Érzékeny lehet az emésztése; előfordulhat csípőízületi diszplázia és gyomorcsavarodás.','Sok szőrápolást igényel, erősen vedlik.'],src:[RCD('german-shepherd')]},
  'Francia bulldog':{t:'Kíváncsi, játékos, vicces, ragaszkodó.',a:'Napi séta elég; nyáron csak mérsékelten mozogjon.',s:'Nem való sokáig egyedül hagyni.',k:'igen',g:'Jó családi kutya (felügyelettel).',f:['A lapos arc miatt légzési nehézségei lehetnek, főleg melegben, hidegben és megerőltetés után.','Rosszul tűri a hőséget: soha ne hagyd forró autóban.','Nem tud jól úszni, vízben ne hagyd felügyelet nélkül.'],src:[RCD('french-bulldog')]},
  'Tacskó':{t:'Önálló, ragaszkodó, kitartó és bátor; általában egy emberhez kötődik.',a:'Napi két séta; hosszú futás nem kell.',e:'kb. 12–16 év',f:['A hosszú hát törékeny: kerüld az ugrálást.','Idegenekkel tartózkodó lehet.','Előfordulhat öröklött epilepszia.'],src:[RCD('dachshund')]},
  'Yorkshire terrier':{t:'Energikus, éber, hangos; néha makacs.',a:'Rövid napi séta és napi szellemi lekötés.',s:'Nem érzi jól magát, ha napközben többnyire egyedül van.',e:'kb. 12–16 év',g:'Inkább nagyobb gyerek mellé (felügyelettel).',f:['Naponta kefélni kell.','A tanítást korán kezdd, türelemmel és következetesen.'],src:[RCD('yorkshire-terrier')]},
  'Csivava':{t:'Hűséges, ragaszkodó; idegenekkel tartózkodó, önfejű.',a:'Mérsékelt mozgás: rövid séta, benti játék; a túl sok mozgás kifárasztja.',s:'Nem szereti, ha sokáig egyedül van.',e:'gondos tartással akár 20 év',k:'igen',g:'Törékeny: kisgyerek akaratlanul is megsértheti (felügyelettel).',f:['Előfordulhat alacsony vércukorszint, szívbillentyű-betegség, szembetegség, térdkalácsficam.','Figyelj a fogkőre.'],src:[RCD('chihuahua')]},
  'Máltai selyemkutya':{t:'Élénk, ragaszkodó, okos és barátságos.',a:'Napi egy-két rövid séta és rendszeres játék.',s:'Nem való sokáig egyedül hagyni.',e:'általában hosszú életű, sokan tizenéves korukig élnek',g:'Kisgyermekes családba nem javasolt.',f:['Rendszeres szőrápolást igényel.','Előfordulhat fogbetegség, szívbillentyű-betegség, zöldhályog és könnycsatorna-elzáródás.'],src:[RCD('maltese')]},
  'Border collie':{t:'Hűséges, kiszámítható, munkára termett.',a:'Naponta intenzív mozgás; agility, engedelmesség, nyomkövetés illik hozzá.',s:'Ne maradjon sokáig egyedül.',g:'A játszó gyereket terelheti; a közös életet kölyökkortól tanítani kell (felügyelettel).',f:['Lakásba kevéssé való.'],src:[RCD('border-collie')]},
  'Beagle':{t:'Ragaszkodó, okos, de önálló.',a:'Legalább napi 1, inkább 2 vagy több óra mozgás.',s:'Nem való sokáig egyedül hagyni.',e:'kb. 12–15 év',g:'Tanítással gyerekkel jól kijön (felügyelettel).',f:['Nehezebben tanítható és szobatisztaságra szoktatható.','Hajlamos az elhízásra; előfordulhat zöldhályog, PRA, epilepszia.'],src:[RCD('beagle')]},
  'Mopsz':{t:'Kedves, játékos, kiegyensúlyozott.',a:'Napi legfeljebb 1 óra mozgás; futás, meleg és víz kerülendő.',s:'Nem való sokáig egyedül hagyni.',e:'kb. 12–15 év',g:'Tanítással gyerekkel jól kijön (felügyelettel).',f:['A lapos arc miatt légzési nehézségei lehetnek; melegben hőguta veszélye.','Előfordulhat szürkehályog és szaruhártyafekély.'],src:[RCD('pug')]},
  'Shih tzu':{t:'Hűséges, ragaszkodó, szelíd; néha makacs.',a:'Naponta néhány rövid séta és benti játék; az időjáráshoz igazítva.',s:'Nem szereti, ha sokáig egyedül van.',e:'akár 20 év',f:['A lapos arc miatt légzési nehézségei lehetnek; rosszul tűri a meleget.','Gyakoriak a szemproblémák és a bőrallergia.','Rendszeres szőrápolást igényel.'],src:[RCD('shih-tzu')]},
  'Cavalier King Charles spániel':{t:'Kedves, szelíd, hűséges.',a:'Napi legalább 1 óra mozgás, két vagy több sétában.',s:'Rosszul viseli az egyedüllétet; négy óránál tovább ne maradjon egyedül.',e:'12 év fölött',g:'Jó családi kutya; legyen hova visszavonulnia (felügyelettel).',f:['Gyakori a szívbillentyű-betegség (MVD), sokszor szívzörejként derül ki.','Előfordulhat a fájdalmas syringomyelia (gerincvelői üregképződés).'],src:[['PDSA: Cavalier King Charles Spaniel','https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/puppies-dogs/small-dogs/cavalier-king-charles-spaniel'],RCD('cavalier-king-charles-spaniel')]},
  'Bichon frisé':{t:'Ragaszkodó, barátságos, okos, szeret megfelelni.',a:'Napi mozgás és játék; gyorsan fut, ezért zárt helyen engedd el.',s:'Ne maradjon sokáig egyedül.',g:'Jó családi kutya (felügyelettel).',f:['Majdnem naponta kefélni kell; alig vedlik.','Előfordulhat csípő- és térdkalácsprobléma, húgyúti gond, zöldhályog, fogbetegség.'],src:[RCD('bichon-frise')]},
  'Törpe uszkár':{t:'Éber, tanulékony, érzékeny; szeret dolgozni.',a:'Napi 1–3 óra mérsékelt, rendszeres mozgás.',g:'Tanítással gyerekkel jól kijön (felügyelettel).',n:'A forrás az uszkár méretváltozataira közös leírást ad.',f:['Sok szőrápolást igényel; alig vedlik.','Előfordulhat csípőízületi diszplázia és PRA.'],src:[RCD('poodle')]},
  'Szibériai husky':{t:'Okos, barátságos, hűséges szánhúzó kutya.',a:'Naponta mozgást és feladatot igényel; szabadban pórázon, hacsak nem nagyon biztonságos a terület.',k:'nem',f:['Szökésre hajlamos: mélyen leásott kerítés kell.','Erős vadászösztön: kisállatot biztonságosan tarts.','Előfordulhat csípőízületi diszplázia.'],src:[RCD('siberian-husky')]},
  'Boxer':{t:'Játékos, hűséges, szelíd.',a:'Napi legalább 2 óra mozgás, több részletben.',s:'Rosszul viseli az egyedüllétet.',g:'Jó családi kutya (felügyelettel).',f:['Izgalomban, melegben légzési nehézségei lehetnek.','Gyakoriak a daganatos betegségek; előfordulhat örökletes szívizombetegség.'],src:[RCD('boxer')]},
  'Jack Russell terrier':{t:'Hűséges, élénk, magabiztos; könnyen unatkozik.',a:'Legalább napi 1 óra mozgás.',s:'Nem való sokáig egyedül hagyni.',f:['Erős vadászösztön: pórázon sétáltasd, a visszahívást korán tanítsd.','Előfordulhat Perthes-kór és térdkalácsficam.'],src:[RCD('jack-russell-terrier')]},
  'West highland white terrier':{t:'Barátságos, okos, önálló.',a:'Napi legalább 30 perc, inkább 1 óra mozgás.',s:'Nem szereti, ha sokáig egyedül van.',e:'sokan tizenéves korukig is élnek',g:'Ha fenyegetve érzi magát, odakaphat (felügyelettel).',f:['Hajlamos az allergiás bőrgyulladásra.'],src:[RCD('west-highland-white-terrier')]},
  'Angol cocker spániel':{t:'Vidám, nyugodt, odaadó.',a:'Naponta sok mozgás: futás, hosszú séta, játék.',s:'Nem szereti, ha sokáig egyedül van.',g:'Gyerekbarát (felügyelettel).',f:['A lógó fül hajlamos a gyulladásra.','Falánk, figyelj a súlyára.','Sok szőrápolást igényel; nehezebben szoktatható szobatisztaságra.'],src:[RCD('english-cocker-spaniel')]},
  'Ausztrál juhászkutya':{t:'Kiegyensúlyozott, vidám, társaságkedvelő.',a:'Naponta szinte folyamatos mozgás; nagy terület vagy több napi séta, futás.',s:'Ne maradjon sokáig egyedül.',g:'Kiváló családi kutya; a terelőösztöne a gyerekekre is kiterjedhet (felügyelettel).',f:['Lakásba kevéssé való.','Előfordulhat PRA, collie-szem-anomália, fiatalkori szürkehályog.','Génhiba miatt egyes féreghajtókra érzékeny lehet; erre teszt van, kérdezd az állatorvost.'],src:[RCD('australian-shepherd')]}
};
FAJTA['Uszkár (közép)']=FAJTA['Törpe uszkár'];
/* ---------- Fajtakártyák, 2. kör (v68, nov. 21.): a maradék 70 kutyafajta ----------
   Ugyanazok a szabályok: csak forrásban szereplő állítás; ahol nincs adat, a sor kimarad.
   Ahol csak fajtastandard érhető el (FCI, UKC, RKF), ott jelleg + rendeltetés, és „kevés forrás” jelzés (few). */
const PDSA=s=>['PDSA: fajtaleírás','https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/puppies-dogs/'+s],
  UKC=s=>['UKC: fajtastandard','https://www.ukcdogs.com/'+s],
  FCIS=(n,u)=>['FCI-standard: '+n,'https://www.fci.be/Nomenclature/Standards/'+u];
Object.assign(FAJTA,{
  'Airedale terrier':{t:'Magabiztos, barátságos, okos és bátor.',a:'Nagy mozgásigény: napi séta, futás, játék.',s:'Nem való sokáig egyedül hagyni.',g:'Tanítás után jó családi kutya (felügyelettel).',f:['Türelmes, következetes tanítást igényel.','Heti kefélés, néhány havonta trimmelés.','Előfordulhat spondylosis deformans (gerincelváltozás) és szezonális szőrhullás a horpaszon.'],src:[RCD('airedale-terrier')]},
  'Akita':{t:'Hűséges, méltóságteljes, éber, szelíd; védi a családját, idegenekkel gyanakvó.',a:'Kb. 30 perc séta vagy futás, plusz benti játék.',s:'Rosszul viseli az egyedüllétet.',k:'nem',g:'Családi kutyaként a forrás a legalacsonyabb besorolást adja (felügyelettel).',f:['Erős személyisége miatt kezdőknek nem ajánlott.','Erősen vedlik; hetente kefélni kell.','Előfordulhat autoimmun bőrbetegség (pemphigus) és bőrgyulladás.'],src:[RCD('akita')]},
  'Alaszkai malamut':{t:'Odaadó, kiegyensúlyozott, csendes; magányosan vagy unatkozva vonyíthat.',a:'Nagyon sok mozgás: túrázás, agility, húzósport.',s:'Nem való sokáig egyedül hagyni.',k:'nem',g:'Felügyelettel.',f:['Tapasztalatlan gazdának nem való; következetes tanítást igényel.','Napi kefélés, évi két vedléskor az aljszőrt is ki kell fésülni.','Előfordulhat csípőízületi diszplázia és cinkhiányos bőrelváltozás; rosszul tűri a meleget.'],src:[RCD('alaskan-malamute')]},
  'Amerikai akita':{t:'Védelmező, hűséges, makacs; idegennel tartózkodó, a családdal játékos és ragaszkodó.',a:'Naponta legalább 30–60 perc mozgás, plusz játék.',s:'Rosszul viseli az egyedüllétet.',k:'nem',g:'Legjobb, ha kölyökkorától gyerekkel és más állattal együtt nő fel (felügyelettel).',f:['Magabiztos, tapasztalt gazdát kíván.','Erősen vedlik; heti kefélés.','Előfordulhat csípőízületi diszplázia és gyomorcsavarodás.'],src:[RCD('american-akita')]},
  'Amerikai pitbull terrier':{t:'Atletikus, ügyes, okos; emberrel nagyon barátságos, idegennel is.',few:1,g:'A standard szerint szereti a gyerekeket (felügyelettel).',f:['A standard szerint a legtöbb egyed más kutyákkal szemben mutat valamennyi agressziót: gondos szocializáció és engedelmességi tanítás kell.','Biztonságos kerítés kell, mert ügyesen mászik.','Barátságossága miatt gyenge őrkutya.'],src:[UKC('american-pit-bull-terrier')]},
  'Amerikai bulldog':{t:'Szelíd, szeretetteljes, hűséges családi társ; rettenthetetlen őrző.',few:1,f:['A fiatal kutya idegennel tartózkodó lehet; magabiztossága kb. 18 hónapos korra alakul ki.','Erőteljes, ügyes munkakutya.'],src:[UKC('american-bulldog')]},
  'Amerikai bully':{t:'Magabiztos, életvidám, szelíd és barátságos társ.',few:1,g:'A standard kiváló családi kutyának írja (felügyelettel).',n:'Változatai: Pocket, Standard/Classic és XL.',f:['Aktív, ügyes, kitartó.'],src:[UKC('american-bully')]},
  'Amerikai staffordshire terrier':{t:'Ragaszkodó, okos, szeret megfelelni; más kutyákkal szemben védekező lehet.',a:'Napi 60–90 perc mozgás, mindig pórázon.',s:'Nem való sokáig egyedül hagyni.',e:'kb. 12–16 év',g:'Tanítással a gyerekekhez is kötődik; jó családi kutya (felügyelettel).',f:['Magabiztos, következetesen tanító gazdát kíván.','Heti kefélés.','Előfordulhat csípőízületi diszplázia.'],src:[RCD('american-staffordshire-terrier')]},
  'Angol bulldog':{t:'Barátságos, ragaszkodó, hűséges; más kutyákon uralkodhat.',a:'Rövid séták és játék; hosszú táv és úszás nem neki való.',s:'Rosszul viseli az egyedüllétet.',g:'Jó családi kutya (felügyelettel).',f:['Légzési nehézségei lehetnek, érzékeny a melegre.','Előfordulhat szívritmuszavar, veleszületett szívrendellenesség (Fallot-tetralógia), talpgyulladás.','Hetente néhányszor kefélni kell, az arcredőket tisztítani.'],src:[RCD('bulldog')]},
  'Angol masztiff':{t:'Nyugodt, jóindulatú, általában társaságkedvelő, bátor és erőteljes.',a:'Felnőttként kb. napi 1 óra; a kölyköt ne terheld túl.',e:'10 év alatt',f:['A korai szocializáció fontos.','Nagy ház, nagy kert, inkább vidék illik hozzá.','Sokféle betegség előfordulhat: szemhéj-rendellenességek, gyomorcsavarodás, tágulásos szívizombetegség, csípő- és könyökdiszplázia, csontdaganat.','Ajánlott a csípő-, könyök- és szemszűrés.'],src:[PDSA('large-dogs/mastiff'),RKC('working/mastiff')]},
  'Angol springer spániel':{t:'Barátságos, magabiztos, kiegyensúlyozott és élénk.',e:'kb. 12–14 év',g:'Remek családi kutya (felügyelettel).',f:['Sok szőrápolást igényel.'],src:[RCD('english-springer-spaniel')]},
  'Basset hound':{t:'Nyugodt, odaadó, barátságos, de makacs lehet.',a:'Napi séta; nagy az állóképessége.',s:'Rosszul viseli az egyedüllétet.',g:'Jó családi kutya (felügyelettel).',f:['Következetes, szelíd tanítás segít.','Erősen vedlik; a bőrredőket tisztítani kell.','Előfordulhat gyomorcsavarodás és elhízás; az ugrálás ízület- és hátsérülést okozhat.'],src:[RCD('basset-hound')]},
  'Belga juhászkutya (malinois)':{t:'Okos, hűséges, kedves, védelmező; új emberekhez lassan melegszik.',a:'Nagyon energikus: napi mozgás vagy munka és szellemi lekötés.',s:'Nem szeret egyedül lenni.',g:'Kisgyereket kergethet (felügyelettel).',n:'A forrás a belga juhászkutya változataira közös leírást ad.',f:['A forrás szerint kezdőknek valószínűleg nem való.','Heti kefélés, évi vedléskor gyakrabban.','A nagy aktivitás ízületi gondokhoz vezethet.'],src:[RCD('belgian-shepherd')]},
  'Bernáthegyi':{t:'Szelíd, nyugodt, barátságos; védi a családját, veszélyt érezve ugathat.',a:'Napi séta és kb. 30 perc kinti játék; melegben ne.',s:'Rosszul viseli az egyedüllétet.',g:'Kiváló családi kutya (felügyelettel).',f:['Időt kell szánni az engedelmességi tanításra és a szőrápolásra: hetente háromszor, vedléskor naponta kefélni kell.','Előfordulhat tágulásos szívizombetegség, csípőízületi diszplázia, egyéb ortopédiai gond és gyomorcsavarodás.'],src:[RCD('saint-bernard')]},
  'Berni pásztorkutya':{t:'Szelíd, engedelmes, ragaszkodó; idegennel eleinte óvatos.',a:'Felnőttként napi 30 percnél több mozgás.',s:'Rosszul viseli az egyedüllétet.',e:'átlagosan 6–10 év',g:'Gyerekkel nyugodt, kiváló családi kutya (felügyelettel).',f:['Hetente néhányszor, vedléskor naponta kefélni kell.','Előfordulhat von Willebrand-betegség (véralvadási zavar), daganat, gyomorcsavarodás, ízületi gyulladás, csípőízületi diszplázia.'],src:[RCD('bernese-mountain-dog')]},
  'Bichon havanese':{t:'Vidám, barátságos, szelíd; erősen kötődik a családhoz.',a:'Kevés mozgás: egy-két kör a háztömb körül elég.',s:'Rosszul viseli az egyedüllétet.',g:'Tanítás után gyerekkel kiváló (felügyelettel).',f:['Nagyon könnyen tanítható.','A hosszú szőrt naponta kefélni kell.','Előfordulhat térdkalácsficam; kistestűeknél fogbetegség és húgykő.'],src:[RCD('havanese')]},
  'Boerboel':{t:'Magabiztos, okos, hűséges, védelmező; nyugodt, de határozott, idegennel óvatos.',a:'Napi séta, szellemi lekötés és irányított játék.',k:'nem',g:'A családjával ragaszkodó és játékos (felügyelettel).',f:['Tapasztalt gazdának való.','Heti kefélés.','Előfordulhat csípő- és könyökdiszplázia, szív- és szembetegség.'],src:[['EBKC: Boerboel','https://ebkc.org/dog-breeds/boerboel/']]},
  'Bolognai pincsi':{t:'Ragaszkodó, szelíd, odaadó, nyugodt; nem agresszív, idegennel félénk lehet.',a:'Mérsékelt mozgás: napi két séta.',s:'Rosszul viseli az egyedüllétet.',g:'Kiváló családi kutya (felügyelettel).',f:['Határozott, türelmes, következetes tanítás.','Hetente néhányszor kefélni kell.','Előfordulhat fogbetegség, térdkalácsficam, húgykő, hízás.'],src:[RCD('bolognese')]},
  'Bordeaux-i dog':{t:'Szelíd, bátor, eltökélt, nem agresszív; erős akaratú.',a:'Napi két jó séta; mérsékelten aktív, hamar elfárad.',e:'kb. 5–8 év',g:'Kiváló családi kutya (felügyelettel).',f:['Határozott, de megnyugtató tanítást igényel.','Sokat nyáladzik; a pofát, fület, arcot tisztítani kell.','Előfordulhat ortopédiai gond, gyomorcsavarodás, keresztszalag-szakadás, örökletes szív-érrendszeri betegség, légzési nehézség.'],src:[RCD('dogue-de-bordeaux')]},
  'Border terrier':{t:'Ragaszkodó, hűséges, de önálló; erős vadászösztön.',a:'Naponta legalább 30 perc tempós séta pórázon, plusz játék.',s:'Rosszul viseli az egyedüllétet.',g:'Jó családi kutya (felügyelettel).',f:['Nehezebben tanítható.','Heti kefélés, szezonális trimmelés.','Előfordulhat térdkalácsficam és a tüdőverőér szűkülete.'],src:[RCD('border-terrier')]},
  'Boston terrier':{t:'Barátságos, nyugodt, ragaszkodó és okos.',a:'Naponta egy-két félórás séta.',s:'Egy ideig egyedül maradhat, de túl hosszan szeparációs szorongás alakulhat ki.',g:'Jó családi kutya (felügyelettel).',f:['Rövid szőr, heti kefélés.','Előfordulhat légzési nehézség, fordított tüsszentés, szemprobléma, hízósejtes daganat.'],src:[RCD('boston-terrier')]},
  'Bullmasztiff':{t:'Ragaszkodó, szelíd, hűséges.',a:'Napi séták és nagy, zárt kert.',s:'Nem szeret egyedül lenni.',e:'kb. 7–9 év',k:'nem',g:'Kisgyerek mellé nem való.',f:['Csak tapasztalt gazdának; korai, határozott tanítás kell.','Nyáladzik; heti kefélés.','Előfordulhat légzési nehézség, gyomorcsavarodás, ízületi terhelés, elhízás.'],src:[RCD('bullmastiff')]},
  'Bullterrier':{t:'Barátságos, ragaszkodó, hűséges és játékos; gyorsan tanul, de makacs lehet.',a:'Napi 30–60 perc mozgás és szellemi lekötés.',s:'Társaságot igényel; ne maradjon sokáig egyedül.',g:'Nagyobb gyerekhez illik; a kicsikhez túl heves lehet (felügyelettel).',f:['Magabiztos, határozott, következetes gazdát kíván.','Érzékeny bőr; kontaktallergia (por, pollen, mosószer) előfordulhat.','Fiatalon előfordulhat farokkergetés.'],src:[RCD('bull-terrier')]},
  'Cairn terrier':{t:'Élénk, okos, ragaszkodó, szeret megfelelni; ugathat és áshat.',a:'Rendszeres séta és játék; nagy kert nem kell.',s:'Rosszul viseli az egyedüllétet.',e:'átlagosan 13–14 év',g:'Tanítás után gyerekkel jó (felügyelettel).',f:['Heti ápolás, alkalmanként kézi trimmelés.','Előfordulhat vese- és szembetegség, Perthes-kór.'],src:[RCD('cairn-terrier')]},
  'Cane corso':{t:'Társaságkedvelő, szeretetteljes; hangossága a tanításon és a természetén múlik.',a:'Napi kb. 2 óra mozgás.',s:'Négy óránál tovább soha ne maradjon egyedül.',k:'nem',g:'Kisgyerek mellé nem ajánlott; felnőtt vagy nagyobb gyerekes családba való.',f:['A mérete miatt tapasztalt gazdának való.','Előfordulhat csípő- és könyökdiszplázia, gyomorcsavarodás, szemhéj-rendellenességek.'],src:[PDSA('large-dogs/cane-corso')]},
  'Chow chow':{t:'Visszafogott, önálló, hűséges; idegennel óvatos, bemutatás után felenged.',a:'Napi séta vagy kerti játék elég; a meleget kerülni kell.',s:'Ne maradjon sokáig egyedül.',g:'Felügyelettel.',f:['Türelmes, következetes tanítás.','Érdes szőrnél másnaponta, simánál hetente kétszer kefélés.','A rövid orr miatt légzési nehézség, túlmelegedés; gyenge oldalirányú látás.'],src:[RCD('chow-chow')]},
  'Coton de Tuléar':{t:'Társaságkedvelő, nyitott, okos; területvédő, ezért korán szocializáld.',a:'Elég aktív; rövid napi séták.',s:'Rosszul viseli az egyedüllétet.',g:'Kiváló családi kutya (felügyelettel).',f:['Hosszú szőrnél hetente 3–4-szer kefélni kell.','Előfordulhat térdkalácsficam és PRA (öröklött retinasorvadás).'],src:[RCD('coton-de-tulear')]},
  'Csehszlovák farkaskutya':{t:'Ragaszkodó, hűséges, erősen kötődik; temperamentumos, gyorsan reagál, idegennel tartózkodó.',e:'kb. 12–16 év',k:'nem',f:['Tapasztalt gazdát kíván.','Sok helyet igényel.'],src:[RCD('czechoslovakian-wolfdog')]},
  'Dalmata':{t:'Energikus, ragaszkodó, hűséges; általában szelíd, idegennel tartózkodó.',a:'Napi 1–3 óra mozgás, vagy még több.',s:'Egy ideig egyedül maradhat, de hosszan ne.',g:'Inkább kisgyerek nélküli otthonba való.',f:['Heti kefélés.','Előfordulhat süketség és hólyag- vagy vesekő.'],src:[RCD('dalmatian')]},
  'Dobermann':{t:'Hűséges, okos, bátor, tanítható; megfelelő tanítással nyugodt, védelmező lehet.',a:'Naponta legalább 2 óra mozgás, a nap folyamán elosztva.',s:'Négy óránál tovább ne maradjon egyedül.',e:'10 év fölött',k:'nem',g:'Nagy, erős testalkata miatt kisgyerek mellé nem ajánlott.',f:['Nagy ház, nagy kert illik hozzá.','Előfordulhat tágulásos szívizombetegség (DCM).','Ajánlott szűrések: von Willebrand-betegség DNS-teszt, szem- és csípőszűrés.'],src:[PDSA('large-dogs/dobermann'),RKC('working/dobermann')]},
  'Dogo argentino':{t:'Csendes, bátor, kiváló szaglású nagyvadas vadászkutya.',few:1,f:['A standard szerint emberrel szemben soha nem lehet agresszív.'],src:[FCIS('Dogo argentino (292)','292g02-en.pdf')]},
  'Fehér svájci juhászkutya':{t:'Kiegyensúlyozott, nem ideges; éber, okos, szeretetteljes, engedelmes.',a:'Sok mozgást igényel, nagy energiájú.',e:'kb. 12–14 év',g:'Szelíd családi társ, nagyon szereti a gyerekeket (felügyelettel).',f:['Idegennel néha tartózkodó, de nem szorongó.','Kevés szőrápolást igényel.'],src:[RCD('white-swiss-shepherd-dog')]},
  'Flat coated retriever':{t:'Élénk, okos, barátságos, lelkes, magabiztos; emberrel és kutyával is barátságos.',a:'Sok mozgást és kinti teret igényel.',e:'kb. 10–13 év',f:['Aktív, szabadtéri családhoz illik.'],src:[RCD('flat-coated-retriever')]},
  'Foxterrier':{t:'Éber, gyors, barátságos, nyitott és rettenthetetlen.',a:'Napi legfeljebb 1 óra mozgás.',e:'12 év fölött',n:'A gyakorlati adatok a simaszőrű változatról szólnak.',f:['Heti szőrápolás.','Kis ház, kis vagy közepes kert elég.','Ajánlott a szemszűrés.'],src:[RKC('terrier/fox-terrier-smooth'),FCIS('Foxterrier, sima (12)','012g03-en.pdf')]},
  'Hovawart':{t:'Kiegyensúlyozott, jóindulatú, magabiztos; szeretetteljes, hűséges, éber.',e:'kb. 10–14 év',f:['Erősen kötődik a családjához.','Közepes szőrápolást igényel.'],src:[RCD('hovawart')]},
  'Ír farkaskutya':{t:'Ragaszkodó, kedves, szelíd, társaságkedvelő.',a:'Rendszeres mozgás és sok hely: hosszú pórázos séta, biztonságos zárt játszótér.',s:'Nem való sokáig egyedül hagyni.',g:'Gyerekkel jó (felügyelettel).',f:['Heti kefélés.','Előfordulhat ízületi kopás, csontfejlődési zavar (hipertrófiás osteodystrophia), szívbetegség, gyomorcsavarodás.'],src:[RCD('irish-wolfhound')]},
  'Ír szetter':{t:'Lelkes, okos, energikus, barátságos, ragaszkodó és hűséges.',a:'Nagy energia: ideálisan napi 2 óránál több mozgás.',e:'10 év fölött',g:'Gyerekkel általában jól kijön (felügyelettel).',f:['A korai szocializáció segít; a tanítás több erőfeszítést kíván.','Nagy ház, nagy kert illik hozzá.','Előfordulhat csípőízületi diszplázia, gyomorcsavarodás, PRA, atópia, pajzsmirigy-alulműködés, csontdaganat, epilepszia, entrópium.'],src:[PDSA('large-dogs/irish-setter'),RKC('gundog/irish-setter'),FCIS('Ír vörös szetter (120)','120g07-en.pdf')]},
  'Japán csin':{t:'Okos, szeretetteljes, visszafogott; éber, szelíd, kíváncsi.',a:'Kis mérete ellenére sok energiája van.',e:'kb. 10–12 év',f:['Odaadó a családjához.','Sok szőrápolást igényel.'],src:[RCD('japanese-chin')]},
  'Kaukázusi juhászkutya':{t:'Kiegyensúlyozott, aktív, magabiztos, rettenthetetlen, önálló őrzőkutya.',few:1,f:['Odaadóan kötődik a gazdájához.','Rendeltetése szerint őrző- és házőrző kutya.'],src:[FCIS('Kaukázusi juhászkutya (328)','328g02-en.pdf')]},
  'Kínai meztelen kutya':{t:'Élénk, barátságos, magabiztos; nagyon ragaszkodó.',e:'kb. 10–15 év',f:['Közel áll a családjához.','Közepes ápolást igényel.'],src:[RCD('chinese-crested')]},
  'Közép-ázsiai juhászkutya':{t:'Magabiztos, kiegyensúlyozott, csendes, büszke és önálló.',few:1,f:['Nagyon bátor, nagy munkabírású, kitartó, erős területvédő ösztönnel.','Rendeltetése szerint őrző- és házőrző kutya.'],src:[FCIS('Közép-ázsiai juhászkutya (335)','335g02-en.pdf')]},
  'Lagotto romagnolo':{t:'Jól nevelhető, kevés igényű, éber és szeretetteljes; hűséges, de önálló.',e:'átlagosan 15–17 év',f:['Könnyen tanítható.','Sok szőrápolás: legalább évente egyszer teljesen nyírni kell, különben nemezel.'],src:[RCD('lagotto-romagnolo')]},
  'Leonbergi':{t:'Szelíd, engedelmes, ragaszkodó; csendes, de védelmező, mély hangú.',a:'Rendszeres, de nem túl sok mozgás; szeret úszni.',s:'Nem való sokáig egyedül hagyni.',g:'Kisgyereket a lendületével feldönthet (felügyelettel).',f:['Lakásba nem való; a mérete kezdő gazdának nehéz lehet.','Naponta kefélni kell; évente kétszer erősen vedlik.','Előfordulhat gyomorcsavarodás, csípő- és könyökdiszplázia, idegbetegség (polyneuropathia).'],src:[RCD('leonberger')]},
  'Lhasa apso':{t:'Hűséges, ragaszkodó, önálló; idegennel óvatos, nem agresszív.',a:'Kevés energia: rendszeres séta, játék, szellemi lekötés.',s:'Jobban bírja az egyedüllétet, de hosszan ne maradjon egyedül.',e:'hosszú életű',g:'Kisgyerek mellé kevésbé való.',f:['Türelmes, következetes, korai tanítás.','Naponta kefélni, kéthetente fürdetni, alaposan szárítani kell.','Előfordulhat vese-, bőr-, légzési és szemprobléma, PRA.'],src:[RCD('lhasa-apso')]},
  'Nápolyi masztiff':{t:'Ragaszkodó, szelíd, tanítás után nyugodt; idegennel óvatos.',a:'Mérsékelt mozgás; könnyen túlmelegszik.',s:'Rosszul viseli az egyedüllétet.',g:'Gyerekkel szelíd (felügyelettel).',f:['Korai, következetes tanítás.','A bőrredőket és a fület tisztítani, alaposan szárítani kell.','Előfordulhat a harmadik szemhéj mirigyének előesése, gyomorcsavarodás, légzési és bőrprobléma, hőérzékenység.'],src:[RCD('neapolitan-mastiff')]},
  'Német dog':{t:'Kedves, barátságos, ragaszkodó; nem agresszív.',a:'Több napi séta; kocogás, túra kb. kétéves kor után.',s:'Rosszul viseli az egyedüllétet.',e:'átlagosan rövid',g:'Tanítással gyerekkel jól kijön; nagyon kicsikhez nem mindig (felügyelettel).',f:['Több elkötelezettséget és korai tanítást kíván, mint a kisebb fajták.','Sokat nyáladzik; heti kefélés, vedléskor naponta.','Előfordulhat gyomorcsavarodás, az alkar növekedési rendellenessége, érzékeny emésztés.'],src:[RCD('great-dane')]},
  'Német rövidszőrű vizsla':{t:'Határozott, kiegyensúlyozott, megbízható, visszafogott; se nem ideges, se nem agresszív.',a:'Napi 2 óránál több mozgás.',e:'10 év fölött',f:['Nagy ház, nagy kert, inkább vidék illik hozzá.','Heti szőrápolás.','Ajánlott a csípő-, könyök- és szemszűrés.'],src:[RKC('gundog/german-shorthaired-pointer'),FCIS('Német rövidszőrű vizsla (119)','119g07-en.pdf')]},
  'Óangol juhászkutya (bobtail)':{t:'Kiegyensúlyozott, magabiztos, hűséges és megbízható.',a:'Sok mozgást igényel.',e:'kb. 10–12 év',f:['Megbízható a családban.','Rendszeres szőrápolást igényel.'],src:[RCD('old-english-sheepdog')]},
  'Olasz agár':{t:'Szelíd, ragaszkodó, figyelmet igényel; idegennel félénk lehet.',a:'Rendszeres mozgás; szabadban pórázon, mert erős a vadászösztöne.',s:'Rosszul viseli az egyedüllétet.',g:'Családdal és más állattal jó (felügyelettel).',f:['Heti kefélés, 2–3 naponta fogmosás.','Előfordulhat szürke- és zöldhályog, PRA, Perthes-kór.'],src:[RCD('italian-greyhound')]},
  'Óriás schnauzer':{t:'Figyelmes, szelíd, hűséges; idegen emberrel vagy kutyával határozott lehet.',a:'Nagyon energikus: naponta sok mozgás.',s:'Nem való sokáig egyedül hagyni; kint egyedül ne hagyd.',g:'Inkább nagyobb gyerekes családba (felügyelettel).',f:['Korai szocializáció kell.','Hetente néhányszor kefélni, szükség szerint trimmelni kell.','Előfordulhat csípőízületi diszplázia és laphámrák.'],src:[RCD('giant-schnauzer')]},
  'Orosz színes bolonka':{t:'Ragaszkodó, vidám, élénk és játékos társkutya.',few:1,src:[['RKF: fajtastandard','https://info.rkf.online/article/514a792a-9cfe-5461-8894-7708731a8ee6']]},
  'Papillon':{t:'Szelíd, játékos, általában mindenkivel barátságos; nagyon okos.',a:'Kb. napi fél óra mozgás elég.',e:'12 év fölött',f:['Jól tanítható, engedelmességben és agilityben is sikeres; a korai szocializáció ajánlott.','Lakásban is jól elvan, kert nem kell.','Előfordulhat térdkalácsficam, PRA, von Willebrand-betegség, szürkehályog.'],src:[PDSA('small-dogs/papillon'),RKC('toy/papillon')]},
  'Pekingi palotakutya':{t:'Magabiztos, makacs, egyenes; odaadó, idegennel óvatos, a bizalom után ragaszkodó.',a:'Kevés mozgás: pórázos séta és benti játék elég.',s:'Egy ideig egyedül maradhat, de hosszan ne.',e:'átlagosan 13–15 év',k:'igen',g:'Családi kutyaként alacsony besorolású (felügyelettel).',f:['Hetente egyórás kefélés, a hosszabb szőrt naponta fésülni kell.','A rövid orr miatt légúti szindróma, bőrredő-fertőzés, hőérzékenység előfordulhat.'],src:[RCD('pekingese')]},
  'Pomerániai törpespicc':{t:'Okos, játékos, energikus; idegennel óvatos, jó házőrző, hangos lehet.',a:'Napi egy, inkább két séta.',s:'Ne maradjon sokáig egyedül.',e:'gyakran jóval tizenéves koráig él',g:'Felügyelettel.',f:['Naponta kefélni, hetente alaposan átfésülni, 4–6 hetente kozmetikushoz vinni.','Előfordulhat légcsőösszeomlás, térdkalácsficam, szemprobléma.'],src:[RCD('pomeranian')]},
  'Rhodesian ridgeback':{t:'A családdal barátságos, ragaszkodó; védelmező, idegennel óvatos, figyelmeztetésül ugat.',a:'Rendszeres séta és futás; póráz nélkül csak zárt helyen, mert erős a vadászösztöne.',s:'Nem való sokáig egyedül hagyni.',g:'Gyerekkel játékos és szelíd, de a mérete megijesztheti a kicsiket (felügyelettel).',f:['Heti kefélés.','Előfordulhat csípőízületi diszplázia és dermoid sinus (veleszületett bőralatti járat).'],src:[RCD('rhodesian-ridgeback')]},
  'Rottweiler':{t:'Ragaszkodó, engedelmes, szelíd, hűséges.',a:'Naponta legalább 2 óra mozgás.',s:'Nem való sokáig egyedül hagyni.',k:'nem',g:'Felügyelettel.',f:['Kezdőknek nem jó választás.','Heti kefélés; nyáladzhat.','Előfordulhat csípőízületi diszplázia, gyomorcsavarodás, hízósejtes daganat, csontdaganat.'],src:[RCD('rottweiler')]},
  'Schnauzer (közép)':{t:'Élénk, hűséges, éber, okos és csendes; ritkán ugat.',e:'kb. 13–16 év',g:'A gyerekekkel ragaszkodó, ideális családi társ (felügyelettel).',f:['Nagy az állóképessége.','Sok szőrápolást igényel.'],src:[RCD('standard-schnauzer')]},
  'Shar-pei':{t:'Hűséges, nyugodt, védelmező; visszafogott, önálló, idegennel és más kutyával gyanakvó.',a:'Naponta legalább 1 óra, több sétára bontva, plusz tanítás és játék.',s:'Négy óránál tovább ne maradjon egyedül.',e:'10 év fölött',k:'nem',g:'Jól szocializálva nagyobb gyerekhez; kisgyerek mellé nem ajánlott.',f:['A fajtát jól ismerő, tapasztalt gazdának való.','A túlzott ráncosság és a szemproblémák ismert gondok: előfordulhat bőrredő-gyulladás és szemhéj-rendellenesség (entrópium, ektrópium, a harmadik szemhéj mirigyének előesése).','Előfordulhat a családi shar-pei-láz (láz, duzzadt ízületek).'],src:[PDSA('medium-dogs/shar-pei'),RKC('utility/shar-pei')]},
  'Shetlandi juhászkutya':{t:'Éber, szelíd, aktív; gazdájára figyelő, idegennel tartózkodó; okos és engedelmes.',e:'kb. 12–14 év',g:'Remek családi kutya (felügyelettel).',f:['Szereti a sportos kihívásokat.','Sok szőrápolást igényel.'],src:[RCD('shetland-sheepdog')]},
  'Shiba inu':{t:'Okos, önálló, ügyes; erős akaratú, idegenkerülő; korai szocializációval hűséges.',a:'Napi séta vagy futás pórázon, vagy biztonságos zárt helyen.',s:'Elég napi mozgással egy ideig jól elvan egyedül.',g:'Felügyelettel.',f:['Nem a legkönnyebben tanítható.','Rendszeres kefélés, évente kétszer erősen vedlik; nyírni nem szabad.','Előfordulhat allergia, csípőízületi diszplázia, térdkalácsficam.'],src:[RCD('shiba-inu')]},
  'Skót terrier':{t:'Hűséges, odaadó, méltóságteljes, önálló és bátor.',e:'kb. 11–13 év',f:['Éber, erős vadászösztönnel.','Idegennel tartózkodó, jó házőrző.','Sok szőrápolást igényel.'],src:[RCD('scottish-terrier')]},
  'Staffordshire bullterrier':{t:'Élénk, ügyes, okos, szeretetteljes, magabiztos és hűséges; érzékeny és játékos.',a:'Sok mozgást igényel.',e:'kb. 12–14 év',g:'Remek családi kutya (felügyelettel).',src:[RCD('staffordshire-bull-terrier')]},
  'Szamojéd':{t:'Jóindulatú, ragaszkodó, okos, makacs.',a:'Mérsékelt mozgás: napi séta, futás, játék.',s:'Rosszul viseli az egyedüllétet.',k:'nem',g:'Népszerű családi kutya (felügyelettel).',f:['Kezdőknek általában nem ajánlott.','Hetente többször vagy naponta kefélni kell; egész évben vedlik.','Figyelj a súlyára, a fogaira, a veséjére és az ízületeire.'],src:[RCD('samoyed')]},
  'Tibeti terrier':{t:'Élénk, szeretetteljes, hűséges, barátságos, magabiztos, éber és játékos.',e:'kb. 12–15 év',f:['Erős a terelőösztöne.','Sok szőrápolást igényel.'],src:[RCD('tibetan-terrier')]},
  'Törpe pincser':{t:'Éber, élénk, magabiztos, bátor házőrző.',a:'Napi séta és játék; pórázon vagy biztonságos zárt helyen, mert erős a vadászösztöne.',s:'Nem való sokáig egyedül hagyni.',g:'Nagyon kicsi gyerek mellé nem, nagyobb gyerekes családba igen (felügyelettel).',f:['Korai, türelmes, következetes tanítás.','Heti kefélés és rendszeres fogmosás.','Előfordulhat Perthes-kór, térdkalácsficam, fogbetegség, húgykő.'],src:[RCD('miniature-pinscher')]},
  'Törpe schnauzer':{t:'Magabiztos, társaságkedvelő, eltökélt, okos.',a:'Rendszeres séta, futás és játék.',s:'Egy ideig egyedül maradhat, de hosszan ne.',g:'Tanítás után gyerekkel jól kijön (felügyelettel).',f:['Könnyen tanítható.','Néhány naponta kefélni, 5–8 hetente kozmetikushoz vinni kell.','Előfordulhat szem- és fogbetegség, hízás, húgykő.'],src:[RCD('miniature-schnauzer')]},
  'Újfundlandi':{t:'Nyugodt, szelíd, ragaszkodó; tanítás után gyerekkel, más állattal általában jól kijön.',a:'Naponta legalább 1 óra mérsékelt mozgás; melegben ne.',s:'Erősen kötődik, rosszul viseli az egyedüllétet.',e:'akár 16 év',g:'Jó családi kutya (felügyelettel).',f:['Legalább hetente kétszer, vedléskor naponta kefélni kell.','Előfordulhat gyomorcsavarodás, csípő- és könyökdiszplázia; rosszul tűri a meleget.'],src:[RCD('newfoundland')]},
  'Weimari vizsla':{t:'Ragaszkodó, okos, idegennel óvatos.',a:'Nagyon energikus: sok futás kell, nem csak rövid séta.',s:'Rosszul viseli az egyedüllétet.',g:'Tanítás után gyerekkel jó; kicsiknél felügyelet.',f:['Korai szocializáció kell; nem kis igényű kutya.','Rendszeres kefélés.','Előfordulhat fülgyulladás, entrópium, gyomorcsavarodás.'],src:[RCD('weimaraner')]},
  'Welsh corgi':{t:'Bátor, munkakedvű, nyitott és barátságos.',a:'Napi legfeljebb 1 óra mozgás.',e:'12 év fölött',n:'Az adatok a Pembroke változatról szólnak.',f:['Hetente többször szőrápolás.','Kis ház, kis vagy közepes kert elég.','Ajánlott a csípőszűrés.'],src:[RKC('pastoral/welsh-corgi-pembroke'),FCIS('Welsh corgi pembroke (39)','039g01-en.pdf')]},
  'Whippet':{t:'Ragaszkodó, szelíd, bújós; idegennel óvatos, ritkán ugat.',a:'Nagy mozgásigény, bent nyugodt; póráz nélkül csak zárt helyen.',s:'Hosszan egyedül ugathat vagy rághat.',g:'Tanítás után kiváló családi kutya (felügyelettel).',f:['Heti kefélés.','Előfordulhat von Willebrand-betegség (orr- és ínyvérzés); a hízás árt neki.'],src:[RCD('whippet')]}
});
/* fajtakártya: fajtaadat vagy (Európai rövidszőrűnél) a macska fajkártya */
/* ---------- Fajtakártyák, 3. kör (v71, nov. 21.): nyúl, hörcsög, tengerimalac, pinty ----------
   Külön táblában, fajonként, mert egyes nevek ütköznek (pl. „Rex” nyúl és tengerimalac is). */
const PDSAR=s=>['PDSA: '+s+' nyúl','https://www.pdsa.org.uk/pet-help-and-advice/looking-after-your-pet/rabbits/'+s.toLowerCase().replace(/ /g,'-')],
  WGR=['Woodgreen: népszerű nyúlfajták','https://woodgreen.org.uk/pet-advice/rabbit/popular-pet-rabbit-breeds-a-guide-for-new-owners/'],
  PPR=['Petplan (állatorvosi cikk): népszerű nyúlfajták','https://www.petplan.co.uk/pet-information/rabbit/advice/popular-rabbit-breeds/'],
  WGH=['Woodgreen: hörcsögök gondozása','https://woodgreen.org.uk/pet-advice/hamster/caring-for-hamsters/'],
  RSH=['RSPCA: hörcsögök','https://nextgen.rspca.org.uk/animal-care/hamster-advice'],
  TMV=['Állatorvosi rendelő (Karlsruhe): tengerimalac-fajták útmutató','https://tierarzt-karlsruhe-durlach.de/en/guinea-pig-breeds-2/'],
  LFV=['Lafeber Vet: pintyek információs lapja','https://lafeber.com/vet/?p=4129'],
  NYG='Kisgyereknek nem igazán való: nem szereti, ha felveszik, és a háta törékeny, leejtve eltörhet. Nagyobb gyerekes családba illik (felügyelettel).',
  HAMS='Egyedül tartsd. A Woodgreen szerint minden hörcsögfajt egyedül kell tartani, mert a verekedés életveszélyes sérülést okozhat; az RSPCA szerint a törpehörcsögök néha azonos ivarú, egy alomból való párban élhetnek, de társ nélkül is jól vannak.';
const FAJTX={
 nyul:{
  'Angóra':{t:'Szelíd, társaságkedvelő, de nem szereti, ha kézbe veszik.',e:'kb. 5–8 év',g:NYG,f:['A hosszú gyapjas szőrt naponta ápolni, évente néhányszor nyírni kell.','A lenyelt szőr emésztési gondot (gyomor-bél pangást) okozhat; gubancosodás, bőrfertőzés és légylárvás fertőzés is előfordulhat.','A hosszú szőr miatt könnyen megijed, ha nem vett észre.'],src:[WGR,PPR]},
  'Belga óriás':{t:'„Szelíd óriás”: kifejlett korában 6–7 kg.',e:'kb. 5–8 év',g:NYG,f:['Hetente ápolni kell (sűrű aljszőr).','Nagy testéhez tágas, természetes környezet kell.'],src:[PDSAR('Flemish Giant')]},
  'Hermelin':{t:'Törpefajta, kb. 1,1–1,5 kg; családoknál népszerű.',few:1,g:NYG,f:['Társas állat: csoportban vagy párban tartsd.'],src:[['zooplus magazin: Hermelin nyúl','https://www.zooplus.co.uk/magazine/small-pet/small-pet-breeds/hermelin-rabbits']]},
  'Holland nyúl':{t:'Szelíd, könnyen kezelhető, nyugodt és társaságkedvelő; kb. 2–2,5 kg.',e:'kb. 6–9 év',g:NYG,f:['Rövid szőr, heti ápolás.','Kezdők körében népszerű fajta.'],src:[PDSAR('Dutch'),WGR]},
  'Kosorrú törpenyúl':{t:'Barátságos, nyugodt, ragaszkodó.',e:'kb. 5–8 év',g:NYG,f:['A lógó fület rendszeresen ellenőrizni kell: fülfertőzésre hajlamos.','Előfordulhat fogelzáródási rendellenesség és szemprobléma.'],src:[WGR,PPR]},
  'Magyar óriás':{t:'Óriás testű fajta; kedvtelésből és húsáért is tartják.',few:1,g:NYG,src:[['Szegedi Tudományegyetem: állatvédelmi előadás (nyúlfajták)','https://eta.bibl.u-szeged.hu/788/1/mikojozsefneedit_allatvedelem_12_eloadas.pdf']]},
  'Oroszlánfejű törpenyúl':{t:'Általában félénk, könnyen megijed; kb. 1,5 kg.',e:'kb. 7–9 év',g:NYG,f:['A sörényt naponta, a többi szőrt hetente kell ápolni.','A sörény takarhatja a látását: nyugodtan közelíts hozzá.','Előfordulhat fogprobléma és szőrlabda.'],src:[PDSAR('Lionhead'),WGR,PPR]},
  'Rex':{t:'Nyugodt, jóindulatú; kb. 3–3,5 kg.',e:'kb. 6–8 év',g:NYG,f:['Bársonyos rövid szőr: kefélni nem kell, szükség esetén nedves ruhával áttörölheted.'],src:[PDSAR('Rex')]},
  'Színes törpenyúl':{t:'Pici (1 kg alatti), félénk, könnyen megijed.',e:'kb. 7–9 év',g:NYG,n:'Az adatok a holland törpenyúlról (Netherland Dwarf) szólnak.',f:['Türelmes, szelíd bánásmódot igényel.','A kompakt fejforma miatt fogproblémákra hajlamos.'],src:[PDSAR('Netherland Dwarf'),WGR]},
  'Új-zélandi fehér':{t:'Barátságos, nyugodt, szereti, ha foglalkoznak vele; kb. 4,5–5,5 kg.',e:'kb. 5–8 év',g:NYG,f:['Vedléskor hetente kell ápolni.'],src:[PPR]}},
 horcsog:{
  'Szíriai aranyhörcsög':{t:'A legnagyobb hörcsögfaj, ezért könnyebb kézbe venni; kézhez szelídülhet.',a:'Éjjel aktív; alkonyatkor vagy hajnalban foglalkozz vele.',s:'Mindig egyedül tartsd.',e:'kb. 1,5–3 év',f:['Pihenés közben a fölé tartott kéz fenyegető lehet számára.','Legalább 100 × 50 × 50 cm-es otthon kell (a nőstényeknek több hely), kb. 30 cm átmérőjű tömör futókerékkel.'],src:[WGH,RSH]},
  'Kínai csíkoshörcsög':{t:'Kicsit kisebb a szíriainál, hosszabb farkú; jól szocializálva családbarát.',a:'Éjjel aktív.',s:'Mindig egyedül tartsd.',e:'kb. 1,5–3 év',f:['Legalább 100 × 50 × 50 cm-es otthon, kb. 30 cm átmérőjű tömör futókerék kell.'],src:[WGH,RSH]},
  'Roborovszki-törpehörcsög':{t:'A legkisebb hörcsögfaj (2,5–5 cm); nagyon gyors.',a:'Éjjel aktív.',s:HAMS,e:'kb. 1,5–3 év',g:'Rendszeres kézbevételre nem való, főleg kisgyereknek.',f:['Legalább 100 × 50 × 40 cm-es otthon kell, legfeljebb 7 mm-es rácstávolsággal, kb. 20 cm átmérőjű tömör futókerékkel.'],src:[WGH,RSH]},
  'Dzsungáriai törpehörcsög':{t:'Kézhez szelídülhet; jól szocializálva családbarát.',a:'Éjjel aktív.',s:HAMS,e:'kb. 1,5–3 év',f:['Legalább 100 × 50 × 40 cm-es otthon kell, legfeljebb 7 mm-es rácstávolsággal, kb. 20 cm átmérőjű tömör futókerékkel.'],src:[WGH,RSH]},
  'Campbell-törpehörcsög':{t:'Kézhez szelídülhet; jól szocializálva családbarát.',a:'Éjjel aktív.',s:HAMS,e:'kb. 1,5–3 év',f:['Legalább 100 × 50 × 40 cm-es otthon kell, legfeljebb 7 mm-es rácstávolsággal, kb. 20 cm átmérőjű tömör futókerékkel.'],src:[WGH,RSH]}},
 tengerimalac:{
  'Rövidszőrű (sima)':{t:'Sima, rövid szőrű tengerimalac.',k:'igen',f:['Általában elég a heti kefélés.','Előfordulhat fogprobléma; a nem megfelelő alom talpgyulladást, a poros alom légúti gondot okozhat.'],src:[TMV]},
  'Rozettás (abesszin)':{t:'Szőre forgókba (rozettákba) rendeződik.',f:['A rozettákban megül a kosz: hetente kefélni kell, és figyelni a bőrpírra, a korpára és az élősködőkre.'],src:[TMV]},
  'Perui':{t:'Nagyon hosszú, egyenes szőrű.',k:'nem',f:['Naponta kefélni, a végbél körül nyírni és a szennyeződést ellenőrizni kell.','Gubancosodás, bőrfelázás, légylárvás fertőzés és a gubanc alatt rejtett sebek előfordulhatnak.'],src:[TMV]},
  'Sheltie':{t:'Hosszú, hátrafelé omló szőrű.',k:'nem',f:['Naponta ápolni kell; ugyanazok a kockázatok, mint a többi hosszú szőrűnél (gubanc, légylárvás fertőzés).'],src:[TMV]},
  'Texel':{t:'Hosszú, göndör szőrű.',k:'nem',f:['Naponta ápolni kell; gubancosodás és légylárvás fertőzés előfordulhat.'],src:[TMV]},
  'Teddy':{t:'Rövid, de sűrű, gyapjas szőrű.',k:'igen',f:['Rendszeresen fésülni kell, mert beleakad az alom.','Hőstressz, bőrnedvesedés, bőr- és szemirritáció előfordulhat.'],src:[TMV]},
  'Rex':{t:'Rövid, gyapjas, felálló szőrű.',k:'igen',f:['Rendszeresen fésülni kell, mert beleakad az alom.','Hőstressz, bőrnedvesedés, bőr- és szemirritáció előfordulhat.'],src:[TMV]},
  'Koronás (crested)':{t:'A homlokán egy rozetta („korona”) van.',k:'igen',f:['Rövid szőrű változata kevés ápolást igényel; a hosszú szőrű (coronet) naponta.','A világos bőrűt kevés napsütés érje.'],src:[TMV]},
  'Szőrtelen (skinny)':{t:'Szinte teljesen szőrtelen.',k:'nem',f:['Csak nagyon tapasztalt gazdának való.','Kefélni nem kell, de a bőrét védeni és tisztítani kell.','Érzékeny a hidegre, a huzatra, a túlmelegedésre és az UV-sugárzásra; a bőre könnyen megsérül.'],src:[TMV]}},
 pinty:{
  'Zebrapinty':{t:'Élénk kis pinty; jól alkalmazkodik a fogsághoz.',s:'Általában párban tartják.',e:'a forrás 3–5 évet, máshol akár 10 évet ír',f:['A legtöbb nem szereti a kézbevételt: ne erőltesd, mert megijed és stresszes lesz.','A hím csipogva énekel: nem hangos, de kitartó.','Nagy repülőkalitka vagy röpde való neki.','Előfordulhat arcrüh (atka) és légzsákatka; az utóbbi súlyos, azonnal vidd állatorvoshoz.'],src:[['Lafeber: zebrapinty','https://lafeber.com/pet-birds/species/zebra-finch/'],LFV]},
  'Japán sirálykapinty':{t:'Békés, nem territoriális, nem verekedős pinty.',s:'Párban vagy kis csapatban érzi jól magát; egyedül stresszes, lehangolt lehet.',e:'akár 10 év',f:['Hasonló méretű, békés fajokkal jól kijön, vegyes röpdébe is való.','Tágas, vízszintes kalitka kell, hogy repülhessen.','Előfordulhat légzsákatka (súlyos: azonnal állatorvos), arcrüh, túlnőtt köröm vagy csőr.'],src:[['Lafeber: japán sirálykapinty','https://lafeber.com/pet-birds/species/society-finch/'],LFV]},
  'Gould-amandina':{t:'Színpompás, de stresszérzékeny pinty.',f:['Zsúfoltságban stresszes lesz, és egymás tollát tépheti.','A szélsőséges hőmérsékletet rosszabbul tűri, mint a sirálykapinty; a pintyeknek általában 21–27 °C megfelelő.','Hajlamos a légzsákatka-fertőzésre, főleg stresszben.'],src:[['Lafeber: Gould-amandina','https://lafeber.com/pet-birds/species/lady-gouldian-finch/'],LFV]}}};
const FAJTX_H={nyul:'A fajtáról: ',horcsog:'A hörcsögfajról: ',tengerimalac:'A szőrtípusról: ',pinty:'A pintyfajról: '};
/* --- nyílméregbéka-fajok (v73, nov. 21.): az általános útmutató az alap, fajonként a társak, a terrárium, a hőmérséklet és a pára cserélődik --- */
Object.assign(SRC,{bgsuDart:['Bowling Green State University herpetárium: Poison dart frogs','https://www.bgsu.edu/content/dam/BGSU/college-of-arts-and-sciences/biological-sciences/Herpetarium-documents/Frogs/poison-dart-frogs-general-bgsu-herpetarium.pdf'],
  bgsuLeuco:['Bowling Green State University herpetárium: Yellow and Black Poison Frog','https://www.bgsu.edu/arts-and-sciences/biological-sciences/facilities-and-resources/bgsu-herpetarium/animals/amphibians/yellow-and-black-poison-frog.html'],
  acDart:['AmphibianCare: Poison Dart Frogs','https://amphibiancare.com/2008/08/22/poison-dart-frogs/'],
  rmTerrib:['Reptiles Magazine: Golden Poison Dart Frog Care Sheet','https://reptilesmagazine.com/?p=8026'],
  jfTerrib:['Josh’s Frogs: Phyllobates terribilis','https://joshsfrogs.com/care-sheet/phyllobates-terribilis']});
const NM_MIX='Fajokat és színváltozatokat ne tarts együtt egy terráriumban.',NM_DT='Nappal 23–29 °C között tartsd (a források 23–28, illetve 24–29 °C-ot írnak), éjszaka 18–21 °C-ra hűlhet. A 28 °C feletti meleg veszélyes lehet. Fűtés többnyire nem kell.';
const NM={
 tinctorius:{n:'Festett nyílméregbéka',soc:'Különösen territoriális: inkább egy hím–nőstény párt tarts, hacsak nem nagyon nagy a terrárium. A fiatalok együtt nevelhetők, az ivarérett békák territoriálissá válnak. '+NM_MIX,
  terr:'Egy párnak legalább 61 × 30 × 41 cm-es (kb. 76 literes), sűrűn beültetett üvegterrárium kell. '+AM_LID,temp:NM_DT,hum:'Kb. 95%, de legalább 70%: naponta permetezz, jó szellőzés mellett. Száraz levegőben félénk, rejtőzködő lesz.',
  T:{cool:[23,29],hum:[70,100],night:[18,21],note:'A 28 °C feletti meleg veszélyes lehet.'},src:['bgsuDart','acDart'],
  card:{t:'Látványos, nagyobb termetű (kb. 6,4 cm) nyílméregbéka; a kék „azureus” is ez a faj.',s:'Különösen territoriális: inkább hím–nőstény párban.',e:'7–15 év vagy több',f:['A talaj növényzetén él, de mászik és ugrik is.','Fajokat és színváltozatokat ne keverj.','Nagyon törékeny: ne fogd meg.']}},
 auratus:{n:'Zöld-fekete nyílméregbéka',soc:'A források nem adnak külön útmutatót: az általános szabály szerint 2–6 felnőtt tartható egy kb. 76 literes terráriumban. '+NM_MIX,
  terr:'2–6 felnőttnek legalább 61 × 30 × 41 cm-es (kb. 76 literes), sűrűn beültetett üvegterrárium kell. '+AM_LID,temp:NM_DT,hum:'Kb. 95%, de legalább 70%: naponta permetezz, jó szellőzés mellett.',
  T:{cool:[23,29],hum:[70,100],night:[18,21],note:'A 28 °C feletti meleg veszélyes lehet.'},src:['bgsuDart','acDart'],
  card:{t:'Kis termetű (kb. 3,2 cm) nyílméregbéka; patakpartok kövein él.',e:'7–15 év vagy több',f:['A források nem adnak rá külön társas útmutatót.','Fajokat és színváltozatokat ne keverj.','Nagyon törékeny: ne fogd meg.']}},
 leucomelas:{n:'Sárgasávos nyílméregbéka',soc:'Egy tenyészpár vagy egy hármas tartható együtt. '+NM_MIX,
  terr:'Egy párnak vagy hármasnak legalább kb. 38 literes, sűrűn beültetett terrárium kell jó vízelvezetéssel, sekély vízzel és búvóhellyel. '+AM_LID,temp:'Nappal 23,5–29 °C között tartsd, éjszaka 18–21 °C-ra hűlhet. A 28 °C feletti meleg veszélyes lehet.',hum:'Kb. 95%: naponta permetezz, jó szellőzés mellett.',
  T:{cool:[23.5,29],hum:[70,100],night:[18,21],note:'A 28 °C feletti meleg veszélyes lehet.'},src:['bgsuLeuco','bgsuDart','acDart'],
  card:{t:'Nappal aktív, 3–5 cm-es nyílméregbéka; a talajon és az avarban él.',s:'Tenyészpár vagy hármas tartható együtt.',e:'10–15 év (a legidősebb ismert 20,5 évet élt)',f:['Felnőttként naponta 50–75 muslicát eszik.','Nem jó úszó: csak sekély víz legyen.','Nagyon törékeny: ne fogd meg.']}},
 terribilis:{n:'Arany nyílméregbéka',soc:'Csoportban vagy párban is jól megvan; merész, hangosan trillázó béka. '+NM_MIX,
  terr:'Felnőttenként legalább kb. 38 liter kell; egy párnak legalább kb. 76 literes, inkább hosszú, mint magas terrárium, mert a talajterület fontosabb a magasságnál. '+AM_LID,
  temp:'Hűvösebbet kíván, mint a többi faj: nappal 18–24 °C, éjszaka kb. 16 °C. Soha ne legyen 27 °C fölött: hőérzékeny.',hum:'Legalább 70%: naponta permetezz, jó szellőzés mellett.',
  T:{cool:[18,24],hum:[70,100],night:[16,21],note:'Soha ne legyen 27 °C fölött: hőérzékeny faj.'},src:['rmTerrib','jfTerrib','acDart'],
  card:{t:'Merész, mindig látható, kb. 5 cm-es nyílméregbéka.',s:'Csoportban vagy párban is tartható.',e:'10–20 év',f:['Hűvösebbet kíván: soha ne legyen 27 °C fölött.','Vadon veszélyeztetett faj (szűk elterjedési terület): csak fogságban tenyésztett állatot vegyél.','A fogságban tenyésztett példány nem mérgező.']}}};
BREEDS.nyilmeregbeka=Object.keys(NM).map(k=>NM[k].n);SPECIES.nyilmeregbeka.vt='Faj';
Object.keys(NM).forEach(k=>{const v=NM[k],id='nyilmeregbeka:'+k,B=CARE.nyilmeregbeka,sw=(arr,t,txt)=>arr.map(c=>Array.isArray(c)&&c[0]===t?[t,txt,...c.slice(2)]:c);
  GVAR[v.n]=id;FOOD[id]=FOOD.nyilmeregbeka;TRIP[id]=TRIP.nyilmeregbeka;
  const adult=sw(B.g.felnott,'Társak',v.soc);CARE[id]={...B,g:{...B.g,felnott:adult,idos:adult}};
  HOME[id]=sw(sw(sw(HOME.nyilmeregbeka,'Terrárium',v.terr),'Hőmérséklet',v.temp),'Páratartalom',v.hum);
  GSRC[id]={food:[...new Set([...GSRC.nyilmeregbeka.food,...v.src])],care:[...new Set([...v.src,...GSRC.nyilmeregbeka.care])],trip:GSRC.nyilmeregbeka.trip};
  TERRA[id]=v.T;AMB.add(id);if(FLAG.nyilmeregbeka)FLAG[id]=FLAG.nyilmeregbeka;
  FAJTX.nyilmeregbeka=FAJTX.nyilmeregbeka||{};FAJTX.nyilmeregbeka[v.n]={...v.card,src:v.src.map(s=>SRC[s])}});
FAJTX_H.nyilmeregbeka='A nyílméregbéka-fajról: ';
function fajtaOf(sp,b){if(!b||b==='mix')return null;if(sp==='macska'&&b.startsWith('Európai'))return{x:KINEK.macska,k:'macska',h:'A házi macskáról'};
  if(FAJTX[sp])return FAJTX[sp][b]&&(BREEDS[sp]||[]).includes(b)?{x:FAJTX[sp][b],h:FAJTX_H[sp]+b}:null;
  return(sp==='kutya'||sp==='macska')&&FAJTA[b]&&BREEDS[sp].includes(b)?{x:FAJTA[b],h:'A fajtáról: '+b}:null}
function fajtaCard(sp,b,id){const o=fajtaOf(sp,b);if(!o)return'';
  return`<details class="acc fajta" id="${id}" data-breed="${esc(b)}" style="margin-top:14px"><summary><span style="display:flex;flex-direction:column;gap:2px;padding:10px 0"><b>${esc(o.h)}</b><span class="sub" style="font-weight:400;margin:0">${esc(o.x.t)}</span></span></summary><div style="padding-bottom:12px">${kinekBody(o.x,o.k)}</div></details>`}
function vHub(p){
  const row=(t,i,b,d)=>`<button data-act="tab" data-tab="${t}"><i>${ic(i)}</i><span><b>${b}</b><small>${d}</small></span></button>`;
  return`<h1>Gondozás</h1><p class="sub" style="margin-top:4px">${esc(petName(p))}, ${fmtAge(p)}</p>
  <div class="hub">${row('food','bowl','Táplálkozás','Mennyit, milyen gyakran, és mit ne kapjon')}${row('care','home','Tartás és nevelés','Otthon, nevelés, játék és utazás')}${row('prod','bag','Ajánlott termékek','Táp, alom, felszerelés és játék, bevált márkák')}${row('vets','pin','Állatorvosok','Keress egyet a közeledben')}${p.species==='kutya'?row('walk','paw','Sétanapló','Hány percet sétáltatok, hétről hétre'):''}${row('cost','coin','Költségek','Mennyibe kerül egy hónapban, és mire megy el')}<button data-act="sitterOpen"><i>${ic('memo')}</i><span><b>Átadó lap</b><small>Ha valaki más vigyáz rá: minden, amit tudnia kell</small></span></button><button data-act="lostOpen"><i>${ic('pin')}</i><span><b>Elveszett az állatom</b><small>Plakát fotóval és letéphető telefonszámmal, gyorsan kinyomtatható</small></span></button></div>`}
/* v94: a Gondozás menüpontjai mind láthatók maradnak (Csaba döntése, dec. 4.) */
/* v94 (tesztelői javaslat, dec. 4.): hosszú listák – az első MORE_N elem látszik, a többi „Mutass többet” alatt (natív <details>, JS nélkül; a tartalom változatlan) */
const MORE_N=3;
const moreCards=(arr,fn)=>arr.length<=MORE_N+1?arr.map(fn).join(''):arr.slice(0,MORE_N).map(fn).join('')+`<details class="more"><summary>Mutass többet (${arr.length-MORE_N})</summary>${arr.slice(MORE_N).map(fn).join('')}</details>`;
const moreTips=(arr,fn)=>arr.length<=MORE_N+1?`<ul class="tips">${arr.map(fn).join('')}</ul>`:`<ul class="tips">${arr.slice(0,MORE_N).map(fn).join('')}</ul><details class="more"><summary>Mutass többet (${arr.length-MORE_N})</summary><ul class="tips">${arr.slice(MORE_N).map(fn).join('')}</ul></details>`;
/* ---------- Költségnapló (okt. 28.; 5. prémium funkció) ----------
   Adat: S.events, kind:'cost' {date, ft (egész Ft, 1–5 000 000), cat, note? (max. 60, clean)}. Szerver, SQL és AI nincs.
   Nézet: e havi és idei összeg, 12 havi oszlopgrafikon, kategóriánkénti bontás, lista; „ez az állat” / „minden állatom”.
   CSV-letöltés a telefonon (Blob), pontosvesszővel, UTF-8 BOM-mal (Excel); képlet-injekció ellen a =,+,-,@ kezdetű cellák elé ' kerül. */
let costAll=false;
const ftTxt=n=>new Intl.NumberFormat('hu-HU').format(Math.round(n))+' Ft';
const costsOf=p=>S.events.filter(e=>e.kind==='cost'&&(costAll||e.petId===p.id)).sort((a,c)=>a.date<c.date?1:a.date>c.date?-1:0);
const mKey=d=>iso(d).slice(0,7);
function costChart(l,t,n=12){const ms=[...Array(n)].map((_,i)=>mKey(new Date(t.getFullYear(),t.getMonth()-n+1+i,1))),sum=ms.map(m=>l.filter(e=>e.date.slice(0,7)===m).reduce((s,e)=>s+e.ft,0)),hi=Math.max(...sum);
  if(!hi)return'';const W=320,H=150,px=8,pb=24,pt=20,bw=(W-2*px)/n,lab=n<=12;
  return`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Havi költségek az utolsó ${n} hónapban, legfeljebb ${ftTxt(hi)}" font-size="10" fill="var(--muted)">
  ${sum.map((v,i)=>{const h=v/hi*(H-pt-pb),x=px+i*bw;return`<rect x="${(x+3).toFixed(1)}" y="${(H-pb-h).toFixed(1)}" width="${(bw-6).toFixed(1)}" height="${Math.max(h,v?1.5:0).toFixed(1)}" rx="3" fill="var(--brand)"${i===n-1?'':' opacity=".55"'}/><text x="${(x+bw/2).toFixed(1)}" y="${H-8}" text-anchor="middle"${lab?' font-size="9"':''}>${lab?HO_ROV[+ms[i].slice(5)-1]:+ms[i].slice(5)+'.'}</text>${lab&&v?`<text x="${(x+bw/2).toFixed(1)}" y="${(H-pb-h-4).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--ink)">${ftShort(v)}</text>`:''}`}).join('')}
  ${lab?`<text x="${px}" y="10" font-size="9">e = ezer Ft</text>`:`<text x="${W-px}" y="11" text-anchor="end">max. ${ftTxt(hi)}</text>`}</svg>`}
/* nov. 19. (Csaba): a „11.” hónapszámot napnak hitte → rövid hónapnév (≤12 oszlopnál), és napi nézet az aktuális hónapra. */
const HO_ROV=['jan.','febr.','márc.','ápr.','máj.','jún.','júl.','aug.','szept.','okt.','nov.','dec.'];
let costMode='m';
function costChartDay(l,t){const y=t.getFullYear(),m=t.getMonth(),n=new Date(y,m+1,0).getDate(),mk=mKey(t),sum=[...Array(n)].map((_,i)=>{const k=mk+'-'+String(i+1).padStart(2,'0');return l.filter(e=>e.date===k).reduce((s,e)=>s+e.ft,0)}),hi=Math.max(...sum),nz=sum.filter(Boolean).length,td=t.getDate();
  if(!hi)return'<p class="sub" id="costDayEmpty" style="margin:12px 0 0">Ebben a hónapban még nincs kiadás.</p>';
  const W=320,H=150,px=6,pb=24,pt=20,bw=(W-2*px)/n,lab=nz<=6,tick=d=>d===1||d%5===0&&d<=n-3||d===n;
  return`<svg class="chart" id="costDayChart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Napi költségek ebben a hónapban, ${nz} napon, legfeljebb ${ftTxt(hi)}" font-size="9" fill="var(--muted)">
  ${sum.map((v,i)=>{const h=v/hi*(H-pt-pb),x=px+i*bw,d=i+1;return`${v?`<rect data-day="${d}" x="${(x+1).toFixed(1)}" y="${(H-pb-h).toFixed(1)}" width="${Math.max(bw-2,1.5).toFixed(1)}" height="${Math.max(h,1.5).toFixed(1)}" rx="2" fill="var(--brand)"${d===td?'':' opacity=".55"'}/>`:''}${tick(d)?`<text x="${(x+bw/2).toFixed(1)}" y="${H-8}" text-anchor="middle"${d===td?' font-weight="700" fill="var(--ink)"':''}>${d}.</text>`:''}${lab&&v?`<text x="${(x+bw/2).toFixed(1)}" y="${(H-pb-h-4).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="600" fill="var(--ink)">${ftShort(v)}</text>`:''}`}).join('')}
  <line x1="${(px+(td-.5)*bw).toFixed(1)}" x2="${(px+(td-.5)*bw).toFixed(1)}" y1="${H-pb+2}" y2="${H-pb+5}" stroke="var(--ink)"/>
  ${lab?`<text x="${px}" y="10">e = ezer Ft</text>`:`<text x="${W-px}" y="11" text-anchor="end">max. ${ftTxt(hi)}</text>`}</svg>`}
/* okt. 28. (Csaba kérésére): összeg az oszlopok fölött, röviden: 850 · 13e · 1,2M */
const ftShort=v=>v<1000?String(Math.round(v)):v<1e6?Math.round(v/1000)+'e':String(Math.round(v/1e5)/10).replace('.',',')+'M';
function costHtml(p){const t=today(),l=costsOf(p),mk=mKey(t),yr=String(t.getFullYear()),month=l.filter(e=>e.date.slice(0,7)===mk).reduce((s,e)=>s+e.ft,0),yl=l.filter(e=>e.date.slice(0,4)===yr),year=yl.reduce((s,e)=>s+e.ft,0),multi=S.pets.length>1;
  const by=Object.keys(COST_CAT).map(k=>[k,yl.filter(e=>e.cat===k).reduce((s,e)=>s+e.ft,0)]).filter(x=>x[1]).sort((a,c)=>c[1]-a[1]);
  const pn=id=>{const q=S.pets.find(x=>x.id===id);return q?petName(q):''};
  return`${BACK}<h1>Költségek</h1><p class="sub" style="margin-top:6px">Itt vezetheted, mennyit költesz ${costAll?'az állataidra':'rá'}. Az adatokat csak te látod.</p>
  ${multi?`<div class="seg2" role="group" aria-label="Kinek a költségei"><button data-act="costAll" data-v="0" aria-pressed="${!costAll}">${esc(petName(p))}</button><button data-act="costAll" data-v="1" aria-pressed="${costAll}">Minden állatom</button></div>`:''}
  <div class="card" style="margin-top:14px" id="costSum"><div class="tv"><div><span class="when">Ebben a hónapban</span><div class="num">${ftTxt(month)}</div></div><div><span class="when">Idén összesen</span><div class="num">${ftTxt(year)}</div></div></div>${l.length?`<div class="seg2" role="group" aria-label="Grafikon nézete" id="costMode" style="margin:14px 0 0;padding:0"><button data-act="costMode" data-v="m" aria-pressed="${costMode!=='d'}">Havonta</button><button data-act="costMode" data-v="d" aria-pressed="${costMode==='d'}">Naponta</button></div>${costMode==='d'?costChartDay(l,t)+'<p class="when" style="margin:4px 0 0">Naponta, '+t.toLocaleDateString('hu-HU',{month:'long'})+'</p>':costChart(l,t)+(costChart(l,t)?'<p class="when" style="margin:4px 0 0">Havi összesítés, utolsó 12 hónap</p>':'')}`:''}</div>
  ${premOK('cost')?'<p style="margin-top:12px"><button class="btn" data-act="costNew">Kiadás rögzítése</button></p>':'<p class="sub">Új kiadást a prémium csomagban rögzíthetsz.</p>'}
  ${by.length?`<h2>Idén kategóriánként</h2><ul class="list" id="costCat">${by.map(([k,v])=>`<li style="display:block"><div class="row"><div style="flex:1">${COST_CAT[k]}</div><b>${ftTxt(v)}</b></div><div style="height:6px;border-radius:3px;background:var(--soft);margin-top:6px"><div style="height:6px;border-radius:3px;background:var(--brand);width:${Math.max(2,Math.round(v/year*100))}%"></div></div><span class="when">${Math.round(v/year*100)}%</span></li>`).join('')}</ul>`:''}
  ${l.length?`<h2>Kiadások</h2><ul class="list" id="costList">${l.slice(0,30).map(e=>`<li><div style="flex:1;min-width:0"><b>${ftTxt(e.ft)}</b><span class="when">${fmtDate(D(e.date))} · ${COST_CAT[e.cat]||COST_CAT.other}${costAll&&multi?' · '+esc(pn(e.petId)):''}${e.note?' · '+esc(e.note):''}</span></div><button class="btn text" data-act="costEdit" data-id="${e.id}">Szerkesztés</button></li>`).join('')}</ul>${l.length>30?`<p class="sub">A legutóbbi 30 kiadás látszik (összesen ${l.length}); a táblázatban mind benne van.</p>`:''}
  <p style="margin-top:12px"><button class="btn ghost" data-act="costPdfOpen">Kimutatás (PDF)</button></p><p style="margin-top:8px"><button class="btn ghost" data-act="costCsv">Letöltés táblázatként (CSV)</button></p>`:'<p class="sub" style="margin-top:14px">Még nincs rögzített kiadás.</p>'}`}
function costSheet(id){const p=pet(),e=id?S.events.find(x=>x.id===id&&x.kind==='cost'):null;if(!p||(!e&&!premOK('cost')))return;
  openSheet(`<h2>${e?'Kiadás szerkesztése':'Kiadás rögzítése'}</h2>
  <label class="f"><span>Összeg (Ft)</span><input id="coFt" inputmode="numeric" maxlength="9" placeholder="pl. 12500" value="${e?e.ft:''}"></label>
  <label class="f"><span>Kategória</span><select id="coCat">${Object.entries(COST_CAT).map(([k,n])=>`<option value="${k}"${(e?e.cat:'food')===k?' selected':''}>${n}</option>`).join('')}</select></label>
  <label class="f"><span>Dátum</span><input type="date" id="coDate" value="${e?e.date:iso(today())}" max="${iso(today())}"></label>
  <label class="f"><span>Megjegyzés (nem kötelező)</span><input id="coNote" maxlength="60" value="${esc(e?e.note:'')}" placeholder="pl. 12 kg felnőtt táp"></label>
  ${!e&&premOK('food')&&!noWeight(p)&&grp(p)!=='hal'?`<div id="coStockBox"${'food'===(e?e.cat:'food')?'':' hidden'}><label class="ck"><input type="checkbox" id="coStock" style="min-height:0"><span>Új zsákot bontottam: kövesse a készletet</span></label>
  <div id="coStockF" hidden><div class="f"><span>Kiszerelés</span><div class="row" style="gap:8px"><input id="coG" inputmode="decimal" maxlength="7" style="flex:1" placeholder="pl. 12"><select id="coU" style="width:96px"><option value="kg" selected>kg</option><option value="g">g</option></select></div></div>
  <label class="f"><span>Napi adag (gramm)</span><input id="coD" inputmode="numeric" maxlength="4" value="${(p.stock&&p.stock.d)||stockSugg(p)||''}" placeholder="pl. 250"></label>${p.stock?'<p class="sub" style="margin-top:-6px">Az előző zsák lezárul, és bekerül az előzmények közé. A kibontás napja a kiadás dátuma.</p>':'<p class="sub" style="margin-top:-6px">A kibontás napja a kiadás dátuma.</p>'}</div></div>`:''}
  <p class="err" id="coErr" role="alert" hidden></p>
  <button class="btn" data-act="costSave" data-id="${e?e.id:''}">Mentés</button>${e?`<button class="btn ghost" style="color:var(--alert)" data-act="costDel" data-id="${e.id}">Törlés</button>`:''}<button class="btn ghost" data-act="close">Mégse</button>`)}
/* okt. 28. (Csaba kérésére): költség-kimutatás PDF-ben – ugyanúgy, mint az állatorvosi összesítő (#print + böngésző-nyomtatás) */
const COST_PER=[['m','Ez a hónap'],['y','Idei év'],['12','Utolsó 12 hónap'],['0','Összes']];
function costPdfSheet(){const p=pet();if(!p)return;openSheet(`<h2>Költség-kimutatás</h2><p class="sub">A4-es kimutatás ${costAll?'minden állatodról':esc(petName(p))+' kiadásairól'}: összeg, havi grafikon, kategóriák, tételes lista. A nyomtatási ablakban PDF-ként mentheted vagy megoszthatod.</p>
  <div class="f"><span>Időszak</span>${radio('coPer',COST_PER,'y')}</div>${sheetEnd('costPdfGo','Kimutatás készítése')}`)}
function costPdfHtml(p,per){const t=today(),y=t.getFullYear(),from=per==='m'?mKey(t)+'-01':per==='y'?y+'-01-01':per==='12'?iso(new Date(y,t.getMonth()-11,1)):'',
  l=costsOf(p).filter(e=>!from||e.date>=from),sum=l.reduce((s,e)=>s+e.ft,0),multi=costAll&&S.pets.length>1,pn=id=>{const q=S.pets.find(x=>x.id===id);return q?petName(q):''};
  const by=Object.keys(COST_CAT).map(k=>[k,l.filter(e=>e.cat===k).reduce((s,e)=>s+e.ft,0)]).filter(x=>x[1]).sort((a,c)=>c[1]-a[1]);
  const n=per==='m'?0:per==='y'?t.getMonth()+1:per==='12'?12:Math.min(24,l.length?(y-+l[l.length-1].date.slice(0,4))*12+t.getMonth()-(+l[l.length-1].date.slice(5,7)-1)+1:0);
  const perTxt={m:'ez a hónap',y:'idei év',12:'utolsó 12 hónap',0:'összes rögzített kiadás'}[per]+(from?` (${fmtDate(D(from))} – ${fmtDate(t)})`:'');
  return`<div class="ph"><img src="img/paw-144.webp" alt="" width="40" height="40"><div><h1>Költség-kimutatás</h1><div class="pm">Petavira · ${multi?'minden állatom':esc(petName(p))} · készült: ${fmtDate(t)} · időszak: ${perTxt}</div></div></div>
  <h2>Összesen: ${ftTxt(sum)}</h2>${l.length?'':'<p class="pe">Ebben az időszakban nincs rögzített kiadás.</p>'}
  ${n>1&&sum?`<h3>Havonta</h3>${costChart(l,t,n)}<table><thead><tr><th>Hónap</th><th>Összeg</th></tr></thead><tbody>${[...Array(n)].map((_,i)=>new Date(y,t.getMonth()-n+1+i,1)).map(d=>[d,l.filter(e=>e.date.slice(0,7)===mKey(d)).reduce((s,e)=>s+e.ft,0)]).filter(x=>x[1]).reverse().map(([d,v])=>`<tr><td>${d.toLocaleDateString('hu-HU',{year:'numeric',month:'long'})}</td><td>${ftTxt(v)}</td></tr>`).join('')}</tbody></table>`:''}
  ${by.length?`<h2>Kategóriánként</h2><table><thead><tr><th>Kategória</th><th>Összeg</th><th>Arány</th></tr></thead><tbody>${by.map(([k,v])=>`<tr><td>${COST_CAT[k]}</td><td>${ftTxt(v)}</td><td>${Math.round(v/sum*100)}%</td></tr>`).join('')}</tbody></table>`:''}
  ${l.length?`<h2>Tételesen</h2><table><thead><tr><th>Dátum</th>${multi?'<th>Állat</th>':''}<th>Kategória</th><th>Összeg</th><th>Megjegyzés</th></tr></thead><tbody>${l.map(e=>`<tr><td>${fmtDate(D(e.date))}</td>${multi?`<td>${esc(pn(e.petId))}</td>`:''}<td>${COST_CAT[e.cat]||COST_CAT.other}</td><td>${ftTxt(e.ft)}</td><td>${esc(e.note||'')}</td></tr>`).join('')}</tbody></table>`:''}
  <p class="pf">Az adatokat a gazdi rögzítette a Petavira költségnaplójában.</p>`}
const csvCell=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return/[";\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
function costCsv(p){const l=costsOf(p),pn=id=>{const q=S.pets.find(x=>x.id===id);return q?petName(q):''};
  return'﻿'+[['Dátum','Állat','Kategória','Összeg (Ft)','Megjegyzés'],...[...l].reverse().map(e=>[e.date,pn(e.petId),COST_CAT[e.cat]||COST_CAT.other,e.ft,e.note||''])].map(r=>r.map(csvCell).join(';')).join('\r\n')}
/* ---------- Szitter- és panzióátadó lap (okt. 28.; prémium, PDF) ----------
   Csak a meglévő, forrásolt app-adatokból + a gazdi szövegéből. Mentődik állatonként (p.sitter): az egyéb tudnivalók (≤500, qClean) és az állatorvos neve (≤60, clean).
   NEM mentődik: a gazdi neve és telefonszáma, az állatorvos telefonszáma (személyes adat, csak a lapra kerül). Időszak legfeljebb 60 nap. */
const SIT_MAX=60;
const telClean=s=>String(s??'').replace(/[^0-9+()\/\- ]/g,'').replace(/\s+/g,' ').trim().slice(0,20);
function sitterSheet(){const p=pet();if(!p)return;if(!premOK('sitter'))return openSheet('<h2>Átadó lap</h2><p>Ez a Petavira prémium funkciója.</p><button class="btn ghost" data-act="close">Bezárás</button>');
  const s=p.sitter||{},t=today();
  openSheet(`<h2>Átadó lap</h2><p class="sub">A4-es lap annak, aki vigyáz az állatodra. Az etetést, a teendőket napokra bontva, a célértékeket és a sürgős teendőket az app magától beleteszi az adataidból; itt csak azt add meg, amit nem tudhat. A nyomtatási ablakban PDF-ként mentheted vagy megoszthatod.</p>
  <div class="row" style="gap:8px"><label class="f" style="flex:1"><span>Mettől?</span><input type="date" id="siFrom" value="${iso(t)}"></label><label class="f" style="flex:1"><span>Meddig?</span><input type="date" id="siTo" value="${iso(addDays(t,7))}"></label></div>
  <label class="f"><span>A te neved (nem kötelező)</span><input id="siOwn" maxlength="40" autocomplete="off"></label>
  <label class="f"><span>A te telefonszámod (nem kötelező)</span><input id="siOwnTel" inputmode="tel" maxlength="20" autocomplete="off"></label>
  <label class="f"><span>Állatorvos neve (nem kötelező)</span><input id="siVet" maxlength="60" value="${esc(s.vet||'')}"></label>
  <label class="f"><span>Állatorvos telefonszáma (nem kötelező)</span><input id="siVetTel" inputmode="tel" maxlength="20" autocomplete="off"></label>
  <label class="f"><span>Egyéb tudnivalók (nem kötelező)</span><textarea id="siNote" rows="4" maxlength="500" placeholder="pl. fél a porszívótól, este 9-kor sétál, a póráz az ajtó mellett van">${esc(s.note||'')}</textarea></label>
  <p class="sub">A tudnivalókat és az állatorvos nevét az app megjegyzi a következő alkalomra. A telefonszámokat és a neved nem menti el.</p>${sheetEnd('sitterGo','Átadó lap készítése')}`)}
function sitterTasks(p,from,to){const out=[],items=buildItems(p).filter(i=>i.pending&&!i.unknown),par=parDue(p),rems=premOK('remind')?remsOf(p):[],si=premOK('food')&&stockInfo(p);
  let wc=grp(p)==='hal'?wcNext(p):null;
  for(let d=new Date(from);d<=to;d=addDays(d,1)){const k=iso(d),l=[];
    items.filter(i=>iso(i.date)===k).forEach(i=>l.push(i.m.t));par.filter(x=>iso(x.date)===k).forEach(x=>l.push(PAR_SHORT[x.t]));
    while(wc&&iso(wc)<k)wc=addDays(wc,7*wcWeeks(p));if(wc&&iso(wc)===k)l.push('Részleges vízcsere');
    rems.filter(r=>remOnDay(r,d)).forEach(r=>l.push(r.title));
    S.events.filter(e=>e.petId===p.id&&e.kind==='own'&&e.date===k).forEach(e=>l.push(e.title));
    if(si&&iso(si.end)===k)l.push(`Várhatóan ma fogy el a ${stockWord(p)}`);
    if(l.length)out.push([d,l])}
  return out}
function sitterHtml(p,o){const st=stageOf(p),F=FOOD[gkey(p)],lw=recs(p,'w')[0],sex={him:'hím',nosteny:'nőstény'}[p.sex],meals=F&&F.meals&&st?F.meals[st]:0,s=p.stock;
  const kv=[['Név',esc(petName(p))],['Faj',esc(speciesLabel(p))],['Fajta',esc(breedLabel(p))],['Ivar',sex],['Életkor',fmtAge(p)+(p.est?' (becsült)':'')],['Utolsó súly',!noWeight(p)&&lw?wTxt(p,lw.kg):'']].filter(r=>r[1]);
  const tasks=sitterTasks(p,o.from,o.to),T=hasTerra(p)?TERRA[gkey(p)]:null,G=grp(p)==='hal'?wGoals(p):null;
  const photo=okPhoto(p.photo)?`<img src="${esc(p.photo)}" alt="" style="width:110px;height:110px;object-fit:cover;border-radius:12px;float:right;margin:0 0 8px 12px">`:'';
  return`<div class="ph"><img src="img/paw-144.webp" alt="" width="40" height="40"><div><h1>Átadó lap – ${esc(petName(p))}</h1><div class="pm">Petavira · ${fmtDate(o.from)} – ${fmtDate(o.to)} · készült: ${fmtDate(today())}</div></div></div>
  ${photo}<h2>Az állat</h2><table class="kv"><tbody>${kv.map(([k,v])=>`<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</tbody></table><div style="clear:both"></div>
  <h2>Etetés</h2>${s&&s.d?`<p>${s.name?`<b>${esc(s.name)}</b>, `:''}napi kb. <b>${s.d} g</b>${meals?`, ${meals} étkezésre osztva (alkalmanként kb. ${Math.round(s.d/meals)} g)`:''}.</p>`:meals?`<p>Naponta ${meals} étkezés.</p>`:'<p class="pe">Az etetést a gazdi az egyéb tudnivalóknál írja le.</p>'}
  ${F&&F.bad&&F.bad.length?`<h3>Tilos vagy kerülendő</h3><ul>${F.bad.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
  <h2>Teendők az időszak alatt</h2>${tasks.length?`<table><thead><tr><th>Nap</th><th>Teendő</th></tr></thead><tbody>${tasks.map(([d,l])=>`<tr><td>${fmtDate(d)}</td><td>${l.map(esc).join('<br>')}</td></tr>`).join('')}</tbody></table>`:'<p class="pe">Erre az időszakra nincs ütemezett teendő az appban.</p>'}
  ${T?`<h2>Terrárium: célértékek</h2><p>${terraFields(p).filter(f=>T[f]).map(f=>`${tLabel(p,f)}: ${tGoal(T[f])} ${TF[f][1]}`).join('; ')}.</p>`:''}
  ${G&&wFields(p).some(f=>G[f])?`<h2>Akvárium: célértékek</h2><p>${wFields(p).filter(f=>G[f]).map(f=>`${WF[f][0]}: ${wGoal(f,G[f])}${WF[f][1]?' '+WF[f][1]:''}`).join('; ')}.</p>`:''}
  <h2>Ha baj van</h2><p>Sürgős tünetnél (pl. légzési nehézség, görcs, mérgezés gyanúja, erős vérzés) azonnal fordulj állatorvoshoz vagy ügyelethez.</p>
  ${o.vet||o.vetTel?`<p><b>Állatorvos:</b> ${esc(o.vet)}${o.vet&&o.vetTel?', ':''}${esc(o.vetTel)}</p>`:''}
  ${o.note?`<h2>Egyéb tudnivalók</h2><div class="pq">${esc(o.note)}</div>`:''}
  ${o.own||o.ownTel?`<h2>A gazdi elérhetősége</h2><p>${esc(o.own)}${o.own&&o.ownTel?', ':''}${esc(o.ownTel)}</p>`:''}
  <p class="pf">Az adatokat a gazdi rögzítette. A célértékek és a tilos ételek tájékoztató jellegűek. A Petavira nem helyettesíti az állatorvosi vizsgálatot.</p>`}
/* ---------- „Elveszett” plakát (okt. 28.; INGYENES – biztonsági funkció, ÁSZF 4.1) ----------
   Mentődik állatonként: az ismertetőjegyek (p.marks, ≤200, qClean). NEM mentődik: a helyszín, a dátum, a telefonszám, a jutalom szövege.
   A chip számát az app nem tárolja: csak azt írjuk ki, ha az Életútban a mikrochip ki van pipálva. */
const lostChip=p=>S.events.some(e=>e.petId===p.id&&e.kind==='ms'&&e.key==='chip');
function lostSheet(){const p=pet();if(!p)return;
  openSheet(`<h2>Elveszett plakát</h2><p class="sub">A4-es, nyomtatható plakát ${esc(petName(p))} fotójával, letéphető telefonszámos cetlikkel. A nyomtatási ablakban PDF-ként is mentheted vagy megoszthatod.</p>
  <label class="f"><span>Mikor és hol látták utoljára?</span><input id="loWhere" maxlength="80" placeholder="pl. okt. 28. este, Szeged, Tisza Lajos krt."></label>
  <label class="f"><span>Telefonszám, amin hívhatnak</span><input id="loTel" inputmode="tel" maxlength="20" autocomplete="off"></label>
  <label class="f"><span>Ismertetőjegyek (nem kötelező)</span><textarea id="loMarks" rows="2" maxlength="200" placeholder="pl. fehér folt a mellén, piros nyakörv">${esc(p.marks||'')}</textarea></label>
  <label class="f"><span>Jutalom (nem kötelező)</span><input id="loReward" maxlength="60" placeholder="pl. Becsületes megtalálónak jutalom"></label>
  <p class="sub">Az ismertetőjegyeket az app megjegyzi. A helyszínt, a telefonszámot és a jutalmat nem menti el.</p>${sheetEnd('lostGo','Plakát készítése')}`)}
function lostHtml(p,o){const sex={him:'hím',nosteny:'nőstény'}[p.sex],img=okPhoto(p.photo)?p.photo:spImg(p.species);
  const facts=[esc(speciesLabel(p)),esc(breedLabel(p)),sex,fmtAge(p)].filter(Boolean).join(' · '),tear=[...Array(8)].map(()=>`<div class="lt"><b>${esc(petName(p))}</b><br>${esc(o.tel)}</div>`).join('');
  return`<div class="lost"><div class="lh">ELVESZETT – KERESSÜK</div>
  ${img?`<img class="li" src="${esc(img)}" alt="">`:''}
  <div class="ln">${esc(petName(p))}</div><div class="lf">${facts}</div>
  ${o.marks?`<p class="lm"><b>Ismertetőjegyek:</b> ${esc(o.marks)}</p>`:''}
  ${o.where?`<p class="lm"><b>Utoljára látták:</b> ${esc(o.where)}</p>`:''}
  ${lostChip(p)?'<p class="lm"><b>Mikrochippel rendelkezik.</b></p>':''}
  ${o.reward?`<p class="lr">${esc(o.reward)}</p>`:''}
  <div class="lc">Ha láttad, kérlek, hívj:<br><b>${esc(o.tel)}</b></div>
  <div class="ltr">${tear}</div></div>`}
/* ---------- Sétanapló (okt. 28.; prémium, csak kutya) ----------
   Adat: S.events, kind:'walk' {date, min (egész, 1–600), note? (≤40, clean)}; naponta több séta. Ajánlott percet/célt szándékosan nem írunk (forrás nélkül nem). */
const walksOf=p=>recs(p,'walk');
function walkChart(l,t){const ds=[...Array(14)].map((_,i)=>iso(addDays(t,i-13))),sum=ds.map(k=>l.filter(e=>e.date===k).reduce((s,e)=>s+e.min,0)),hi=Math.max(...sum);
  if(!hi)return'';const W=320,H=150,px=6,pb=24,pt=20,bw=(W-2*px)/14;
  return`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Séták az utolsó 14 napban, legfeljebb ${hi} perc naponta" font-size="9" fill="var(--muted)">
  ${sum.map((v,i)=>{const h=v/hi*(H-pt-pb),x=px+i*bw;return`<rect x="${(x+2).toFixed(1)}" y="${(H-pb-h).toFixed(1)}" width="${(bw-4).toFixed(1)}" height="${Math.max(h,v?1.5:0).toFixed(1)}" rx="3" fill="var(--brand)"${i===13?'':' opacity=".55"'}/><text x="${(x+bw/2).toFixed(1)}" y="${H-8}" text-anchor="middle">${+ds[i].slice(8)}.</text>${v?`<text x="${(x+bw/2).toFixed(1)}" y="${(H-pb-h-4).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="600" fill="var(--ink)">${v}</text>`:''}`}).join('')}
  <text x="${px}" y="10">perc / nap</text></svg>`}
function walkHtml(p){const t=today(),l=walksOf(p),tk=iso(t),td=l.filter(e=>e.date===tk),mon=addDays(t,-((t.getDay()+6)%7)),wk=l.filter(e=>e.date>=iso(mon)&&e.date<=tk),wsum=wk.reduce((s,e)=>s+e.min,0),days=Math.round((t-mon)/DAY)+1;
  return`${BACK}<h1>Sétanapló</h1><p class="sub" style="margin-top:6px">${esc(petName(p))} sétái. A mozgásigényről a Tartás és nevelés rész (Játék és mozgás) és az állatorvos ad eligazítást; az app nem ír elő napi célt.</p>
  <div class="card" style="margin-top:14px" id="walkSum"><div class="tv"><div><span class="when">Ma</span><div class="num">${td.reduce((s,e)=>s+e.min,0)} perc</div><span class="when">${td.length} séta</span></div><div><span class="when">Ezen a héten</span><div class="num">${wsum} perc</div><span class="when">napi átlag: ${Math.round(wsum/days)} perc</span></div></div>${walkChart(l,t)}</div>
  ${premOK('walk')?`<p style="margin-top:12px"><button class="btn" data-act="walkNew">Séta most</button></p>`:'<p class="sub">Új sétát a prémium csomagban rögzíthetsz.</p>'}
  ${l.length?`<h2>Séták</h2><ul class="list" id="walkList">${l.slice(0,30).map(e=>`<li><div style="flex:1;min-width:0"><b>${e.min} perc</b><span class="when">${fmtDate(D(e.date))}${e.note?' · '+esc(e.note):''}</span></div><button class="btn text" data-act="walkEdit" data-id="${e.id}">Szerkesztés</button></li>`).join('')}</ul>`:'<p class="sub" style="margin-top:14px">Még nincs rögzített séta.</p>'}`}
function walkSheet(id){const p=pet(),e=id?S.events.find(x=>x.id===id&&x.kind==='walk'):null;if(!p||(!e&&!premOK('walk')))return;
  openSheet(`<h2>${e?'Séta szerkesztése':'Séta'}</h2>
  <div class="chips" id="walkQ">${WALK_Q.map(n=>`<button type="button" class="chip" data-act="walkQ" data-n="${n}">${n} perc</button>`).join('')}</div>
  <label class="f"><span>Hány percet sétáltatok?</span><input id="wkMin" inputmode="numeric" maxlength="3" value="${e?e.min:''}" placeholder="pl. 30"></label>
  <label class="f"><span>Mikor?</span><input type="date" id="wkDate" value="${e?e.date:iso(today())}" max="${iso(today())}"></label>
  <label class="f"><span>Megjegyzés (nem kötelező)</span><input id="wkNote" maxlength="40" value="${esc(e?e.note:'')}" placeholder="pl. futás a parkban"></label>
  <p class="err" id="wkErr" role="alert" hidden></p><button class="btn" data-act="walkSave" data-id="${e?e.id:''}">Mentés</button>${e?`<button class="btn ghost" style="color:var(--alert)" data-act="walkDel" data-id="${e.id}">Törlés</button>`:''}<button class="btn ghost" data-act="close">Mégse</button>`)}
/* ---------- Évfordulók (okt. 28.; ingyenes) ----------
   Születésnap: csak valódi (nem becsült) születési dátumnál. „Mióta van veled”: a profil p.home mezőjéből („Mikor került hozzád?”).
   Febr. 29. nem szökőévben febr. 28-án. Halaknál (állomány) nincs. A Főoldal kártyája aznap „Köszönöm” gombbal elrejthető (S.settings.annivSeen). */
const annivDay=(src,y)=>{const d=D(src),m=d.getMonth(),dd=d.getDate();return m===1&&dd===29&&new Date(y,1,29).getMonth()!==1?new Date(y,1,28):new Date(y,m,dd)};
function annivFor(p,day=today()){if(grp(p)==='hal')return[];const out=[],y=day.getFullYear(),k=iso(day),n=petName(p);
  if(!p.est&&DATE_OK.test(String(p.birth))){const age=y-D(p.birth).getFullYear();if(age>0&&iso(annivDay(p.birth,y))===k)out.push({k:'b',t:`Ma ${age} éves ${n}! Boldog születésnapot!`})}
  if(DATE_OK.test(String(p.home))){const yrs=y-D(p.home).getFullYear();if(yrs>0&&iso(annivDay(p.home,y))===k)out.push({k:'h',t:`Ma ${yrs} éve van veled ${n}.`})}
  return out}
function annivHtml(p){const l=annivFor(p),seen=S.settings.annivSeen||{};const v=l.filter(a=>seen[p.id+':'+a.k]!==iso(today()));
  return v.length?`<div class="banner" id="anniv"><div style="flex:1">${v.map(a=>`<b>${esc(a.t)}</b>`).join('<br>')}</div><button class="btn small" data-act="annivOk">Köszönöm</button></div>`:''}
/* chat */
let chatBusy=null,chatCtl=null,streamText='',chatNote='',sampleP=null,chatSheet=false,chatTopic='';
const chatLog=p=>S.chat[p.id]||[];
function chatLogHtml(p){
  const log=chatLog(p),st=stageOf(p);
  if(!log.length&&chatBusy!==p.id){
    const q=chatSheet&&TOPIC_Q[chatTopic]?[...TOPIC_Q[chatTopic]]:[`Mire figyeljek most${st?' '+stHU(p,st).toLowerCase()+' korban':''}?`,...({hal:['Milyen vízértékekre figyeljek?','Mivel és milyen gyakran etessem?'],hullo:['Milyen hőmérséklet és páratartalom kell neki?','Mivel és milyen gyakran etessem?'],keteltu:['Milyen hőmérséklet és páratartalom kell neki?','Mivel és milyen gyakran etessem?'],gerinctelen:['Milyen hőmérséklet és páratartalom kell neki?','Mivel és milyen gyakran etessem?']}[grp(p)]||['Mit ne adjak neki enni?','Mennyi mozgásra és játékra van szüksége?'])];
    if(p.species==='kutya'&&st==='kolyok')q.push('Hogyan szoktassam szobatisztaságra?');
    if(!aiGate()&&!aiAgreed())return consentCard(p)+(chatNote?`<div class="msg e">${esc(chatNote)}</div>`:'')+`<small class="disc">${DISC}</small>`;
    if(aiGate())return`<p class="sub">A Tanácsadó ${esc(petName(p))} profilja alapján válaszol a kérdéseidre. A használatához lépj be a fiókodba.</p><p><button class="btn" data-act="auOpen" data-m="in">Belépés</button></p><p><button class="btn ghost" data-act="auOpen" data-m="up">Regisztráció</button></p><small class="disc">${DISC}</small>`;
    return`<p class="sub">Kérdezz bármit ${esc(petName(p))} táplálásáról, egészségéről, tartásáról vagy neveléséről. A válasz a profiljához és az életszakaszához igazodik.</p>
    <div class="sugs">${q.map(x=>`<button data-act="chatSug">${esc(x)}</button>`).join('')}</div>${chatNote?`<div class="msg e">${esc(chatNote)}</div>`:''}<small class="disc">${DISC}</small><p class="sub" style="margin-top:8px"><button class="btn ghost small" data-act="fbGo">Van észrevételed? Írd meg</button></p>`}
  return(!aiGate()&&!aiAgreed()?consentCard(p):'')+log.map(m=>m.r==='u'?`<div class="msg u">${esc(m.t)}</div>`:m.r==='n'?`<div class="msg e">${esc(m.t)}</div>`:`<div class="msg a"><div class="bubble">${esc(m.t)}</div>${m.cut?'<small class="disc">A válasz félbeszakadt.</small>':''}${skipHtml(m.skip)}<small class="disc">${DISC}</small>${repHtml('c:'+m.ts,m)}</div>`).join('')
   +(chatBusy===p.id?`<div class="msg a"><div class="bubble" id="pending">${esc(streamText)||'Gondolkodom…'}</div></div>`:'')+(chatNote?`<div class="msg e">${esc(chatNote)}</div>`:'')}
function vChat(p){const st=stageOf(p);return`<div class="chat-head"><div style="min-width:0"><h1>Tanácsadó</h1><p class="aimark">Mesterséges intelligencia válaszol, nem állatorvos</p><p class="sub" style="margin:2px 0 0">${esc(petName(p))}, ${fmtAge(p)}${st?', '+stHU(p,st).toLowerCase():''}</p></div>
  ${chatLog(p).length&&!chatBusy?'<button class="btn ghost small" data-act="chatClear">Törlés</button>':''}</div>
  <div id="msgs" aria-live="polite">${chatLogHtml(p)}</div>
  ${planLapsed()?lapseHtml():`<div class="composer">${aiLeftHtml()}<p class="pwarn">Ne írj személyes adatot: nevet, címet, telefonszámot, és se a saját, se más ember egészségéről.</p><textarea id="chatIn" rows="1" maxlength="500" placeholder="Írd ide a kérdésed…" aria-label="Kérdés"></textarea>
  <button class="send" data-act="${chatBusy?'chatStop':'chatSend'}" aria-label="${chatBusy?'Leállítás':'Küldés'}">${chatBusy?'■':'↑'}</button></div>`}`}
const composer=()=>planLapsed()?lapseHtml():`<div class="composer">${aiLeftHtml()}<p class="pwarn">Ne írj személyes adatot: nevet, címet, telefonszámot, és se a saját, se más ember egészségéről.</p><textarea id="chatIn" rows="1" maxlength="500" placeholder="Írd ide a kérdésed…" aria-label="Kérdés"></textarea>
  <button class="send" data-act="${chatBusy?'chatStop':'chatSend'}" aria-label="${chatBusy?'Leállítás':'Küldés'}">${chatBusy?'■':'↑'}</button></div>`;
function drawChatSheet(clear){
  const p=pet(),old=$('#chatIn'),draft=old&&!clear?old.value:'',s=$('#sheet'),had=!!s.querySelector('.chatsheet');
  s.innerHTML=`<div class="sheet chatsheet" role="dialog" aria-modal="true" aria-label="Tanácsadó"${had?' style="animation:none"':''}><div class="chat-head"><div style="min-width:0"><h2 style="margin:0">Tanácsadó</h2><p class="aimark">Mesterséges intelligencia válaszol, nem állatorvos</p><p class="sub" style="margin:2px 0 0">${TOPIC_HU[chatTopic]||'Általános'} téma, ${esc(petName(p))}</p></div><button class="btn ghost small" data-act="close">Bezárás</button></div>
  <div id="msgs" aria-live="polite">${chatLogHtml(p)}</div>${composer()}</div>`;
  s.hidden=false;navSync();if($('#chatIn'))$('#chatIn').value=draft;scrollChat();planGet()}
function redrawChat(clear){if(chatSheet)drawChatSheet(clear);else if(tab==='ai')render({clearDraft:clear})}
function vMore(){
  const cur=pet(),th=S.settings.theme;
  const store=!cloud.uid?'Az adataid csak ezen az eszközön tárolódnak. Ha törlöd az appot vagy a böngésző adatait, elvesznek.'
    :{sync:'Szinkronizálás a fiókoddal…',cloud:'Az adataid a fiókodhoz mentve, így a többi eszközödön is megjelennek.',error:`A fiókba mentés most nem sikerült. Az eszközön megvannak az adatok, kapcsolat esetén újra megpróbálom.${cloud.err?` (hibakód: ${esc(cloud.err)})`:''}`}[cloud.state]||'Mentés ellenőrzése…';
  return`<h1>Beállítások</h1><h2>Állataim</h2>${S.pets.length?'<p><button class="btn text" data-act="tab" data-tab="pets">Állataim oldal ›</button></p>':''}
  ${S.pets.length?`<ul class="list">${S.pets.map(p=>{const st=stageOf(p);return`<li>${ava(p)}<button class="grow" data-act="petUse" data-id="${p.id}"><b>${esc(petName(p))}</b>${cur&&cur.id===p.id?' ✓':''}<span class="when">${fmtAge(p)}${st?', '+stHU(p,st).toLowerCase():''}</span></button><button class="btn ghost small" data-act="petEdit" data-id="${p.id}">Szerkesztés</button></li>`}).join('')}</ul>`:'<p class="sub">Még nincs felvett állat.</p>'}
  <p style="margin-top:10px"><button class="btn" data-act="petNew">Új állat felvétele</button></p><p><button class="btn ghost" data-act="tab" data-tab="nopet">${S.pets.length?'Újabb állatot keresek':'Még nincs állatom'}</button></p>
  <h2>Fiók</h2>${accountHtml()}
  <h2>Értesítések</h2>${pushHtml()}
  <details class="more" id="setMore"><summary>Továbbiak: megjelenés${installedApp()?'':', telepítés'}</summary><h2>Megjelenés</h2><div class="chips">${[['auto','Rendszer szerint'],['light','Világos'],['dark','Sötét']].map(([v,n])=>`<label><input type="radio" name="theme" value="${v}"${th===v?' checked':''}><span>${n}</span></label>`).join('')}</div>
  ${installedApp()?'':`<h2>Telepítés</h2>${installHtml()}`}</details>
  <h2 id="fbH">Visszajelzés</h2>${fbHtml()}
  <h2>Adatvédelem</h2><p class="sub">Mit tárol a Petavira, hol, meddig, és milyen jogaid vannak.</p><button class="btn ghost" data-act="tab" data-tab="privacy">Adatkezelési tájékoztató</button>${ASZF_ON?'<button class="btn ghost" style="margin-top:10px" data-act="aszfOpen">Felhasználási feltételek (ÁSZF)</button>':''}<button class="btn ghost" style="margin-top:10px" data-act="exportData">Adataim letöltése</button><p class="sub weblnk" style="margin-top:10px">Weben is: <a href="adatvedelem.html" target="_blank" rel="noopener">adatkezelési tájékoztató</a> · <a href="fioktorles.html" target="_blank" rel="noopener">fióktörlés</a></p>
  <h2>Impresszum</h2><div class="card imp"><p><b>Üzemeltető:</b> ${PRIV.name} (magánszemély)</p><p><b>Kapcsolat:</b> <a href="mailto:${PRIV.mail}">${PRIV.mail}</a></p><p><b>Tárhely:</b> Cloudflare, Inc. (USA); adatbázis és fiókkezelés: Supabase Pte. Ltd. (EU, Írország)</p><p><b>Adatvédelmi felügyelet:</b> Nemzeti Adatvédelmi és Információszabadság Hatóság (NAIH)</p></div>
  <h2>Adatok</h2><p class="sub">${store}</p>${badHtml()}<button class="btn danger" data-act="wipeAsk">Adatok törlése</button>
  <p class="note">A mérföldkövek és a szakaszhatárok tájékoztató jellegűek. Kutyánál a veszettség elleni oltást a 164/2008. (XII. 20.) FVM rendelet, a mikrochipet a 41/2010. (II. 26.) Korm. rendelet írja elő. ${DISC}</p>`}
function accountHtml(){
  if(cloud.state==='off')return`<p class="sub">${cloud.err==='lib'?'A fiókkezelést most nem sikerült betölteni. Ellenőrizd az internetkapcsolatot, majd nyisd meg újra az appot.':'A fiók ebben a változatban nincs beállítva.'}</p>`;
  if(cloud.state==='pending')return'<p class="sub">Fiók ellenőrzése…</p>';
  if(!cloud.uid)return`<p class="sub">Ha fiókot nyitsz, az adataidról biztonsági mentés készül, és a többi eszközödön is megjelennek. Fiók nélkül is használhatod az appot.</p><button class="btn" data-act="auOpen" data-m="in">Belépés</button><button class="btn ghost" style="margin-top:10px" data-act="auOpen" data-m="up">Regisztráció</button>`;
  return`<p class="sub">Belépve: <b>${esc(cloud.email)}</b></p><button class="btn ghost" data-act="outAsk">Kilépés</button><button class="btn text" style="margin-top:6px;color:var(--alert)" data-act="delAsk">Fiók törlése</button>`}
/* ---------- adatvédelem: tájékoztató, adatletöltés, fióktörlés (GDPR-kör, 2026. október) ----------
   A szolgáltatókról szóló állítások forrásai a tájékoztató végén; a linkek letöltéssel ellenőrizve (2026. 10. 12.). */
const PRIV={name:'Molnár Csaba',mail:'petavira@csabastudio.com',date:'2026. november 4.'};
/* dec. 1. (v78): visszajelzés – a Google Play app-oldala (a zárt teszt alatt az értékelés csak a fejlesztőnek látszik) és e-mail.
   Csak rögzített címek; a tárgyba csak az app verziója kerül (a betöltött app.js ?v= paraméteréből), személyes adat nem. */
const FB_PLAY='https://play.google.com/store/apps/details?id=com.csabastudio.petavira';
const appVer=()=>{try{const m=/[?&]v=(petlife-v\d{1,4})\b/.exec((document.querySelector('script[src*="app.js?v="]')||{}).src||'');return m?m[1]:''}catch(e){return''}};
const fbMail=()=>'mailto:'+PRIV.mail+'?subject='+encodeURIComponent('Petavira visszajelzés'+(appVer()?' ('+appVer()+')':''));
const fbHtml=()=>`<div class="card fb"><p class="sub" style="margin-top:0">Hibát találtál, vagy van egy ötleted? Írd meg, minden visszajelzést elolvasok.</p>
  <p><a class="btn" href="${FB_PLAY}" target="_blank" rel="noopener noreferrer">Visszajelzés a Google Playen</a></p>
  <p class="sub">A Play-oldalon görgess le az aljára, ott írhatsz visszajelzést. A zárt teszt alatt csak a fejlesztő látja.</p>
  <p style="margin-bottom:0"><a class="btn ghost" href="${esc(fbMail())}">Írj e-mailt</a></p></div>`;
const xa=(u,t)=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`;
/* JOGI NYILATKOZATOK (nov. 4., jogászi javaslat): a 18+ nyilatkozat, az ÁSZF elfogadása és a Tanácsadó hozzájárulása
   külön elem; az adatkezelési tájékoztató link (megismerése nem kötelező jelölőnégyzet). Egyik sincs előre bejelölve. */
const ASZF_ON=false;/* a végleges, jogász által jóváhagyott ÁSZF-szöveggel kapcsoljuk be (aszf.html + ez) */
const ASZF_V=1,ASZF_URL='aszf.html';
function ageHtml(id,cls=''){return`<label class="ck"><input type="checkbox"${id?` id="${id}"`:''}${cls?` class="${cls}"`:''}><span>Elmúltam 18 éves.</span></label>`}
function aszfHtml(id,cls=''){return`<label class="ck"><input type="checkbox"${id?` id="${id}"`:''}${cls?` class="${cls}"`:''}><span>Elolvastam és elfogadom a <button type="button" class="lnk" data-act="aszfOpen">Felhasználási feltételeket (ÁSZF)</button>.</span></label>`}
const privLinkHtml=act=>`<p class="hint">Az adataid kezeléséről: <button type="button" class="lnk" data-act="${act}">adatkezelési tájékoztató</button></p>`;
const aszfNeed=()=>ASZF_ON&&!!cloud.uid&&(S.settings.aszfV|0)<ASZF_V;
const aszfAccept=()=>{S.settings.aszfV=ASZF_V;S.settings.aszfAt=new Date().toISOString()};
/* hozzájárulás időpontja: régen csak dátum (ÉÉÉÉ-HH-NN), nov. 4-től pontos időpont (ISO) */
const fmtWhen=v=>{const t=String(v||'');if(DATE_OK.test(t))return t;const d=new Date(t);return isNaN(d)?'':d.toLocaleString('hu-HU',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})};
function privHtml(){return`<div class="priv">
<p class="sub">Hatályos: ${PRIV.date}</p>
<h3>Ki kezeli az adataidat?</h3>
<p>${PRIV.name} (magánszemély), a Petavira fejlesztője. Kapcsolat: <a href="mailto:${PRIV.mail}">${PRIV.mail}</a></p>
<h3>Fiók nélkül</h3>
<p>Minden, amit felveszel (állatok, fotók, események, naplók, beszélgetések), csak ezen az eszközön, a böngésző tárhelyén marad. Ezekhez mi nem férünk hozzá. A Beállításokban bármikor törölheted őket.</p>
<h3>Fiókkal</h3>
<ul><li><b>Mit:</b> az e-mail-címed, a jelszavad (mi nem látjuk), és az adataid másolata (állatok, fotók, események, beszélgetések), valamint a beállításaid: a megadott település, a téma, a kiválasztott állat, az értesítéstípusok és a Tanácsadóhoz adott hozzájárulásod.</li>
<li><b>Miért:</b> hogy belépés után minden eszközödön megjelenjenek, és legyen biztonsági mentésed. Jogalap: a szolgáltatás nyújtása (szerződés teljesítése, GDPR 6. cikk (1) b).</li>
<li><b>Meddig:</b> amíg a fiókodat nem törlöd. Ha a regisztrációt nem erősíted meg, 7 nap után automatikusan töröljük. A biztonsági mentésekben a törlés után legfeljebb 30 napig megmaradnak, titkosítva.</li>
<li><b>Biztonsági mentés:</b> naponta titkosított mentés készül a fiókokhoz mentett adatokról és a fiókok listájáról (e-mail-cím, a regisztráció, a megerősítés és az utolsó belépés ideje; jelszó nélkül). A mentést titkosítva a GitHub tárhelyén őrizzük 30 napig, utána magától törlődik. Visszafejteni csak a fejlesztő tudja, a GitHub nem. Célja, hogy hiba vagy támadás esetén ne vesszenek el az adataid. Jogalap: jogos érdek (adatbiztonság, 6. cikk (1) f).</li>
<li><b>Visszaélés elleni védelem a regisztrációnál:</b> eldobható (ideiglenes) e-mail-címmel nem lehet regisztrálni, és egy postafiókhoz egy fiók tartozhat. Ehhez az e-mail-címed normalizált (kisbetűs, a „+” utáni rész és Gmailnél a pontok nélküli) változatának lenyomata (SHA-256) és a fiók első létrehozásának ideje; magát a címet ebben nem tároljuk. Ha törlöd a fiókodat, a lenyomat 12 hónapig megmarad, hogy újraregisztrációkor az ingyenes keret ne induljon újra. Meg nem erősített regisztrációnál a lenyomat a fiókkal együtt, 7 nap után törlődik. Jogalap: jogos érdek (a szolgáltatás és a költségek védelme).</li>
<li><b>Levelek:</b> csak a regisztráció megerősítéséhez, az új jelszóhoz és az e-mail-cím cseréjéhez küldünk levelet. Hírlevelet nem küldünk. A levélküldő (Resend) a levelet és a küldési naplót 30 napig őrzi, utána törli.</li></ul>
<h3>Tanácsadó (mesterséges intelligencia)</h3>
<ul><li><b>Mit:</b> a kérdésed, az előző néhány üzenet és az állat adatai (név, faj, fajta, kor, ivar, súly, rögzített mérföldkövek, kezelések, naplóbejegyzések rövidített szövege), valamint az app útmutatójának részlete. Az e-mail-címet, a telefonszámot, a linket és a bank- vagy kártyaszámot az app és a szerver is kitakarja, mielőtt továbbküldené. Ne írj be nevet, címet vagy egészségügyi adatot (a sajátodat vagy más emberét).</li>
<li><b>Miért:</b> hogy az állatodra szabott választ kapj. Jogalap: a hozzájárulásod (6. cikk (1) a), amit bármikor visszavonhatsz ezen az oldalon.</li>
<li><b>Hová:</b> a Petavira szerverén át az OpenAI-hoz. Az OpenAI ezeket nem használja modelltanításra, és visszaélések kiszűrése miatt legfeljebb 30 napig őrzi meg.</li>
<li><b>Visszaélés elleni védelem:</b> a fiókodhoz számoljuk a napi kérdések számát (60 napig őrizzük), és ha többször tiltott kérést küldesz, néhány percre letiltjuk a Tanácsadót. Jogalap: jogos érdek (a szolgáltatás és a költségek védelme).</li>
<li><b>Válasz jelentése:</b> ha egy választ jelentesz, a válasz szövegét (személyes adatot kitakarva), az okot, a feladat nevét és az állat faját 90 napig őrizzük, hogy javíthassuk a Tanácsadót. A fiókodat, a kérdésedet és az állatod nevét nem tároljuk hozzá. Jogalap: jogos érdek.</li></ul>
<h3>Értesítések</h3>
<p>Ha bekapcsolod (a hozzájárulásoddal), a fiókodhoz elmentjük az eszközöd értesítési címét (ezt a böngésző vagy a telefon push-szolgáltatója adja: Google, Apple vagy Mozilla) és azokat a napokat, amikor értesítést kapsz. Az értesítés szövegét nem tároljuk és nem küldjük el: az eszközöd állítja össze. A push-szolgáltató csak egy tartalom nélküli jelzést kézbesít. Kikapcsoláskor, kilépéskor és a fiók törlésekor töröljük.</p>
<h3>Technikai adatok</h3>
<p>Amikor megnyitod az appot, az IP-címed és a kérés technikai adatai a tárhelyszolgáltatóhoz (Cloudflare) kerülnek. A belépési, regisztrációs, jelszó-visszaállító és fióktörlő űrlapon a Cloudflare Turnstile robotszűrője is betöltődik, amely az ellenőrzéshez a böngésző és a kapcsolat technikai adatait vizsgálja. A robotszűrésnél a Cloudflare adatfeldolgozó; a jelzéseket a robotfelismerés fejlesztésére saját adatkezelőként is felhasználja. Jogalap: jogos érdek (működés, biztonság). A szerver (Supabase) naplói 1 napig maradnak meg. Hirdetést, követő sütit és látogatottságmérést nem használunk.</p>
<h3>Sütik és helyi tárolás</h3>
<p>Sütit nem használunk (a robotszűrő sem tesz le). A böngésződben csak a működéshez szükséges adatokat tároljuk: az app adatait (amíg nem törlöd), a belépést (kilépésig), a Tanácsadó napi keretét és az értesítések tervét, a 18 éves kor megerősítését, valamint az app fájljait az offline használathoz (a következő frissítésig).</p>
<p>Ha az appból külső oldalt nyitsz meg (térkép, webshop, forrás), ott annak az oldalnak a szabályai érvényesek.</p>
<h3>Szolgáltatók, akik az adatokat nekünk kezelik</h3>
<ul><li><b>Supabase</b> (fiók, mentés, szerver): az adatbázis az EU-ban, Írországban van, a naplók EU-s adatközpontban. ${xa('https://supabase.com/privacy','Adatvédelem')}</li>
<li><b>OpenAI</b> (Tanácsadó): USA. ${xa('https://developers.openai.com/api/docs/guides/your-data','Adatkezelés az API-ban')}</li>
<li><b>Resend</b> (e-mail-küldés): a levelek az EU-ból mennek ki, a küldési naplók az USA-ban tárolódnak. ${xa('https://resend.com/legal/privacy-policy','Adatvédelem')}</li>
<li><b>GitHub</b> (a titkosított biztonsági mentések tárhelye): USA; a GitHub az EU–USA adatvédelmi keretrendszer (DPF) szerint kezeli az adatokat. ${xa('https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement','Adatvédelem')}</li>
<li><b>Google</b> (Gmail): a ${PRIV.mail} címre írt levelek fogadása.</li>
<li><b>Cloudflare</b> (tárhely; a ${PRIV.mail} címre írt levelek továbbítása; robotszűrés a belépésnél, a regisztrációnál, a jelszó-visszaállításnál és a fióktörlésnél: Turnstile): ${xa('https://www.cloudflare.com/privacypolicy/','Adatvédelem')}</li></ul>
<h3>Korhatár</h3>
<p>A Petavira 18 éves kortól használható, nem gyerekeknek készült. Ezt az első indításkor egyszer megerősíted (a megerősítés csak az eszközödön marad), a regisztrációnál és a Tanácsadó első használatakor pedig újra.</p>
<h3>A jogaid</h3>
<ul><li>Tájékoztatást kérhetsz arról, milyen adatot kezelünk rólad, és kérheted a helyesbítését.</li>
<li>Letöltheted az adataidat: Beállítások → Adataim letöltése.</li>
<li>Törölheted őket: Beállítások → Adatok törlése, illetve fiókkal Fiók törlése (a fiókot és minden hozzá mentett adatot töröl).</li>
<li>Visszavonhatod a Tanácsadóhoz adott hozzájárulást, és tiltakozhatsz az adatkezelés ellen, vagy kérheted a korlátozását.</li>
<li>A kérelmedre egy hónapon belül válaszolunk. Kérdéssel, kéréssel írj: <a href="mailto:${PRIV.mail}">${PRIV.mail}</a>; a levelezést az ügy lezárása után legfeljebb 1 évig őrizzük.</li>
<li>A teljes tájékoztató weben: <a href="adatvedelem.html" target="_blank" rel="noopener">adatvedelem.html</a>; a fióktörlés módja: <a href="fioktorles.html" target="_blank" rel="noopener">fioktorles.html</a>.</li></ul>
<h3>Panasz</h3>
<p>Ha úgy érzed, megsértettük a jogaidat, a Nemzeti Adatvédelmi és Információszabadság Hatósághoz (NAIH) fordulhatsz: 1055 Budapest, Falk Miksa utca 9–11.; postacím: 1363 Budapest, Pf.: 9.; telefon: +36 (1) 391 1400; e-mail: ugyfelszolgalat@naih.hu. ${xa('https://www.naih.hu/ugyfelszolgalat-kapcsolat','NAIH ügyfélszolgálat')}</p>
</div>`}
let privBack=null;
function privSheet(back){privBack=back||null;openSheet(`<h2>Adatkezelési tájékoztató</h2>${privHtml()}<button class="btn" data-act="privBack">${back?'Vissza':'Bezárás'}</button>`)}
function vPrivacy(){
  const ok=aiAgreed();
  return`<button class="btn text back" data-act="tab" data-tab="more">‹ Beállítások</button><h1>Adatkezelési tájékoztató</h1>
  <div class="card" style="margin-top:12px"><b>A te adataid</b>
  <p class="sub" style="margin:6px 0 12px">Tanácsadó: ${ok?`hozzájárultál (${esc(fmtWhen(S.settings.aiConsent))}).`:'nem adtál hozzájárulást.'}</p>
  <button class="btn ghost" data-act="exportData">Adataim letöltése</button>
  ${ok?'<button class="btn ghost" style="margin-top:10px" data-act="aiRevoke">Hozzájárulás visszavonása</button>':''}</div>
  ${privHtml().replace(/<(\/?)h3>/g,'<$1h2>')}`}
/* adathordozhatóság: minden adat egy JSON-fájlban (a fotók is, ahogy az eszközön vannak) */
function exportData(){
  const out={app:'Petavira',format:1,exportedAt:new Date().toISOString(),account:cloud.uid?cloud.email:null,pets:S.pets,events:S.events,chat:S.chat,ai:S.ai,settings:S.settings};
  try{const url=URL.createObjectURL(new Blob([JSON.stringify(out,null,2)],{type:'application/json'})),a=document.createElement('a');
    a.href=url;a.download=`petavira-adatok-${iso(today())}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);toast('Az adataid letöltése elindult')}
  catch(e){toast('A letöltés most nem sikerült.')}}
/* fióktörlés: jelszó újra + „TÖRLÉS” szó, utána a szerveroldali account-delete függvény töröl mindent */
const DEL_URL=SB_URL.replace(/\/$/,'')+'/functions/v1/account-delete';
let delBusy=false;
function delSheet(){delBusy=false;openSheet(`<form id="auForm" novalidate><h2>Fiók törlése</h2>
  <p>Véglegesen törlöd a fiókodat (${esc(cloud.email)}) és minden hozzá mentett adatot: állatok, fotók, események, beszélgetések, a Tanácsadó használati adatai. Erről az eszközről is törlődnek. Ezt nem lehet visszavonni.</p>
  <p class="sub">Ha meg szeretnéd tartani őket, előbb töltsd le: Beállítások → Adataim letöltése.</p>
  ${pwField('delPw','Jelszó','current-password')}
  <label class="f"><span>Írd be: TÖRLÉS</span><input id="delTxt" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="10"></label>
  ${capBox}<p class="err" id="delErr" role="alert" hidden></p>
  <button class="btn danger" id="delBtn" data-act="delGo">Fiók végleges törlése</button><button type="button" class="btn ghost" data-act="close">Mégse</button></form>`);capMount()}
async function delGo(){
  if(delBusy||!cloud.sb||!cloud.uid)return;
  const pw=$('#delPw').value,tx=$('#delTxt').value.trim().toUpperCase();
  if(!pw)return showErr('#delErr','Írd be a jelszavad.');
  if(tx!=='TÖRLÉS')return showErr('#delErr','A megerősítéshez írd be: TÖRLÉS');
  if(navigator.onLine===false)return showErr('#delErr','Nincs internetkapcsolat. A törléshez kapcsolat kell.');
  delBusy=true;$('#delErr').hidden=true;const b=$('#delBtn');b.disabled=true;b.textContent='Törlés…';
  const fail=m=>{delBusy=false;const x=$('#delBtn');if(x){x.disabled=false;x.textContent='Fiók végleges törlése';showErr('#delErr',m)}};
  const ct=await capToken();if(!ct)return fail(capMsg());
  /* F kör (nov. 5., SZ6): a jelszót a SZERVER ellenőrzi (a robotszűrő-jeggyel együtt); a kérés a mostani belépési jeggyel megy.
     A jelszó csak ebben a kérésben utazik (HTTPS), nem tároljuk és nem naplózzuk. A jegy egyszer használható: utána új ellenőrzés. */
  let tok='';try{const r=await cloud.sb.auth.getSession();tok=(r.data&&r.data.session&&r.data.session.access_token)||''}catch(e){}
  if(!tok){capReset();return fail('A belépésed lejárt. Lépj ki és be, majd próbáld újra.')}
  clearTimeout(cloud.timer);for(let i=0;i<40&&cloud.busy;i++)await sleep(100);
  let res;try{res=await fetch(DEL_URL,{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tok},body:JSON.stringify({confirm:'TÖRLÉS',password:pw,captcha:ct})})}catch(e){res=null}
  capReset();
  if(!res||!res.ok){let c='';try{c=String(((await res.json())||{}).code||'')}catch(e){}
    const M={password:'Hibás jelszó.',captcha:auErr({code:'captcha_failed'}),rate:auErr({status:429}),session_expired:'A belépésed lejárt. Lépj ki és be, majd próbáld újra.',login:'A belépésed lejárt. Lépj ki és be, majd próbáld újra.'};
    if(M[c]){if(c==='password'){const p=$('#delPw');if(p){p.value='';p.focus()}}return fail(M[c])}
    return fail(`A törlés most nem sikerült. Próbáld újra később.${c?` (hibakód: ${c.slice(0,30)})`:res?` (hibakód: ${res.status})`:''}`)}   /* showErr textContent-tel ír: nem kell esc */
  /* a szerveren minden törölve: helyben is takarítunk, és nem töltünk fel semmit */
  cloud.dirty.clear();cloud.ok=false;cloud.deleted=true;cloud.leaving=true;if(pushLocal().on)await pushOff(true);
  try{await cloud.sb.auth.signOut({scope:'local'})}catch(e){}
  if(cloud.uid){onAuth('SIGNED_OUT',null)}}
/* ---------- értesítések (push), 2026. október ----------
   Naponta legfeljebb egy értesítés 19 órakor: esedékes teendő, szakaszváltás előtti nap, napi tipp.
   Adatvédelem: a szöveget az app itt állítja össze a következő 14 napra, és csak az eszközön tárolja (Cache Storage);
   a szerverre csak a feliratkozás címe és a napok dátuma megy. A push tartalom nélküli, a service worker olvassa ki a szöveget. */
const PUSH_URL=SB_URL.replace(/\/$/,'')+'/functions/v1/push',PUSH_CACHE='petvia-push',PUSH_PLAN='push-plan.json',PUSH_LS='petvia.push',PUSH_DAYS=14;
const pushOK=()=>'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
const pushLocal=()=>{try{return JSON.parse(localStorage.getItem(PUSH_LS)||'{}')||{}}catch(e){return{}}};
const pushLocalSet=o=>{try{if(o)localStorage.setItem(PUSH_LS,JSON.stringify(o));else localStorage.removeItem(PUSH_LS)}catch(e){}};
const pushT=k=>((S.settings.pushT||{})[k])!==false;
let pushBusy=false;
/* a következő napok értesítései: {"2026-10-13":{t:"cím",b:"szöveg"}} */
function pushPlan(from=today()){
  const out={},sameDay=(a,b)=>a&&iso(a)===iso(b),multi=S.pets.length>1;
  const per=S.pets.map(p=>({p,items:buildItems(p),par:parDue(p),wc:wcDue(p)}));
  for(let d=1;d<=PUSH_DAYS;d++){
    const day=new Date(from.getFullYear(),from.getMonth(),from.getDate()+d-1),next=new Date(day.getFullYear(),day.getMonth(),day.getDate()+1),key=iso(day);
    const due=[],stage=[],tips=[],anv=[];
    for(const{p,items,par,wc}of per){
      const n=petName(p),pre=multi?n+': ':'';
      if(pushT('due')){
        items.filter(i=>i.pending&&!i.unknown&&sameDay(i.date,day)).forEach(i=>due.push(pre+i.m.t));
        par.filter(x=>sameDay(x.date,day)).forEach(x=>due.push(pre+PAR_SHORT[x.t]));
        if(wc&&sameDay(wc,day))due.push(pre+'Részleges vízcsere');
        if(premOK('remind'))remsOf(p).filter(r=>remOnDay(r,day)).forEach(r=>due.push(pre+String(r.title||'').slice(0,40)));
        {const si=premOK('food')&&stockInfo(p,day);if(si&&(iso(si.warnDay)===key||iso(si.end)===key))due.push(pre+stockMsg(p,si))}
        S.events.filter(e=>e.petId===p.id&&e.kind==='own'&&e.date===key).forEach(e=>due.push(pre+String(e.title||'').slice(0,60)));
      }
      /* okos figyelő: csak azon a napon, amikor a jelzést kiváltó bejegyzés (vagy a mérési határidő) esedékes */
      if(pushT('watch')&&premOK('watch')&&d===1){watchFor(p,day).filter(a=>a.d===key).forEach(a=>due.push(pre+'Figyelő: '+a.t.slice(0,70)))
      }
      if(pushT('anniv'))annivFor(p,day).forEach(a=>anv.push(a.t));
      if(pushT('stage')){const a=stageAt(p,day),b=stageAt(p,next);if(a&&b&&a!==b)stage.push(`${n} holnap ${STAGE_INTO[b]} lép. A teendők és a tippek ehhez igazodnak.`)}
      if(pushT('tip')){const T=tipsFor(p,stageAt(p,day));if(T!==TIPS_OTHER&&T.length)tips.push([n,T[Math.floor(day.getTime()/DAY)%T.length]])}
    }
    const one=S.pets.length===1?' – '+petName(S.pets[0]):'';
    if(anv.length&&due.length)due.unshift(...anv);
    if(anv.length&&!due.length)out[key]={t:'Évforduló',b:anv.join('\n')};
    else if(due.length)out[key]={t:'Ma esedékes'+one,b:due.slice(0,3).join('\n')+(due.length>3?`\n…és még ${due.length-3}`:'')};
    else if(stage.length)out[key]={t:'Holnap szakaszváltás',b:stage.join('\n')};
    else if(tips.length){const[n,t]=tips[Math.floor(day.getTime()/DAY)%tips.length];out[key]={t:'Napi tipp: '+n,b:t}}
  }
  return out}
async function pushApi(body,auth){
  const h={'Content-Type':'application/json',apikey:SB_KEY};
  if(auth){let tok='';try{const r=await cloud.sb.auth.getSession();tok=(r.data&&r.data.session&&r.data.session.access_token)||''}catch(e){}if(!tok)throw{code:'login'};h.Authorization='Bearer '+tok}
  const r=await fetch(PUSH_URL,{method:'POST',headers:h,body:JSON.stringify(body)});let j={};try{j=await r.json()}catch(e){}
  if(!r.ok)throw{code:j.code||String(r.status)};return j}
const pushAuth=sub=>{try{const k=sub.getKey&&sub.getKey('auth');if(!k)return undefined;return btoa(String.fromCharCode(...new Uint8Array(k))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}catch(e){return undefined}};
const u8=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
/* a terv mentése az eszközre és a napok feltöltése (ha változott, vagy naponta egyszer) */
async function pushSync(force){
  const L=pushLocal();if(!L.on||!cloud.uid||!pushOK())return;
  const plan=pushPlan(),days=Object.keys(plan);
  try{const c=await caches.open(PUSH_CACHE);await c.put(new URL(PUSH_PLAN,location.href).href,new Response(JSON.stringify({days:plan,at:Date.now()}),{headers:{'Content-Type':'application/json'}}))}catch(e){}
  const sig=days.join(','),stamp=iso(today());
  if(!force&&L.sig===sig&&L.day===stamp&&L.uid===cloud.uid&&L.ah)return;
  try{const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();
    if(!sub){pushLocalSet(null);return}
    /* okt. 21.: az eszköz push-kulcsa (auth) is megy; a szerver csak a lenyomatát tárolja, így más fiók nem viheti el a feliratkozást */
    await pushApi({action:'on',endpoint:sub.endpoint,auth:pushAuth(sub),days},true);pushLocalSet({...L,endpoint:sub.endpoint,sig,day:stamp,uid:cloud.uid,ah:1})}catch(e){}}
let pushTimer=0;const pushLater=()=>{clearTimeout(pushTimer);pushTimer=setTimeout(()=>pushSync(),4000)};
async function pushOn(){
  if(pushBusy)return;if(!cloud.uid){toast('Az értesítésekhez lépj be.');return}
  pushBusy=true;render();
  try{const perm=await Notification.requestPermission();
    if(perm!=='granted'){toast(perm==='denied'?'Az értesítést letiltottad. A telefon vagy a böngésző beállításaiban engedélyezheted.':'Nem kaptunk engedélyt az értesítéshez.');return}
    const reg=await navigator.serviceWorker.ready,{key}=await pushApi({action:'key'});
    let sub=await reg.pushManager.getSubscription();
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(key)});
    pushLocalSet({on:1,endpoint:sub.endpoint});await pushSync(true);
    if(pushLocal().day)toast('Értesítések bekapcsolva: este 7-kor jelentkezünk');else{pushLocalSet(null);try{await sub.unsubscribe()}catch(e){}toast('Most nem sikerült bekapcsolni. Próbáld újra később.')}}
  catch(e){pushLocalSet(null);toast('Most nem sikerült bekapcsolni. Próbáld újra később.')}
  finally{pushBusy=false;render()}}
async function pushOff(quiet){
  const L=pushLocal();pushLocalSet(null);
  try{const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();
    if(cloud.uid&&(sub||L.endpoint))await pushApi({action:'off',endpoint:(sub&&sub.endpoint)||L.endpoint},true).catch(()=>{});
    if(sub)await sub.unsubscribe()}catch(e){}
  try{const c=await caches.open(PUSH_CACHE);await c.delete(new URL(PUSH_PLAN,location.href).href)}catch(e){}
  if(!quiet){toast('Értesítések kikapcsolva');render()}}
function pushHtml(){
  const intro='<p class="sub">Naponta legfeljebb egyszer szólunk, este 7-kor: ha teendő vár, ha másnap új életszakasz kezdődik, máskor egy napi tippel. Az értesítés szövegét csak az eszközöd tárolja.</p>';
  if(!pushOK())return intro+`<p class="sub">${isIOS&&!standalone()?'iPhone-on és iPaden az értesítésekhez előbb tedd ki a Petavirát a kezdőképernyőre (lásd lent, Telepítés), és onnan nyisd meg. Legalább iOS 16.4 kell hozzá.':'Ez a böngésző nem támogatja az értesítéseket.'}</p>`;
  if(!cloud.uid)return intro+'<p class="sub">Az értesítésekhez lépj be a fiókodba.</p>';
  const L=pushLocal(),perm=Notification.permission;
  if(!L.on)return intro+(perm==='denied'?'<p class="sub">Az értesítéseket a telefon vagy a böngésző beállításaiban letiltottad. Ott engedélyezd, utána itt kapcsold be.</p>':'')+`<button class="btn ghost" data-act="pushOn"${pushBusy?' disabled':''}>${pushBusy?'Egy pillanat…':'Értesítések bekapcsolása'}</button>`;
  return intro+`<p class="sub" style="margin-top:4px"><b>Bekapcsolva ezen az eszközön.</b></p>
  ${[['due','Esedékes teendők (oltás, féreghajtás, kezelés, vízcsere, saját esemény)'],['stage','Szakaszváltás (az előtte lévő napon)'],['watch','Figyelő jelzései (pl. nagy súlycsökkenés, célon kívüli értékek)'],['anniv','Évfordulók (születésnap, mióta van veled)'],['tip','Napi tipp (ha aznap nincs más)']].map(([k,t])=>`<label class="ck"><input type="checkbox" data-act="pushType" data-k="${k}"${pushT(k)?' checked':''}><span>${t}</span></label>`).join('')}
  <button class="btn ghost" style="margin-top:10px" data-act="pushTest">Próbaértesítés most</button><button class="btn text" style="margin-top:6px" data-act="pushOffBtn">Kikapcsolás</button>`}
async function pushTest(){
  try{const reg=await navigator.serviceWorker.ready,plan=pushPlan(),n=plan[iso(today())]||Object.values(plan)[0];
    await reg.showNotification(n?n.t:'Petavira',{body:n?n.b:'Ma nincs teendő és tipp.',icon:'icons/icon-192.png',tag:'petvia-test'})}
  catch(e){toast('A próbaértesítés most nem sikerült.')}}
/* ---------- fiók: belépés, regisztráció, jelszócsere ---------- */
let auMode='in',auBusy=false;
const AU={in:{h:'Belépés',b:'Belépés'},up:{h:'Regisztráció',b:'Fiók létrehozása'},reset:{h:'Új jelszó kérése',b:'Levél küldése'}};
function authSheet(m,mail=''){auMode=AU[m]?m:'in';auBusy=false;const a=AU[auMode];
  openSheet(`<form id="auForm" novalidate><h2>${a.h}</h2>
  ${auMode==='reset'?'<p class="sub">Írd be az e-mail-címed, és küldünk egy linket, amivel új jelszót adhatsz meg.</p>':auMode==='up'?'<p class="sub">A regisztráció után megerősítő levelet kapsz. A benne lévő linkre kattintva válik használhatóvá a fiókod.</p>':''}
  <label class="f"><span>E-mail-cím</span><input id="auMail" type="email" name="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false" maxlength="200" value="${esc(mail)}"></label>
  ${auMode==='reset'?'':auMode==='up'?pwField('auPw','Jelszó ('+PW_HINT+')','new-password')+pwField('auPw2','Jelszó újra','new-password'):`${pwField('auPw','Jelszó','current-password')}`}
  ${auMode==='up'?ageHtml('auAge')+(ASZF_ON?aszfHtml('auAszf'):'')+privLinkHtml('privFromAuth'):''}
  ${capBox}<p class="err" id="auErr" role="alert" hidden></p>
  <button class="btn" id="auBtn" data-act="auGo">${a.b}</button>
  ${auMode==='in'?'<button type="button" class="btn ghost" data-act="auMode" data-m="up">Nincs még fiókom</button><button type="button" class="btn text" style="width:100%" data-act="auMode" data-m="reset">Elfelejtettem a jelszavam</button>':'<button type="button" class="btn ghost" data-act="auMode" data-m="in">Van már fiókom</button>'}
  <button type="button" class="btn ghost" data-act="close">Mégse</button></form>`);capMount()}
/* nov. 5.: új jelszónál kétszer kell beírni (elgépelés ellen), és megmutatható. A mezők statikus sablonok, felhasználói adat nincs bennük. */
const pwField=(id,label,ac)=>`<div class="f"><label for="${id}"><span>${label}</span></label><div class="pwRow"><input id="${id}" type="password" name="${id==='auPw'||id==='npPw'||id==='delPw'?'password':'password2'}" autocomplete="${ac}" maxlength="72"><button type="button" class="btn ghost pwEye" data-act="pwShow" data-for="${id}" aria-pressed="false">Mutasd</button></div></div>`;
const PW_DIFF='A két jelszó nem egyezik. Írd be újra.';
function pwSheet(){openSheet('<form id="auForm" novalidate><h2>Új jelszó megadása</h2>'+pwField('npPw','Új jelszó ('+PW_HINT+')','new-password')+pwField('npPw2','Új jelszó újra','new-password')+'<p class="err" id="npErr" role="alert" hidden></p><button class="btn" id="npBtn" data-act="pwSave">Jelszó mentése</button><button type="button" class="btn ghost" data-act="close">Mégse</button></form>')}
/* a hibakódok a Supabase Auth kódjai; régebbi válaszoknál a szövegből azonosítunk */
function auErr(e){const c=String((e&&e.code)||''),m=String((e&&e.message)||'').toLowerCase(),st=e&&e.status;
  if(c==='captcha_failed'||m.includes('captcha'))return'A robotszűrő ellenőrzése nem sikerült. Várj pár másodpercet, és próbáld újra.';
  if(c==='invalid_credentials'||m.includes('invalid login'))return'Hibás e-mail-cím vagy jelszó.';
  if(c==='email_not_confirmed'||m.includes('not confirmed'))return'Még nem erősítetted meg az e-mail-címed. Kattints a levélben kapott linkre, utána lépj be.';
  if(c==='user_already_exists'||c==='email_exists'||m.includes('already registered'))return'Ezzel az e-mail-címmel már van fiók. Lépj be, vagy kérj új jelszót.';
  if(c==='same_password')return'Az új jelszó nem egyezhet a régivel.';
  if(c==='weak_password'||m.includes('password should'))return'Túl gyenge jelszó. '+PW_MSG;
  if(c.includes('rate_limit')||st===429||m.includes('rate limit')||m.includes('security purposes'))return'Túl sok próbálkozás. Várj néhány percet, majd próbáld újra.';
  if(c==='email_address_invalid'||c==='validation_failed'||m.includes('invalid email')||m.includes('invalid format'))return'Ez az e-mail-cím nem tűnik érvényesnek.';
  if(c==='signup_disabled'||c==='email_provider_disabled')return'A regisztráció jelenleg nincs engedélyezve.';
  /* okt. 21.: a regisztrációs védelem (eldobható cím, ugyanaz a postafiók) adatbázis-hibaként jön vissza; részletet a Supabase nem ad */
  /* nov. 2. (E kör, SZ5): semleges szöveg – ne derüljön ki, hogy egy postafiókhoz (pl. Gmail-alias) már tartozik-e fiók */
  if(m.includes('database error'))return'Ezzel az e-mail-címmel most nem lehet regisztrálni. Ideiglenes (eldobható) címet nem fogadunk el. Ha már van fiókod, lépj be, vagy kérj új jelszót.';
  if(navigator.onLine===false||m.includes('fetch')||m.includes('network'))return'Nincs internetkapcsolat. Próbáld újra később.';
  return`Most nem sikerült. Próbáld újra kicsit később.${c?` (hibakód: ${c.slice(0,40)})`:''}`}
function renderTop(){const p=pet(),b=$('#petPill');b.hidden=!p;if(p)b.innerHTML=`${ava(p)}<b>${esc(petName(p))}</b><span aria-hidden="true">▾</span>`;
  document.documentElement.style.setProperty('--acc',GROUPS[p?grp(p):'egyeb'].c);$('#gear').setAttribute('aria-pressed',tab==='more');
  const cur={food:'hub',vets:'hub',care:'hub',prod:'hub',cost:'hub',walk:'hub',pets:'home',profile:'home',places:'home'}[tab]||tab;$('#fab').hidden=!p||tab==='ai';/* v110 (tesztelői javaslat): az „Új esemény” gomb görgetéskor is látszik, csak az Életút lapon */$('#fabEv').hidden=!p||tab!=='path';document.querySelectorAll('.tab').forEach(t=>t.dataset.tab===cur?t.setAttribute('aria-current','page'):t.removeAttribute('aria-current'))}
let fxKey='',fxAt=0;
function render(opt={}){
  const p=pet(),v=$('#view'),draft=$('#chatIn')?$('#chatIn').value:'';
  renderTop();v.className='';
  /* KORHATÁR (okt. 26.): a megerősítés előtt az alsó menü rejtve (különben a gombok halottnak tűnnek) */
  const ok18=adultOk(),aszf=ok18&&aszfNeed();document.body.classList.toggle('age-gate',!ok18||aszf);
  if(!ok18){v.innerHTML=vAge();if(opt.top)v.scrollTop=0;navSync();return}
  if(aszf){v.innerHTML=vAszf();if(opt.top)v.scrollTop=0;navSync();return}
  if(tab==='more')v.innerHTML=vMore();
  else if(tab==='vets')v.innerHTML=vVets();
  else if(tab==='nopet')v.innerHTML=vNoPet()+infoNote('nopet');
  else if(tab==='fit')v.innerHTML=vFit()+infoNote('fit');
  else if(tab==='privacy')v.innerHTML=vPrivacy();
  else if(tab==='pets')v.innerHTML=vPets();
  else if(tab==='profile')v.innerHTML=vProfile();
  else if(!p)v.innerHTML=tab==='home'?vEmpty():vNeedPet();
  else if(tab==='hub')v.innerHTML=vHub(p);
  else if(tab==='home'||(tab==='places'&&!PLACES[p.species]))v.innerHTML=vHome(p);
  else if(tab==='places')v.innerHTML=vPlaces(p);
  else if(tab==='path')v.innerHTML=vPath(p);
  else if(tab==='health')v.innerHTML=vHealth(p);
  else if(tab==='food')v.innerHTML=vFood(p);
  else if(tab==='care')v.innerHTML=vCare(p);
  else if(tab==='prod')v.innerHTML=vProd(p);
  else if(tab==='cost')v.innerHTML=costHtml(p);
  else if(tab==='walk')v.innerHTML=p.species==='kutya'?walkHtml(p):vHub(p);
  else if(tab==='ai'){v.className='chatmode';v.innerHTML=vChat(p);if(!opt.clearDraft&&$('#chatIn'))$('#chatIn').value=draft;scrollChat();planGet()}
  if(loadFail&&!v.querySelector('#loadFail'))v.insertAdjacentHTML('afterbegin',`<p class="note warn" id="loadFail" role="alert">${LOAD_FAIL_MSG}</p>`);
  /* B kör (F6): a szerver kiléptetett (vagy a belépés megszakadt), de az adatok egy fiókhoz tartoznak – csak tájékoztatunk, nem törlünk */
  if(!loadFail&&S.owner&&!cloud.uid&&cloud.state==='out'&&(tab==='home'||tab==='more')&&!v.querySelector('#sessLost'))v.insertAdjacentHTML('afterbegin',`<div class="note warn" id="sessLost" role="status">Nem vagy belépve, ezért a módosításaid nem mentődnek a fiókodba. Az adataid ezen az eszközön megvannak. <button class="btn small" data-act="auOpen" data-m="in">Belépés</button></div>`);
  if(localFail&&tab==='more'&&!v.querySelector('#localFail'))v.insertAdjacentHTML('afterbegin',`<p class="note warn" id="localFail" role="alert">${LOCAL_FAIL_MSG}</p>`);
  if(opt.top)v.scrollTop=0;
  /* a vízszintesen görgethető fülsorokban a kiválasztott fül legyen látható */
  v.querySelectorAll('.seg2 [aria-pressed="true"]').forEach(b=>{const s=b.parentElement;s.scrollLeft+=b.getBoundingClientRect().left-s.getBoundingClientRect().left-(s.clientWidth-b.offsetWidth)/2});
  /* az induláskor (betöltés, szinkron) gyorsan egymás után jövő újrarajzolások még a felfutás részei */
  const fk=tab+'|'+(p?p.id:''),fn=Date.now();if(fk!==fxKey){fxKey=fk;fxAt=fn}if(fn-fxAt<1500)v.classList.add('fx-in');
  const tlT=tab==='path'&&$('#tlToday');if(tlT&&tlT.closest('.tl'))v.style.setProperty('--tlh',Math.max(0,tlT.offsetTop+tlT.offsetHeight/2-6)+'px');else v.style.removeProperty('--tlh');
  navSync();
  if(tab==='path'&&opt.toToday){const el=$('#tlToday');if(el)v.scrollTop=el.getBoundingClientRect().top-v.getBoundingClientRect().top-v.clientHeight/3}
}
document.addEventListener('visibilitychange',()=>document.documentElement.classList.toggle('fx-off',document.hidden));
const scrollChat=()=>{const m=$('#msgs');if(m)m.scrollTop=m.scrollHeight};
let toastT=0;function toast(t){const el=$('#toast');el.textContent=t;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>el.hidden=true,2400)}
function openSheet(html,keep){const s=$('#sheet'),old=keep&&s.firstElementChild,y=old?old.scrollTop:0;s.innerHTML=`<div class="sheet" role="dialog" aria-modal="true"${old?' style="animation:none"':''}>${html}</div>`;s.hidden=false;navSync();if(old)s.firstElementChild.scrollTop=y;else{const f=s.querySelector('h2');f&&(f.tabIndex=-1,f.focus({preventScroll:true}))}}
function closeSheet(){if(syncAsk){const f=syncAsk;syncAsk=null;f('cancel')}capDrop();$('#sheet').hidden=true;$('#sheet').innerHTML='';W=null;wzStep=0;chatSheet=false;navSync()}
/* visszagomb (okt. 16.): ha nem a Főoldalon vagyunk, vagy nyitva van egy lap, egy saját előzménybejegyzés áll a böngészőben;
   a vissza ezt veszi el: a lapot bezárja, illetve a Főoldalra visz. A Főoldalon a vissza a szokásos módon kilép. */
let navPushed=false,navSkip=false;
function navSync(){const root=tab==='home'&&$('#sheet').hidden;
  try{if(!root&&!navPushed){history.pushState({pv:1},'');navPushed=true}else if(root&&navPushed){navPushed=false;navSkip=true;history.back()}}catch(e){}}
addEventListener('popstate',()=>{if(navSkip){navSkip=false;return}navPushed=false;
  if(!$('#sheet').hidden)closeSheet();else if(tab==='profile'){tab='pets';render({top:true})}else if(tab!=='home'){tab='home';chatNote='';render({top:true})}navSync()});

/* ---------- állatfelvétel (3 lépés) ---------- */
let W=null,wzStep=0,wzPop='',wzQ='';
/* nov. 16. (tesztelői javaslat, #1): fajtakereső a hosszú listákhoz. A keresőszöveg nem mentődik és nem megy sehová;
   a lista elemei textContent-tel (new Option) épülnek újra – iOS-en a rejtett <option> nem működik. */
const BREED_Q_MIN=13,BREED_Q_MAX=30;
const fold=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
/* v90 (tesztelői javaslat): keresőszavak – más néven ismert fajok/színváltozatok; csak a lista szűrésére, nem mentődik */
const BREED_KW={'Páncélosharcsa':'bronz kékpajzsos aeneus','Gurámi':'kék gurámi törpegurámi kobalt gurámi arany gurámi foltos gurámi trichopterus','Törpesügér':'pillangó törpesügér ramirezi','Algaevő márna (SAE)':'sae siami algaevő','Otocinclus':'oto törpe algaevő harcsa','Gyöngydánió':'galaxy razbóra','Csókos gurámi (nagyra nő)':'csókoló gurámi',
  /* v100 */ 'Arany sügér (Malawi)':'auratus melanochromis mbuna malawi aranysügér','Demasoni (Malawi)':'demasoni chindongo pseudotropheus mbuna malawi','Zebra sügér (Malawi)':'maylandia metriaclima zebra mbuna malawi zebrasügér',
  /* v95 */ 'Rózsás lazac':'rozsdalazac rózsalazac rosaceus bentosi rosy tetra','Kolibrihal':'white cloud albonubes felhőhegyi','Kongólazac':'kongó tetra interruptus','Lángvörös pontylazac':'flammeus','Gyémántlazac':'diamond tetra pittieri','Ötöves díszmárna':'pentazona hexazona','Endler guppi':'endler wingei','Vitorlás fogasponty':'velifera vitorlás molli molly','Kuli-kuli':'kuhli csík pangio','Üvegharcsa':'kryptopterus üveg harcsa','Tűzfejű tarkasügér':'meeki firemouth','Zebrasávos sügér (agresszív)':'konvikt convict nigrofasciata','Szivárványsügér':'rainbow cichlid multispinosa'};
function breedHits(list,q){const f=fold(q.trim());return f?list.filter(b=>fold(b+' '+(BREED_KW[b]||'')).includes(f)):list}
function breedShown(list,q,cur){const h=breedHits(list,q);return cur&&cur!=='mix'&&list.includes(cur)&&!h.includes(cur)?[cur,...h]:h}
function fillBreeds(){const sel=$('#wzBreed');if(!sel||!W)return;const list=BREEDS[W.species]||[],cur=sel.value,mixT=sel.options[0].textContent;
  sel.replaceChildren(new Option(mixT,'mix'),...breedShown(list,wzQ,cur).map(b=>new Option(b,b)));sel.value=list.includes(cur)?cur:'mix';
  const none=$('#wzBreedNone');if(none)none.hidden=!(wzQ.trim()&&!breedHits(list,wzQ).length)}
function wizard(id){wzQ='';
  const p=id&&S.pets.find(x=>x.id===id);
  W=p?{...p,group:tileOf(p),count:p.count??'',tankL:p.tankL??'',males:p.males??'',tank:isFishPet(p)&&tankMates(p).length?tankOf(p):'new',weight:p.weight==null?'':gramSp(p)?Math.round(p.weight*1000):p.weight,step:3,mode:'date',edit:true,morphs:[...(p.morphs||[])],ey:'',em:'',ew:'',err:''}
     :{group:'',species:'',speciesName:'',breed:'mix',morphs:[],size:'',count:'',tankL:'',males:'',tank:'new',birth:'',est:false,mode:'date',ey:'',em:'',ew:'',name:'',sex:'',neutered:'',weight:'',photo:'',home:'',step:1,err:''};
  drawWizard();
}
/* v92: „Kombináció” – további morphok jelölőnégyzetekkel (a lista értékei, escapelve) */
function morphPick(w){if(!MORPH_SP.has(w.species))return'';const L=(BREEDS[w.species]||[]).filter(m=>m!==MORPH_BASE[w.species]),on=new Set(w.morphs||[]);
  return`<fieldset class="f" id="wzMorphs" style="border:0;padding:0;margin:4px 0 0"><legend style="padding:0"><span>További morph (kombináció, nem kötelező)</span></legend><p class="sub" style="margin:2px 0 8px">Több morphot is hordoz? Itt jelöld a többit (legfeljebb hármat), például Hypo + Translucent.${w.species==='agama'?' A wero a Zero és a Witblits kombinációja: jelöld mindkettőt.':''}</p><div class="chips">${L.map(m=>`<label><input type="checkbox" name="morphs" value="${esc(m)}"${on.has(m)?' checked':''}><span>${esc(m)}</span></label>`).join('')}</div></fieldset>`}
function readWizard(){const f=$('#wz');if(!f)return;f.querySelectorAll('[name]').forEach(el=>{if(el.type==='radio'){if(el.checked)W[el.name]=el.value}else if(el.type!=='file'&&el.type!=='checkbox')W[el.name]=el.value.trim()});
  /* v92: további morphok (jelölőnégyzetek) */ if(f.querySelector('[name="morphs"]'))W.morphs=[...f.querySelectorAll('[name="morphs"]:checked')].map(e=>e.value)}
const radio=(name,opts,cur)=>`<div class="chips">${opts.map(([v,n])=>`<label><input type="radio" name="${name}" value="${v}"${cur===v?' checked':''}><span>${n}</span></label>`).join('')}</div>`;
function drawWizard(){
  const pop=wzPop;wzPop='';
  const w=W,t=iso(today()),g=grp(w);let body='';
  if(w.step===1)body=`<h2>Milyen állat?</h2><div class="tiles">${Object.keys(TILES).map(k=>{const x=tileInfo(k);return`<button class="tile${pop==='g'&&w.group===k?' pop':''}" data-act="wzGroup" data-v="${k}" aria-pressed="${w.group===k}"><img class="tpic" src="img/tile-${k}.webp" alt="" width="360" height="360" decoding="async"><span class="tn">${TILE_LABEL[k]?TILE_LABEL[k].tn:x.n}${TILE_LABEL[k]?`<small class="tsub">${TILE_LABEL[k].sub}</small>`:''}</span></button>`}).join('')}</div>
    ${w.group&&w.group!=='egyeb'?`<div class="f"><span>Melyik faj?</span><div class="spgrid">${Object.entries(SPECIES).filter(([,x])=>(x.t||x.g)===w.group).map(([k,x])=>`<button type="button" class="chip spc${pop==='s'&&w.species===k?' pop':''}" data-act="wzSpecies" data-v="${k}" aria-pressed="${w.species===k}" aria-label="${x.n}"><img src="${spImg(k)}" alt="" width="320" height="320" loading="lazy" decoding="async"><span aria-hidden="true">${spShort(k,x.n)}</span></button>`).join('')}</div></div>`:''}
    ${w.species==='egyeb'?`<label class="f"><span>Milyen állat pontosan?</span><input name="speciesName" value="${esc(w.speciesName)}" placeholder="pl. törpemalac, galamb, tyúk" maxlength="40"></label>`:''}${flagHtml(w.species)}${wzFit(w)}`;
  if(w.step===2){
    const dogKnown=w.species==='kutya'&&w.breed!=='mix'&&DOGSIZE[w.breed],list=BREEDS[w.species]||[];
    const ttl=stock(w)?'Halfaj':sp(w).vt||(g==='emlos'||g==='egyeb'?'Fajta':'Változat'),mix=stock(w)?'Vegyes állomány / nem tudom':g==='emlos'&&!sp(w).vt?'Keverék / nem tudom':'Nem tudom';
    body=`<h2>${ttl}</h2>${w.species==='egyeb'
      ?`<label class="f"><span>Fajta (nem kötelező)</span><input name="breed" value="${esc(w.breed==='mix'?'':w.breed)}" maxlength="40"></label>`
      :list.length?`${list.length>=BREED_Q_MIN?`<label class="f"><span>Keresés a fajták között</span><input type="search" id="wzBreedQ" value="${esc(wzQ)}" maxlength="${BREED_Q_MAX}" placeholder="pl. német, terrier" autocomplete="off" enterkeyhint="search"></label><p class="sub" id="wzBreedNone"${wzQ.trim()&&!breedHits(list,wzQ).length?'':' hidden'}>Nincs ilyen fajta a listában. Próbáld másképp, vagy válaszd: ${mix}.</p>`:''}<label class="f"><span>Válassz a listából</span><select name="breed" id="wzBreed"><option value="mix">${mix}</option>${(list.length>=BREED_Q_MIN?breedShown(list,wzQ,w.breed):list).map(b=>`<option${w.breed===b?' selected':''}>${esc(b)}</option>`).join('')}</select></label>${morphPick(w)}${stock(w)&&w.breed==='mix'?'<p class="note info" id="wzMixHint">Több halfaj él együtt? Vedd fel őket egyenként. Kezdd ezzel, a többinél pedig a „Melyik akváriumban van?” kérdésnél válaszd ugyanezt az akváriumot. Így mindegyik saját etetési és tartási adatot kap, és szólunk, ha valamelyik nem illik a többihez.</p>':''}${fajtaCard(w.species,w.breed,'wzFajta')}`
      :'<p class="sub">Ennél a fajnál nincs mit választani, mehetsz tovább.</p>'}
    ${w.species==='kutya'?(dogKnown?`<p class="sub">Méret a fajta alapján: ${SIZE_HU[dogKnown]}. Ettől függ, mikor számít felnőttnek és idősnek.</p>`
      :`<div class="f"><span>Mekkora (lesz) felnőttként?</span>${radio('size',Object.entries(SIZE_HINT),w.size)}</div><p class="sub">A nagyobb testű kutyák később nőnek fel és korábban számítanak idősnek.</p>`):''}
    ${w.species==='edesvizi'?'<p class="sub">Több halfajnál a fajtól függ, mikor számít felnőttnek és idősnek. Vegyes állománynál, és ahol nincs megbízható adat, csak az életkort követjük.</p>':w.species==='tengeri'?'<p class="sub">Tengeri halaknál csak az életkort követjük.</p>':''}`}
  if(w.step===3)body=`<h2>Kor és adatok</h2>
    <div class="f"><span>Mit tudsz a koráról?</span>${radio('mode',[['date','Tudom a születésnapját'],['est','Csak becsülni tudom']],w.mode)}</div>
    ${w.mode==='date'?`<label class="f"><span>Születési dátum</span><input type="date" name="birth" value="${esc(w.birth)}" max="${t}"></label>`
      :`<div class="f"><span>Becsült kor</span><div class="three">${[['ey','Hány éves?','pl. 3'],['em','+ hány hónap?','pl. 6'],['ew','+ hány hét?','pl. 2']].map(([k,n,ph])=>`<label class="agef"><small>${n}</small><input type="number" inputmode="numeric" min="0" name="${k}" value="${esc(w[k])}" placeholder="${ph}" aria-label="${n}"></label>`).join('')}</div><span class="hint" style="font-weight:400;margin-top:6px">Ebből születési dátumot számolunk, így az app magától követi az öregedést.</span></div>`}
    <label class="f"><span>${g==='hal'?'Név (nem kötelező, pl. a halcsoport vagy az akvárium neve)':'Név (nem kötelező)'}</span><input name="name" value="${esc(w.name)}" maxlength="40" autocomplete="off"></label>
    <div class="f"><span>Fotó (nem kötelező)</span><div class="row">${okPhoto(w.photo)?`<img class="ava big" src="${esc(w.photo)}" alt="">`:''}<label class="btn ghost small" style="position:relative">${w.photo?'Csere':'Fotó választása'}<input type="file" id="photoIn" accept="image/*" style="position:absolute;inset:0;opacity:0;min-height:0"></label>${w.photo?'<button class="btn text" data-act="wzNoPhoto">Eltávolítás</button>':''}</div></div>
    ${g==='hal'?wzFish(w)
    :`<div class="f"><span>Ivar (nem kötelező)</span>${radio('sex',[['him','Hím'],['nosteny','Nőstény'],['','Nem tudom']],w.sex)}</div>
    ${g==='emlos'||g==='egyeb'?`<div class="f"><span>Ivartalanított? (nem kötelező)</span>${radio('neutered',[['igen','Igen'],['nem','Nem'],['','Nem tudom']],w.neutered)}</div>`:''}
    ${noWeight(w)?'':`<label class="f"><span>Súly ${gramSp(w)?'grammban':'kg-ban'} (nem kötelező)</span><input name="weight" inputmode="decimal" value="${esc(w.weight)}" placeholder="${gramSp(w)?'pl. 65':'pl. 12,5'}"></label>`}
    <label class="f"><span>Mikor került hozzád? (nem kötelező)</span><input type="date" name="home" value="${esc(w.home||'')}" max="${iso(today())}"></label>`}`;
  openSheet(`<div id="wz"><div class="steps" aria-label="${w.step}. lépés a 3-ból">${[1,2,3].map(n=>`<i class="${n<=w.step?'on':''}"></i>`).join('')}</div>${body}
    ${w.err?`<p class="err" role="alert">${esc(w.err)}</p>`:''}
    <button class="btn" data-act="wzNext">${w.step<3?'Tovább':w.edit?'Változások mentése':'Állat mentése'}</button>
    <button class="btn ghost" data-act="${w.step>1?'wzBack':'close'}">${w.step>1?'Vissza':'Mégse'}</button>
    ${w.edit&&w.step===3?`<button class="btn text" style="width:100%;color:var(--alert)" data-act="petDelAsk" data-id="${w.id}">Állat törlése</button>`:''}</div>`,wzStep===w.step&&!w.err);wzStep=w.step;
}
function wizardNext(){
  readWizard();const w=W,g=grp(w);w.err='';
  if(w.step===1){if(!w.species)w.err=w.group?'Válaszd ki a fajt.':'Válaszd ki, milyen állatról van szó.';else if(w.species==='egyeb'&&!clean(w.speciesName))w.err='Írd be, milyen állat.'}
  else if(w.step===2){if(w.species==='egyeb'&&!w.breed)w.breed='';
    /* v92: a fő morph a listából; ha csak a kombinációban jelölt, az első lesz a fő */ if(MORPH_SP.has(w.species)){const L=BREEDS[w.species]||[],picked=(w.morphs||[]).filter(m=>L.includes(m)&&m!==MORPH_BASE[w.species]),main=(w.breed==='mix'||w.breed===MORPH_BASE[w.species])&&picked.length?picked[0]:w.breed;if(picked.filter(m=>m!==main).length>MORPH_MAX)w.err=`Legfeljebb ${MORPH_MAX} további morphot jelölhetsz be.`;else{w.breed=main;w.morphs=morphFix(w.species,main,picked)}}if(w.species==='kutya'&&!(w.breed!=='mix'&&DOGSIZE[w.breed])&&!w.size)w.err='Válaszd ki a kutya méretét.'}
  else{
    let birth=null;const t=today();
    if(w.mode==='date'){if(!w.birth)w.err='Add meg a születési dátumot, vagy válaszd a becsült kort.';else birth=D(w.birth)}
    else{const y=+w.ey||0,m=+w.em||0,k=+w.ew||0;if(y<0||m<0||k<0||!(y||m||k))w.err='Adj meg legalább egy értéket a becsült korhoz (év, hónap vagy hét).';else{birth=addM(t,-(y*12+m));birth.setDate(birth.getDate()-k*7)}}
    if(birth&&(isNaN(birth)||birth>t))w.err='A születési dátum nem lehet a jövőben.';
    else if(birth&&birth<addM(t,-Math.max(480,((limitsFor(w)||[])[2]||0)*3)))w.err=w.mode==='est'?'Ennyi idős nem lehet. A „Hány éves?” mezőbe a korát írd (pl. 3), ne a születési évét.':'Ez a dátum túl régi. Ellenőrizd az évszámot.';
    const fish=g==='hal',gr=gramSp(w);let kg=null,cnt=null,tank=null;
    if(fish){cnt=parseInt(w.count,10);tank=numHU(w.tankL);
      if(!w.err&&!(cnt>=1&&cnt<=999))w.err='Add meg, hány hal él az akváriumban (1 és 999 között).';else if(!w.err&&!(tank>0&&tank<=10000))w.err='Add meg az akvárium méretét literben, pl. 60.';
      else if(!w.err&&String(w.males??'').trim()!==''&&!(intOr(w.males)!=null&&intOr(w.males)<=cnt))w.err='A hímek száma 0 és a halak száma közötti egész szám legyen (vagy hagyd üresen).'}
    else if(w.weight!==''&&!noWeight(w)){kg=numHU(w.weight);if(gr)kg/=1000;if(!(kg>0&&kg<200))w.err=gr?'A súlyt számmal add meg grammban, pl. 65.':'A súlyt számmal add meg kg-ban, pl. 12,5.'}
    if(!w.err&&!fish&&w.home&&(!DATE_OK.test(w.home)||w.home>iso(t)||(birth&&w.home<iso(birth))))w.err='A „Mikor került hozzád?” dátum nem lehet jövőbeli, és nem lehet korábbi a születésnél.';
    if(!w.err){
      const old=w.edit&&S.pets.find(x=>x.id===w.id),bs=iso(birth);
      const p={id:old?old.id:newId(),name:clean(w.name),species:w.species,speciesName:w.species==='egyeb'?clean(w.speciesName):'',breed:(w.species==='egyeb'?clean(w.breed):w.breed)||'mix',size:w.size,count:cnt,tankL:tank,birth:bs,
        est:w.mode==='est'||!!(old&&old.est&&old.birth===bs),sex:fish?'':w.sex,neutered:g==='emlos'||g==='egyeb'?w.neutered:'',weight:kg,photo:w.photo||'',createdAt:old?old.createdAt:iso(t),...(MORPH_SP.has(w.species)&&morphFix(w.species,w.breed,w.morphs).length?{morphs:morphFix(w.species,w.breed,w.morphs)}:{}),...(fish&&String(w.males??'').trim()!==''?{males:intOr(w.males)}:{}),kcal100:old?old.kcal100||null:null,lessons:old?old.lessons||{}:{},...(!fish&&w.home?{home:w.home}:{})};
      /* okt. 28.: a profil szerkesztése ne veszítse el a máshol beállított értékeket (UVB-időköz, vízcsere, utazási lista, tápkészlet) */
      if(old)for(const k of ['uvbM','uvbOn','wcW','tripChk','stock','stockHist','sitter','marks'])if(old[k]!=null)p[k]=old[k];
      p.lastStage=old&&old.birth===bs&&old.species===p.species&&String(limitsFor(old))===String(limitsFor(p))?old.lastStage:stageOf(p);
      /* v70: közös akvárium; „Új akvárium” szerkesztéskor friss azonosítót kap, hogy a régi társaktól biztosan elváljon */
      if(fish){if(w.tank&&w.tank!=='new'&&S.pets.some(q=>q.id!==p.id&&isFishPet(q)&&tankOf(q)===w.tank))p.tankId=w.tank;else if(old&&tankMates(old).length)p.tankId=newId()}
      if(old)S.pets[S.pets.indexOf(old)]=p;else S.pets.push(p);
      if(fish)S.pets.forEach(q=>{if(q!==p&&isFishPet(q)&&tankOf(q)===tankOf(p))q.tankL=p.tankL});
      if(kg&&(!old||old.weight!==kg)){S.events=S.events.filter(e=>!(e.petId===p.id&&e.kind==='w'&&e.date===iso(t)));S.events.push({id:newId(),petId:p.id,kind:'w',date:iso(t),kg})}
      S.settings.activePetId=p.id;const keys=(old?old.photo:'')!==p.photo?['photo_'+p.id]:[];
      save(...keys);closeSheet();if(!old)tab='home';render({top:!old});toast(old?'Változások mentve':'Állat mentve');return}
  }
  if(!w.err)w.step++;drawWizard();
}
function pickPhoto(input){
  const f=input.files[0];if(!f)return;const bad=()=>toast('Ezt a képet nem sikerült beolvasni. Próbálj egy másikat.');
  const fr=new FileReader();fr.onerror=bad;fr.onload=()=>{const img=new Image();img.onerror=bad;img.onload=()=>{
    const s=256,c=document.createElement('canvas'),m=Math.min(img.width,img.height);c.width=c.height=s;
    c.getContext('2d').drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,s,s);if(!W)return;readWizard();W.photo=c.toDataURL('image/jpeg',.8);drawWizard()};img.src=fr.result};
  fr.readAsDataURL(f)}

/* ---------- lapok: mérföldkő, esemény, megerősítés ---------- */
function tickSheet(key){const p=pet(),m=msFor(p).find(x=>x.key===key);if(!m)return;const t=iso(today());
  openSheet(`<h2>${esc(m.t)}</h2><p class="sub">${esc(m.d)}</p><label class="f"><span>Mikor volt?</span><input type="date" id="tkDate" value="${t}" max="${t}"></label>
  <label class="f"><span>Megjegyzés (nem kötelező)</span><input id="tkNote" maxlength="120" placeholder="pl. állatorvos, oltóanyag neve"></label><p class="err" id="tkErr" role="alert" hidden></p>
  <button class="btn" data-act="tickSave" data-key="${key}">Megvolt, mentés</button><button class="btn ghost" data-act="close">Mégse</button>`)}
function eventSheet(id,cat='other'){const e=id?S.events.find(x=>x.id===id):null;
  openSheet(`<h2>${e?'Esemény szerkesztése':'Új esemény'}</h2><label class="f"><span>Mi történt vagy mi várható?</span><input id="evTitle" maxlength="60" value="${esc(e?e.title:'')}" placeholder="${{vet:'pl. éves ellenőrzés',vacc:'pl. emlékeztető oltás'}[e?e.cat:cat]||'pl. kutyaiskola első alkalom'}"></label>
  <label class="f"><span>Dátum</span><input type="date" id="evDate" value="${e?e.date:iso(today())}"></label>
  <div class="f"><span>Típus</span>${radio('evCat',Object.entries(EVCAT).map(([k,v])=>[k,v[0]+' '+v[1]]),e?e.cat||'other':cat)}</div>
  <label class="f"><span>Megjegyzés (nem kötelező)</span><textarea id="evNote" rows="2" maxlength="300">${esc(e?e.note:'')}</textarea></label>
  <p class="sub">A jövőbeli esemény emlékeztetőként megjelenik a Főoldalon a dátum előtti 30 napban.</p><p class="err" id="evErr" role="alert" hidden></p>
  <button class="btn" data-act="evSave" data-id="${e?e.id:''}">Esemény mentése</button>${e?`<button class="btn ghost" style="color:var(--alert)" data-act="evDel" data-id="${e.id}">Esemény törlése</button>`:''}<button class="btn ghost" data-act="close">Mégse</button>`)}
const dateF=(id,label)=>{const t=iso(today());return`<label class="f"><span>${label}</span><input type="date" id="${id}" value="${t}" max="${t}"></label>`};
const sheetEnd=(act,label,extra='')=>`<p class="err" id="hErr" role="alert" hidden></p><button class="btn" data-act="${act}"${extra}>${label}</button><button class="btn ghost" data-act="close">Mégse</button>`;
function wSheet(){const p=pet(),gr=gramSp(p);openSheet(`<h2>Súly rögzítése</h2><label class="f"><span>Súly ${gr?'grammban':'kg-ban'}</span><input id="wKg" inputmode="decimal" placeholder="${gr?'pl. 65':'pl. 12,5'}"></label>${lenSp(p)?`<label class="f"><span>${lenLab(p)} cm-ben (nem kötelező)</span><input id="wCm" inputmode="decimal" maxlength="5" placeholder="pl. 45"></label><p class="sub" style="margin-top:-4px">${lenHow(p)}</p>`:''}${dateF('hDate','Mérés dátuma')}${sheetEnd('wSave','Súly mentése')}`)}
function symSheet(){openSheet(`<h2>Tünet rögzítése</h2><label class="f"><span>Mit vettél észre?</span><textarea id="syText" rows="2" maxlength="200" placeholder="pl. reggel óta nem eszik"></textarea></label>${dateF('hDate','Mikor?')}
  <div class="f"><span>Mennyire tűnik súlyosnak?</span>${radio('sySev',Object.entries(SEV).map(([k,v])=>[k,v[0].toUpperCase()+v.slice(1)]),'enyhe')}</div>
  <p class="sub">Súlyos vagy gyorsan romló tünetnél ne várj: fordulj állatorvoshoz.</p><p class="err" id="hErr" role="alert" hidden></p>
  <button class="btn" data-act="symSave" data-ai="1">Mentés és lehetséges okok kérése</button><button class="btn ghost" data-act="symSave">Csak mentés</button><button class="btn ghost" data-act="close">Mégse</button>`)}
function terraSheet(){const p=pet();openSheet(`<h2>Mérés rögzítése</h2><p class="sub">Elég azt beírni, amit mértél.</p>${terraFields(p).map(f=>`<label class="f"><span>${tLabel(p,f)} (${TF[f][1]})</span><input id="tr_${f}" inputmode="decimal" maxlength="5" placeholder="${f==='hum'?'pl. 55':'pl. 31,5'}"></label>`).join('')}${dateF('hDate','Mérés dátuma')}<div class="f"><span>Napszak</span>${radio('trTod',[['d','Nappal'],['n','Éjjel']],'d')}</div>${sheetEnd('terraSave','Mérés mentése')}`)}
function parSheet(k){openSheet(`<h2>${PAR_SHORT[k]}</h2>${dateF('hDate','Kezelés dátuma')}<label class="f"><span>Készítmény neve (nem kötelező)</span><input id="paProd" maxlength="60"></label>
  <label class="f"><span>Emlékeztető a következő kezelésre</span><select id="paNext">${[[0,'Nem kérek emlékeztetőt'],[28,'4 hét múlva'],[56,'8 hét múlva'],[84,'12 hét múlva'],[91,'3 hónap múlva'],[182,'6 hónap múlva'],[365,'1 év múlva']].map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select></label>
  <p class="sub">Az ismétlés idejét a készítmény tájékoztatójából vagy az állatorvostól tudod meg.</p>${sheetEnd('parSave','Kezelés mentése',` data-t="${k}"`)}`)}
function confirmSheet(title,text,yes,act,id=''){openSheet(`<h2>${title}</h2><p>${text}</p><button class="btn danger" data-act="${act}" data-id="${id}">${yes}</button><button class="btn ghost" data-act="close">Mégse</button>`)}
const showErr=(sel,t)=>{const el=$(sel);el.textContent=t;el.hidden=false};

/* ---------- AI tanácsadó ----------
   Rétegzett védelem (projektleírás, Biztonság):
   A réteg (itt, az appban): 500 karakteres kérdés, 10 üzenet előzmény, láthatatlan és vezérlőkarakterek szűrése, sebességkorlát
     (3 mp, óránként 20), ismétlődő kérdés tiltása, küldés közben tiltott gomb, nincs automatikus újrapróbálás, csak szöveg.
   B–D réteg (a szerveren, az advisor függvényben): ellenőrző hívás, határoló jelek, standing utasítás, kimenet-ellenőrzés,
     aláírt előzmény, keretek és 5 perces tiltás. Az app csak adatot küld: a feladatok szövege és a rendszerprompt a szerveren van.
   D réteg (itt): a válasz mindig szövegként jelenik meg (esc / textContent), a hibaüzenet semleges, technikai részlet nélkül. */
const AI_INVIS=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F­͏؜ᅟᅠ឴឵᠋-᠏​-‏‪-‮⁠-⁯ㅤ︀-️﻿ﾠ￰-￿\u{E0000}-\u{E007F}\u{E0100}-\u{E01EF}]/gu;
const aiClean=(s,n)=>String(s??'').normalize('NFC').replace(AI_INVIS,'').replace(/\s+/g,' ').trim().slice(0,n);
/* ADATVÉDELEM (okt. 17.): személyes adat kitakarása, mielőtt bármi az AI-hoz menne (kérdés, naplójegyzet, tünet).
   Link, e-mail, IBAN, bankszámla- és kártyaszám, telefonszám → [link], [e-mail], [számlaszám], [kártyaszám], [telefonszám].
   Ugyanez a szabálysor fut a szerveren is (advisor, redact), mert a kliens megkerülhető. Óvatos minták: dátum, súly,
   hőmérséklet, pH, darabszám és a 15 jegyű mikrochipszám nem érintett. Nevet és lakcímet nem takar ki (túl sok téves találat):
   ezekre a chat figyelmeztető sora vonatkozik. */
const luhn=d=>{let s=0;for(let i=0;i<d.length;i++){let n=+d[d.length-1-i];if(i%2){n*=2;if(n>9)n-=9}s+=n}return s%10===0};
const aiRedact=t=>String(t??'')
  .replace(/\b(?:https?:\/\/|www\.)\S+/gi,'[link]')
  .replace(/[\p{L}\p{N}._%+\-]+@[\p{L}\p{N}\-]+(?:\.[\p{L}\p{N}\-]+)+/gu,'[e-mail]')
  .replace(/(?<![\p{L}\p{N}])[A-Za-z]{2}\d{2}(?:[ ]?[A-Za-z0-9]{4}){3,7}(?:[ ]?[A-Za-z0-9]{1,3})?(?![\p{L}\p{N}])/gu,m=>(m.match(/\d/g)||[]).length>=12?'[számlaszám]':m)
  .replace(/(?<!\p{N})\d{8}[ \-]\d{8}(?:[ \-]\d{8})?(?!\p{N})|(?<!\p{N})(?:\d{24}|\d{16})(?!\p{N})/gu,'[számlaszám]')
  .replace(/(?<!\p{N})\d{4}([ \-])\d{4}\1\d{4}\1\d{4}(?!\p{N})/gu,m=>luhn(m.replace(/\D/g,''))?'[kártyaszám]':m)
  .replace(/(?<![\p{L}\p{N}])(?:\+|00)\d{1,3}(?:[ \-./()]*\d){7,12}(?!\p{N})/gu,'[telefonszám]')
  .replace(/(?<![\p{L}\p{N}])06[ \-/()]*\d{1,2}(?:[ \-/().]*\d){6,7}(?!\p{N})/gu,'[telefonszám]')
  .replace(/(?<![\p{L}\p{N}])(?:20|30|31|50|70)[ \-/]\d{3}[ \-]?\d{3,4}(?!\p{N})/gu,'[telefonszám]');
/* a gazda szabad szövege (tünet, saját esemény, készítmény): kitakarás, majd csak betű, szám, szóköz és alapvető írásjel, legfeljebb 120 karakter */
const noteClean=s=>aiClean(aiRedact(String(s??'').normalize('NFC').replace(AI_INVIS,'')).replace(/[^\p{L}\p{N}\s.,!?:;'"()\-–%/+°\[\]]/gu,''),120);
const AI_Q=500,AI_HIST=10,AI_GAP=3000,AI_HOUR=20,AI_DAY=3,AI_HOUR_UNL=100;
/* ---------- díjcsomag (3. kör, okt. 21.) ----------
   PLAN_START: a csomag szerinti keret kezdőnapja ('ÉÉÉÉ-HH-NN'); a szerver PLAN_START titkával EGYSZERRE kell beállítani.
   null → semmi nem változik (nincs plan-hívás, nincs korlát). A keretet mindig a szerver tartja be; az app csak kijelez,
   és a 2 állatos korlátot alkalmazza (ez csak appoldali). Fiókkal a csomag a szervertől jön ({task:'plan'}, naponta egyszer);
   ismeretlen állapotnál (hiba, offline, még nincs válasz) nem korlátoz. Fiók nélkül a dátum dönt (PLAN_START után 2 állat). */
const PLAN_START=null,PLAN_PETS=2,PLAN_PETS_MAX=10,PLAN_LS='petvia.plan'; /* okt. 28.: a prémium csomagban is legfeljebb 10 állat (Csaba döntése) */
const planOn=()=>!!PLAN_START&&iso(today())>=PLAN_START;
let plan=(()=>{try{const r=JSON.parse(localStorage.getItem(PLAN_LS)||'null');return r&&typeof r==='object'?r:null}catch(e){return null}})(),planBusy=false;
const planSave=()=>{try{if(plan)localStorage.setItem(PLAN_LS,JSON.stringify(plan));else localStorage.removeItem(PLAN_LS)}catch(e){}};
const planClear=()=>{plan=null;planSave()};
/* érvényes csomagállapot: csak ha él a kapcsoló, a belépett fiókhoz tartozik és a szerver is élőnek mondja */
const planCur=()=>planOn()&&cloud.uid&&plan&&plan.uid===cloud.uid&&plan.live===true?plan:null;
const monday=()=>{const d=today();d.setDate(d.getDate()-((d.getDay()+6)%7));return iso(d)};
const monthKey=()=>iso(today()).slice(0,7);   /* okt. 27.: a havi keret hónapja (ÉÉÉÉ-HH) */
const dayDiff=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s||''));return m?Math.round((new Date(+m[1],m[2]-1,+m[3])-today())/864e5):null};
const huDate=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s||''));return m?new Date(+m[1],m[2]-1,+m[3]).toLocaleDateString('hu-HU',{year:'numeric',month:'long',day:'numeric'}):''};
async function planGet(force){
  if(!planOn()||!CFG_OK||!cloud.sb||!cloud.uid||planBusy||navigator.onLine===false)return;
  if(!force&&plan&&plan.uid===cloud.uid&&plan.day===iso(today()))return;
  const uid=cloud.uid;planBusy=true;
  try{let tok='';try{const r=await cloud.sb.auth.getSession();tok=(r.data&&r.data.session&&r.data.session.access_token)||''}catch(e){}
    if(!tok)return;
    const res=await fetch(AI_URL,{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tok},body:JSON.stringify({task:'plan'})});
    const j=await res.json().catch(()=>null),q=j&&j.ok===true&&j.plan;
    if(!res.ok||!q||typeof q!=='object'||cloud.uid!==uid)return;
    const okD=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)?x:null;
    plan={uid,day:iso(today()),live:q.live===true,tier:['free','trial','premium','test'].includes(q.tier)?q.tier:'free',per:['week','month'].includes(q.per)?q.per:'day',
      limit:Number.isInteger(q.limit)&&q.limit>=0?q.limit:null,left:Number.isInteger(q.left)&&q.left>=0?q.left:null,phase_end:okD(q.phase_end),ends:okD(q.ends),resets:okD(q.resets)};
    planSave();
    if(plan.live&&plan.per==='week'&&plan.left!==null){aiAcct();aiRate.wleft=plan.left;aiRate.wk=monday();aiRateSave()}
    else if(plan.live&&plan.per==='month'&&plan.left!==null){aiAcct();aiRate.mleft=plan.left;aiRate.mo=monthKey();aiRateSave()}   /* okt. 27.: prémium havi keret */
    else if(plan.live&&plan.per==='day'&&plan.left!==null&&plan.tier!=='test')aiLeftSet(plan.left);
    if(j.unl===true||plan.tier==='test')aiUnlSet();
    if(planCur())soft();
  }catch(e){}finally{planBusy=false}}
/* lejárt az ingyenes Tanácsadó (heti 0-s keret vagy elmúlt a vége) – fizetés még nincs, ezért semleges üzenet */
const planLapsed=()=>{const q=planCur();if(!q||q.tier!=='free')return false;if(q.limit===0)return true;const d=dayDiff(q.ends);return d!==null&&d<=0};
const lapseHtml=()=>`<div class="composer lapse"><p class="pleft">Az ingyenes Tanácsadó-időszakod lejárt. Az app többi része továbbra is ingyenesen használható.</p></div>`;
/* 2 állatos korlát: csak új állat felvételét tiltja; a meglévők maradnak és szerkeszthetők */
const petCapped=()=>{if(!planOn()||S.pets.length<PLAN_PETS)return false;if(S.pets.length>=PLAN_PETS_MAX)return true;
  if(!cloud.uid)return true;
  aiAcct();if(aiRate.unl===true)return false;
  const q=planCur();return!!q&&q.tier==='free'};
const capSheet=()=>openSheet(`<h2>Új állat felvétele</h2><p>${S.pets.length>=PLAN_PETS_MAX?`Legfeljebb ${PLAN_PETS_MAX} állatot kezelhetsz.`:`Az ingyenes csomagban ${PLAN_PETS} állatot kezelhetsz.`} A meglévő állataid megmaradnak, és továbbra is szerkesztheted őket.</p><button class="btn ghost" data-act="close">Bezárás</button>`);
/* tesztfiók (okt. 18.): ha a szerver 'unl: true'-t küld, nincs napi keret, és az óránkénti 100; ezt csak a szerver dönti el (UNLIMITED_UIDS),
   az itt tárolt jelzés csak a kijelzéshez és a kliensoldali óránkénti számlálóhoz kell. */
const aiHour=()=>aiRate.unl===true?AI_HOUR_UNL:AI_HOUR;
let aiRate=(()=>{try{const r=JSON.parse(localStorage.getItem('petvia.ai')||'{}');return r&&typeof r==='object'?r:{}}catch(e){return{}}})();
const aiRateSave=()=>{try{localStorage.setItem('petvia.ai',JSON.stringify(aiRate))}catch(e){}};
/* okt. 24. (2): a helyi keret, a tiltás és a tesztfiók-jelzés fiókonként él (eddig eszközönként: a szünet átjött a másik fiókra).
   Csak kijelzés és előszűrés – a valódi keretet és tiltást a szerver fiókonként tartja (petlife_gate2, petlife_strike). */
const aiAcct=()=>{const u=(typeof cloud!=='undefined'&&cloud.uid)||'';if(aiRate.uid!==u){aiRate={uid:u};aiRateSave()}};
function aiLimit(){aiAcct();const now=Date.now();aiRate.t=(Array.isArray(aiRate.t)?aiRate.t:[]).filter(x=>now-x<36e5&&x<=now);
  if(aiRate.until&&now<aiRate.until)return{code:'blocked',until:aiRate.until};
  if(aiRate.t.length&&now-aiRate.t[aiRate.t.length-1]<AI_GAP)return{code:'too_fast'};
  if(aiRate.t.length>=aiHour())return{code:'hourly_limit'};return null}
const aiMark=()=>{aiAcct();aiRate.t=[...(aiRate.t||[]),Date.now()].slice(-aiHour());aiRateSave()};
/* napi keret (okt. 17.): a mára maradt kérdések számát a szerver adja (left); itt csak megjelenítjük, a keretet a szerver tartja be */
const aiLeftSet=n=>{aiAcct();if(Number.isInteger(n)&&n>=0){aiRate.left=n;aiRate.leftDay=iso(today());aiRate.unl=false;aiRateSave()}};
const aiUnlSet=()=>{aiAcct();aiRate.unl=true;aiRate.left=null;aiRate.leftDay='';aiRateSave()};
const aiLeft=()=>(aiAcct(),aiRate.leftDay===iso(today())&&Number.isInteger(aiRate.left)?aiRate.left:null);
const aiLeftHtml=()=>{if(!cloud.uid)return'';aiAcct();if(aiRate.unl===true)return'<p class="pleft">Tesztfiók: nincs napi keret.</p>';
  const q=planCur();
  if(q&&q.per==='week'){const n=aiRate.wk===monday()&&Number.isInteger(aiRate.wleft)?aiRate.wleft:null,d=dayDiff(q.ends);
    const a=n===null?'':n?`Ezen a héten még ${n} kérdésed van.`:'Ezen a héten elfogytak az ingyenes kérdéseid. Hétfőtől újra kérdezhetsz.';
    const b=d!==null&&d>0?` Az ingyenes Tanácsadó még ${d} napig érhető el.`+(q.phase_end&&q.phase_end!==q.ends&&dayDiff(q.phase_end)>0?` ${huDate(q.phase_end)} után heti 2 kérdés.`:''):'';
    return a||b?`<p class="pleft${n===0?' none':''}">${(a+b).trim()}</p>`:''}
  /* okt. 27.: prémium havi keret (havi 300, napi korlát nélkül) */
  if(q&&q.per==='month'){const n=aiRate.mo===monthKey()&&Number.isInteger(aiRate.mleft)?aiRate.mleft:null;if(n===null)return'';
    return`<p class="pleft${n?'':' none'}">${n?`Ebben a hónapban még ${n} kérdésed van.`:ERR.monthly_limit}</p>`}
  if(q&&q.limit){const n=aiLeft();if(n===null)return'';return`<p class="pleft${n?'':' none'}">${n?`Ma még ${n} kérdésed van.`:`Mára elfogyott a napi ${q.limit} kérdésed. Holnap újra kérdezhetsz.`}</p>`}
  const n=aiLeft();if(n===null)return'';return`<p class="pleft${n?'':' none'}">${n?`Ma még ${n} kérdésed van.`:`Mára elfogyott a napi ${AI_DAY} kérdésed. Holnap újra kérdezhetsz.`}</p>`};
const AI_NEUTRAL='Most nem tudok válaszolni, próbáld újra később.';
/* nov. 13. (A3): ha a szerver kimenet-ellenőrzése eldobja a választ, vészhelyzetben se maradjon útmutatás nélkül a felhasználó */
const AI_OUT_SAFE='Most nem tudok részletes választ adni. Ha az állatodnál sürgős tünetet látsz (légzési nehézség, görcs, remegés, mérgezés gyanúja, erős vérzés), azonnal vidd állatorvoshoz vagy ügyeletre.';
/* nov. 19. (Csaba): az eldobott válasz tartalékszövege igazodjon a kérdéshez – vészhelyzeti útmutatás csak tünetre utaló kérdésnél
   (tünetvizsgálat, vagy a chatkérdésben tünetszó). Kétes esetben a vészhelyzeti szöveg marad (biztonság > kényelem). */
const AI_OUT_FOOD='Most nem tudok személyre szabott tápajánlást adni. Próbáld újra később, addig a lenti ajánlott eleségek között nézelődhetsz.';
const AI_OUT_TASK='Most nem tudok részletes választ adni. Próbáld újra később.';
const AI_OUT_CHAT='Erre most nem tudok részletes választ adni. Próbáld meg másképp megfogalmazni, vagy kérdezz újra később.';
const AI_SYM_RE=/h[áa]ny(ik|t|[áa]s|tak|nak)|[öo]klend|hasmen|v[ée]r(es|ez|z|e\b|\b)|g[öo]rcs|remeg|r[áa]ngat|nem (eszik|iszik|evett|ivott)|m[ée]rgez|megev|lenyel|liheg|fullad|nehezen l[ée]le?gz|s[áa]nt|f[áa]j(dalm|ik|t\b|nak)|f[áa]j\b|beteg|\bl[áa]z(as|a|at|ban)?\b|[áa]jul|eszm[ée]letlen|b[ée]nul|duzzad|s[ée]r[üu]l|\bseb(e|ek|es)?\b|nyálaz|nyalaz|t[áa]ntorog|feszes has|puffad/i;
const aiOutTxt=ctx=>!ctx?AI_OUT_SAFE:ctx.key?(ctx.key.startsWith('sym:')?AI_OUT_SAFE:ctx.key==='food'||ctx.key==='prod_tap'?AI_OUT_FOOD:AI_OUT_TASK):typeof ctx.q==='string'?(AI_SYM_RE.test(ctx.q)?AI_OUT_SAFE:AI_OUT_CHAT):AI_OUT_SAFE;
const ERR={app_only:'A Tanácsadó a Petavira Android-appban érhető el.',app_restart:'Az app igazolását frissíteni kell: indítsd újra az appot, utána a Tanácsadó újra válaszol.',short:'Írd le bővebben, mire vagy kíváncsi, pl. „Hány gramm tápot adjak naponta?”',login:'A Tanácsadó fiókkal használható. Lépj be a Beállításokban (jobb felső gomb), a Fiók résznél.',session_expired:'Lejárt a belépésed. Lépj be újra a Beállításokban (jobb felső gomb), majd küldd el újra a kérdést.',offline:'Nincs internetkapcsolat. A Tanácsadóhoz kapcsolat kell.',
  daily_limit:`Mára elfogyott a napi ${AI_DAY} kérdésed. Holnap újra kérdezhetsz.`,hourly_limit:'Ebben az órában elérted a kérdéskeretet. Próbáld újra később.',
  /* okt. 21.: díjcsomag szerinti keret (a szerver PLAN_START után küldi) és a napi globális ingyenes keret */
  weekly_limit:'Ezen a héten elfogytak az ingyenes kérdéseid. Hétfőtől újra kérdezhetsz.',monthly_limit:'Ebben a hónapban elfogytak a Tanácsadó-kérdéseid. A következő hónap 1-jétől újra kérdezhetsz.',plan_ended:'Az ingyenes Tanácsadó-időszakod lejárt.',free_busy:'Ma már nagyon sokan kérdeztek, ezért az ingyenes Tanácsadó szünetel. Holnap újra kérdezhetsz.',too_fast:'Várj néhány másodpercet a következő kérdéssel.',
  refused:'Ebben nem tudok segíteni. Kisállattartásról kérdezz, például a táplálásáról, az egészségéről vagy a tartásáról.',blocked:'A Tanácsadó néhány percre szünetel. Próbáld újra később.',
  /* nov. 12. (A kör, J4): ember egészségéről szóló kérdés – a szerver strike nélkül elutasítja, az OpenAI-válaszolóhoz nem jut el */
  human:'Emberek egészségéről nem adhatok tanácsot. Az állatoddal kapcsolatban szívesen segítek.',
  dup:'Ezt a kérdést az előbb már elküldted.',consent:'A Tanácsadó használatához előbb fogadd el a fenti tájékoztatót.',rate_limited:AI_NEUTRAL,setup:AI_NEUTRAL,none:AI_NEUTRAL,output:AI_OUT_SAFE,def:AI_NEUTRAL};
const aiErrText=(e,ctx)=>{const c=e&&ERR[e.code]?e.code:'def';if(c==='output'){console.warn('[Tanácsadó]','output',e&&e.detail||'');return aiOutTxt(ctx)}{const q=planCur();if(c==='daily_limit'&&q&&q.per==='day'&&q.limit)return`Mára elfogyott a napi ${q.limit} kérdésed. Holnap újra kérdezhetsz.`}if(['def','setup','none','output','rate_limited'].includes(c))console.warn('[Tanácsadó]',e&&e.code,e&&e.detail||'');
  return c==='blocked'&&e.until&&isFinite(new Date(e.until))?`A Tanácsadó ${new Date(e.until).toLocaleTimeString('hu-HU',{hour:'2-digit',minute:'2-digit'})}-ig szünetel. Próbáld újra később.`:ERR[c]};
/* az állat adatai: csak kiválasztott értékek és szűrt mezők; a gazda szabad szövege rövidítve, külön (notes) megy, és a szerveren ellenőrzés után kerül az AI elé */
function aiPayload(p,task,x={}){
  const st=stageOf(p),items=buildItems(p),size=sizeOf(p),done=items.filter(i=>i.done).sort((a,c)=>a.done.date<c.done.date?-1:1);
  const due=dueList(p,items).map(i=>`- ${i.m.t}${i.unknown?'':' ('+iso(i.date)+')'}`),or=a=>a.length?a:['- nincs bejegyzés'];
  const w=recs(p,'w').slice(0,5).map(e=>`- ${e.date}: ${wTxt(p,e.kg)}`),pa=recs(p,'par').slice(0,4).map(e=>`- ${e.date}: ${PAR_SHORT[e.ptype]||'kezelés'}`);
  const profile=[`Mai dátum: ${iso(today())}`,'Az állat profilja:',`- Név: ${clean(p.name)||'nincs megadva'}`,`- Faj: ${clean(speciesLabel(p))} (fajcsoport: ${GROUPS[grp(p)].n.toLowerCase()})`,`- Fajta: ${clean(breedLabel(p))||'nincs megadva'}`,
    size?`- Méret: ${SIZE_HU[size]}`:null,`- Életkor: ${fmtAge(p)} (születési dátum: ${p.birth}${p.est?', becsült':''})`,`- Életszakasz: ${st?stHU(p,st):'ennél a fajnál nincs meghatározva'}`,
    `- Ivar: ${{him:'hím',nosteny:'nőstény'}[p.sex]||'nincs megadva'}`,grp(p)==='emlos'||grp(p)==='egyeb'?`- Ivartalanított: ${p.neutered||'nincs megadva'}`:null,
    grp(p)==='hal'?`- Állomány: ${p.count||'?'} db, ${p.tankL?fmtKg(p.tankL):'?'} literes akvárium`:noWeight(p)?null:`- Súly: ${p.weight?wTxt(p,p.weight):'nincs megadva'}`,
    stockAi(p),'Megtörtént mérföldkövek:',...or(done.slice(-15).map(i=>`- ${i.done.date}: ${i.m.t}`)),'Esedékes teendők:',...(due.length?due.slice(0,8):['- nincs']),'Súlymérések:',...or(w),'Parazita elleni kezelések:',...or(pa)]
    .filter(x=>x!==null).map(s=>aiClean(s,200)).filter(Boolean).slice(0,60);
  const notes=[...done.filter(i=>i.done.note).slice(-3).map(i=>`${i.done.date} ${i.m.t}: ${i.done.note}`),
    ...S.events.filter(e=>e.petId===p.id&&e.kind==='own').sort((a,c)=>a.date<c.date?-1:1).slice(-5).map(e=>`${e.date} saját esemény: ${e.title}${e.note?' – '+e.note:''}`),
    ...recs(p,'sym').slice(0,5).reverse().map(e=>`${e.date} tünet: ${e.text} (${SEV[e.sev]||'nincs besorolva'})`),
    ...recs(p,'par').filter(e=>e.product).slice(0,3).map(e=>`${e.date} készítmény: ${e.product}`)].map(noteClean).filter(Boolean).slice(-16);
  const brands=foods(p).length||prodOf(p)?brandList(p).split('; ').map(s=>aiClean(s,60)).filter(Boolean).slice(0,80):[];
  return Object.assign({task,profile,notes,brands,guide:aiGuide(p)},x)}
/* az app forrásokból összeállított útmutatójának lényege (etetés, célértékek, fajlap): a Tanácsadó erre támaszkodik.
   A sorok a klienstől jönnek, ezért a szerveren ezek is átmennek az ellenőrző hívásen. */
function aiGuide(p){
  const out=[],st=stageOf(p),txt=s=>{let t=String(s??''),o;do{o=t;t=t.replace(/<[^>]*>/g,'')}while(t!==o);return t.replace(/\s+/g,' ').trim()};   /* CodeQL #1: ismételt tagtörlés, amíg változik (csak sima szöveg megy a szerverre, HTML-ként sehol nem jelenik meg) */
  const add=(pre,s)=>{s=txt(s);if(!s)return;let t=pre+s;while(t.length>400){let i=t.lastIndexOf('. ',398);if(i<100)i=398;out.push(t.slice(0,i+1).trim());t=t.slice(i+1).trim()}out.push(t)};
  /* v105 (#52): a „Tudtad?” érdekesség a Tanácsadónak is (az <app_utmutato> sorai között, a lista elején, hogy a 40-es korlát ne vágja le) */
  const TD=TUDTAD[p.species];if(TD)add('Érdekesség a fajról (forrás: Etymonline): ',TD.t);
  const F=FOOD[gkey(p)];
  if(F){(F.base||[]).forEach(x=>add('Étrend: ',x));
    const fq=(F.freq&&st&&F.freq[st])||F.freqAll;if(fq)add(`Etetési gyakoriság${F.freq&&st?` (${stHU(p,st).toLowerCase()} korban)`:''}: `,fq);
    if(F.bad&&F.bad.length)add('Tilos vagy kerülendő ételek: ',F.bad.join('; '));
    if(F.extra)add('Jó tudni az etetésről: ',F.extra)}
  const T=TERRA[gkey(p)];
  if(T){const g=['hot','cool','water','hum'].filter(f=>T[f]).map(f=>`${tLabel(p,f).toLowerCase()} ${tGoal(T[f])} ${TF[f][1]}`);
    const n=[T.night&&`levegő ${tGoal(T.night)} °C`,T.nwater&&`víz ${tGoal(T.nwater)} °C`,T.nhum&&`páratartalom ${tGoal(T.nhum)} %`].filter(Boolean);
    if(g.length)add(`${grp(p)==='hal'||kitOf(p)==='vizi'?'Akvárium':'Terrárium'} célértékei nappal: `,g.join('; ')+(n.length?`; éjjel: ${n.join('; ')}`:'')+'.');
    if(T.note&&!/útmutató/.test(T.note))add('Megjegyzés a célértékekhez: ',T.note)}
  /* a Tartás fül összes kártyája az aktuális életszakaszra (kézbevétel, társak, vedlés, telelés…) */
  const C=CARE[gkey(p)];if(C&&C.g)(C.g.all||C.g[st]||[]).forEach(c=>add('Tartás – '+c[0]+': ',c[1]));
  /* a tartási útmutatóból a környezet kártyái (a Terrárium/Otthon fülről) */
  (HOME[gkey(p)]||[]).filter(c=>/^(Terrárium|Akvárium|Tartály|Hőmérséklet|Vízhőmérséklet|Páratartalom|Páratartalom és permetezés|Víz|Vízminőség|Aljzat)$/.test(c[0])).forEach(c=>add(c[0]+': ',c[1]));
  const fx=fishOf(p);
  if(fx)[['Halfaj',fx.n],['Kifejlett méret',fx.cm],['Akvárium',fx.tank],['Viselkedés és társak',fx.soc],['Eleség',fx.feed],['Növények',fplantT(fkey(p))],['Jó tudni',fx.note],['Általános',fx.gen]].forEach(([k,v])=>v&&add(k+': ',v));
  if(grp(p)==='hal'){const G=wGoals(p),l=Object.keys(G).filter(k=>WF[k]).map(k=>`${WF[k][2]} ${wGoal(k,G[k])}${WF[k][1]?' '+WF[k][1]:''}`);if(l.length)add('Vízértékek célja: ',l.join('; ')+'.')}
  return out.map(s=>aiClean(s,400)).filter(Boolean).slice(0,40)}
/* ---------- hívás a szerveroldali függvényen át ----------
   A kérés a belépett felhasználó nevében megy; a rendszerprompt és az AI-kulcs a szerveren van.
   Válasz: {"t":"szöveg","cut":false,"sig":"…","qsig":"…"}; az aláírás nélküli előzményt a szerver figyelmen kívül hagyja. */
const AI_URL=SB_URL.replace(/\/$/,'')+'/functions/v1/advisor';
const aiGate=()=>CFG_OK&&!cloud.uid&&cloud.state!=='pending';
/* ---------- nov. 23. (Z9, 1. kör): Play Integrity híd és csatorna ----------
   Az Android-app (versionCode 3-tól) postMessage-csatornát nyit (Chrome 115+ TWA, Digital Asset Links), és kérésre Play Integrity-tokent ad.
   A token ellenőrzése CSAK a szerveren van (Google-visszafejtés); a kliens semmit nem dönt el, csak továbbítja. A csatorna (twa / twa_old / web)
   csak a naplóhoz kell, nem bizonyíték. Siker után a szerver 1 órás, fiókhoz kötött igazolást (att) ad, ezt a böngészőfül megjegyzi.
   Biztonság: csak a saját originről jövő, a megbeszélt jelszavas első üzenet nyithat csatornát; a válasz formátuma szigorúan ellenőrzött. */
const PI_PKG='com.csabastudio.petavira',PI_HELLO='petavira-bridge-1',PI_TOK=/^[A-Za-z0-9_\-.=]{20,8000}$/,PI_ATT=/^a1\.[0-9a-z]{1,12}\.[A-Za-z0-9_-]{43}$/;
let piPort=null,piSeq=0,piAtt=null,piLaunch=PI_LAUNCH?{...PI_LAUNCH}:null,piXing=false,piDiag=PI_DIAG?{...PI_DIAG}:null;const piWait=new Map();
/* Z10: az indítási token legfeljebb 30 percig váltható be (a szerver is ennyit fogad el) */
const PI_LAUNCH_MS=29*60e3,PI_RESTART='intent://petavira.csabastudio.com/?pv_pi=1#Intent;scheme=https;package='+PI_PKG+';end';
try{if(PI_V3)sessionStorage.setItem('pv_twa','3');else if(String(document.referrer||'').startsWith('android-app://'+PI_PKG)&&sessionStorage.getItem('pv_twa')!=='3')sessionStorage.setItem('pv_twa','1')}catch(e){}
/* Z10: az igazolás 12 óráig él, és az app 6 óránként kér új tokent → az app újraindítását is túl kell élnie: localStorage (fiókhoz kötött) */
try{const raw=localStorage.getItem('pv_att')||sessionStorage.getItem('pv_att'),a=JSON.parse(raw||'null');if(a&&typeof a.uid==='string'&&typeof a.att==='string'&&PI_ATT.test(a.att)&&Number.isFinite(a.exp)&&a.exp>Date.now())piAtt=a;sessionStorage.removeItem('pv_att')}catch(e){}
addEventListener('message',ev=>{
  if(piPort||ev.origin!==location.origin||ev.data!==PI_HELLO||!ev.ports||!ev.ports[0])return;
  piPort=ev.ports[0];
  piPort.onmessage=m=>{let d=m.data;if(typeof d==='string'){try{d=JSON.parse(d)}catch(e){return}}
    if(!d||d.t!=='pi'||!Number.isInteger(d.id)||!piWait.has(d.id))return;
    const f=piWait.get(d.id);piWait.delete(d.id);f(typeof d.tok==='string'&&PI_TOK.test(d.tok)?d.tok:'')}});
const piChan=()=>{if(piPort||PI_V3)return'twa';try{const v=sessionStorage.getItem('pv_twa');return v==='3'?'twa':v==='1'?'twa_old':'web'}catch(e){return'web'}};
const piAttOk=()=>!!(piAtt&&piAtt.uid===cloud.uid&&piAtt.exp>Date.now()+60e3);
const piLaunchOk=()=>!!(piLaunch&&Math.abs(Date.now()-piLaunch.pts)<PI_LAUNCH_MS);
/* egyszer használható: kiadás után törlődik (a szerver is csak egyszer fogadja el) */
const piLaunchTake=()=>{if(!piLaunchOk()){piLaunch=null;return null}const l=piLaunch;piLaunch=null;return{pit:l.pit,pin:l.pin,pts:l.pts,pk:'l'}};
const piB64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
/* a kéréshez kötött token: requestHash = base64url(SHA-256('petavira-pi-v1|uid|pin|pts')) – a szerver ugyanígy számolja */
/* v76: az okkód egyszer, a következő kérésben (kérdés vagy {task:'att'}) */
const piDiagTake=()=>{const d=piDiag;piDiag=null;return d||{}};
async function piFields(){const f={ch:piChan(),...piDiagTake()};
  if(piAttOk()){f.att=piAtt.att;return f}
  const l=piLaunchTake();if(l)return Object.assign(f,l);   /* Z10: indítási token */
  if(!piPort||!(window.crypto&&crypto.subtle))return f;
  try{const pin=piB64u(crypto.getRandomValues(new Uint8Array(24))),pts=Date.now();
    const h=piB64u(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('petavira-pi-v1|'+String(cloud.uid).toLowerCase()+'|'+pin+'|'+pts)));
    const id=++piSeq,tok=await new Promise(res=>{piWait.set(id,res);setTimeout(()=>{if(piWait.delete(id))res('')},6000);
      try{piPort.postMessage(JSON.stringify({t:'pi',id,h}))}catch(e){piWait.delete(id);res('')}});
    if(tok)Object.assign(f,{pit:tok,pin,pts})}catch(e){}
  return f}
function piAttSave(j){if(!j||typeof j.att!=='string'||!PI_ATT.test(j.att))return;
  piAtt={uid:cloud.uid,att:j.att,exp:parseInt(j.att.split('.')[1],36)*1000};try{localStorage.setItem('pv_att',JSON.stringify(piAtt))}catch(e){}}
/* Z10: újraindítás az Androidos indítón át (?pv_pi=1 → az app a 6 órás szabálytól függetlenül új tokent kér); csak az appban, kérdés után */
let piAsked=0;
function piRestartAsk(){if(Date.now()-piAsked<6e4)return;piAsked=Date.now();
  setTimeout(()=>{if(confirm('A Tanácsadóhoz frissíteni kell az app igazolását. Újraindítod most az appot?'))location.href=PI_RESTART},300)}
function piAttDrop(){piAtt=null;try{localStorage.removeItem('pv_att');sessionStorage.removeItem('pv_att')}catch(e){}}
/* Z10: belépés után azonnal beváltja az indítási tokent igazolásra ({task:'att'} – nincs AI-hívás, nem fogy a keret).
   Hiba esetén csendben marad: a token egyszer használható, az első kérdés úgyis jelzi, ha nincs igazolás. */
async function piExchange(){
  if(piXing||!CFG_OK||!cloud.sb||!cloud.uid||piAttOk()||!piLaunchOk()||navigator.onLine===false)return;
  piXing=true;
  try{let tok='';try{const r=await cloud.sb.auth.getSession();tok=(r.data&&r.data.session&&r.data.session.access_token)||''}catch(e){}
    const l=tok&&piLaunchTake();if(!l)return;
    const res=await fetch(AI_URL,{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tok},body:JSON.stringify({task:'att',ch:piChan(),...l,...piDiagTake()})});
    let j={};try{j=await res.json()}catch(e){}
    if(res.ok)piAttSave(j)}
  catch(e){}finally{piXing=false}}
async function aiCall(body,{signal}={}){
  if(!CFG_OK||!cloud.sb)throw{code:cloud.state==='pending'?'def':'none'};
  if(!cloud.uid)throw{code:'login'};
  if(navigator.onLine===false)throw{code:'offline'};
  const lim=aiLimit();if(lim)throw lim;
  let tok='';try{const r=await cloud.sb.auth.getSession();tok=(r.data&&r.data.session&&r.data.session.access_token)||''}catch(e){}
  if(!tok)throw{code:'session_expired'};
  aiMark();
  const pf=await piFields();   /* Z9: csatorna + Play Integrity (a hívó objektuma nem változik) */
  let res;try{res=await fetch(AI_URL,{method:'POST',signal,headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tok},body:JSON.stringify({...body,...pf})})}
  catch(e){throw{code:e&&e.name==='AbortError'?'cancelled':'offline'}}
  let j={};try{j=await res.json()}catch(e){if(e&&e.name==='AbortError')throw{code:'cancelled'}}
  piAttSave(j);if(j&&j.code==='app_only'){piAttDrop();if(piChan()!=='web'){j.code='app_restart';piRestartAsk()}}   /* Z10: az appban újraindítással új token */
  if(j&&j.unl===true)aiUnlSet();else if(j&&typeof j.left==='number'&&j.per!=='week'&&j.per!=='month')aiLeftSet(j.left);
  else if(j&&Number.isInteger(j.left)&&j.left>=0&&j.per==='month'){aiAcct();aiRate.mleft=j.left;aiRate.mo=monthKey();aiRateSave()}   /* havi keret (okt. 27.) */
  else if(j&&Number.isInteger(j.left)&&j.left>=0&&j.per==='week'){aiAcct();aiRate.wleft=j.left;aiRate.wk=monday();aiRateSave()}   /* heti keret (3. kör) */
  if(j&&j.code==='plan_ended'&&plan&&plan.uid===cloud.uid){plan.limit=0;plan.left=0;planSave()}
  if(!res.ok||!j||typeof j.t!=='string'){j=j||{};
    if(j.code==='blocked'){aiAcct();aiRate.until=+new Date(j.until)||Date.now()+3e5;aiRateSave()}
    throw{code:typeof j.code==='string'&&ERR[j.code]?j.code:res.status===401?'session_expired':'def',detail:typeof j.detail==='string'?j.detail:String(res.status),until:j.until}}
  return{text:j.t,truncated:!!j.cut,sig:typeof j.sig==='string'?j.sig:'',qsig:typeof j.qsig==='string'?j.qsig:'',skip:skipN(j.skip)}}
/* nov. 12. (A kör, D3): ennyi naplóbejegyzést nem adott át a szerver az AI-nak, mert személyes (emberi) egészségadat volt benne */
function skipN(v){return Number.isInteger(v)&&v>0&&v<=16?v:0}
const skipHtml=n=>(n=skipN(n))?`<small class="disc">${n===1?'Egy naplóbejegyzést':n+' naplóbejegyzést'} nem adtam át, mert személyes egészségadat volt benne.</small>`:'';
/* hozzájárulás: az első AI-kérés előtt egyszer (a chatben a beszélgetés tetején, máshol felugró lapon) */
let aiPending=null;
/* hozzájárulás a Tanácsadóhoz (4. változat, 2026. okt. 24.: csak 18 év felett – az egész app 18+;
   a korábbi, 16 éves elfogadás nem elég, mindenkinek egyszer újra el kell fogadnia) */
const AI_CONSENT_V=4;
const aiAgreed=()=>(S.settings.aiConsentV|0)>=AI_CONSENT_V&&!!S.settings.aiConsent;
const consentText=p=>`<p>A Tanácsadó mesterséges intelligenciával (az OpenAI szolgáltatásával) válaszol. Ehhez a kérdésed, az előző néhány üzenet és ${esc(petName(p))} adatai (név, faj, fajta, kor, ivar, súly, a rögzített mérföldkövek, kezelések és naplóbejegyzések rövidített szövege) a Petavira szerverén át az OpenAI-hoz kerülnek. Az OpenAI ezeket nem használja modelltanításra, és legfeljebb 30 napig őrzi meg.</p><p>Ne írj a kérdésbe vagy a naplóba személyes adatot (például nevet, címet, telefonszámot, a saját vagy más ember egészségügyi adatát). Az e-mail-címet, a telefonszámot, a linket és a bankszámlaszámot az app küldés előtt kitakarja. A hozzájárulást a Beállítások → Adatkezelési tájékoztató oldalon bármikor visszavonhatod.</p>${ageHtml('','aiAge')}${privLinkHtml('privFromAi')}<p class="err aiAgeErr" role="alert" hidden>Jelöld be, hogy elmúltál 18 éves.</p><p class="sub">A Tanácsadó nem állatorvos: a válaszai tájékoztató jellegűek. ${DISC}</p>`;
const consentCard=p=>`<div class="card" id="aiConsent" style="margin-bottom:12px"><b>Mielőtt kérdezel</b>${consentText(p)}<button class="btn" data-act="aiOk">Elfogadom az adattovábbítást</button></div>`;
function aiConsent(fn){if(aiAgreed()){fn();return}aiPending=fn;openSheet(`<h2>Mielőtt kérdezel</h2>${consentText(pet())}<button class="btn" data-act="aiOk">Elfogadom az adattovábbítást</button><button class="btn ghost" data-act="close">Mégse</button>`)}
/* ---------- „Válasz jelentése” (okt. 17.; Google Play: generatív AI – appon belüli jelentés) ----------
   A szerver csak az általa aláírt választ fogadja el (sig); a jelentés nem számít a napi kérdéskeretbe, és nem hívja az OpenAI-t.
   A szerverre csak a válasz szövege, az ok, a feladat neve és a faj kulcsa megy; a kérdés, a név és az állat adatai nem.
   Aláírás nélküli (régi) válasznál nincs gomb. A tárolt szöveget a szerver is kitakarja; 90 nap után törlődik. */
const REP_R=[['harmful','Veszélyes tanács'],['wrong','Téves információ'],['offensive','Sértő vagy nem helyénvaló'],['offtopic','Nem a témához tartozik'],['other','Egyéb']];
const REP_ERR={report_limit:'Mára elérted a jelentések számának korlátját. Holnap újra jelenthetsz.',session_expired:ERR.session_expired,login:ERR.login,offline:ERR.offline};
let repState={ref:'',err:''},repBusy=false;
function repItem(ref){const p=pet();if(!p||!ref)return null;const i=ref.indexOf(':'),t=ref.slice(0,i),k=ref.slice(i+1);
  if(t==='c'){const m=chatLog(p).find(x=>x.r==='a'&&String(x.ts)===k);return m&&{o:m,kind:'chat',set:()=>{m.rep=1;save('chat')}}}
  if(t==='b'){const r=(S.ai[p.id]||{})[k];return r&&{o:r,kind:k.startsWith('prod_')?'prod':k,set:()=>{r.rep=1;save('chat')}}}
  if(t==='s'){const e=S.events.find(x=>x.id===k&&x.petId===p.id);return e&&e.ai&&{o:{t:e.ai,sig:e.aiSig},kind:'sym',set:()=>{e.aiRep=1;save()}}}
  return null}
function repHtml(ref,o){
  if(!o||!o.sig||aiGate())return'';
  if(o.rep)return'<small class="repok" tabindex="-1">Jelentve. Köszönjük, átnézzük.</small>';
  if(repState.ref!==ref)return`<button type="button" class="lnk repl" data-act="repOpen" data-ref="${esc(ref)}">Válasz jelentése</button>`;
  return`<div class="repbox" role="group" aria-labelledby="repT"><p id="repT">Mi a gond ezzel a válasszal?</p><div class="reps">${REP_R.map(([k,t])=>`<button type="button" data-act="repSend" data-r="${k}"${repBusy?' disabled':''}>${t}</button>`).join('')}<button type="button" data-act="repClose" data-ref="${esc(ref)}"${repBusy?' disabled':''}>Mégse</button></div>`
   +(repState.err?`<p class="err" role="alert" style="margin:8px 0 0">${esc(repState.err)}</p>`:'')
   +'<p class="sub">A válasz szövege (személyes adat nélkül) a Petavirához kerül, hogy javíthassuk a Tanácsadót; 90 napig őrizzük. A kérdésed és az állatod adatai nem.</p></div>'}
function repRedraw(ref,focus){if(String(ref).startsWith('c:'))redrawChat();else render();
  /* a fókusz a panelre (első ok), illetve küldés után a „Jelentve” szövegre kerül, hogy billentyűzettel és felolvasóval se vesszen el */
  if(focus){const b=document.querySelector('.repbox button')||[...document.querySelectorAll('.repok')].pop();b&&b.focus({preventScroll:true})}}
async function repSend(reason){
  const ref=repState.ref,it=repItem(ref);if(!it||repBusy||!REP_R.some(r=>r[0]===reason))return;
  const done=err=>{repBusy=false;if(err)repState.err=err;else{repState={ref:'',err:''};it.set();toast('Köszönjük, a jelentést megkaptuk.')}repRedraw(ref,!err)};
  if(!CFG_OK||!cloud.sb||!cloud.uid)return done(ERR.login);
  if(navigator.onLine===false)return done(ERR.offline);
  let tok='';try{const r=await cloud.sb.auth.getSession();tok=(r.data&&r.data.session&&r.data.session.access_token)||''}catch(e){}
  if(!tok)return done(ERR.session_expired);
  repBusy=true;repState.err='';repRedraw(ref);
  let res,j={};try{res=await fetch(AI_URL,{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY,Authorization:'Bearer '+tok},body:JSON.stringify({task:'report',answer:it.o.t,sig:it.o.sig,reason,kind:it.kind,sp:String(pet().species||'').slice(0,40)})})}catch(e){return done(ERR.offline)}
  try{j=await res.json()}catch(e){}
  if(res.ok&&j&&j.ok===true)return done('');
  done(REP_ERR[j&&j.code]||(res.status===401?ERR.session_expired:AI_NEUTRAL))}
const chatShort=t=>String(t).split(/\s+/).filter(w=>/[\p{L}\p{N}]/u.test(w)).length<=2;
async function sendChat(raw){
  const p=pet();if(!p||chatBusy)return;const text=aiClean(aiRedact(aiClean(raw,AI_Q)),AI_Q);if(!text)return;
  if(!aiAgreed()){chatNote=ERR.consent;redrawChat();return}
  /* okt. 28.: 1–2 szavas kérdés nem megy a szerverre (a szűrő úgyis elutasítaná, és a keretből fogyna): helyette útmutatás */
  if(chatShort(text)){chatNote=ERR.short;redrawChat();return}
  const log=S.chat[p.id]=S.chat[p.id]||[],lastU=[...log].reverse().find(m=>m.r==='u');
  if(lastU&&lastU.sig&&lastU.t===text){chatNote=ERR.dup;redrawChat();return}
  const lim=aiLimit();if(lim){chatNote=aiErrText(lim);redrawChat();return}
  const hist=log.filter(m=>m.r!=='n').slice(-AI_HIST).map(m=>({role:m.r==='u'?'user':'assistant',content:m.t,...(m.sig?{sig:m.sig}:{})})),u={r:'u',t:text,ts:Date.now()};log.push(u);
  chatBusy=p.id;chatNote='';streamText='';save('chat');redrawChat(true);
  try{
    chatCtl=new AbortController();
    const res=await aiCall(aiPayload(p,'chat',{topic:chatSheet&&TOPIC[chatTopic]?chatTopic:'',messages:[...hist,{role:'user',content:text}]}),{signal:chatCtl.signal});
    if(res.qsig)u.sig=res.qsig;
    log.push({r:'a',t:res.text,ts:Date.now(),...(res.sig?{sig:res.sig}:{}),...(res.truncated?{cut:1}:{}),...(res.skip?{skip:res.skip}:{})});
  }catch(e){
    /* nov. 13.: az emberi egészségre vonatkozó elutasítás tartósan a beszélgetésben marad (r:'n' – csak jelzés: nem megy az AI-nak, nem jelenthető) */
    if(e&&e.code==='human')log.push({r:'n',t:ERR.human,ts:Date.now()});
    else if(!e||e.code!=='cancelled')chatNote=aiErrText(e,{q:text});
  }
  chatBusy=null;chatCtl=null;streamText='';if(log.length>CHAT_KEEP)log.splice(0,log.length-CHAT_KEEP);save('chat');redrawChat();
}

/* ---------- események ---------- */
const ACT={
  tab(el){tab=el.dataset.tab;chatNote='';render({top:true,toToday:true})},
  fbGo(){if(chatSheet)closeSheet();tab='more';chatNote='';render({top:true});setTimeout(()=>{const h=$('#fbH');if(h)h.scrollIntoView({block:'start'})},50)},   /* v78 */
  close:closeSheet,
  pets(){tab='pets';chatNote='';closeSheet();render({top:true})},
  petNew(){if(petCapped()){capSheet();return}wizard()},
  /* v84 (tesztelői javaslat, dec. 2.): új halfaj felvétele kitöltött akváriummal */
  fishAdd(el){const p=S.pets.find(x=>x.id===el.dataset.id);if(!p||!isFishPet(p))return;if(petCapped()){capSheet();return}wizard();Object.assign(W,{group:tileOf(p),species:p.species,breed:'mix',tank:tankOf(p),tankL:p.tankL??'',step:2});drawWizard()},petEdit(el){wizard(el.dataset.id)},varEdit(el){wizard(el.dataset.id);W.step=2;drawWizard()},
  npSp(el){npSp=el.dataset.v;render()},fitF(el){fitF=fitF===el.dataset.v?'':el.dataset.v;render()},npTab(el){npTab=el.dataset.v;render()},
  petUse(el){S.settings.activePetId=el.dataset.id;chatNote='';careSt=null;save();closeSheet();if(tab==='more'||tab==='profile'||tab==='pets')tab='home';render({top:true,toToday:true})},
  profOpen(el){if(!S.pets.some(p=>p.id===el.dataset.id))return;profId=el.dataset.id;tab='profile';closeSheet();render({top:true})},
  profAi(el){if(S.pets.some(p=>p.id===el.dataset.id))S.settings.activePetId=el.dataset.id;chatNote='';careSt=null;save();tab='ai';render({top:true})},
  petDelAsk(el){const p=S.pets.find(x=>x.id===el.dataset.id);confirmSheet('Biztosan törlöd?',`${esc(petName(p))} profilja, eseményei és beszélgetései véglegesen törlődnek.`,'Igen, törlöm','petDel',p.id)},
  petDel(el){const id=el.dataset.id;S.pets=S.pets.filter(p=>p.id!==id);vqDrop(id);S.events=S.events.filter(e=>e.petId!==id);delete S.chat[id];delete S.ai[id];if(S.settings.activePetId===id)S.settings.activePetId=null;save('chat','photo_'+id);closeSheet();tab='home';render({top:true});toast('Állat törölve')},
  wzGroup(el){readWizard();const v=el.dataset.v;if(W.group!==v){wzPop='g';wzQ='';W.group=v;W.species=v==='egyeb'?'egyeb':'';W.breed='mix';W.size='';W.weight=''}W.err='';drawWizard()},
  wzSpecies(el){readWizard();if(W.species!==el.dataset.v){wzPop='s';wzQ='';W.species=el.dataset.v;W.breed='mix';W.morphs=[];W.size='';W.weight=''}W.err='';drawWizard()},
  wzNext:wizardNext,wzBack(){readWizard();W.err='';W.step--;drawWizard()},wzNoPhoto(){readWizard();W.photo='';drawWizard()},
  stageAck(){const p=pet();p.lastStage=stageOf(p);save();render()},
  tick(el){tickSheet(el.dataset.key)},
  tickSave(el){const d=$('#tkDate').value;if(!d||D(d)>today())return showErr('#tkErr','Adj meg egy mai vagy korábbi dátumot.');
    S.events.push({id:newId(),petId:pet().id,kind:'ms',key:el.dataset.key,date:d,note:$('#tkNote').value.trim()});save();closeSheet();render();toast('Megjelölve: megvolt')},
  untick(el){S.events=S.events.filter(e=>e.id!==el.dataset.id);save();render();toast('Jelölés visszavonva')},
  evNew(el){eventSheet(null,el.dataset.cat||'other')},evEdit(el){eventSheet(el.dataset.id)},
  evSave(el){const title=$('#evTitle').value.trim(),date=$('#evDate').value;if(!title)return showErr('#evErr','Írd be, mi az esemény.');if(!date)return showErr('#evErr','Adj meg egy dátumot.');
    const cat=($('input[name=evCat]:checked')||{}).value||'other',note=$('#evNote').value.trim(),old=S.events.find(e=>e.id===el.dataset.id);
    if(old)Object.assign(old,{title,date,cat,note});else S.events.push({id:newId(),petId:pet().id,kind:'own',title,date,cat,note});save();closeSheet();render();toast('Esemény mentve')},
  evDel(el){S.events=S.events.filter(e=>e.id!==el.dataset.id);save();closeSheet();render();toast('Esemény törölve')},
  hTab(el){hTab=el.dataset.k;render()},
  vpOpen(){vpSheet()},
  sitterOpen(){sitterSheet()},
  annivOk(){const p=pet();if(!p)return;const seen={...(S.settings.annivSeen||{})},k=iso(today());for(const x in seen)if(seen[x]!==k)delete seen[x];annivFor(p).forEach(a=>seen[p.id+':'+a.k]=k);S.settings.annivSeen=seen;save();render()},
  walkNew(){walkSheet()},walkEdit(el){walkSheet(el.dataset.id)},
  walkQ(el){$('#wkMin').value=el.dataset.n;document.querySelectorAll('#walkQ .chip').forEach(b=>b.setAttribute('aria-pressed',String(b===el)))},
  walkSave(el){const p=pet(),old=S.events.find(e=>e.id===el.dataset.id&&e.kind==='walk'),raw=$('#wkMin').value.trim(),min=+raw,date=$('#wkDate').value,note=clean($('#wkNote').value,40);
    if(!p)return;if(!/^\d{1,3}$/.test(raw)||min<1||min>WALK_MAX)return showErr('#wkErr','A sétát percben add meg (1 és 600 között).');if(!DATE_OK.test(date)||D(date)>today())return showErr('#wkErr','Adj meg egy mai vagy korábbi dátumot.');
    if(!old&&!premOK('walk'))return;const o={min,date,note};if(old)Object.assign(old,o);else S.events.push({id:newId(),petId:p.id,kind:'walk',...o});save();closeSheet();render();toast('Séta mentve')},
  walkDel(el){S.events=S.events.filter(e=>e.id!==el.dataset.id);save();closeSheet();render();toast('Séta törölve')},
  lostOpen(){lostSheet()},
  lostGo(){const p=pet();if(!p)return;const tel=telClean($('#loTel').value);if(tel.replace(/\D/g,'').length<6)return showErr('#hErr','Add meg a telefonszámot, amin hívhatnak.');
    const o={tel,where:clean($('#loWhere').value,80),marks:qClean($('#loMarks').value).replace(/\n/g,' ').slice(0,200),reward:clean($('#loReward').value,60)};
    p.marks=o.marks;save();closeSheet();vpPrint(lostHtml(p,o),p,'elveszett')},
  sitterGo(){const p=pet();if(!p||!premOK('sitter'))return;const fs=$('#siFrom').value,ts=$('#siTo').value;
    if(!DATE_OK.test(fs)||!DATE_OK.test(ts)||ts<fs)return showErr('#hErr','Add meg az időszakot (a vége nem lehet korábban, mint az eleje).');
    const from=D(fs),to=D(ts);if(Math.round((to-from)/DAY)>SIT_MAX)return showErr('#hErr',`Legfeljebb ${SIT_MAX} napos időszakot adhatsz meg.`);
    const o={from,to,own:clean($('#siOwn').value,40),ownTel:telClean($('#siOwnTel').value),vet:clean($('#siVet').value,60),vetTel:telClean($('#siVetTel').value),note:qClean($('#siNote').value).slice(0,500)};
    p.sitter={note:o.note,vet:o.vet};save();closeSheet();vpPrint(sitterHtml(p,o),p,'atado-lap')},
  stockNew(){stockSheet(false)},stockEdit(){stockSheet(true)},
  stockSave(el){const p=pet();if(!p||!premOK('food'))return;const edit=!!el.dataset.edit,db=$('#stU').value==='db',u=$('#stU').value==='g'?1:1000,gv=numHU($('#stG').value),g=db?gv:Math.round(gv*u),dRaw=$('#stD').value.trim(),d=+dRaw,start=$('#stStart').value,w=+$('#stW').value,name=clean($('#stName').value,40);
    if(db?!(Number.isInteger(g)&&g>=1&&g<=10000):!(g>=10&&g<=100000))return showErr('#stErr',db?'A kiszerelés egész szám legyen, 1 és 10 000 db között.':'A kiszerelés 10 g és 100 kg között lehet.');if(!/^\d{1,4}$/.test(dRaw)||d<1||d>5000)return showErr('#stErr',db?'A napi adagot egész darabban add meg (1–5000).':'A napi adagot egész grammban add meg (1–5000).');
    if(d>g)return showErr('#stErr',db?'A napi adag nem lehet több, mint a kiszerelés.':'A napi adag nem lehet több, mint a zsák.');if(!DATE_OK.test(start)||D(start)>today())return showErr('#stErr','A kibontás napja mai vagy korábbi legyen.');
    const ftRaw=($('#stFt')||{value:''}).value.replace(/[\s.]/g,''),ft=ftRaw?+ftRaw:0;if(ftRaw&&(!/^\d{1,7}$/.test(ftRaw)||ft<1||ft>COST_MAX))return showErr('#stErr','Az árat egész forintban add meg (1 és 5 000 000 között), vagy hagyd üresen.');
    const o={name,g,d,start,w:STOCK_W.includes(w)?w:7,...(db?{u:'db'}:{})};if(edit&&p.stock&&p.stock.costId)o.costId=p.stock.costId;
    stockClose(p,edit);if(ft&&!premOK('cost')&&!stockCost(p,o))o.ft=ft;else stockLinkCost(p,o,ft);
    p.stock=o;save();closeSheet();render();const i=stockInfo(p);toast(i?`Mentve. Kb. ${Math.max(0,i.left)} napra elég.`:'Mentve')},
  stockDel(){/* v97: a kapcsolt kiadás megmarad (valódi kiadás volt) */const p=pet();if(!p)return;delete p.stock;save();closeSheet();render();toast('Készletfigyelés törölve')},
  costAll(el){costAll=el.dataset.v==='1';render()},costMode(el){costMode=el.dataset.v==='d'?'d':'m';render()},costNew(){costSheet()},costEdit(el){costSheet(el.dataset.id)},
  costSave(el){const p=pet(),old=S.events.find(e=>e.id===el.dataset.id&&e.kind==='cost'),raw=$('#coFt').value.replace(/[\s.]/g,''),ft=+raw,cat=$('#coCat').value,date=$('#coDate').value,note=clean($('#coNote').value,60);
    if(!p)return;if(!/^\d{1,7}$/.test(raw)||ft<1||ft>COST_MAX)return showErr('#coErr','Az összeget egész forintban add meg (1 és 5 000 000 között).');
    if(!COST_CAT[cat])return;if(!DATE_OK.test(date)||D(date)>today())return showErr('#coErr','Adj meg egy mai vagy korábbi dátumot.');
    if(!old&&!premOK('cost'))return;const o={ft,cat,date,note};
    /* v97: új zsák a kiadásból (csak új, táp kategóriájú kiadásnál) */ const cb=$('#coStock');let st=null;
    if(!old&&cat==='food'&&cb&&cb.checked&&premOK('food')){const u=$('#coU').value==='g'?1:1000,g=Math.round(numHU($('#coG').value)*u),dRaw=$('#coD').value.trim(),d=+dRaw;
      if(!(g>=10&&g<=100000))return showErr('#coErr','A kiszerelés 10 g és 100 kg között lehet.');if(!/^\d{1,4}$/.test(dRaw)||d<1||d>5000)return showErr('#coErr','A napi adagot egész grammban add meg (1–5000).');if(d>g)return showErr('#coErr','A napi adag nem lehet több, mint a zsák.');
      st={name:clean(note,40)||'',g,d,start:date,w:p.stock&&STOCK_W.includes(+p.stock.w)?+p.stock.w:7}}
    if(old){Object.assign(old,o);[p.stock,...(p.stockHist||[])].forEach(x=>{if(x&&x.costId===old.id)x.ft=ft})}else{const id=newId();S.events.push({id,petId:p.id,kind:'cost',...o});if(st){stockClose(p,false);st.costId=id;st.ft=ft;if(!st.name)delete st.name;p.stock=st}}
    save();closeSheet();render();if(st){const i=stockInfo(p);toast(i?`Kiadás mentve. A készlet kb. ${Math.max(0,i.left)} napra elég.`:'Kiadás mentve')}else toast('Kiadás mentve')},
  costPdfOpen(){costPdfSheet()},costPdfGo(){const p=pet();if(!p)return;const per=($('#sheet input[name="coPer"]:checked')||{}).value||'y';closeSheet();vpPrint(costPdfHtml(p,['m','y','12','0'].includes(per)?per:'y'),costAll&&S.pets.length>1?{name:'allataim'}:p,'koltsegek')},
  costDel(el){S.events=S.events.filter(e=>e.id!==el.dataset.id);save();closeSheet();render();toast('Kiadás törölve')},
  costCsv(){const p=pet();if(!p)return;try{const u=URL.createObjectURL(new Blob([costCsv(p)],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download=`petavira-koltsegek-${iso(today())}.csv`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)}catch(e){toast('A letöltés most nem sikerült.')}},
  watchGo(el){tab='health';hTab=el.dataset.k;render({top:true})},
  remNew(){remSheet()},remEdit(el){remSheet(el.dataset.id)},
  remTpl(el){const i=$('#remTitle');i.value=el.dataset.t;document.querySelectorAll('#remTpl .chip').forEach(b=>b.setAttribute('aria-pressed',String(b===el)))},
  remSave(el){const p=pet(),old=S.events.find(e=>e.id===el.dataset.id&&e.kind==='rem'),title=clean($('#remTitle').value,40),date=$('#remDate').value,until=$('#remUntil').value,
    [ev,nRaw='1']=($('#remFreq').value||'w:1').split(':'),n=ev==='once'?1:+nRaw,note=qClean($('#remNote').value).replace(/\n/g,' ').slice(0,100);
    if(!p)return;if(!title)return showErr('#remErr','Adj nevet az emlékeztetőnek, vagy válassz egy sablont.');if(!DATE_OK.test(date))return showErr('#remErr','Add meg az első alkalom dátumát.');
    if(!REM_EV[ev]||ev!=='once'&&(!/^\d{1,2}$/.test(nRaw)||n<1||n>REM_N[ev]))return showErr('#remErr','Válaszd ki, milyen gyakran legyen.');
    if(until&&(!DATE_OK.test(until)||until<date))return showErr('#remErr','Az ismétlés vége nem lehet korábban, mint az első alkalom.');
    if(!old&&(!premOK('remind')||remsOf(p).length>=REM_MAX))return;
    const o={title,date,ev,n,note};if(until&&ev!=='once')o.until=until;
    if(old){Object.assign(old,o);if(!o.until)delete old.until}else S.events.push({id:newId(),petId:p.id,kind:'rem',...o});save();closeSheet();render();toast('Emlékeztető mentve')},
  remDone(el){const r=S.events.find(e=>e.id===el.dataset.id&&e.kind==='rem');if(!r)return;S.events.push({id:newId(),petId:r.petId,kind:'remlog',rem:r.id,date:iso(today())});
    const old=remLogs(r).slice(REM_LOG).map(e=>e.id);if(old.length)S.events=S.events.filter(e=>!old.includes(e.id));save();render();const n=remNext(r);toast(n?`Kész. Következő: ${fmtDate(n)}`:'Kész')},
  remDelAsk(el){confirmSheet('Biztosan törlöd?','Az emlékeztető és a naplója törlődik.','Igen, törlöm','remDel',el.dataset.id)},
  remDel(el){const id=el.dataset.id;S.events=S.events.filter(e=>e.id!==id&&!(e.kind==='remlog'&&e.rem===id));save();closeSheet();render();toast('Emlékeztető törölve')},
  vpGo(){const p=pet();if(!p||!premOK('vetPdf'))return;const per=($('#sheet input[name="vpPer"]:checked')||{}).value||'6',on=new Set([...document.querySelectorAll('#sheet .vpSec:checked')].map(e=>e.value)),q=qClean($('#vpQ').value);
    /* v99: azonosítók – csak érvényes formában mentődnek; hibásnál nincs összesítő */ const ids={};
    for(const k of Object.keys(ID_RE)){const el=$('#vpId_'+k),v=idNorm(k,el?el.value:'');if(!v)continue;if(!ID_RE[k].test(v))return showErr('#hErr',`${ID_LAB[k]}: ${ID_HINT[k]}.`);ids[k]=v}
    const had=JSON.stringify(p.ids||{});if(Object.keys(ids).length)p.ids=ids;else delete p.ids;if(JSON.stringify(p.ids||{})!==had)save();
    const box=$('#vqBox'),vq=box&&box.open?vqFix({from:$('#vqFrom').value,since:$('#vqSince').value,supp:$('#vqSupp').value,hist:$('#vqHist').value,sym:[...document.querySelectorAll('#sheet .vqSym:checked')].map(e=>e.value),m:vqModRead()})||{}:null;
    if(vq)vqSet(p.id,vq);const showIds=($('#vpIds')||{}).checked&&p.ids?p.ids:null;
    closeSheet();vpPrint(vpHtml(p,per,vpSecs(p).filter(k=>on.has(k)),q,{ids:showIds,vq}),p)},
  vqDel(){const p=pet();if(!p)return;vqDrop(p.id);['#vqFrom','#vqSupp','#vqHist'].forEach(s=>{const e=$(s);if(e)e.value=''});const e=$('#vqSince');if(e)e.value=vqSince(p);document.querySelectorAll('#sheet .vqSym').forEach(c=>c.checked=false);document.querySelectorAll('#sheet .vqM').forEach(c=>c.value='');toast('A kérdőív válaszai törölve erről a telefonról')},
  wNew(){wSheet()},symNew(){symSheet()},parNew(el){parSheet(el.dataset.t)},
  terraNew(){terraSheet()},
  terraSave(){const p=pet(),d=$('#hDate').value,tod=(document.querySelector('[name=trTod]:checked')||{}).value==='n'?'n':'d',e={id:newId(),petId:p.id,kind:'terra',date:d,tod};let n=0;
    for(const f of terraFields(p)){const raw=$('#tr_'+f).value.trim();if(!raw)continue;const v=numHU(raw);if(!/^\d{1,3}([.,]\d)?$/.test(raw)||!(v>=0&&v<=(f==='hum'?100:60)))return showErr('#hErr',f==='hum'?'A páratartalmat 0 és 100 közötti számmal add meg, pl. 55.':'A hőmérsékletet 0 és 60 °C közötti számmal add meg, pl. 31,5.');e[f]=Math.round(v*10)/10;n++}
    if(!n)return showErr('#hErr','Írj be legalább egy mért értéket.');if(!d||D(d)>today())return showErr('#hErr','Adj meg egy mai vagy korábbi dátumot.');
    S.events=S.events.filter(x=>!(x.petId===p.id&&x.kind==='terra'&&x.date===d&&(x.tod||'d')===tod));S.events.push(e);save();closeSheet();render();toast('Mérés mentve')},
  uvbOn(){pet().uvbOn=true;save();render()},uvbOff(){pet().uvbOn=false;save();render()},
  wSave(){const p=pet(),gr=gramSp(p),kg=numHU($('#wKg').value)/(gr?1000:1),d=$('#hDate').value;if(!(kg>0&&kg<200))return showErr('#hErr',gr?'A súlyt számmal add meg grammban, pl. 65.':'A súlyt számmal add meg kg-ban, pl. 12,5.');if(!d||D(d)>today())return showErr('#hErr','Adj meg egy mai vagy korábbi dátumot.');
    let cm=null;{const el=$('#wCm'),raw=el&&lenSp(p)?el.value.trim():'';if(raw){const v=numHU(raw);if(!/^\d{1,3}([.,]\d)?$/.test(raw)||!(v>=LEN_MIN&&v<=LEN_MAX))return showErr('#hErr',`${az(lenLab(p))} ${lenLab(p).toLowerCase()}t 0,5 és 300 cm közötti számmal add meg, pl. 45.`);cm=Math.round(v*10)/10}}
    {const w=dogWarn(p,kg,d),btn=$('#sheet [data-act="wSave"]');if(w&&btn&&btn.dataset.ok!==String(kg)){btn.dataset.ok=String(kg);return showErr('#hErr',w)}}
    S.events=S.events.filter(e=>!(e.petId===p.id&&e.kind==='w'&&e.date===d));S.events.push({id:newId(),petId:p.id,kind:'w',date:d,kg,...(cm?{cm}:{})});syncWeight(p);save();closeSheet();render();toast(cm?'Mérés mentve':'Súly mentve')},
  symSave(el){const text=$('#syText').value.trim(),d=$('#hDate').value,ai=el.dataset.ai;if(!text)return showErr('#hErr','Írd le röviden, mit vettél észre.');if(!d||D(d)>today())return showErr('#hErr','Adj meg egy mai vagy korábbi dátumot.');
    const e={id:newId(),petId:pet().id,kind:'sym',date:d,text,sev:($('input[name=sySev]:checked')||{}).value||''};S.events.push(e);save();closeSheet();render();toast('Tünet mentve');if(ai)symAsk(e)},
  symAi(el){const e=S.events.find(x=>x.id===el.dataset.id);e&&symAsk(e)},
  aiGo(el){const p=pet(),key=el.dataset.key;aiConsent(()=>runAi(key,aiPayload(p,key.startsWith('prod_')?'prod':key,aiTaskData(p,key)),(t,sig,sk)=>{(S.ai[p.id]=S.ai[p.id]||{})[key]={t,ts:Date.now(),...(sig?{sig}:{}),...(sk?{skip:sk}:{})}}))},
  aiOk(el){const box=el&&el.parentElement.querySelector('.aiAge');if(!box||!box.checked){const e=el&&el.parentElement.querySelector('.aiAgeErr');if(e)e.hidden=false;return}
    S.settings.aiConsent=new Date().toISOString();S.settings.aiConsentV=AI_CONSENT_V;save();const fn=aiPending;aiPending=null;if(fn){closeSheet();fn()}else redrawChat()},
  aiStop(){aiRun&&aiRun.ctl.abort()},
  tier(el){tier=el.dataset.v;render()},pCat(el){pCat=el.dataset.v;render()},careSt(el){careSt=el.dataset.v;render()},
  cTab(el){cTab=el.dataset.v;render()},
  lesDone(el){const p=pet(),k=el.dataset.k;p.lessons=p.lessons||{};if(p.lessons[k])delete p.lessons[k];else p.lessons[k]=iso(today());lesOpen=k;save();render();toast(p.lessons[k]?'Lecke megjelölve: megtanulta':'Jelölés visszavonva')},
  ask(){chatTopic=tab;chatSheet=true;chatNote='';drawChatSheet()},
  askQ(el){chatTopic=tab;chatSheet=true;chatNote='';drawChatSheet();sendChat(el.dataset.q)},
  parSave(el){const d=$('#hDate').value,n=+$('#paNext').value;if(!d||D(d)>today())return showErr('#hErr','Adj meg egy mai vagy korábbi dátumot.');const nx=D(d);nx.setDate(nx.getDate()+n);
    S.events.push({id:newId(),petId:pet().id,kind:'par',ptype:el.dataset.t,date:d,product:$('#paProd').value.trim(),next:n?iso(nx):''});save();closeSheet();render();toast('Kezelés mentve')},
  recDel(el){const e=S.events.find(x=>x.id===el.dataset.id);S.events=S.events.filter(x=>x!==e);if(e&&e.kind==='w')syncWeight(pet());save();render();toast('Bejegyzés törölve')},
  repOpen(el){repState={ref:el.dataset.ref,err:''};repRedraw(el.dataset.ref,true)},repClose(el){const r=repState.ref;repState={ref:'',err:''};repRedraw(r,true)},repSend(el){repSend(el.dataset.r)},
  chatSend(){if($('#chatIn'))sendChat($('#chatIn').value)},chatSug(el){sendChat(el.textContent)},chatStop(){chatCtl&&chatCtl.abort()},
  chatClear(){confirmSheet('Törlöd a beszélgetést?','Az eddigi kérdések és válaszok törlődnek ennél az állatnál.','Igen, törlöm','chatClearDo')},
  chatClearDo(){delete S.chat[pet().id];chatNote='';save('chat');closeSheet();render()},
  wipeAsk(){confirmSheet('Minden adatot törölsz?',`Minden állat, esemény és beszélgetés törlődik ${cloud.ok?'erről az eszközről és a fiókodhoz mentett másolatból is':'erről az eszközről'}. Ezt nem lehet visszavonni.`,'Igen, mindent törlök','wipe')},
  wipe(){planClear();vqDropAll();const ids=S.pets.map(p=>'photo_'+p.id),theme=S.settings.theme,owner=S.owner,sync=S.sync;S=blank();S.settings.theme=theme;S.owner=owner;S.sync=sync;save('chat',...ids);closeSheet();tab='home';render({top:true});toast('Minden adat törölve')}
};
document.addEventListener('click',e=>{
  if(e.target.id==='sheet'&&!W)return closeSheet();
  const el=e.target.closest('[data-act]');if(el&&ACT[el.dataset.act]){if(!adultOk()&&!AGE_ACTS.has(el.dataset.act))return;/* KORHATÁR: megerősítés előtt csak ezek */if(el.tagName==='BUTTON')e.preventDefault();ACT[el.dataset.act](el)}});
document.addEventListener('change',e=>{const t=e.target;
  if(t.id==='photoIn')pickPhoto(t);
  else if(t.id==='wzBreed'||t.name==='mode'){readWizard();W.err='';drawWizard()}
  else if(t.id==='wzTank'&&W){readWizard();const T=aqTanks(W.id).find(x=>x.id===W.tank);if(T&&T.L)W.tankL=String(T.L).replace('.',',');W.err='';drawWizard()}
  else if(t.name==='theme'){S.settings.theme=t.value;applyTheme();save()}
  else if(t.name==='wcW'){const p=pet();if(p){p.wcW=+t.value;save();render()}}
  else if(t.name==='uvbM'){const p=pet();if(p){p.uvbM=+t.value;save();render()}}
  else if(t.id==='cityIn')save();
  else if(t.id==='plAll'){plAll=t.checked;plSync()}
  else if(t.id==='stU'){/* v107: a napi adag mértékegysége a kiszereléshez igazodik */const db=t.value==='db',l=$('#stDL'),h=$('#stDbHint'),sg=$('#stSg'),d=$('#stD');if(l)l.textContent='Napi adag ('+(db?'darab':'gramm')+')';if(h)h.hidden=!db;if(sg)sg.hidden=db;if(d){d.placeholder=db?'pl. 5':'pl. 250';if(db&&d.dataset.sg&&d.value===d.dataset.sg)d.value=''}}
  else if(t.id==='coCat'){const b=$('#coStockBox');if(b){b.hidden=t.value!=='food';if(b.hidden){const c=$('#coStock');if(c)c.checked=false;$('#coStockF').hidden=true}}}
  else if(t.id==='coStock'){const f=$('#coStockF');if(f)f.hidden=!t.checked}
  else if(t.id==='npMegye'){npMegye=t.value;render();const s=$('#npMegye');s&&s.focus({preventScroll:true})}
  else if(t.id==='npBreed'){npBreed[npSp]=t.value;render();const s=$('#npBreed');s&&s.focus({preventScroll:true})}
  else if(t.id==='kcalIn'){const v=numHU(t.value),p=pet();if(t.value.trim()&&!(v>=30&&v<=700))return toast('30 és 700 közötti értéket írj be (kcal / 100 g).');p.kcal100=v||null;save();render()}});
document.addEventListener('input',e=>{const t=e.target;
  if(t.id==='wzBreedQ'&&W){wzQ=t.value.slice(0,BREED_Q_MAX);const h=breedHits(BREEDS[W.species]||[],wzQ);
    // egyetlen találat → kiválasztjuk (kutyánál így rögtön látszik a fajtából számolt méret); újrarajzolás után a fókusz visszakerül
    if(wzQ.trim()&&h.length===1&&W.breed!==h[0]){readWizard();W.breed=h[0];W.err='';drawWizard();const q=$('#wzBreedQ');if(q){q.focus({preventScroll:true});q.setSelectionRange(q.value.length,q.value.length)}}
    else fillBreeds();return}
  if((t.name==='count'||t.name==='tankL'||t.name==='males')&&W&&$('#wzAq')){readWizard();const k=fkey(W);if(k)$('#wzAq').outerHTML=fishWarnHtml(k,W.count,W.tankL,'wzAq',1,W.males,wzMates(W));return}
  if(t.id==='chatIn'){t.style.height='auto';t.style.height=Math.min(t.scrollHeight,120)+'px'}
  if(t.id==='cityIn'){const c=S.settings.city=t.value.trim();document.querySelectorAll('#mapBtns a').forEach(a=>{if(c){a.href=mapUrl(a.dataset.q,c);a.removeAttribute('aria-disabled')}else{a.removeAttribute('href');a.setAttribute('aria-disabled','true')}});plSync()}});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('#sheet').hidden)closeSheet();
  if(e.key==='Enter'&&!e.shiftKey&&e.target.id==='chatIn'&&matchMedia('(pointer:fine)').matches){e.preventDefault();if(!chatBusy)sendChat(e.target.value)}});

Object.assign(ACT,{
  auOpen(el){chatSheet=false;authSheet(el.dataset.m)},
  auMode(el){authSheet(el.dataset.m,$('#auMail')?$('#auMail').value.trim():'')},
  async auGo(){
    if(auBusy||!cloud.sb)return;const m=auMode,mail=$('#auMail').value.trim().toLowerCase(),pw=$('#auPw')?$('#auPw').value:'';
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail))return showErr('#auErr','Írd be az e-mail-címed.');
    if(m!=='reset'&&!pw)return showErr('#auErr','Írd be a jelszavad.');
    if(m==='up'&&!pwOk(pw))return showErr('#auErr',PW_MSG);
    if(m==='up'&&pw!==(($('#auPw2')||{}).value||''))return showErr('#auErr',PW_DIFF);
    if(m==='up'&&!($('#auAge')&&$('#auAge').checked))return showErr('#auErr','A regisztrációhoz jelöld be, hogy elmúltál 18 éves. Fiók nélkül is használhatod az appot.');
    if(m==='up'&&ASZF_ON&&!($('#auAszf')&&$('#auAszf').checked))return showErr('#auErr','A regisztrációhoz el kell fogadnod a Felhasználási feltételeket (ÁSZF).');
    if(m==='up'&&ASZF_ON){aszfAccept();save()}
    auBusy=true;$('#auErr').hidden=true;const b=$('#auBtn');b.disabled=true;b.textContent='Egy pillanat…';
    const ct=await capToken(),cap=ct?{captchaToken:ct}:{};
    if(!ct){auBusy=false;const x=$('#auBtn');if(x){x.disabled=capSt==='fail';x.textContent=AU[m].b}return showErr('#auErr',capMsg())}
    let r;try{r=m==='in'?await cloud.sb.auth.signInWithPassword({email:mail,password:pw,...(ct?{options:cap}:{})})
      :m==='up'?await cloud.sb.auth.signUp({email:mail,password:pw,options:{emailRedirectTo:APP_URL,...cap}})
      :await cloud.sb.auth.resetPasswordForEmail(mail,{redirectTo:APP_URL,...cap})}catch(e){r={error:e}}
    auBusy=false;capReset();
    if(r.error){const x=$('#auBtn');if(x&&auMode===m){x.disabled=false;x.textContent=AU[m].b;showErr('#auErr',auErr(r.error))}return}
    if(m==='in'||(r.data&&r.data.session)){closeSheet();toast(m==='in'?'Beléptél':'Fiók létrehozva, beléptél');return}
    openSheet(m==='up'?`<h2>Nézd meg a postafiókod</h2><p>Megerősítő levelet küldtünk ide: <b>${esc(mail)}</b>. Kattints a benne lévő linkre, utána itt lépj be.</p><p class="sub">Ha pár percen belül nem érkezik meg, nézd meg a levélszemét mappát. Ha ezzel a címmel már volt fiókod, nem kapsz új levelet: lépj be, vagy kérj új jelszót.</p><button class="btn" data-act="auOpen" data-m="in">Belépés</button><button class="btn ghost" data-act="close">Bezárás</button>`
      :`<h2>Nézd meg a postafiókod</h2><p>Ha van fiók ezzel a címmel (<b>${esc(mail)}</b>), küldtünk egy levelet. A benne lévő linkre kattintva adhatsz meg új jelszót.</p><button class="btn ghost" data-act="close">Bezárás</button>`)},
  pwShow(el){const f=el.dataset.for;if(!['auPw','auPw2','npPw','npPw2','delPw'].includes(f))return;   /* v77 (#18): a belépésnél és a fióktörlésnél is */const i=$('#'+f);if(!i)return;const on=i.type==='password';i.type=on?'text':'password';el.textContent=on?'Rejtsd':'Mutasd';el.setAttribute('aria-pressed',String(on))},
  async pwSave(){
    const pw=$('#npPw').value;if(!pwOk(pw))return showErr('#npErr',PW_MSG);if(pw!==(($('#npPw2')||{}).value||''))return showErr('#npErr',PW_DIFF);
    const b=$('#npBtn');b.disabled=true;let r;try{r=await cloud.sb.auth.updateUser({password:pw})}catch(e){r={error:e}}
    if(r.error){const x=$('#npBtn');if(x){x.disabled=false;showErr('#npErr',auErr(r.error))}return}
    /* BIZTONSÁG (C1, okt. 24.): új jelszó után a fiók többi munkamenete (más eszközök) érvénytelen – ha valaki ellopta a belépést,
       a jelszócsere kizárja. Ez az eszköz bejelentkezve marad. Hiba esetén a jelszó ettől még megváltozott. */
    let all=true;try{const o=await cloud.sb.auth.signOut({scope:'others'});if(o&&o.error)all=false}catch(e){all=false}
    closeSheet();toast(all?'Jelszó megváltoztatva. A többi eszközön kiléptettünk.':'Jelszó megváltoztatva')},
  async outAsk(){
    clearTimeout(cloud.timer);for(let i=0;i<40&&cloud.busy;i++)await sleep(100);
    if(S.pend&&!cloud.dirty.size)cloud.dirty.add('main').add('chat');await flush();
    confirmSheet('Kilépsz?',`Az adataid a fiókodban megmaradnak, erről az eszközről viszont törlődnek. Belépés után újra megjelennek.${S.pend?' <b>Figyelem:</b> a legutóbbi módosításaidat még nem sikerült feltölteni, kilépéskor elvesznek.':''}`,'Kilépés','out')},
  async out(){
    if(!cloud.sb||cloud.leaving)return;cloud.leaving=true;if(pushLocal().on)await pushOff(true);let r;try{r=await cloud.sb.auth.signOut({scope:'local'})}catch(e){r={error:e}}
    if(r&&r.error){cloud.leaving=false;closeSheet();toast('A kilépés most nem sikerült. Ellenőrizd az internetkapcsolatot.')}}
});
/* értesítések */
Object.assign(ACT,{pushOn,pushOffBtn(){pushOff()},pushTest,
  pushType(el){S.settings.pushT={...(S.settings.pushT||{}),[el.dataset.k]:el.checked};save();pushSync(true)}});
/* utazás: útra kész lista */
Object.assign(ACT,{
  tripChk(el){const p=pet();if(!p)return;const i=+el.dataset.i,d=p.tripChk=p.tripChk||{};if(el.checked)d[i]=1;else delete d[i];save();
    const l=tripListOf(gkey(p)),c=$('#tripCnt');if(c)c.textContent=`${l.filter((_,j)=>d[j]).length} / ${l.length} kész`},
  tripReset(){const p=pet();if(!p)return;delete p.tripChk;save();render()}
});
/* adatvédelem: tájékoztató, letöltés, hozzájárulás visszavonása, fióktörlés */
Object.assign(ACT,{
  age18(){ageMem=true;try{localStorage.setItem(AGE_LS,iso(today()))}catch(e){}tab='home';render({top:true});linkGo()},
  linkRetry(){if(linkLast){linkPend=linkLast;linkLast=null;closeSheet();linkGo()}},
  privAge(){privSheet()},
  aszfOpen(){try{window.open(ASZF_URL,'_blank','noopener')}catch(e){}},
  aszfOk(el){const b=el&&el.parentElement&&el.parentElement.parentElement,box=b&&b.querySelector('.aszfCk');if(!box||!box.checked){const e=b&&b.querySelector('.aszfErr');if(e)e.hidden=false;return}
    aszfAccept();save();render({top:true});toast('Elfogadtad a Felhasználási feltételeket')},
  privBack(){const f=privBack;privBack=null;if(f)f();else closeSheet()},
  privFromAuth(){const m=$('#auMail')?$('#auMail').value.trim():'';privSheet(()=>authSheet('up',m))},
  privFromAi(el){const fn=aiPending;if(el.closest('#sheet'))privSheet(()=>aiConsent(fn));else privSheet()},
  capRetry(){capLoad=null;capMount()},
  exportData,syncAskGo(){syncAskDone('go')},syncAskNo(){syncAskDone('cancel')},
  aiRevoke(){delete S.settings.aiConsent;delete S.settings.aiConsentV;save();render();toast('A Tanácsadóhoz adott hozzájárulást visszavontad')},
  delAsk(){delSheet()},
  delGo
});
document.addEventListener('submit',e=>{if(e.target.id==='auForm')e.preventDefault()});
document.addEventListener('visibilitychange',recheck);
addEventListener('online',recheck);

/* ---------- PWA: telepítés és offline működés ---------- */
let installEvt=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
/* v80: telepítve fut-e (PWA vagy a Play-es app: a TWA-indítást a pv_twa jelzi) – ekkor a Beállítások „Telepítés” része felesleges */
const installedApp=()=>{if(standalone())return true;try{return!!sessionStorage.getItem('pv_twa')}catch(e){return false}};
const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function installHtml(){
  const why='Telepítve saját ikont kap, teljes képernyőn és internet nélkül is elindul.';
  if(standalone())return'<p class="sub">A Petavira telepítve van erre az eszközre.</p>';
  if(installEvt)return`<p class="sub">${why}</p><button class="btn" data-act="install">Telepítés a kezdőképernyőre</button>`;
  return`<p class="sub">${why} ${isIOS?'iPhone-on Safariban koppints a Megosztás gombra, majd válaszd a „Főképernyőhöz adás" pontot.':'A böngésző menüjében válaszd az „Alkalmazás telepítése" vagy a „Hozzáadás a kezdőképernyőhöz" pontot.'}</p>`}
ACT.install=async()=>{if(!installEvt)return;const ev=installEvt;installEvt=null;ev.prompt();try{await ev.userChoice}catch(e){}if(tab==='more')render()};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(tab==='more')render()});
addEventListener('appinstalled',()=>{installEvt=null;toast('Petavira telepítve');if(tab==='more')render()});
/* vízértékek és vízcsere (4/a kör) */
Object.assign(ACT,{
  waterNew(){waterSheet()},wcNew(){wcSheet()},
  waterSave(){const p=pet(),d=$('#hDate').value,e={};let n=0;
    for(const f of wFields(p)){const raw=$('#wt_'+f).value.trim();if(!raw)continue;const v=numHU(raw),min=f==='sg'?1:0,k=f==='sg'?1000:f==='nh3'||f==='no2'?100:10;
      if(!/^\d{1,3}([.,]\d{1,3})?$/.test(raw)||!(v>=min&&v<=WF[f][3]))return showErr('#hErr',`${WF[f][0]}: ${min} és ${String(WF[f][3]).replace('.',',')} közötti számot adj meg (${WF[f][4]}).`);e[f]=Math.round(v*k)/k;n++}
    if(!n)return showErr('#hErr','Írj be legalább egy mért értéket.');if(!d||D(d)>today())return showErr('#hErr','Adj meg egy mai vagy korábbi dátumot.');
    const old=S.events.find(x=>x.petId===p.id&&x.kind==='water'&&x.date===d);if(old)Object.assign(old,e);else S.events.push(Object.assign({id:newId(),petId:p.id,kind:'water',date:d},e));save();closeSheet();render();toast('Mérés mentve')},
  wcSave(){const p=pet(),d=$('#hDate').value,raw=$('#wcPct').value.trim(),pct=raw?+raw:null;if(raw&&!(/^\d{1,3}$/.test(raw)&&pct>=1&&pct<=100))return showErr('#hErr','Az arányt 1 és 100 közötti egész számmal add meg, pl. 20.');if(!d||D(d)>today())return showErr('#hErr','Adj meg egy mai vagy korábbi dátumot.');
    S.events=S.events.filter(x=>!(x.petId===p.id&&x.kind==='wchg'&&x.date===d));const e={id:newId(),petId:p.id,kind:'wchg',date:d};if(pct)e.pct=pct;S.events.push(e);save();closeSheet();render();toast('Vízcsere mentve')}});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme);
if('serviceWorker'in navigator)addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{});
  if(standalone()&&navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})});

applyTheme();render();initCloud();
