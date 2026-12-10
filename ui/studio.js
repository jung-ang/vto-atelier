const garments = new Map([
  ['UNICLO_Shirts_M.garment', {name:'슈퍼논아이론셔츠 · M', cut:'noniron'}],
  ['UNICLO_Shirts_L.garment', {name:'슈퍼논아이론셔츠 · L', cut:'noniron'}],
  ['UNICLO_Shirts_XL.garment', {name:'슈퍼논아이론셔츠 · XL', cut:'noniron'}],
  ['UNICLO_Shirts_XXL.garment', {name:'슈퍼논아이론셔츠 · XXL', cut:'noniron'}],
  ['olive-contrast-polo.garment', {name:'올리브 배색 폴로', cut:'polo'}],
  ['red-colorblock-track-jacket.garment', {name:'레드 배색 트랙 재킷', cut:'track'}],
  ['burgundy-trim-polo.garment', {name:'버건디 라인 폴로', cut:'contrast-polo'}],
  ['charcoal-highneck-jacket.garment', {name:'차콜 하이넥 집업', cut:'puffer'}],
  ['plum-brown-hoodie.garment', {name:'플럼 브라운 후디', cut:'hoodie'}],
]);
for (const item of [...garments.values()]) garments.set(item.name,item);
export function presentation(presentationRaw) {
  if (!presentationRaw || presentationRaw==='선택 없음') return {name:'선택 없음',cut:'empty'};
  return garments.get(presentationRaw) || {name:presentationRaw.replace(/\.garment$/i,'').replace(/[_-]+/g,' ').trim(),cut:'unknown'};
}

export function garmentFlat(garmentFlatCut) {
  const garmentFlatLong='M48 27 32 33q-4 2-6 9L14 83l10 4 13-29-1 41q22 10 48 0l-1-41 13 29 10-4-12-41q-2-7-6-9l-16-6';
  const garmentFlatTee='M48 27 33 32 16 49l13 13 9-7-2 43q23 5 48 0l-2-43 9 7 13-13-17-17-15-5';
  let garmentFlatBody;
  if(garmentFlatCut==='pants')garmentFlatBody='<path class="cloth" d="M36 31h48l5 67-23 3-6-43-6 43-23-3z"/><path d="M36 39h48M60 39v19M40 39q0 14-6 14m46-14q0 14 6 14"/>';
  else if (garmentFlatCut==='empty') garmentFlatBody='<path class="hanger-bar" d="M34 41h52"/><g class="empty-add"><circle cx="60" cy="72" r="11"/><path d="M60 67v10m-5-5h10"/></g>';
  else if (garmentFlatCut==='hoodie') garmentFlatBody='<path class="cloth" d="M45 34 29 42 13 88l12 6 13-32-2 40h48l-2-40 13 32 12-6-16-46-16-8q3-19-15-19t-15 19Z"/><path d="M45 34q15 17 30 0M51 35q9-16 18 0M53 41v16m14-16v16M37 96h46M16 84l12 5m64 0 12-5M49 76h22l7 13H42l7-13Z"/>';
  else if (garmentFlatCut==='puffer') garmentFlatBody='<path class="cloth" d="M45 24h30l1 10 15 6 14 45q1 6-4 7l-8 2-9-26 2 30q-26 8-52 0l2-30-9 26-8-2q-5-1-4-7l14-45 15-6 1-10Z"/><path d="M60 24v77M33 48q27 6 54 0M36 61q24 6 48 0M36 74q24 6 48 0M35 87q25 7 50 0M25 54l11 3m48 0 11-3M21 68l11 3m56 0 11-3M18 81l10 3m64 0 10-3"/>';
  else if (garmentFlatCut==='track') garmentFlatBody='<path class="cloth" d="M49 25h22l4 8 17 8 15 48-12 4-13-34 1 41H37l1-41-13 34-12-4 15-48 17-8Z"/><path class="trim" d="M48 33 35 44 23 86m49-53 13 11 12 42"/><path d="M60 25v75M37 94h46M47 72l-7 11m33-11 7 11M16 84l11 4m66 0 11-4"/>';
  else if (['shirt','noniron','jacket'].includes(garmentFlatCut)) {
    const garmentFlatJacket=garmentFlatCut==='jacket';
    garmentFlatBody='<path class="cloth" d="'+garmentFlatLong+'Q60 34 48 27Z"/><path d="M48 27l-5 7 10 10 7-10 7 10 10-10-5-7M60 34v67M31 36q8 5 6 22m52-22q-8 5-6 22M16 78l10 4m68 0 10-4"/>'+
      (garmentFlatJacket?'<path d="m46 36-3 10 16 15m15-25 3 10-16 15M40 77l12-5m16 0 12 5"/>':'<path d="M65 51h11v9l-5 3-6-3zM39 96q20 7 42 0"/><path stroke-dasharray="1 7" stroke-width="2.6" d="M63 48v47"/>');
  } else {
    garmentFlatBody='<path class="cloth" d="'+garmentFlatTee+'Q60 40 48 27Z"/><path d="M46 28q14 18 28 0M19 47l13 12m56 0 13-12M39 94q20 4 42 0"/>'+
      (garmentFlatCut==='sport'?'<path d="M45 30 34 55m41-25 11 25M37 88q8-12 5-27m36 0q-3 15 5 27"/>':
        ['polo','contrast-polo'].includes(garmentFlatCut)?'<path class="collar" d="m48 28 7 15 5-6 5 6 7-15-4-3-8 8-8-8Z"/><path d="M60 38v15"/>':
        garmentFlatCut==='panel-tee'?'<path class="trim" d="M20 46 35 59m50 0 15-13"/><path d="M32 34q-1 11 6 21m50-21q1 11-6 21"/>':'<path d="M32 34q-1 11 6 21m50-21q1 11-6 21"/>');
  }
  return '<svg class="garment-flat flat-'+garmentFlatCut+'" viewBox="0 0 120 112" preserveAspectRatio="xMidYMin meet" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+garmentFlatBody+'</svg>';
}

