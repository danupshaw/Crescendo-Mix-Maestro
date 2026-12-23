import {geniusLinks} from "./genius.js";
import {CSS} from "./style.js";
import {NavigationHost,navigationSettings,navDefaults} from "./navigation-host.js";
import {esc,Icon,button,iconButton,card,artwork,volume,transport,progress,consolidate,groupCard,active,capability,percent,pos,time,fader,volumeKnown,playerAttributes,backdrop} from "./media.js";
const VIEWS=["players","mixer","history","settings","credits"];
const NAVICONS={players:"audio-lines",mixer:"sliders-horizontal",history:"list-music",settings:"settings",credits:"info"};
const geniusText=(text,url)=>url?'<a class="genius-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(text)+'</a>':esc(text);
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
  super();this.attachShadow({mode:"open"});this.view="players";this.visibility="Active";this.tab="All";this.groupFilter="All";this.mixerFilter="All";this.picker="";this.areaFilter="";this.playerFilter="";this.rows=[];this.historyPlayers=[];this.filters={};this.appliedFilters={};this.page=0;this.palettes=new Map();this.echoDrafts=new Map();this.pending=new Map();this.lastSlide=new Map();this.focusIds=[];this.modal=null;this.scrolls={};this.sectionStates=new Map();this.historyArt=new Map();this.historyPending=new Set();this.draftRevision=0;this.navScroll=0;this.settingChanged=false;this.busy=false;this.dirty=false;this._scroll=e=>this.onScroll(e);this._toggle=e=>{if(e.target.dataset.section){this.sectionStates.set(e.target.dataset.section,e.target.open);this.persistUI()}};this._pageHide=()=>this.persistUI();this._freeze=()=>this.persistUI();this._afterInput=e=>{if(e.target.dataset.echo)this.echoDrafts.set(e.target.dataset.echo,e.target.value);this.updateSave();this.persistUI()};this._wheel=e=>this.wheel(e);this._resize=()=>this.syncViewport();this._touchStart=e=>this.guardTouch(e);this._touchMove=e=>this.guardTouch(e);this._touchEnd=e=>this.guardTouch(e);this._globalPointerEnd=()=>{if(this.pointerActive)this.releasePointer()};this._pointerGuard=e=>{if(this.formEditing||e.composedPath().some(el=>this.editable(el))||this.modal)e.stopPropagation()};this._focusIn=e=>{if(e.target.matches("input:not([type=range]):not([type=checkbox]),textarea")){this.formEditing=true;const target=e.target;setTimeout(()=>{if(target.isConnected&&this.shadowRoot.activeElement===target)this.ensureFieldVisible()},250)}};this._focusOut=()=>{this.formEditing=false;this.persistUI();this.resumeDeferredRender()};this._storage=e=>{if(e.key===this.focusKey()){try{this.focusIds=focusList(JSON.parse(e.newValue||"null"));if(this.data)this.render()}catch{}}};this._key=e=>{if(e.key==="Escape")this.closeModal()};this._pop=()=>this.routeView();this._visibility=()=>{if(!document.hidden){if(this.needsVisibleRender){this.needsVisibleRender=false;this.render()}this.scheduleRefresh();if(this.view==="history"&&this.data)this.history()}else this.persistUI()};this._release=e=>{this.releasePointer();if(this.masterGesture)setTimeout(()=>{if(this.masterGesture){if(this.masterChanged){const el=this.shadowRoot.querySelector('[data-input="master"]');if(el)this.commitMaster(Number(el.value)/100)}else{this.masterGesture=null;this.dragging=false;this.render()}}},0)};this._pointer=e=>{if(e.type==="pointerdown")this.pointerActive=true;this.historyScrollIntent=!e.target.closest(".record-actions")&&!e.target.closest("button,select,input");clearTimeout(this.scrollIntentTimer);this.scrollIntentTimer=setTimeout(()=>this.historyScrollIntent=false,1500);if(e.target.matches('[data-input="master"]')){this.masterChanged=false;this.beginMaster()}};this._cancel=e=>{this.releasePointer();if(this.masterGesture){this.masterGesture=null;this.dragging=false;this.render()}};
 }
 connectedCallback(){APP_INSTANCES.add(this);this.shadowRoot.addEventListener("scroll",this._scroll,true);this.shadowRoot.addEventListener("toggle",this._toggle,true);window.addEventListener("pagehide",this._pageHide);document.addEventListener("freeze",this._freeze);this.shadowRoot.addEventListener("focusin",this._focusIn);this.shadowRoot.addEventListener("focusout",this._focusOut);this.shadowRoot.addEventListener("click",this.click);this.shadowRoot.addEventListener("input",this.input);this.shadowRoot.addEventListener("change",this.change);this.shadowRoot.addEventListener("input",this._afterInput);this.shadowRoot.addEventListener("change",this._afterInput);this.shadowRoot.addEventListener("keydown",this.keydown);window.addEventListener("popstate",this._pop);window.addEventListener("location-changed",this._pop);document.addEventListener("visibilitychange",this._visibility);this.shadowRoot.addEventListener("pointerdown",this._pointer);for(const type of ["pointerdown","pointermove","pointerup","pointercancel"])this.shadowRoot.addEventListener(type,this._pointerGuard);this.shadowRoot.addEventListener("wheel",this._wheel,{passive:false});for(const [type,handler] of [["touchstart",this._touchStart],["touchmove",this._touchMove],["touchend",this._touchEnd],["touchcancel",this._touchEnd]])this.shadowRoot.addEventListener(type,handler,{passive:false});window.addEventListener("pointerup",this._globalPointerEnd,true);window.addEventListener("pointercancel",this._globalPointerEnd,true);window.addEventListener("resize",this._resize);window.visualViewport?.addEventListener("resize",this._resize);window.visualViewport?.addEventListener("scroll",this._resize);window.addEventListener("storage",this._storage);this.syncViewport();requestAnimationFrame(this._resize);this.shadowRoot.addEventListener("pointercancel",this._cancel);this.shadowRoot.addEventListener("pointerup",this._release);this.tick=setInterval(()=>this.tickProgress(),1000);if(this._hass)this.connect()}
 disconnectedCallback(){this.persistUI();APP_INSTANCES.delete(this);this.shadowRoot.removeEventListener("scroll",this._scroll,true);this.shadowRoot.removeEventListener("toggle",this._toggle,true);window.removeEventListener("pagehide",this._pageHide);document.removeEventListener("freeze",this._freeze);this.shadowRoot.removeEventListener("focusin",this._focusIn);this.shadowRoot.removeEventListener("focusout",this._focusOut);this.navigationHost?.disconnect();this.masterGesture=null;this.dragging=false;clearInterval(this.tick);clearTimeout(this.refreshTimer);clearTimeout(this.focusTimer);clearTimeout(this.toastTimer);this.unsubscribe?.();this.unsubscribe=null;this.connected=false;window.removeEventListener("popstate",this._pop);window.removeEventListener("location-changed",this._pop);document.removeEventListener("visibilitychange",this._visibility);this.shadowRoot.removeEventListener("pointerdown",this._pointer);for(const type of ["pointerdown","pointermove","pointerup","pointercancel"])this.shadowRoot.removeEventListener(type,this._pointerGuard);this.shadowRoot.removeEventListener("wheel",this._wheel);for(const [type,handler] of [["touchstart",this._touchStart],["touchmove",this._touchMove],["touchend",this._touchEnd],["touchcancel",this._touchEnd]])this.shadowRoot.removeEventListener(type,handler);this.lockBackground(false);window.removeEventListener("pointerup",this._globalPointerEnd,true);window.removeEventListener("pointercancel",this._globalPointerEnd,true);window.removeEventListener("resize",this._resize);window.visualViewport?.removeEventListener("resize",this._resize);window.visualViewport?.removeEventListener("scroll",this._resize);window.removeEventListener("storage",this._storage);this.shadowRoot.removeEventListener("pointercancel",this._cancel);this.shadowRoot.removeEventListener("pointerup",this._release);for(const t of this.pending.values())clearTimeout(t);this.pending.clear();this.shadowRoot.removeEventListener("click",this.click);this.shadowRoot.removeEventListener("input",this.input);this.shadowRoot.removeEventListener("change",this.change);this.shadowRoot.removeEventListener("input",this._afterInput);this.shadowRoot.removeEventListener("change",this._afterInput);this.shadowRoot.removeEventListener("keydown",this.keydown)}
 set hass(h){const changed=this._hass?.connection!==h?.connection;this._hass=h;if(changed&&this.isConnected){this.unsubscribe?.();this.unsubscribe=null;this.connected=false;this.connect()}else if(this.data&&this.theme()!==this.renderedTheme)this.render();else if(this.navigationHost)this.navigationHost.update(this.data?.settings.navigation,h,this.clientWidth)}
 get hass(){return this._hass}
 setConfig(config){this.cardConfig=config||{};if(VIEWS.includes(config?.view)&&!this.uiRestored)this.view=config.view;if(this.isConnected&&this.data)this.routeView()}
 set route(r){this._route=r;if(this.isConnected&&this.data)this.routeView()}
 routeBase(){const parts=location.pathname.split("/").filter(Boolean);return parts[0]==="crescendo"||parts[0]==="crescendo-media"?"/"+parts[0]:null}
 uiKey(){return this.storageKey||("crescendo.ui.v4:"+ (this._hass?.user?.id||"local")+":"+(this.externalMode?"dashboard:"+this.externalPath:(this.routeBase()||"fixture")))}
 focusKey(){return "crescendo.focus.v3:"+(this._hass?.user?.id||"local")}
 releasePointer(){this.pointerActive=false;setTimeout(()=>this.resumeDeferredRender(),80)}
 resumeDeferredRender(){if(this.deferredRender&&!this.saving&&!this.restoring&&!this.pointerActive&&!this.formEditing&&!this.dragging&&!this.masterPending&&!this.shadowRoot.activeElement?.matches("input[data-echo],select,[data-group-member]")&&!(this.dirty&&this.view==="settings")&&!(this.modal&&(this.modal.mode==="lyrics"||["queue","enroll","arrange"].includes(this.modal.type)))){this.deferredRender=false;this.render();}}
 editable(el){return el?.closest?.("input,textarea,select,[contenteditable=true]")}
 guardTouch(e){
  const modal=this.shadowRoot.querySelector("dialog[open]"),path=e.composedPath(),editing=path.some(el=>this.editable(el))||this.formEditing||path.some(el=>el?.classList?.contains("marquee"));
  if(editing||modal)e.stopPropagation();
  if(e.type==="touchstart"){this.touchY=e.touches[0]?.clientY;return}
  if(e.type!=="touchmove"||!modal||editing)return;
  const y=e.touches[0]?.clientY,dy=this.touchY-y;this.touchY=y;
  if(!Number.isFinite(dy)||!dy)return;
  const scrollable=path.some(el=>el instanceof HTMLElement&&/auto|scroll/.test(getComputedStyle(el).overflowY)&&el.scrollHeight>el.clientHeight+1&&(dy>0?el.scrollTop+el.clientHeight<el.scrollHeight-1:el.scrollTop>0));
  if(!scrollable&&e.cancelable)e.preventDefault();
 }
 lockBackground(lock){
  if(lock&&!this.rootScrollLock){
   this.rootScrollLock=[document.documentElement,document.body].filter(Boolean).map(el=>({el,overflow:el.style.overflow,top:el.scrollTop,left:el.scrollLeft}));
   for(const row of this.rootScrollLock)row.el.style.overflow="hidden";
  }else if(!lock&&this.rootScrollLock){for(const {el,overflow,top,left} of this.rootScrollLock){el.style.overflow=overflow;el.scrollTop=top;el.scrollLeft=left}this.rootScrollLock=null}
 }
 ensureFieldVisible(){const field=this.shadowRoot.activeElement;if(!this.editable(field)||!field.isConnected)return;const container=field.closest("dialog")||this.scrollSurface();if(!container)return;const r=(field.closest(".echo-row")||field).getBoundingClientRect(),c=container.getBoundingClientRect(),vv=window.visualViewport,top=Math.max(c.top,vv?.offsetTop||0)+12,bottom=Math.min(c.bottom,(vv?.offsetTop||0)+(vv?.height||innerHeight))-12;if(r.bottom>bottom)container.scrollTop+=r.bottom-bottom;else if(r.top<top)container.scrollTop-=top-r.top;}
 syncViewport(){
  const vv=window.visualViewport,offset=vv?.offsetTop||0,visible=vv?.height||innerHeight,top=this.getBoundingClientRect().top,bottom=offset+visible,height=Math.max(100,bottom-Math.max(top,offset));
  this.style.setProperty("--available-viewport",Math.round(visible)+"px");
  this.style.setProperty("--visible-top",Math.round(offset)+"px");this.style.setProperty("--visible-bottom",Math.max(0,Math.round(innerHeight-bottom))+"px");
  if(!this.externalMode&&this.routeBase()){const next=Math.round(height)+"px";if(this.style.height!==next)this.style.height=next;this.classList.add("ha-embedded")}
  if(this.navigationHost){this.navigationHost.width=this.clientWidth;this.navigationHost.clearance()}
  requestAnimationFrame(()=>{this.ensureFieldVisible();this.positionToast();this.setupMarquees()});
 }
 positionToast(){const dialog=this.shadowRoot.querySelector("dialog[open]"),toast=dialog?.querySelector(".toast");if(!toast||dialog.classList.contains("dialog-confirm"))return;const echo=dialog.querySelector(".echo-row"),r=dialog.getBoundingClientRect(),er=echo?.getBoundingClientRect(),tr=toast.getBoundingClientRect(),vv=window.visualViewport;const visibleTop=Math.max(r.top,vv?.offsetTop||0)+8,visibleBottom=Math.min(r.bottom,(vv?.offsetTop||0)+(vv?.height||innerHeight))-8;const top=Math.max(visibleTop,Math.min(visibleBottom-tr.height,er?er.top-tr.height-9:visibleTop));const current=parseFloat(getComputedStyle(toast).top)||0;toast.style.top=(current+top-tr.top)+"px";}
 setupMarquees(){for(const node of this.shadowRoot.querySelectorAll(".marquee")){const span=node.firstElementChild;if(!span)continue;const distance=Math.ceil(span.scrollWidth-node.clientWidth);node.classList.toggle("overflowing",distance>1);node.style.setProperty("--marquee-shift",-Math.max(0,distance)+"px");node.style.setProperty("--marquee-duration",Math.max(5,3+distance/30)+"s")}}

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
  if(this.modal&&this.shadowRoot.querySelector("dialog")?.dataset.modalKey===this.modalKey()){const d=this.shadowRoot.querySelector("dialog");this.modal.scroll=d.scrollTop;this.modal.listScroll=d.querySelector(".enrollment")?.scrollTop??this.modal.listScroll}
 }
 onScroll(e){if(this.restoring||document.hidden||!this.isConnected)return;const el=e.target;
  // Scroll events generated by DOM restoration are ignored until the layout settles.
  if(el===this.scrollSurface()&&this.view==="history"&&this.historyMenu!=null&&this.historyScrollIntent){this.historyMenu=null;this.shadowRoot.querySelector(".record-menu")?.remove()}
  this.persistUI();this.positionToast()
 }
 modalKey(){const m=this.modal;return m?[m.type,m.id||"",m.mode||""].join(":"):""}
 serializeModal(m){if(!m||!["player","mixer","active","enroll","arrange","leave-settings","group-members","queue"].includes(m.type))return null;return {type:m.type,id:m.id,mode:m.mode,controlScroll:m.controlScroll,scroll:m.scroll,listScroll:m.listScroll,directMode:m.directMode,groupIds:m.groupIds,offset:m.offset,fromFocused:m.fromFocused,returnTo:this.serializeModal(m.returnTo),destination:m.destination,ids:m.ids,selected:m.selected?[...m.selected]:undefined,search:m.search,area:m.area}}
 persistUI(){if(!this.data||!this.uiRestored||!this.hasRenderedData||this.restoring)return;this.recomputeDirty();this.captureUI();try{
  const state=JSON.stringify({savedAt:Date.now(),view:this.view,visibility:this.visibility,tab:this.tab,groupFilter:this.groupFilter,mixerFilter:this.mixerFilter,filters:this.filters,appliedFilters:this.appliedFilters,page:this.page,scrolls:this.scrolls,historyAnchor:this.historyAnchor,historyMenu:this.historyMenu,categoryMenu:this.categoryMenu,mixerScroll:this.mixerScroll,sectionStates:[...this.sectionStates],modal:this.serializeModal(this.modal),dirty:this.dirty,draft:this.dirty?this.draft:null,draftRevision:this.draftRevision,draftBase:this.dirty?this.draftBase:null});
  sessionStorage.setItem(this.uiKey(),state);localStorage.setItem(this.uiKey(),state);localStorage.setItem(this.focusKey(),JSON.stringify(this.focusIds))
 }catch{}}
 restoreUI(){if(this.uiRestored)return;this.uiRestored=true;this.storageKey=this.uiKey();try{
  const legacy=this.uiKey().replace("ui.v4","ui.v3"),v=JSON.parse(sessionStorage.getItem(this.uiKey())||localStorage.getItem(this.uiKey())||sessionStorage.getItem(legacy)||"null");this.focusIds=focusList(JSON.parse(localStorage.getItem(this.focusKey())||"null"));
  if(v&&VIEWS.includes(v.view)){for(const k of ["view","visibility","tab","groupFilter","mixerFilter","filters","appliedFilters","page","scrolls","historyAnchor","historyMenu","categoryMenu","mixerScroll","modal","dirty","draft","draftRevision","draftBase"])if(v[k]!=null)this[k]=v[k];this.sectionStates=new Map(v.sectionStates||[]);
   if(this.modal?.mode==="lyrics"){this.modal.lyricsStatus="loading";this.modal.text=""}if(this.modal?.type==="enroll")this.modal.selected=new Set(this.modal.selected||[]);}
 }catch{}}
 routeView(){if(this.externalMode){if(location.pathname!==this.externalPath&&this.isConnected)this.dismissExternal();return;}const base=this.routeBase(),v=base?location.pathname.split("/").filter(Boolean)[1]:null;const id=new URL(location.href).searchParams.get("player");if(base&&VIEWS.includes(v)&&v!==this.view){this.nav(v,false)}else if(base&&!VIEWS.includes(v)&&this.uiRestored){this.writeRoute(this.view,true)}if(id&&this.data&&this.player(id)&&this.directId!==id){this.directId=id;this.modal={type:"player",id};this.render()}}
 writeRoute(view,replace=false){const base=this.routeBase();if(!base)return;const url=base+"/"+view;if(location.pathname===url&&!location.search)return;history[replace?"replaceState":"pushState"](null,"",url);window.dispatchEvent(new CustomEvent("location-changed",{detail:{replace}}))}
 async renameLegacy(id){try{const list=await this._hass.callWS({type:"lovelace/dashboards/list"});const item=list.find(x=>x.id===id&&x.url_path==="crescendo-media"&&x.title==="Crescendo Media");if(item)await this._hass.callWS({type:"lovelace/dashboards/update",dashboard_id:id,title:"Crescendo"})}catch(e){console.warn("Crescendo legacy sidebar rename unavailable",e)}}
 async request(op,payload={}){if(!this._hass?.callWS)throw Error("Connect to Home Assistant to use Crescendo");return this._hass.callWS({type:"crescendo/request",op,payload})}
 async connect(){
  if(this.connected)return;this.connected=true;this.restoreUI();if(this.externalMode){this.view="players";let root=this.modal;while(root?.returnTo)root=root.returnTo;if(root?.type!==this.externalMode)this.modal={type:this.externalMode}}this.routeView();this.render();
  try{await this.refresh(true);if(!this.isConnected)return;this.unsubscribe=await this._hass.connection.subscribeMessage(()=>this.scheduleRefresh(),{type:"crescendo/subscribe"});if(this.view==="history")await this.history();this.lyricsSensors=await this.request("lyrics_sensors").catch(()=>[]);this.render();this.routeView();if(this.modal?.mode==="lyrics")this.loadLyrics(this.modal);if(this.modal?.type==="queue")this.loadQueue(this.modal.id,this.modal.offset||0);if(this.view==="mixer"||this.modal?.type==="mixer")this.refreshMixer()}catch(e){this.error(e);this.connected=false}
 }
 scheduleRefresh(){clearTimeout(this.refreshTimer);this.refreshTimer=setTimeout(()=>this.refresh().catch(e=>this.error(e)),120)}
 async refresh(initial=false){
  const seq=(this.snapshotSeq||0)+1;this.snapshotSeq=seq;const snapshot=await this.request("snapshot");if(this.snapshotSeq!==seq||!this.isConnected)return;const previous=this.data;this.data=snapshot;if(initial&&!this.externalMode&&snapshot.legacy_dashboard&&!this.renameAttempted){this.renameAttempted=true;this.renameLegacy(snapshot.legacy_dashboard)}if(snapshot.lyrics_sensors)this.lyricsSensors=snapshot.lyrics_sensors;
  if(!this.dirty||!this.draft){this.draft=clone(snapshot.settings);this.draftBase=clone(snapshot.settings);this.draftRevision=snapshot.revision}
  else if(!this.draft.categories){this.draft.categories=clone(snapshot.settings.categories||[]);for(const pref of Object.values(this.draft.players||{})){const name=pref.category?.trim();delete pref.category;if(name){let c=this.draft.categories.find(c=>c.name.toLowerCase()===name.toLowerCase());if(!c){c={id:newId(),name};this.draft.categories.push(c)}pref.categories=[c.id]}}}
  if(this.draft){this.reconcileDraftCategories();this.draft.groups??=clone(snapshot.settings.groups||[]);this.draft.navigation??=clone(snapshot.settings.navigation||navDefaults());if(this.draftBase){this.draftBase.groups??=clone(snapshot.settings.groups||[]);this.draftBase.navigation??=clone(snapshot.settings.navigation||navDefaults())}this.draft.desktop_columns??=columnCount(snapshot.settings);if(this.draftBase)this.draftBase.desktop_columns??=columnCount(snapshot.settings)}this.recomputeDirty();
  if(this.view==="settings"&&!initial&&previous&&previous.revision===snapshot.revision&&JSON.stringify(previous.players.map(p=>[p.id,p.name,p.area,p.lyrics_association]))===JSON.stringify(snapshot.players.map(p=>[p.id,p.name,p.area,p.lyrics_association]))&&JSON.stringify(previous.lyrics_sensors)===JSON.stringify(snapshot.lyrics_sensors))return;
  this.focusIds=focusList(this.focusIds.map(id=>this.presentations.find(p=>p.id===id)?.groupId?id:this.player(id)?.mediaId||(!id.startsWith("group:")?id:id.slice(6).split("|").find(x=>this.players.some(p=>p.id===x))))).filter(id=>this.presentations.some(p=>p.id===id)||this.players.some(p=>p.id===id));
  const commandConfirmed=this.reconcileCommands();if(this.modal?.type==="player"&&!this.player(this.modal.id))this.modal=this.modal.returnTo||null;
  if(this.pointerActive||this.dragging||this.masterPending||this.formEditing||this.shadowRoot.activeElement?.matches("input[data-echo],select,[data-group-member]")||this.dirty&&this.view==="settings"||this.modal&&(this.modal.mode==="lyrics"||["queue","favorites","enroll","arrange"].includes(this.modal.type))){this.deferredRender=true;return;}
  if(commandConfirmed||initial||!previous||JSON.stringify(previous.players)!==JSON.stringify(snapshot.players)||JSON.stringify(previous.consolidated)!==JSON.stringify(snapshot.consolidated)||previous.revision!==snapshot.revision){
   if(!initial&&previous?.revision===snapshot.revision&&this.patchCompactCards())return;
   this.render();
  }
 }
 patchCompactCards(){
  if(this.view!=="players"||this.modal||this.externalMode||this.focusIds.length||document.hidden)return false;
  const oldGrid=this.shadowRoot.querySelector(".players-layout>.grid");if(!oldGrid)return false;
  const template=document.createElement("template");template.innerHTML=this.playersView();
  const nextGrid=template.content.querySelector(".players-layout>.grid");if(!nextGrid||oldGrid.className!==nextGrid.className)return false;
  const before=[...oldGrid.children],after=[...nextGrid.children];
  if(before.length!==after.length||before.some((el,i)=>el.dataset.cardId!==after[i].dataset.cardId||el.className!==after[i].className||el.querySelector(".art img")?.getAttribute("src")!==after[i].querySelector(".art img")?.getAttribute("src")))return false;
  // Retain actual card and artwork nodes. Only replace changed metadata/control
  // regions; no layout reconstruction, scroll jump or lost click target.
  for(let i=0;i<before.length;i++){
   const old=before[i],next=after[i];old.style.setProperty("--vol",next.style.getPropertyValue("--vol"));
   const meta=old.querySelector(".meta"),revision=next.querySelector(".meta");
   if(meta.dataset.rendered!==revision.innerHTML){const signature=revision.innerHTML;meta.replaceWith(revision);revision.dataset.rendered=signature}
  }
  this.setupMarquees();this.syncIndicators();this.persistUI();return true;
 }
 theme(){let t=(this.draft||this.data?.settings)?.theme||"auto";return t==="auto"?(this._hass?.themes?.darkMode??matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light"):t}
 get players(){return (this.data?.players||[]).filter(p=>p.visible).sort((a,b)=>a.order-b.order||a.name.localeCompare(b.name))}
 get presentations(){return consolidate(this.players,this.data?.settings||{},"main",(this.data?.consolidated||[]).filter(g=>!g.members.some(id=>this.focusIds.includes(id))))}
 get mixerPresentations(){return consolidate(this.players,this.data?.settings||{},"mixer")}
 focusIdentity(p){return p?.groupId?p.id:p?.mediaId||p?.id}
 focusedPlayers(){return this.focusIds.map(id=>{const q=this.presentations.find(p=>this.focusIdentity(p)===id);return q?.group&&!q.groupId&&q.group.filter(m=>this.focusIds.includes(m.id)).length>1?this.players.find(p=>p.id===id):q||this.players.find(p=>p.id===id)}).filter(p=>p&&p.main!==false)}
 isFocused(p){return !!p&&this.focusIds.includes(this.focusIdentity(p))}
 toggleFocus(p){const id=this.focusIdentity(p);if(!id)return;this.focusIds=this.isFocused(p)?this.focusIds.filter(x=>x!==id):focusList([...this.focusIds.filter(x=>!p.group?.some(m=>m.id===x)&&!this.player(x)?.group?.some(m=>m.id===id)),id]);try{localStorage.setItem(this.focusKey(),JSON.stringify(this.focusIds))}catch{}for(const app of APP_INSTANCES)if(app!==this&&app.focusKey()===this.focusKey()){app.focusIds=[...this.focusIds];if(app.data)app.render()}this.render()}
 grid(list){const s=this.data.settings;return '<div class="grid desktop-cols-'+columnCount(s)+' '+esc(s.density)+'">'+list.map(p=>card(p,s,this.theme(),this.isFocused(p))).join("")+'</div>'}

 player(id){const p=this.presentations.find(p=>p.id===id)||this.mixerPresentations.find(p=>p.id===id)||this.players.find(p=>p.id===id);if(p)return p;if(id?.startsWith("crescendo-group:")){const g=this.data?.settings.groups?.find(g=>"crescendo-group:"+g.id===id),members=g?.members.map(id=>this.players.find(p=>p.id===id)).filter(p=>p&&p.main!==false);if(members?.length)return groupCard(g,members,false)}}
 error(e){this.message=String(e?.message||e||"Request failed");this.messageError=true;this.messageScope=this.modal?"modal":this.view;this.renderMessage();clearTimeout(this.toastTimer);if(!this.message.includes("reload before saving"))this.toastTimer=setTimeout(()=>{this.message="";this.renderMessage()},6500)}
 note(s){this.message=s;this.messageError=false;this.messageScope=this.modal?"modal":this.view;this.renderMessage();clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>{this.message="";this.renderMessage()},3000)}
 renderMessage(){for(const el of this.shadowRoot.querySelectorAll(".message,.dialog-message")){const scope=el.classList.contains("dialog-message")?"modal":this.view;el.innerHTML=this.message&&this.messageScope===scope?'<div role="'+(this.messageError?"alert":"status")+'" class="toast '+(this.messageError?"error":"success")+'">'+esc(this.message)+(this.messageError?iconButton("dismiss-message","Dismiss message","","x"):"")+'</div>':""}this.positionToast();requestAnimationFrame(()=>this.positionToast())}
 async invoke(op,payload,message){const scope=this.view,modal=this.modal;try{let result=await this.request(op,payload);if(message&&scope===this.view&&modal===this.modal)this.note(message);return result}catch(e){if(scope===this.view&&modal===this.modal)this.error(e);return null}}
 visible(p){const s=this.data.settings;return p.pinned||p.state==="playing"||p.state==="buffering"||p.state==="paused"&&s.show_paused&&(!s.paused_timeout||Date.now()/1000-p.state_since<s.paused_timeout)}
 nav(view,write=true){if(!VIEWS.includes(view))return;if(view===this.view&&!this.modal)return;if(this.view==="settings"&&view!=="settings"&&this.dirty&&this.data){if(!write)this.writeRoute("settings",true);this.modal={type:"leave-settings",destination:view};this.render();return}this.captureUI();this.historyMenu=null;this.message="";this.modal=null;this.view=view;if(write)this.writeRoute(view);if(view==="history"&&this.data){this.historyReady=false;this.history();}this.render();if(this.data)this.persistUI();if(view==="mixer"&&this.data)this.refreshMixer()}
 header(){const version=this.data?.version;return '<header><img class="logo" alt="Crescendo conductor fox" src="'+new URL("icon-"+this.theme()+".png",URLBASE)+'"><div class="heading"><h1>Crescendo</h1><div class="tagline">Whole home media player orchestration</div></div>'+(version?'<span class="version">'+esc(version)+'</span>':"")+'</header><nav class="nav" aria-label="Crescendo views">'+VIEWS.map(v=>button("nav",title(v),v,NAVICONS[v],this.view===v?"sel":"")).join("")+'</nav>'}
 render(){
  if(!this.isConnected)return;if(document.hidden&&this.hasRenderedData){this.needsVisibleRender=true;return}this.captureUI();this.restoring=true;const restoreSeq=(this.restoreSeq||0)+1;this.restoreSeq=restoreSeq;const scroll=this.scrolls[this.view]||0;
  const artSelector=".player .art,.player .backdrop,dialog .popup-art .art,dialog .full-lyrics .art",artKey=el=>el.closest(".player")?"card:"+el.closest(".player").dataset.cardId+":"+el.closest(".player").classList.contains("expanded-player")+":"+!!el.closest("dialog")+":"+el.className:"dialog:"+el.dataset.artKey;const oldArt=new Map();for(const el of this.shadowRoot.querySelectorAll(artSelector))oldArt.set(artKey(el),el)
  for(const el of this.shadowRoot.querySelectorAll("details[data-section]"))this.sectionStates.set(el.dataset.section,el.open);
  if(this.openNext)this.sectionStates.set(this.openNext,true);this.openNext=null;
  const navScroll=this.shadowRoot.querySelector(".nav")?.scrollLeft||0,mixScroll=this.mixerScroll??0,dialogScroll=this.modal?.scroll||0;
  this.mixerScroll=mixScroll;
  const activeEl=this.shadowRoot.activeElement;const focusKey=activeEl?.dataset?.setting||activeEl?.dataset?.pref||activeEl?.dataset?.filter;const focusId=activeEl?.dataset?.id;const caret=activeEl?.selectionStart;
  const theme=this.theme();this.renderedTheme=theme;
  let content=this.externalMode?"":!this.data?'<div class="empty">'+esc(this.message||"Connecting to Home Assistant…")+'</div>':this.view==="players"?this.playersView():this.view==="mixer"?this.mixer():this.view==="history"?this.historyView():this.view==="settings"?this.settingsView():this.creditsView();
  const template=document.createElement("template");template.innerHTML='<style>'+CSS+'</style><div class="shell '+theme+(this.externalMode?" external-shell":"")+' view-'+this.view+'" data-view="'+this.view+'">'+(this.externalMode?"":this.header())+'<div class="message"></div>' +(this.view==="settings"&&!this.externalMode?'<div class="settings-scroll">'+content+'</div>':content)+(this.data?this.modalHtml():'')+'</div>';
  if(!this.navMount){this.navMount=document.createElement("div");this.navMount.className="navigation-mount";this.navigationHost=new NavigationHost(this.navMount,clearance=>{for(const side of ["top","bottom"])this.style.setProperty("--nav-"+side,clearance[side]+"px")},(side,msg)=>{this.navErrors??={};this.navErrors[side]=msg;this.showNavigationStatus()})}
  const oldShell=this.shadowRoot.querySelector(".shell");if(oldShell)oldShell.replaceWith(template.content.querySelector(".shell"));else this.shadowRoot.append(template.content);if(!this.navMount.isConnected)this.shadowRoot.append(this.navMount);
  if(this.data&&!this.externalMode)this.navigationHost.update(this.data.settings.navigation,this._hass,this.clientWidth);this.showNavigationStatus();
  this.lockBackground(!!this.modal);this.shadowRoot.querySelector(".shell").classList.toggle("modal-open",!!this.modal);this.renderMessage();
  for(const detail of this.shadowRoot.querySelectorAll("details[data-section]"))if(this.sectionStates.has(detail.dataset.section))detail.open=this.sectionStates.get(detail.dataset.section);
  if(this.view==="settings"&&!this.externalMode){const footer=this.shadowRoot.querySelector(".save");if(footer)this.shadowRoot.querySelector(".shell").append(footer)}const nav=this.shadowRoot.querySelector(".nav");if(nav)nav.scrollLeft=navScroll;const mixer=this.shadowRoot.querySelector(".mixer");if(mixer)mixer.scrollLeft=mixScroll;
  for(const dialog of this.shadowRoot.querySelectorAll("dialog")){dialog.addEventListener("cancel",e=>{e.preventDefault();this.closeModal()});dialog.showModal();dialog.scrollTop=this.modal?.scroll??dialogScroll;const list=dialog.querySelector(".enrollment");if(list)list.scrollTop=this.modal?.listScroll||0}
  if(focusKey){let field=[...this.shadowRoot.querySelectorAll("[data-setting],[data-pref],[data-filter]")].find(x=>(x.dataset.setting||x.dataset.pref||x.dataset.filter)===focusKey&&x.dataset.id===focusId);if(field){field.focus({preventScroll:true});if(caret!=null&&field.setSelectionRange)try{field.setSelectionRange(caret,caret)}catch{}}}
  for(const el of this.shadowRoot.querySelectorAll(artSelector)){
   const k=artKey(el),previous=oldArt.get(k);if(!previous)continue;
   const oldImage=previous.querySelector(".media-art.ready"),newImage=el.querySelector(".media-art");
   if(oldImage&&newImage&&oldImage.getAttribute("src")===newImage.getAttribute("src"))newImage.replaceWith(oldImage);
   else if(oldImage&&newImage){oldImage.classList.add("prior-art");el.prepend(oldImage);newImage.addEventListener("load",()=>{oldImage.classList.remove("ready");setTimeout(()=>oldImage.remove(),650)},{once:true});newImage.addEventListener("error",()=>oldImage.remove(),{once:true})}
  }
  const surface=this.scrollSurface();surface.scrollTop=scroll;
  if(this.view==="history"&&this.historyReady&&this.historyAnchor){const anchor=[...surface.querySelectorAll("[data-history-id]")].find(e=>e.dataset.historyId===this.historyAnchor.id);if(anchor)surface.scrollTop+=anchor.getBoundingClientRect().top-surface.getBoundingClientRect().top-this.historyAnchor.offset}
  this.hasRenderedData=!!this.data;this.renderedHistoryReady=this.view==="history"&&this.historyReady;const restoredY=surface.scrollTop;this.restoring=false;this.persistUI();requestAnimationFrame(()=>{if(this.restoreSeq!==restoreSeq||surface.scrollTop!==restoredY)return;if(restoredY===0&&scroll>0)surface.scrollTop=scroll;this.persistUI()});for(const m of this.shadowRoot.querySelectorAll(".grid .player .meta"))m.dataset.rendered=m.innerHTML;this.setupArt();this.setupMarquees();document.fonts?.ready.then(()=>{if(this.isConnected)this.setupMarquees()});this.syncViewport();this.loadHistoryArt();this.bindArrangement();this.updateSave();this.syncIndicators();if(this.data)this.persistUI();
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
  for(const p of this.data.settings.groups||[])if(p.main!==false&&!groups.some(g=>g.id==="crescendo-group:"+p.id))groups.push({id:"crescendo-group:"+p.id,name:p.name,kind:"Crescendo Group",members:p.members});
  return groups
 }
 playerMatches(p,filter){const parts=p.group||[p];return filter==="All"||parts.some(q=>filter.startsWith("category:")?(q.categories||[]).includes(filter.slice(9)):filter.startsWith("area:")&&(q.area_id||q.area)===filter.slice(5))}
 selector(list){
  const cats=this.data.settings.categories||[],areas=[...new Map(this.data.players.map(p=>[p.area_id||p.area,p.area])).entries()].sort((a,b)=>a[1].localeCompare(b[1])),groups=this.groupOptions();
  const option=(id,name)=>'<option value="'+esc(id)+'" '+(this.tab===id?"selected":"")+'>'+esc(name)+' ('+list.filter(p=>this.playerMatches(p,id)).length+')</option>';
  if(this.tab!=="All"&&!cats.some(c=>"category:"+c.id===this.tab)&&!areas.some(([a])=>"area:"+a===this.tab))this.tab="All";
  if(!groups.some(g=>g.id===this.groupFilter))this.groupFilter="All";
  return '<div class="player-filters">'+button("visibility",this.visibility,"",this.visibility==="Active"?"active-mode":"all-mode","signature sel")+'<select aria-label="Category or area" data-filter="category">'+option("All","All")+'<optgroup label="Categories">'+cats.map(c=>option("category:"+c.id,c.name)).join("")+'</optgroup><optgroup label="Areas">'+areas.map(([a,name])=>option("area:"+a,name)).join("")+'</optgroup></select><select aria-label="Speaker group" data-filter="speaker-group"><option value="All">All groups</option>'+groups.map(g=>'<option value="'+esc(g.id)+'" '+(this.groupFilter===g.id?"selected":"")+'>'+esc(g.kind+": "+g.name)+'</option>').join("")+'</select>'+button("mixer-popup","Mixer","","sliders-horizontal","signature")+'</div>'
 }
 playerList(onlyActive=false){
  const group=this.groupOptions().find(g=>g.id===this.groupFilter);
  const eligible=this.players.filter(p=>p.main!==false).filter(p=>(onlyActive||this.visibility==="Active")?this.visible(p):true).filter(p=>onlyActive||this.playerMatches(p,this.tab)).filter(p=>onlyActive||!group||group.members.includes(p.id));
  return consolidate(eligible,this.data.settings,"main",(this.data.consolidated||[]).filter(g=>onlyActive||!g.members.some(id=>this.focusIds.includes(id))))
 }
 playersView(){
  const list=this.playerList(),focused=this.focusedPlayers().filter(p=>!p.groupId||list.some(q=>q.id===p.id));
  const shown=list.filter(p=>!focused.some(q=>p.id===q.id||this.focusIdentity(p)===this.focusIdentity(q)||(p.group||[]).some(m=>m.id===this.focusIdentity(q))));
  return this.selector(this.visibility==="Active"?this.presentations.filter(p=>this.visible(p)):this.players.filter(p=>p.main!==false))+
   '<div class="players-layout'+(focused.length?" has-focus":"")+'">'+
   (focused.length?'<div class="focus-wrap focus-count-'+focused.length+'">'+focused.map(p=>this.expandedPlayer(p,true)).join("")+'</div>':"")+
   (shown.length?this.grid(shown):focused.length?"":'<div class="empty">'+Icon("audio-lines")+'<strong>No matching players</strong><div>Choose All players or change the filters.</div>'+button("nav","Settings","settings")+'</div>')+'</div>'
 }
 activePopup(){const list=this.playerList(true);return list.length?this.grid(list):'<div class="empty">No active players.</div>'}
 mixerOptions(){const s=this.data.settings,areas=[...new Map(this.players.map(p=>[p.area_id||p.area,p.area]))].sort((a,b)=>a[1].localeCompare(b[1]));return [["", [["All","All players"],["Active","Active players"]]],["Crescendo Groups",(s.groups||[]).filter(g=>g.mixer!==false).map(g=>["crescendo-group:"+g.id,g.name])],["Categories",(s.categories||[]).map(c=>["category:"+c.id,c.name])],["Areas",areas.map(([id,name])=>["area:"+id,name])]]}
 mixer(){const options=this.mixerOptions();if(!options.flatMap(x=>x[1]).some(x=>x[0]===this.mixerFilter))this.mixerFilter="All";const players=this.mixerPlayers(),adjust=this.adjustableMixerPlayers(),master=adjust.length?percent(adjust.reduce((n,p)=>n+p.volume,0)/adjust.length):null;
 const mixTitle=options.flatMap(x=>x[1]).find(x=>x[0]===this.mixerFilter)?.[1]||"All players";
 const opt=([k,name])=>'<option value="'+esc(k)+'" '+(k===this.mixerFilter?"selected":"")+'>'+esc(name)+'</option>';
 return '<div class="mixer-toolbar"><select aria-label="Mixer filter" data-filter="mixer">'+options.map(([label,items])=>label?'<optgroup label="'+esc(label)+'">'+items.map(opt).join("")+'</optgroup>':items.map(opt).join("")).join("")+'</select>'+iconButton("refresh-mixer","Refresh volume","","refresh")+iconButton("mute-all","Mute all","","volume-x")+iconButton("unmute-all","Unmute all","","volume-2")+'</div><div class="panel master"><div class="row"><strong class="signature grow">'+esc((this.mixerFilter==="All"?"All Players":this.mixerFilter==="Active"?"Active Players":mixTitle)+" Mix")+'</strong><strong class="master-pct">'+(master==null?"—":master+"%")+'</strong></div>'+fader("master","","Selected players master volume",master,100,!adjust.length)+'</div><div class="mixer">'+players.map(p=>'<div class="channel" style="--vol:'+Math.max(0,Math.min(1,p.volume??0))+'">'+ '<div class="channel-top">'+iconButton("open","Open "+p.name,p.id,p.icon||"speaker")+(capability(p,'mute')?iconButton('mute',p.muted?'Unmute':'Mute',p.id,p.muted?'volume-x':'volume-2',p.muted?'selected':''):'')+'</div><button class="channel-name signature" data-action="open" data-id="'+esc(p.id)+'">'+esc(p.name)+'</button>'+volume(p,{vertical:true})+'</div>').join("")+'</div>'+(players.length?"":'<div class="empty">No players in this selection.</div>')}
 async requestVolumes(ids,manual=true){
  ids=[...new Set(ids)];if(!ids.length)return;
  this.refreshRequested??=new Set();if(manual)for(const id of ids)this.refreshRequested.add(id);this.syncIndicators();
  try{const r=await this.invoke("refresh_volume",{ids,manual});if(manual&&Array.isArray(r)){const counts={};for(const x of r)counts[x.status]=(counts[x.status]||0)+1;(counts["unmute-unconfirmed"]?this.error.bind(this):this.note.bind(this))(Object.entries(counts).map(([k,n])=>n+" "+({reported:"volume reports",unknown:"volume unknown",unconfirmed:"no new report",failed:"failed",deferred:"deferred","rate-limited":"rate limited",unsupported:"unsupported",unavailable:"unavailable",fixed:"fixed volume",step:"step only","unmute-unconfirmed":"unmute not confirmed — check device mute state"}[k]||k)).join("; "));await this.refresh(true)}}
  finally{if(manual)for(const id of ids)this.refreshRequested.delete(id);this.syncIndicators()}
 }
 async refreshMixer(manual=false){if(manual&&this.refreshBusy)return;if(manual){this.refreshBusy=true;this.syncIndicators()}try{await this.requestVolumes(this.mixerPlayers().map(p=>p.id),manual)}finally{this.refreshBusy=false;this.syncIndicators()}}
 fullControls(p,includeFocus=true){
 let group=p.group||[];return '<div class="secondary-controls"><div class="toolbar secondary">'+
 (p.queue?iconButton("queue","Playback queue",p.id,"list-music"):"")+
'</div>'+
 (includeFocus&&capability(p,"source")&&p.sources?.length?'<label class="field">Source<select data-input="source" data-id="'+esc(p.id)+'">'+p.sources.map(s=>'<option '+(s===p.source?"selected":"")+'>'+esc(s)+'</option>').join("")+'</select></label>':"")+
 (includeFocus&&p.echo?'<label class="field echo-field">Echo text command<div class="echo-row"><input data-echo="'+esc(p.id)+'" placeholder="Enter a command…" maxlength="500" value="'+esc(this.echoDrafts.get(p.id)||"")+'">'+iconButton("echo-send","Send command",p.id,"send","primary")+'</div></label>':"")+
 (group.length&&!p.groupId?'<h3>Members</h3><p class="muted">'+esc(p.groupType==='Native group'?"Native group membership":"Presentation only. Crescendo does not synchronize these players.")+'</p>'+group.map(m=>'<div class="row"><span class="grow">'+esc(m.name)+'</span><div class="grow">'+volume(m)+'</div></div>').join(""):"")+
 (capability(p,"group")?'<details data-section="native-group-'+esc(p.id)+'"><summary>Native grouping</summary><div class="body">'+this.players.filter(m=>m.id!==(p.mediaId||p.id)&&m.platform===p.platform&&capability(m,"group")).map(m=>'<label class="check"><input type="checkbox" data-group-member="'+esc(m.id)+'">'+esc(m.name)+'</label>').join("")+button("join","Join selected",p.id,"speakers")+button("unjoin","Leave group",p.id)+'</div></details>':"")+'</div>'
 }
 lyricsView(p,m){const links=geniusLinks(p);const states={absent:"Crescendo uses the optional Genius Lyrics integration. Add it as a custom Integration repository, install and restart Home Assistant.",unconfigured:"Configure Genius Lyrics in Home Assistant Devices & services.",unmatched:"No reliably associated lyrics sensor. Configure Genius to monitor this player or choose a confirmed sensor below.",ambiguous:"Multiple possible sensors. Choose a confirmed sensor below.",no_media:"This player has no track and artist information.",unavailable:"Lyrics are unavailable for this track.",loading:"Loading lyrics…",error:m.text};return '<div class="full-lyrics">'+artwork(p,this.theme(),this.data.settings.fallback)+'<div><h3 class="signature">'+geniusText(p.title||p.name,links.song)+'</h3><div class="muted">'+geniusText(p.artist,links.artist)+(p.album?' · '+geniusText(p.album,links.album):"")+'</div><div class="lyric-content">'+esc(m.lyricsStatus==="available"?m.text:states[m.lyricsStatus]||"Lyrics unavailable")+'</div>'+(m.lyricsStatus==="absent"?'<a href="https://github.com/robert-alfaro/genius-lyrics" target="_blank" rel="noopener noreferrer">Get Genius Lyrics</a>':m.lyricsStatus==="unconfigured"?'<a href="https://my.home-assistant.io/redirect/config_flow_start/?domain=genius_lyrics" target="_blank" rel="noopener noreferrer">Configure Genius Lyrics</a>':"")+(['unmatched','ambiguous'].includes(m.lyricsStatus)&&this.lyricsSensors?.length?'<label class="field">Matching sensor<select data-lyrics-override><option value="">Choose sensor</option>'+this.lyricsSensors.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('')+'</select></label>'+button('lyrics-associate','Associate sensor',p.id):'')+'</div></div>'}
 expandedPlayer(p,focused=false){
  const art='<div class="popup-art">'+artwork(p,this.theme(),undefined,true)+iconButton("art-full","Expand artwork",p.id,"maximize-2")+'</div>';
  return '<article '+playerAttributes(p,this.data.settings,"expanded-player"+(focused?" focused":""))+'>'+backdrop(p,this.data.settings)+'<div class="dialog-head"><h2>'+(focused?'<button class="focused-name" data-action="open" data-id="'+esc(p.id)+'">'+esc(p.name)+'</button>':esc(p.name))+'</h2>'+(focused?iconButton("focus","Remove player focus",p.id,"pin","selected")+iconButton("open","Open expanded player",p.id,"maximize-2"):iconButton("close","Close","","x"))+'</div>'+'<div class="expanded"><div>'+art+'</div><div><span class="status '+esc(p.state)+'">'+esc(p.state)+'</span>'+(p.groupId&&!p.groupReady?'<p class="muted">Group playback changed. Use individual members.</p>':'')+'<h2 class="signature">'+esc(p.title||"No media")+'</h2>'+(p.album?'<div class="artist signature">'+esc(p.album)+'</div>':'')+(p.artist?'<div class="artist signature">'+esc(p.artist)+'</div>':'')+transport(p,true,(p.groupId?iconButton("group-members","Group members",p.id,"layers"):"")+iconButton("lyrics","Lyrics",p.id,"mic-vocal")+(!focused?iconButton("focus",this.isFocused(p)?"Remove player focus":"Focus player on main page",p.id,"pin",this.isFocused(p)?"selected":""):""))+volume(p)+progress(p)+'</div></div>'+this.fullControls(p,!focused)+'</article>'
 }
 modalHtml(){
 if(!this.modal)return "";let m=this.modal,p=this.player(m.id),body="",heading="",full=false;
 if(m.type==="mixer"){heading="Whole-home mixer";body=this.mixer();full=true}
 else if(m.type==="active"){heading="Active players";body=this.activePopup();full=true}
 else if(m.type==="leave-settings"){heading="Unsaved changes";body="<p>Save your changes before leaving Settings?</p><div class='toolbar confirm-actions'>"+button("save-continue","Save and continue","","","primary")+button("discard-continue","Discard changes")+button("close","Stay in Settings")+"</div>"}
 else if(m.type==="enroll"){heading="Select players";body=this.enrollView(m)}
 else if(m.type==="group-members"){heading="Group members";body=this.grid((m.groupIds||[]).map(id=>this.players.find(p=>p.id===id)).filter(p=>p&&p.main!==false));full=true}
 else if(m.type==="arrange"){heading="Arrange players";body=this.arrangeView(m)}
 else if(!p)return "";
 else if(m.type==="player"){
  heading=p.name;let art='<div class="popup-art">'+artwork(p,this.theme(),this.data.settings.fallback,m.mode!=="art")+iconButton("art-full",m.mode==="art"?"Minimize artwork":"Expand artwork",p.id,m.mode==="art"?"minimize":"maximize-2")+'</div>';
  if(m.mode==="art"){full=true;body='<div class="art-mode">'+art+'<h2 class="signature">'+esc(p.title||p.name)+'</h2><div class="muted">'+esc(p.artist)+'</div></div>'}
  else if(m.mode==="lyrics"){full=true;body=this.lyricsView(p,m)}
  else body=this.expandedPlayer(p);
 }
 else if(m.type==="queue"){heading="Playback queue";const q=m.queue||{},actions=q.actions||[];body=m.text?'<div class="banner">'+esc(m.text)+'</div>':'<div class="panel">'+(q.items||[]).map((x,i)=>'<div class="row"><span>'+(q.offset+i+1)+'</span><div class="grow">'+esc(x.name)+(x.id===q.current_id?' <small>Playing</small>':'')+'</div><div class="actions">'+(x.id&&actions.includes("play")?button("queue-play","Play",x.id,"play"):"")+(x.id&&x.id!==q.current_id&&actions.includes("move")?button("queue-up","Move up",x.id)+button("queue-down","Move down",x.id):"")+(x.id&&x.id!==q.current_id&&actions.includes("remove")?button("queue-remove","Remove",x.id,"","danger"):"")+'</div></div>').join("")+'<div class="toolbar">'+(q.offset?button("queue-prev","Previous"):"")+(q.items?.length===100&&(q.total==null||q.offset+100<q.total)?button("queue-next","Next"):"")+button("queue-refresh","Refresh")+'</div></div>'}


 else return "";
 const isControls=m.type==="player"&&!m.mode;return '<dialog data-modal-key="'+esc(this.modalKey())+'" '+(isControls?'class="player-dialog"':m.type==="leave-settings"?'class="dialog-confirm"':full?'class="dialog-full"':"")+'>'+(isControls?"":'<div class="dialog-head"><h2>'+esc(heading)+'</h2>'+iconButton("close","Close","","x")+'</div>')+'<div class="dialog-message"></div>'+body+'</dialog>' 
 }
 closeModal(){if(this.saving)return;if(this.modal){this.message="";if(this.modal.type==="player"&&this.modal.mode){if(this.modal.fromFocused||this.modal.directMode){this.modal=this.modal.returnTo||null;this.render();return}this.modal.mode=null;this.modal.scroll=this.modal.controlScroll||0;this.render();return}if(this.modal.fromFocused){this.modal=null;this.render();return}if(this.modal.returnTo)this.modal=this.modal.returnTo;else this.modal=null;if(this.externalMode&&!this.modal){this.dismissExternal();return}this.render()}}
 historyView(){const f=this.filters,has=Object.values(this.appliedFilters).some(Boolean),historyPlayers=[...new Map([...this.historyPlayers.map(p=>({id:p.player,name:p.name})),...this.players].map(p=>[p.id,p])).values()].sort((a,b)=>a.name.localeCompare(b.name));let previous="";
 const filters='<div class="fields history-fields"><label class="field wide">Search<input data-filter="history-search" placeholder="Track, artist or album" value="'+esc(f.search||"")+'"></label><label class="field">From<input type="date" data-filter="history-start" value="'+esc(f.startDate||"")+'"></label><label class="field">Through<input type="date" data-filter="history-end" value="'+esc(f.endDate||"")+'"></label><label class="field">Player<select data-filter="history-player"><option value="">All players</option>'+historyPlayers.map(p=>'<option value="'+esc(p.id)+'" '+(f.player===p.id?"selected":"")+'>'+esc(p.name)+'</option>').join("")+'</select></label><label class="field">Media type<select data-filter="history-type">'+["","music","track","video","movie","tvshow","episode","channel","podcast","unknown"].map(k=>'<option value="'+k+'" '+((f.media_type||"")===k?"selected":"")+'>'+esc(k||"All types")+'</option>').join("")+'</select></label></div><div class="toolbar">'+button("history-apply","Apply filters","","search","primary")+button("history-reset","Reset")+'</div>';
 return '<div class="history-tools">'+sections("Search & filters",filters)+iconButton("export","Export CSV","","download")+'</div>'+(has?'<div class="muted">Filters active</div>':"")+'<div class="history-list">'+(this.rows.length?this.rows.map(r=>{
  const d=new Date(r.started*1000),day=d.toDateString(),today=new Date(),yesterday=new Date();yesterday.setDate(today.getDate()-1);let h=day!==previous?'<h3 class="history-date">'+esc(day===today.toDateString()?"Today":day===yesterday.toDateString()?"Yesterday":d.toLocaleDateString())+'</h3>':"";previous=day;
  const art=this.historyArt.get(r.id)||r.artwork_demo||"",links=geniusLinks(r),info=[geniusText(r.artist,links.artist),r.album&&r.album!==r.artist?geniusText(r.album,links.album):""].filter(Boolean).join(" · "),replay=r.media_id&&r.players.some(x=>this.players.some(p=>p.id===x.player&&capability(p,"replay")));
  return h+'<article class="history-record" data-history-id="'+esc(r.id)+'">'+artwork({id:r.id,artwork:art},this.theme(),this.data.settings.fallback)+'<div class="grow"><strong class="signature">'+geniusText(r.title||"Untitled",links.song)+'</strong><div class="muted">'+info+'</div><div class="history-meta">'+esc(d.toLocaleTimeString([], {hour:"numeric",minute:"2-digit"}))+' · '+esc(time(r.listened))+(r.ended==null?' · <b>In progress</b>':'')+'</div><div class="muted">'+esc(r.players.map(p=>p.name).join(", "))+'</div></div>'+(replay||r.ended!=null?'<div class="record-actions">'+iconButton("history-menu","Record actions",String(r.id),"more")+(this.historyMenu===r.id?'<div class="record-menu">'+(replay?button("replay","Replay",String(r.id),"play"):"")+(r.ended!=null?button("delete-history","Delete",String(r.id),"","danger"):"")+'</div>':"")+'</div>':"")+'</article>'
 }).join(""):'<div class="empty">No matching playback history.</div>')+'</div><div class="toolbar">'+(this.page>0?button("history-prev","Previous"):"")+'<span class="muted">Page '+(this.page+1)+'</span>'+(this.rows.length===100?button("history-next","Next"):"")+'</div>'
 }
 async loadHistoryArt(){if(this.view!=="history")return;for(const r of this.rows.filter(r=>r.artwork_cached&&!this.historyArt.has(r.id)&&!this.historyPending.has(r.id)).slice(0,4)){this.historyPending.add(r.id);this.request("history_art",{id:r.id}).then(img=>{if(this.historyArt.size>=256)this.historyArt.delete(this.historyArt.keys().next().value);this.historyArt.set(r.id,typeof img==="string"&&img.startsWith("data:image/jpeg;base64,")?img:"");if(this.view==="history"){const el=[...this.shadowRoot.querySelectorAll("[data-history-id]")].find(e=>e.dataset.historyId===String(r.id))?.querySelector(".art");if(el&&this.historyArt.get(r.id)){const img=document.createElement("img");img.className="media-art ready";img.alt="Media artwork";img.src=this.historyArt.get(r.id);el.append(img)}}}).catch(()=>this.historyArt.set(r.id,"")).finally(()=>this.historyPending.delete(r.id))}}
 queryFilters(){const f=this.appliedFilters;const p={search:f.search||"",offset:this.page*100,limit:100};if(f.startDate)p.start=new Date(f.startDate+"T00:00:00").getTime()/1000;if(f.endDate){let e=new Date(f.endDate+"T00:00:00");e.setDate(e.getDate()+1);p.end=e.getTime()/1000}if(f.player)p.player=f.player;if(f.media_type)p.media_type=f.media_type;return p}
 async loadLyrics(m){const p=this.player(m.id);if(!p)return;try{const r=await this.request("lyrics",{id:p.mediaId||p.id});if(this.modal===m&&m.mode==="lyrics"){m.lyricsStatus=r.status;m.text=r.lyrics||"";m.association=r.association;this.render()}}catch(e){if(this.modal===m){m.lyricsStatus="error";m.text=String(e.message||e);this.render()}}}
 async history(){this.historyChecked=Date.now();const seq=(this.historySequence||0)+1;this.historySequence=seq;const [r,players]=await Promise.all([this.invoke("history",this.queryFilters()),this.request("history_players").catch(()=>[])]);if(r&&seq===this.historySequence){this.rows=r;this.historyReady=true;if(this.historyMenu!=null&&!r.some(x=>x.id===this.historyMenu))this.historyMenu=null;this.historyPlayers=players;if(this.view==="history")this.render()}}
 prefField(p,k,label,type="text",opts={}){let v=this.draft.players[p.id]?.[k]??(["main","mixer"].includes(k)?true:undefined),attributes='data-pref="'+k+'" data-id="'+esc(p.id)+'"';if(type==="checkbox")return '<label class="check"><input type="checkbox" '+attributes+' '+(v?"checked":"")+'>'+esc(label)+'</label>';if(type==="select")return '<label class="field">'+esc(label)+'<select '+attributes+'><option value="">Inherit / default</option>'+Object.entries(opts).map(([k,l])=>'<option value="'+esc(k)+'" '+(v===k?"selected":"")+'>'+esc(l)+'</option>').join("")+'</select></label>';return '<label class="field">'+esc(label)+'<input type="'+type+'" '+attributes+' value="'+esc(v??"")+'" '+(type==="number"?'min="0" max="'+(k==="maximum"?100:100000)+'"':"")+'></label>'}
 enrolledDraft(){const s=this.draft;return Object.keys(s.players).filter(id=>s.players[id].visible).map(id=>this.data.players.find(p=>p.id===id)||{id,name:s.players[id].name||"Unavailable player",area:"Unavailable"}).sort((a,b)=>(s.players[a.id].order??1000)-(s.players[b.id].order??1000)||a.name.localeCompare(b.name))}
 enrollView(m){const all=this.data.players,filtered=all.filter(p=>[p.name,p.area,p.platform].join(" ").toLowerCase().includes((m.search||"").toLowerCase())&&(!m.area||p.area===m.area));return '<div class="fields"><label class="field">Search<input data-filter="enroll-search" value="'+esc(m.search||"")+'"></label><label class="field">Area<select data-filter="enroll-area"><option value="">All areas</option>'+[...new Set(all.map(p=>p.area))].sort().map(a=>'<option '+(a===m.area?"selected":"")+'>'+esc(a)+'</option>').join("")+'</select></label></div><p class="muted enrollment-count">'+m.selected.size+' selected</p><div class="items enrollment">'+all.map(p=>'<label class="check" data-enroll-row="'+esc(p.id)+'" '+(!filtered.includes(p)?"hidden":"")+'><input type="checkbox" data-enroll="'+esc(p.id)+'" '+(m.selected.has(p.id)?"checked":"")+'><span>'+esc(p.name)+' <small class="muted">'+esc(p.area)+'</small></span></label>').join("")+'</div><div class="toolbar">'+button("enroll-done","Done","","check","primary")+button("close","Cancel")+'</div>'}
 filterEnroll(){const m=this.modal;for(const row of this.shadowRoot.querySelectorAll("[data-enroll-row]")){const p=this.data.players.find(p=>p.id===row.dataset.enrollRow);row.hidden=!([p.name,p.area,p.platform].join(" ").toLowerCase().includes((m.search||"").toLowerCase())&&(!m.area||p.area===m.area))}this.persistUI()}
 arrangeView(m){return '<div class="items arrange-list">'+m.ids.map((id,i)=>'<div class="row arrange-row" draggable="true" data-arrange="'+esc(id)+'"><span class="muted">'+(i+1)+'</span><span class="grow">'+esc(this.draft.players[id]?.name||this.data.players.find(p=>p.id===id)?.name||"Unavailable player")+'</span>'+iconButton("arrange-up","Move up",id,"arrow-up")+iconButton("arrange-down","Move down",id,"arrow-down")+'</div>').join("")+'</div><div class="toolbar">'+button("arrange-done","Done","","check","primary")+button("close","Cancel")+'</div>'}
 bindArrangement(){if(this.modal?.type!=="arrange")return;for(const el of this.shadowRoot.querySelectorAll("[data-arrange]")){el.ondragstart=e=>{e.dataTransfer.setData("text/plain",el.dataset.arrange)};el.ondragover=e=>e.preventDefault();el.ondrop=e=>{e.preventDefault();const id=e.dataTransfer.getData("text/plain"),ids=this.modal.ids,i=ids.indexOf(id),j=ids.indexOf(el.dataset.arrange);if(i>=0&&j>=0){ids.splice(i,1);ids.splice(j,0,id);this.render()}}}}
 appearancePreview(mode,p=null){const appearance=mode||this.draft.card_appearance||"classic",tokens={background:appearance,accent:appearance==="classic"?"fixed":"artwork",border:appearance==="classic"?"fixed":"artwork",glow:appearance==="classic"?"fixed":"artwork"};const source={id:"preview",name:"Sample player",state:"playing",title:"Evening Reverie",artist:"Sample Ensemble",album:"An original fixture",artwork:new URL("sample-art.png",URLBASE).href,volume:.58,maximum:100,caps:["volume","mute","pause","next"],icon:"speaker"};return '<div class="appearance-sample desktop-cols-'+columnCount(this.draft)+'" inert aria-label="Desktop card appearance preview"><span class="muted preview-label">Desktop preview</span>'+card({...source,appearance:tokens},this.draft,this.theme())+'</div>'}
 updatePreview(){for(const sample of this.shadowRoot.querySelectorAll(".appearance-sample")){const pid=sample.closest("details[data-section^=player-]")?.dataset.section.slice(7);const wrap=document.createElement("div");wrap.innerHTML=this.appearancePreview(pid?this.draft.players[pid]?.card_appearance:this.draft.card_appearance);sample.replaceWith(wrap.firstChild)}this.setupArt();this.updateSave();this.persistUI()}
 openPlayer(id){this.captureUI();this.message="";this.modal={type:"player",id,returnTo:this.modal||null};this.render()}
 openArtwork(id){if(this.modal?.type==="player"&&this.modal.id===id&&this.modal.mode==="art")return;this.captureUI();if(this.modal?.type==="player"&&this.modal.id===id&&!this.modal.mode){this.modal.controlScroll=this.modal.scroll||0;this.modal.mode="art";this.modal.scroll=0}else this.modal={type:"player",id,mode:"art",directMode:true,returnTo:this.modal};this.render()}
 categoryPicker(p){
  const cats=this.draft.categories||[],ids=(this.draft.players[p.id]?.categories??p.categories??[]).filter(id=>cats.some(c=>c.id===id));
  return '<div class="category-picker"><label class="field">Categories<input data-category-search placeholder="Search categories"></label><div class="category-items">'+cats.map(c=>'<label class="check" data-category-name="'+esc(c.name.toLowerCase())+'"><input type="checkbox" data-category-assign="'+esc(c.id)+'" data-id="'+esc(p.id)+'" '+(ids.includes(c.id)?"checked":"")+'>'+esc(c.name)+'</label>').join("")+'</div>'+button("category-add","Add category",p.id,"plus")+'</div>'
 }
 reconcileDraftCategories(){if(!this.draft?.categories)return;const allowed=new Set(this.draft.categories.map(c=>c.id));for(const p of Object.values(this.draft.players||{}))if(Array.isArray(p.categories))p.categories=p.categories.filter(x=>allowed.has(x))}
 categoryManager(){const cats=this.draft.categories||[];return '<div class="category-library">'+cats.map((c,i)=>'<div class="row"><span class="grow">'+esc(c.name)+' <small class="muted">('+this.enrolledDraft().filter(p=>(this.draft.players[p.id].categories??p.categories??[]).includes(c.id)).length+')</small></span>'+iconButton("category-up","Move up",c.id,"arrow-up").replace('<button','<button '+(!i?'disabled':''))+iconButton("category-down","Move down",c.id,"arrow-down").replace('<button','<button '+(i===cats.length-1?'disabled':''))+'<div class="record-actions">'+iconButton("category-menu","Category actions",c.id,"more")+(this.categoryMenu===c.id?'<div class="record-menu">'+button("category-rename","Rename",c.id)+button("category-delete","Delete",c.id,"","danger")+'</div>':"")+'</div></div>').join("")+button("category-add","Add category","","plus")+'</div>'}
 showNavigationStatus(){for(const side of ["top","bottom"]){const el=this.shadowRoot.querySelector('[data-nav-status="'+side+'"]');if(el&&this.navErrors?.[side])el.textContent=this.navErrors[side]}}
 async navigationAction(side,preview){const row=this.draft.navigation[side],status=this.shadowRoot.querySelector('[data-nav-status="'+side+'"]');try{const card=await this.request("nav_validate",{yaml:row.yaml});const mount=this.shadowRoot.querySelector('[data-nav-preview="'+side+'"]');if(preview){await this.navigationHost.preview(card,this._hass,mount)}else{await this.navigationHost.create(card,this._hass,true)}row.card=card;this.navValidated??={};this.navValidated[side]=row.yaml;this.updateSave();this.persistUI();status.textContent=preview?"Preview applied to draft. Save to keep changes.":"YAML is valid; card is available."}catch(e){status.textContent=String(e.message||e);this.error(e)}}
 dashboardYaml(kind){const k=kind.includes("active")?"active":"mixer";return kind.startsWith("bubble")?"type: vertical-stack\ncards:\n  - type: custom:bubble-card\n    card_type: pop-up\n    hash: '#crescendo-"+k+"'\n  - type: custom:crescendo-launcher\n    popup: "+k:"type: custom:crescendo-launcher\npopup: "+k}
 dashboardSettings(){return '<p>Register the module as a Lovelace JavaScript resource once, then add a launcher card. No dashboard is modified automatically.</p><code>/crescendo_static/crescendo.js?v='+esc(this.data.version)+'</code>'+[["mixer","Mixer"],["active","Active players"],["bubble-mixer","Bubble Card: Mixer"],["bubble-active","Bubble Card: Active players"]].map(([k,label])=>'<h3>'+esc(label)+'</h3><pre>'+esc(this.dashboardYaml(k))+'</pre>'+button("copy-yaml","Copy YAML",k)).join("")+'<p>Floating Nav Bar: the current editor needs a custom-event adapter. Dispatch <code>ll-custom</code> with <code>{crescendo: {popup: "mixer"}}</code> or <code>popup: "active"</code> from a dashboard with a launcher. See README.</p>'}
 recomputeDirty(){if(this.data?.settings&&this.draft){this.draftBase??=clone(this.data.settings);this.draft.desktop_columns??=columnCount(this.data.settings);this.draftBase.desktop_columns??=columnCount(this.data.settings);this.dirty=!sameSettings(this.draft,this.draftBase)}return this.dirty}
 updateSave(){this.recomputeDirty();const save=this.shadowRoot.querySelector(".save");if(!save)return;save.querySelector(".muted").textContent=this.dirty?"Unsaved changes":"All changes saved";save.classList.toggle("dirty",this.dirty);save.querySelector('[data-action="save"]').disabled=!this.dirty||this.saving;save.querySelector('[data-action="discard"]').disabled=!this.dirty}
 async saveDraft(){if(this.saving)return false;for(const side of ["top","bottom"]){const row=this.draft.navigation?.[side],prior=this.draftBase?.navigation?.[side];if(row?.enabled&&(!prior?.enabled||row.yaml!==prior.yaml)&&this.navValidated?.[side]!==row.yaml){this.error("Validate or apply the "+side+" navigation YAML before saving, or disable the card.");return false}}this.saving=true;this.updateSave();this.reconcileDraftCategories();this.shadowRoot.querySelectorAll(".confirm-actions button").forEach(b=>b.disabled=true);const proceed=this.shadowRoot.querySelector("[data-action=save-continue]");if(proceed)proceed.textContent="Saving…";this.shadowRoot.querySelector(".settings-scroll")?.setAttribute("inert","");try{const r=await this.invoke("save",{settings:this.draft,revision:this.draftRevision},"Settings saved");if(!r)return false;this.dirty=false;this.data={...this.data,...r};this.draft=clone(r.settings);this.draftBase=clone(r.settings);this.draftRevision=r.revision;this.render();return true}finally{this.saving=false;this.shadowRoot.querySelectorAll(".confirm-actions button").forEach(b=>b.disabled=false);const proceed=this.shadowRoot.querySelector("[data-action=save-continue]");if(proceed)proceed.textContent="Save and continue";this.shadowRoot.querySelector(".settings-scroll")?.removeAttribute("inert");this.updateSave();this.persistUI()}}
 settingsView(){
 const s=this.draft||this.data.settings,selected=this.enrolledDraft();
 const playerSelect='<div class="toolbar">'+button("enroll-open","Select players","","plus","primary")+button("arrange-open","Arrange players","","list")+'</div><div class="selected-list">'+selected.map(p=>'<div class="selected-player"><div class="selected-name">'+esc(s.players[p.id].name||p.name)+'</div><div class="participation">'+this.prefField(p,"main","Show on main page","checkbox")+this.prefField(p,"mixer","Show in whole-house mixer","checkbox")+this.prefField(p,"pinned","Keep visible when inactive","checkbox")+'</div><details data-section="player-'+esc(p.id)+'"><summary>Advanced settings</summary><div class="body">'+'<div class="fields">'+this.prefField(p,"name","Custom name")+this.prefField(p,"icon","Icon","select",{speaker:"Speaker",tv:"TV",radio:"Radio",headphones:"Headphones",music:"Music"})+this.categoryPicker(p)+this.prefField(p,"maximum","Maximum volume (%)","number")+this.prefField(p,"card_appearance","Card appearance","select",LOOKS)+'</div><div class="muted">'+esc(({automatic:"Genius sensor associated automatically",manual:"Manual Genius association",ambiguous:"Genius association ambiguous; see Lyrics",unmatched:"No matching Genius sensor"})[p.lyrics_association]||"Genius not configured")+'</div>'+this.appearancePreview(s.players[p.id].card_appearance,p)+this.prefField(p,"fixed","Treat as fixed-volume","checkbox")+button("remove-player","Remove player",p.id,"","danger")+'</div></details></div>').join("")+'</div>';
 return '<div class="section-title">Settings</div><div class="muted">Settings are saved on Home Assistant and shared across browsers.</div>'+
 sections("Players ("+selected.length+")",playerSelect,true,"Players")+
 sections("Manage categories",this.categoryManager())+
 sections("Dashboard integration",this.dashboardSettings())+
 sections("Crescendo Groups",this.groupEditor(s))+
 sections("Navigation Bar Card Integration",navigationSettings(s.navigation))+
 sections("Player presentation",this.appearancePreview(s.card_appearance)+'<div class="fields">'+select("theme","Theme",s.theme,THEMES)+select("card_appearance","Card appearance",s.card_appearance,LOOKS)+select("layout","Compact card layout",s.layout,{balanced:"Artwork-balanced",bubble:"Bubble",compact:"Compact"})+select("density","Card density",s.density,{adaptive:"Adaptive",comfortable:"Comfortable",dense:"Dense"})+select("desktop_columns","Desktop player columns",columnCount(s),{2:"2 columns",3:"3 columns",4:"4 columns",5:"5 columns",6:"6 columns"})+numeric("paused_timeout","Paused visibility timeout (seconds; 0 = unlimited)",s.paused_timeout,0,86400)+'</div>'+check("show_paused","Show paused players",s.show_paused))+
 sections("Volume",'<div class="fields">'+numeric("step","Volume step",s.step,1,25,"%")+numeric("volume_timing","Slider command interval",s.volume_timing,100,2000,"ms")+'</div>'+select("group_mode","Group volume adjustment",s.group_mode,GROUPMODE))+
 sections("History and privacy",check("history_enabled","Collect playback history",s.history_enabled)+numeric("retention","Retention (days)",s.retention,1,3650)+'<p class="muted">History stays in Home Assistant and can be exported from History.</p>'+button("clear-history","Clear history","","","danger")+'')+
 sections("Lyrics",'<p>'+ (this.data.genius?"Genius Lyrics is available. Crescendo associates monitored players automatically; manual association is offered in Lyrics only when necessary.":"Install the optional Genius Lyrics integration to enable this feature.")+'</p>')+
 sections("Backup and restore",button("backup-settings","Back up settings","","download")+(this.data.backups||[]).filter(b=>b.kind==="settings").map(b=>'<div class="backup-row"><span>'+esc(b.kind+" · "+new Date(b.time*1000).toLocaleString())+'</span>'+button("restore-backup","Restore",b.id)+'</div>').join(""))+
 '<div class="save">'+button("save","Save","","check","primary")+button("discard","Discard changes")+'<span class="muted"></span></div>'
 }
 groupEditor(s){return '<p><button data-action="group-info" class="icon" aria-label="About Crescendo Groups" title="About Crescendo Groups">'+Icon("info")+'</button> Crescendo Groups</p><div data-group-info hidden>Crescendo Groups are specialized categories that combine multiple media players into one player when all members are actively playing the same content. Individual players remain accessible through the group player. In the mixer, selecting a Crescendo Group allows you to adjust its members together, regardless of what they are playing. This does not synchronize playback.</div>'+ (s.groups||[]).map((r,i)=>'<details data-section="crescendo-group-'+esc(r.id)+'"><summary>'+esc(r.name)+' · '+r.members.length+' players</summary><div class="body"><label class="field">Name<input data-group-field="name" data-index="'+i+'" maxlength="100" value="'+esc(r.name)+'"></label>'+["main","mixer"].map(k=>'<label class="check"><input type="checkbox" data-group-field="'+k+'" data-index="'+i+'" '+(r[k]!==false?"checked":"")+'>'+(k==="main"?"Show on Players page":"Show in Mixer")+'</label>').join("")+'<label class="field">Search members<input data-member-search placeholder="Search players"></label><div class="items group-selection">'+this.enrolledDraft().map(p=>'<label class="check" data-member-name="'+esc(p.name.toLowerCase())+'"><input type="checkbox" data-group-assign="'+esc(p.id)+'" data-index="'+i+'" '+(r.members.includes(p.id)?"checked":"")+'>'+esc(p.name)+'</label>').join("")+'</div><div class="toolbar">'+button("duplicate-group","Duplicate",String(i))+button("remove-group","Delete",String(i),"","danger")+'</div></div></details>').join("")+button("add-group","Add group","","plus")}
 creditsView(){return '<div class="panel"><h2>Credits</h2><p class="muted">Crescendo · Whole home media player orchestration · MIT</p>'+credits.map(([name,url,desc])=>'<div class="credit"><div class="grow"><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(name)+'</a><p>'+esc(desc)+'</p></div></div>').join("")+'<p class="muted">Original application artwork: approved Crescendo conductor foxes. Inspiration is not direct code reuse. Bundled font and icon licenses accompany this integration.</p></div>'}
 click=async e=>{
  if(e.target.closest(".appearance-sample,.navigation-mount,[data-nav-preview],a[href]"))return;if(this.categoryMenu&&!e.target.closest(".record-actions")){this.categoryMenu=null;this.shadowRoot.querySelector(".category-library .record-menu")?.remove();this.persistUI()}const art=e.target.closest("[data-art-open]");if(art){this.openArtwork(art.dataset.artOpen);return;}if(this.historyMenu!=null&&!e.target.closest(".record-actions")){this.historyMenu=null;this.persistUI();this.shadowRoot.querySelector(".record-menu")?.remove()}const b=e.target.closest("button[data-action]");
  if(!b){
   const dialog=e.target.closest("dialog");if(dialog&&e.target===dialog){let r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)this.closeModal()}
   const p=e.target.closest(".player");if(p&&!p.classList.contains("expanded-player")&&!e.target.closest("input,select,button")&&p.dataset.cardId){this.openPlayer(p.dataset.cardId)}
   if(e.target.matches('[data-filter="picker"]')){this.pickerOpen=true;this.render();this.shadowRoot.querySelector('[data-filter="picker"]')?.focus()}
   return
  }
  e.stopPropagation();let {action,id,value}=b.dataset,p=this.player(id);
  if(action==="nav"){if(!this.saving)this.nav(id);return}
  if(action==="dismiss-message"){this.message="";this.renderMessage();return}
  if(action==="close"){this.closeModal();return}
  if(action==="visibility"){this.visibility=this.visibility==="Active"?"All players":"Active";this.render();return}
  if(action==="tab"){this.tab=id;this.render();return}
  if(action==="open"){this.message="";this.pickerOpen=false;this.picker="";this.openPlayer(id);return}
  if(action==="mixer-popup"){this.modal={type:"mixer"};this.render();this.refreshMixer();return}
  if(action==="focus"){this.toggleFocus(p);return}
  if(action==="pin-player"){const player=this.players.find(x=>x.id===id);if(player){let r=await this.invoke("pin",{id,pinned:!player.pinned});if(r)await this.refresh()}return}
  if(action==="art-full"&&this.modal?.mode!=="art"){this.openArtwork(id);return}
  if(action==="art-full"&&this.modal?.mode==="art"){this.closeModal();return}
  if(action==="group-members"){this.captureUI();this.modal={type:"group-members",id,groupIds:p.group.map(x=>x.id),returnTo:this.modal};this.render();return}
  if(action==="lyrics-back"){this.closeModal();return}
  if(action==="lyrics"){if(this.modal?.type!=="player")this.modal={type:"player",id,fromFocused:!this.modal&&this.isFocused(p),directMode:true,returnTo:this.modal};const m=this.modal;m.controlScroll=this.shadowRoot.querySelector("dialog")?.scrollTop||0;m.mode="lyrics";m.scroll=0;m.text="";m.lyricsStatus="loading";this.render();await this.loadLyrics(m);return}
  if(action==="lyrics-associate"){const sensor=this.shadowRoot.querySelector("[data-lyrics-override]")?.value;if(sensor&&p){const r=await this.invoke("lyrics_override",{id:p.mediaId||id,sensor});if(r){await this.refresh();await this.loadLyrics(this.modal)}}return}
  if(action==="enroll-open"){this.modal={type:"enroll",selected:new Set(this.enrolledDraft().map(x=>x.id)),search:"",area:""};this.render();return}
  if(action==="enroll-done"){const ids=this.modal.selected,old=this.enrolledDraft();if(old.some(p=>!ids.has(p.id))&&!confirm("Remove deselected players from Crescendo? Configuration and history are retained."))return;let order=Math.max(0,...old.map(p=>this.draft.players[p.id].order??1000));for(const p of old)if(!ids.has(p.id))this.draft.players[p.id].visible=false;for(const id of ids){const pref=this.draft.players[id]??={};if(!pref.visible){pref.order=++order;pref.main??=true;pref.mixer??=true;pref.pinned??=false;pref.categories??=(this.data.players.find(p=>p.id===id)?.categories||[]).filter(id=>this.draft.categories.some(c=>c.id===id));pref.visible=true}}this.dirty=true;this.closeModal();return}
  if(action==="remove-player"){if(confirm("Remove this player from Crescendo? Its settings and history are retained.")){this.draft.players[id].visible=false;this.dirty=true;this.render()}return}
  if(action==="arrange-open"){this.modal={type:"arrange",ids:this.enrolledDraft().map(p=>p.id)};this.render();return}
  if(action==="arrange-up"||action==="arrange-down"){const ids=this.modal.ids,i=ids.indexOf(id),j=i+(action==="arrange-up"?-1:1);if(j>=0&&j<ids.length){[ids[i],ids[j]]=[ids[j],ids[i]];this.render()}return}
  if(action==="arrange-done"){this.modal.ids.forEach((id,i)=>this.draft.players[id].order=i);this.dirty=true;this.closeModal();return}
  if(action==="refresh-player"){const ids=p?.group?p.group.map(x=>x.id):[p?.id].filter(Boolean);await this.requestVolumes(ids,true);return}
  if(action==="refresh-mixer"){await this.refreshMixer(true);return}
  if(action==="history-reset"){this.historyMenu=null;this.filters={};this.appliedFilters={};this.page=0;await this.history();return}
  if(action==="history-menu"){this.historyMenu=this.historyMenu===Number(id)?null:Number(id);this.render();return}
  if(action==="queue"){await this.loadQueue(id,0);return}
  if(action.startsWith("queue-")&&this.modal?.type==="queue"){const m=this.modal,q=m.queue||{};if(["queue-refresh","queue-next","queue-prev"].includes(action)){await this.loadQueue(m.id,Math.max(0,(q.offset||0)+(action==="queue-next"?100:action==="queue-prev"?-100:0)));return}
   const actionName=action==="queue-play"?"play":action==="queue-remove"?"remove":"move";if(actionName==="remove"&&!confirm("Remove this track from the existing queue?"))return;
   const target=this.player(m.id);if(target&&await this.invoke("queue_edit",{id:target.mediaId||m.id,item:id,queue_id:q.queue_id,offset:q.offset,action:actionName,shift:action==="queue-up"?-1:1},"Queue command submitted"))await this.loadQueue(m.id,q.offset);return}
  if(action==="save"){await this.saveDraft();return}
  if(action==="save-continue"||action==="discard-continue"){if(this.saving)return;const destination=this.modal.destination;if(action==="save-continue"&&!await this.saveDraft())return;if(action==="discard-continue"){this.draft=clone(this.data.settings);this.draftBase=clone(this.data.settings);this.draftRevision=this.data.revision;this.dirty=false}this.modal=null;this.nav(destination);return}
  if(action==="category-menu"){this.categoryMenu=this.categoryMenu===id?null:id;this.render();return}
  if(action.startsWith("category-")){this.categoryMenu=null;const cats=this.draft.categories??=[];const idx=cats.findIndex(c=>c.id===id);
   if(action==="category-add"||action==="category-rename"){const name=prompt("Category name",action==="category-rename"?cats[idx]?.name:"")?.trim();if(!name)return;if(name.length>100||cats.some((c,i)=>i!==(action==="category-rename"?idx:-1)&&c.name.toLowerCase()===name.toLowerCase())){this.error("Choose a unique category name (up to 100 characters)");return}if(action==="category-rename"){if(idx<0)return;cats[idx].name=name}else{const cat={id:newId(),name};cats.push(cat);if(id&&this.draft.players[id]){const pref=this.draft.players[id];(pref.categories??=(this.data.players.find(p=>p.id===id)?.categories||[]).filter(x=>cats.some(c=>c.id===x))).push(cat.id)}}}
   else if(action==="category-delete"&&idx>=0){if(!confirm("Delete this category and remove its assignments? Players are retained."))return;cats.splice(idx,1);for(const [pid,p] of Object.entries(this.draft.players))p.categories=(p.categories??this.data.players.find(x=>x.id===pid)?.categories??[]).filter(x=>x!==id)}
   else if(idx>=0){const next=idx+(action==="category-up"?-1:1);if(next<0||next>=cats.length)return;[cats[idx],cats[next]]=[cats[next],cats[idx]]}else return;
   this.dirty=true;this.render();return}
  if(action==="copy-yaml"){try{await navigator.clipboard.writeText(this.dashboardYaml(id));this.note("YAML copied")}catch{this.error("Clipboard unavailable. Select and copy the example.")}return}
  if(action==="discard"){this.draft=clone(this.data.settings);this.draftBase=clone(this.data.settings);this.draftRevision=this.data.revision;this.dirty=false;this.render();return}
  if(action==="backup-settings"){if(await this.invoke("backup",{kind:"settings"},"Settings backup created"))await this.refresh();this.render();return}
  if(action==="restore-backup"){if(confirm("Restore this backup? Current settings will be backed up first.")){let bk=await this.invoke("get_backup",{id});if(bk?.kind==="settings"){if(await this.invoke("restore",{id,revision:this.data.revision},"Settings restored"))this.dirty=false;await this.refresh(true);this.render()}}return}
  if(action==="group-info"){const el=this.shadowRoot.querySelector("[data-group-info]");el.hidden=!el.hidden;return}
  if(action==="add-group"){const g={id:newId(),name:"New group",members:[],main:true,mixer:true};this.draft.groups.push(g);this.openNext="crescendo-group-"+g.id;this.render();return}
  if(action==="duplicate-group"){const g=clone(this.draft.groups[Number(id)]);g.id=newId();g.name+=" copy";this.draft.groups.push(g);this.render();return}
  if(action==="remove-group"){if(confirm("Delete this Crescendo Group? Its players are retained.")){this.draft.groups.splice(Number(id),1);this.render()}return}
  if(action==="nav-validate"||action==="nav-preview"){await this.navigationAction(id,action==="nav-preview");return}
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
 targetId(p,action){if(p.groupId)return p.id;return ["volume","up","down","mute"].includes(action)?p.volumeId||p.mediaId||p.id:["on","off"].includes(action)?p.powerId||p.mediaId||p.id:p.mediaId||p.id}
 commandKey(id,action){return (this._hass?.user?.id||"local")+":"+id+":"+family(action)}
 syncIndicators(){for(const b of this.shadowRoot.querySelectorAll("button.icon[data-action]")){const p=this.player(b.dataset.id),action=b.dataset.action,entry=p&&COMMANDS.get(this.commandKey(this.targetId(p,action),action)),busy=!!entry||action==="refresh-mixer"&&this.refreshBusy||action==="refresh-player"&&(p?.refreshing||(p?.group||[p]).some(x=>this.refreshRequested?.has(x?.id)));
   if(busy&&!b.dataset.pending){b.dataset.pending="true";b.dataset.original=b.innerHTML;b.innerHTML='<span class="command-spinner" aria-hidden="true"></span>';b.disabled=true;b.setAttribute("aria-busy","true")}else if(!busy&&b.dataset.pending){b.innerHTML=b.dataset.original;delete b.dataset.pending;delete b.dataset.original;b.disabled=false;b.removeAttribute("aria-busy")}}
 }
 reconcileCommands(){let changed=false;for(const [key,entry] of COMMANDS){if(!key.startsWith((this._hass?.user?.id||"local")+":"))continue;if(entry.members?entry.members.length>0&&entry.members.every(id=>confirmed(this.data.players.find(p=>p.id===id),entry.action,entry.value)):confirmed(this.data.players.find(p=>p.id===entry.id),entry.action,entry.value)){clearTimeout(entry.timer);COMMANDS.delete(key);changed=true}}commandIndicators();return changed}
 async send(p,action,value){
  if(!p)return;let id=p.id;
  if(p.groupId){
   if(!p.groupReady){this.error("Group playback changed. Open individual members.");return}
   const key=this.commandKey(p.id,action);if(COMMANDS.has(key))return;
   const entry={id:p.id,action,value,members:p.group.filter(x=>capability(x,action)).map(x=>x.id)};
   const track=confirmable.has(action);if(track){COMMANDS.set(key,entry);commandIndicators();entry.timer=setTimeout(()=>{if(COMMANDS.get(key)===entry){COMMANDS.delete(key);commandIndicators();this.error("Group command not confirmed by every submitted member.");this.scheduleRefresh()}},12000)}
   const result=await this.invoke("group_command",{id:p.groupId,action,value});
   if(track&&COMMANDS.get(key)===entry){entry.members=(result||[]).filter(x=>x.submitted).map(x=>x.id);if(!entry.members.length){clearTimeout(entry.timer);COMMANDS.delete(key);commandIndicators()}}
   if(result?.some(x=>!x.submitted))this.note("Some group members could not be adjusted");
   this.scheduleRefresh();return
  }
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
 mixerPlayers(){const f=this.mixerFilter,g=this.data.settings.groups?.find(g=>"crescendo-group:"+g.id===f);return this.players.filter(p=>p.mixer!==false).filter(p=>f==="All"||f==="Active"&&active(p)||g&&g.members.includes(p.id)||this.playerMatches(p,f))}
 adjustableMixerPlayers(){const l=this.mixerPlayers().filter(p=>capability(p,"volume")&&volumeKnown(p)),ids=new Set(l.map(p=>p.id));return l.filter(p=>!p.members?.length||p.members.includes(p.id)||!p.members.every(id=>ids.has(id)))}
 input=e=>{
  const el=e.target,d=el.dataset;
  if(d.memberSearch!==undefined){for(const row of el.closest("details").querySelectorAll("[data-member-name]"))row.hidden=!row.dataset.memberName.includes(el.value.toLowerCase());return}
  if(d.navSide){const row=this.draft.navigation[d.navSide];row[d.navField]=el.type==="checkbox"?el.checked:el.type==="number"?Number(el.value):el.value;if(d.navField==="yaml"){delete row.card;if(this.navValidated)delete this.navValidated[d.navSide]}return}
  if(d.groupField){const group=this.draft.groups[Number(d.index)];group[d.groupField]=el.type==="checkbox"?el.checked:el.value;return}
  if(d.categorySearch!==undefined){for(const row of el.closest(".category-picker").querySelectorAll("[data-category-name]"))row.hidden=!row.dataset.categoryName.includes(el.value.toLowerCase());return}
  if(d.input==="master"){this.beginMaster();this.masterChanged=true;this.dragging=true;el.closest(".console-fader")?.style.setProperty("--level",el.value+"%");const display=el.closest(".master")?.querySelector(".master-pct");if(display)display.textContent=el.value+"%";return}
  if(d.input==="volume"){this.dragging=true;const t=d.id||"master";clearTimeout(this.pending.get(t));let val=Number(el.value)/100;const row=el.closest(".volume,.channel,.master");let display=row?.querySelector(".pct,.master-pct");el.closest(".console-fader")?.style.setProperty("--level",Number(el.value)/Number(el.max)*100+"%");if(display)display.textContent=el.value+"%";this.pending.set(t,setTimeout(()=>{this.pending.delete(t);this.slide(d.input,d.id,val)},this.data.settings.volume_timing));return}
  if(d.input==="seek"){this.dragging=true;return}
  if(d.filter==="picker"){this.picker=el.value;this.pickerOpen=true;this.render();return}
  if(d.filter==="enroll-search"){this.modal.search=el.value;this.filterEnroll();return}
  if(d.filter==="settings-search"){this.playerFilter=el.value;this.render();return}
  if(d.filter==="history-search")this.filters.search=el.value;
  if(d.setting||d.pref){
   this.dirty=true;const val=el.type==="checkbox"?el.checked:el.type==="number"?Number(el.value):el.value;
   if(d.setting)this.draft[d.setting]=d.setting==="desktop_columns"?Number(val):val;
   if(d.pref){const pref=this.draft.players[d.id]??={};if(val===""&&el.type!=="checkbox")delete pref[d.pref];else pref[d.pref]=val}
  }
 }
 change=async e=>{
  const el=e.target,d=el.dataset,val=el.type==="checkbox"?el.checked:el.type==="number"?Number(el.value):el.value;
  if(d.input==="master"){await this.commitMaster(Number(el.value)/100);return}
  if(d.input==="volume"){const t=d.id||"master";clearTimeout(this.pending.get(t));this.pending.delete(t);await this.slide(d.input,d.id,Number(el.value)/100);this.dragging=false;this.scheduleRefresh();return}
  if(d.input==="seek"){await this.send(this.player(d.id),"seek",Number(el.value));this.dragging=false;return}
  if(d.input==="source"){await this.send(this.player(d.id),"source",el.value);return}
  if(d.groupAssign){const g=this.draft.groups[Number(d.index)];g.members=val?[...new Set([...g.members,d.groupAssign])]:g.members.filter(x=>x!==d.groupAssign);const summary=el.closest("details").querySelector("summary");summary.textContent=g.name+" · "+g.members.length+" players";this.updateSave();this.persistUI();return}
  if(d.navSide||d.groupField){this.input(e);this.updateSave();this.persistUI();return}
  if(d.categoryAssign){const pref=this.draft.players[d.id],ids=new Set((pref.categories??this.data.players.find(p=>p.id===d.id)?.categories??[]).filter(x=>this.draft.categories.some(c=>c.id===x)));if(val)ids.add(d.categoryAssign);else ids.delete(d.categoryAssign);pref.categories=[...ids];this.dirty=true;this.updateSave();this.persistUI();return}
  if(d.enroll){if(val)this.modal.selected.add(d.enroll);else this.modal.selected.delete(d.enroll);const count=this.shadowRoot.querySelector(".enrollment-count");if(count)count.textContent=this.modal.selected.size+" selected";this.persistUI();return}
  if(d.filter==="enroll-area"){this.modal.area=val;this.filterEnroll();return}
  if(d.filter==="category"){this.tab=val;this.render();return}
  if(d.filter==="speaker-group"){this.groupFilter=val;this.render();return}
  if(d.filter==="mixer"){this.mixerFilter=val;this.render();return}
  if(d.filter==="settings-area"){this.areaFilter=val;this.render();return}
  if(d.filter?.startsWith("history-")){this.filters[({"history-start":"startDate","history-end":"endDate","history-player":"player","history-type":"media_type","history-search":"search"})[d.filter]]=val;return}
  if(d.setting){this.draft[d.setting]=d.setting==="desktop_columns"?Number(val):val;this.dirty=true;if(d.setting==="theme")this.render();else if(["card_appearance","layout","density","desktop_columns"].includes(d.setting))this.updatePreview();return}
  if(d.pref){const p=this.draft.players[d.id]??={};if(val===""&&el.type!=="checkbox")delete p[d.pref];else p[d.pref]=val;this.dirty=true;if(d.pref==="visible")this.render();else if(d.pref==="card_appearance")this.updatePreview();return}
  let i=Number(d.index);
 }
 keydown=e=>{if(["Enter"," "].includes(e.key)&&e.target.dataset.artOpen){e.preventDefault();this.openArtwork(e.target.dataset.artOpen);return}if(e.key==="Escape"&&this.historyMenu!=null&&!this.modal){this.historyMenu=null;this.shadowRoot.querySelector(".record-menu")?.remove();this.persistUI()}if(["PageDown","PageUp","ArrowDown","ArrowUp","Home","End"].includes(e.key)&&!e.target.matches("input,select,textarea"))this.historyScrollIntent=true;if(e.key==="Escape"&&this.pickerOpen){this.pickerOpen=false;this.render()}if(e.key==="Enter"&&e.target.dataset.filter==="history-search"){this.appliedFilters=clone(this.filters);this.page=0;this.history()}}
 beginMaster(){if(!this.masterGesture){const players=this.adjustableMixerPlayers();this.masterGesture={volumes:Object.fromEntries(players.map(p=>[p.id,p.volume])),mode:this.data.settings.group_mode};this.dragging=true}}
 async commitMaster(value){this.beginMaster();const g=this.masterGesture;this.masterGesture=null;this.dragging=false;const seq=(this.masterSeq||0)+1;this.masterSeq=seq;this.masterPending=true;const previous=this.masterQueue||Promise.resolve();this.masterQueue=previous.catch(()=>{}).then(async()=>{if(seq!==this.masterSeq)return;const result=await this.invoke("group_volume",{ids:Object.keys(g.volumes),volume:value,mode:g.mode,baseline:g.volumes});if(result?.some(x=>!x.submitted))this.note("Some players could not be adjusted");const targets=(result||[]).filter(x=>x.submitted&&Number.isFinite(x.target));const deadline=Date.now()+5000;while(seq===this.masterSeq&&targets.some(x=>Math.abs((this.data.players.find(p=>p.id===x.id)?.volume??-1)-x.target)>.015)&&Date.now()<deadline){await new Promise(r=>setTimeout(r,250))}if(seq===this.masterSeq){this.masterPending=false;await this.refresh(true);if(!this.masterGesture)this.render()}});await this.masterQueue}
 async slide(kind,id,val){if(kind==="master")return;const key=id||"master",last=this.lastSlide.get(key);if(last&&last.value===val&&Date.now()-last.time<350)return;this.lastSlide.set(key,{value:val,time:Date.now()});if(kind==="master"){const ids=this.mixerPlayers().filter(p=>capability(p,"volume")&&volumeKnown(p)).map(p=>p.id);const result=await this.invoke("group_volume",{ids,volume:val,mode:this.data.settings.group_mode});if(result?.some(x=>!x.submitted))this.note("Some players could not be adjusted")}else await this.send(this.player(id),"volume",val)}
 tickProgress(){
  if(!this.isConnected||!this.data)return;
  if(this.view==="history"&&!this.modal&&!this.shadowRoot.activeElement?.matches("input,select")&&Date.now()-(this.historyChecked||0)>30000){this.historyChecked=Date.now();this.history()}
  if(this.view==="players"&&!this.dragging&&!this.modal&&this.data.settings.paused_timeout){const key=this.presentations.filter(p=>this.visible(p)).map(p=>p.id).join("|");if(this.visibleKey!==key){this.visibleKey=key;this.render()}}
  for(const el of this.shadowRoot.querySelectorAll('[data-input="seek"]')){let p=this.player(el.dataset.id);let v=p&&pos(p);if(v!=null&&!this.dragging){el.value=v;let parent=el.parentElement;parent.querySelector("[data-elapsed]").textContent=time(v);parent.querySelector("[data-remaining]").textContent="−"+time(p.duration-v)}}
 }
 dismissExternal(){this.modal=null;this.persistUI();this.remove();if(externalApp===this)externalApp=null}
 async loadQueue(id,offset){const p=this.player(id);if(!p)return;const m={type:"queue",id,offset,text:"Loading queue…",returnTo:this.modal?.type==="queue"?this.modal.returnTo:this.modal};this.modal=m;this.render();let q=await this.invoke("queue",{id:p.mediaId||id,offset});if(this.modal===m){m.queue=q;m.text=q?.items?.length?"":"No accessible queued items";this.render()}}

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
