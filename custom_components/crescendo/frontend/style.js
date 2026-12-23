export const CSS=`
:host{display:block;min-width:0;height:100%;max-width:100%;color:var(--cr-text);font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:15px;line-height:1.4}
*{box-sizing:border-box}
.shell{--cr-bg:#fff9f2;--cr-surface:#fffaf6;--cr-nested:#f9e9da;--cr-text:#2c1b13;--cr-muted:#795d4e;--cr-accent:#ff914d;--cr-accent-ink:#592807;--cr-line:#e3b18d;--cr-secondary:#5f9ea0;--cr-error:#a62c25;--cr-success:#22644e;--cr-overlay:#26160ed0;--cr-grad:linear-gradient(135deg,#fff,#ffb877);background:var(--cr-bg);color:var(--cr-text);min-height:100%;padding:14px clamp(10px,2.2vw,26px) max(24px,env(safe-area-inset-bottom));container-type:inline-size;max-width:100%;height:100%;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;padding-top:max(14px,env(safe-area-inset-top));padding-left:max(clamp(10px,2.2vw,26px),env(safe-area-inset-left));padding-right:max(clamp(10px,2.2vw,26px),env(safe-area-inset-right))}
.shell.dark{--cr-bg:#161313;--cr-surface:#24201f;--cr-nested:#372b28;--cr-text:#fff3eb;--cr-muted:#cdb4a5;--cr-accent-ink:#28160b;--cr-line:#81573f;--cr-overlay:#080605dd;--cr-error:#ff9c90;--cr-success:#a3dfbd;--cr-grad:linear-gradient(135deg,#1c1c1c,#3d1f1f)}
header{display:flex;align-items:center;gap:12px;min-width:0;margin-bottom:12px}.logo{width:64px;height:64px;object-fit:contain;flex:none}.heading{min-width:0;flex:1}.heading h1{font-family:CrescendoSignature,cursive;font-size:clamp(23px,3.2vw,36px);font-weight:400;line-height:1.5;margin:0}.tagline{font-size:13px;color:var(--cr-muted)}.version{font-size:11px;color:var(--cr-muted);white-space:nowrap}
.nav{display:flex;gap:6px;overflow-x:auto;scrollbar-width:thin;margin-bottom:14px;padding:2px 0}.nav button{white-space:nowrap;flex:none}.nav .sel,.tabs .sel{background:var(--cr-accent);color:var(--cr-accent-ink);border-color:var(--cr-accent)}
button,select,input,textarea{font:inherit;color:inherit}button{cursor:pointer;border-radius:9999px;border:1px solid var(--cr-line);background:var(--cr-surface);padding:4px 15px;line-height:20px;min-height:0;max-width:100%;font-size:16px;transition:background .2s ease,color .2s ease,border-color .2s ease;display:inline-flex;align-items:center;justify-content:center;gap:6px;text-align:center}
button.primary{background:var(--cr-accent);color:var(--cr-accent-ink);border-color:var(--cr-accent);font-weight:650}
button.danger{color:var(--cr-error)}button:hover{filter:brightness(.96)}button:disabled{opacity:.4;cursor:not-allowed}button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible,[tabindex]:focus-visible{outline:2px solid var(--cr-secondary);outline-offset:3px}
button.icon{padding:0;width:32px;height:32px;min-height:32px;flex:0 0 32px;border-radius:50%;position:relative}button.icon:before{content:"";position:absolute;inset:-6px;border-radius:50%}
svg{width:18px;height:18px;flex:none;display:block;stroke:currentColor;stroke-width:1.8;fill:none;stroke-linecap:round;stroke-linejoin:round}
input:not([type=range]):not([type=checkbox]),select,textarea{width:100%;min-width:0;background:var(--cr-surface);border:1px solid var(--cr-line);border-radius:12px;padding:8px 10px;line-height:20px;min-height:38px}
input[type=checkbox]{accent-color:var(--cr-accent);width:19px;height:19px;flex:none}input[type=range]{accent-color:var(--card-accent,var(--cr-accent));min-width:0;width:100%;margin:0;cursor:pointer}
input[type=range]:disabled{cursor:not-allowed;opacity:.4}
.toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0 12px}.toolbar>.fill{flex:1;min-width:140px}.sticky{position:sticky;top:env(safe-area-inset-top,0px);z-index:5;background:var(--cr-bg);padding:8px 0}.picker{position:relative;flex:1;min-width:130px}.picker-list{position:absolute;top:100%;left:0;right:0;z-index:15;max-height:260px;overflow-y:auto;border:1px solid var(--cr-line);border-radius:13px;background:var(--cr-surface);box-shadow:0 12px 22px #0003;padding:5px;margin-top:4px}.picker-list button{width:100%;border-radius:9999px;justify-content:space-between;text-align:left;min-height:30px;margin-bottom:3px}
.tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:thin;white-space:nowrap;padding:4px 0;margin-bottom:8px}.tabs button{white-space:nowrap;flex:none;background:transparent}.section-title{font-size:19px;font-weight:650;margin:18px 0 8px}.muted{color:var(--cr-muted);font-size:13px}.status{font-size:12px;display:inline-flex;align-items:center;gap:5px;white-space:nowrap;color:var(--cr-muted)}.status:before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--cr-line)}.status.playing:before{background:var(--cr-success)}.status.paused:before,.status.buffering:before{background:var(--cr-accent)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:13px;align-items:start}.grid.dense{grid-template-columns:repeat(auto-fit,minmax(min(100%,275px),1fr))}.grid.comfortable{grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr))}
.player{--card-accent:var(--cr-accent);--card-line:var(--cr-accent);position:relative;isolation:isolate;display:grid;grid-template-columns:106px minmax(0,1fr);gap:12px;align-items:center;min-width:0;background:var(--cr-grad);border:2px solid var(--card-line);border-radius:24px;padding:12px;box-shadow:0 0 calc(12px + var(--vol)*12px) color-mix(in srgb,var(--card-glow,var(--cr-accent)) calc(14% + var(--vol)*23%),transparent);overflow:hidden;transition:box-shadow .35s,border-color .35s,background .5s}
.player .backdrop{position:absolute;inset:0;z-index:-1;pointer-events:none;overflow:hidden}.backdrop img{width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .6s}.backdrop img.ready{opacity:.80}.backdrop:after{content:"";position:absolute;inset:0;background:color-mix(in srgb,var(--cr-surface) 77%,transparent)}.player.blur .backdrop img{filter:blur(14px);transform:scale(1.12)}
.player.gradient{background:linear-gradient(135deg,var(--cr-surface),color-mix(in srgb,var(--cr-surface) 46%,var(--card-palette,var(--cr-accent))))}
.art{aspect-ratio:1;width:100%;position:relative;background:var(--cr-nested);border-radius:16px;overflow:hidden;display:grid;place-items:center;flex:none}.art img{position:absolute;width:100%;height:100%;inset:0;object-fit:cover;transition:opacity .5s;opacity:0}.art img.ready{opacity:1}.art .fallback{position:relative;width:72%;height:72%;object-fit:contain;opacity:1;display:block;border-radius:0}.art svg{width:44px;height:44px;color:var(--cr-muted)}.player .meta{min-width:0}.player h3{font-size:16px;margin:2px 0 0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.35}.player .name{font-weight:650;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:5px;min-width:0}.player .name svg{width:14px;height:14px}.player .artist{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:2px 0 4px}.player .state-row{display:flex;align-items:center;justify-content:space-between;gap:4px;min-width:0}.player .controls{display:flex;align-items:center;gap:12px;justify-content:center;flex-wrap:nowrap;margin:5px 0}.player .controls .primary{background:var(--card-accent);color:#23150c;border-color:var(--card-accent)}.volume{display:flex;align-items:center;gap:8px;min-width:0;white-space:nowrap}.volume span{font-variant-numeric:tabular-nums;font-size:12px;min-width:32px;text-align:center}
.player.compact{grid-template-columns:82px minmax(0,1fr);gap:9px;padding:10px}.player.bubble{grid-template-columns:88px minmax(0,1fr);border-radius:9999px;padding:10px 18px 10px 10px}.player.bubble .art{border-radius:50%}.player.focused{grid-template-columns:minmax(110px,220px) minmax(0,1fr);margin-bottom:15px}.focused h3{font-size:23px}.focus-wrap{margin-bottom:16px}.group-tag{font-size:11px;color:var(--cr-muted);white-space:nowrap}.player button.open{border:0;background:transparent;padding:0;min-height:24px;color:inherit;justify-content:flex-start;max-width:100%;border-radius:9999px}
.progress{display:grid;grid-template-columns:1fr;gap:2px;margin-top:8px}.times{display:flex;justify-content:space-between;font-size:12px;font-variant-numeric:tabular-nums;color:var(--cr-muted)}
.panel{background:var(--cr-surface);border:1px solid var(--cr-line);border-radius:22px;padding:15px;margin:10px 0;min-width:0}.empty{text-align:center;padding:34px 15px;color:var(--cr-muted);border:1px dashed var(--cr-line);border-radius:20px}.empty svg{margin:auto auto 8px;width:30px;height:30px}.banner{padding:8px 12px;border:1px solid var(--cr-line);background:var(--cr-surface);border-radius:10px;margin:8px 0;overflow-wrap:anywhere}.error{color:var(--cr-error)}.success{color:var(--cr-success)}
dialog{width:min(720px,calc(100% - 20px));max-height:calc(100dvh - 30px);border:1px solid var(--cr-line);border-radius:24px;background:var(--cr-bg);color:var(--cr-text);padding:16px;overflow:auto;overscroll-behavior:contain}.dialog-full{width:calc(100% - 16px);max-width:1150px;max-height:calc(100dvh - 16px)}dialog::backdrop{background:var(--cr-overlay);backdrop-filter:blur(4px)}.dialog-head{display:flex;justify-content:space-between;align-items:center;gap:14px;margin-bottom:12px}.dialog-head h2{font-size:20px;margin:0;min-width:0}.expanded{display:grid;grid-template-columns:minmax(120px,40%) minmax(0,1fr);gap:16px;align-items:start}.expanded h2{font-size:25px;margin:5px 0;overflow-wrap:anywhere}.expanded .artist{font-size:16px;color:var(--cr-muted);overflow-wrap:anywhere}.expanded .controls{display:flex;flex-wrap:wrap;gap:12px;margin:10px 0;align-items:center}.expanded .art{border:1px solid var(--cr-line)}.expanded .controls button.icon{width:32px;height:32px;flex-basis:32px}.expanded .controls svg{width:20px;height:20px}.expanded .volume{margin:8px 0}.expanded .progress{margin-top:14px}.row{display:flex;align-items:center;gap:10px;min-width:0}.row>.grow{flex:1;min-width:0}.row+.row{margin-top:8px}.preset-member{flex-wrap:wrap}.preset-member>.grow{flex:2 1 180px;min-width:min(100%,140px);overflow-wrap:anywhere}.preset-member>input[type=number],.preset-member>select{flex:1 1 110px;width:auto;min-width:0}.preset-member>label{margin:6px 0}.lyric-content{font-size:17px;line-height:1.8;white-space:pre-wrap;overflow-wrap:anywhere;max-height:55vh;overflow:auto}.full-lyrics{display:grid;grid-template-columns:minmax(100px,1fr) 1.4fr;gap:20px;align-items:start}.full-lyrics .art{max-width:480px}
.mixer{display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:10px;align-items:stretch}.channel{text-align:center;display:flex;align-items:center;flex-direction:column;gap:9px;padding:11px 7px;border:1px solid var(--cr-line);border-radius:21px;background:var(--cr-surface);min-width:0;box-shadow:0 0 9px color-mix(in srgb,var(--cr-accent) calc(8% + var(--vol)*24%),transparent)}.channel strong{font-size:13px;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.channel>svg{width:23px;height:23px;color:var(--cr-secondary)}.pct{font-size:22px;font-weight:650;line-height:1.1;font-variant-numeric:tabular-nums}.fader-wrap{height:162px;display:flex;position:relative;align-items:center;justify-content:center;gap:5px}.fader-wrap input{appearance:auto;writing-mode:vertical-lr;direction:rtl;height:162px;width:32px;touch-action:none}.scale{height:100%;display:flex;flex-direction:column;justify-content:space-between;font-size:10px;color:var(--cr-muted);text-align:right}.channel .controls{display:flex;gap:13px;justify-content:center}.channel small{font-size:11px;color:var(--cr-muted)}
details{border:1px solid var(--cr-line);border-radius:15px;background:var(--cr-surface);margin:10px 0;overflow:visible}summary{cursor:pointer;font-weight:650;padding:12px;list-style-position:inside}details>.body{padding:14px 14px 14px 20px;border-top:1px solid var(--cr-line)}label.field{display:grid;gap:4px;margin:10px 0;min-width:0;font-size:13px;font-weight:550}.fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:0 12px}.check{display:flex;align-items:center;gap:8px;margin:9px 0;font-size:14px}.items{max-height:420px;overflow:auto;padding:4px 5px}.items details{margin:6px 0;background:var(--cr-nested)}.items details summary{font-weight:500;overflow-wrap:anywhere}.backup-row{display:flex;gap:8px;align-items:center;justify-content:space-between;margin:8px 0}.save{position:sticky;bottom:0;z-index:6;display:flex;gap:10px;background:var(--cr-bg);padding:9px 0;align-items:center;flex-wrap:wrap}.history-table{width:100%;border-collapse:collapse;table-layout:fixed}.history-table th,.history-table td{text-align:left;vertical-align:top;border-bottom:1px solid var(--cr-line);padding:10px 7px;font-size:14px;overflow-wrap:anywhere}.history-table th{font-size:12px;color:var(--cr-muted)}.history-table td:first-child{font-weight:600}.actions{display:flex;gap:7px;flex-wrap:wrap}.history-table td small{display:block;font-size:11px;color:var(--cr-muted);font-weight:400}.credit{display:flex;align-items:flex-start;gap:10px;border-bottom:1px solid var(--cr-line);padding:12px 0}.credit a{color:var(--cr-text);font-weight:650;text-decoration:underline}.credit p{margin:2px 0;color:var(--cr-muted);font-size:13px}
@container(max-width:700px){.grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,275px),1fr))}.grid.comfortable{grid-template-columns:1fr}.player{grid-template-columns:92px minmax(0,1fr)}.player.focused{grid-template-columns:minmax(100px,180px) minmax(0,1fr)}}
@container(max-width:420px){.preset-member>.grow{flex-basis:100%}header{gap:8px}.logo{width:48px;height:48px}.heading h1{font-size:23px}.tagline{font-size:11px}.version{font-size:10px}.player,.player.compact{grid-template-columns:92px minmax(0,1fr);gap:8px;padding:10px}.player.bubble{grid-template-columns:76px minmax(0,1fr);border-radius:24px;padding:10px}.player.focused{grid-template-columns:92px minmax(0,1fr);gap:8px}.player .controls{gap:12px}.volume{gap:7px}.volume button.icon{width:32px;height:32px;flex-basis:32px}.expanded,.full-lyrics{grid-template-columns:1fr}.expanded .art,.full-lyrics .art{max-width:min(64vw,250px);margin:auto}.expanded h2{font-size:21px}.history-table th:nth-child(3),.history-table td:nth-child(3){display:none}.mixer{grid-template-columns:repeat(auto-fill,minmax(93px,1fr))}.fader-wrap{height:150px}.fader-wrap input{height:150px}.channel .controls{gap:11px}.panel{padding:10px}.toolbar{gap:6px}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;scroll-behavior:auto!important}}

/* 0.2: shared sizing and typography roles, with intentionally scrollable navigation/mixer. */
.shell{--section-gap:14px;--control-gap:10px;--signature:CrescendoSignature,cursive;min-inline-size:0}
.nav{padding:5px 3px 9px;scroll-padding-inline:5px;scrollbar-gutter:stable}
.nav button,.tabs button,.signature,.player .name,.player h3,.expanded h2,.dialog-head h2{font-family:var(--signature);font-weight:400;line-height:1.65}
.nav button,.tabs button{font-size:13px;line-height:20px}
.view-players label.field,.view-history label.field,.view-mixer label.field{font-family:var(--signature);font-weight:400;line-height:1.65}
label.field input,label.field select,.view-settings .dialog-head h2{font-family:system-ui,sans-serif}
.fields{grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:var(--control-gap);align-items:start}
.fields .field{margin:0;min-inline-size:0;max-inline-size:100%}
input,select,textarea{max-inline-size:100%;min-inline-size:0}
input[type=date]{display:block;appearance:none;-webkit-appearance:none;min-width:0;max-width:100%;width:100%;text-align:start}
input[type=date]::-webkit-date-and-time-value{min-width:0;text-align:start}
details>.body{padding:var(--section-gap) 14px var(--section-gap) 20px}
details>.body>.toolbar:first-child{margin-top:0}
details>.body>.field:first-child{margin-top:0}
details>.body>details:first-child{margin-top:0}
.row,.toolbar,.actions{min-inline-size:0;gap:var(--control-gap)}
button.selected{background:var(--cr-accent);color:var(--cr-accent-ink)}
button:not(.icon){overflow-wrap:anywhere}
.player .name{flex:1;min-width:0;overflow:visible;white-space:normal}
.player button.open{display:block;text-align:left;white-space:normal;overflow-wrap:anywhere;font-size:12px;line-height:1.65;min-width:0}
.player h3{white-space:normal;overflow-wrap:anywhere;line-height:1.6;font-size:15px}
.player .state-row{flex-wrap:wrap;gap:5px}
.player .state-row .status{font-size:10px}
.player .state-row .icon{width:28px;height:28px;flex-basis:28px;min-height:28px}
.player .volume{gap:5px}
.player .volume .icon{width:28px;height:28px;flex-basis:28px;min-height:28px}
.player .volume input{flex:1;min-width:20px}
.player .meta{min-width:0}
.player .name svg{display:none}
.player .status{flex-shrink:0}
.secondary-controls{padding-top:14px}
.controls.transport,.expanded .transport{justify-content:center;flex-wrap:nowrap;gap:10px}
.secondary.toolbar{justify-content:center;gap:12px;margin:6px 0 12px}
.echo-row{display:flex;align-items:center;gap:10px;min-width:0}
.echo-row input{flex:1}
.popup-art{position:relative;max-width:100%;margin:auto}
.popup-art>button{position:absolute;right:8px;bottom:8px;background:var(--cr-surface);z-index:2}
.art-mode{text-align:center}
.art-mode .popup-art{width:min(100%,65dvh,650px)}
.art-mode .art{max-width:none!important}
.dialog-head h2{overflow-wrap:anywhere;font-size:20px}
dialog{max-height:calc(100dvh - max(28px,env(safe-area-inset-top) + env(safe-area-inset-bottom) + 16px));margin:auto;padding:16px}
.message,.dialog-message{position:relative;height:0;z-index:30}
.toast{position:fixed;bottom:max(22px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);max-width:min(90vw,560px);padding:10px 16px;background:var(--cr-surface);border:1px solid var(--cr-line);border-radius:18px;box-shadow:0 4px 20px #0004;overflow-wrap:anywhere}
.selected-player{padding:12px;background:var(--cr-nested);border:1px solid var(--cr-line);border-radius:15px;margin:10px 0}
.selected-name{font-weight:650;overflow-wrap:anywhere}
.participation{display:flex;gap:8px 16px;flex-wrap:wrap}
.participation .check{margin:4px 0}
.selected-player details{margin:8px 0 0}
.enrollment .check{padding:8px 4px;border-bottom:1px solid var(--cr-line)}
.arrange-row{padding:8px;border-bottom:1px solid var(--cr-line);cursor:grab}
.appearance-sample{margin:12px 0;max-width:460px}.appearance-preview{display:grid;grid-template-columns:42px minmax(0,1fr);gap:10px;padding:10px;border:2px solid var(--cr-accent);border-radius:16px;background:var(--cr-grad);margin:12px 0;box-shadow:0 0 10px #ff914d44}
.preview-art{aspect-ratio:1;display:grid;place-items:center;border-radius:10px;background:#b07155;color:white}
.appearance-preview.gradient{background:linear-gradient(125deg,var(--cr-surface),#897d9c);border-color:#a491bb}
.appearance-preview.artwork,.appearance-preview.blur{background:linear-gradient(125deg,var(--cr-surface),#aa8093,#dba97f);border-color:#c598ad}
.appearance-preview.blur{background:linear-gradient(125deg,var(--cr-surface),#b995ab)}
.preview-track{height:5px;border-radius:4px;background:var(--cr-accent);width:60%;margin-top:8px}
.mixer-toolbar{display:flex;align-items:center;gap:10px;margin:12px 0}
.mixer-toolbar select{flex:1}
.mixer{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(92px,1fr);grid-template-columns:none;gap:8px;overflow-x:auto;padding:6px 2px 12px;scroll-snap-type:x proximity;scrollbar-width:thin}
.channel{scroll-snap-align:start;padding:8px 3px;gap:6px;border-radius:14px;min-width:0}
.channel-name{border:none;background:transparent;padding:0 1px;white-space:normal;overflow-wrap:anywhere;font-size:12px;line-height:1.65!important;min-height:54px;display:flex;align-items:center;width:100%;flex:none}
.channel>svg{width:20px;height:20px}.channel .pct{font-size:18px}
.channel-actions{display:flex;justify-content:center;gap:4px;min-height:30px}
.channel-actions .icon,.channel-mute .icon{width:27px;height:27px;min-height:27px;flex-basis:27px}
.channel-actions svg,.channel-mute svg{width:15px;height:15px}
.channel-mute{min-height:28px}
.volume-state{min-height:26px;overflow-wrap:anywhere;line-height:1.2}
.fader-wrap{height:174px;gap:3px;width:100%;justify-content:center}
.scale{font-size:9px;min-width:15px;padding:8px 0}
.console-fader{display:flex;position:relative;align-items:center;gap:3px;min-width:0}
.console-fader.vertical{height:174px;width:43px;flex:0 0 43px}
.console-fader.horizontal{height:50px;flex-direction:column;gap:0;margin:6px 0}
.fader-track{position:relative;display:flex;align-items:center;justify-content:center;min-width:0}
.vertical .fader-track{height:174px;width:26px;flex:none}
.horizontal .fader-track{height:30px;width:100%}
.fader-track input{appearance:none;-webkit-appearance:none;background:transparent;position:relative;z-index:1;touch-action:none;outline-offset:2px}
.vertical .fader-track input{writing-mode:vertical-lr;direction:rtl;height:100%;width:26px}
.horizontal .fader-track input{width:100%;height:30px}
.fader-track:before{content:"";position:absolute;border-radius:6px;background:var(--cr-nested);border:1px solid var(--cr-line)}
.vertical .fader-track:before{width:6px;top:8px;bottom:8px;background:linear-gradient(to top,var(--cr-accent) var(--level),var(--cr-nested) var(--level))}
.horizontal .fader-track:before{height:6px;left:8px;right:8px;background:linear-gradient(to right,var(--cr-accent) var(--level),var(--cr-nested) var(--level))}
.unknown .fader-track:before{background:var(--cr-nested)}
.ticks{flex:none;opacity:.8}
.vertical .ticks{height:158px;width:6px;background:repeating-linear-gradient(to bottom,var(--cr-muted) 0 1px,transparent 1px 15.8px);position:relative}
.vertical .ticks:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(to bottom,var(--cr-muted) 0 2px,transparent 2px 31.6px);width:8px}
.horizontal .ticks{height:6px;width:100%;background:repeating-linear-gradient(to right,var(--cr-muted) 0 1px,transparent 1px 5%);position:relative}
.horizontal .ticks:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(to right,var(--cr-muted) 0 2px,transparent 2px 20%);height:8px}
.console-fader input::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;border:1px solid #777;border-radius:4px;background:linear-gradient(to bottom,#b1aeb0,#474449 45%,#f5dcc7 46%,#f5dcc7 53%,#474449 54%,#a4a0a3);width:26px;height:22px;box-shadow:0 2px 4px #0005;cursor:grab}
.console-fader input::-moz-range-thumb{border:1px solid #777;border-radius:4px;background:linear-gradient(to bottom,#b1aeb0,#474449 45%,#f5dcc7 46%,#f5dcc7 53%,#474449 54%,#a4a0a3);width:24px;height:20px;box-shadow:0 2px 4px #0005}
.horizontal input::-webkit-slider-thumb{background:linear-gradient(to right,#b1aeb0,#474449 45%,#f5dcc7 46%,#f5dcc7 53%,#474449 54%,#a4a0a3);height:28px;width:21px}
.unknown input::-webkit-slider-thumb{opacity:.35}
.unknown-slider{opacity:.5}
.history-tools{display:flex;align-items:flex-start;gap:10px}
.history-tools details{flex:1;min-width:0;margin:0}
.history-tools>button{margin-top:6px}
.history-fields{grid-template-columns:repeat(2,minmax(0,1fr))}
.history-fields .wide{grid-column:1/-1}
.history-record{display:flex;gap:12px;align-items:center;padding:12px 8px;border-bottom:1px solid var(--cr-line);min-width:0}
.history-record .art{width:62px;flex:0 0 62px;border-radius:10px}
.history-record .grow{flex:1;min-width:0;overflow-wrap:anywhere}
.history-record .signature{font-size:14px;line-height:1.5}
.history-meta{font-size:12px;color:var(--cr-muted)}
.history-date{font-size:14px;color:var(--cr-muted);margin:20px 0 4px}
.record-actions{position:relative;align-self:flex-start}
.record-menu{position:absolute;right:0;top:38px;background:var(--cr-surface);border:1px solid var(--cr-line);border-radius:12px;box-shadow:0 3px 10px #0003;z-index:3;padding:8px;display:grid;gap:6px}
@container(max-width:550px){.mixer{grid-auto-columns:max(66px,calc((100% - 24px)/5));gap:6px}.channel-name{font-size:11px;min-height:60px}.channel-actions{gap:3px}.channel-actions .icon{width:25px;height:25px;min-height:25px;flex-basis:25px}.history-fields{grid-template-columns:repeat(2,minmax(0,1fr))}.history-record{gap:8px}.history-record .art{width:54px;flex-basis:54px}.nav button{padding-inline:12px}.expanded{grid-template-columns:1fr}.expanded .popup-art{width:min(60vw,240px)}.player .volume{gap:3px}.player .volume .icon{width:25px;height:25px;min-height:25px;flex-basis:25px}}
@container(max-width:340px){.history-fields{grid-template-columns:1fr}.history-fields .wide{grid-column:auto}.player{grid-template-columns:70px minmax(0,1fr)}.player .volume .icon{width:24px;height:24px;min-height:24px;flex-basis:24px}.nav button{padding-inline:10px}}

/* Explicit native select colors/appearance prevent white-on-white iOS controls. */
.shell{color-scheme:light;--signature:CrescendoSignature,system-ui,sans-serif}
.shell.dark{color-scheme:dark}
select{appearance:none;-webkit-appearance:none;background-color:var(--cr-surface);color:var(--cr-text);padding-right:30px;background-image:linear-gradient(45deg,transparent 50%,var(--cr-text) 50%),linear-gradient(135deg,var(--cr-text) 50%,transparent 50%);background-position:calc(100% - 15px) 50%,calc(100% - 10px) 50%;background-size:5px 5px;background-repeat:no-repeat}
.heading h1{font-family:var(--signature);line-height:1.7}
.nav button,.tabs button{font-size:12px}
.mixer{grid-template-rows:20px auto 24px 174px 30px 28px minmax(26px,auto)}
.channel{display:grid;grid-row:span 7;grid-template-rows:subgrid;justify-items:center;align-items:center;gap:6px}
.channel-name{min-height:64px;align-self:stretch}
@container(max-width:550px){.nav{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;overflow:visible;padding:4px 0 8px}.nav button{font-size:10px;padding:4px 2px;flex-direction:column;gap:1px;line-height:18px;min-height:42px;white-space:nowrap}.nav svg{width:16px;height:16px}.channel-name{font-size:10px;line-height:1.8!important;min-height:66px}.heading h1{font-size:24px}.history-tools details{min-width:0}.history-fields{gap:8px}}

/* 0.3 shared control, typography and dialog roles */
button.icon,button.icon.primary,button.icon.selected,.player .controls button.icon.primary,.popup-art>button{background:transparent;border-color:transparent;color:inherit;box-shadow:none}
button.icon.selected,button.icon.primary,.player .controls button.icon.primary{color:var(--cr-accent);font-weight:normal}
button.icon:focus-visible{outline:2px solid var(--cr-secondary);outline-offset:1px}
button.selected:not(.icon),.nav .sel,.tabs .sel{color:var(--cr-text);background:var(--cr-surface);border:1px solid var(--cr-line);box-shadow:0 0 8px 2px #ff914d85;transition:none}
.tabs{padding:9px 7px;gap:9px}.tabs button{background:var(--cr-surface)}.visibility{margin-bottom:0}
.pct,.master-pct,.volume .pct{font-family:var(--signature);font-weight:400;line-height:1.75}
.master-pct{font-size:20px}.volume .pct{font-size:11px;min-width:31px}
.player .volume{gap:3px}.player .volume input{flex:1;min-width:26px}.player .volume .icon{width:26px;height:30px;min-height:30px;flex-basis:26px}
.player .volume svg{width:17px;height:17px}
.expanded{grid-template-columns:1fr;gap:10px}.expanded .popup-art{width:min(100%,315px);max-width:100%}
.popup-art{display:grid;grid-template-columns:34px minmax(0,1fr) 34px;align-items:end;gap:3px}
.popup-art .art{grid-column:2;width:100%;max-width:none!important;margin:0}.popup-art>button{grid-column:3;position:static;align-self:end}
.art-mode .popup-art{width:min(100%,calc(65dvh + 74px),724px)}
.expanded .controls.transport{flex-wrap:nowrap;justify-content:center;gap:clamp(2px,1vw,12px)}.expanded .controls.transport .icon{width:32px;height:38px;min-height:38px;flex:0 1 36px}
.expanded .artist.signature{font-size:16px;font-weight:400;line-height:1.8}
dialog{position:fixed;inset:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));max-width:calc(100% - 16px);max-height:calc(100dvh - max(8px,env(safe-area-inset-top)) - max(8px,env(safe-area-inset-bottom)));margin:auto}
.dialog-head{position:sticky;top:-16px;padding:8px 0;background:var(--cr-bg);z-index:4}
.mixer{grid-template-rows:30px auto minmax(26px,auto) 174px 30px}
.channel{grid-row:span 5;gap:3px;padding-bottom:5px}.channel-top{display:flex;align-items:center;justify-content:space-between;width:100%;gap:2px}.channel-top>svg{width:19px;height:19px;color:var(--cr-secondary)}
.channel-name{min-height:43px}.channel-actions{width:100%;justify-content:space-between}.volume-state:empty{display:none}
.record-menu{min-width:max-content;white-space:nowrap}.record-menu button{white-space:nowrap;overflow-wrap:normal}
.player.gradient{background:linear-gradient(135deg,color-mix(in srgb,var(--card-palette,var(--cr-accent)) 43%,var(--cr-surface)),color-mix(in srgb,var(--card-palette2,var(--cr-accent)) 55%,var(--cr-surface)))}
.player.gradient .art{box-shadow:0 3px 9px #0006,0 0 3px #fff7}.player.blur .backdrop img{filter:blur(5px)}
.unit-field{display:flex;align-items:center;gap:6px}.unit-field input{max-width:110px}.appearance-sample{max-width:440px;margin-bottom:14px}
@container(max-width:420px){.player,.player.compact{grid-template-columns:72px minmax(0,1fr);gap:6px;padding:9px}.player .volume .icon{width:25px;flex-basis:25px}.channel-name{min-height:45px}.nav{padding:7px 4px 10px}.expanded .controls.transport{gap:3px}}
@container(max-width:340px){.player,.player.compact{grid-template-columns:60px minmax(0,1fr);gap:5px;padding:8px}.player .volume{gap:2px}.player .volume .icon{width:23px;flex-basis:23px}.player .volume input{min-width:24px}.player .volume .pct{min-width:29px}}
details[data-section^="system-"] summary button{float:right;font-size:12px;padding:2px 12px;min-height:26px}
details[data-section^="system-"] summary{min-height:49px}
 .channel-volume{align-self:start;text-align:center;min-width:0;max-width:100%;line-height:1.1}.channel-volume .volume-state{font-family:system-ui,sans-serif;font-size:10px;overflow-wrap:anywhere;display:block}

/* 0.4 shared presentation and viewport-owned settings footer. */
.player-filters{display:grid;grid-template-columns:auto minmax(0,1fr) minmax(0,1fr) auto;align-items:center;gap:8px;margin:8px 0 14px;padding:5px 2px}
.player-filters .sel{border:1px solid var(--cr-line);background:var(--cr-surface);box-shadow:0 0 8px 2px #ff914d85}
.player-filters button{white-space:nowrap;font-size:13px}.player-filters select{font-size:13px}
.player .artist{font-family:var(--signature);font-weight:400;line-height:1.7}
.player:not(.expanded-player).balanced{grid-template-columns:clamp(76px,24%,112px) minmax(0,1fr)}
.player:not(.expanded-player).bubble{grid-template-columns:clamp(62px,20%,86px) minmax(0,1fr);border-radius:32px}
.player:not(.expanded-player).compact{grid-template-columns:clamp(50px,17%,72px) minmax(0,1fr);border-radius:17px}
.player:not(.expanded-player).density-comfortable{padding:18px;gap:13px}
.player:not(.expanded-player).density-adaptive{padding:12px;gap:9px}
.player:not(.expanded-player).density-dense{padding:7px;gap:5px}
.player:not(.expanded-player) .state-row{gap:2px;flex-wrap:nowrap;min-width:0}
.player:not(.expanded-player) .name{flex:1;min-width:0}
.player:not(.expanded-player) .state-row .icon{width:25px;min-height:30px;height:30px;flex:0 0 25px}
.player:not(.expanded-player) .state-row .status{font-size:10px}
.player.gradient{background:linear-gradient(135deg,color-mix(in srgb,var(--card-palette,var(--cr-accent)) 78%,var(--cr-surface)),color-mix(in srgb,var(--card-palette2,var(--cr-accent)) 78%,var(--cr-surface)))}
.player.gradient,.player.blur{color:var(--art-foreground,var(--cr-text))}
.player.gradient .artist,.player.gradient .status,.player.gradient .muted,.player.blur .artist,.player.blur .status,.player.blur .muted{color:inherit}
.player.blur .backdrop img{filter:blur(1.5px);transform:scale(1.02)}
.player.blur .backdrop:after{background:color-mix(in srgb,var(--cr-surface) 42%,transparent)}
.player.expanded-player{display:block;padding:14px;max-width:100%;margin:0;grid-template-columns:none}
.player.expanded-player .expanded{display:block;text-align:center}
.player.expanded-player .popup-art{margin:0 auto}
.player.expanded-player .backdrop img{object-fit:cover;object-position:center}
.player.expanded-player .dialog-head{position:relative;top:auto;background:transparent}
.player.expanded-player .controls.transport{display:flex;gap:clamp(2px,.6vw,7px);justify-content:center;flex-wrap:nowrap}
.player.expanded-player .transport .icon{width:32px;min-width:25px;flex:0 1 36px;height:38px}
.player.expanded-player .transport svg{width:19px;height:19px}
.focus-wrap{padding:0;background:transparent;border:0;max-width:720px;margin:12px auto 18px}
.focus-wrap .player.focused{display:block}.focused .echo-field{display:none}
@container(min-width:720px){.focused .echo-field{display:grid}}
.record-menu{padding:0;border:0;background:transparent;box-shadow:none;min-width:max-content;right:0;top:32px}
.record-menu button{background:var(--cr-surface);white-space:nowrap;min-width:78px}
.command-spinner{width:18px;height:18px;display:inline-block;border:2px solid color-mix(in srgb,var(--cr-accent) 25%,transparent);border-top-color:var(--cr-accent);border-radius:50%;animation:command-spin .8s linear infinite}
button[data-pending]{opacity:1;cursor:progress}
@keyframes command-spin{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){.command-spinner{animation-duration:2s}}
.view-settings{display:flex;flex-direction:column;overflow:hidden;min-height:0}
.view-settings>header,.view-settings>.nav,.view-settings>.save{flex:none}
.settings-scroll{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:0 3px 12px;scrollbar-width:thin}
.save{position:static;padding:9px 0 max(8px,env(safe-area-inset-bottom));border-top:1px solid var(--cr-line);background:var(--cr-bg)}
.save.dirty .muted{color:var(--cr-accent);font-weight:650}
.category-picker{min-width:0}.category-items{max-height:180px;overflow:auto}.category-items [hidden]{display:none}
.category-library .row{flex-wrap:wrap}.category-library .grow{min-width:100px}
.external-shell{background:transparent;padding:0;pointer-events:none}
.external-shell dialog{pointer-events:auto}.external-shell .dialog-message{pointer-events:auto}
@container(max-width:550px){.player-filters{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px}.player-filters button{min-width:0}.player:not(.expanded-player).density-comfortable{padding:13px;gap:9px}.player:not(.expanded-player).density-adaptive{padding:9px;gap:6px}.player:not(.expanded-player).density-dense{padding:6px;gap:4px}.player.expanded-player{padding:9px}.player.expanded-player .transport .icon{width:28px;flex-basis:28px}.player.expanded-player .transport{gap:2px}}

.player.gradient .backdrop:after{display:none}
dialog.player-dialog{padding:0;background:transparent;border:0;box-shadow:none}
dialog.player-dialog .expanded-player{min-height:100%;overflow:hidden}
dialog.player-dialog .dialog-message{position:sticky;top:8px;z-index:10;height:0}
.player.expanded-player .dialog-head h2{font-size:20px;margin:0}
.player.gradient .name,.player.gradient .open,.player.gradient .secondary-controls,.player.gradient .artist{color:inherit}

/* Crescendo desktop exception: bounded components, not stretched tracks.
   Dialog is its own query container, so a narrow popup uses mobile proportions. */
dialog{container-type:inline-size}
:host,.shell,.settings-scroll,dialog{min-block-size:0}
.shell{overscroll-behavior-y:contain}
.players-layout{min-width:0}
.focus-wrap{display:grid;gap:14px;max-width:none;margin:0 0 14px;width:100%;align-items:start}
.focus-wrap>.player{width:100%;max-width:100%;min-width:0}
.desktop-cols-2{--card-max:350px;--card-min:310px;--cols:2}
.desktop-cols-3{--card-max:350px;--card-min:310px;--cols:3}
.desktop-cols-4{--card-max:292px;--card-min:265px;--cols:4}
.desktop-cols-5{--card-max:216px;--card-min:182px;--cols:5}
.desktop-cols-6{--card-max:180px;--card-min:155px;--cols:6}
@container(min-width:760px){
 .grid[class*="desktop-cols-"]{width:100%;max-width:calc(var(--cols)*var(--card-max) + (var(--cols) - 1)*13px);grid-template-columns:repeat(auto-fill,minmax(min(100%,var(--card-min)),min(100%,var(--card-max))));justify-content:start;align-items:start}
 .grid[class*="desktop-cols-"],.grid.dense[class*="desktop-cols-"],.grid.comfortable[class*="desktop-cols-"]{gap:13px}
 .players-layout.has-focus{display:flex;align-items:flex-start;gap:16px}
 .players-layout.has-focus>.grid{flex:1 1 0;min-width:0}
 .focus-wrap{flex:0 0 clamp(350px,37cqi,480px);width:clamp(350px,37cqi,480px);margin:0;grid-template-columns:minmax(0,1fr)}
 .focus-wrap .expanded .popup-art{width:min(100%,300px)}
 .focus-wrap.focus-count-2{grid-template-columns:minmax(0,1fr)}
 .desktop-cols-4 .player:not(.expanded-player){grid-template-columns:64px minmax(0,1fr)!important;gap:6px}
 .desktop-cols-4 .player .volume{gap:3px}
 .desktop-cols-4 .player .volume .icon{width:24px;min-height:24px;flex-basis:24px}
 .desktop-cols-5 .player:not(.expanded-player),.desktop-cols-6 .player:not(.expanded-player){display:grid;grid-template-columns:minmax(0,1fr)!important;align-content:start;align-items:start;text-align:center}
 .desktop-cols-5 .player>.art,.desktop-cols-6 .player>.art{width:100%;max-width:150px;margin:0 auto}
 .desktop-cols-6 .player>.art{max-width:116px}
 .desktop-cols-5 .player .state-row,.desktop-cols-6 .player .state-row{flex-wrap:wrap;justify-content:center;gap:2px}
 .desktop-cols-5 .player .name,.desktop-cols-6 .player .name{flex-basis:100%;justify-content:center}
 .desktop-cols-5 .player .volume,.desktop-cols-6 .player .volume{justify-content:center;gap:6px}
 .desktop-cols-5 .player .volume input,.desktop-cols-6 .player .volume input{display:none}
 .desktop-cols-5 .player .volume .pct,.desktop-cols-6 .player .volume .pct{display:none}
 .desktop-cols-6 .player h3{font-size:13px}
 .desktop-cols-6 .player .artist{font-size:12px}
 .desktop-cols-5 .player .group-tag,.desktop-cols-6 .player .group-tag{white-space:normal}
 
}
.appearance-sample[class*="desktop-cols-"]{max-width:min(100%,var(--card-max))}
.appearance-sample.desktop-cols-4 .player:not(.expanded-player){grid-template-columns:64px minmax(0,1fr)!important;gap:6px}
.appearance-sample.desktop-cols-5 .player:not(.expanded-player),.appearance-sample.desktop-cols-6 .player:not(.expanded-player){grid-template-columns:minmax(0,1fr)!important;text-align:center;align-items:start}
.appearance-sample.desktop-cols-5 .player>.art,.appearance-sample.desktop-cols-6 .player>.art{max-width:116px;margin:auto}
.appearance-sample.desktop-cols-5 .player .state-row,.appearance-sample.desktop-cols-6 .player .state-row{flex-wrap:wrap;justify-content:center}
.appearance-sample.desktop-cols-5 .player .name,.appearance-sample.desktop-cols-6 .player .name{flex-basis:100%}
.appearance-sample.desktop-cols-5 .player .volume input,.appearance-sample.desktop-cols-6 .player .volume input,.appearance-sample.desktop-cols-5 .player .pct,.appearance-sample.desktop-cols-6 .player .pct{display:none}
@container(min-width:1260px){
 .focus-wrap.focus-count-2{flex-basis:min(68cqi,960px);width:min(68cqi,960px);grid-template-columns:repeat(2,minmax(0,1fr))}
}
@container(min-width:760px){
 .mixer{--channel-width:130px;--mixer-gap:8px;grid-auto-flow:row;grid-template-columns:repeat(auto-fill,var(--channel-width));grid-auto-columns:var(--channel-width);grid-template-rows:none;grid-auto-rows:auto;align-items:stretch;justify-content:start;gap:var(--mixer-gap);overflow:visible;scroll-snap-type:none;padding-inline:2px}
 .channel{grid-row:auto;grid-template-rows:30px minmax(58px,auto) 42px 174px 30px;display:grid;gap:3px;min-width:0;max-width:130px}
 .channel-name{min-height:58px}
 .master{width:min(100%,682px);max-width:682px;margin-inline:0}
}
.console-fader.unknown .fader-track:before{background:var(--cr-nested)}
.console-fader.unknown input::-webkit-slider-thumb{opacity:0}
.console-fader.unknown input::-moz-range-thumb{opacity:0}
.unknown-slider{opacity:.5}.unknown-slider:not(:active)::-webkit-slider-thumb{opacity:0}.unknown-slider:not(:active)::-moz-range-thumb{opacity:0}.console-fader.unknown:active input::-webkit-slider-thumb{opacity:1}.console-fader.unknown:active input::-moz-range-thumb{opacity:1}
.save.dirty [data-action="save"]{background:var(--cr-accent);color:var(--cr-accent-ink);opacity:1}

/* 0.5 shared mobile viewport, filter and group control rules. */
:host{position:relative;--nav-top:0px;--nav-bottom:0px}
:host(.ha-embedded) .shell{padding-top:calc(10px + var(--nav-top));padding-bottom:calc(10px + var(--nav-bottom))}
.shell:not(.external-shell){padding-top:calc(12px + var(--nav-top));padding-bottom:calc(12px + var(--nav-bottom))}
.view-settings{padding-bottom:0!important}
.view-settings>.save{margin-bottom:var(--nav-bottom);padding-bottom:8px}
dialog{max-height:calc(var(--available-viewport,100dvh) - 16px)}
.navigation-mount{position:absolute;inset:0;z-index:5;pointer-events:none}
.hosted-navigation{position:absolute;inset-inline:0;pointer-events:none}
.hosted-navigation.top{top:0}.hosted-navigation.bottom{bottom:0}
.hosted-navigation>*{pointer-events:auto}
.nav{position:relative;z-index:7}
[data-nav-preview]{min-width:0;max-width:100%;overflow:hidden}
[data-nav-status]{font-size:13px;color:var(--cr-muted);overflow-wrap:anywhere}
textarea[data-nav-field]{resize:vertical;width:100%;min-height:100px;font:13px/1.5 monospace;box-sizing:border-box;color:var(--cr-text);background:var(--cr-surface);border:1px solid var(--cr-line);border-radius:10px;padding:8px}
.confirm-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.confirm-actions button{width:100%;white-space:normal;justify-content:center;padding:4px 15px;min-height:0;line-height:20px}
.volume-detail{display:flex;align-items:center;gap:4px}.volume-detail .icon{flex:none}
.channel-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0;align-items:center;justify-items:center}
.channel-actions .icon{width:100%;max-width:30px;min-width:0;min-height:30px;height:30px;flex-basis:auto;padding:0}
.channel-actions .icon svg{width:15px;height:15px}
.channel-top>.icon{width:26px;height:26px;min-height:26px;flex-basis:26px;padding:0}
.focused-name{border:0;background:none;font:inherit;color:inherit;text-align:left;white-space:normal;padding:0;min-width:0;max-width:100%;text-wrap:balance}
.art[data-art-open]{cursor:pointer}.art[data-art-open]:focus-visible{outline:2px solid var(--cr-accent);outline-offset:2px}
.category-library .record-actions{position:relative}
.category-library .record-menu{z-index:15}
[hidden]{display:none!important}
@container(max-width:550px){
.player-filters{grid-template-columns:repeat(2,minmax(0,1fr))}
.player-filters>[data-action=visibility]{grid-column:1;grid-row:1}.player-filters>[data-action=mixer-popup]{grid-column:2;grid-row:1}
.player-filters>[data-filter=category]{grid-column:1;grid-row:2}.player-filters>[data-filter=speaker-group]{grid-column:2;grid-row:2}
.player-filters>button,.player-filters>select{height:36px;min-height:36px;width:100%;justify-content:center}
.channel-actions .icon{width:100%;min-width:0;max-width:25px;height:30px;min-height:30px;flex-basis:auto;padding:0}
.confirm-actions{grid-template-columns:1fr}
}

/* 0.5.1: shared wrapping geometry, stable compact media slots, modal viewport. */
.fields{align-items:end}
.fields>.field{align-self:end}
.player-filters>*{min-width:0;max-width:100%}
.player-filters select{width:100%;text-overflow:ellipsis}
.desktop-cols-2,.desktop-cols-3{--card-max:465.5px}
.desktop-cols-4{--card-max:388.36px}
.desktop-cols-5{--card-max:287.28px}
.desktop-cols-6{--card-max:239.4px}
.grid[class*="desktop-cols-"]{display:flex;flex-wrap:wrap;justify-content:center;align-items:stretch;width:100%;max-width:none;margin-inline:auto;gap:13px}
.grid>.player{flex:0 0 min(100%,max(275px,calc((100% - 13px)/2)));min-width:0}
@container(min-width:760px){
 .grid[class*="desktop-cols-"]{max-width:calc(var(--cols)*var(--card-max) + (var(--cols) - 1)*13px);justify-content:center}
 .grid>.player{flex-basis:min(100%,var(--card-max),max(var(--card-min),calc((100% - (var(--cols) - 1)*13px)/var(--cols))))}
 .players-layout.has-focus>.grid{flex:1 1 0;min-width:0;max-width:none}
 .players-layout.has-focus>.grid>.player{flex-basis:min(100%,max(var(--card-min),calc((100% - (var(--cols) - 1)*13px)/var(--cols))));max-width:none}
 .desktop-cols-5 .player:not(.expanded-player),.desktop-cols-6 .player:not(.expanded-player){--vertical-card:1;align-content:start}
 .desktop-cols-5 .player>.art,.desktop-cols-6 .player>.art{width:min(100%,116px);height:116px;max-width:100%}
 .desktop-cols-5 .player .state-row,.desktop-cols-6 .player .state-row{flex-wrap:nowrap}
 .desktop-cols-5 .player .name,.desktop-cols-6 .player .name{flex-basis:auto;justify-content:flex-start}
 .desktop-cols-5 .player .volume input,.desktop-cols-6 .player .volume input{display:block}
 .desktop-cols-5 .player .volume .pct,.desktop-cols-6 .player .volume .pct{display:inline-block}
 .desktop-cols-5 .player .volume,.desktop-cols-6 .player .volume{display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:32px 32px;gap:2px}
}
@container(max-width:550px){.grid>.player{flex-basis:100%}}
.appearance-sample.desktop-cols-5 .player .volume input,.appearance-sample.desktop-cols-6 .player .volume input{display:block}
.appearance-sample.desktop-cols-5 .player .pct,.appearance-sample.desktop-cols-6 .player .pct{display:inline-block}
.appearance-sample.desktop-cols-5 .player .volume,.appearance-sample.desktop-cols-6 .player .volume{display:grid;grid-template-rows:32px 32px;gap:2px}
.player:not(.expanded-player){align-items:center}
.player:not(.expanded-player) .meta{display:grid;grid-template-rows:30px 28px 26px 24px auto;gap:0;align-content:center;min-width:0}
.player:not(.expanded-player) .state-row{display:flex;flex-wrap:nowrap;gap:2px;min-width:0;align-items:center}
.player:not(.expanded-player) .name{flex:1 1 0;min-width:0;overflow:hidden}
.player:not(.expanded-player) .name .open{min-width:0;flex:1 1 0;max-width:100%;padding:0;text-align:left;justify-content:flex-start}
.card-header-actions{display:flex;align-items:center;flex:none;margin-left:auto;gap:2px}
.card-status{display:flex;align-items:center;min-width:0;overflow:hidden;gap:4px;white-space:nowrap}
.card-status .group-tag{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.card-status .icon{height:25px;min-height:25px;width:25px;flex:0 0 25px}
.player:not(.expanded-player) h3,.player:not(.expanded-player) .artist{margin:0;min-width:0;line-height:24px;height:24px;overflow:hidden}
.marquee{display:block;max-width:100%;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;touch-action:pan-y}
.marquee>span{display:inline-block;white-space:nowrap}
.marquee.overflowing>span{animation:metadata-scroll var(--marquee-duration,7s) ease-in-out infinite}
@keyframes metadata-scroll{0%,25%{transform:translateX(0)}70%,90%{transform:translateX(var(--marquee-shift))}100%{transform:translateX(0)}}
@media(prefers-reduced-motion:reduce){.marquee.overflowing>span{animation:none}.marquee{display:block;text-overflow:ellipsis}.marquee>span{display:block;overflow:hidden;text-overflow:ellipsis}}
.volume{display:flex;align-items:center;min-width:0;gap:3px}
.volume-level{display:flex;align-items:center;gap:3px;min-width:0;flex:1 1 0;height:32px;overflow:hidden}
.volume-level input{display:block!important;flex:1 1 0!important;min-width:20px;width:100%}
.volume-level .pct{display:inline-block!important;min-width:30px;flex:none}
.volume-level .volume-label{font-family:system-ui,sans-serif;font-size:11px;line-height:13px;min-width:0;white-space:normal;overflow-wrap:normal;text-align:left;flex:1 1 auto}
.volume-level .icon{flex:none}
.volume-actions{display:flex;align-items:center;justify-content:flex-end;gap:2px;flex:none;height:32px}
.player:not(.expanded-player) .volume-actions{min-width:75px}
.player:not(.expanded-player) .volume-actions .icon{width:25px;min-height:25px;height:25px;flex:0 0 25px}
.player:not(.expanded-player) .volume-level .icon{width:25px;min-height:25px;height:25px;flex:0 0 25px}
.player.expanded-player .volume{margin-block:8px}
.focused .dialog-head h2{flex:1;min-width:0;overflow:hidden}
.focused .dialog-head{justify-content:flex-end;gap:4px}
.focused .dialog-head .icon{flex:none}
@container(max-width:420px){.player:not(.expanded-player) .volume-actions{min-width:69px;gap:0}.player:not(.expanded-player) .volume-actions .icon{width:23px;flex-basis:23px}.player:not(.expanded-player) .volume-level .icon{width:22px;flex-basis:22px}}
/* Widths are bounded at both ends; wrapping centers each final row. */
.mixer{display:flex;flex-wrap:wrap;justify-content:center;align-items:stretch;gap:8px;overflow:visible;scroll-snap-type:none;padding:6px 2px 12px}
.channel{flex:0 0 130px;width:130px;max-width:130px;min-width:0;display:grid;grid-template-rows:30px 58px 44px 174px 30px;gap:4px;grid-row:auto;justify-items:center;align-items:center;padding:8px 5px}
.channel-name{min-height:0;height:58px;overflow:hidden}
.channel-top{padding-inline:4px}
.fader-wrap{position:relative;width:100%;height:174px;display:grid;place-items:center}
.fader-wrap .scale{position:absolute;inset-block:0;right:calc(50% + 24px);min-width:0;width:auto;pointer-events:none}
.fader-wrap .console-fader.vertical{width:44px;justify-content:center;gap:3px}
.channel-actions{width:100%;grid-template-columns:repeat(3,minmax(0,1fr));justify-items:center}
@container(max-width:550px){
 .mixer{gap:6px}
 .channel{flex-basis:clamp(83px,calc((100% - 18px)/4),114px);width:clamp(83px,calc((100% - 18px)/4),114px);padding-inline:3px}
 .channel-name{min-height:0;height:58px}
 .channel-top{padding-inline:2px}
}
.command-spinner{box-sizing:border-box;display:block;width:18px!important;height:18px!important;min-width:18px;min-height:18px;max-width:18px;max-height:18px;flex:0 0 18px;aspect-ratio:1;transform-origin:center center;border-radius:50%;animation:command-spin .8s linear infinite}
@media(prefers-reduced-motion:reduce){.command-spinner{animation:none;border-right-color:var(--cr-accent)}}
.genius-link,.genius-link:link,.genius-link:visited,.genius-link:hover,.genius-link:active,.genius-link:focus,.genius-link:focus-visible{font:inherit;color:inherit;text-decoration:none!important;cursor:pointer}
.genius-link:hover,.genius-link:active{color:var(--cr-accent)}
.genius-link:focus-visible{outline:2px solid var(--cr-secondary);outline-offset:3px;border-radius:2px}
.shell.modal-open,.shell.modal-open>.settings-scroll{overflow:hidden!important;overscroll-behavior:none}
dialog{position:fixed;inset:calc(var(--visible-top,0px) + max(8px,env(safe-area-inset-top))) max(8px,env(safe-area-inset-right)) calc(var(--visible-bottom,0px) + max(8px,env(safe-area-inset-bottom))) max(8px,env(safe-area-inset-left));max-height:calc(var(--available-viewport,100dvh) - max(8px,env(safe-area-inset-top)) - max(8px,env(safe-area-inset-bottom)));margin:auto;overflow-y:auto;overscroll-behavior:contain;scroll-padding:12px}
dialog.player-dialog{overflow-y:auto;scroll-padding:12px}
dialog.player-dialog .expanded-player{overflow:visible;padding-bottom:16px}
dialog .dialog-message,dialog.player-dialog .dialog-message{position:static;height:0;z-index:auto}
dialog .dialog-message .toast{position:absolute;top:8px;bottom:auto;left:50%;width:max-content;max-width:calc(100% - 24px);z-index:40;transform:translateX(-50%);overflow-wrap:anywhere}
dialog .echo-row{padding:4px 4px 6px;scroll-margin:12px}
dialog input:not([type=range]):not([type=checkbox]),dialog textarea{font-size:16px}
dialog.dialog-confirm .dialog-message{height:auto}
dialog.dialog-confirm .dialog-message .toast{position:static;transform:none;width:100%;max-width:100%;margin-bottom:8px}
`;
