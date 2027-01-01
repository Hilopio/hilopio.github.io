'use strict';

(() => {
const motion=matchMedia('(prefers-reduced-motion: reduce)')
document.querySelectorAll('.stage').forEach(stage=>{
 const slides=stage.querySelectorAll('.example'),buttons=stage.querySelectorAll('button')
 buttons.forEach((b,i)=>b.onclick=()=>{
  slides.forEach((slide,j)=>slide.hidden=i!==j)
  buttons.forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)))
 })
})
const panoDialog=document.getElementById('panomic')
const samples=[...panoDialog.querySelectorAll('.strip button')]
const preview=panoDialog.querySelector('.sample')
const sampleCaption=panoDialog.querySelector('.viewer p')
let sampleIndex=0
function showSample(index){
 sampleIndex=(index+samples.length)%samples.length
 const b=samples[sampleIndex]
 preview.src=b.querySelector('img').src
 preview.alt=b.dataset.description
 sampleCaption.textContent=b.dataset.description
 samples.forEach((btn,j)=>btn.setAttribute('aria-pressed',String(sampleIndex===j)))
}
samples.forEach((b,i)=>b.onclick=()=>showSample(i))
panoDialog.querySelectorAll('.sample-frame button').forEach(button=>{
 button.onclick=()=>showSample(sampleIndex+Number(button.dataset.step))
})
panoDialog.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return
 e.preventDefault()
 showSample(sampleIndex+(e.key==='ArrowRight'?1:-1))
 if(e.target.closest('.strip'))samples[sampleIndex].focus({preventScroll:true})
})
// Keep the entry URL unchanged. Back dismisses the project, Forward reopens it.
const cards=[...document.querySelectorAll('#works .card')]
function syncProject(){
 const id=history.state?.project
 for(const card of cards){
  const dialog=document.getElementById(card.getAttribute('aria-controls'))
  if(dialog.id!==id){
   if(dialog.open){
    dialog.close()
    // History traversal can reset focus after popstate has finished.
    requestAnimationFrame(()=>{
     if(!document.querySelector('dialog[open]')&&document.activeElement===document.body){
      card.focus({preventScroll:true})
     }
    })
   }
   continue
  }
  if(dialog.open)continue
  const from=card.getBoundingClientRect()
  if(dialog===panoDialog)showSample(sampleIndex)
  dialog.showModal()
  dialog.querySelector('.split').scrollTop=0
  if(motion.matches)continue
  const to=dialog.getBoundingClientRect()
  const x=from.left+from.width/2-to.left-to.width/2
  const y=from.top+from.height/2-to.top-to.height/2
  dialog.animate([
   {transform:'translate('+x+'px,'+y+'px) scale('+Math.min(from.width/to.width,from.height/to.height)+')',opacity:0.25},
   {transform:'none',opacity:1}
  ],{duration:270,easing:'cubic-bezier(.18,.8,.25,1)'})
 }
}
function dismissProject(e){
 e.preventDefault()
 if(history.state?.project)history.back()
}
for(const card of cards){
 const dialog=document.getElementById(card.getAttribute('aria-controls'))
 card.onclick=()=>{
  history.pushState({project:dialog.id},'')
  syncProject()
 }
 dialog.addEventListener('cancel',dismissProject)
 dialog.addEventListener('submit',dismissProject)
 dialog.onclick=e=>{if(e.target===dialog)dismissProject(e)}
 dialog.addEventListener('keydown',e=>{
  if(!e.target.matches('.close')||!['PageDown','PageUp'].includes(e.key))return
  e.preventDefault()
  const body=dialog.querySelector('.split')
  body.scrollBy(0,body.clientHeight*.9*(e.key==='PageDown'?1:-1))
 })
}
window.addEventListener('popstate',syncProject)
syncProject()
})();

