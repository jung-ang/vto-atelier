                                                                       
let overlay,frame=0,latest=null,started=0,timer=0,collapsed=false,failed=false;
const labels={initial:'피팅룸 준비 중',garment:'옷 교체 중',avatar:'아바타 변경 중',other:'착장 준비 중',precomputed:'저장된 착장 확인',avatarData:'아바타 불러오기',garmentData:'옷 불러오기',placement:'옷 배치',physics:'시뮬레이션 준비',display:'화면 표시'};
function place(){
 if(!overlay||overlay.hidden)return;
                                                                                 
 const parent=document.querySelector('dialog:modal')||document.body;
 if(overlay.parentElement!==parent)parent.append(overlay);
}
function mount(){
 if(overlay)return;
 overlay=document.createElement('section');overlay.id='fitLoadingOverlay';overlay.hidden=true;
 overlay.setAttribute('aria-labelledby','fitLoadingTitle');
 overlay.innerHTML='<header><h2 id="fitLoadingTitle"></h2><span id="fitLoadingElapsed"></span><button type="button" id="fitLoadingToggle" aria-label="준비 안내 접기" aria-expanded="true">접기</button></header><div id="fitLoadingBody"><p id="fitLoadingDetail" role="status" aria-live="polite"></p><ol aria-label="준비 단계"></ol><button type="button" id="fitLoadingRetry" hidden>기본 착장 다시 불러오기</button></div>';
 const style=document.createElement('style');style.textContent=`
 #fitLoadingOverlay[hidden],#fitLoadingOverlay [hidden]{display:none!important}
 #fitLoadingOverlay{position:fixed;inset:auto auto 88px 20px;z-index:1000;box-sizing:border-box;width:min(390px,calc(100vw - 40px));padding:16px 18px;border:1px solid var(--collection-line,#d9cebf);border-radius:6px;background:var(--collection-paper,#faf7f2);color:var(--collection-ink,#322b25);box-shadow:0 6px 30px #30251a22;font:13px/1.6 var(--font-ui,sans-serif);text-align:left}
 #fitLoadingOverlay header{display:flex;align-items:center;gap:10px}#fitLoadingOverlay h2{flex:1;margin:0;font:600 15px/1.5 var(--font-ui,sans-serif)}
 #fitLoadingElapsed{font-size:12px;color:var(--collection-muted,#756653);font-variant-numeric:tabular-nums;white-space:nowrap}
 #fitLoadingOverlay button{min-height:44px;padding:8px 12px;border:1px solid var(--collection-line,#d9cebf);border-radius:3px;background:var(--collection-surface,#efe8dd);color:inherit;font:inherit;cursor:pointer}
 #fitLoadingToggle{border:0!important;background:transparent!important;padding:4px 6px!important;min-width:44px}
 #fitLoadingOverlay button:focus-visible{outline:2px solid var(--collection-accent,#67513d);outline-offset:2px}
 #fitLoadingDetail{margin:10px 0 5px;font-weight:600}
 #fitLoadingOverlay ol{display:flex;list-style:none;gap:8px;padding:0;margin:16px 0;flex-wrap:wrap}#fitLoadingOverlay li{position:relative;flex:1 1 70px;padding-top:12px;font-size:11px;color:var(--collection-muted,#756653)}
 #fitLoadingOverlay li:before{content:'';position:absolute;inset:0 0 auto;height:3px;background:var(--collection-line,#d9cebf)}
 #fitLoadingOverlay li[data-state=done]:before{background:var(--collection-accent,#67513d)}#fitLoadingOverlay li[data-state=current]{color:var(--collection-ink,#322b25);font-weight:600}#fitLoadingOverlay li[data-state=current]:before{background:linear-gradient(90deg,var(--collection-accent,#67513d) 50%,var(--collection-line,#d9cebf) 50%);background-size:200% 100%;animation:fit-loading-active 1.4s linear infinite}
 #fitLoadingOverlay li[data-state=skipped]{display:none}#fitLoadingOverlay[data-failed=true]{border-color:#a46f4b}
 body[data-atelier-screen=shop] #fitLoadingOverlay{bottom:92px}
 @keyframes fit-loading-active{to{background-position:-200% 0}}@media(prefers-reduced-motion:reduce){#fitLoadingOverlay li:before{animation:none!important}}
 `;
 document.head.append(style);document.body.append(overlay);
 overlay.querySelector('#fitLoadingToggle').onclick=()=>{collapsed=!collapsed;render();};
 overlay.querySelector('#fitLoadingRetry').onclick=()=>document.getElementById('defaultAvatar')?.click();
 const observer=new MutationObserver(place);observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','data-ui','data-atelier-screen']});
}
function render(){
 frame=0;if(!latest||!overlay)return;const s=latest;
 overlay.hidden=document.body.dataset.ui!=='studio'||s.status==='done'||s.status==='cancelled';
 overlay.dataset.kind=s.kind;overlay.dataset.state=s.status;overlay.dataset.failed=String(failed);
 overlay.querySelector('h2').textContent=failed?'착장 준비 실패':labels[s.kind]||'착장 준비 중';
 const list=s.children.length?s.children:[s],active=list.find(x=>x.status==='running');
 const visible=list.filter(x=>x.status!=='skipped'),index=active?visible.indexOf(active)+1:0;
 const detail=overlay.querySelector('#fitLoadingDetail'),message=failed?'기본 착장으로 다시 시도':active?`${labels[active.kind]||'착장 준비'} · ${index}/${visible.length}단계`:'준비 중…';
 if(detail.textContent!==message)detail.textContent=message;
 overlay.querySelector('#fitLoadingElapsed').textContent=failed?'':`${Math.floor((performance.now()-started)/1000)}초 경과`;
 overlay.querySelector('#fitLoadingBody').hidden=collapsed;
 const toggle=overlay.querySelector('#fitLoadingToggle');toggle.textContent=collapsed?'자세히':'접기';toggle.setAttribute('aria-expanded',String(!collapsed));toggle.setAttribute('aria-label',collapsed?'준비 안내 펼치기':'준비 안내 접기');
 overlay.querySelector('#fitLoadingRetry').hidden=!failed;
 const ol=overlay.querySelector('ol');ol.hidden=failed;
 while(ol.children.length<list.length)ol.append(document.createElement('li'));while(ol.children.length>list.length)ol.lastChild.remove();
 list.forEach((x,i)=>{const li=ol.children[i];li.textContent=labels[x.kind]||x.kind;li.dataset.state=x.status==='running'?'current':x.status;li.setAttribute('aria-current',x.status==='running'?'step':'false');});
 place();
}
function stop(){clearInterval(timer);timer=0;if(frame)cancelAnimationFrame(frame);frame=0;}
export function createLoadingPresenter(){return {
 show(task){mount();stop();started=performance.now();collapsed=false;failed=false;latest=task.snapshot();render();timer=setInterval(render,1000);},
 refresh(task){if(!task)return;latest=task.snapshot();if(overlay&&!frame)frame=requestAnimationFrame(render);},
 fail(){mount();stop();failed=true;collapsed=false;latest={kind:'other',status:'failed',children:[]};render();},
 hide(){stop();latest=null;if(overlay){overlay.dataset.elapsedMs=String(Math.round(performance.now()-started));overlay.hidden=true;}}
};}
