import {CSS} from "./style.js";
import {esc,Icon,button,iconButton,card,artwork,volume,transport,progress,consolidate,active,capability,percent,pos,time,fader,volumeKnown,playerAttributes,backdrop} from "./media.js";
const VIEWS=["players","mixer","history","settings","credits"];
const NAVICONS={players:"audio-lines",mixer:"sliders-horizontal",history:"list-music",settings:"settings",credits:"info"};
const title=x=>x[0].toUpperCase()+x.slice(1);
const clone=x=>JSON.parse(JSON.stringify(x));
// randomUUID is secure-context-only; HA can legitimately be accessed over LAN HTTP.
const newId=()=>globalThis.crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");
const canonical=x=>x&&typeof x==="object"?(Array.isArray(x)?x.map(canonical):Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]))):x;
const comparable=x=>{const v=clone(x);for(const p of Object.values(v.players||{})){for(const [k,d] of Object.entries({main:true,mixer:true,pinned:false,fixed:false}))if(p[k]===d||p[k]==null)delete p[k];for(const k of ["name","icon","card_appearance","lyrics_sensor"])if(p[k]==="")delete p[k]}return canonical(v)};
const sameSettings=(a,b)=>JSON.stringify(comparable(a))===JSON.stringify(comparable(b));
const focusList=x=>[...new Set((Array.isArray(x)?x:[x]).filter(v=>typeof v==="string"&&v))].slice(-2);
const columnCount=s=>[2,3,4,5,6].includes(Number(s.desktop_columns))?Number(s.desktop_columns):3;
const select=(key,label,value,options,extra="")=>'<label class="field">'+esc(label)+'<select data-setting="'+esc(key)+'" '+extra+'>'+Object.entries(options).map(([k,v])=>'<option value="'+esc(k)+'" '+(k===String(value)?"selected":"")+'>'+esc(v)+'</option>').join("")+'</select></label>';
const numeric=(key,label,value,min,max,unit="")=>'<label class="field">'+esc(label)+'<span class="unit-field"><input type="number" data-setting="'+esc(key)+'" min="'+min+'" max="'+max+'" value="'+esc(value)+'">'+(unit?'<span>'+esc(unit)+'</span>':'')+'</span></label>';
const check=(key,label,value)=>'<label class="check"><input type="checkbox" data-setting="'+esc(key)+'" '+(value?"checked":"")+'>'+esc(label)+'</label>';
const textField=(key,label,value)=>'<label class="field">'+esc(label)+'<input data-setting="'+esc(key)+'" value="'+esc(value)+'"></label>';
const sections=(name,body,open=false,key=name)=>'<details '+(open?"open":"")+' data-section="'+esc(key)+'"><summary>'+esc(name)+'</summary><div class="body">'+body+'</div></details>';
const LOOKS={classic:"Classic Foxy FM",gradient:"Artwork gradient",artwork:"Full artwork",blur:"Blurred artwork"};
const CHROMA={fixed:"Foxy FM",artwork:"Artwork-derived"};
const THEMES={auto:"Follow Home Assistant",light:"Light",dark:"Dark"};
const GROUPMODE={relative:"Relative (equal percentage points)",proportional:"Proportional (preserve ratios)",equal:"Equal"};
const URLBASE=new URL(".",import.meta.url);
const COMMANDS=new Map(),APP_INSTANCES=new Set();
const family=a=>({on:"power",off:"power",play:"playback",pause:"playback",stop:"playback"}[a]||a);
const confirmed=(p,a,v)=>!!p&&({mute:()=>p.muted===v,shuffle:()=>p.shuffle===v,repeat:()=>p.repeat===v,on:()=>!["off","unknown","unavailable"].includes(p.state),off:()=>p.state==="off",play:()=>p.state==="playing",pause:()=>p.state==="paused",stop:()=>["idle","off","standby"].includes(p.state)}[a]?.()||false);
const confirmable=new Set(["mute","shuffle","repeat","on","off","play","pause","stop"]);
const commandIndicators=()=>{for(const app of APP_INSTANCES)app.syncIndicators()};

// FontFace must be registered on the document: @font-face inside a shadow root
// is not consistently resolved by Chromium and WebKit.
const fontURL=new URL("PlaywriteAUSA.ttf",URLBASE);
if(typeof FontFace!=="undefined"&&document.fonts&&!Array.from(document.fonts).some(f=>f.family==="CrescendoSignature")){
 try{const face=new FontFace("CrescendoSignature","url("+JSON.stringify(fontURL.href)+") format(\"truetype\")",{weight:"100 400",display:"swap"});document.fonts.add(face);face.load().catch(e=>console.warn("Crescendo signature font unavailable",e));}catch(e){console.warn("Crescendo signature font unavailable",e)}
}
const credits=[
 ["Foxy FM","https://github.com/danupshaw/Foxy-FM","Visual identity and media control reference · Dan Upshaw"],
 ["Semper Sentinel","https://github.com/danupshaw/Semper-Sentinel","Home Assistant discovery and panel architecture · Dan Upshaw"],
 ["Bubble Card","https://github.com/Clooos/Bubble-Card","Artwork-driven visual inspiration · Clooos · MIT"],
 ["Maxi Media Player","https://github.com/punxaphil/maxi-media-player","Group and queue functionality inspiration · punxaphil · Apache-2.0"],
 ["Floating Nav Bar","https://github.com/danupshaw/Floating-Nav-Bar","Dashboard interoperability · Dan Upshaw"],
 ["Genius Lyrics","https://github.com/robert-alfaro/genius-lyrics","Optional lyrics provider integration · Robert Alfaro · MIT"],
 ["Alexa Media Player","https://github.com/alandtse/alexa_media_player","Optional Alexa text command support"],
 ["Lucide","https://lucide.dev","Bundled icons · ISC and MIT notices"],
 ["Playwrite AU SA","https://github.com/TypeTogether/Playwrite","Bundled typography · SIL OFL 1.1"],
 ["Home Assistant","https://www.home-assistant.io","Media device platform and native integration APIs"]
];

