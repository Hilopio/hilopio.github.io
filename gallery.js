'use strict';
const $=s=>document.querySelector(s);
const media=matchMedia('(prefers-reduced-motion: reduce)');
let playing=!media.matches,active=true,stamp=0,timer;
const hero=$('#site'),figure=$('figure'),canvas=$('canvas');
// The Russian HTML also works without JavaScript. Only leaf text and
// localized attributes change so links and layout stay intact.
const languages=document.querySelectorAll('[data-language]');
const localized=[];
for(const [key,attribute] of [['en',null],['en-label','aria-label'],['en-content','content'],['en-title','title'],['en-description','data-description']]){
 for(const el of document.querySelectorAll('[data-'+key+']')){
   const ru=attribute?el.getAttribute(attribute):el.textContent;
   const en=el.getAttribute('data-'+key);
   localized.push({el,attribute,ru,en});
 }
}
function setLanguage(lang){
 document.documentElement.lang=lang;
 for(const entry of localized){
   const {el,attribute}=entry;
   if(attribute)el.setAttribute(attribute,entry[lang]);
   else el.textContent=entry[lang];
 }
 for(const button of languages)button.setAttribute('aria-pressed',String(button.dataset.language===lang));
 pauseLabel();
 timeLabel();
 document.dispatchEvent(new Event('languagechange'));
}
for(const button of languages){
 button.onclick=()=>{
   const lang=button.dataset.language;
   setLanguage(lang);
   try{localStorage.setItem('hilopio.lang',lang)}catch{}
 };
}
const item={scene:null,time:0,prev:null,travel:0};
const controls=$('#controls'),trigger=$('#open-controls');
const clock=$('#time-of-day'),readout=$('#sky-clock');
const liveButton=$('#sky-now'),cycleButton=$('#sky-cycle');
const birdInput=$('#birds'),speedInput=$('#cable-speed');
let skyMode='live',sun,minute=0,skyTimer,cycleStart,cycleMinute,heroVisible=true;

function timeLabel(){
 const pad=n=>String(n).padStart(2,'0');
 const t=Math.floor(minute);
 readout.textContent=pad(Math.floor(t/60))+':'+pad(t%60);
 clock.setAttribute('aria-valuetext',readout.textContent+(document.documentElement.lang==='en'?' MSK':' МСК'));
}
function drawSky(){
 const sky=skyAt(sun,minute);
 hero.style.background=sky.background;
 hero.style.setProperty('--stars',sky.stars.toFixed(3));
 hero.classList.toggle('dark-sky',sky.dark);
 hero.classList.toggle('dim-header',sky.dimHeader);
 if(item.lights!==sky.lights){
   item.lights=sky.lights;
   if(item.scene)paint(item,canvas,item.pitch);
 }
 clock.value=Math.floor(minute);
 timeLabel();
}
function updateSky(){
 clearTimeout(skyTimer);
 if(skyMode==='live'){
   sun=moscowSun(Date.now());
   minute=sun.minute;
   clock.style.setProperty('--rise',sun.rise/14.4+'%');
   clock.style.setProperty('--set',sun.set/14.4+'%');
   if(!document.hidden)skyTimer=setTimeout(updateSky,60000-Date.now()%60000+10);
 }else if(skyMode==='cycle'){
   minute=(cycleMinute+(performance.now()-cycleStart)*1440/24000)%1440;
   if(!document.hidden&&heroVisible)skyTimer=setTimeout(updateSky,40);
 }
 drawSky();
}
function setSkyMode(mode,value=minute){
 skyMode=mode;
 minute=value;
 const fast=mode==='cycle';
 if(fast){cycleStart=performance.now();cycleMinute=minute}
 liveButton.setAttribute('aria-pressed',String(mode==='live'));
 cycleButton.setAttribute('aria-pressed',String(fast));
 cycleButton.firstElementChild.hidden=fast;
 cycleButton.lastElementChild.hidden=!fast;
 updateSky();
}
clock.oninput=()=>setSkyMode('manual',clock.valueAsNumber);
for(const button of controls.querySelectorAll('[data-minute]')){
 button.onclick=()=>setSkyMode('manual',Number(button.dataset.minute));
}
liveButton.onclick=()=>setSkyMode('live');
cycleButton.onclick=()=>setSkyMode(skyMode==='cycle'?'manual':'cycle');

