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
// Every visit starts with the original morning scene.
const controls=$('#controls'),trigger=$('#open-controls'),night=$('#night');
const clock=$('#time-of-day'),times=[...controls.querySelectorAll('.times button')];
const birdInput=$('#birds'),speedInput=$('#cable-speed');

function timeLabel(){
 const stop=Number(clock.value);
 clock.setAttribute('aria-valuetext',times[stop].textContent);
 times.forEach((button,i)=>button.classList.toggle('selected',i===stop));
}
function setTime(stop){
 clock.value=stop;
 timeLabel();
 if(stop===3){
   night.showModal();
   play();
 }else{
   hero.dataset.sky=['morning','day','evening'][stop];
 }
}
clock.oninput=timeLabel;
clock.onchange=()=>setTime(Number(clock.value));
times.forEach((button,i)=>button.onclick=()=>setTime(i));
night.querySelector('button').onclick=()=>night.close();
night.onclose=()=>{
 setTime(['morning','day','evening'].indexOf(hero.dataset.sky));
 play();
};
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
 setTime(0);resetBirds();resetSpeed();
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
 if(!controls.open||night.open||night.contains(e.target))return;
 if(controls.contains(e.target)||trigger.contains(e.target))return;
 if(!e.target.closest('header .language,#pause'))closeControls(false);
});

function paint(item,canvas,pitch){
 const {W,H,draw}=item.scene,c=canvas.getContext('2d');
 const cells=draw(item.time,item.birds,item.travel),prev=item.prev;
 const gap=pitch>=5?Math.max(1,Math.round(pitch/10)):pitch===4?.5:pitch===3?.32:pitch===2?.14:0;
 const pad=Math.floor(gap/2);
 if(!prev)c.clearRect(0,0,canvas.width,canvas.height);
 c.fillStyle='#000';
 for(let i=0;i<cells.length;i++){
   const filled=cells[i];
   if(prev?prev[i]===filled:!filled)continue;
   // Mirror the scene for the east-facing panorama.
   const x=(W-1-i%W)*pitch,y=Math.floor(i/W)*pitch;
   if(filled)c.fillRect(x+pad,y+pad,pitch-gap,pitch-gap);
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
     aboutButton.focus({preventScroll:true});
     // Apply this after the browser restores the previous fragment.
     const y=history.state?.profileReturnY;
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
 $('#projects h2').focus({preventScroll:true});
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
 if(!playing||document.hidden||!active||night.open)return;
 stamp=performance.now();timer=setTimeout(tick,80);
}
function tick(){
 const now=performance.now(),dt=Math.min(.18,(now-stamp)/1000);stamp=now;
 item.travel+=dt*item.speed*item.cellsPerPixel;
 item.time+=dt;paint(item,canvas,item.pitch);
 timer=setTimeout(tick,76);
}
$('#pause').onclick=()=>{playing=!playing;play()};

addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(night.open)return;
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
media.addEventListener('change',()=>{playing=!media.matches;play()});
document.addEventListener('visibilitychange',play);
addEventListener('resize',()=>fit(item));
let initialLanguage='ru';
try{if(localStorage.getItem('hilopio.lang')==='en')initialLanguage='en'}catch{}
resetControls();
setLanguage(initialLanguage);
fit(item);play();
syncPanel();