class CrescendoApp extends HTMLElement{
 constructor(){
  super();this.attachShadow({mode:"open"});this.view="players";this.visibility="Active";this.tab="All";this.groupFilter="All";this.mixerFilter="All";this.picker="";this.areaFilter="";this.playerFilter="";this.rows=[];this.historyPlayers=[];this.filters={};this.appliedFilters={};this.page=0;this.palettes=new Map();this.pending=new Map();this.lastSlide=new Map();this.focusIds=[];this.modal=null;this.scrolls={};this.sectionStates=new Map();this.historyArt=new Map();this.historyPending=new Set();this.draftRevision=0;this.navScroll=0;this.settingChanged=false;this.busy=false;this.dirty=false;this._scroll=e=>this.onScroll(e);this._toggle=e=>{if(e.target.dataset.section){this.sectionStates.set(e.target.dataset.section,e.target.open);this.persistUI()}};this._pageHide=()=>this.persistUI();this._afterInput=()=>{this.updateSave();this.persistUI()};this._wheel=e=>this.wheel(e);this._resize=()=>this.syncViewport();this._storage=e=>{if(e.key===this.focusKey()){try{this.focusIds=focusList(JSON.parse(e.newValue||"null"));if(this.data)this.render()}catch{}}};this._key=e=>{if(e.key==="Escape")this.closeModal()};this._pop=()=>this.routeView();this._visibility=()=>{if(!document.hidden){this.scheduleRefresh();if(this.view==="history"&&this.data)this.history()}else this.persistUI()};this._release=e=>{if(this.masterGesture)setTimeout(()=>{if(this.masterGesture){if(this.masterChanged){const el=this.shadowRoot.querySelector('[data-input="master"]');if(el)this.commitMaster(Number(el.value)/100)}else{this.masterGesture=null;this.dragging=false;this.render()}}},0)};this._pointer=e=>{this.historyScrollIntent=!e.target.closest(".record-actions")&&!e.target.closest("button,select,input");clearTimeout(this.scrollIntentTimer);this.scrollIntentTimer=setTimeout(()=>this.historyScrollIntent=false,1500);if(e.target.matches('[data-input="master"]')){this.masterChanged=false;this.beginMaster()}};this._cancel=e=>{if(this.masterGesture){this.masterGesture=null;this.dragging=false;this.render()}};
 }
 connectedCallback(){APP_INSTANCES.add(this);this.shadowRoot.addEventListener("scroll",this._scroll,true);this.shadowRoot.addEventListener("toggle",this._toggle,true);window.addEventListener("pagehide",this._pageHide);this.shadowRoot.addEventListener("click",this.click);this.shadowRoot.addEventListener("input",this.input);this.shadowRoot.addEventListener("change",this.change);this.shadowRoot.addEventListener("input",this._afterInput);this.shadowRoot.addEventListener("change",this._afterInput);this.shadowRoot.addEventListener("keydown",this.keydown);window.addEventListener("popstate",this._pop);window.addEventListener("location-changed",this._pop);document.addEventListener("visibilitychange",this._visibility);this.shadowRoot.addEventListener("pointerdown",this._pointer);this.shadowRoot.addEventListener("wheel",this._wheel,{passive:false});window.addEventListener("resize",this._resize);window.visualViewport?.addEventListener("resize",this._resize);window.addEventListener("storage",this._storage);this.syncViewport();requestAnimationFrame(this._resize);this.shadowRoot.addEventListener("pointercancel",this._cancel);this.shadowRoot.addEventListener("pointerup",this._release);this.tick=setInterval(()=>this.tickProgress(),1000);this.routeView();if(this._hass)this.connect()}
 disconnectedCallback(){this.persistUI();APP_INSTANCES.delete(this);this.shadowRoot.removeEventListener("scroll",this._scroll,true);this.shadowRoot.removeEventListener("toggle",this._toggle,true);window.removeEventListener("pagehide",this._pageHide);this.masterGesture=null;this.dragging=false;clearInterval(this.tick);clearTimeout(this.refreshTimer);clearTimeout(this.focusTimer);clearTimeout(this.toastTimer);this.unsubscribe?.();this.unsubscribe=null;this.connected=false;window.removeEventListener("popstate",this._pop);window.removeEventListener("location-changed",this._pop);document.removeEventListener("visibilitychange",this._visibility);this.shadowRoot.removeEventListener("pointerdown",this._pointer);this.shadowRoot.removeEventListener("wheel",this._wheel);window.removeEventListener("resize",this._resize);window.visualViewport?.removeEventListener("resize",this._resize);window.removeEventListener("storage",this._storage);this.shadowRoot.removeEventListener("pointercancel",this._cancel);this.shadowRoot.removeEventListener("pointerup",this._release);for(const t of this.pending.values())clearTimeout(t);this.pending.clear();this.shadowRoot.removeEventListener("click",this.click);this.shadowRoot.removeEventListener("input",this.input);this.shadowRoot.removeEventListener("change",this.change);this.shadowRoot.removeEventListener("input",this._afterInput);this.shadowRoot.removeEventListener("change",this._afterInput);this.shadowRoot.removeEventListener("keydown",this.keydown)}
 set hass(h){const changed=this._hass?.connection!==h?.connection;this._hass=h;if(changed&&this.isConnected){this.unsubscribe?.();this.unsubscribe=null;this.connected=false;this.connect()}else if(this.data&&this.theme()!==this.renderedTheme)this.render()}
 get hass(){return this._hass}
 setConfig(config){this.cardConfig=config||{};if(VIEWS.includes(config?.view)&&!this.uiRestored)this.view=config.view;if(this.isConnected&&this.data)this.routeView()}
 set route(r){this._route=r;if(this.isConnected&&this.data)this.routeView()}
 routeBase(){const parts=location.pathname.split("/").filter(Boolean);return parts[0]==="crescendo"||parts[0]==="crescendo-media"?"/"+parts[0]:null}
 uiKey(){return this.storageKey||("crescendo.ui.v4:"+ (this._hass?.user?.id||"local")+":"+(this.externalMode?"dashboard:"+this.externalPath:(this.routeBase()||"fixture")))}
 focusKey(){return "crescendo.focus.v3:"+(this._hass?.user?.id||"local")}
 syncViewport(){if(this.externalMode||!this.routeBase())return;const top=this.getBoundingClientRect().top;const h=Math.max(100,(window.visualViewport?.height||innerHeight)-Math.max(0,top));this.style.height=h+"px"}
 wheel(e){
  if(e.ctrlKey)return;this._pointer(e);
  const modal=this.shadowRoot.querySelector("dialog[open]"),path=e.composedPath();
  if(modal&&!path.includes(modal)){e.preventDefault();e.stopPropagation();return}
  // Consume a wheel gesture only in a real scrolling surface; let a nested
  // vertical list at its limit chain to its containing view. Horizontal
  // mixer scrolling remains available via trackpad/shift-wheel.
  const scale=e.deltaMode===1?16:e.deltaMode===2?(modal?.clientHeight||this.scrollSurface()?.clientHeight||innerHeight):1;
  let dx=e.deltaX*scale,dy=e.deltaY*scale;if(e.shiftKey&&!dx){dx=dy;dy=0}
  for(const el of path){if(!(el instanceof HTMLElement))continue;
   const css=getComputedStyle(el),x=/auto|scroll/.test(css.overflowX)&&el.scrollWidth>el.clientWidth+1,y=/auto|scroll/.test(css.overflowY)&&el.scrollHeight>el.clientHeight+1;
   const left=el.scrollLeft,top=el.scrollTop;
   if(x&&dx)el.scrollLeft+=dx;if(y&&dy)el.scrollTop+=dy;
   if(el.scrollLeft!==left||el.scrollTop!==top){e.preventDefault();e.stopPropagation();return}
   if(el===modal||el===this.scrollSurface())break;
  }
  if(modal){e.preventDefault();e.stopPropagation()}
 }
 scrollSurface(){return this.shadowRoot.querySelector(".settings-scroll")||this.shadowRoot.querySelector(".shell")}
 captureUI(){
  if(this.restoring||!this.hasRenderedData||!this.isConnected||document.hidden)return;
  const shell=this.scrollSurface(),view=this.shadowRoot.querySelector(".shell")?.dataset.view;
  if(shell&&view&&(view!=="history"||this.renderedHistoryReady)){this.scrolls[view]=shell.scrollTop;
   if(view==="history"){const rect=shell.getBoundingClientRect(),anchor=[...shell.querySelectorAll("[data-history-id]")].find(el=>el.getBoundingClientRect().bottom>rect.top);if(anchor)this.historyAnchor={id:anchor.dataset.historyId,offset:anchor.getBoundingClientRect().top-rect.top}}}
  for(const el of this.shadowRoot.querySelectorAll("details[data-section]"))this.sectionStates.set(el.dataset.section,el.open);
  const mixer=this.shadowRoot.querySelector(".mixer");if(mixer)this.mixerScroll=mixer.scrollLeft;
  if(this.modal&&this.shadowRoot.querySelector("dialog")?.dataset.modalKey===this.modalKey())this.modal.scroll=this.shadowRoot.querySelector("dialog").scrollTop
 }
 onScroll(e){if(this.restoring||document.hidden||!this.isConnected)return;const el=e.target;
  // Scroll events generated by DOM restoration are ignored until the layout settles.
  if(el===this.scrollSurface()&&this.view==="history"&&this.historyMenu!=null&&this.historyScrollIntent){this.historyMenu=null;this.shadowRoot.querySelector(".record-menu")?.remove()}
  this.persistUI()
 }
 modalKey(){const m=this.modal;return m?[m.type,m.id||"",m.mode||""].join(":"):""}
 serializeModal(m){if(!m||!["player","mixer","active","enroll","arrange","leave-settings"].includes(m.type))return null;return {type:m.type,id:m.id,mode:m.mode,controlScroll:m.controlScroll,scroll:m.scroll,fromFocused:m.fromFocused,returnTo:this.serializeModal(m.returnTo),destination:m.destination,ids:m.ids,selected:m.selected?[...m.selected]:undefined,search:m.search,area:m.area}}
 persistUI(){if(!this.data||!this.uiRestored)return;this.recomputeDirty();this.captureUI();try{
  const state=JSON.stringify({view:this.view,visibility:this.visibility,tab:this.tab,groupFilter:this.groupFilter,mixerFilter:this.mixerFilter,filters:this.filters,appliedFilters:this.appliedFilters,page:this.page,scrolls:this.scrolls,historyAnchor:this.historyAnchor,historyMenu:this.historyMenu,mixerScroll:this.mixerScroll,sectionStates:[...this.sectionStates],modal:this.serializeModal(this.modal),dirty:this.dirty,draft:this.dirty?this.draft:null,draftRevision:this.draftRevision,draftBase:this.dirty?this.draftBase:null});
  sessionStorage.setItem(this.uiKey(),state);localStorage.setItem(this.uiKey(),state);localStorage.setItem(this.focusKey(),JSON.stringify(this.focusIds))
 }catch{}}
 restoreUI(){if(this.uiRestored)return;this.uiRestored=true;this.storageKey=this.uiKey();try{
  const legacy=this.uiKey().replace("ui.v4","ui.v3"),v=JSON.parse(sessionStorage.getItem(this.uiKey())||localStorage.getItem(this.uiKey())||sessionStorage.getItem(legacy)||"null");this.focusIds=focusList(JSON.parse(localStorage.getItem(this.focusKey())||"null"));
  if(v&&VIEWS.includes(v.view)){for(const k of ["view","visibility","tab","groupFilter","mixerFilter","filters","appliedFilters","page","scrolls","historyAnchor","historyMenu","mixerScroll","modal","dirty","draft","draftRevision","draftBase"])if(v[k]!=null)this[k]=v[k];this.sectionStates=new Map(v.sectionStates||[]);
   if(this.modal?.mode==="lyrics"){this.modal.lyricsStatus="loading";this.modal.text=""}if(this.modal?.type==="enroll")this.modal.selected=new Set(this.modal.selected||[]);}
 }catch{}}
 routeView(){if(this.externalMode){if(location.pathname!==this.externalPath&&this.isConnected)this.dismissExternal();return;}const base=this.routeBase(),v=base?location.pathname.split("/").filter(Boolean)[1]:null;const id=new URL(location.href).searchParams.get("player");if(base&&VIEWS.includes(v)&&v!==this.view){this.nav(v,false)}else if(base&&!VIEWS.includes(v)&&this.uiRestored){this.writeRoute(this.view,true)}if(id&&this.data&&this.player(id)&&this.directId!==id){this.directId=id;this.modal={type:"player",id};this.render()}}
 writeRoute(view,replace=false){const base=this.routeBase();if(!base)return;const url=base+"/"+view;if(location.pathname===url&&!location.search)return;history[replace?"replaceState":"pushState"](null,"",url);window.dispatchEvent(new CustomEvent("location-changed",{detail:{replace}}))}
 async renameLegacy(id){try{const list=await this._hass.callWS({type:"lovelace/dashboards/list"});const item=list.find(x=>x.id===id&&x.url_path==="crescendo-media"&&x.title==="Crescendo Media");if(item)await this._hass.callWS({type:"lovelace/dashboards/update",dashboard_id:id,title:"Crescendo"})}catch(e){console.warn("Crescendo legacy sidebar rename unavailable",e)}}
 async request(op,payload={}){if(!this._hass?.callWS)throw Error("Connect to Home Assistant to use Crescendo");return this._hass.callWS({type:"crescendo/request",op,payload})}
 async connect(){
  if(this.connected)return;this.connected=true;this.restoreUI();if(this.externalMode){this.view="players";if(!this.modal||this.modal.type!==this.externalMode&&this.modal.returnTo?.type!==this.externalMode)this.modal={type:this.externalMode}}this.routeView();this.render();
  try{await this.refresh(true);if(!this.isConnected)return;this.unsubscribe=await this._hass.connection.subscribeMessage(()=>this.scheduleRefresh(),{type:"crescendo/subscribe"});if(this.view==="history")await this.history();this.lyricsSensors=await this.request("lyrics_sensors").catch(()=>[]);this.render();this.routeView();if(this.modal?.mode==="lyrics")this.loadLyrics(this.modal);if(this.view==="mixer"||this.modal?.type==="mixer")this.refreshMixer()}catch(e){this.error(e);this.connected=false}
 }
 scheduleRefresh(){clearTimeout(this.refreshTimer);this.refreshTimer=setTimeout(()=>this.refresh().catch(e=>this.error(e)),120)}
 async refresh(initial=false){
  const snapshot=await this.request("snapshot");const previous=this.data;this.data=snapshot;if(initial&&!this.externalMode&&snapshot.legacy_dashboard&&!this.renameAttempted){this.renameAttempted=true;this.renameLegacy(snapshot.legacy_dashboard)}if(snapshot.lyrics_sensors)this.lyricsSensors=snapshot.lyrics_sensors;
  if(!this.dirty||!this.draft){this.draft=clone(snapshot.settings);this.draftBase=clone(snapshot.settings);this.draftRevision=snapshot.revision}
  else if(!this.draft.categories){this.draft.categories=clone(snapshot.settings.categories||[]);for(const pref of Object.values(this.draft.players||{})){const name=pref.category?.trim();delete pref.category;if(name){let c=this.draft.categories.find(c=>c.name.toLowerCase()===name.toLowerCase());if(!c){c={id:newId(),name};this.draft.categories.push(c)}pref.categories=[c.id]}}}
  if(this.draft){this.draft.desktop_columns??=columnCount(snapshot.settings);if(this.draftBase)this.draftBase.desktop_columns??=columnCount(snapshot.settings)}this.recomputeDirty();
  if(this.view==="settings"&&!initial&&previous&&previous.revision===snapshot.revision&&JSON.stringify(previous.players.map(p=>[p.id,p.name,p.area,p.lyrics_association]))===JSON.stringify(snapshot.players.map(p=>[p.id,p.name,p.area,p.lyrics_association]))&&JSON.stringify(previous.lyrics_sensors)===JSON.stringify(snapshot.lyrics_sensors))return;
  this.focusIds=focusList(this.focusIds.map(id=>this.player(id)?.mediaId||(!id.startsWith("group:")?id:id.slice(6).split("|").find(x=>this.players.some(p=>p.id===x))))).filter(id=>this.players.some(p=>p.id===id));
  const commandConfirmed=this.reconcileCommands();if(this.modal?.type==="player"&&!this.player(this.modal.id))this.modal=this.modal.returnTo||null;
  if(this.dragging||this.masterPending||this.formEditing||this.shadowRoot.activeElement?.matches("input[data-echo],select,[data-group-member]")||this.dirty&&this.view==="settings"||this.modal&&(this.modal.mode==="lyrics"||["queue","favorites","enroll","arrange"].includes(this.modal.type)))return;
  if(commandConfirmed||initial||!previous||JSON.stringify(previous.players)!==JSON.stringify(snapshot.players)||previous.revision!==snapshot.revision)this.render();
 }
 theme(){let t=(this.draft||this.data?.settings)?.theme||"auto";return t==="auto"?(this._hass?.themes?.darkMode??matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light"):t}
 get players(){return (this.data?.players||[]).filter(p=>p.visible).sort((a,b)=>a.order-b.order||a.name.localeCompare(b.name))}
 get presentations(){return consolidate(this.players,this.data?.settings||{},"main")}
 get mixerPresentations(){return consolidate(this.players,this.data?.settings||{},"mixer")}
 focusIdentity(p){return p?.mediaId||p?.id}
 focusedPlayers(){return this.focusIds.map(id=>{const q=this.presentations.find(p=>this.focusIdentity(p)===id);return q?.group&&q.group.filter(m=>this.focusIds.includes(m.id)).length>1?this.players.find(p=>p.id===id):q||this.players.find(p=>p.id===id)}).filter(p=>p&&p.main!==false)}
 isFocused(p){return !!p&&this.focusIds.includes(this.focusIdentity(p))}
 toggleFocus(p){const id=this.focusIdentity(p);if(!id)return;this.focusIds=this.isFocused(p)?this.focusIds.filter(x=>x!==id):focusList([...this.focusIds,id]);try{localStorage.setItem(this.focusKey(),JSON.stringify(this.focusIds))}catch{}for(const app of APP_INSTANCES)if(app!==this&&app.focusKey()===this.focusKey()){app.focusIds=[...this.focusIds];if(app.data)app.render()}this.render()}
 grid(list){const s=this.data.settings;return '<div class="grid desktop-cols-'+columnCount(s)+' '+esc(s.density)+'">'+list.map(p=>card(p,s,this.theme(),this.isFocused(p))).join("")+'</div>'}

 player(id){return this.presentations.find(p=>p.id===id)||this.mixerPresentations.find(p=>p.id===id)||this.players.find(p=>p.id===id)}
 error(e){this.message=String(e?.message||e||"Request failed");this.messageError=true;this.messageScope=this.modal?"modal":this.view;this.renderMessage();clearTimeout(this.toastTimer);if(!this.message.includes("reload before saving"))this.toastTimer=setTimeout(()=>{this.message="";this.renderMessage()},6500)}
 note(s){this.message=s;this.messageError=false;this.messageScope=this.modal?"modal":this.view;this.renderMessage();clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>{this.message="";this.renderMessage()},3000)}
 renderMessage(){for(const el of this.shadowRoot.querySelectorAll(".message,.dialog-message")){const scope=el.classList.contains("dialog-message")?"modal":this.view;el.innerHTML=this.message&&this.messageScope===scope?'<div role="'+(this.messageError?"alert":"status")+'" class="toast '+(this.messageError?"error":"success")+'">'+esc(this.message)+(this.messageError?iconButton("dismiss-message","Dismiss message","","x"):"")+'</div>':""}}
 async invoke(op,payload,message){const scope=this.view,modal=this.modal;try{let result=await this.request(op,payload);if(message&&scope===this.view&&modal===this.modal)this.note(message);return result}catch(e){if(scope===this.view&&modal===this.modal)this.error(e);return null}}
 visible(p){const s=this.data.settings;return p.pinned||p.state==="playing"||p.state==="buffering"||p.state==="paused"&&s.show_paused&&(!s.paused_timeout||Date.now()/1000-p.state_since<s.paused_timeout)}
 nav(view,write=true){if(!VIEWS.includes(view))return;if(view===this.view&&!this.modal)return;if(this.view==="settings"&&view!=="settings"&&this.dirty&&this.data){if(!write)this.writeRoute("settings",true);this.modal={type:"leave-settings",destination:view};this.render();return}this.captureUI();this.historyMenu=null;this.message="";this.modal=null;this.view=view;if(write)this.writeRoute(view);if(view==="history"&&this.data){this.historyReady=false;this.history();}this.render();if(this.data)this.persistUI();if(view==="mixer"&&this.data)this.refreshMixer()}
 header(){const version=this.data?.version;return '<header><img class="logo" alt="Crescendo conductor fox" src="'+new URL("icon-"+this.theme()+".png",URLBASE)+'"><div class="heading"><h1>Crescendo</h1><div class="tagline">Whole home media player orchestration</div></div>'+(version?'<span class="version">'+esc(version)+'</span>':"")+'</header><nav class="nav" aria-label="Crescendo views">'+VIEWS.map(v=>button("nav",title(v),v,NAVICONS[v],this.view===v?"sel":"")).join("")+'</nav>'}
 render(){
  if(!this.isConnected)return;this.captureUI();this.restoring=true;const restoreSeq=(this.restoreSeq||0)+1;this.restoreSeq=restoreSeq;const scroll=this.scrolls[this.view]||0;
  const artSelector=".player .art,.player .backdrop,dialog .popup-art .art,dialog .full-lyrics .art",artKey=el=>el.closest(".player")?"card:"+el.closest(".player").dataset.cardId+":"+el.closest(".player").classList.contains("expanded-player")+":"+!!el.closest("dialog")+":"+el.className:"dialog:"+el.dataset.artKey;const oldArt=new Map();for(const el of this.shadowRoot.querySelectorAll(artSelector))oldArt.set(artKey(el),el)
  for(const el of this.shadowRoot.querySelectorAll("details[data-section]"))this.sectionStates.set(el.dataset.section,el.open);
  if(this.openNext)this.sectionStates.set(this.openNext,true);this.openNext=null;
  const navScroll=this.shadowRoot.querySelector(".nav")?.scrollLeft||0,mixScroll=this.mixerScroll??0,dialogScroll=this.modal?.scroll||0;
  this.mixerScroll=mixScroll;
  const activeEl=this.shadowRoot.activeElement;const focusKey=activeEl?.dataset?.setting||activeEl?.dataset?.pref||activeEl?.dataset?.filter;const focusId=activeEl?.dataset?.id;const caret=activeEl?.selectionStart;
  const theme=this.theme();this.renderedTheme=theme;
  let content=this.externalMode?"":!this.data?'<div class="empty">'+esc(this.message||"Connecting to Home Assistant…")+'</div>':this.view==="players"?this.playersView():this.view==="mixer"?this.mixer():this.view==="history"?this.historyView():this.view==="settings"?this.settingsView():this.creditsView();
  this.shadowRoot.innerHTML='<style>'+CSS+'</style><div class="shell '+theme+(this.externalMode?" external-shell":"")+' view-'+this.view+'" data-view="'+this.view+'">'+(this.externalMode?"":this.header())+'<div class="message"></div>' +(this.view==="settings"&&!this.externalMode?'<div class="settings-scroll">'+content+'</div>':content)+(this.data?this.modalHtml():'')+'</div>';
  this.renderMessage();
  for(const detail of this.shadowRoot.querySelectorAll("details[data-section]"))if(this.sectionStates.has(detail.dataset.section))detail.open=this.sectionStates.get(detail.dataset.section);
  if(this.view==="settings"&&!this.externalMode){const footer=this.shadowRoot.querySelector(".save");if(footer)this.shadowRoot.querySelector(".shell").append(footer)}const nav=this.shadowRoot.querySelector(".nav");if(nav)nav.scrollLeft=navScroll;const mixer=this.shadowRoot.querySelector(".mixer");if(mixer)mixer.scrollLeft=mixScroll;
  for(const dialog of this.shadowRoot.querySelectorAll("dialog")){dialog.addEventListener("cancel",e=>{e.preventDefault();this.closeModal()});dialog.showModal();dialog.scrollTop=this.modal?.scroll??dialogScroll}
  if(focusKey){let field=[...this.shadowRoot.querySelectorAll("[data-setting],[data-pref],[data-filter]")].find(x=>(x.dataset.setting||x.dataset.pref||x.dataset.filter)===focusKey&&x.dataset.id===focusId);if(field){field.focus({preventScroll:true});if(caret!=null&&field.setSelectionRange)try{field.setSelectionRange(caret,caret)}catch{}}}
  for(const el of this.shadowRoot.querySelectorAll(artSelector)){
   const k=artKey(el),previous=oldArt.get(k);if(!previous)continue;
   const oldImage=previous.querySelector(".media-art.ready"),newImage=el.querySelector(".media-art");
   if(oldImage&&newImage&&oldImage.getAttribute("src")===newImage.getAttribute("src"))newImage.replaceWith(oldImage);
   else if(oldImage&&newImage){oldImage.classList.add("prior-art");el.prepend(oldImage);newImage.addEventListener("load",()=>{oldImage.classList.remove("ready");setTimeout(()=>oldImage.remove(),650)},{once:true});newImage.addEventListener("error",()=>oldImage.remove(),{once:true})}
  }
  const surface=this.scrollSurface();surface.scrollTop=scroll;
  if(this.view==="history"&&this.historyReady&&this.historyAnchor){const anchor=[...surface.querySelectorAll("[data-history-id]")].find(e=>e.dataset.historyId===this.historyAnchor.id);if(anchor)surface.scrollTop+=anchor.getBoundingClientRect().top-surface.getBoundingClientRect().top-this.historyAnchor.offset}
  this.hasRenderedData=!!this.data;this.renderedHistoryReady=this.view==="history"&&this.historyReady;requestAnimationFrame(()=>requestAnimationFrame(()=>{if(this.restoreSeq!==restoreSeq)return;this.restoring=false;this.persistUI()}));this.setupArt();this.loadHistoryArt();this.bindArrangement();this.updateSave();this.syncIndicators();if(this.data)this.persistUI();
 }
 setupArt(){
  for(const img of this.shadowRoot.querySelectorAll(".media-art")){
   const failed=()=>{const card=img.closest(".player");img.remove();if(card){card.classList.remove("gradient","artwork","blur");card.classList.add("classic");for(const key of ["--card-palette","--card-palette2","--card-accent","--card-line","--card-glow"])card.style.removeProperty(key)}};
   const loaded=()=>{if(!img.isConnected)return;img.classList.add("ready");const card=img.closest(".player");if(!card)return;const p=this.player(card.dataset.cardId),key=img.currentSrc||img.src;let colors=this.palettes.get(key);
    if(!colors){try{const c=document.createElement("canvas");c.width=c.height=32;const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(img,0,0,32,32);const data=ctx.getImageData(2,2,28,28).data,bins=new Map();for(let i=0;i<data.length;i+=4){if(data[i+3]<180)continue;const rgb=[data[i],data[i+1],data[i+2]],k=rgb.map(v=>Math.floor(v/48)).join(","),bin=bins.get(k)||{n:0,sum:[0,0,0]};bin.n++;rgb.forEach((v,j)=>bin.sum[j]+=v);bins.set(k,bin)}const ranked=[...bins.values()].sort((a,b)=>b.n-a.n),first=ranked[0];if(first){const rgb=first.sum.map(v=>v/first.n),second=ranked.find(b=>b.n>=first.n*.22&&b.sum.map(v=>v/b.n).some((v,i)=>Math.abs(v-rgb[i])>75));const toCSS=a=>"rgb("+a.map(v=>Math.round(v)).join(",")+")";colors=[toCSS(rgb),toCSS(second?second.sum.map(v=>v/second.n):rgb.map(v=>v*.55+60)),toCSS(rgb.map(v=>v*.65+89))]}}catch{}if(colors){if(this.palettes.size>=128)this.palettes.delete(this.palettes.keys().next().value);this.palettes.set(key,colors)}}
    if(!colors){if(card.classList.contains("gradient")){card.classList.remove("gradient");card.classList.add("classic")}return}
    const contrast=colors.slice(0,2).map(c=>c.match(/\d+/g).map(Number)).map(rgb=>rgb.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4})).map(([r,g,b])=>.2126*r+.7152*g+.0722*b);
    if(card.classList.contains("gradient")){const dark=contrast.reduce((a,b)=>a+b,0)/2<.35;card.style.setProperty("--art-foreground",dark?"#fff":"#211710")}
    card.style.setProperty("--card-palette",colors[0]);card.style.setProperty("--card-palette2",colors[1]);const a=card.closest(".appearance-sample")?{accent:card.classList.contains("classic")?"fixed":"artwork",border:"artwork",glow:"artwork"}:p?.appearance||{};for(const [k,token] of [["accent","--card-accent"],["border","--card-line"],["glow","--card-glow"]])if(a[k]==="artwork"&&!card.classList.contains("classic"))card.style.setProperty(token,colors[2])
   };img.addEventListener("load",loaded,{once:true});img.addEventListener("error",failed,{once:true});if(img.complete){if(img.naturalWidth)loaded();else if(img.getAttribute("src"))failed()}
  }
 }
 groupOptions(){
  const groups=this.presentations.filter(p=>p.group).map(p=>({id:p.id,name:p.name,kind:p.groupType,members:p.group.map(x=>x.id)}));
  for(const p of this.players){const members=[...new Set([p.id,...(p.members||[])])].filter(id=>this.players.some(q=>q.id===id)).sort();if(members.length<2)continue;const id="group:"+members.join("|");if(!groups.some(g=>g.id===id))groups.push({id,name:p.name,kind:"Native group",members})}
  for(const p of this.data.settings.presets||[])groups.push({id:"preset:"+p.id,name:p.name,kind:"Saved preset",members:Object.keys(p.members)});
  for(const p of this.data.settings.systems||[])groups.push({id:"system:"+p.id,name:p.name,kind:"Logical system",members:[p.media,p.volume,p.power].filter(Boolean)});
  return groups
 }
 playerMatches(p,filter){const parts=p.group||[p];return filter==="All"||parts.some(q=>filter.startsWith("category:")?(q.categories||[]).includes(filter.slice(9)):filter.startsWith("area:")&&(q.area_id||q.area)===filter.slice(5))}
 selector(list){
  const cats=this.data.settings.categories||[],areas=[...new Map(this.data.players.map(p=>[p.area_id||p.area,p.area])).entries()].sort((a,b)=>a[1].localeCompare(b[1])),groups=this.groupOptions();
  const option=(id,name)=>'<option value="'+esc(id)+'" '+(this.tab===id?"selected":"")+'>'+esc(name)+' ('+list.filter(p=>this.playerMatches(p,id)).length+')</option>';
  if(this.tab!=="All"&&!cats.some(c=>"category:"+c.id===this.tab)&&!areas.some(([a])=>"area:"+a===this.tab))this.tab="All";
  if(!groups.some(g=>g.id===this.groupFilter))this.groupFilter="All";
  return '<div class="player-filters">'+button("visibility",this.visibility,"","refresh","signature sel")+'<select aria-label="Category or area" data-filter="category">'+option("All","All")+'<optgroup label="Categories">'+cats.map(c=>option("category:"+c.id,c.name)).join("")+'</optgroup><optgroup label="Areas">'+areas.map(([a,name])=>option("area:"+a,name)).join("")+'</optgroup></select><select aria-label="Speaker group" data-filter="speaker-group"><option value="All">All groups</option>'+groups.map(g=>'<option value="'+esc(g.id)+'" '+(this.groupFilter===g.id?"selected":"")+'>'+esc(g.kind+": "+g.name)+'</option>').join("")+'</select>'+button("mixer-popup","Mixer","","sliders-horizontal","signature")+'</div>'
 }
 playerList(onlyActive=false){
  let list=onlyActive||this.visibility==="Active"?this.presentations.filter(p=>this.visible(p)):this.players.filter(p=>p.main!==false);
  const group=this.groupOptions().find(g=>g.id===this.groupFilter);
  if(!onlyActive)list=list.filter(p=>this.playerMatches(p,this.tab)).filter(p=>!group||p.id===group.id||(p.group||[p]).some(m=>group.members.includes(m.mediaId||m.id)));
  return list
 }
 playersView(){
  const list=this.playerList(),focused=this.focusedPlayers();
  const shown=list.filter(p=>!focused.some(q=>p.id===q.id||this.focusIdentity(p)===this.focusIdentity(q)||(p.group||[]).some(m=>m.id===this.focusIdentity(q))));
  return this.selector(this.visibility==="Active"?this.presentations.filter(p=>this.visible(p)):this.players.filter(p=>p.main!==false))+
   '<div class="players-layout'+(focused.length?" has-focus":"")+'">'+
   (focused.length?'<div class="focus-wrap focus-count-'+focused.length+'">'+focused.map(p=>this.expandedPlayer(p,true)).join("")+'</div>':"")+
   (shown.length?this.grid(shown):focused.length?"":'<div class="empty">'+Icon("audio-lines")+'<strong>No matching players</strong><div>Choose All players or change the filters.</div>'+button("nav","Settings","settings")+'</div>')+'</div>'+
   (this.data.settings.presets.length?'<div class="section-title">Group presets</div><div class="toolbar">'+this.data.settings.presets.map(p=>button("preset",p.name,p.id,"speakers")).join("")+'</div>':"")
 }
 activePopup(){const list=this.playerList(true);return list.length?this.grid(list):'<div class="empty">No active players.</div>'}
 mixer(){const options=["All","Active",...this.mixerPresentations.filter(p=>p.group).map(p=>p.id)];if(!options.includes(this.mixerFilter))this.mixerFilter="All";const players=this.mixerPlayers(),adjust=players.filter(p=>capability(p,"volume")&&volumeKnown(p)),master=adjust.length?percent(adjust.reduce((n,p)=>n+p.volume,0)/adjust.length):null;
 return '<div class="mixer-toolbar"><select aria-label="Mixer filter" data-filter="mixer">'+options.map(k=>'<option value="'+esc(k)+'" '+(k===this.mixerFilter?"selected":"")+'>'+esc(this.player(k)?.name||k)+'</option>').join("")+'</select>'+iconButton("refresh-mixer","Refresh volume","","refresh")+iconButton("mute-all","Mute all","","volume-x")+iconButton("unmute-all","Unmute all","","volume-2")+'</div><div class="panel master"><div class="row"><strong class="signature grow">Master volume</strong><strong class="master-pct">'+(master==null?"—":master+"%")+'</strong></div>'+fader("master","","Whole-house master volume",master,100,!adjust.length)+'</div><div class="mixer">'+players.map(p=>'<div class="channel" style="--vol:'+Math.max(0,Math.min(1,p.volume??0))+'">'+ '<div class="channel-top">'+Icon(p.icon||"speaker")+(capability(p,'mute')?iconButton('mute',p.muted?'Unmute':'Mute',p.id,p.muted?'volume-x':'volume-2',p.muted?'selected':''):'')+'</div><button class="channel-name signature" data-action="open" data-id="'+esc(p.id)+'">'+esc(p.name)+'</button>'+volume(p,{vertical:true})+'</div>').join("")+'</div>'+(players.length?"":'<div class="empty">No players in this selection.</div>')}
 async refreshMixer(manual=false){
  if(manual&&this.refreshBusy)return;const ids=this.mixerPlayers().map(p=>p.id);if(!ids.length)return;
  if(manual){this.refreshBusy=true;this.syncIndicators()}
  try{const r=await this.invoke("refresh_volume",{ids,manual});if(manual&&r){const reported=r.filter(x=>x.status==="reported").length;const unknown=r.filter(x=>x.status==="unknown"||x.status==="unconfirmed"||x.status==="failed").length;this.note(reported+" volume reports received; "+unknown+" without a new volume report; "+(ids.length-reported-unknown)+" skipped or rate limited.");await this.refresh(true)}}finally{if(manual){this.refreshBusy=false;this.syncIndicators()}}
 }
 fullControls(p,includeFocus=true){
 let group=p.group||[];return '<div class="secondary-controls"><div class="toolbar secondary">'+
 (p.queue?iconButton("queue","Playback queue",p.id,"list-music"):"")+
'</div>'+
 (capability(p,"source")&&p.sources?.length?'<label class="field">Source<select data-input="source" data-id="'+esc(p.id)+'">'+p.sources.map(s=>'<option '+(s===p.source?"selected":"")+'>'+esc(s)+'</option>').join("")+'</select></label>':"")+
 (p.echo?'<label class="field echo-field">Echo text command<div class="echo-row"><input data-echo="'+esc(p.id)+'" placeholder="Enter a command…" maxlength="500">'+iconButton("echo-send","Send command",p.id,"send","primary")+'</div></label>':"")+
 (group.length?'<h3>Members</h3><p class="muted">'+esc(p.groupType==='Native group'?"Native group membership":"Presentation only. Crescendo does not synchronize these players.")+'</p>'+group.map(m=>'<div class="row"><span class="grow">'+esc(m.name)+'</span><div class="grow">'+volume(m)+'</div></div>').join(""):"")+
 (capability(p,"group")?'<details data-section="native-group-'+esc(p.id)+'"><summary>Native grouping</summary><div class="body">'+this.players.filter(m=>m.id!==(p.mediaId||p.id)&&m.platform===p.platform&&capability(m,"group")).map(m=>'<label class="check"><input type="checkbox" data-group-member="'+esc(m.id)+'">'+esc(m.name)+'</label>').join("")+button("join","Join selected",p.id,"speakers")+button("unjoin","Leave group",p.id)+'</div></details>':"")+'</div>'
 }
 lyricsView(p,m){const states={absent:"Crescendo uses the optional Genius Lyrics integration. Add it as a custom Integration repository, install and restart Home Assistant.",unconfigured:"Configure Genius Lyrics in Home Assistant Devices & services.",unmatched:"No reliably associated lyrics sensor. Configure Genius to monitor this player or choose a confirmed sensor below.",ambiguous:"Multiple possible sensors. Choose a confirmed sensor below.",no_media:"This player has no track and artist information.",unavailable:"Lyrics are unavailable for this track.",loading:"Loading lyrics…",error:m.text};return '<div class="full-lyrics">'+artwork(p,this.theme(),this.data.settings.fallback)+'<div><h3 class="signature">'+esc(p.title||p.name)+'</h3><div class="muted">'+esc(p.artist)+'</div><div class="lyric-content">'+esc(m.lyricsStatus==="available"?m.text:states[m.lyricsStatus]||"Lyrics unavailable")+'</div>'+(m.lyricsStatus==="absent"?'<a href="https://github.com/robert-alfaro/genius-lyrics" target="_blank" rel="noopener noreferrer">Get Genius Lyrics</a>':m.lyricsStatus==="unconfigured"?'<a href="https://my.home-assistant.io/redirect/config_flow_start/?domain=genius_lyrics" target="_blank" rel="noopener noreferrer">Configure Genius Lyrics</a>':"")+(['unmatched','ambiguous'].includes(m.lyricsStatus)&&this.lyricsSensors?.length?'<label class="field">Matching sensor<select data-lyrics-override><option value="">Choose sensor</option>'+this.lyricsSensors.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('')+'</select></label>'+button('lyrics-associate','Associate sensor',p.id):'')+'</div></div>'}
 expandedPlayer(p,focused=false){
  const art='<div class="popup-art">'+artwork(p,this.theme())+iconButton("art-full","Expand artwork",p.id,"maximize-2")+'</div>';
  return '<article '+playerAttributes(p,this.data.settings,"expanded-player"+(focused?" focused":""))+'>'+backdrop(p,this.data.settings)+'<div class="dialog-head"><h2>'+esc(p.name)+'</h2>'+(focused?iconButton("focus","Remove player focus",p.id,"pin","selected"):iconButton("close","Close","","x"))+'</div>'+'<div class="expanded"><div>'+art+'</div><div><span class="status '+esc(p.state)+'">'+esc(p.state)+'</span><h2 class="signature">'+esc(p.title||"No media")+'</h2>'+(p.album?'<div class="artist signature">'+esc(p.album)+'</div>':'')+(p.artist?'<div class="artist signature">'+esc(p.artist)+'</div>':'')+transport(p,true,iconButton("lyrics","Lyrics",p.id,"mic-vocal")+(!focused?iconButton("focus",this.isFocused(p)?"Remove player focus":"Focus player on main page",p.id,"pin",this.isFocused(p)?"selected":""):""))+volume(p)+progress(p)+'</div></div>'+this.fullControls(p)+'</article>'
 }
 modalHtml(){
 if(!this.modal)return "";let m=this.modal,p=this.player(m.id),body="",heading="",full=false;
 if(m.type==="mixer"){heading="Whole-home mixer";body=this.mixer();full=true}
 else if(m.type==="active"){heading="Active players";body=this.activePopup();full=true}
 else if(m.type==="leave-settings"){heading="Unsaved changes";body="<p>Save your changes before leaving Settings?</p><div class='toolbar'>"+button("save-continue","Save and continue","","","primary")+button("discard-continue","Discard changes")+button("close","Stay in Settings")+"</div>"}
 else if(m.type==="enroll"){heading="Select players";body=this.enrollView(m)}
 else if(m.type==="arrange"){heading="Arrange players";body=this.arrangeView(m)}
 else if(!p&&m.type!=="favorites")return "";
 else if(m.type==="player"){
  heading=p.name;let art='<div class="popup-art">'+artwork(p,this.theme(),this.data.settings.fallback)+iconButton("art-full",m.mode==="art"?"Minimize artwork":"Expand artwork",p.id,m.mode==="art"?"minimize":"maximize-2")+'</div>';
  if(m.mode==="art"){full=true;body='<div class="art-mode">'+art+'<h2 class="signature">'+esc(p.title||p.name)+'</h2><div class="muted">'+esc(p.artist)+'</div></div>'}
  else if(m.mode==="lyrics"){full=true;body=this.lyricsView(p,m)}
  else body=this.expandedPlayer(p);
 }
 else if(m.type==="queue"){heading="Playback queue";const q=m.queue||{},actions=q.actions||[];body=m.text?'<div class="banner">'+esc(m.text)+'</div>':'<div class="panel">'+(q.items||[]).map((x,i)=>'<div class="row"><span>'+(q.offset+i+1)+'</span><div class="grow">'+esc(x.name)+(x.id===q.current_id?' <small>Playing</small>':'')+'</div><div class="actions">'+(x.id&&actions.includes("play")?button("queue-play","Play",x.id,"play"):"")+(x.id&&x.id!==q.current_id&&actions.includes("move")?button("queue-up","Move up",x.id)+button("queue-down","Move down",x.id):"")+(x.id&&x.id!==q.current_id&&actions.includes("remove")?button("queue-remove","Remove",x.id,"","danger"):"")+'</div></div>').join("")+'<div class="toolbar">'+(q.offset?button("queue-prev","Previous"):"")+(q.items?.length===100&&(q.total==null||q.offset+100<q.total)?button("queue-next","Next"):"")+button("queue-refresh","Refresh")+'</div></div>'}
 else if(m.type==="favorites"){heading="Select an existing favorite";body='<label class="field">Playback target<select data-fav-player>'+this.data.players.filter(x=>this.draft.presets[m.index].members[x.id]&&x.favorites).map(x=>'<option value="'+esc(x.id)+'" '+(x.id===m.id?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label><label class="field">Media type<select data-fav-kind><option value="playlist" '+(m.kind==="playlist"?"selected":"")+'>Playlists</option><option value="radio" '+(m.kind==="radio"?"selected":"")+'>Radio</option><option value="album" '+(m.kind==="album"?"selected":"")+'>Albums</option><option value="track" '+(m.kind==="track"?"selected":"")+'>Tracks</option></select></label>'+(m.text?'<div class="muted">'+esc(m.text)+'</div>':(m.items||[]).map((x,i)=>'<div class="row"><span class="grow">'+esc(x.name||x.uri)+'</span>'+button("favorite-select","Select",String(i))+'</div>').join(""))+'<div class="toolbar">'+(m.offset?button("favorite-prev","Previous"):"")+(m.items?.length===100?button("favorite-next","Next"):"")+'</div>'}

 else return "";
 const isControls=m.type==="player"&&!m.mode;return '<dialog data-modal-key="'+esc(this.modalKey())+'" '+(isControls?'class="player-dialog"':full?'class="dialog-full"':"")+'>'+(isControls?"":'<div class="dialog-head"><h2>'+esc(heading)+'</h2>'+iconButton("close","Close","","x")+'</div>')+'<div class="dialog-message"></div>'+body+'</dialog>' 
 }
 closeModal(){if(this.modal){this.message="";if(this.modal.type==="player"&&this.modal.mode){if(this.modal.fromFocused){this.modal=null;this.render();return}this.modal.mode=null;this.modal.scroll=this.modal.controlScroll||0;this.render();return}if(this.modal.fromFocused){this.modal=null;this.render();return}if(this.modal.returnTo)this.modal=this.modal.returnTo;else this.modal=null;if(this.externalMode&&!this.modal){this.dismissExternal();return}this.render()}}
 historyView(){const f=this.filters,has=Object.values(this.appliedFilters).some(Boolean),historyPlayers=[...new Map([...this.historyPlayers.map(p=>({id:p.player,name:p.name})),...this.players].map(p=>[p.id,p])).values()].sort((a,b)=>a.name.localeCompare(b.name));let previous="";
 const filters='<div class="fields history-fields"><label class="field wide">Search<input data-filter="history-search" placeholder="Track, artist or album" value="'+esc(f.search||"")+'"></label><label class="field">From<input type="date" data-filter="history-start" value="'+esc(f.startDate||"")+'"></label><label class="field">Through<input type="date" data-filter="history-end" value="'+esc(f.endDate||"")+'"></label><label class="field">Player<select data-filter="history-player"><option value="">All players</option>'+historyPlayers.map(p=>'<option value="'+esc(p.id)+'" '+(f.player===p.id?"selected":"")+'>'+esc(p.name)+'</option>').join("")+'</select></label><label class="field">Media type<select data-filter="history-type">'+["","music","track","video","movie","tvshow","episode","channel","podcast","unknown"].map(k=>'<option value="'+k+'" '+((f.media_type||"")===k?"selected":"")+'>'+esc(k||"All types")+'</option>').join("")+'</select></label></div><div class="toolbar">'+button("history-apply","Apply filters","","search","primary")+button("history-reset","Reset")+'</div>';
 return '<div class="history-tools">'+sections("Search & filters",filters)+iconButton("export","Export CSV","","download")+'</div>'+(has?'<div class="muted">Filters active</div>':"")+'<div class="history-list">'+(this.rows.length?this.rows.map(r=>{
  const d=new Date(r.started*1000),day=d.toDateString(),today=new Date(),yesterday=new Date();yesterday.setDate(today.getDate()-1);let h=day!==previous?'<h3 class="history-date">'+esc(day===today.toDateString()?"Today":day===yesterday.toDateString()?"Yesterday":d.toLocaleDateString())+'</h3>':"";previous=day;
  const art=this.historyArt.get(r.id)||r.artwork_demo||"",info=[r.artist,r.album&&r.album!==r.artist?r.album:""].filter(Boolean).join(" · "),replay=r.media_id&&r.players.some(x=>this.players.some(p=>p.id===x.player&&capability(p,"replay")));
  return h+'<article class="history-record" data-history-id="'+esc(r.id)+'">'+artwork({id:r.id,artwork:art},this.theme(),this.data.settings.fallback)+'<div class="grow"><strong class="signature">'+esc(r.title||"Untitled")+'</strong><div class="muted">'+esc(info)+'</div><div class="history-meta">'+esc(d.toLocaleTimeString([], {hour:"numeric",minute:"2-digit"}))+' · '+esc(time(r.listened))+(r.ended==null?' · <b>In progress</b>':'')+'</div><div class="muted">'+esc(r.players.map(p=>p.name).join(", "))+'</div></div>'+(replay||r.ended!=null?'<div class="record-actions">'+iconButton("history-menu","Record actions",String(r.id),"more")+(this.historyMenu===r.id?'<div class="record-menu">'+(replay?button("replay","Replay",String(r.id),"play"):"")+(r.ended!=null?button("delete-history","Delete",String(r.id),"","danger"):"")+'</div>':"")+'</div>':"")+'</article>'
 }).join(""):'<div class="empty">No matching playback history.</div>')+'</div><div class="toolbar">'+(this.page>0?button("history-prev","Previous"):"")+'<span class="muted">Page '+(this.page+1)+'</span>'+(this.rows.length===100?button("history-next","Next"):"")+'</div>'
 }
 async loadHistoryArt(){if(this.view!=="history")return;for(const r of this.rows.filter(r=>r.artwork_cached&&!this.historyArt.has(r.id)&&!this.historyPending.has(r.id)).slice(0,4)){this.historyPending.add(r.id);this.request("history_art",{id:r.id}).then(img=>{if(this.historyArt.size>=256)this.historyArt.delete(this.historyArt.keys().next().value);this.historyArt.set(r.id,typeof img==="string"&&img.startsWith("data:image/jpeg;base64,")?img:"");if(this.view==="history")this.render()}).catch(()=>this.historyArt.set(r.id,"")).finally(()=>this.historyPending.delete(r.id))}}
 queryFilters(){const f=this.appliedFilters;const p={search:f.search||"",offset:this.page*100,limit:100};if(f.startDate)p.start=new Date(f.startDate+"T00:00:00").getTime()/1000;if(f.endDate){let e=new Date(f.endDate+"T00:00:00");e.setDate(e.getDate()+1);p.end=e.getTime()/1000}if(f.player)p.player=f.player;if(f.media_type)p.media_type=f.media_type;return p}
 async loadLyrics(m){const p=this.player(m.id);if(!p)return;try{const r=await this.request("lyrics",{id:p.mediaId||p.id});if(this.modal===m&&m.mode==="lyrics"){m.lyricsStatus=r.status;m.text=r.lyrics||"";m.association=r.association;this.render()}}catch(e){if(this.modal===m){m.lyricsStatus="error";m.text=String(e.message||e);this.render()}}}
 async history(){this.historyChecked=Date.now();const seq=(this.historySequence||0)+1;this.historySequence=seq;const [r,players]=await Promise.all([this.invoke("history",this.queryFilters()),this.request("history_players").catch(()=>[])]);if(r&&seq===this.historySequence){this.rows=r;this.historyReady=true;if(this.historyMenu!=null&&!r.some(x=>x.id===this.historyMenu))this.historyMenu=null;this.historyPlayers=players;if(this.view==="history")this.render()}}
 prefField(p,k,label,type="text",opts={}){let v=this.draft.players[p.id]?.[k]??(["main","mixer"].includes(k)?true:undefined),attributes='data-pref="'+k+'" data-id="'+esc(p.id)+'"';if(type==="checkbox")return '<label class="check"><input type="checkbox" '+attributes+' '+(v?"checked":"")+'>'+esc(label)+'</label>';if(type==="select")return '<label class="field">'+esc(label)+'<select '+attributes+'><option value="">Inherit / default</option>'+Object.entries(opts).map(([k,l])=>'<option value="'+esc(k)+'" '+(v===k?"selected":"")+'>'+esc(l)+'</option>').join("")+'</select></label>';return '<label class="field">'+esc(label)+'<input type="'+type+'" '+attributes+' value="'+esc(v??"")+'" '+(type==="number"?'min="0" max="'+(k==="maximum"?100:100000)+'"':"")+'></label>'}
 enrolledDraft(){const s=this.draft;return Object.keys(s.players).filter(id=>s.players[id].visible).map(id=>this.data.players.find(p=>p.id===id)||{id,name:s.players[id].name||"Unavailable player",area:"Unavailable"}).sort((a,b)=>(s.players[a.id].order??1000)-(s.players[b.id].order??1000)||a.name.localeCompare(b.name))}
 enrollView(m){const all=this.data.players,filtered=all.filter(p=>[p.name,p.area,p.platform].join(" ").toLowerCase().includes((m.search||"").toLowerCase())&&(!m.area||p.area===m.area));return '<div class="fields"><label class="field">Search<input data-filter="enroll-search" value="'+esc(m.search||"")+'"></label><label class="field">Area<select data-filter="enroll-area"><option value="">All areas</option>'+[...new Set(all.map(p=>p.area))].sort().map(a=>'<option '+(a===m.area?"selected":"")+'>'+esc(a)+'</option>').join("")+'</select></label></div><p class="muted">'+m.selected.size+' selected</p><div class="items enrollment">'+filtered.map(p=>'<label class="check"><input type="checkbox" data-enroll="'+esc(p.id)+'" '+(m.selected.has(p.id)?"checked":"")+'><span>'+esc(p.name)+' <small class="muted">'+esc(p.area)+'</small></span></label>').join("")+'</div><div class="toolbar">'+button("enroll-done","Done","","check","primary")+button("close","Cancel")+'</div>'}
 arrangeView(m){return '<div class="items arrange-list">'+m.ids.map((id,i)=>'<div class="row arrange-row" draggable="true" data-arrange="'+esc(id)+'"><span class="muted">'+(i+1)+'</span><span class="grow">'+esc(this.draft.players[id]?.name||this.data.players.find(p=>p.id===id)?.name||"Unavailable player")+'</span>'+iconButton("arrange-up","Move up",id,"arrow-up")+iconButton("arrange-down","Move down",id,"arrow-down")+'</div>').join("")+'</div><div class="toolbar">'+button("arrange-done","Done","","check","primary")+button("close","Cancel")+'</div>'}
 bindArrangement(){if(this.modal?.type!=="arrange")return;for(const el of this.shadowRoot.querySelectorAll("[data-arrange]")){el.ondragstart=e=>{e.dataTransfer.setData("text/plain",el.dataset.arrange)};el.ondragover=e=>e.preventDefault();el.ondrop=e=>{e.preventDefault();const id=e.dataTransfer.getData("text/plain"),ids=this.modal.ids,i=ids.indexOf(id),j=ids.indexOf(el.dataset.arrange);if(i>=0&&j>=0){ids.splice(i,1);ids.splice(j,0,id);this.render()}}}}
 appearancePreview(mode,p=null){const appearance=mode||this.draft.card_appearance||"classic",tokens={background:appearance,accent:appearance==="classic"?"fixed":"artwork",border:appearance==="classic"?"fixed":"artwork",glow:appearance==="classic"?"fixed":"artwork"};const source={id:"preview",name:"Sample player",state:"playing",title:"Evening Reverie",artist:"Sample Ensemble",album:"An original fixture",artwork:new URL("sample-art.png",URLBASE).href,volume:.58,maximum:100,caps:["volume","mute","pause","next"],icon:"speaker"};return '<div class="appearance-sample desktop-cols-'+columnCount(this.draft)+'" inert aria-label="Desktop card appearance preview"><span class="muted preview-label">Desktop preview</span>'+card({...source,appearance:tokens},this.draft,this.theme())+'</div>'}
 updatePreview(){for(const sample of this.shadowRoot.querySelectorAll(".appearance-sample")){const pid=sample.closest("details[data-section^=player-]")?.dataset.section.slice(7);const wrap=document.createElement("div");wrap.innerHTML=this.appearancePreview(pid?this.draft.players[pid]?.card_appearance:this.draft.card_appearance);sample.replaceWith(wrap.firstChild)}this.setupArt();this.updateSave();this.persistUI()}
 openPlayer(id){this.captureUI();this.message="";this.modal={type:"player",id,returnTo:["mixer","active"].includes(this.modal?.type)?this.modal:null};this.render()}
 categoryPicker(p){
  const cats=this.draft.categories||[],ids=this.draft.players[p.id]?.categories??p.categories??[];
  return '<div class="category-picker"><label class="field">Categories<input data-category-search placeholder="Search categories"></label><div class="category-items">'+cats.map(c=>'<label class="check" data-category-name="'+esc(c.name.toLowerCase())+'"><input type="checkbox" data-category-assign="'+esc(c.id)+'" data-id="'+esc(p.id)+'" '+(ids.includes(c.id)?"checked":"")+'>'+esc(c.name)+'</label>').join("")+'</div>'+button("category-add","Add category",p.id,"plus")+'</div>'
 }
 categoryManager(){return '<div class="category-library">'+(this.draft.categories||[]).map(c=>'<div class="row"><span class="grow">'+esc(c.name)+' <small class="muted">('+this.enrolledDraft().filter(p=>(this.draft.players[p.id].categories??p.categories??[]).includes(c.id)).length+')</small></span>'+iconButton("category-up","Move up",c.id,"arrow-up")+iconButton("category-down","Move down",c.id,"arrow-down")+button("category-rename","Rename",c.id)+button("category-delete","Delete",c.id,"","danger")+'</div>').join("")+button("category-add","Add category","","plus")+'</div>'}
 dashboardYaml(kind){const k=kind.includes("active")?"active":"mixer";return kind.startsWith("bubble")?"type: vertical-stack\ncards:\n  - type: custom:bubble-card\n    card_type: pop-up\n    hash: '#crescendo-"+k+"'\n  - type: custom:crescendo-launcher\n    popup: "+k:"type: custom:crescendo-launcher\npopup: "+k}
 dashboardSettings(){return '<p>Register the module as a Lovelace JavaScript resource once, then add a launcher card. No dashboard is modified automatically.</p><code>/crescendo_static/crescendo.js?v='+esc(this.data.version)+'</code>'+[["mixer","Mixer"],["active","Active players"],["bubble-mixer","Bubble Card: Mixer"],["bubble-active","Bubble Card: Active players"]].map(([k,label])=>'<h3>'+esc(label)+'</h3><pre>'+esc(this.dashboardYaml(k))+'</pre>'+button("copy-yaml","Copy YAML",k)).join("")+'<p>Floating Nav Bar: the current editor needs a custom-event adapter. Dispatch <code>ll-custom</code> with <code>{crescendo: {popup: "mixer"}}</code> or <code>popup: "active"</code> from a dashboard with a launcher. See README.</p>'}
 recomputeDirty(){if(this.data?.settings&&this.draft){this.draftBase??=clone(this.data.settings);this.draft.desktop_columns??=columnCount(this.data.settings);this.draftBase.desktop_columns??=columnCount(this.data.settings);this.dirty=!sameSettings(this.draft,this.draftBase)}return this.dirty}
 updateSave(){this.recomputeDirty();const save=this.shadowRoot.querySelector(".save");if(!save)return;save.querySelector(".muted").textContent=this.dirty?"Unsaved changes":"All changes saved";save.classList.toggle("dirty",this.dirty);save.querySelector('[data-action="save"]').disabled=!this.dirty||this.saving;save.querySelector('[data-action="discard"]').disabled=!this.dirty}
 async saveDraft(){if(this.saving)return false;this.saving=true;this.updateSave();this.shadowRoot.querySelector(".settings-scroll")?.setAttribute("inert","");try{const r=await this.invoke("save",{settings:this.draft,revision:this.draftRevision},"Settings saved");if(!r)return false;this.dirty=false;this.data={...this.data,...r};this.draft=clone(r.settings);this.draftBase=clone(r.settings);this.draftRevision=r.revision;this.render();return true}finally{this.saving=false;this.shadowRoot.querySelector(".settings-scroll")?.removeAttribute("inert");this.updateSave();this.persistUI()}}
 settingsView(){
 const s=this.draft||this.data.settings,selected=this.enrolledDraft();
 const playerSelect='<div class="toolbar">'+button("enroll-open","Select players","","plus","primary")+button("arrange-open","Arrange players","","list")+'</div><div class="selected-list">'+selected.map(p=>'<div class="selected-player"><div class="selected-name">'+esc(s.players[p.id].name||p.name)+'</div><div class="participation">'+this.prefField(p,"main","Show on main page","checkbox")+this.prefField(p,"mixer","Show in whole-house mixer","checkbox")+this.prefField(p,"pinned","Keep visible when inactive","checkbox")+'</div><details data-section="player-'+esc(p.id)+'"><summary>Advanced settings</summary><div class="body">'+'<div class="fields">'+this.prefField(p,"name","Custom name")+this.prefField(p,"icon","Icon","select",{speaker:"Speaker",tv:"TV",radio:"Radio",headphones:"Headphones",music:"Music"})+this.categoryPicker(p)+this.prefField(p,"maximum","Maximum volume (%)","number")+this.prefField(p,"card_appearance","Card appearance","select",LOOKS)+'</div><div class="muted">'+esc(({automatic:"Genius sensor associated automatically",manual:"Manual Genius association",ambiguous:"Genius association ambiguous; see Lyrics",unmatched:"No matching Genius sensor"})[p.lyrics_association]||"Genius not configured")+'</div>'+this.appearancePreview(s.players[p.id].card_appearance,p)+this.prefField(p,"fixed","Treat as fixed-volume","checkbox")+button("remove-player","Remove player",p.id,"","danger")+'</div></details></div>').join("")+'</div>';
 return '<div class="section-title">Settings</div><div class="muted">Settings are saved on Home Assistant and shared across browsers.</div>'+
 sections("Players ("+selected.length+")",playerSelect,true,"Players")+
 sections("Manage categories",this.categoryManager())+
 sections("Dashboard integration",this.dashboardSettings())+
 sections("Logical entertainment systems",this.systemEditor(s))+
 sections("Speaker group presets",this.presetEditor(s))+
 sections("Player presentation",this.appearancePreview(s.card_appearance)+'<div class="fields">'+select("theme","Theme",s.theme,THEMES)+select("card_appearance","Card appearance",s.card_appearance,LOOKS)+select("layout","Compact card layout",s.layout,{balanced:"Artwork-balanced",bubble:"Bubble",compact:"Compact"})+select("density","Card density",s.density,{adaptive:"Adaptive",comfortable:"Comfortable",dense:"Dense"})+select("desktop_columns","Desktop player columns",columnCount(s),{2:"2 columns",3:"3 columns",4:"4 columns",5:"5 columns",6:"6 columns"})+numeric("paused_timeout","Paused visibility timeout (seconds; 0 = unlimited)",s.paused_timeout,0,86400)+'</div>'+check("show_paused","Show paused players",s.show_paused))+
 sections("Volume",'<div class="fields">'+numeric("step","Volume step",s.step,1,25,"%")+numeric("volume_timing","Slider command interval",s.volume_timing,100,2000,"ms")+'</div>'+select("group_mode","Group volume adjustment",s.group_mode,GROUPMODE))+
 sections("History and privacy",check("history_enabled","Collect playback history",s.history_enabled)+numeric("retention","Retention (days)",s.retention,1,3650)+'<p class="muted">History stays in Home Assistant and can be exported from History.</p>'+button("clear-history","Clear history","","","danger")+'')+
 sections("Lyrics",'<p>'+ (this.data.genius?"Genius Lyrics is available. Crescendo associates monitored players automatically; manual association is offered in Lyrics only when necessary.":"Install the optional Genius Lyrics integration to enable this feature.")+'</p>')+
 sections("Backup and restore",button("backup-settings","Back up settings","","download")+(this.data.backups||[]).filter(b=>b.kind==="settings").map(b=>'<div class="backup-row"><span>'+esc(b.kind+" · "+new Date(b.time*1000).toLocaleString())+'</span>'+button("restore-backup","Restore",b.id)+'</div>').join(""))+
 '<div class="save">'+button("save","Save","","check","primary")+button("discard","Discard changes")+'<span class="muted"></span></div>'
 }
 systemEditor(s){return (s.systems||[]).map((r,i)=>'<details data-section="system-'+esc(r.id)+'"><summary>'+esc(r.name||"Entertainment system")+button("edit-system","Edit",r.id)+'</summary><div class="body"><label class="field">Name<input data-system="name" data-index="'+i+'" value="'+esc(r.name)+'"></label>'+["media","volume","power"].map(k=>'<label class="field">'+title(k)+' device<select data-system="'+k+'" data-index="'+i+'"><option value="">Not set</option>'+this.data.players.filter(p=>s.players[p.id]?.visible).map(p=>'<option value="'+esc(p.id)+'" '+(p.id===r[k]?"selected":"")+'>'+esc(p.name)+'</option>').join("")+'</select></label>').join("")+button("reset-system","Reset edits",r.id)+button("remove-system","Delete",String(i),"","danger")+'</div></details>').join("")+button("add-system","Add system","","plus")}
 presetEditor(s){return (s.presets||[]).map((r,i)=>'<details data-section="preset-'+esc(r.id)+'"><summary>'+esc(r.name||"Group preset")+'</summary><div class="body"><label class="field">Name<input data-preset="name" data-index="'+i+'" value="'+esc(r.name)+'"></label><label class="check"><input type="checkbox" data-preset="native" data-index="'+i+'" '+(r.native?"checked":"")+'>Use native grouping when compatible</label>'+this.data.players.filter(p=>s.players[p.id]?.visible).map(p=>'<div class="row preset-member"><label class="check grow"><input type="checkbox" data-member="'+esc(p.id)+'" data-index="'+i+'" '+(r.members[p.id]?"checked":"")+'>'+esc(p.name)+'</label>'+(r.members[p.id]?'<input type="number" aria-label="Starting volume" min="0" max="100" data-member-volume="'+esc(p.id)+'" data-index="'+i+'" value="'+r.members[p.id].volume+'"><select aria-label="Mute preference" data-member-mute="'+esc(p.id)+'" data-index="'+i+'"><option value="" '+(r.members[p.id].mute==null?"selected":"")+'>Keep mute</option><option value="true" '+(r.members[p.id].mute===true?"selected":"")+'>Mute</option><option value="false" '+(r.members[p.id].mute===false?"selected":"")+'>Unmute</option></select>':"")+'</div>').join("")+'<div class="row"><span class="grow">'+esc(r.favorite?.name||"No favorite selected")+'</span>'+button("favorite-open","Choose favorite",String(i))+(r.favorite?button("favorite-clear","Clear favorite",String(i)):"")+'</div><div class="toolbar">'+button("reset-preset","Reset",r.id)+button("duplicate-preset","Duplicate",String(i))+button("remove-preset","Delete",String(i),"","danger")+'</div></div></details>').join("")+button("add-preset","Add preset","","plus")}
 creditsView(){return '<div class="panel"><h2>Credits</h2><p class="muted">Crescendo · Whole home media player orchestration · MIT</p>'+credits.map(([name,url,desc])=>'<div class="credit"><div class="grow"><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(name)+'</a><p>'+esc(desc)+'</p></div></div>').join("")+'<p class="muted">Original application artwork: approved Crescendo conductor foxes. Inspiration is not direct code reuse. Bundled font and icon licenses accompany this integration.</p></div>'}
 click=async e=>{
  if(e.target.closest(".appearance-sample"))return;if(this.historyMenu!=null&&!e.target.closest(".record-actions")){this.historyMenu=null;this.persistUI();this.shadowRoot.querySelector(".record-menu")?.remove()}const b=e.target.closest("button[data-action]");
  if(!b){
   const dialog=e.target.closest("dialog");if(dialog&&e.target===dialog){let r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)this.closeModal()}
   const p=e.target.closest(".player");if(p&&!p.classList.contains("expanded-player")&&!e.target.closest("input,select,button")&&p.dataset.cardId){this.openPlayer(p.dataset.cardId)}
   if(e.target.matches('[data-filter="picker"]')){this.pickerOpen=true;this.render();this.shadowRoot.querySelector('[data-filter="picker"]')?.focus()}
   return
  }
  e.stopPropagation();let {action,id,value}=b.dataset,p=this.player(id);
  if(action==="nav"){this.nav(id);return}
  if(action==="dismiss-message"){this.message="";this.renderMessage();return}
  if(action==="close"){this.closeModal();return}
  if(action==="visibility"){this.visibility=this.visibility==="Active"?"All players":"Active";this.render();return}
  if(action==="tab"){this.tab=id;this.render();return}
  if(action==="open"){this.message="";this.pickerOpen=false;this.picker="";this.openPlayer(id);return}
  if(action==="mixer-popup"){this.modal={type:"mixer"};this.render();this.refreshMixer();return}
  if(action==="focus"){this.toggleFocus(p);return}
  if(action==="pin-player"){const player=this.players.find(x=>x.id===id);if(player){let r=await this.invoke("pin",{id,pinned:!player.pinned});if(r)await this.refresh()}return}
  if(action==="art-full"){if(this.modal?.type!=="player")this.modal={type:"player",id,fromFocused:!this.modal&&this.isFocused(p),returnTo:this.modal};if(this.modal.mode!=="art")this.modal.controlScroll=this.shadowRoot.querySelector("dialog")?.scrollTop||0;if(this.modal.mode==="art"&&this.modal.fromFocused){this.modal=null;this.render();return}this.modal.mode=this.modal.mode==="art"?null:"art";this.modal.scroll=this.modal.mode?0:(this.modal.controlScroll||0);this.render();if(!this.modal.mode)this.shadowRoot.querySelector("dialog").scrollTop=this.modal.controlScroll||0;return}
  if(action==="lyrics-back"){this.closeModal();return}
  if(action==="lyrics"){if(this.modal?.type!=="player")this.modal={type:"player",id,fromFocused:!this.modal&&this.isFocused(p),returnTo:this.modal};const m=this.modal;m.controlScroll=this.shadowRoot.querySelector("dialog")?.scrollTop||0;m.mode="lyrics";m.scroll=0;m.text="";m.lyricsStatus="loading";this.render();await this.loadLyrics(m);return}
  if(action==="lyrics-associate"){const sensor=this.shadowRoot.querySelector("[data-lyrics-override]")?.value;if(sensor&&p){const r=await this.invoke("lyrics_override",{id:p.mediaId||id,sensor});if(r){await this.refresh();await this.loadLyrics(this.modal)}}return}
  if(action==="enroll-open"){this.modal={type:"enroll",selected:new Set(this.enrolledDraft().map(x=>x.id)),search:"",area:""};this.render();return}
  if(action==="enroll-done"){const ids=this.modal.selected,old=this.enrolledDraft();if(old.some(p=>!ids.has(p.id))&&!confirm("Remove deselected players from Crescendo? Configuration and history are retained."))return;let order=Math.max(0,...old.map(p=>this.draft.players[p.id].order??1000));for(const p of old)if(!ids.has(p.id))this.draft.players[p.id].visible=false;for(const id of ids){const pref=this.draft.players[id]??={};if(!pref.visible){pref.order=++order;pref.main??=true;pref.mixer??=true;pref.pinned??=false;pref.categories??=clone(this.data.players.find(p=>p.id===id)?.categories||[]);pref.visible=true}}this.dirty=true;this.closeModal();return}
  if(action==="remove-player"){if(confirm("Remove this player from Crescendo? Its settings and history are retained.")){this.draft.players[id].visible=false;this.dirty=true;this.render()}return}
  if(action==="arrange-open"){this.modal={type:"arrange",ids:this.enrolledDraft().map(p=>p.id)};this.render();return}
  if(action==="arrange-up"||action==="arrange-down"){const ids=this.modal.ids,i=ids.indexOf(id),j=i+(action==="arrange-up"?-1:1);if(j>=0&&j<ids.length){[ids[i],ids[j]]=[ids[j],ids[i]];this.render()}return}
  if(action==="arrange-done"){this.modal.ids.forEach((id,i)=>this.draft.players[id].order=i);this.dirty=true;this.closeModal();return}
  if(action==="refresh-mixer"){await this.refreshMixer(true);return}
  if(action==="history-reset"){this.historyMenu=null;this.filters={};this.appliedFilters={};this.page=0;await this.history();return}
  if(action==="history-menu"){this.historyMenu=this.historyMenu===Number(id)?null:Number(id);this.render();return}
  if(action==="queue"){await this.loadQueue(id,0);return}
  if(action.startsWith("queue-")&&this.modal?.type==="queue"){const m=this.modal,q=m.queue||{};if(["queue-refresh","queue-next","queue-prev"].includes(action)){await this.loadQueue(m.id,Math.max(0,(q.offset||0)+(action==="queue-next"?100:action==="queue-prev"?-100:0)));return}
   const actionName=action==="queue-play"?"play":action==="queue-remove"?"remove":"move";if(actionName==="remove"&&!confirm("Remove this track from the existing queue?"))return;
   const target=this.player(m.id);if(target&&await this.invoke("queue_edit",{id:target.mediaId||m.id,item:id,queue_id:q.queue_id,offset:q.offset,action:actionName,shift:action==="queue-up"?-1:1},"Queue command submitted"))await this.loadQueue(m.id,q.offset);return}
  if(action==="favorite-open"){const i=Number(id),preset=this.draft.presets[i],player=this.data.players.find(x=>preset.members[x.id]&&x.favorites);if(!player){this.error("Select a Music Assistant player in the preset first.");return}this.modal={type:"favorites",index:i,id:player.id,kind:"playlist",offset:0};await this.loadFavorites();return}
  if(action==="favorite-clear"){delete this.draft.presets[Number(id)].favorite;this.dirty=true;this.render();return}
  if(action==="favorite-select"&&this.modal?.type==="favorites"){let m=this.modal,item=m.items[Number(id)];if(item){this.draft.presets[m.index].favorite={player:m.id,kind:m.kind,uri:item.uri,name:item.name};this.dirty=true;this.closeModal()}return}
  if(["favorite-next","favorite-prev"].includes(action)&&this.modal?.type==="favorites"){this.modal.offset=Math.max(0,this.modal.offset+(action==="favorite-next"?100:-100));await this.loadFavorites();return}
  if(action==="save"){await this.saveDraft();return}
  if(action==="save-continue"||action==="discard-continue"){const destination=this.modal.destination;if(action==="save-continue"&&!await this.saveDraft())return;if(action==="discard-continue"){this.draft=clone(this.data.settings);this.draftBase=clone(this.data.settings);this.draftRevision=this.data.revision;this.dirty=false}this.modal=null;this.nav(destination);return}
  if(action.startsWith("category-")){const cats=this.draft.categories??=[];const idx=cats.findIndex(c=>c.id===id);
   if(action==="category-add"||action==="category-rename"){const name=prompt("Category name",action==="category-rename"?cats[idx]?.name:"")?.trim();if(!name)return;if(name.length>100||cats.some((c,i)=>i!==(action==="category-rename"?idx:-1)&&c.name.toLowerCase()===name.toLowerCase())){this.error("Choose a unique category name (up to 100 characters)");return}if(action==="category-rename"){if(idx<0)return;cats[idx].name=name}else{const cat={id:newId(),name};cats.push(cat);if(id&&this.draft.players[id]){const pref=this.draft.players[id];(pref.categories??=clone(this.data.players.find(p=>p.id===id)?.categories||[])).push(cat.id)}}}
   else if(action==="category-delete"&&idx>=0){if(!confirm("Delete this category and remove its assignments? Players are retained."))return;cats.splice(idx,1);for(const p of Object.values(this.draft.players))if(p.categories)p.categories=p.categories.filter(x=>x!==id)}
   else if(idx>=0){const next=idx+(action==="category-up"?-1:1);if(next<0||next>=cats.length)return;[cats[idx],cats[next]]=[cats[next],cats[idx]]}else return;
   this.dirty=true;this.render();return}
  if(action==="copy-yaml"){try{await navigator.clipboard.writeText(this.dashboardYaml(id));this.note("YAML copied")}catch{this.error("Clipboard unavailable. Select and copy the example.")}return}
  if(action==="discard"){this.draft=clone(this.data.settings);this.draftBase=clone(this.data.settings);this.draftRevision=this.data.revision;this.dirty=false;this.render();return}
  if(action==="backup-settings"){if(await this.invoke("backup",{kind:"settings"},"Settings backup created"))await this.refresh();this.render();return}
  if(action==="restore-backup"){if(confirm("Restore this backup? Current settings will be backed up first.")){let bk=await this.invoke("get_backup",{id});if(bk?.kind==="settings"){if(await this.invoke("restore",{id,revision:this.data.revision},"Settings restored"))this.dirty=false;await this.refresh(true);this.render()}}return}
  if(action==="add-system"||action==="add-preset"){let key=action==="add-system"?"systems":"presets";let obj=key==="systems"?{id:newId(),name:"New system",media:"",volume:"",power:""}:{id:newId(),name:"New preset",members:{},native:false};(this.draft[key]??=[]).push(obj);this.openNext=(key==="systems"?"system-":"preset-")+obj.id;this.dirty=true;this.render();return}
  if(action==="edit-system"){e.preventDefault();const detail=b.closest("details");if(detail){detail.open=true;this.sectionStates.set(detail.dataset.section,true);detail.querySelector("input")?.focus({preventScroll:true});this.persistUI()}return}
  if(action==="reset-system"||action==="reset-preset"){const key=action==="reset-system"?"systems":"presets",i=this.draft[key].findIndex(x=>x.id===id),saved=this.data.settings[key].find(x=>x.id===id);if(i>=0&&confirm(saved?"Reset unsaved edits to the saved version?":"Discard this unsaved item?")){if(saved)this.draft[key][i]=clone(saved);else this.draft[key].splice(i,1);this.dirty=true;this.render();this.note("Editor reset")}return}
  if(action==="remove-system"||action==="remove-preset"){if(confirm("Delete this item from the draft?")){this.draft[action==="remove-system"?"systems":"presets"].splice(Number(id),1);this.dirty=true;this.render()}return}
  if(action==="duplicate-preset"){let r=clone(this.draft.presets[Number(id)]);r.id=newId();r.name+=" copy";this.draft.presets.push(r);this.dirty=true;this.render();return}
  if(action==="preset"){if(confirm("Apply this preset to the configured players?")){let result=await this.invoke("activate_preset",{id});if(result)this.note(result.every(x=>x.submitted)?"Preset commands submitted":"Preset partially applied; check individual player capabilities")}return}
  if(action==="history-apply"){this.historyMenu=null;this.appliedFilters=clone(this.filters);this.page=0;await this.history();return}
  if(action==="history-prev"||action==="history-next"){this.historyMenu=null;this.page=Math.max(0,this.page+(action==="history-prev"?-1:1));await this.history();return}
  if(action==="export"){let r=await this.invoke("export",this.queryFilters());if(typeof r==="string"){const a=document.createElement("a"),url=URL.createObjectURL(new Blob([r],{type:"text/csv"}));a.href=url;a.download="crescendo-history.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}return}
  if(action==="clear-history"||action==="delete-history"){if(confirm(action==="clear-history"?"Permanently clear all Crescendo playback history?":"Permanently delete this history record?")){await this.invoke(action==="clear-history"?"clear_history":"delete_history",{id:Number(id),confirm:true},"History updated");if(this.view==="history")await this.history()}return}
  if(action==="replay"){let r=this.rows.find(x=>String(x.id)===id);let targets=r?.players.filter(x=>this.players.some(p=>p.id===x.player&&capability(p,"replay")))||[];let target=targets[0];if(target&&confirm("Replay on "+target.name+"?"))await this.invoke("replay",{id:Number(id),player:target.player},"Replay command submitted");return}
  if(action==="mute-all"||action==="unmute-all"){const ids=this.mixerPlayers().map(p=>p.id);if(confirm((action==="mute-all"?"Mute":"Unmute")+" selected adjustable players?")){let r=await this.invoke("mute_all",{ids,mute:action==="mute-all"});if(r)this.note(r.every(x=>x.submitted)?"Mute commands submitted":"Some players could not be updated")}return}
  if(action==="echo-send"){const v=[...this.shadowRoot.querySelectorAll("[data-echo]")].find(el=>el.dataset.echo===id)?.value?.trim();if(v&&!this.echoBusy){this.echoBusy=true;b.disabled=true;try{await this.invoke("command",{id:p.mediaId||id,action:"echo",value:v},"Command submitted to the Echo; execution is not confirmed.")}finally{this.echoBusy=false;b.disabled=false}}return}
  if(action==="join"){let ids=[...this.shadowRoot.querySelectorAll("[data-group-member]:checked")].map(x=>x.dataset.groupMember);if(ids.length&&confirm("Join selected native speakers?"))await this.send(p,"join",ids);return}
  if(action==="unjoin"){if(confirm("Leave the native speaker group?"))await this.send(p,"unjoin");return}
  if(!p)return;
  if(action==="up"||action==="down"){if(capability(p,"volume")&&volumeKnown(p)){let target=Math.max(0,Math.min(p.maximum/100,(p.volume||0)+(action==="up"?1:-1)*this.data.settings.step/100));await this.send(p,"volume",target)}else await this.send(p,action);return}
  if(action==="mute"){await this.send(p,"mute",!p.muted);return}
  if(action==="shuffle"){await this.send(p,"shuffle",!p.shuffle);return}
  if(action==="repeat"){await this.send(p,"repeat",({off:"all",all:"one",one:"off"}[p.repeat]||"off"));return}
  if(["play","pause","next","previous","stop","on","off"].includes(action))await this.send(p,action)
 }
 targetId(p,action){return ["volume","up","down","mute"].includes(action)?p.volumeId||p.mediaId||p.id:["on","off"].includes(action)?p.powerId||p.mediaId||p.id:p.mediaId||p.id}
 commandKey(id,action){return (this._hass?.user?.id||"local")+":"+id+":"+family(action)}
 syncIndicators(){for(const b of this.shadowRoot.querySelectorAll("button.icon[data-action]")){const p=this.player(b.dataset.id),action=b.dataset.action,entry=p&&COMMANDS.get(this.commandKey(this.targetId(p,action),action)),busy=!!entry||action==="refresh-mixer"&&this.refreshBusy;
   if(busy&&!b.dataset.pending){b.dataset.pending="true";b.dataset.original=b.innerHTML;b.innerHTML='<span class="command-spinner" aria-hidden="true"></span>';b.disabled=true;b.setAttribute("aria-busy","true")}else if(!busy&&b.dataset.pending){b.innerHTML=b.dataset.original;delete b.dataset.pending;delete b.dataset.original;b.disabled=false;b.removeAttribute("aria-busy")}}
 }
 reconcileCommands(){let changed=false;for(const [key,entry] of COMMANDS){if(!key.startsWith((this._hass?.user?.id||"local")+":"))continue;if(confirmed(this.data.players.find(p=>p.id===entry.id),entry.action,entry.value)){clearTimeout(entry.timer);COMMANDS.delete(key);changed=true}}commandIndicators();return changed}
 async send(p,action,value){
  if(!p)return;let id=p.id;
  if(p.group&&action==="volume"){let result=await this.invoke("group_volume",{ids:p.group.map(x=>x.id),volume:value,mode:this.data.settings.group_mode});if(result?.some(x=>!x.submitted))this.note("Some players could not be adjusted");return}
  if(p.group&&!p.groupType.startsWith("Native")&&["play","pause","next","previous","stop"].includes(action)){this.error("Detected playback is presentation-only. Select an individual player to control transport.");return}
  if(["volume","up","down","mute"].includes(action))id=p.volumeId||p.mediaId||id;
  else if(["on","off"].includes(action))id=p.powerId||p.mediaId||id;
  else id=p.mediaId||id;
  if(!confirmable.has(action)){await this.invoke("command",{id,action,value});return}
  const key=this.commandKey(id,action);if(COMMANDS.has(key))return;
  const entry={id,action,value};COMMANDS.set(key,entry);commandIndicators();
  entry.timer=setTimeout(()=>{if(COMMANDS.get(key)!==entry)return;COMMANDS.delete(key);commandIndicators();if(this.isConnected){this.error("Command not confirmed by the player.");this.scheduleRefresh()}},12000);
  const result=await this.invoke("command",{id,action,value});
  if(!result||result.submitted===false){if(COMMANDS.get(key)===entry){clearTimeout(entry.timer);COMMANDS.delete(key);commandIndicators()}return}
  this.scheduleRefresh()
 }
 mixerPlayers(){let l=this.mixerFilter==="All"?this.players:this.mixerFilter==="Active"?this.players.filter(active):this.mixerPresentations.find(p=>p.id===this.mixerFilter)?.group||[];return l.filter(p=>p.mixer!==false)}
 input=e=>{
  const el=e.target,d=el.dataset;
  if(d.categorySearch!==undefined){for(const row of el.closest(".category-picker").querySelectorAll("[data-category-name]"))row.hidden=!row.dataset.categoryName.includes(el.value.toLowerCase());return}
  if(d.input==="master"){this.beginMaster();this.masterChanged=true;this.dragging=true;el.closest(".console-fader")?.style.setProperty("--level",el.value+"%");const display=el.closest(".master")?.querySelector(".master-pct");if(display)display.textContent=el.value+"%";return}
  if(d.input==="volume"){this.dragging=true;const t=d.id||"master";clearTimeout(this.pending.get(t));let val=Number(el.value)/100;const row=el.closest(".volume,.channel,.master");let display=row?.querySelector(".pct,.master-pct");el.closest(".console-fader")?.style.setProperty("--level",Number(el.value)/Number(el.max)*100+"%");if(display)display.textContent=el.value+"%";this.pending.set(t,setTimeout(()=>{this.pending.delete(t);this.slide(d.input,d.id,val)},this.data.settings.volume_timing));return}
  if(d.input==="seek"){this.dragging=true;return}
  if(d.filter==="picker"){this.picker=el.value;this.pickerOpen=true;this.render();return}
  if(d.filter==="enroll-search"){this.modal.search=el.value;this.render();return}
  if(d.filter==="settings-search"){this.playerFilter=el.value;this.render();return}
  if(d.filter==="history-search")this.filters.search=el.value;
  if(d.setting||d.pref||d.system||d.preset||d.memberVolume){
   this.dirty=true;const val=el.type==="checkbox"?el.checked:el.type==="number"?Number(el.value):el.value;
   if(d.setting)this.draft[d.setting]=d.setting==="desktop_columns"?Number(val):val;
   if(d.pref){const pref=this.draft.players[d.id]??={};if(val===""&&el.type!=="checkbox")delete pref[d.pref];else pref[d.pref]=val}
   if(d.system)this.draft.systems[Number(d.index)][d.system]=val;
   if(d.preset)this.draft.presets[Number(d.index)][d.preset]=val;
   if(d.memberVolume)this.draft.presets[Number(d.index)].members[d.memberVolume].volume=val;
  }
 }
 change=async e=>{
  const el=e.target,d=el.dataset,val=el.type==="checkbox"?el.checked:el.type==="number"?Number(el.value):el.value;
  if((el.hasAttribute("data-fav-kind")||el.hasAttribute("data-fav-player"))&&this.modal?.type==="favorites"){if(el.hasAttribute("data-fav-player"))this.modal.id=el.value;else this.modal.kind=el.value;this.modal.offset=0;await this.loadFavorites();return}
  if(d.input==="master"){await this.commitMaster(Number(el.value)/100);return}
  if(d.input==="volume"){const t=d.id||"master";clearTimeout(this.pending.get(t));this.pending.delete(t);await this.slide(d.input,d.id,Number(el.value)/100);this.dragging=false;this.scheduleRefresh();return}
  if(d.input==="seek"){await this.send(this.player(d.id),"seek",Number(el.value));this.dragging=false;return}
  if(d.input==="source"){await this.send(this.player(d.id),"source",el.value);return}
  if(d.categoryAssign){const pref=this.draft.players[d.id],ids=new Set(pref.categories??this.data.players.find(p=>p.id===d.id)?.categories??[]);if(val)ids.add(d.categoryAssign);else ids.delete(d.categoryAssign);pref.categories=[...ids];this.dirty=true;this.updateSave();this.persistUI();return}
  if(d.enroll){if(val)this.modal.selected.add(d.enroll);else this.modal.selected.delete(d.enroll);this.render();return}
  if(d.filter==="enroll-area"){this.modal.area=val;this.render();return}
  if(d.filter==="category"){this.tab=val;this.render();return}
  if(d.filter==="speaker-group"){this.groupFilter=val;this.render();return}
  if(d.filter==="mixer"){this.mixerFilter=val;this.render();this.refreshMixer();return}
  if(d.filter==="settings-area"){this.areaFilter=val;this.render();return}
  if(d.filter?.startsWith("history-")){this.filters[({"history-start":"startDate","history-end":"endDate","history-player":"player","history-type":"media_type","history-search":"search"})[d.filter]]=val;return}
  if(d.setting){this.draft[d.setting]=d.setting==="desktop_columns"?Number(val):val;this.dirty=true;if(d.setting==="theme")this.render();else if(["card_appearance","layout","density","desktop_columns"].includes(d.setting))this.updatePreview();return}
  if(d.pref){const p=this.draft.players[d.id]??={};if(val===""&&el.type!=="checkbox")delete p[d.pref];else p[d.pref]=val;this.dirty=true;if(d.pref==="visible")this.render();else if(d.pref==="card_appearance")this.updatePreview();return}
  let i=Number(d.index);
  if(d.system){this.draft.systems[i][d.system]=val;if(d.system==="name"){const summary=el.closest("details")?.querySelector("summary");if(summary?.firstChild?.nodeType===3)summary.firstChild.textContent=val||"Entertainment system"}this.dirty=true;this.updateSave();this.persistUI();return}
  if(d.preset){this.draft.presets[i][d.preset]=val;this.dirty=true;return}
  if(d.member){const p=this.draft.presets[i].members;if(val)p[d.member]={volume:percent(this.players.find(x=>x.id===d.member)?.volume),mute:null};else {delete p[d.member];if(this.draft.presets[i].favorite?.player===d.member)delete this.draft.presets[i].favorite;}this.dirty=true;this.render();return}
  if(d.memberVolume){this.draft.presets[i].members[d.memberVolume].volume=val;this.dirty=true}
  if(d.memberMute){this.draft.presets[i].members[d.memberMute].mute=val===""?null:val==="true";this.dirty=true}
 }
 keydown=e=>{if(e.key==="Escape"&&this.historyMenu!=null&&!this.modal){this.historyMenu=null;this.shadowRoot.querySelector(".record-menu")?.remove();this.persistUI()}if(["PageDown","PageUp","ArrowDown","ArrowUp","Home","End"].includes(e.key)&&!e.target.matches("input,select,textarea"))this.historyScrollIntent=true;if(e.key==="Escape"&&this.pickerOpen){this.pickerOpen=false;this.render()}if(e.key==="Enter"&&e.target.dataset.filter==="history-search"){this.appliedFilters=clone(this.filters);this.page=0;this.history()}}
 beginMaster(){if(!this.masterGesture){const players=this.mixerPlayers().filter(p=>capability(p,"volume")&&volumeKnown(p));this.masterGesture={volumes:Object.fromEntries(players.map(p=>[p.id,p.volume])),mode:this.data.settings.group_mode};this.dragging=true}}
 async commitMaster(value){this.beginMaster();const g=this.masterGesture;this.masterGesture=null;this.dragging=false;const seq=(this.masterSeq||0)+1;this.masterSeq=seq;this.masterPending=true;const previous=this.masterQueue||Promise.resolve();this.masterQueue=previous.catch(()=>{}).then(async()=>{if(seq!==this.masterSeq)return;const result=await this.invoke("group_volume",{ids:Object.keys(g.volumes),volume:value,mode:g.mode,baseline:g.volumes});if(result?.some(x=>!x.submitted))this.note("Some players could not be adjusted");const targets=(result||[]).filter(x=>x.submitted&&Number.isFinite(x.target));const deadline=Date.now()+5000;while(seq===this.masterSeq&&targets.some(x=>Math.abs((this.data.players.find(p=>p.id===x.id)?.volume??-1)-x.target)>.015)&&Date.now()<deadline){await new Promise(r=>setTimeout(r,250))}if(seq===this.masterSeq){this.masterPending=false;await this.refresh(true);if(!this.masterGesture)this.render()}});await this.masterQueue}
 async slide(kind,id,val){if(kind==="master")return;const key=id||"master",last=this.lastSlide.get(key);if(last&&last.value===val&&Date.now()-last.time<350)return;this.lastSlide.set(key,{value:val,time:Date.now()});if(kind==="master"){const ids=this.mixerPlayers().filter(p=>capability(p,"volume")&&volumeKnown(p)).map(p=>p.id);const result=await this.invoke("group_volume",{ids,volume:val,mode:this.data.settings.group_mode});if(result?.some(x=>!x.submitted))this.note("Some players could not be adjusted")}else await this.send(this.player(id),"volume",val)}
 tickProgress(){
  if(!this.isConnected||!this.data)return;
  if(this.view==="history"&&!this.modal&&!this.shadowRoot.activeElement?.matches("input,select")&&Date.now()-(this.historyChecked||0)>30000){this.historyChecked=Date.now();this.history()}
  if(this.view==="players"&&!this.dragging&&!this.modal&&this.data.settings.paused_timeout){const key=this.presentations.filter(p=>this.visible(p)).map(p=>p.id).join("|");if(this.visibleKey!==key){this.visibleKey=key;this.render()}}
  for(const el of this.shadowRoot.querySelectorAll('[data-input="seek"]')){let p=this.player(el.dataset.id);let v=p&&pos(p);if(v!=null&&!this.dragging){el.value=v;let parent=el.parentElement;parent.querySelector("[data-elapsed]").textContent=time(v);parent.querySelector("[data-remaining]").textContent="−"+time(p.duration-v)}}
 }
 dismissExternal(){this.modal=null;this.persistUI();this.remove();if(externalApp===this)externalApp=null}
 async loadQueue(id,offset){const p=this.player(id);if(!p)return;const m={type:"queue",id,text:"Loading queue…",returnTo:this.modal?.type==="queue"?this.modal.returnTo:this.modal};this.modal=m;this.render();let q=await this.invoke("queue",{id:p.mediaId||id,offset});if(this.modal===m){m.queue=q;m.text=q?.items?.length?"":"No accessible queued items";this.render()}}
 async loadFavorites(){const m=this.modal;m.text="Loading favorites…";this.render();const items=await this.invoke("favorites",{id:m.id,kind:m.kind,offset:m.offset});if(this.modal===m){m.items=Array.isArray(items)?items:[];m.text=m.items.length?"":"No favorites of this type";this.render()}}

}
class CrescendoPanel extends HTMLElement{
 constructor(){super();this.attachShadow({mode:"open"});this.app=document.createElement("crescendo-app");const style=document.createElement("style");style.textContent=":host{display:block;height:100%;min-height:0;max-width:100%;box-sizing:border-box;}crescendo-app{display:block;height:100%;min-height:0}";this.shadowRoot.append(style,this.app)}
 set hass(h){this.app.hass=h}set route(r){this.app.route=r}set panel(p){}set narrow(v){}
}
if(!customElements.get("crescendo-app"))customElements.define("crescendo-app",CrescendoApp);
if(!customElements.get("crescendo-panel"))customElements.define("crescendo-panel",CrescendoPanel);
if(!customElements.get("crescendo-view"))customElements.define("crescendo-view",class extends CrescendoApp {getCardSize(){return 10}});
window.customCards=window.customCards||[];if(!window.customCards.some(c=>c.type==="crescendo-view"))window.customCards.push({type:"crescendo-view",name:"Crescendo managed view",description:"Crescendo media orchestration",preview:false});

// A single external host uses the same app, renderer, WS commands and popup hierarchy.
// No traversal or mutation of Home Assistant's private shadow DOM.
let externalApp=null,launcherHass=null;
function launchDashboardPopup(hass,kind){
 if(!hass?.callWS||!["mixer","active"].includes(kind))return;
 if(externalApp?.isConnected){externalApp.hass=hass;externalApp.modal={type:kind};externalApp.externalMode=kind;externalApp.render();if(kind==="mixer")externalApp.refreshMixer();return}
 const app=document.createElement("crescendo-app");externalApp=app;app.externalMode=kind;app.externalPath=location.pathname;app.hass=hass;app.style.cssText="position:fixed;inset:0;z-index:10000;pointer-events:none;height:100%;";document.body.append(app);
}
window.addEventListener("ll-custom",e=>{const data=e.detail?.crescendo;if(data&&launcherHass)launchDashboardPopup(launcherHass,data.popup)});
class CrescendoLauncher extends HTMLElement{
 constructor(){super();this.attachShadow({mode:"open"})}
 setConfig(config){if(!["mixer","active"].includes(config.popup))throw Error("Choose popup: mixer or active");this.config=config;this.draw()}
 set hass(hass){this._hass=hass;launcherHass=hass;if(externalApp?.isConnected)externalApp.hass=hass;else if(!this.restoreChecked&&this.config){this.restoreChecked=true;try{const key="crescendo.ui.v4:"+(hass.user?.id||"local")+":dashboard:"+location.pathname,state=JSON.parse(sessionStorage.getItem(key)||localStorage.getItem(key)||"null");const root=state?.modal?.returnTo||state?.modal;if(root?.type===this.config.popup)launchDashboardPopup(hass,root.type)}catch{}}}
 getCardSize(){return 1}
 getGridOptions(){return {rows:1,columns:6,min_rows:1,min_columns:3}}
 draw(){if(!this.config)return;const kind=this.config.popup,label=this.config.name||(kind==="mixer"?"Mixer":"Active players");this.shadowRoot.innerHTML='<style>:host{display:block}button{width:100%;min-height:44px;border:1px solid var(--divider-color,#dc9c70);border-radius:999px;background:var(--card-background-color,#fff9f2);color:var(--primary-text-color,#382317);font:400 16px CrescendoSignature,system-ui;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:9px}svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.8}button:focus-visible{outline:2px solid #ff914d}</style><button>'+Icon(kind==="mixer"?"sliders-horizontal":"audio-lines")+esc(label)+'</button>';this.shadowRoot.querySelector("button").onclick=()=>launchDashboardPopup(this._hass,kind)}
}
if(!customElements.get("crescendo-launcher"))customElements.define("crescendo-launcher",CrescendoLauncher);
window.customCards=window.customCards||[];
if(!window.customCards.some(c=>c.type==="crescendo-launcher"))window.customCards.push({type:"crescendo-launcher",name:"Crescendo popup launcher",description:"Open Active players or Mixer without leaving the dashboard."});