function bindNumber(input,key,precision){
 const minus=input.previousElementSibling,plus=input.nextElementSibling;
 const min=Number(input.min),max=Number(input.max);
 function update(value){
   const clamped=Math.max(min,Math.min(max,value));
   item[key]=Number(clamped.toFixed(precision));
   minus.disabled=item[key]===min;
   plus.disabled=item[key]===max;
   if(key==='birds'&&item.scene)paint(item,canvas,item.pitch);
 }
 function commit(){
   if(Number.isFinite(input.valueAsNumber))update(input.valueAsNumber);
   input.value=item[key];
 }
 input.oninput=()=>{if(Number.isFinite(input.valueAsNumber))update(input.valueAsNumber)};
 input.onblur=commit;
 input.onchange=commit;
 input.onkeydown=e=>{if(e.key==='Enter')input.blur()};
 minus.onclick=()=>{update(item[key]-1);input.value=item[key]};
 plus.onclick=()=>{update(item[key]+1);input.value=item[key]};
 return ()=>{input.value=input.defaultValue;commit()};
}
const resetBirds=bindNumber(birdInput,'birds',0);
const resetSpeed=bindNumber(speedInput,'speed',1);
function resetControls(){
 setSkyMode('live');resetBirds();resetSpeed();
}
$('#reset-controls').onclick=resetControls;

function closeControls(restoreFocus=true){
 if(!controls.open)return;
 controls.close();
 trigger.setAttribute('aria-expanded','false');
 if(restoreFocus)trigger.focus({preventScroll:true});
}
trigger.onclick=()=>{
 trigger.setAttribute('aria-expanded','true');
 controls.show();
};
$('#close-controls').onclick=()=>closeControls();
document.addEventListener('click',e=>{
 if(!controls.open)return;
 if(controls.contains(e.target)||trigger.contains(e.target))return;
 if(!e.target.closest('header .language,#pause'))closeControls(false);
});

function paint(item,canvas,pitch){
 const {W,H,draw}=item.scene,c=canvas.getContext('2d');
 const cells=draw(item.time,item.birds,item.travel,item.lights),prev=item.prev;
 const gap=pitch>=5?Math.max(1,Math.round(pitch/10)):pitch===4?.5:pitch===3?.32:pitch===2?.14:0;
 const pad=Math.floor(gap/2);
 if(!prev)c.clearRect(0,0,canvas.width,canvas.height);
 c.fillStyle='#000';
 for(let i=0;i<cells.length;i++){
   const filled=cells[i];
   if(prev?prev[i]===filled:!filled)continue;
   // Mirror the scene for the east-facing panorama.
   const x=(W-1-i%W)*pitch,y=Math.floor(i/W)*pitch;
   if(filled){
     c.fillStyle=filled===2?'#ffde81':'#000';
     c.fillRect(x+pad,y+pad,pitch-gap,pitch-gap);
   }
   else c.clearRect(x,y,pitch,pitch);
 }
 if(prev)prev.set(cells);else item.prev=cells.slice();
}
function fit(item){
 const width=figure.clientWidth;
 const dpr=window.devicePixelRatio||1;
 // Keep cell size independent of the number of visible rows.
 const cellHeight=innerHeight*.00175;
 const columns=Math.max(512,Math.min(1536,Math.round(width/cellHeight/16)*16));
 if(item.scene?.W!==columns)item.scene=landscape(columns);
 const {W,H}=item.scene;
 // Integrate in grid cells using the actual size of one cell in CSS pixels.
 item.cellsPerPixel=W/width;
 const exact=width*dpr/W;
 item.pitch=Math.min(8,Math.max(3,Math.ceil(exact)));
 item.prev=null;
 canvas.width=item.pitch*W;canvas.height=item.pitch*H;
 paint(item,canvas,item.pitch);
}