(() => {
 const ink='#192237', paper='#fffaf0', violet='#9471ef', teal='#59bdb5', gold='#ffc85c', orange='#ff936a'
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const path=(d,fill='none',width=3,stroke=ink)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
 const dot=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
 const star=(x,y,r)=>`<g transform="translate(${x} ${y}) scale(${r/10})"><g data-pop>${path('M0 -11Q1 -1 10 0Q1 1 0 11Q-1 1 -10 0Q-1 -1 0 -11Z',gold,2.7)}</g></g>`
 const purple='#7150d6'
 const label=(x,y,s,size=19,color=ink)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-size="${size}" stroke="none">${s}</text>`
 const group=(x,y,angle,body)=>`<g transform="translate(${x} ${y}) rotate(${angle})">${body}</g>`
 // The small tail points to the speaker. Coordinates are local to the bubble.
 function bubble(x,y,w,h,body,right=false,angle=0,color=right?purple:paper){
   const outline=path(`M16 0 H${w-16} q16 0 16 16 V${h-16} q0 16 -16 16 H35 l-19 10 3 -10 H16 Q0 ${h} 0 ${h-16} V16 Q0 0 16 0Z`,color)
   return group(x,y,angle,(right?`<g transform="translate(${w} 0) scale(-1 1)">${outline}</g>`:outline)+body)
 }
 const ask=(x,y,w,s,angle=0)=>bubble(x,y,w,42,label(w/2,28,s,19,paper),true,angle)
 const trace=(d,color=purple,width=4)=>`<path data-trace pathLength="1" d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`
 const finish=body=>`<g data-finish>${body}</g>`
 function triangle(height){
   const outline=path('M24 60L59 16L150 60Z','#d4efeb',2.8)
   const marks=height?path('M59 50H69V60','none',2.2):path('M53 65l5 -10M116 65l5 -10','none',2.4)
   const x=height?59:87
   const prompt=document.documentElement.lang==='en'
     ?(height?'Now the altitude':'Draw a median')
     :(height?'А теперь высоту':'Проведи медиану')
   return ask(33,8,198,prompt)+
     bubble(12,59,175,86,outline+label(15,66,'A',14)+label(45,19,'B',14)+label(160,66,'C',14)+
       trace('M59 16L'+x+' 60')+finish(marks+dot(x,60,3.8,gold)+label(x,79,height?'H':'M',14)))+
     star(210,88,10)+star(201,114,5)
 }

 const card=document.querySelector('#works [aria-controls="alice"]')
 const frame=card.querySelector('.drawing')
 let height=false
 function render(animate){
   frame.innerHTML=`<svg class="alice-art" viewBox="0 0 240 160" aria-hidden="true" stroke="${ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${triangle(height)}</svg>`
   if(!animate||reduced.matches)return
   frame.querySelector('[data-trace]').animate([{strokeDasharray:1,strokeDashoffset:1},{strokeDasharray:1,strokeDashoffset:0}],{duration:610,delay:60,easing:'ease-in-out',fill:'backwards'})
   frame.querySelector('[data-finish]').animate([{opacity:0},{opacity:1}],{duration:145,delay:580,fill:'backwards'})
 }
 render(false)
 document.addEventListener('languagechange',()=>render(false))
 card.addEventListener('pointerenter',e=>{
   if(e.pointerType==='touch'||e.relatedTarget?.closest?.('dialog'))return
   height=!height
   render(true)
 })
})();

