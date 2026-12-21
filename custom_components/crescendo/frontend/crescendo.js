import {CSS} from "./style.js";
import {esc,Icon,button,iconButton,card,artwork,volume,transport,progress,consolidate,active,capability,percent,pos,time} from "./media.js";
const VIEWS=["players","mixer","history","settings","credits"];
const NAVICONS={players:"audio-lines",mixer:"sliders-horizontal",history:"history",settings:"settings",credits:"info"};
const title=x=>x[0].toUpperCase()+x.slice(1);
const clone=x=>JSON.parse(JSON.stringify(x));
const select=(key,label,value,options,extra="")=>'<label class="field">'+esc(label)+'<select data-setting="'+esc(key)+'" '+extra+'>'+Object.entries(options).map(([k,v])=>'<option value="'+esc(k)+'" '+(k===String(value)?"selected":"")+'>'+esc(v)+'</option>').join("")+'</select></label>';
const numeric=(key,label,value,min,max)=>'<label class="field">'+esc(label)+'<input type="number" data-setting="'+esc(key)+'" min="'+min+'" max="'+max+'" value="'+esc(value)+'"></label>';
const check=(key,label,value)=>'<label class="check"><input type="checkbox" data-setting="'+esc(key)+'" '+(value?"checked":"")+'>'+esc(label)+'</label>';
const textField=(key,label,value)=>'<label class="field">'+esc(label)+'<input data-setting="'+esc(key)+'" value="'+esc(value)+'"></label>';
const sections=(name,body,open=false)=>'<details '+(open?"open":"")+' data-section="'+esc(name)+'"><summary>'+esc(name)+'</summary><div class="body">'+body+'</div></details>';
const LOOKS={classic:"Classic Foxy FM",gradient:"Artwork gradient",artwork:"Full artwork",blur:"Blurred artwork"};
const CHROMA={fixed:"Foxy FM",artwork:"Artwork-derived"};
const THEMES={auto:"Follow Home Assistant",light:"Light",dark:"Dark"};
const GROUPMODE={relative:"Relative (equal percentage points)",proportional:"Proportional (preserve ratios)",equal:"Equal"};
const URLBASE=new URL(".",import.meta.url);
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
  super();this.attachShadow({mode:"open"});this.view="players";this.tab="All";this.mixerFilter="All";this.picker="";this.areaFilter="";this.playerFilter="";this.rows=[];this.filters={};this.page=0;this.palettes=new Map();this.pending=new Map();this.lastSlide=new Map();this.focusId=null;this.modal=null;this.scrolls={};this.expandedSections=new Set();this.settingChanged=false;this.busy=false;this.dirty=false;this._key=e=>{if(e.key==="Escape")this.closeModal()};this._pop=()=>this.routeView();
 }
 connectedCallback(){this.shadowRoot.addEventListener("click",this.click);this.shadowRoot.addEventListener("input",this.input);this.shadowRoot.addEventListener("change",this.change);this.shadowRoot.addEventListener("keydown",this.keydown);window.addEventListener("popstate",this._pop);this.tick=setInterval(()=>this.tickProgress(),1000);this.routeView();if(this._hass)this.connect()}
 disconnectedCallback(){clearInterval(this.tick);clearTimeout(this.refreshTimer);clearTimeout(this.focusTimer);this.unsubscribe?.();this.unsubscribe=null;this.connected=false;window.removeEventListener("popstate",this._pop);for(const t of this.pending.values())clearTimeout(t);this.pending.clear();this.shadowRoot.removeEventListener("click",this.click);this.shadowRoot.removeEventListener("input",this.input);this.shadowRoot.removeEventListener("change",this.change);this.shadowRoot.removeEventListener("keydown",this.keydown)}
 set hass(h){const changed=this._hass?.connection!==h?.connection;this._hass=h;if(changed&&this.isConnected){this.unsubscribe?.();this.unsubscribe=null;this.connected=false;this.connect()}else if(this.data&&this.theme()!==this.renderedTheme)this.render()}
 get hass(){return this._hass}
 setConfig(config){this.cardConfig=config||{};if(VIEWS.includes(config?.view))this.view=config.view;if(this.isConnected)this.render()}
 set route(r){this._route=r;if(!this.cardConfig){const v=r?.path?.split("/").filter(Boolean)[0];if(VIEWS.includes(v)&&v!==this.view){this.view=v;if(v==="history")this.history();this.render()}}}
 routeView(){if(!this.cardConfig){let v=location.pathname.split("/").filter(Boolean)[1];if(VIEWS.includes(v))this.view=v}const id=new URL(location.href).searchParams.get("player");if(id&&this.data&&this.player(id)){this.modal={type:"player",id};this.render()} }
 async request(op,payload={}){if(!this._hass?.callWS)throw Error("Connect to Home Assistant to use Crescendo");return this._hass.callWS({type:"crescendo/request",op,payload})}
 async connect(){
  if(this.connected)return;this.connected=true;this.render();
  try{await this.refresh(true);if(!this.isConnected)return;this.unsubscribe=await this._hass.connection.subscribeMessage(()=>this.scheduleRefresh(),{type:"crescendo/subscribe"});if(this.view==="history")await this.history();this.lyricsSensors=await this.request("lyrics_sensors").catch(()=>[]);this.render();this.routeView();if(!this.cardConfig&&await this.request("claim_dashboard_setup"))await this.installDashboard(true)}catch(e){this.error(e);this.connected=false}
 }
 scheduleRefresh(){clearTimeout(this.refreshTimer);this.refreshTimer=setTimeout(()=>this.refresh().catch(e=>this.error(e)),120)}
 async refresh(initial=false){
  const snapshot=await this.request("snapshot");const previous=this.data;this.data=snapshot;
  if(initial||!this.dirty)this.draft=clone(snapshot.settings);
  const focus=this.player(this.focusId);
  if(this.focusId&&(!focus||(!active(focus)&&snapshot.settings.focus_end==="compact")))this.focusId=null;
  if(focus&&!active(focus)&&snapshot.settings.focus_end==="timeout"&&!this.focusTimer){this.focusTimer=setTimeout(()=>{this.focusTimer=null;this.focusId=null;this.render()},snapshot.settings.focus_timeout*1000)}
  else if(active(focus||{})&&this.focusTimer){clearTimeout(this.focusTimer);this.focusTimer=null}
  if(this.dragging||this.formEditing||this.shadowRoot.activeElement?.matches("input[data-echo],select,[data-group-member]")||this.dirty&&this.view==="settings"||this.modal&&["lyrics","queue","favorites"].includes(this.modal.type))return;
  if(initial||!previous||JSON.stringify(previous.players)!==JSON.stringify(snapshot.players)||previous.revision!==snapshot.revision)this.render();
 }
 theme(){let t=(this.draft||this.data?.settings)?.theme||"auto";return t==="auto"?(this._hass?.themes?.darkMode??matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light"):t}
 get players(){return (this.data?.players||[]).filter(p=>p.visible).sort((a,b)=>a.order-b.order||a.name.localeCompare(b.name))}
 get presentations(){return consolidate(this.players,this.data?.settings||{})}
 player(id){return this.presentations.find(p=>p.id===id)||this.players.find(p=>p.id===id)}
 error(e){this.message=String(e?.message||e||"Request failed");this.messageError=true;this.renderMessage()}
 note(s){this.message=s;this.messageError=false;this.renderMessage()}
 renderMessage(){let el=this.shadowRoot.querySelector(".message");if(el){el.innerHTML=this.message?'<div role="status" class="banner '+(this.messageError?"error":"success")+'">'+esc(this.message)+'</div>':""}}
 async invoke(op,payload,message){try{let result=await this.request(op,payload);if(message)this.note(message);return result}catch(e){this.error(e);return null}}
 visible(p){const s=this.data.settings;return p.pinned||p.state==="playing"||p.state==="buffering"||p.state==="paused"&&s.show_paused&&(!s.paused_timeout||Date.now()/1000-p.state_since<s.paused_timeout)}
 nav(view){if(view===this.view&&!this.modal)return;if(this.dirty&&!confirm("Discard unsaved setting changes?"))return;this.dirty=false;if(this.data)this.draft=clone(this.data.settings);this.modal=null;this.view=view;if(view==="history")this.history();if(this.cardConfig){this._hass?.navigate?.("/"+this.data.settings.dashboard_path+"/"+view);history.pushState(null,"","/"+this.data.settings.dashboard_path+"/"+view);window.dispatchEvent(new Event("location-changed"))}else if(location.pathname.startsWith("/crescendo")){history.replaceState(null,"","/crescendo/"+view)}this.render()}
 header(){const version=this.data?.version;return '<header><img class="logo" alt="Crescendo conductor fox" src="'+new URL("icon-"+this.theme()+".png",URLBASE)+'"><div class="heading"><h1>Crescendo</h1><div class="tagline">Whole-home media orchestration</div></div>'+(version?'<span class="version">'+esc(version)+'</span>':"")+'</header><nav class="nav" aria-label="Crescendo views">'+VIEWS.map(v=>button("nav",title(v),v,NAVICONS[v],this.view===v?"sel":"")).join("")+'</nav>'}
 render(){
  if(!this.isConnected)return;const old=this.shadowRoot.querySelector(".shell");const scroll=old?.scrollTop||0;
  const oldArt=new Map();for(const el of this.shadowRoot.querySelectorAll(".player .art, .player .backdrop")){const k=el.closest(".player")?.dataset.cardId+":"+el.className;oldArt.set(k,el)}let opened=[...this.shadowRoot.querySelectorAll("details[open][data-section]")].map(x=>x.dataset.section);if(old)this.expandedSections=new Set([...opened,...(this.openNext?[this.openNext]:[])]);this.openNext=null;
  const activeEl=this.shadowRoot.activeElement;const focusKey=activeEl?.dataset?.setting||activeEl?.dataset?.pref||activeEl?.dataset?.filter;const focusId=activeEl?.dataset?.id;const caret=activeEl?.selectionStart;
  const theme=this.theme();this.renderedTheme=theme;
  let content=!this.data?'<div class="empty">'+esc(this.message||"Connecting to Home Assistant…")+'</div>':this.view==="players"?this.playersView():this.view==="mixer"?this.mixer():this.view==="history"?this.historyView():this.view==="settings"?this.settingsView():this.creditsView();
  this.shadowRoot.innerHTML='<style>'+CSS.replace('url("./PlaywriteAUSA.ttf")','url("'+new URL("PlaywriteAUSA.ttf",URLBASE)+'")')+'</style><div class="shell '+theme+'">'+this.header()+'<div class="message"></div>'+content+this.modalHtml()+'</div>';
  this.renderMessage();this.shadowRoot.querySelector(".shell").scrollTop=scroll;
  for(const detail of this.shadowRoot.querySelectorAll("details[data-section]"))if(this.expandedSections.has(detail.dataset.section))detail.open=true;
  if(focusKey){let field=[...this.shadowRoot.querySelectorAll("[data-setting],[data-pref],[data-filter]")].find(x=>(x.dataset.setting||x.dataset.pref||x.dataset.filter)===focusKey&&x.dataset.id===focusId);if(field){field.focus({preventScroll:true});if(caret!=null&&field.setSelectionRange)try{field.setSelectionRange(caret,caret)}catch{}}}
  for(const dialog of this.shadowRoot.querySelectorAll("dialog")){dialog.addEventListener("cancel",e=>{e.preventDefault();this.closeModal()});dialog.showModal()}
  for(const el of this.shadowRoot.querySelectorAll(".player .art,.player .backdrop")){
   const k=el.closest(".player")?.dataset.cardId+":"+el.className,previous=oldArt.get(k);if(!previous)continue;
   const oldImage=previous.querySelector(".media-art.ready"),newImage=el.querySelector(".media-art");
   if(oldImage&&newImage&&oldImage.getAttribute("src")===newImage.getAttribute("src"))newImage.replaceWith(oldImage);
   else if(oldImage&&newImage){oldImage.classList.add("prior-art");el.prepend(oldImage);newImage.addEventListener("load",()=>{oldImage.classList.remove("ready");setTimeout(()=>oldImage.remove(),650)},{once:true});newImage.addEventListener("error",()=>oldImage.remove(),{once:true})}
  }
  this.setupArt();
 }
 setupArt(){
  for(const img of this.shadowRoot.querySelectorAll(".media-art")){
   const loaded=()=>{if(!img.isConnected)return;img.classList.add("ready");let card=img.closest(".player");if(!card)return;let p=this.player(card.dataset.cardId);if(!p)return;const key=img.currentSrc||img.src;let palette=this.palettes.get(key);if(!palette){try{let c=document.createElement("canvas");c.width=16;c.height=16;let ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(img,0,0,16,16);let data=ctx.getImageData(0,0,16,16).data;let r=0,g=0,b=0,n=0;for(let i=0;i<data.length;i+=4){let hi=Math.max(data[i],data[i+1],data[i+2]),lo=Math.min(data[i],data[i+1],data[i+2]);if(data[i+3]>100&&hi>40&&lo<230&&hi-lo>20){r+=data[i];g+=data[i+1];b+=data[i+2];n++}}if(n)palette="rgb("+[r,g,b].map(v=>Math.round(v/n*.65+255*.35)).join(",")+")"}catch{}if(!palette)palette="#ff914d";if(this.palettes.size>=128)this.palettes.delete(this.palettes.keys().next().value);this.palettes.set(key,palette)}card.style.setProperty("--card-palette",palette);const a=p.appearance||{};for(const [k,token] of [["accent","--card-accent"],["border","--card-line"],["glow","--card-glow"]])if(a[k]==="artwork")card.style.setProperty(token,palette)};
   img.addEventListener("load",loaded,{once:true});img.addEventListener("error",()=>img.remove(),{once:true});if(img.complete&&img.naturalWidth)loaded()
  }
 }
 selector(){return '<div class="toolbar sticky"><div class="picker"><input data-filter="picker" aria-label="Find a configured player" placeholder="Find a player…" value="'+esc(this.picker)+'" autocomplete="off">'+(this.pickerOpen?'<div class="picker-list">'+this.players.filter(p=>!this.picker||[p.name,p.area,p.state].join(" ").toLowerCase().includes(this.picker.toLowerCase())).map(p=>'<button data-action="open" data-id="'+esc(p.id)+'"><span>'+esc(p.name)+'</span><small>'+esc(p.state)+'</small></button>').join("")+'</div>':"")+'</div>'+button("mixer-popup","Mixer","","sliders-horizontal")+'</div>'}
 playersView(){
 const list=this.presentations.filter(p=>this.visible(p)),focus=this.player(this.focusId);let counts=new Map([["All",list.length]]);
 for(const p of list){for(const k of new Set([p.category,p.area].filter(Boolean)))counts.set(k,(counts.get(k)||0)+1)}
 if(!counts.has(this.tab))this.tab="All";
 const shown=list.filter(p=>this.tab==="All"||p.category===this.tab||p.area===this.tab).filter(p=>p.id!==this.focusId);
 return this.selector()+'<div class="tabs" role="tablist">'+[...counts].map(([k,n])=>button("tab",k+" ("+n+")",k,"",this.tab===k?"sel":"")).join("")+'</div>'+
 (focus?'<div class="focus-wrap"><div class="toolbar"><strong>Focused player</strong>'+button("unfocus","Remove focus",focus.id,"pin")+'</div>'+card(focus,this.data.settings,this.theme(),true)+this.fullControls(focus,false)+'</div>':"")+
 (shown.length?'<div class="grid '+esc(this.data.settings.density)+'">'+shown.map(p=>card(p,this.data.settings,this.theme())).join("")+'</div>':'<div class="empty">'+Icon("audio-lines")+'<strong>No active players</strong><div>Use Find a player to open idle players or select players in Settings.</div>'+button("nav","Settings","settings")+'</div>')+
 (this.data.settings.presets.length?'<div class="section-title">Group presets</div><div class="toolbar">'+this.data.settings.presets.map(p=>button("preset",p.name,p.id,"speakers")).join("")+'</div>':"")
 }
 mixer(){let options=["All","Active",...this.presentations.filter(p=>p.group).map(p=>p.id)];let filter=this.mixerFilter;if(!options.includes(filter))filter=this.mixerFilter="All";let players=filter==="All"?this.players:filter==="Active"?this.players.filter(active):this.player(filter)?.group||[];let adjust=players.filter(p=>capability(p,"volume"));let master=adjust.length?percent(adjust.reduce((s,p)=>s+(p.volume||0),0)/adjust.length):0;
 return '<div class="toolbar"><label class="fill"><select data-filter="mixer">'+options.map(k=>'<option value="'+esc(k)+'" '+(k===filter?"selected":"")+'>'+esc(this.player(k)?.name||k)+'</option>').join("")+'</select></label>'+button("mute-all","Mute all","","volume-x")+button("unmute-all","Unmute all","","volume-2")+'</div><div class="panel"><div class="row"><strong>Master volume</strong><span class="grow muted">'+esc(GROUPMODE[this.data.settings.group_mode])+'</span><strong>'+master+'%</strong></div><input type="range" data-input="master" min="0" max="100" value="'+master+'" aria-label="Whole-home master volume" '+(!adjust.length?"disabled":"")+'></div><div class="mixer">'+players.map(p=>'<div class="channel" title="'+esc(p.name)+'" style="--vol:'+Math.max(0,Math.min(1,p.volume??0))+'">'+Icon(p.icon||"speaker")+'<strong>'+esc(p.name)+'</strong>'+volume(p,{vertical:true})+'</div>').join("")+'</div>'+(players.length?"":'<div class="empty">No players in this selection.</div>')}
 fullControls(p,includeFocus=true){
 let group=p.group||[];return '<div class="panel"><div class="toolbar">'+
 (capability(p,"on")&&p.state==="off"?button("on","Power on",p.id,"power"):"")+(capability(p,"off")&&p.state!=="off"?button("off","Power off",p.id,"power"):"")+
 (capability(p,"stop")?button("stop","Stop",p.id):"")+(capability(p,"shuffle")?button("shuffle",p.shuffle?"Shuffle on":"Shuffle off",p.id,"shuffle",p.shuffle?"sel":""):"")+
 (capability(p,"repeat")?button("repeat","Repeat: "+(p.repeat||"off"),p.id,"repeat"):"")+
 (p.queue?button("queue","Queue",p.id,"list-music"):"")+
 (this.data.genius&&p.artist&&p.title?button("lyrics","Lyrics",p.id,"mic-vocal"):"")+
 button("art-full","Artwork",p.id,"maximize-2")+(includeFocus?button("focus","Focus player",p.id,"pin","primary"):"")+'</div>'+
 (capability(p,"source")&&p.sources?.length?'<label class="field">Source<select data-input="source" data-id="'+esc(p.id)+'">'+p.sources.map(s=>'<option '+(s===p.source?"selected":"")+'>'+esc(s)+'</option>').join("")+'</select></label>':"")+
 (p.echo?'<label class="field">Echo text command<input data-echo="'+esc(p.id)+'" placeholder="Enter a command…" maxlength="500"></label>'+button("echo-send","Send command",p.id,"radio","primary"):"")+
 (group.length?'<h3>Members</h3><p class="muted">'+esc(p.groupType==='Native group'?"Native group membership":"Presentation only. Crescendo does not synchronize these players.")+'</p>'+group.map(m=>'<div class="row"><span class="grow">'+esc(m.name)+'</span><div class="grow">'+volume(m)+'</div></div>').join(""):"")+
 (capability(p,"group")?'<details><summary>Native grouping</summary><div class="body">'+this.players.filter(m=>m.id!==(p.mediaId||p.id)&&m.platform===p.platform&&capability(m,"group")).map(m=>'<label class="check"><input type="checkbox" data-group-member="'+esc(m.id)+'">'+esc(m.name)+'</label>').join("")+button("join","Join selected",p.id,"speakers")+button("unjoin","Leave group",p.id)+'</div></details>':"")+'</div>'
 }
 modalHtml(){
 if(!this.modal)return "";let m=this.modal,p=this.player(m.id),body="",heading="",full=false;
 if(m.type==="mixer"){heading="Whole-home mixer";body=this.mixer();full=true}
 else if(!p&&m.type!=="favorites")return "";
 else if(m.type==="player"){heading=p.name;body='<div class="expanded">'+artwork(p,this.theme(),this.data.settings.fallback)+'<div><span class="status '+esc(p.state)+'">'+esc(p.state)+'</span><h2>'+esc(p.title||"No media")+'</h2><div class="artist">'+esc([p.artist,p.album].filter(Boolean).join(" · "))+'</div>'+transport(p)+volume(p)+progress(p)+'</div></div>'+this.fullControls(p)}
 else if(m.type==="art"){heading=p.title||p.name;body='<div class="expanded">'+artwork(p,this.theme(),this.data.settings.fallback)+'<div><h2>'+esc(p.title||p.name)+'</h2><p>'+esc(p.artist)+'</p>'+transport(p)+progress(p)+'</div></div>';full=true}
 else if(m.type==="lyrics"){heading="Lyrics · "+(p.title||p.name);body='<div class="full-lyrics">'+artwork(p,this.theme(),this.data.settings.fallback)+'<div><h3>'+esc(p.title||"")+'</h3><div class="muted">'+esc(p.artist||"")+'</div><div class="lyric-content">'+esc(m.text||"Loading lyrics…")+'</div><small class="muted">Genius Lyrics · plain lyrics</small></div></div>';full=true}
 else if(m.type==="queue"){heading="Playback queue";const q=m.queue||{},actions=q.actions||[];body=m.text?'<div class="banner">'+esc(m.text)+'</div>':'<div class="panel">'+(q.items||[]).map((x,i)=>'<div class="row"><span>'+(q.offset+i+1)+'</span><div class="grow">'+esc(x.name)+(x.id===q.current_id?' <small>Playing</small>':'')+'</div><div class="actions">'+(x.id&&actions.includes("play")?button("queue-play","Play",x.id,"play"):"")+(x.id&&x.id!==q.current_id&&actions.includes("move")?button("queue-up","Move up",x.id)+button("queue-down","Move down",x.id):"")+(x.id&&x.id!==q.current_id&&actions.includes("remove")?button("queue-remove","Remove",x.id,"","danger"):"")+'</div></div>').join("")+'<div class="toolbar">'+(q.offset?button("queue-prev","Previous"):"")+(q.items?.length===100&&(q.total==null||q.offset+100<q.total)?button("queue-next","Next"):"")+button("queue-refresh","Refresh")+'</div></div>'}
 else if(m.type==="favorites"){heading="Select an existing favorite";body='<label class="field">Playback target<select data-fav-player>'+this.data.players.filter(x=>this.draft.presets[m.index].members[x.id]&&x.favorites).map(x=>'<option value="'+esc(x.id)+'" '+(x.id===m.id?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label><label class="field">Media type<select data-fav-kind><option value="playlist" '+(m.kind==="playlist"?"selected":"")+'>Playlists</option><option value="radio" '+(m.kind==="radio"?"selected":"")+'>Radio</option><option value="album" '+(m.kind==="album"?"selected":"")+'>Albums</option><option value="track" '+(m.kind==="track"?"selected":"")+'>Tracks</option></select></label>'+(m.text?'<div class="muted">'+esc(m.text)+'</div>':(m.items||[]).map((x,i)=>'<div class="row"><span class="grow">'+esc(x.name||x.uri)+'</span>'+button("favorite-select","Select",String(i))+'</div>').join(""))+'<div class="toolbar">'+(m.offset?button("favorite-prev","Previous"):"")+(m.items?.length===100?button("favorite-next","Next"):"")+'</div>'}

 else return "";
 return '<dialog '+(full?'class="dialog-full"':"")+'><div class="dialog-head"><h2>'+esc(heading)+'</h2>'+iconButton("close","Close","","x")+'</div>'+body+'</dialog>'
 }
 closeModal(){if(this.modal){this.modal=null;this.render()}}
 historyView(){const filters=this.filters;return '<div class="panel"><div class="fields"><label class="field">Search<input data-filter="history-search" placeholder="Track, artist or album" value="'+esc(filters.search||"")+'"></label><label class="field">From<input type="date" data-filter="history-start" value="'+esc(filters.startDate||"")+'"></label><label class="field">Through<input type="date" data-filter="history-end" value="'+esc(filters.endDate||"")+'"></label><label class="field">Player<select data-filter="history-player"><option value="">All players</option>'+this.players.map(p=>'<option value="'+esc(p.id)+'" '+(filters.player===p.id?"selected":"")+'>'+esc(p.name)+'</option>').join("")+'</select></label><label class="field">Media type<select data-filter="history-type">'+["","music","track","video","movie","tvshow","episode","channel","podcast","unknown"].map(k=>'<option value="'+k+'" '+((filters.media_type||"")===k?"selected":"")+'>'+esc(k||"All types")+'</option>').join("")+'</select></label></div><div class="toolbar">'+button("history-apply","Search / apply","","search","primary")+button("export","Export CSV","","download")+button("clear-history","Clear history","","","danger")+'</div></div>'+
 (this.rows.length?'<table class="history-table"><thead><tr><th>Media</th><th>Started / listened</th><th>Players</th><th>Actions</th></tr></thead><tbody>'+this.rows.map(r=>'<tr><td>'+esc(r.title||"Untitled")+'<small>'+esc([r.artist,r.album,r.media_type].filter(Boolean).join(" · "))+'</small></td><td>'+esc(new Date(r.started*1000).toLocaleString())+'<small>'+esc(r.ended==null?"In progress":time(r.listened))+'</small></td><td>'+esc(r.players.map(p=>p.name).join(", "))+'</td><td><div class="actions">'+(r.media_id&&r.players.some(x=>this.players.some(p=>p.id===x.player&&capability(p,"replay")))?button("replay","Replay",r.id,"play"):"")+(r.ended!=null?button("delete-history","Delete",r.id,"","danger"):"")+'</div></td></tr>').join("")+'</tbody></table>':'<div class="empty">No matching playback history.</div>')+'<div class="toolbar">'+(this.page>0?button("history-prev","Previous"):"")+'<span class="muted">Page '+(this.page+1)+'</span>'+(this.rows.length===100?button("history-next","Next"):"")+'</div>'
 }
 queryFilters(){const f=this.filters;const p={search:f.search||"",offset:this.page*100,limit:100};if(f.startDate)p.start=new Date(f.startDate+"T00:00:00").getTime()/1000;if(f.endDate){let e=new Date(f.endDate+"T00:00:00");e.setDate(e.getDate()+1);p.end=e.getTime()/1000}if(f.player)p.player=f.player;if(f.media_type)p.media_type=f.media_type;return p}
 async history(){const r=await this.invoke("history",this.queryFilters());if(r){this.rows=r;this.render()}}
 prefField(p,k,label,type="text",opts={}){let v=this.draft.players[p.id]?.[k],attributes='data-pref="'+k+'" data-id="'+esc(p.id)+'"';if(type==="checkbox")return '<label class="check"><input type="checkbox" '+attributes+' '+(v?"checked":"")+'>'+esc(label)+'</label>';if(type==="select")return '<label class="field">'+esc(label)+'<select '+attributes+'><option value="">Inherit / default</option>'+Object.entries(opts).map(([k,l])=>'<option value="'+esc(k)+'" '+(v===k?"selected":"")+'>'+esc(l)+'</option>').join("")+'</select></label>';return '<label class="field">'+esc(label)+'<input type="'+type+'" '+attributes+' value="'+esc(v??"")+'" '+(type==="number"?'min="0" max="'+(k==="maximum"?100:100000)+'"':"")+'></label>'}
 settingsView(){
 const s=this.draft||this.data.settings,all=this.data.players;const filtered=all.filter(p=>[p.name,p.area,p.platform].join(" ").toLowerCase().includes(this.playerFilter.toLowerCase())&&(!this.areaFilter||p.area===this.areaFilter));
 const playerSelect='<div class="fields"><label class="field">Search players<input data-filter="settings-search" value="'+esc(this.playerFilter)+'"></label><label class="field">Area<select data-filter="settings-area"><option value="">All areas</option>'+[...new Set(all.map(p=>p.area))].sort().map(a=>'<option '+(a===this.areaFilter?"selected":"")+'>'+esc(a)+'</option>').join("")+'</select></label></div><p class="muted">'+Object.values(s.players).filter(p=>p.visible).length+' of '+all.length+' players selected</p><div class="items">'+filtered.map(p=>'<details data-section="player-'+esc(p.id)+'"><summary>'+esc(s.players[p.id]?.name||p.name)+' · '+esc(p.area)+' · '+(s.players[p.id]?.visible?"Selected":"Not selected")+'</summary><div class="body">'+this.prefField(p,"visible","Participate in Crescendo","checkbox")+this.prefField(p,"pinned","Pinned on dashboard","checkbox")+'<div class="fields">'+this.prefField(p,"name","Custom name")+this.prefField(p,"icon","Icon","select",{speaker:"Speaker",tv:"TV",radio:"Radio",headphones:"Headphones",music:"Music"})+this.prefField(p,"order","Display order","number")+this.prefField(p,"category","Category")+this.prefField(p,"maximum","Maximum volume (%)","number")+this.prefField(p,"background","Background","select",LOOKS)+this.prefField(p,"accent","Accent","select",CHROMA)+this.prefField(p,"border","Border","select",CHROMA)+this.prefField(p,"glow","Glow","select",CHROMA)+this.prefField(p,"lyrics_sensor","Genius Lyrics sensor","select",Object.fromEntries((this.lyricsSensors||[]).map(x=>[x.id,x.name])))+'</div>'+this.prefField(p,"fixed","Treat as fixed-volume","checkbox")+'</div></details>').join("")+'</div>';
 return '<div class="section-title">Settings</div><div class="muted">Settings are saved on Home Assistant and shared across browsers.</div>'+
 sections("Players · "+Object.values(s.players).filter(p=>p.visible).length+" selected",playerSelect,true)+
 sections("Logical entertainment systems",this.systemEditor(s))+
 sections("Speaker group presets",this.presetEditor(s))+
 sections("Dashboard presentation",'<div class="fields">'+select("layout","Compact card layout",s.layout,{balanced:"Artwork-balanced",bubble:"Bubble",compact:"Compact"})+select("density","Card density",s.density,{adaptive:"Adaptive",comfortable:"Comfortable",dense:"Dense"})+numeric("paused_timeout","Paused visibility timeout (seconds; 0 = unlimited)",s.paused_timeout,0,86400)+select("focus_end","When focused playback ends",s.focus_end,{compact:"Return to compact",keep:"Keep focused",timeout:"Return after timeout"})+numeric("focus_timeout","Focus timeout (seconds)",s.focus_timeout,0,3600)+'</div>'+check("show_paused","Show paused players",s.show_paused))+
 sections("Appearance and theme",'<div class="fields">'+select("theme","Theme",s.theme,THEMES)+select("background","Card background",s.background,LOOKS)+select("accent","Control accent colors",s.accent,CHROMA)+select("border","Border colors",s.border,CHROMA)+select("glow","Glow colors",s.glow,CHROMA)+select("fallback","Fallback artwork",s.fallback,{mascot:"Crescendo mascot",note:"Music note"})+'</div>')+
 sections("Volume",'<div class="fields">'+numeric("step","Volume step (%)",s.step,1,25)+numeric("volume_timing","Slider command interval (ms)",s.volume_timing,100,2000)+select("group_mode","Group volume adjustment",s.group_mode,GROUPMODE)+'</div>')+
 sections("History and privacy",check("history_enabled","Collect playback history",s.history_enabled)+numeric("retention","Retention (days)",s.retention,1,3650)+'<p class="muted">History stays in Home Assistant and can be exported or deleted from History.</p>')+
 sections("Lyrics",'<p>'+ (this.data.genius?"Genius Lyrics is installed. Select the associated lyrics sensor in each player’s settings.":"Install the optional Genius Lyrics integration to enable this feature.")+'</p>')+
 sections("Dashboard installation",textField("dashboard_path","Dashboard URL path (must include a hyphen)",s.dashboard_path)+'<div class="toolbar">'+button("install-dashboard","Install / update dashboard","","settings","primary")+button("backup-dashboard","Back up dashboard")+'</div><p class="muted">Creates a dedicated dashboard; never overwrites an unrelated dashboard. New views preserve existing user cards. Save draft settings before installation.</p>')+
 sections("Backup and restore",button("backup-settings","Back up settings","","download")+(this.data.backups||[]).map(b=>'<div class="backup-row"><span>'+esc(b.kind+" · "+new Date(b.time*1000).toLocaleString())+'</span>'+button("restore-backup","Restore",b.id)+'</div>').join(""))+
 '<div class="save">'+button("save","Save changes","","check","primary")+button("discard","Discard changes")+'<span class="muted">'+(this.dirty?"Unsaved changes":"All changes saved")+'</span></div>'
 }
 systemEditor(s){return (s.systems||[]).map((r,i)=>'<details data-section="system-'+esc(r.id)+'"><summary>'+esc(r.name||"Entertainment system")+'</summary><div class="body"><label class="field">Name<input data-system="name" data-index="'+i+'" value="'+esc(r.name)+'"></label>'+["media","volume","power"].map(k=>'<label class="field">'+title(k)+' device<select data-system="'+k+'" data-index="'+i+'"><option value="">Not set</option>'+this.data.players.filter(p=>s.players[p.id]?.visible).map(p=>'<option value="'+esc(p.id)+'" '+(p.id===r[k]?"selected":"")+'>'+esc(p.name)+'</option>').join("")+'</select></label>').join("")+button("remove-system","Delete",String(i),"","danger")+'</div></details>').join("")+button("add-system","Add system","","plus")}
 presetEditor(s){return (s.presets||[]).map((r,i)=>'<details data-section="preset-'+esc(r.id)+'"><summary>'+esc(r.name||"Group preset")+'</summary><div class="body"><label class="field">Name<input data-preset="name" data-index="'+i+'" value="'+esc(r.name)+'"></label><label class="check"><input type="checkbox" data-preset="native" data-index="'+i+'" '+(r.native?"checked":"")+'>Use native grouping when compatible</label>'+this.data.players.filter(p=>s.players[p.id]?.visible).map(p=>'<div class="row preset-member"><label class="check grow"><input type="checkbox" data-member="'+esc(p.id)+'" data-index="'+i+'" '+(r.members[p.id]?"checked":"")+'>'+esc(p.name)+'</label>'+(r.members[p.id]?'<input type="number" aria-label="Starting volume" min="0" max="100" data-member-volume="'+esc(p.id)+'" data-index="'+i+'" value="'+r.members[p.id].volume+'"><select aria-label="Mute preference" data-member-mute="'+esc(p.id)+'" data-index="'+i+'"><option value="" '+(r.members[p.id].mute==null?"selected":"")+'>Keep mute</option><option value="true" '+(r.members[p.id].mute===true?"selected":"")+'>Mute</option><option value="false" '+(r.members[p.id].mute===false?"selected":"")+'>Unmute</option></select>':"")+'</div>').join("")+'<div class="row"><span class="grow">'+esc(r.favorite?.name||"No favorite selected")+'</span>'+button("favorite-open","Choose favorite",String(i))+(r.favorite?button("favorite-clear","Clear favorite",String(i)):"")+'</div><div class="toolbar">'+button("duplicate-preset","Duplicate",String(i))+button("remove-preset","Delete",String(i),"","danger")+'</div></div></details>').join("")+button("add-preset","Add preset","","plus")}
 creditsView(){return '<div class="panel"><h2>Credits</h2><p class="muted">Crescendo · whole-home media orchestration · MIT</p>'+credits.map(([name,url,desc])=>'<div class="credit"><div class="grow"><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(name)+'</a><p>'+esc(desc)+'</p></div></div>').join("")+'<p class="muted">Original application artwork: approved Crescendo conductor foxes. Inspiration is not direct code reuse. Bundled font and icon licenses accompany this integration.</p></div>'}
 click=async e=>{
  const b=e.target.closest("button[data-action]");
  if(!b){
   const dialog=e.target.closest("dialog");if(dialog&&e.target===dialog){let r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)this.closeModal()}
   const p=e.target.closest(".player");if(p&&!e.target.closest("input,select,button")&&p.dataset.cardId){this.modal={type:"player",id:p.dataset.cardId};this.render()}
   if(e.target.matches('[data-filter="picker"]')){this.pickerOpen=true;this.render();this.shadowRoot.querySelector('[data-filter="picker"]')?.focus()}
   return
  }
  e.stopPropagation();let {action,id,value}=b.dataset,p=this.player(id);
  if(action==="nav"){this.nav(id);return}
  if(action==="close"){this.closeModal();return}
  if(action==="tab"){this.tab=id;this.render();return}
  if(action==="open"){this.pickerOpen=false;this.picker="";this.modal={type:"player",id};this.render();return}
  if(action==="mixer-popup"){this.modal={type:"mixer"};this.render();return}
  if(action==="focus"){this.focusId=id;this.modal=null;this.render();return}
  if(action==="unfocus"){this.focusId=null;this.render();return}
  if(action==="art-full"){this.modal={type:"art",id};this.render();return}
  if(action==="lyrics"){this.modal={type:"lyrics",id,text:"Loading lyrics…"};this.render();let r=await this.invoke("lyrics",{id:p.mediaId||id});if(this.modal?.type==="lyrics"&&this.modal.id===id){this.modal.text=r?.status==="available"?r.lyrics:"Lyrics unavailable. Check the matching Genius Lyrics sensor in Settings.";this.render()}return}
  if(action==="queue"){await this.loadQueue(id,0);return}
  if(action.startsWith("queue-")&&this.modal?.type==="queue"){const m=this.modal,q=m.queue||{};if(["queue-refresh","queue-next","queue-prev"].includes(action)){await this.loadQueue(m.id,Math.max(0,(q.offset||0)+(action==="queue-next"?100:action==="queue-prev"?-100:0)));return}
   const actionName=action==="queue-play"?"play":action==="queue-remove"?"remove":"move";if(actionName==="remove"&&!confirm("Remove this track from the existing queue?"))return;
   const target=this.player(m.id);if(target&&await this.invoke("queue_edit",{id:target.mediaId||m.id,item:id,queue_id:q.queue_id,offset:q.offset,action:actionName,shift:action==="queue-up"?-1:1},"Queue command submitted"))await this.loadQueue(m.id,q.offset);return}
  if(action==="favorite-open"){const i=Number(id),preset=this.draft.presets[i],player=this.data.players.find(x=>preset.members[x.id]&&x.favorites);if(!player){this.error("Select a Music Assistant player in the preset first.");return}this.modal={type:"favorites",index:i,id:player.id,kind:"playlist",offset:0};await this.loadFavorites();return}
  if(action==="favorite-clear"){delete this.draft.presets[Number(id)].favorite;this.dirty=true;this.render();return}
  if(action==="favorite-select"&&this.modal?.type==="favorites"){let m=this.modal,item=m.items[Number(id)];if(item){this.draft.presets[m.index].favorite={player:m.id,kind:m.kind,uri:item.uri,name:item.name};this.dirty=true;this.closeModal()}return}
  if(["favorite-next","favorite-prev"].includes(action)&&this.modal?.type==="favorites"){this.modal.offset=Math.max(0,this.modal.offset+(action==="favorite-next"?100:-100));await this.loadFavorites();return}
  if(action==="save"){let r=await this.invoke("save",{settings:this.draft,revision:this.data.revision},"Settings saved");if(r){this.dirty=false;await this.refresh(true);this.render()}return}
  if(action==="discard"){this.draft=clone(this.data.settings);this.dirty=false;this.render();return}
  if(action==="backup-settings"){if(await this.invoke("backup",{kind:"settings"},"Settings backup created"))await this.refresh(true);this.render();return}
  if(action==="backup-dashboard"){await this.dashboardBackup();return}
  if(action==="install-dashboard"){await this.installDashboard();return}
  if(action==="restore-backup"){if(confirm("Restore this backup? Current settings or dashboard will be backed up first.")){let bk=await this.invoke("get_backup",{id});if(bk?.kind==="dashboard")await this.restoreDashboard(bk.payload);else if(bk){await this.invoke("restore",{id,revision:this.data.revision},"Settings restored");await this.refresh(true);this.render()}}return}
  if(action==="add-system"||action==="add-preset"){let key=action==="add-system"?"systems":"presets";let obj=key==="systems"?{id:crypto.randomUUID(),name:"New system",media:"",volume:"",power:""}:{id:crypto.randomUUID(),name:"New preset",members:{},native:false};this.draft[key].push(obj);this.openNext=(key==="systems"?"system-":"preset-")+obj.id;this.dirty=true;this.render();return}
  if(action==="remove-system"||action==="remove-preset"){if(confirm("Delete this item from the draft?")){this.draft[action==="remove-system"?"systems":"presets"].splice(Number(id),1);this.dirty=true;this.render()}return}
  if(action==="duplicate-preset"){let r=clone(this.draft.presets[Number(id)]);r.id=crypto.randomUUID();r.name+=" copy";this.draft.presets.push(r);this.dirty=true;this.render();return}
  if(action==="preset"){if(confirm("Apply this preset to the configured players?")){let result=await this.invoke("activate_preset",{id});if(result)this.note(result.every(x=>x.submitted)?"Preset commands submitted":"Preset partially applied; check individual player capabilities")}return}
  if(action==="history-apply"){this.page=0;await this.history();return}
  if(action==="history-prev"||action==="history-next"){this.page=Math.max(0,this.page+(action==="history-prev"?-1:1));await this.history();return}
  if(action==="export"){let r=await this.invoke("export",this.queryFilters());if(typeof r==="string"){const a=document.createElement("a"),url=URL.createObjectURL(new Blob([r],{type:"text/csv"}));a.href=url;a.download="crescendo-history.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}return}
  if(action==="clear-history"||action==="delete-history"){if(confirm(action==="clear-history"?"Permanently clear all Crescendo playback history?":"Permanently delete this history record?")){await this.invoke(action==="clear-history"?"clear_history":"delete_history",{id:Number(id),confirm:true},"History updated");await this.history()}return}
  if(action==="replay"){let r=this.rows.find(x=>String(x.id)===id);let targets=r?.players.filter(x=>this.players.some(p=>p.id===x.player&&capability(p,"replay")))||[];let target=targets[0];if(target&&confirm("Replay on "+target.name+"?"))await this.invoke("replay",{id:Number(id),player:target.player},"Replay command submitted");return}
  if(action==="mute-all"||action==="unmute-all"){const ids=this.mixerPlayers().map(p=>p.id);if(confirm((action==="mute-all"?"Mute":"Unmute")+" selected adjustable players?")){let r=await this.invoke("mute_all",{ids,mute:action==="mute-all"});if(r)this.note(r.every(x=>x.submitted)?"Mute commands submitted":"Some players could not be updated")}return}
  if(action==="echo-send"){const v=[...this.shadowRoot.querySelectorAll("[data-echo]")].find(el=>el.dataset.echo===id)?.value?.trim();if(v)await this.invoke("command",{id:p.mediaId||id,action:"echo",value:v},"Command submitted to the Echo; execution is not confirmed.");return}
  if(action==="join"){let ids=[...this.shadowRoot.querySelectorAll("[data-group-member]:checked")].map(x=>x.dataset.groupMember);if(ids.length&&confirm("Join selected native speakers?"))await this.send(p,"join",ids);return}
  if(action==="unjoin"){if(confirm("Leave the native speaker group?"))await this.send(p,"unjoin");return}
  if(!p)return;
  if(action==="up"||action==="down"){if(capability(p,"volume")){let target=Math.max(0,Math.min(p.maximum/100,(p.volume||0)+(action==="up"?1:-1)*this.data.settings.step/100));await this.send(p,"volume",target)}else await this.send(p,action);return}
  if(action==="mute"){await this.send(p,"mute",!p.muted);return}
  if(action==="shuffle"){await this.send(p,"shuffle",!p.shuffle);return}
  if(action==="repeat"){await this.send(p,"repeat",({off:"all",all:"one",one:"off"}[p.repeat]||"off"));return}
  if(["play","pause","next","previous","stop","on","off"].includes(action))await this.send(p,action)
 }
 async send(p,action,value){
  if(!p)return;let id=p.id;
  if(p.group&&action==="volume"){let result=await this.invoke("group_volume",{ids:p.group.map(x=>x.id),volume:value,mode:this.data.settings.group_mode});if(result?.some(x=>!x.submitted))this.note("Some players could not be adjusted");return}
  if(p.group&&!p.groupType.startsWith("Native")&&["play","pause","next","previous","stop"].includes(action)){this.error("Detected playback is presentation-only. Select an individual player to control transport.");return}
  if(["volume","up","down","mute"].includes(action))id=p.volumeId||p.mediaId||id;
  else if(["on","off"].includes(action))id=p.powerId||p.mediaId||id;
  else id=p.mediaId||id;
  await this.invoke("command",{id,action,value})
 }
 mixerPlayers(){return this.mixerFilter==="All"?this.players:this.mixerFilter==="Active"?this.players.filter(active):this.player(this.mixerFilter)?.group||[]}
 input=e=>{
  const el=e.target,d=el.dataset;
  if(d.input==="volume"||d.input==="master"){this.dragging=true;const t=d.id||"master";clearTimeout(this.pending.get(t));let val=Number(el.value)/100;const row=el.closest(".volume,.channel");let display=row?.querySelector(d.input==="volume"&&row?.classList.contains("channel")?".pct":"span");if(display)display.textContent=el.value+"%";this.pending.set(t,setTimeout(()=>{this.pending.delete(t);this.slide(d.input,d.id,val)},this.data.settings.volume_timing));return}
  if(d.input==="seek"){this.dragging=true;return}
  if(d.filter==="picker"){this.picker=el.value;this.pickerOpen=true;this.render();return}
  if(d.filter==="settings-search"){this.playerFilter=el.value;this.render();return}
  if(d.filter==="history-search")this.filters.search=el.value;
  if(d.setting||d.pref||d.system||d.preset||d.memberVolume){
   this.dirty=true;const val=el.type==="checkbox"?el.checked:el.type==="number"?Number(el.value):el.value;
   if(d.setting&&el.tagName==="INPUT")this.draft[d.setting]=val;
   if(d.pref&&el.tagName==="INPUT"){const pref=this.draft.players[d.id]??={};if(val===""&&el.type!=="checkbox")delete pref[d.pref];else pref[d.pref]=val}
   if(d.system&&el.tagName==="INPUT")this.draft.systems[Number(d.index)][d.system]=val;
   if(d.preset&&el.tagName==="INPUT")this.draft.presets[Number(d.index)][d.preset]=val;
   if(d.memberVolume)this.draft.presets[Number(d.index)].members[d.memberVolume].volume=val;
  }
 }
 change=async e=>{
  const el=e.target,d=el.dataset,val=el.type==="checkbox"?el.checked:el.type==="number"?Number(el.value):el.value;
  if((el.hasAttribute("data-fav-kind")||el.hasAttribute("data-fav-player"))&&this.modal?.type==="favorites"){if(el.hasAttribute("data-fav-player"))this.modal.id=el.value;else this.modal.kind=el.value;this.modal.offset=0;await this.loadFavorites();return}
  if(d.input==="volume"||d.input==="master"){const t=d.id||"master";clearTimeout(this.pending.get(t));this.pending.delete(t);await this.slide(d.input,d.id,Number(el.value)/100);this.dragging=false;return}
  if(d.input==="seek"){await this.send(this.player(d.id),"seek",Number(el.value));this.dragging=false;return}
  if(d.input==="source"){await this.send(this.player(d.id),"source",el.value);return}
  if(d.filter==="mixer"){this.mixerFilter=val;this.render();return}
  if(d.filter==="settings-area"){this.areaFilter=val;this.render();return}
  if(d.filter?.startsWith("history-")){this.filters[({"history-start":"startDate","history-end":"endDate","history-player":"player","history-type":"media_type","history-search":"search"})[d.filter]]=val;return}
  if(d.setting){this.draft[d.setting]=val;this.dirty=true;if(d.setting==="theme")this.render();return}
  if(d.pref){const p=this.draft.players[d.id]??={};if(val===""&&el.type!=="checkbox")delete p[d.pref];else p[d.pref]=val;this.dirty=true;if(d.pref==="visible")this.render();return}
  let i=Number(d.index);
  if(d.system){this.draft.systems[i][d.system]=val;this.dirty=true;return}
  if(d.preset){this.draft.presets[i][d.preset]=val;this.dirty=true;return}
  if(d.member){const p=this.draft.presets[i].members;if(val)p[d.member]={volume:percent(this.players.find(x=>x.id===d.member)?.volume),mute:null};else {delete p[d.member];if(this.draft.presets[i].favorite?.player===d.member)delete this.draft.presets[i].favorite;}this.dirty=true;this.render();return}
  if(d.memberVolume){this.draft.presets[i].members[d.memberVolume].volume=val;this.dirty=true}
  if(d.memberMute){this.draft.presets[i].members[d.memberMute].mute=val===""?null:val==="true";this.dirty=true}
 }
 keydown=e=>{if(e.key==="Escape"&&this.pickerOpen){this.pickerOpen=false;this.render()}if(e.key==="Enter"&&e.target.dataset.filter==="history-search"){this.page=0;this.history()}}
 async slide(kind,id,val){const key=id||"master",last=this.lastSlide.get(key);if(last&&last.value===val&&Date.now()-last.time<350)return;this.lastSlide.set(key,{value:val,time:Date.now()});if(kind==="master"){const ids=this.mixerPlayers().map(p=>p.id);const result=await this.invoke("group_volume",{ids,volume:val,mode:this.data.settings.group_mode});if(result?.some(x=>!x.submitted))this.note("Some players could not be adjusted")}else await this.send(this.player(id),"volume",val)}
 tickProgress(){
  if(!this.isConnected||!this.data)return;
  if(this.view==="players"&&!this.dragging&&!this.modal&&this.data.settings.paused_timeout){const key=this.presentations.filter(p=>this.visible(p)).map(p=>p.id).join("|");if(this.visibleKey!==key){this.visibleKey=key;this.render()}}
  for(const el of this.shadowRoot.querySelectorAll('[data-input="seek"]')){let p=this.player(el.dataset.id);let v=p&&pos(p);if(v!=null&&!this.dragging){el.value=v;let parent=el.parentElement;parent.querySelector("[data-elapsed]").textContent=time(v);parent.querySelector("[data-remaining]").textContent="−"+time(p.duration-v)}}
 }
 async loadQueue(id,offset){const p=this.player(id);if(!p)return;const m={type:"queue",id,text:"Loading queue…"};this.modal=m;this.render();let q=await this.invoke("queue",{id:p.mediaId||id,offset});if(this.modal===m){m.queue=q;m.text=q?.items?.length?"":"No accessible queued items";this.render()}}
 async loadFavorites(){const m=this.modal;m.text="Loading favorites…";this.render();const items=await this.invoke("favorites",{id:m.id,kind:m.kind,offset:m.offset});if(this.modal===m){m.items=Array.isArray(items)?items:[];m.text=m.items.length?"":"No favorites of this type";this.render()}}
 async dashboardBackup(){
  const path=this.data.settings.dashboard_path;
  try{const config=await this._hass.callWS({type:"lovelace/config",url_path:path,force:true});if(!config.views?.some(v=>v.cards?.some(c=>c.type==="custom:crescendo-view")))throw Error("Dashboard is not managed by Crescendo");const backup=await this.request("backup",{kind:"dashboard",payload:{path,config}});this.note("Dashboard backup created");await this.refresh(true);return backup}catch(e){this.error(e);return null}
 }
 async installDashboard(automatic=false){
  if(this.dirty){this.error("Save changes before managing the dashboard");return}
  if(!automatic&&!confirm("Install or update the dedicated Crescendo Lovelace dashboard? Existing user cards will be preserved."))return;
  let path=this.data.settings.dashboard_path;let conf,created=null,createdResource=null,updatedResource=null,saveAttempted=false;const ws=(type,args={})=>this._hass.callWS({type,...args});
  try{
   const dashboards=await ws("lovelace/dashboards/list");let found=dashboards.find(x=>x.url_path===path);if(automatic&&found)return;
   const resourceUrl="/crescendo_static/crescendo.js?v="+this.data.version;
   let resources=await ws("lovelace/resources");
   if(!found){created=await ws("lovelace/dashboards/create",{url_path:path,title:"Crescendo Media",icon:"mdi:music-clef-treble",show_in_sidebar:true,require_admin:true});conf={title:"Crescendo Media",views:[]}}
   else{if(found.mode!=="storage")throw Error("This dashboard is not editable in storage mode");conf=await ws("lovelace/config",{url_path:path,force:true});if(!conf.views?.some(v=>v.cards?.some(c=>c.type==="custom:crescendo-view")))throw Error("Path is occupied by a dashboard not managed by Crescendo");await this.request("backup",{kind:"dashboard",payload:{path,config:conf}})}
   const old=resources.find(x=>x.url?.startsWith("/crescendo_static/crescendo.js?"));
   const next=clone(conf);for(const v of VIEWS){let view=next.views.find(x=>x.path===v);if(!view)next.views.push({title:title(v),path:v,type:"panel",cards:[{type:"custom:crescendo-view",view:v}]});else if(!view.cards?.some(c=>c.type==="custom:crescendo-view"))throw Error("Existing view conflicts with "+v)}
   if(found){let latest=await ws("lovelace/config",{url_path:path,force:true});if(JSON.stringify(latest)!==JSON.stringify(conf))throw Error("Dashboard changed during installation; retry")}
   if(!old)createdResource=await ws("lovelace/resources/create",{res_type:"module",url:resourceUrl});else if(old.url!==resourceUrl){updatedResource=old;await ws("lovelace/resources/update",{resource_id:old.id,res_type:"module",url:resourceUrl})}
   saveAttempted=true;await ws("lovelace/config/save",{url_path:path,config:next});let read=await ws("lovelace/config",{url_path:path,force:true});if(JSON.stringify(read)!==JSON.stringify(next))throw Error("Dashboard verification failed. Use the saved backup to recover.");
   this.note("Crescendo dashboard installed. Open it from the Home Assistant sidebar.");await this.refresh(true)
  }catch(e){this.error(e);if(created&&!saveAttempted){try{await ws("lovelace/dashboards/delete",{dashboard_id:created.id})}catch{this.error("Installation failed. Review the newly created dashboard in Dashboards settings.")}}if(!saveAttempted){try{if(createdResource?.id)await ws("lovelace/resources/delete",{resource_id:createdResource.id});if(updatedResource)await ws("lovelace/resources/update",{resource_id:updatedResource.id,res_type:updatedResource.type||"module",url:updatedResource.url})}catch{this.error("Dashboard resource recovery needs attention.")}}}
 }
 async restoreDashboard(payload){
  if(payload?.path!==this.data.settings.dashboard_path||!Array.isArray(payload?.config?.views)){this.error("This backup does not match the configured dashboard");return}
  let bk=await this.dashboardBackup();if(!bk)return;
  try{await this._hass.callWS({type:"lovelace/config/save",url_path:payload.path,config:payload.config});const current=await this._hass.callWS({type:"lovelace/config",url_path:payload.path,force:true});if(JSON.stringify(current)!==JSON.stringify(payload.config))throw Error("Restore could not be verified");this.note("Dashboard restored and verified")}catch(e){this.error(e)}
 }
}
class CrescendoPanel extends HTMLElement{
 constructor(){super();this.attachShadow({mode:"open"});this.app=document.createElement("crescendo-app");this.shadowRoot.append(this.app)}
 set hass(h){this.app.hass=h}set route(r){this.app.route=r}set panel(p){}set narrow(v){}
}
if(!customElements.get("crescendo-app"))customElements.define("crescendo-app",CrescendoApp);
if(!customElements.get("crescendo-panel"))customElements.define("crescendo-panel",CrescendoPanel);
if(!customElements.get("crescendo-view"))customElements.define("crescendo-view",class extends CrescendoApp {getCardSize(){return 10}});
window.customCards=window.customCards||[];if(!window.customCards.some(c=>c.type==="crescendo-view"))window.customCards.push({type:"crescendo-view",name:"Crescendo managed view",description:"Crescendo media orchestration",preview:false});