const panel=$('#about'),aboutButton=$('#open-about'),bio=$('#bio');
const splitView=matchMedia('(min-width:981px)');
function sizeAside(){
 const width=bio.clientWidth-parseFloat(getComputedStyle(bio).paddingInlineStart)*2;
 bio.style.setProperty('--fit',Math.min(1,innerWidth*.445/width));
}
function syncPanel(){
 closeControls(false);
 const show=location.hash==='#about'||location.hash==='#skills';
 aboutButton.setAttribute('aria-expanded',String(show));
 aboutButton.inert=show;
 $('.page').inert=show;
 if(!show){
   if(panel.open){
     panel.close();
     const y=history.state?.profileReturnY;
     const toProjects=location.hash==='#projects'&&!Number.isFinite(y);
     (toProjects?$('#projects h2'):aboutButton).focus({preventScroll:true});
     // Apply this after the browser restores the previous fragment.
     if(Number.isFinite(y))requestAnimationFrame(()=>{
       if(!panel.open)window.scrollTo({top:y,behavior:'instant'});
     });
   }
   return;
 }
 if(!panel.open){
   if(window.scrollY)window.scrollTo({top:0,behavior:'instant'});
   sizeAside();
   if(splitView.matches)panel.show();
   else panel.showModal();
 }
 panel.scrollTop=location.hash==='#skills'?$('#skills').offsetTop-$('.sheet-heading').offsetHeight:0;
}
aboutButton.onclick=()=>{
 history.replaceState({...history.state,profileReturnY:window.scrollY},'');
 history.pushState({fromCard:true},'', '#about');
 syncPanel();
};
// A restored #projects URL may belong to a visitor who scrolled back up.
// Only an explicit click should scroll past the open profile.
$('.scroll').addEventListener('click',e=>{
 if(!panel.open||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
 e.preventDefault();
 history.pushState(null,'','#projects');
 syncPanel();
 $('#projects').scrollIntoView();
});
function closePanel(){
 if(history.state?.fromCard)history.back();
 else{
   history.replaceState(null,'',location.href.split('#')[0]);
   syncPanel();
 }
}
$('#close-about').onclick=closePanel;
panel.addEventListener('cancel',e=>{e.preventDefault();closePanel()});
panel.addEventListener('click',e=>{
 if(e.target===panel&&e.clientX>=panel.getBoundingClientRect().right)closePanel();
});
document.addEventListener('click',e=>{
 if(!panel.open||!splitView.matches||panel.contains(e.target))return;
 if(!e.target.closest('button,a'))closePanel();
});
splitView.addEventListener('change',()=>{
 if(!panel.open)return;
 const top=panel.scrollTop;
 panel.close();
 syncPanel();
 panel.scrollTop=top;
});
addEventListener('hashchange',syncPanel);
addEventListener('popstate',syncPanel);
addEventListener('resize',()=>{if(panel.open)sizeAside()});
document.fonts.ready.then(()=>{if(panel.open)sizeAside()});
let clearContactFeedback=()=>{};
for(const button of document.querySelectorAll('.contact-pair button')){
 const address=button.previousElementSibling.getAttribute('href').replace(/^mailto:/,'');
 const tip=button.nextElementSibling;
 let reset;
 button.onclick=async()=>{
   try{
     await navigator.clipboard.writeText(address);
   }catch{
     window.prompt(document.documentElement.lang==='ru'?'Скопируй адрес':'Copy address',address);
     return;
   }
   clearContactFeedback();
   button.classList.add('copied');
   tip.textContent=document.documentElement.lang==='ru'?'Скопировано':'Copied';
   clearContactFeedback=()=>{
     clearTimeout(reset);
     button.classList.remove('copied');
     tip.textContent=address;
   };
   reset=setTimeout(clearContactFeedback,1500);
 };
}

function pauseLabel(){
 const b=$('#pause');
 const label=document.documentElement.lang==='en'
   ?(playing?'Pause animation':'Play animation')
   :(playing?'Остановить анимацию':'Запустить анимацию');
 b.setAttribute('aria-label',label);
 b.title=label;
 b.querySelector('path').setAttribute('d',playing?'M12 10.5h2.5v11H12zm5.5 0H20v11h-2.5z':'M12.5 9.5L23 16l-10.5 6.5z');
}
function play(){
 pauseLabel();
 clearTimeout(timer);
 if(!playing||document.hidden||!active)return;
 stamp=performance.now();timer=setTimeout(tick,80);
}
function tick(){
 const now=performance.now(),dt=Math.min(.18,(now-stamp)/1000);stamp=now;
 item.travel+=dt*item.speed*item.cellsPerPixel;
 item.time+=dt;paint(item,canvas,item.pitch);
 timer=setTimeout(tick,76);
}
$('#pause').onclick=()=>{
 playing=!playing;
 // Resume only a cycle paused here. A choice in the panel takes precedence.
 if(!playing&&skyMode==='cycle')setSkyMode('paused');
 else if(playing&&skyMode==='paused')setSkyMode('cycle');
 play();
};

addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;

 if(controls.open&&e.key==='Escape'){closeControls();return}
 if(panel.open){
   if(splitView.matches&&e.key==='Escape')closePanel();
   return;
 }
 if(e.code==='Space'&&e.target===document.body){e.preventDefault();$('#pause').click()}
});
// The canvas may just touch the viewport without any visible pixels.
new IntersectionObserver(([entry])=>{
 active=entry.intersectionRatio>=.01;
 play();
},{threshold:.01}).observe(figure);
new IntersectionObserver(([entry])=>{
 heroVisible=entry.isIntersecting;
 if(skyMode==='cycle')updateSky();
}).observe(hero);
media.addEventListener('change',()=>{playing=!media.matches;play()});
document.addEventListener('visibilitychange',play);
document.addEventListener('visibilitychange',updateSky);
addEventListener('resize',()=>fit(item));
let initialLanguage='ru';
try{if(localStorage.getItem('hilopio.lang')==='en')initialLanguage='en'}catch{}
resetControls();
setLanguage(initialLanguage);
fit(item);play();
syncPanel();
