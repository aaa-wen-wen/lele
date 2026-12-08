import { ExplorationEngine as X } from './exploration-engine.js';
const assets = '../entry/src/main/resources/base/media/';
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let api, walking = false, traveling = false, patrol = false, motionTimer, patrolTimer, waveTimer, active = false;
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function configureExploration(options) { api=options; }
function exp() { if(!api.state().exploration) api.state().exploration=X.fresh(); return api.state().exploration; }
function spot() { return X.spot(exp().spot); }
function planet() { return X.destination(exp().destination); }
const coord = (value, fallback) => Number.isFinite(value) ? value : fallback;
function point(s) { return { x:coord(s.x,.60)*100, y:coord(s.y,.70)*100 }; }
function spriteMarkup(mini=false) { const p=point(spot()); return `<button class="astro-sprite ${mini?'mini':''}" ${mini?'data-action="explore"':'data-explore="talk"'} style="left:${p.x}%;top:${p.y}%" aria-label="和宇航员小航互动"><img src="${assets}astronaut_idle.png" alt="宇航员小航"><span class="astro-shadow"></span></button>`; }
export function homeScene() {
 const d=planet();
 return `<img class="scene-img explorable-hero ${api.state().daylight?'':'night-mini'}" src="${assets}cabin_explore_${esc(d.id)}.png" alt="${esc(d.name)}旁的太空小屋">${spriteMarkup(true)}<button class="explore-hero-target" data-action="explore" aria-label="进入太空舱与小航互动"></button><div class="scene-head"><div class="live"><span class="dot"></span>LIVE · ${esc(d.name)}漫游中</div></div><div class="scene-foot"><img class="icon" src="${assets}ic_orbit.svg" alt=""><div><div class="scene-title">曙光号 · ${esc(d.name)}</div><div class="scene-location">点击小屋，与小航一起去探索</div></div><span class="scene-time">${api.time()}</span></div>`;
}
export function exploreEntry() { return `<button class="explore-entry" data-action="explore"><span class="explore-entry-mark">✦</span><span><strong>和小航去漫游</strong><small>在小屋里走走，去看看不同的星球</small></span><span class="explore-entry-arrow">↗</span></button>`; }
export function explorationMarkup() {
 const e=exp(),d=planet();
 return `<p class="page-kicker">A LITTLE WALK, A BIG UNIVERSE</p><h2 class="page-title">和小航去漫游</h2><p class="page-desc">点一点地板，让小航走过去；轻触他，听听星际日常。</p><div class="explore-stage ${api.state().daylight?'':'night'}" id="explore-stage" aria-label="太空舱互动场景"><img class="explore-backdrop" src="${assets}cabin_explore_${esc(d.id)}.png" alt="${esc(d.name)}旁的太空舱"><div class="explore-stage-badge"><span class="dot"></span><span>${esc(d.name)}</span></div>${X.spots().map(s=>{const p=point(s);return `<button class="cabin-hotspot ${e.spot===s.id?'selected':''}" data-explore="move" data-spot="${esc(s.id)}" style="left:${p.x}%;top:${p.y}%" aria-label="走到${esc(s.name)}"><i></i><span>${esc(s.name)}</span></button>`;}).join('')}${spriteMarkup()}<div class="travel-shimmer"></div></div><div class="astro-dialogue"><div class="astro-avatar"><img src="${assets}astronaut_wave.png" alt=""></div><div class="astro-dialogue-copy"><strong>小航 <span>你的小小宇航员伙伴</span></strong><p id="astro-dialogue-text">${esc(e.message||'准备好了吗？我们一起去看看窗外的宇宙。')}</p></div></div><div class="explore-controls"><button data-explore="talk" class="explore-talk">✦ 和小航说说话</button><button data-explore="patrol" class="explore-patrol ${patrol?'on':''}" aria-pressed="${patrol}">${patrol?'Ⅱ 暂停散步':'▷ 自由散步'}</button></div><div class="explore-section"><h3>下一站，去哪里？</h3><span>${e.visited.length} / ${X.destinations().length} 已探索</span></div><div class="planet-gallery">${X.destinations().map(p=>`<button class="planet-card planet-${esc(p.id)} ${e.destination===p.id?'active':''}" data-explore="travel" data-destination="${esc(p.id)}" aria-pressed="${e.destination===p.id}"><span class="planet-orb" style="--planet-color:${esc(p.color||'#8bbcb5')}"></span><span class="planet-copy"><strong>${esc(p.name)}</strong><small>${esc(p.tagline)}</small></span><span class="planet-visited">${e.destination===p.id?'当前':e.visited.includes(p.id)?'已到访':'出发 ↗'}</span></button>`).join('')}</div><div class="planet-fact"><span>宇宙小知识</span><p id="planet-fact-text">${esc(d.fact)}</p></div><div class="explore-progress"><span>小航已经走了 <strong>${e.steps}</strong> 次</span><span>一起聊过 <strong>${e.interactions}</strong> 次</span></div><p class="footer-hint">星际漫游是本地互动仿真；探索足迹会自动保存。散步只在此页面开启时进行。</p>`;
}
export function mountExploration() { active=true; }
function stateChanged(){api.persist();api.refreshHome();}
function dialogue(text) { const el=document.querySelector('#astro-dialogue-text');if(el)el.textContent=text; }
function refreshProgress() { const e=exp(); const el=document.querySelector('.explore-progress');if(el)el.innerHTML=`<span>小航已经走了 <strong>${e.steps}</strong> 次</span><span>一起聊过 <strong>${e.interactions}</strong> 次</span>`; }
function syncSpots() { document.querySelectorAll('.cabin-hotspot').forEach(el=>el.classList.toggle('selected',el.dataset.spot===exp().spot)); }
function setPose(pose) { const sprite=document.querySelector('#explore-stage .astro-sprite');const img=sprite?.querySelector('img');if(img)img.src=assets+'astronaut_'+pose+'.png';if(sprite)sprite.classList.toggle('waving',pose==='wave'); }
function schedulePatrol() {
 clearTimeout(patrolTimer);
 if(!active||!patrol||traveling)return;
 patrolTimer=setTimeout(()=>{
   if(!active||!patrol||walking||traveling)return schedulePatrol();
   const spots=X.spots(),index=spots.findIndex(s=>s.id===exp().spot);
   move(spots[(index+1)%spots.length].id,true);
 },2400);
}
function finishMove(id) {
 if(!active)return;
 walking=false;
 const message=X.move(exp(),id);dialogue(message);setPose('idle');syncSpots();refreshProgress();stateChanged();
 const stage=document.querySelector('#explore-stage');if(stage)stage.classList.remove('walking');
 if(patrol)schedulePatrol();
}
function move(id,auto=false) {
 if(!active||traveling||walking)return;
 const target=X.spots().find(s=>s.id===id);if(!target)return;
 if(id===exp().spot){if(!auto)talk();if(patrol)schedulePatrol();return;}
 clearTimeout(motionTimer);clearTimeout(waveTimer);clearTimeout(patrolTimer);
 const el=document.querySelector('#explore-stage .astro-sprite');if(!el)return;
 walking=true;
 const from=point(spot()),to=point(target),dx=to.x-from.x;
 const route=typeof X.route==='function'?X.route(exp().spot,id):[target];
 const duration=reduceMotion()?0:Math.min(2000,Math.max(900,Math.hypot(to.x-from.x,to.y-from.y)*55));
 const stage=document.querySelector('#explore-stage');stage.classList.add('walking');
 el.style.setProperty('--walk-duration',duration+'ms');el.classList.toggle('facing-left',dx<0);setPose('walk');
 dialogue('小航正走向'+target.name+'…');
 let current=from;
 const segment=(index)=>{
   if(!active)return;
   if(index>=route.length){finishMove(id);return;}
   const next=point(route[index]),ms=reduceMotion()?0:Math.max(500,Math.hypot(next.x-current.x,next.y-current.y)*45);
   el.style.setProperty('--walk-duration',ms+'ms');el.classList.toggle('facing-left',next.x<current.x);
   requestAnimationFrame(()=>{if(!active)return;el.style.left=next.x+'%';el.style.top=next.y+'%';});
   current=next;motionTimer=setTimeout(()=>segment(index+1),ms+35);
 };
 segment(0);
}
function talk() {
 if(!active||walking||traveling)return;
 clearTimeout(waveTimer);const text=X.talk(exp());dialogue(text);setPose('wave');refreshProgress();stateChanged();
 waveTimer=setTimeout(()=>{if(active&&!walking&&!traveling)setPose('idle');},1400);
}
function travel(id) {
 if(!active||traveling||walking)return;
 const next=X.destinations().find(d=>d.id===id);if(!next)return;
 if(exp().destination===id){dialogue('我们已经在'+next.name+'附近啦，先在小屋里走走吧。');return;}
 clearTimeout(patrolTimer);clearTimeout(waveTimer);traveling=true;
 const stage=document.querySelector('#explore-stage');stage.classList.add('traveling');
 document.querySelectorAll('[data-explore="travel"]').forEach(b=>b.disabled=true);
 dialogue('航向已确认，下一站：'+next.name+'。一起看向舷窗吧！');
 motionTimer=setTimeout(()=>{
   if(!active)return;
   const text=X.travel(exp(),id);traveling=false;stateChanged();
   api.log('星际漫游：抵达'+next.name,'小航与你一起到访了'+next.name+'。');
   const scroll=document.querySelector('.panel-scroll')?.scrollTop||0;
   api.renderPanel();document.querySelector('.panel-scroll').scrollTop=scroll;dialogue(text);schedulePatrol();
 },reduceMotion()?0:1050);
}
export function cancelExploration(){
 active=false;walking=false;traveling=false;patrol=false;
 clearTimeout(motionTimer);clearTimeout(patrolTimer);clearTimeout(waveTimer);
}
export function handleExplorationClick(event) {
 const el=event.target.closest('[data-explore]');
 if(el){
   if(el.dataset.explore==='move')move(el.dataset.spot);
   else if(el.dataset.explore==='talk')talk();
   else if(el.dataset.explore==='travel')travel(el.dataset.destination);
   else if(el.dataset.explore==='patrol'){
     patrol=!patrol;el.classList.toggle('on',patrol);el.setAttribute('aria-pressed',patrol);el.textContent=patrol?'Ⅱ 暂停散步':'▷ 自由散步';
     if(patrol)schedulePatrol();else clearTimeout(patrolTimer);
   }
   return true;
 }
 const stage=event.target.closest('#explore-stage');
 if(stage&&!walking&&!traveling){
   const r=stage.getBoundingClientRect(),x=(event.clientX-r.left)/r.width,y=(event.clientY-r.top)/r.height;
   // Floor taps select a valid authored waypoint; walls and space never teleport the astronaut.
   if(y<.49||y>.85||x<.25||x>.83)return true;
   const candidate=X.spots().reduce((best,s)=>Math.hypot(s.x-x,s.y-y)<Math.hypot(best.x-x,best.y-y)?s:best,X.spots()[0]);
   move(candidate.id);return true;
 }
 return false;
}