(() => {
 const ink='#192237', paper='#fffaf0', teal='#59bdb5', orange='#ff936a', yellow='#ffc85c', pale='#c6e7ea'
 const w=96, h=60, stride=72, shift=44, row=32
 const width=w+stride+shift, height=h+row
 // The second row is offset in the source itself. The gap between x=96 and
 // x=116 belongs only to the top right and bottom left in the overlap band.
 const tiles=[
   {x:0, y:0, dx:-20, dy:-19, angle:-6},
   {x:stride, y:0, dx:20, dy:-24.5, angle:5},
   {x:shift, y:row, dx:-20, dy:24.5, angle:4},
   {x:shift+stride, y:row, dx:20, dy:19, angle:-5}
 ]
 // Outline the union of the four crops without revealing unsampled corners.
 const end=w+stride
 const outline=`M4 0 H${end-4} q4 0 4 4 V${row} H${width-4} q4 0 4 4 V${height-4} q0 4 -4 4 H${shift+4} q-4 0 -4 -4 V${h} H4 q-4 0 -4 -4 V4 q0 -4 4 -4 Z`
 // Each cell is anchored at its own dark nucleus, including the ones without matches.
 // Nucleus x, y, semi-axes, tilt, colour. The crop and match layers use the same coordinates.
 const cells={
   a:[82,11,7,5.6,22,orange], b:[85,24,6.5,5.6,-25,teal],
   c:[55,42,8.5,6.2,25,yellow], d:[83,48,8.4,6.4,-19,orange],
   e:[127,43,8,6.6,-21,teal], f:[155,49,7.6,6.4,22,orange],
   g:[126,68,6.8,5.8,-19,yellow], h:[129,81,6.5,5.6,27,teal],
   i:[105.5,46,8,6.4,-32,yellow],
   k:[13,13,11.5,8,31,orange], l:[44,17,15,9.5,-30,teal],
   m:[110,14,12.5,8.5,19,pale], n:[144,17,14.7,9.5,-35,teal],
   o:[60,74,14,9.3,-28,pale], p:[97,76,13.5,8.5,26,orange],
   q:[154,74,14.4,10,25,teal], r:[190,78,13,8,-27,orange],
   s:[20,42,14,9,-30,teal], u:[190,48,12.5,9,24,pale],
   v:[186,13,12,8,-18,orange], z:[20,75,14,10,23,yellow]
 }
 const neighbours=[[0,1,'ab'],[0,2,'cd'],[1,3,'ef'],[2,3,'gh'],[1,2,'i']]
 const matches=neighbours.flatMap(([a,b,ids],pair)=>[...ids].map(id=>({a,b,id,diagonal:pair>=4})))
 const circle=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}"/>`
 const background=`<rect width="${width}" height="${height}" fill="${paper}"/>`
 const field=background+Object.entries(cells).map(([id,[x,y,rx,ry,angle,color]])=>{
   const small=rx<11, nucleus=small?2.45:ry*.43
   return `<g data-cell="${id}" transform="translate(${x} ${y}) rotate(${angle})">
   <ellipse cx="${small ? 0.7 : rx*.22}" cy="0" rx="${rx}" ry="${ry}" fill="${color}" stroke="${ink}" stroke-width="${small ? 1.95 : 2.55}"/>
   ${circle(0,0,nucleus)}${small?'':circle(rx*.68,-.7,1.65)}</g>`
 }).join('')+[[30,25,1.8],[28,6,1.9],[64,27,2.1],[39,54,1.8],[5,30,1.8],[39,39,1.8],
 [103,28,2.2],[129,7,1.9],[160,35,2.2],[144,37,1.8],[89,35,1.6],[65,54,1.9],
 [77,86,2.2],[98,60,1.8],[119,55,1.7],[136,62,1.9],[174,70,1.8],
 [173,43,2.1],[186,64,1.9],[205,37,2],[40,69,2],[202,24,2.2]]
   .map(p=>circle(...p)).join('')

 function illustration(key){
   const parts=tiles.map(({x,y},i)=>`<g data-frame="${i}">
    <clipPath id="${key}-clip-${i}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4.3"/></clipPath>
    <use href="#${key}-source" clip-path="url(#${key}-clip-${i})"/>
    <rect class="edge" x="${x}" y="${y}" width="${w}" height="${h}" rx="4.3" stroke="${ink}" stroke-width="3.2" fill="none"/></g>`).join('')
   const links=matches.map(({a,b,id})=>`<g data-pair="${a}-${b}" data-point="${id}">
    <line stroke="${ink}" stroke-width="2.05"/>${circle(0,0,2.45)}${circle(0,0,2.45)}</g>`).join('')
   return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-26 -42 264 176" aria-hidden="true" stroke-linecap="round">
    <defs><g id="${key}-source">${field}</g></defs>
    ${parts}<g class="links-layer">${links}</g>
    <path class="complete" opacity="0" d="${outline}" stroke="${ink}" stroke-width="3.2" stroke-linejoin="round" fill="none"/></svg>`
 }
 const $=s=>document.querySelector(s)
 const card=$('.featured [aria-controls="primo"]')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')

 function createView(host,key){
   host.innerHTML=illustration(key)
   const frames=[...host.querySelectorAll('[data-frame]')].map(node=>({node,edge:node.querySelector('.edge')}))
   const links=[...host.querySelectorAll('[data-pair]')].map(node=>({
     node,line:node.querySelector('line'),dots:node.querySelectorAll('circle')
   }))
   const complete=host.querySelector('.complete')
   let phase=0, frame=0

   function paint(){
     const progress=phase*phase*(3-2*phase)
     const spread=1-progress
     const matrices=tiles.map(({x,y,dx,dy,angle},i)=>{
       const cx=x+w/2,cy=y+h/2
       const matrix=new DOMMatrix().translate(cx+dx*spread,cy+dy*spread).rotate(angle*spread).translate(-cx,-cy)
       frames[i].node.setAttribute('transform',matrix.toString())
       frames[i].edge.setAttribute('opacity',Math.min(1,spread*2.7))
       return matrix
     })
     links.forEach(({node,line,dots},i)=>{
       const {a,b,id}=matches[i], [x,y]=cells[id]
       const u=matrices[a].transformPoint({x,y}), v=matrices[b].transformPoint({x,y})
       line.setAttribute('x1',u.x); line.setAttribute('x2',v.x)
       line.setAttribute('y1',u.y); line.setAttribute('y2',v.y)
       dots[0].setAttribute('cx',u.x);dots[0].setAttribute('cy',u.y)
       dots[1].setAttribute('cx',v.x);dots[1].setAttribute('cy',v.y)
       node.setAttribute('opacity',Math.min(1,spread*3))
     })
     complete.setAttribute('opacity',Math.max(0,1-spread*5))
   }
   function seek(progress){
     cancelAnimationFrame(frame)
     phase=progress
     paint()
   }
   function move(to,duration,reenter=false){
     cancelAnimationFrame(frame)
     if(reduced.matches)return seek(to)
     // On a very quick return the previous exit may not have painted even
     // one frame. Let the tiles visibly separate before closing the gap.
     const start=performance.now(), from=phase
     const turn=reenter ? Math.min(from,.62) : from
     const lead=(from-turn)*300
     function tick(now){
       const elapsed=Math.max(0,now-start)
       if(elapsed<lead){
         const u=elapsed/lead
         phase=turn+(from-turn)*(1-u*u)
       }else{
         const delta=(elapsed-lead)/duration
         phase=to ? Math.min(1,turn+delta) : Math.max(0,from-delta)
       }
       paint()
       if(elapsed<lead || phase!==to)frame=requestAnimationFrame(tick)
     }
     frame=requestAnimationFrame(tick)
   }
   paint()
   return {move}
 }

 const cover=createView(card.querySelector('.drawing'),'stitch0')
 let hovered=false
 function setHover(next){
   if(next===hovered)return
   hovered=next
   cover.move(next?1:0,next?580:480,next)
 }
 const enter=e=>{if(e.pointerType!=='touch')setHover(true)}
 const leave=e=>{if(e.pointerType!=='touch')setHover(false)}
 card.addEventListener('pointerenter',enter)
 card.addEventListener('pointermove',enter)
 card.addEventListener('pointerleave',leave)
 card.addEventListener('pointercancel',leave)
 window.addEventListener('blur',()=>setHover(false))
 const syncHover=()=>setHover(card.matches(':hover') && matchMedia('(hover:hover)').matches)
 window.addEventListener('focus',syncHover)
 syncHover()

})();

(() => {
 const card=document.querySelector('.featured [aria-controls="panomic"]')
 const samples=[...document.querySelectorAll('#panomic .strip button')]
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const ink='#192237', paper='#fffaf0'
 const path=(d,fill='none',sw=2.6,stroke=ink)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`
 const dot=(x,y,r,c=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
 const wash=c=>`<rect width="176" height="90" fill="${c}"/>`
 // Trace the main structures in the four PRIMO output images, simplifying
 // fine grains and pores so that the texture survives at card size.
 function drawings(){
   let state=729
   const rand=()=>((state=state*16807%2147483647)/2147483647)
   const stains=(n,palette,x,y,w,h,size)=>Array.from({length:n},()=>{
     const r=rand()*size+.8
     return dot((x+rand()*w).toFixed(1),(y+rand()*h).toFixed(1),r.toFixed(1),palette[Math.floor(rand()*palette.length)])
   }).join('')
   const grain=(x,y,r,s,angle,c,stroke=ink)=>`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${r} ${s})"><path d="M-1 .1 Q-.94 -.7 -.58 -.84 L.17 -1 Q.76 -.98 1 -.29 L.91 .51 Q.65 .99 .02 1 L-.62 .83 Q-1 .74 -1 .1Z" stroke="${stroke}" fill="${c}" stroke-width=".2"/></g>`
   const sand='#f3d9b1', grey='#9b9b93', wheat='#dfb985', shale='#40424b'
   const geo=wash(shale)+stains(95,[ink,'#78787a','#ae947f'],0,0,176,90,2.4)+
     [[4,7,10,7,-24,sand],[31,6,9,10,14,grey],[58,7,11,7,0,sand],[90,4,12,8,-9,wheat],[114,9,10,11,28,sand],[143,4,17,9,-14,grey],[168,9,8,7,-38,sand],
     [16,26,12,9,-20,grey],[36,24,7,5,-10,wheat],[66,29,14,12,31,sand],[94,20,8,7,26,grey],[134,28,13,9,20,wheat],[157,31,9,6,-13,sand],
     [1,48,8,11,42,paper],[32,46,13,10,12,sand],[49,39,6,5,-10,grey],[79,45,9,5,39,wheat],[103,46,15,12,-14,sand],[130,46,7,8,34,sand],[159,50,12,7,13,grey],
     [13,65,6,6,0,wheat],[35,64,10,5,24,grey],[59,61,13,8,-17,sand],[94,68,6,11,32,sand],[117,67,10,8,-35,wheat],[147,70,12,9,-16,sand],
     [15,86,13,8,17,sand],[48,86,9,10,-16,wheat],[77,80,10,9,-5,grey],[106,89,6,8,15,grey],[135,90,7,8,37,paper]].map(a=>grain(...a)).join('')+
     path('M163 57H178V90H163Z',ink,0)+stains(25,[ink],0,0,176,90,1.3)
   const boundary='M-1 7Q5 0 25 0L150 -2Q167 1 159 14L155 32L157 53L167 77L146 91L83 79L40 68L11 48Q-1 39 -1 7Z'
   const geoBig=wash(ink)+`<defs><clipPath id="section-profile"><path d="${boundary}"/></clipPath></defs><g clip-path="url(#section-profile)">`+
     wash('#534d50')+
     path('M10 28L37 19L60 23L73 11L87 19L97 0L118 0L102 9L111 22L133 6L129 29L148 23L137 38L151 51L160 49L145 68L153 85L136 75L113 89L96 71L86 81L58 65L27 68L33 56L66 59L77 44L71 32L59 42L53 29L34 31Z','#eac783',0)+
     path('M60 28L76 23L99 41L117 28L127 34L116 47L140 63M79 21L94 10M57 57L90 57L102 70L99 41M135 40L164 30','none',4,'#ffdea6')+
     [[83,44,12,12,20],[81,21,6,4,12],[113,59,9,8,4],[131,44,7,6,-32],[66,60,8,6,25],[51,36,7,9,32],[114,17,7,4,35]].map(a=>grain(...a,'#49464a','#49464a')).join('')+
     stains(90,['#514745','#554e4d','#fee1a2'],39,0,116,85,2.5)+stains(32,['#ecce99','#a08969'],0,2,72,64,1.3)+'</g>'
   const metal=wash('#959ba3')+
     path('M-3 19Q46 10 101 14T179 23V92H0Z','#5a606b',1.8)+
     stains(120,['#434955',ink,'#9b9da1'],0,21,176,37,2.2)+
     [[9,36,6,14,-23],[32,29,5,13,-13],[45,31,7,12,18],[68,27,6,9,-8],[82,40,7,11,15],[104,34,8,19,24],[136,35,6,15,8],[151,31,8,10,31]].map(a=>grain(...a,'#a5a9ae','#353943')).join('')+
     path('M0 54Q31 44 57 53T112 49Q134 42 177 51V90H0Z','#aeb1b6',1.8,'#393c44')+
     path('M0 66Q16 54 46 63T96 59Q109 51 115 56T176 65V90H0Z','#e4e6e9',0)+
     path('M0 91V83L9 85L18 76L22 82L42 81L55 87L78 80L99 84L103 80L123 87L131 82L141 85L160 79L178 84V91Z',ink,1.5)+
     [[9,70,4,5,10],[34,68,16,4,11],[60,70,4,3,7],[79,73,6,4,26],[101,67,7,10,-18],[127,74,8,5,17],[156,69,11,6,-19]].map(a=>grain(...a,ink)).join('')+stains(38,[ink,'#565963'],0,53,176,29,1.6)
   const synth=wash('#4c5059')+stains(70,['#636571','#373f4a'],0,0,176,90,3.8)+
     Array.from({length:11},(_,j)=>Array.from({length:21},(_,k)=>{
       if(rand()<.34)return ''
       const x=Math.round(k*9+rand()*6),y=Math.round(j*9+rand()*6)
       const c=[paper,'#c7cbd3','#eeeff2','#e1e4e8'][Math.floor(rand()*4)]
       return grain(x,y,(2+rand()*2.9).toFixed(1),(1.6+rand()*1.9).toFixed(1),Math.floor(rand()*180),c,'#353a45')
     }).join('')).join('')
   return [geo,geoBig,metal,synth]
 }
 const fields=drawings()
 const stack=document.createElement('span')
 stack.className='pano-stack'
 stack.setAttribute('aria-hidden','true')
 stack.innerHTML=fields.map((field,i)=>`<svg class="pano-slide" viewBox="-3 -3 182 124" stroke-linejoin="round" stroke-linecap="round">
 <defs><clipPath id="pano-window-${i}"><path d="M0 89V6Q0 0 6 0H170Q176 0 176 6V89Z"/></clipPath></defs>
 <rect width="176" height="118" rx="6" fill="${paper}"/>
 <g clip-path="url(#pano-window-${i})">${field}</g>
 ${path('M0 89H176','none',2.7)}
 <rect width="176" height="118" rx="6" fill="none" stroke="${ink}" stroke-width="3.5"/>
 <text x="10" y="109" fill="${ink}" font-family="Inter, sans-serif" font-weight="680" font-size="16" letter-spacing=".1">${samples[i].textContent.trim()}</text>
 ${fields.map((_,j)=>dot(124+j*13,104,3.8,j===i?ink:'#bdc5cc')).join('')}
 </svg>`).join('')
 card.querySelector('.drawing').replaceChildren(stack)
 const slides=[...stack.children]
 const poses=[
  'translate(-3%, 8%) rotate(-5deg)',
  'translate(4%, -1%) rotate(5deg)',
  'translate(-3%, -8%) rotate(-9deg)',
  'translate(1%, -10%) rotate(2deg)'
 ]
 let current=0
 function display(index,direction=1){
   const old=current
   current=index
   slides.forEach((slide,i)=>{
     const depth=(i-current+slides.length)%slides.length
     const previous=slide.style.transform
     slide.getAnimations().forEach(animation=>animation.cancel())
     slide.style.zIndex=slides.length-depth
     slide.style.transform=poses[depth]
     if(reduced.matches || !previous || old===current)return
     if(i===old){
       slide.animate([
         {transform:previous,opacity:1,zIndex:5},
         {transform:`translate(${-24*direction}%, -9%) rotate(${-14*direction}deg) scale(.96)`,opacity:.88,zIndex:5,offset:.46},
         {transform:`translate(${-38*direction}%, -18%) rotate(${-21*direction}deg) scale(.87)`,opacity:0,zIndex:5,offset:.72},
         {transform:poses[depth],opacity:0,zIndex:1,offset:.74},
         {transform:poses[depth],opacity:1,zIndex:slides.length-depth}
       ],{duration:420,easing:'ease-in-out'})
     }else{
       slide.animate([{transform:previous},{transform:poses[depth]}],
        {duration:420,easing:'cubic-bezier(.24,.76,.22,1)'})
     }
   })
 }
 display(0)
 function visibleIndex(){
   const top=slides.findIndex(slide=>{
     const style=getComputedStyle(slide)
     return Number(style.zIndex)>slides.length && Number(style.opacity)>.5
   })
   return top<0?current:top
 }
 function step(direction){
   display((current+direction+slides.length)%slides.length,direction)
 }
 card.addEventListener('pointerenter',e=>{
   if(e.pointerType==='touch'||e.relatedTarget?.closest?.('dialog'))return
   step(1)
 })
 card.addEventListener('keydown',e=>{
   if(e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft','ArrowRight'].includes(e.key))return
   e.preventDefault()
   if(!e.repeat)step(e.key==='ArrowRight'?1:-1)
 })
 card.addEventListener('click',e=>samples[e.detail===0?current:visibleIndex()].click(),true)
})();
