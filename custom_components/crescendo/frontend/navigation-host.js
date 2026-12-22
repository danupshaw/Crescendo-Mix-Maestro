// Application-independent navigation-card host v1. No Home Assistant private
// DOM traversal, arbitrary resource imports, or evaluation of YAML.
export const NAV_VERSION=1;
export const navDefaults=()=>({version:NAV_VERSION,top:{enabled:false,clearance:false,mobile:0,desktop:0,yaml:""},bottom:{enabled:false,clearance:false,mobile:0,desktop:0,yaml:""}});
export const navClearance=(row,width,measured=0)=>Math.max(row?.clearance?(width<760?row.mobile:row.desktop)||0:0,row?.enabled?measured:0);
const html=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function navigationSettings(config){
 const c=config||navDefaults();
 return '<p>Host installed navigation cards or reserve clearance independently. Validate and Apply a preview, then Save changes.</p>'+["top","bottom"].map(side=>{
 const r=c[side]||navDefaults()[side],field=(k,label)=>'<label class="check"><input type="checkbox" data-nav-side="'+side+'" data-nav-field="'+k+'" '+(r[k]?"checked":"")+'>'+label+'</label>';
 return '<details data-section="navigation-'+side+'"><summary>'+side[0].toUpperCase()+side.slice(1)+' navigation bar</summary><div class="body">'+field("enabled","Enable embedded navigation card")+field("clearance","Reserve manual clearance")+'<div class="fields">'+["mobile","desktop"].map(k=>'<label class="field">'+k[0].toUpperCase()+k.slice(1)+' clearance (px)<input type="number" min="0" max="300" data-nav-side="'+side+'" data-nav-field="'+k+'" value="'+html(r[k])+'"></label>').join("")+'</div><label class="field">Card YAML<textarea rows="7" spellcheck="false" data-nav-side="'+side+'" data-nav-field="yaml">'+html(r.yaml)+'</textarea></label><div class="toolbar"><button data-action="nav-validate" data-id="'+side+'">Validate YAML</button><button data-action="nav-preview" data-id="'+side+'">Apply preview</button></div><div data-nav-status="'+side+'" role="status"></div><div data-nav-preview="'+side+'" inert></div></div></details>'
 }).join("")
}
export class NavigationHost{
 constructor(root,onClearance=()=>{},onError=()=>{}){this.root=root;this.onClearance=onClearance;this.onError=onError;this.entries={};this.config=navDefaults();this.hass=null;this.width=0;this.generation=0}
 async create(card,hass,preview=false){
  if(card?.type!=="custom:floating-nav-bar")throw Error("Unsupported navigation card");
  // The installed resource must be registered by HA; create the actual card
  // using its documented custom element contract.
  const tag=card.type.slice(7);
  if(!customElements.get(tag)&&typeof window.loadCardHelpers==="function"){
   try{const helpers=await window.loadCardHelpers();const el=helpers.createCardElement({...card,...(preview?{preview:true}:{})});if(el.localName===tag){el.hass=hass;return el}}catch{}
  }
  if(!customElements.get(tag))throw Error("Navigation card is not loaded. Install its Lovelace resource and reload Home Assistant.");
  const el=document.createElement(tag);if(typeof el.setConfig!=="function")throw Error("Card does not implement setConfig");
  el.setConfig({...card,...(preview?{preview:true}:{})});el.hass=hass;return el
 }
 async preview(card,hass,mount){const el=await this.create(card,hass,true);mount.replaceChildren(el);mount.inert=true;return el}
 async update(config,hass,width){
  this.config=config||navDefaults();this.hass=hass;this.width=width;
  for(const side of ["top","bottom"]){
   const row=this.config[side],key=JSON.stringify(row?.enabled?row.card:null),previous=this.entries[side];
   if(previous?.key===key){if(previous.card)try{previous.card.hass=hass}catch(err){this.fail(side,previous,err)}continue}
   previous?.observer?.disconnect();previous?.mount?.remove();
   const entry={key,measure:0};this.entries[side]=entry;
   if(!row?.enabled)continue;
   const mount=document.createElement("div");mount.className="hosted-navigation "+side;entry.mount=mount;this.root.append(mount);
   try{
    const card=await this.create(row.card,hass);if(this.entries[side]!==entry)continue;
    entry.card=card;mount.append(card);entry.observer=new ResizeObserver(()=>{entry.measure=card.getClientRects().length?Math.max(0,parseFloat(card.style.minHeight)||0):0;this.clearance()});entry.observer.observe(card);this.onError(side,"");
   }catch(err){this.fail(side,entry,err)}
  }
  this.clearance()
 }
 fail(side,entry,err){entry.observer?.disconnect();entry.mount?.remove();entry.measure=0;entry.card=null;this.onError(side,String(err?.message||err));this.clearance()}
 clearance(){this.onClearance(Object.fromEntries(["top","bottom"].map(side=>[side,navClearance(this.config[side],this.width,this.entries[side]?.measure||0)])))}
 disconnect(){for(const entry of Object.values(this.entries)){entry.observer?.disconnect();entry.mount?.remove()}this.entries={}}
}