export const studioUI = {
  id:'studio',

  viewport:{
    clearColor:'#b6ada0',
  },
  styles:String.raw`
body[data-ui=studio] {
 color-scheme:light;
 --transport-active-ink:#fff4e4; --control-focus:#d7b782; --transport-divider:#927563;
 --control-thumb:#b68a42; --control-highlight:#ead299; --control-shadow:#77531f;
 --transport-action-surface:#c7a573; --transport-action-hover:#d7b98a; --transport-action-ink:#36281e;
 --transport-active-surface:#412d24; --transport-hover-wash:rgb(255 238 210 / .075); --control-hover-wash:rgb(73 51 35 / .055);
 --surface-base:var(--collection-background); --surface-panel:var(--collection-paper); --surface-raised:var(--collection-surface);
 --surface-input:var(--collection-input); --surface-hover:var(--collection-hover); --surface-selected:var(--collection-hover);
 --text-primary:var(--collection-ink); --text-secondary:var(--collection-muted); --text-muted:var(--collection-muted);
 --line:var(--collection-line); --control-line:var(--collection-control-line);
 --accent:var(--collection-accent); --accent-fill:var(--collection-accent); --on-accent:var(--collection-on-accent);
 --success:#334923; --warning:#674014; --danger:#7c2920;
 --surface-header:var(--collection-paper); --panel-edge:var(--collection-line);
 --overlay-scrim:var(--collection-scrim); --shadow-floating:0 3px 12px #4d341c20;
 --studio-type-caption:12px; --studio-type-body:13px; --studio-type-label:14px;
 --studio-type-title:20px;



 --control-height:32px; --text-xs:12px; --text-sm:13px;
 --studio-radius-control:3px; --studio-radius-panel:5px;
 --rail:var(--control-line); --hardware-edge:var(--accent-fill);
 --studio-header-height:62px;
 --font-display:Georgia,'Times New Roman','Batang',serif;
 color:var(--text-primary); background:var(--surface-base);
 font-size:var(--studio-type-body); line-height:1.55;
}
.studio-only { display:none; }
body[data-ui=studio] .studio-only { display:block; }
#studioShell { display:contents; }
#studioMenubar { position:absolute; z-index:3; inset:0 0 auto; display:flex; align-items:center; justify-content:space-between; height:var(--studio-header-height); padding:0 18px 0 24px; background:transparent; color:var(--transport-active-ink); pointer-events:none; }
.studio-utilities { position:relative; margin-top:8px; pointer-events:auto; }
.studio-brand { display:flex; align-items:center; gap:11px; }
.atelier-mark { height:34px; width:34px; color:var(--control-focus); }
body[data-ui=studio] .brand { font:normal 26px/1 var(--font-display); letter-spacing:-.5px; color:var(--transport-active-ink); }
body[data-ui=studio] .brand i { font-weight:400; }

body[data-ui=studio] #placementNotice { top:76px; bottom:auto!important; right:20px; left:auto!important; transform:none!important; width:min(360px,calc(100vw - 320px))!important; pointer-events:none; }
#studioWorkspace { flex:1; min-height:0; min-width:0; display:grid; grid-template-rows:minmax(0,1fr); overflow:hidden; }
.studio-avatar-action { width:100%; min-height:36px; justify-content:flex-start; gap:8px; padding:6px 0; background:transparent; border:0; color:var(--text-secondary); font-size:var(--studio-type-body); }
.studio-avatar-action .icon { color:var(--accent); }
#studioAvatarDialog { width:min(1080px,calc(100vw - 32px)); height:min(780px,calc(100dvh - 32px)); max-height:none; padding:0; border:1px solid var(--panel-edge); border-radius:var(--studio-radius-panel); background:var(--surface-panel); color:var(--text-primary); box-shadow:var(--shadow-floating); overflow:hidden; }
#studioAvatarDialog::backdrop { background:var(--overlay-scrim); }
#studioAvatarFrame { display:block; width:100%; height:100%; border:0; }
#studioAvatarCancel { position:absolute; top:12px; right:12px; min-width:44px; min-height:44px; border:0; background:var(--surface-panel); }
#studioAvatarCancel[hidden] { display:none; }
.garment-flat { width:100%; height:100%; max-width:155px; stroke:#493e35; stroke-width:1.3; }
.garment-flat .hook,.garment-flat .hanger-bar { stroke:#77592e; stroke-width:2; }
.empty-add { display:none; }
.garment-flat .cloth { fill:#ebe4d9; }
.flat-noniron .cloth { fill:#b1bfcb; }
.flat-jacket .cloth { fill:#bfaa8e; }
.flat-wide { stroke:#acaebb; } .flat-wide .cloth { fill:#474c60; }
.flat-sport .cloth { fill:#cfcbc4; }
.flat-pants .cloth { fill:#82909b; }
.flat-polo .cloth { fill:#b7aa77; }
.flat-contrast-polo .cloth { fill:#ad8984; }
.flat-contrast-polo .collar { fill:#eee4dc; }
.flat-panel-tee .cloth { fill:#c8c1b8; }
.flat-panel-tee .trim { stroke:#a75749; stroke-width:3; }
.flat-track .cloth { fill:#82859a; }
.flat-track .trim { stroke:#e1d9cc; stroke-width:2.5; }
.flat-puffer .cloth { fill:#aba6a0; }
.flat-hoodie .cloth { fill:#b49ca7; }
#studioViewport { position:relative; container:studio-viewport / inline-size; display:flex; flex-direction:column; min-width:0; min-height:0; overflow:hidden; background:var(--surface-viewport); }


#studioViewport .canvas-wrap { position:relative; z-index:1; flex:1; min-height:0; overflow:hidden; }
#studioCanvasMount { position:absolute; inset:0; }
.studio-sill { position:absolute; inset:auto 0 0; display:grid; grid-template-columns:1fr auto 1fr; align-items:center; padding:5px 16px; pointer-events:none; }
.studio-transport { display:flex; align-items:center; pointer-events:auto; }
.studio-transport { grid-column:2; gap:3px; }
#studioFitStatus { position:absolute; bottom:calc(100% + 12px); left:16px; margin:0; padding:6px 10px; border:1px solid var(--collection-line); border-radius:5px; background:var(--collection-paper); color:var(--collection-ink); font:600 13px/1.4 var(--font-ui,sans-serif); box-shadow:var(--collection-shadow); }
#studioFitStatus:empty { display:none; }
#studioFitStatus[data-phase=complete]::before { content:'✓'; color:var(--collection-accent); margin-right:6px; }
.studio-sill button { min-height:44px; padding:6px 12px; border:0; background:transparent; color:var(--transport-active-ink); font-size:var(--studio-type-body); }
.studio-sill .icon { color:var(--control-focus); }
.studio-transport #studioRun { min-width:112px; gap:8px; color:var(--transport-action-ink); background:var(--transport-action-surface); font-weight:650; box-shadow:inset 0 1px var(--control-highlight),inset 0 -2px var(--control-shadow); }
.studio-transport #studioRun .icon { color:inherit; }
.studio-sill button:enabled:active,.studio-transport #studioRun[aria-pressed=true],.studio-transport #studioWalk[aria-pressed=true] { color:var(--transport-active-ink); background:var(--transport-active-surface); box-shadow:inset 0 -2px var(--control-focus); }
.transport-divider { height:18px; border-left:1px solid var(--transport-divider); margin:0 3px; }
.studio-settings-dialog { position:fixed; inset:50% auto auto 50%; transform:translate(-50%,-50%); width:min(500px,calc(100vw - 32px)); height:fit-content; max-height:calc(100dvh - 48px); margin:0; padding:0; border:1px solid var(--panel-edge); border-radius:6px; background:var(--surface-panel); color:var(--text-primary); }
.studio-settings-dialog[open] { display:flex; flex-direction:column; }
.studio-settings-dialog::backdrop { background:var(--overlay-scrim); }
.drawer-heading { display:flex; align-items:center; justify-content:space-between; gap:16px; min-height:68px; padding:16px 24px; border-bottom:1px solid var(--panel-edge); background-color:var(--surface-header); flex-shrink:0; }
.drawer-heading h2 { font:600 20px/1.4 var(--font-ui); color:var(--text-primary); }
.drawer-heading h2 .icon { color:var(--accent); }
.drawer-heading .icon-button { width:34px; height:34px; color:var(--text-secondary); }
.drawer-body { display:flex; flex-direction:column; flex:1; min-height:0; }
.drawer-content { display:flex; flex-direction:column; min-width:0; min-height:0; overflow:auto; background:var(--surface-panel); }
#drawerGeneral { padding:20px 24px 0; }
#drawerGeneral h3 { margin:0 0 10px; font-size:15px; font-weight:600; color:var(--text-primary); }
#drawerGeneral > p { margin:0 0 24px; font-size:12px; }
.studio-quality-settings { display:grid; gap:8px; margin:0; }
.studio-quality-settings label { color:var(--text-primary); font-size:var(--studio-type-caption); }
.studio-quality-settings select { min-height:44px; width:100%; font:inherit; color:var(--text-primary); background:var(--surface-panel); border:1px solid var(--panel-edge); border-radius:4px; padding:8px; }
.studio-quality-settings p { font-size:13px; line-height:1.6; color:var(--text-secondary); margin:0 0 10px; }
.drawer-error { margin-top:24px; color:var(--text-secondary); font-size:12px; }
.drawer-error pre:empty::after { content:'오류 없음'; }
#studioMoreDialog .setting-group { padding:20px 24px; border-bottom-color:var(--line); }
#studioMoreDialog .setting-group label { font-size:var(--studio-type-caption); }
#studioMoreDialog .setting-group :is(select,input[type=number]) { min-height:var(--control-height); font-size:var(--studio-type-body); }
#studioMoreDialog .setting-group > h3 > button { min-height:28px; color:var(--text-primary); font-size:var(--studio-type-label); }
body[data-ui=studio] :is(select,input[type=number],input[type=color]) { border-color:var(--control-line); border-radius:var(--studio-radius-control); color:var(--text-primary); }
body[data-ui=studio] select option,body[data-ui=studio] select optgroup { background:var(--surface-input); color:var(--text-primary); }
body[data-ui=studio] input[type=color] { background:var(--surface-input); }
body[data-ui=studio] input[type=color]::-webkit-color-swatch-wrapper { padding:1px; }
body[data-ui=studio] input[type=color]::-webkit-color-swatch { border:1px solid var(--hardware-edge); border-radius:1px; }
body[data-ui=studio] input[type=range] { appearance:none; height:24px; padding:0; background:transparent; cursor:pointer; }
body[data-ui=studio] input[type=range]::-webkit-slider-runnable-track { height:4px; border-radius:2px; background:var(--rail); }
body[data-ui=studio] input[type=range]::-webkit-slider-thumb { appearance:none; width:14px; height:14px; margin-top:-5px; border:1px solid var(--hardware-edge); border-radius:50%; background:var(--control-thumb); box-shadow:inset 0 1px var(--control-highlight); }
body[data-ui=studio] input[type=range]::-moz-range-track { height:4px; border-radius:2px; background:var(--rail); }
body[data-ui=studio] input[type=range]::-moz-range-thumb { width:12px; height:12px; border:1px solid var(--hardware-edge); border-radius:50%; background:var(--control-thumb); }
body[data-ui=studio] input[type=checkbox] { accent-color:var(--accent-fill); }
#studioMoreDialog .buttons button { min-height:var(--control-height); border-radius:var(--studio-radius-control); font-size:var(--studio-type-body); }
body[data-ui=studio] .buttons:has(>button:only-child) { grid-template-columns:minmax(0,1fr); }
body[data-ui=studio] :is(#studioMoreDialog,#wardrobeDialog) button:not([disabled]):active { background:var(--surface-selected); }
#studioMoreDialog .drawer-error { color:var(--text-secondary); font-size:var(--studio-type-caption); }
body[data-ui=studio] #placementNotice { background:var(--surface-selected)!important; color:var(--text-primary)!important; border-color:var(--control-line)!important; border-radius:var(--studio-radius-panel)!important; box-shadow:var(--shadow-floating)!important; font-family:var(--font-ui)!important; font-size:var(--studio-type-caption)!important; }
body[data-ui=studio] :focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
body[data-ui=studio] button:disabled { opacity:.45; }
@media (any-hover:hover) {
 .studio-sill button:enabled:not([aria-pressed=true]):hover { background-color:var(--transport-hover-wash); }
 body[data-ui=studio] .wardrobe-choice:enabled:not([aria-pressed=true]):hover .choice-name { text-decoration:underline; text-decoration-thickness:1px; text-underline-offset:3px; }
 .studio-transport #studioRun:enabled:not([aria-pressed=true]):hover { background:var(--transport-action-hover); }
}
body[data-ui=studio] :is(#studioMenubar,.studio-sill) :focus-visible { outline:2px solid var(--control-focus); outline-offset:-3px; }
body[data-ui=studio] #studioRun:focus-visible:not([aria-pressed=true]) { outline-color:var(--transport-action-ink); }
body[data-ui=studio] dialog :focus-visible { outline:2px solid var(--accent); outline-offset:-2px; }
@container studio-viewport (max-width:570px) {
 .studio-sill { display:flex; justify-content:space-between; padding-inline:8px; }
 .studio-sill button { padding-inline:7px; } .studio-transport #studioRun { min-width:90px; }
 .studio-transport .transport-divider { display:none; }
}
@container studio-viewport (max-width:420px) {
 #studioReset { width:44px; padding:0; }
 #studioReset span { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); }
 .studio-sill { padding-inline:3px; } .studio-transport { gap:0; }
}
@container studio-viewport (max-width:355px) {
 .studio-sill { padding-inline:2px; }
 .studio-transport button,.studio-transport #studioRun { min-width:44px; gap:4px; padding-inline:3px; }
 .studio-transport :is(#studioRun,#studioWalk) .icon { display:none; }
}
@media (max-width:680px) {
 body[data-ui=studio] { --studio-header-height:50px; }
 #studioMenubar { padding:0 8px; gap:2px; }
 #studioMenubar .studio-brand { background:var(--collection-accent); border-radius:4px; padding:5px 8px; }
 .studio-brand { gap:5px; } .atelier-mark { width:25px; }
 body[data-ui=studio] .brand { font-size:20px; }
 #studioWorkspace { display:flex; flex-direction:column; overflow:auto; }
 #studioViewport { order:-1; flex:none; height:49%; min-height:205px; }
 body[data-ui=studio] #placementNotice { top:55px; left:8px!important; width:min(72vw,320px)!important; }
}
@media (prefers-reduced-motion:reduce) { #studioShell *,#studioShell *::before,#studioShell *::after { transition:none!important; } }
`,
  template:`
<div id="studioShell" hidden>
 <header id="studioMenubar"><div class="studio-brand"><svg class="atelier-mark" viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M18 2.5 32 10v16l-14 7.5L4 26V10Z" stroke="currentColor"/><path d="M16 12a2.5 2.5 0 1 1 4 .9c-1.6 1-2 1.5-2 3.2V18l8 5H10l8-5" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><h1 class="brand">VTO <i>Atelier</i></h1></div>
  <div class="studio-utilities"><button id="studioMore" type="button" data-icon="gear" aria-label="설정" aria-haspopup="dialog" aria-controls="studioMoreDialog" aria-expanded="false"></button></div>
 </header>
 <main id="studioWorkspace" aria-label="옷 입혀 보기">
  <div hidden>
    <div data-mount="wardrobeUpper"></div>
    <div data-mount="wardrobeLower"></div>
  </div>
  <section id="studioViewport" aria-label="3D 모델"><div class="canvas-wrap"><div id="studioCanvasMount"></div>
   <div class="studio-sill"><p id="studioFitStatus" role="status" aria-atomic="true"></p><div class="studio-transport" role="toolbar" aria-label="착장 및 동작"><button id="studioRun" type="button" data-icon="play"><span data-label>입혀 보기</span></button><span class="transport-divider"></span><button id="studioWalk" type="button" data-icon="motion"><span data-label>걸어 보기</span></button><button id="studioReset" type="button" data-icon="reset" title="처음으로"><span>처음으로</span></button><button id="studioFront" type="button" data-icon="person">정면 보기</button></div>
   </div></div></section>
 </main>
  <div id="studioAvatarSettingsBody" role="tabpanel" aria-labelledby="studioFittingTab-avatar" hidden>
   <section class="studio-avatar-shape" aria-labelledby="studioAvatarShapeTitle"><h3 id="studioAvatarShapeTitle">체형</h3><div class="mirror-avatar-actions"><button id="studioAvatar" class="studio-avatar-action" type="button" data-icon="person" aria-haspopup="dialog" aria-controls="studioAvatarDialog">체형 편집</button><button id="studioDefault" type="button" data-icon="reset">기본 아바타</button></div></section>
   <div id="studioAvatarSettingsControls"></div>
  </div>
 <dialog id="studioAvatarDialog" aria-label="아바타 만들기"><iframe id="studioAvatarFrame" title="체형 조절 및 아바타 제작"></iframe><p id="studioAvatarLoading" role="status" hidden>준비 중</p><button id="studioAvatarCancel" type="button" class="icon-button" data-icon="close" aria-label="아바타 만들기 닫기" autofocus hidden></button></dialog>
 <dialog id="studioMoreDialog" class="studio-settings-dialog" aria-labelledby="studioMoreTitle"><div class="drawer-heading"><h2 id="studioMoreTitle" data-icon="gear">설정</h2><button id="studioMoreClose" type="button" class="icon-button" data-icon="close" aria-label="설정 닫기"></button></div>
  <div class="drawer-body" id="drawerBody"><div class="drawer-content"><section id="drawerGeneral"><div id="studioQualitySettings" class="studio-quality-settings"></div><details class="drawer-error"><summary>오류 정보</summary><pre id="drawerError"></pre></details></section></div></div>
 </dialog>
</div>`,
  mount(studioHost) {
    const hostElement=studioHost.element;
    const styleElement=document.createElement('style');styleElement.dataset.uiView='studio';styleElement.textContent=this.styles+'\nbody[data-ui=studio]{--surface-viewport:'+this.viewport.clearColor+';}';document.head.insertBefore(styleElement,hostElement('atelierLayout'));
    const divElement=document.createElement('div');divElement.innerHTML=this.template;
    const containerFirstElementChild=divElement.firstElementChild;document.body.append(containerFirstElementChild);
    containerFirstElementChild.querySelectorAll('[data-icon]').forEach(querySelectorAllItem=>querySelectorAllItem.insertAdjacentHTML('afterbegin',studioHost.icon(querySelectorAllItem.dataset.icon)));
    function move(treeNode,targetValue){targetValue.append(treeNode);}
    function observe(treeNode,callback,configOptions={childList:true,subtree:true,characterData:true}){const observeObserver=new MutationObserver(callback);observeObserver.observe(treeNode,configOptions);callback();}

    const studioQualityMount=hostElement('studioQualitySettings'),studioQualityNodes=[document.querySelector('label[for=qualityTier]'),hostElement('qualityTier')];
    for(const qualityNodeItem of studioQualityNodes)if(qualityNodeItem)move(qualityNodeItem,studioQualityMount);
    move(hostElement('view'),hostElement('studioCanvasMount'));
    for(const studioGroup of [...hostElement('page-avatar').children])move(studioGroup,hostElement('studioAvatarSettingsControls'));
    for(const studioIdentifier of ['wardrobeUpper','wardrobeLower'])move(hostElement(studioIdentifier),containerFirstElementChild.querySelector('[data-mount='+studioIdentifier+']'));
    const studioLinks={studioRun:'run',studioWalk:'walk',studioReset:'reset',studioDefault:'defaultAvatar'};
    const fittingDialog=hostElement('wardrobeDialog');
    const studioAvatarDialog=hostElement('studioAvatarDialog'),studioAvatarFrame=hostElement('studioAvatarFrame');
    const avatarCancel=hostElement('studioAvatarCancel');
    function syncAvatarAppearance(){if(studioAvatarDialog.open)studioAvatarFrame.contentWindow?.postMessage({type:'vto-avatar-appearance',value:studioHost.avatarAppearance(),lighting:studioHost.avatarLighting()},location.origin);}
    hostElement('studioAvatar').onclick=()=>{if(hostElement('run').disabled)return;avatarCancel.hidden=false;hostElement('studioAvatarLoading').hidden=false;hostElement('studioAvatarLoading').textContent='준비 중';studioAvatarFrame.setAttribute('aria-busy','true');studioAvatarFrame.src=new URL('../avatar/makeAvatar/user.html?embed=vto',import.meta.url).href;studioAvatarDialog.showModal();};
    avatarCancel.onclick=()=>studioAvatarDialog.close();

    studioAvatarDialog.addEventListener('close',()=>{studioAvatarFrame.removeAttribute('src');hostElement('studioAvatar')?.focus();});
    function receiveAvatar(inputEvent){
      if(inputEvent.origin!==location.origin||inputEvent.source!==studioAvatarFrame.contentWindow||!studioAvatarDialog.open)return;
      if(inputEvent.data?.type==='vto-avatar-maker-ready'){const focusEditor=document.activeElement===avatarCancel;avatarCancel.hidden=true;hostElement('studioAvatarLoading').hidden=true;studioAvatarFrame.setAttribute('aria-busy','false');if(focusEditor)studioAvatarFrame.focus();syncAvatarAppearance();document.dispatchEvent(new CustomEvent('vto:avatar-editor-request',{detail:{respond:value=>studioAvatarFrame.contentWindow?.postMessage({type:'vto-avatar-editor-state',value},location.origin)}}));return;}
      if(inputEvent.data?.type==='vto-avatar-close'){studioAvatarDialog.close();return;}
      if(inputEvent.data?.type!=='vto-avatar-created'||hostElement('run').disabled)return;
      const {bytes:eventData,name:eventData2}=inputEvent.data;if(!(eventData instanceof ArrayBuffer)||!eventData.byteLength||typeof eventData2!=='string')return;
      studioAvatarDialog.close();document.dispatchEvent(new CustomEvent('vto:avatar-created',{detail:{bytes:eventData,name:eventData2}}));
    }
    window.addEventListener('message',receiveAvatar);
    const studioDrawer=hostElement('studioMoreDialog');
    hostElement('studioMore').onclick=()=>{studioDrawer.showModal();hostElement('studioMore').setAttribute('aria-expanded','true');};
    function restoreDrawer(){hostElement('studioMore').setAttribute('aria-expanded','false');hostElement('studioMore').focus();}
    studioDrawer.addEventListener('close',restoreDrawer);hostElement('studioMoreClose').onclick=()=>studioDrawer.close();
    for(const [studioProxy,studioSource] of Object.entries(studioLinks))hostElement(studioProxy).onclick=()=>{if(hostElement(studioSource).disabled||hostElement('run').disabled)return;hostElement(studioSource).click();if(studioDrawer.open)studioDrawer.close();if(studioProxy==='studioDefault')fittingDialog.close();};
    function sync(){const valueDisabled=hostElement('run').disabled,syncRunning=hostElement('run').textContent.trim()==='PAUSE',syncWalking=hostElement('walk').classList.contains('active');for(const [syncProxy,syncSource]of Object.entries(studioLinks))hostElement(syncProxy).disabled=valueDisabled||hostElement(syncSource).disabled;
      hostElement('studioAvatar').disabled=valueDisabled;
      hostElement('studioAvatarSettingsBody').inert=valueDisabled;
      const run=hostElement('studioRun'),phase=valueDisabled?'loading':hostElement('run').dataset.studioFit,fitStatus=hostElement('studioFitStatus');
      const idleAction={paused:'계속 입히기',complete:'다시 입혀 보기',walking:'계속 걷기',returning:'계속하기'}[phase]??'입혀 보기';
      run.querySelector('[data-label]').textContent=syncRunning?'일시정지':hostElement('run').textContent.includes('재시작')?'다시 연결하기':idleAction;
      run.disabled=valueDisabled||phase==='empty';run.setAttribute('aria-pressed',String(syncRunning));
      const fitMessage={fitting:'착장 중…',paused:'착장 일시정지',complete:'착장 완료'}[phase]??'';
      if(fitStatus.textContent!==fitMessage)fitStatus.textContent=fitMessage;
      fitStatus.dataset.phase=phase??'';
      const syncKind=syncRunning?'pause':'play';if(hostElement('studioRun').dataset.actionIcon!==syncKind){hostElement('studioRun').querySelector('svg')?.remove();hostElement('studioRun').insertAdjacentHTML('afterbegin',studioHost.icon(syncKind));hostElement('studioRun').dataset.actionIcon=syncKind;}
      hostElement('studioWalk').querySelector('[data-label]').textContent=syncWalking?'걷기 멈추기':'걸어 보기';hostElement('studioWalk').setAttribute('aria-pressed',String(syncWalking));
      hostElement('drawerError').textContent=hostElement('error').textContent;hostElement('drawerError').parentElement.hidden=!hostElement('error').textContent.trim();
    }
    for(const setItem of new Set([...Object.values(studioLinks),'error']))observe(hostElement(setItem),sync,{attributes:true,attributeFilter:['disabled','class','data-studio-fit'],childList:true,subtree:true,characterData:true});
    const wardrobeOptions=hostElement('wardrobeOptions'),wardrobeClose=hostElement('wardrobeClose');
    wardrobeClose.innerHTML=studioHost.icon('close');
    const garmentTitle=hostElement('wardrobeDialogTitle');
    const fittingHeader=document.createElement('h2');fittingHeader.id='studioFittingTitle';
    garmentTitle.after(fittingHeader);fittingDialog.setAttribute('aria-labelledby',fittingHeader.id);
    const addGarments=document.createElement('button');addGarments.type='button';addGarments.id='studioAddGarments';addGarments.innerHTML='<span aria-hidden="true">+</span> 옷 추가';
    addGarments.setAttribute('aria-haspopup','dialog');addGarments.setAttribute('aria-controls','collectionModal');
    const fittingTabs=document.createElement('div');fittingTabs.className='garment-picker-tabs';fittingTabs.setAttribute('role','tablist');fittingTabs.setAttribute('aria-label','피팅룸');
    const clothesPanel=document.createElement('div');clothesPanel.id='studioClothesPanel';clothesPanel.setAttribute('role','tabpanel');
    const avatarPanel=hostElement('studioAvatarSettingsBody'),pantsAppearance=hostElement('pantsAppearance');
    fittingDialog.querySelector('.wardrobe-modal-head').after(fittingTabs,clothesPanel);clothesPanel.after(avatarPanel);
    for(const element of [wardrobeOptions,pantsAppearance,hostElement('wardrobeDialogStatus')])move(element,clothesPanel);
    clothesPanel.append(addGarments);
    observe(wardrobeOptions,()=>{const actions=wardrobeOptions.querySelector('.wardrobe-current-actions');if(actions&&addGarments.parentElement!==actions)actions.append(addGarments);});
    const sections=[['inner','상의','상의 고르기','wardrobeUpper'],['lower','바지','바지 고르기','wardrobeLower'],['avatar','아바타','아바타 설정']];
    const tabs=sections.map(([slot,label,,control])=>{
      const tab=document.createElement('button');tab.type='button';tab.id='studioFittingTab-'+slot;tab.textContent=label;tab.setAttribute('role','tab');
      tab.setAttribute('aria-controls',control?clothesPanel.id:avatarPanel.id);
      tab.onclick=()=>{
        if(control){hostElement(control).click();return;}
        if(!fittingDialog.open&&hostElement('run').disabled)return;
        selectTab(2);
        if(!fittingDialog.open){fittingDialog.showModal();tab.focus({preventScroll:true});}
      };
      fittingTabs.append(tab);return tab;
    });
    function selectTab(index){
      const [slot,,title]=sections[index],avatar=slot==='avatar';
      fittingDialog.dataset.fittingTab=slot;fittingHeader.textContent=title;
      tabs.forEach((tab,key)=>{tab.setAttribute('aria-selected',String(index===key));tab.tabIndex=index===key?0:-1;});
      clothesPanel.hidden=avatar;avatarPanel.hidden=!avatar;pantsAppearance.hidden=slot!=='lower';addGarments.hidden=slot!=='inner';
      if(!avatar)clothesPanel.setAttribute('aria-labelledby',tabs[index].id);
    }
    fittingTabs.onkeydown=event=>{
      const index=tabs.indexOf(event.target);
      if(index<0)return;
      const next={ArrowLeft:(index+tabs.length-1)%tabs.length,ArrowRight:(index+1)%tabs.length,Home:0,End:tabs.length-1}[event.key];
      if(next===undefined)return;
      event.preventDefault();tabs[next].click();tabs[next].focus();
    };
    observe(garmentTitle,()=>selectTab(garmentTitle.textContent.includes('바지')?1:0));

    [0,1].forEach(studioIndex=>{
      const spanElement=document.createElement('span');spanElement.className='studio-hinge';spanElement.setAttribute('aria-hidden','true');
      const studioFinish='studioBrass'+studioIndex;
      spanElement.innerHTML='<svg viewBox="0 0 24 52" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="'+studioFinish+'"><stop stop-color="var(--control-shadow)"/><stop offset=".35" stop-color="var(--control-highlight)"/><stop offset=".65" stop-color="var(--control-thumb)"/><stop offset="1" stop-color="var(--control-shadow)"/></linearGradient></defs><path d="M3 7h18v38H3z" fill="var(--control-thumb)" stroke="var(--control-shadow)"/><path d="M4 8h16v36H4z" fill="none" stroke="var(--control-highlight)" stroke-opacity=".45"/><rect x="8" y="3" width="7" height="46" rx="2" fill="url(#'+studioFinish+')" stroke="var(--control-shadow)"/><path d="M8 15h7M8 26h7M8 37h7" stroke="var(--control-shadow)" stroke-opacity=".7"/><g fill="var(--control-shadow)"><circle cx="5.5" cy="14" r="1.4"/><circle cx="18.5" cy="14" r="1.4"/><circle cx="5.5" cy="38" r="1.4"/><circle cx="18.5" cy="38" r="1.4"/></g><path d="M4.5 14h2M17.5 14h2M4.5 38h2M17.5 38h2" stroke="var(--control-highlight)" stroke-width=".6"/></svg>';
      fittingDialog.append(spanElement);
    });
    containerFirstElementChild.querySelectorAll('dialog').forEach(studioHost.dismissOnBackdrop);
    return {
      syncAvatarAppearance,
      setLocked(fieldValue){hostElement('studioWorkspace').inert=fieldValue;hostElement('drawerBody').inert=fieldValue;hostElement('studioAvatarSettingsBody').inert=fieldValue;},
    };
  }
};
