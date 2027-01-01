'use strict';
// A single logical pixel is shared by the skyline, the vehicles and the water.
function landscape(W=512){
 const H=134,{sin,cos,round,floor,abs,max,min,sqrt}=Math,TAU=2*Math.PI;
 // Expand the two banks and the span between them, never the individual sprites.
 const extra=W-512,L=round(extra*.32),R=round(extra*.77),span=256+R-L;
 const mapX=x=>x<182+L?x-L:x>438+R?x-R:182+(x-182-L)*256/span;
 const bg=new Uint8Array(W*H),frame=bg.slice(),fg=bg.slice(),front=[],moving=[];
 const mask=new Uint8Array(W*H);
 let g=bg,t=0,seed=1459,birdCount=3,cableOffset=0,lights=false;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function dot(x,y,c=1){
   x=round(x);y=round(y);
   if(x>=0&&x<W&&y>=0&&y<H){g[y*W+x]=c;if(g===fg)mask[y*W+x]=1;}
 }
 function bar(x,y,w,h=1,c=1){
   x=round(x);y=round(y);w=round(w);h=round(h);
   const a=max(0,x),b=min(W,x+w);
   if(a>=b)return;
   for(let j=max(0,y);j<min(H,y+h);j++){g.fill(c,j*W+a,j*W+b);if(g===fg)mask.fill(1,j*W+a,j*W+b);}
 }
 function line(x,y,X,Y,c=1){
   const n=max(1,Math.ceil(max(abs(X-x),abs(Y-y))));
   for(let j=0;j<=n;j++)dot(x+(X-x)*j/n,y+(Y-y)*j/n,c);
 }
 function box(x,y,w,h,fill=0){
   bar(x,y,w,h,fill);bar(x,y,w);bar(x,y+h-1,w);bar(x,y,1,h);bar(x+w-1,y,1,h);
 }
 function sprite(x,y,s){
   s.forEach((row,j)=>{for(let i=0;i<row.length;i++){
     if(row[i]==='#')dot(x+i,y+j);
     else if(row[i]==='o')dot(x+i,y+j,0);
   }});
 }
 function cloud(x,y,size=0){
   if(size===0){sprite(x,y,['......####','....##....##','..##........###','.#.............#','#####..##########']);return}
   sprite(x,y,['...........#####','..........#.....##','......####........#','.....#.............####','..###..................#','.#......................##','#########..########..######']);
 }
 // Small, staggered formations. Adding birds leaves the earlier ones in place.
 function gulls(x,y){
   const lane=W-4;
   const pattern=[0,-4,2,-2,3];
   moving.push(()=>{
     for(let i=0;i<birdCount;i++){
       const group=floor(i/5),k=i%5;
       const start=group===0?x:x+round(lane*((group*.618034)%1));
       const a=2+((round(start-2+t*3.1-k*10)%lane+lane)%lane);
       const b=round((group===0?y:9+(group*11)%16)+pattern[k]+2*sin(t*.71+i*1.2));
       if(g[b*W+a]||g[(b+1)*W+a]||g[(b-1)*W+a])continue;
       const wing=sin(t*5.1+i*2.7)>.66?-1:1;
       dot(a,b);for(const s of [-1,1]){dot(a+s,b-wing);dot(a+2*s,b-wing)}
     }
   });
 }
 const west=[182+L,29,6],east=[438+R,47,6]; // x, cable height, half-width of rollers
 function support([x,y,r],b){
   // A narrow tube steps out at the sleeve above the wider base.
   const joint=b-12;
   box(x-1,y+2,3,joint-y-1);
   box(x-2,joint,5,b-joint);
   box(x-3,b-1,7,3);bar(x-4,b+1,9);
   // Maintenance rail above the cable, paired rollers below.
   bar(x-3,y-4,7);
   bar(x,y-3,1,4);
   for(const s of [-1,1]){
     dot(x+3*s,y-1);
     line(x+s,y+5,x+4*s,y+2);
     for(let i=2;i<=r;i+=2)dot(x+i*s,y+1);
   }
   bar(x-r,y+2,2*r+1);
 }
 function cable(knots,sag,step,offset){
   function height(x){
     let i=1;while(i<knots.length-1&&knots[i][0]<x)i++;
     const [a,y,startRollers=0]=knots[i-1],[b,z,endRollers=0]=knots[i];
     if(i===1||i===knots.length-1)return y; // level station tracks
     // The rope runs flat over each bank of rollers.
     const left=a+startRollers,right=b-endRollers;
     const f=max(0,min(1,(x-left)/(right-left)));
     return round(y+f*(z-y)+sag*4*f*(1-f)*((right-left)/175));
   }
   const first=knots[0][0],last=knots.at(-1)[0];
   for(let i=first;i<last;i++)line(i,height(i),i+1,height(i+1));
   // Only the cabin outline and its enclosed white cells occlude scenery.
   const car=['...####','....#','...#','..#####','.#######','#ooo#ooo#','#ooo#ooo#','#ooo#ooo#','#########','.#ooooo#','..#####'];
   const w=9;
   moving.push(()=>{
     const advance=round(offset+cableOffset);
     const u=(advance%step+step)%step;
     for(let x=first+u;x<=last;x+=step){
       const y=height(x);
       const a=x-(w-1)/2;
       sprite(a,y,car);
       if(lights){
         bar(a+1,y+5,3,3,2);
         bar(a+5,y+5,3,3,2);
       }
     }
   });
 }
 // Rows of overlapping crowns hide the foot of the university. Each new
 // contour masks the one behind it, without outlining every individual tree.
 function hills(){
   let state=89;
   function rand(n){state=(Math.imul(state,1664525)+1013904223)>>>0;return floor(state/4294967296*n)}
   // Mask the whole slope, but ink just a few adjacent crowns at a time.
   function canopy(a,b,base,radius,crest=false){
     const top=new Int16Array(W).fill(H),centers=[];
     for(let x=a;x<=b+radius;x+=radius*2-2+rand(2)){
       const r=radius+rand(2),cy=round(base(x))+r+rand(3)-1;
       centers.push(x);
       for(let i=max(a,x-r,0);i<=min(b,x+r,W-1);i++){
         top[i]=min(top[i],cy-round(sqrt((r+.1)**2-(i-x)**2)));
       }
     }
     const ink=new Uint8Array(W);
     for(let k=crest?0:rand(3);k<centers.length;){
       const end=min(centers.length-1,k+(crest?2+rand(4):rand(3)));
       ink.fill(1,max(0,centers[k]-radius+1),min(W,centers[end]+radius));
       const gap=1+rand(3);
       k=end+1+(crest?1:gap);
     }
     // Keep the university seated on the ridge, even across a gap in the foliage.
     if(base===ridge)ink.fill(1,28+L,124+L);
     let prev;
     for(let i=max(0,a);i<=min(b,W-1);i++){
       const y=top[i];
       if(y<shore[i])bar(i,y-1,1,shore[i]-y+1,0);
       if(!ink[i]||y>=shore[i]){prev=undefined;continue}
       if(prev===undefined)dot(i,y);else line(i-1,prev,i,y);
       prev=y;
     }
   }
   // Screen coordinates shared by both banks, the channel and the wake.
   const sigmoid=u=>1/(1+Math.exp(-u));
   const far=x=>78+34*(1-sigmoid((mapX(x)-134)/59));
   // The foreground channel centers at row 127, leaving room for the wake.
   const near=x=>86+56*(1-sigmoid((mapX(x)-288)/46));
   const water=x=>(far(x)+near(x))*.5;
   const shore=Array.from({length:W},(_,x)=>round(far(x)));
   for(let x=0;x<W;x++){
     const y=shore[x];
     dot(x,y);
     if(x>=155+L&&x<420+R&&(x>355+R||sin(x*.09)+.6*cos(x*.17)>-.65)){
       const crown=round(y-5+sin(x*.085)+.8*cos(x*.178)+.92*cos(x*.42)+.45*sin(x*.71));
       dot(x,crown);
     }
   }
   // The open five-cell tier sits on the existing seven-cell tier.
   const tower=msuGrid.slice();
   tower.splice(13,3,...['#####','#...#','#...#'].map(row=>'.'.repeat(38)+row+'.'.repeat(38)));
   sprite(36+L,3,tower);

   const slope=x=>44+29*sigmoid((mapX(x)-208)/41)+1.4*sin((x-L)/19);
   // Lower just the first row of crowns over the facade, blending back into the hill.
   const ridge=x=>{
     const dx=abs(x-76-L);
     const blend=max(0,min(1,(60-dx)/22));
     return slope(x)*(1-blend)+blend*48;
   };
   // Align rows with the waterline and let them disappear into the crest.
   const rowsEnd=round(182+L+121*span/256);
   canopy(-1,rowsEnd,ridge,5,true);
   for(const [offset,radius] of [[47,5],[35,6],[23,6],[11,7]]){
     const layer=x=>far(x)-offset+1.2*sin(x*.047+offset);
     let end=0;
     while(end<rowsEnd&&layer(end)>ridge(end)+7)end++;
     canopy(-1,end-1,layer,radius);
   }
   for(let x=0;x<178+L;x++){
     const y=shore[x],h=round(4-3*x/(178+L));
     bar(x,y-h,1,h,0);dot(x,y-h);
     if(x%11===1&&h>2)bar(x,y-h,1,h);
   }
   support(west,69);
   // The near bank masks the boat as it rounds the bend.
   g=fg;
   for(let x=0;x<W;x++){
     const y=round(near(x));shore[x]=H;
     const h=min(14,max(0,(mapX(x)-285)/12));
     const cap=min(y,round(y-h+.8*sin(x*.3)+1.2*cos(x*.1)));
     bar(x,cap,1,H-cap,0);
     if(mapX(x)>320)dot(x,cap);
     dot(x,y);
   }
   canopy(354+R,W+10,x=>87-19*sigmoid((x-R-390)/10)+1.4*sin(x*.08)-3*sigmoid((x-R-447)/6),5,true);

   canopy(359+R,W+10,x=>near(x)+1+2*cos(x*.061),5);
   canopy(238+L,W+10,x=>near(x)+10+1.2*sin(x*.06),6);
   canopy(256+L,W+10,x=>near(x)+25+1.1*sin(x*.043),7);
   canopy(307+L,W+10,x=>near(x)+41+1.3*sin(x*.056),7);
   canopy(371+L,W+10,x=>near(x)+55+1.1*sin(x*.05),6);
   support(east,91);
   riverBoat(far,near,water);
 }
 function riverBoat(far,near,water){
   const marks=[];
   for(let y=79;y<H-1;y+=3){
     for(let x=floor(random()*19);x<430+R;x+=13+floor(random()*31)){
       if(y>far(x)+2&&y<near(x)-2)marks.push([x,y,1+floor(random()*6),random()*TAU]);
     }
   }
   // Precompute travel time along the projected mid-channel, including
   // the slower apparent speed of the distant boat. Exit behind the trees.
   const route=[];
   for(let x=-32;x<413+R;){
     route.push(round(x));
     const speed=1.6+.062*(near(x)-far(x));
     x+=speed/12;
   }
   const period=route.length/12,start=route.indexOf(183+L)/12;
   moving.push(()=>{
     const x=route[floor(((t+start)%period)*12)];
     // Projected depth falls continuously, even where the channel widens.
     const surface=water(x),y=round(surface);
     const depth=max(0,min(1,(surface-84)/43));
     const length=round(13+26*depth),a=x-floor(length/2);
     const hull=round(2+1.4*depth),windows=round(1.3+2*depth),cabin=round(1+1.8*depth);
     const deck=y-hull,roof=deck-windows-1;
     const stern=a+round(length*.12),bow=a+length-1-round(length*.21);
     const cabinFront=bow-1,cabinBack=cabinFront-round(length*.29);
     // Keep the ripples from visually merging with the boat as it passes.
     for(const [px,py,w,p] of marks){
       const left=round(px+sin(t*.72+p)),n=round(w*(.63+.54*sin(t*.9+p)));
       if(n<=0)continue;
       if(py>y+1||py<roof-cabin-2||left+n<a-1||left>a+length)bar(left,py,n);
       else {
         const [lo,hi]=py>=deck-1?[a-1,a+length]:py>=roof-1?[stern-2,bow+2]:[cabinBack-2,cabinFront+2];
         for(let i=left;i<left+n;i++)if(i<lo||i>hi)dot(i,py);
       }
     }
     if(x>376+R)return; // Behind the wooded point until the next pass.
     const trail=round(length*.72);
     for(let j=2;j<=trail;j++){
       if((j+floor(t*4))%9>4)continue;
       const v=round(water(x-j)),r=round(1+j*.10);
       dot(a-j,v+r);if(j>4)dot(a-j,v-r);
     }
     // Stepped bow, white freeboard, long glazed passenger deck, low wheelhouse.
     for(let k=0;k<=hull;k++){
       const left=a+round(k*.45),right=a+length-1-k;
       bar(left,deck+k,right-left+1,1,k===0||k===hull?1:0);
       dot(left,deck+k);dot(right,deck+k);
     }
     box(stern,roof,bow-stern+1,windows+2);
     if(lights)bar(stern+1,roof+1,bow-stern-1,windows,2);
     const panes=min(6,floor((bow-stern)/2));
     for(let j=1;j<panes;j++)bar(stern+round((bow-stern)*j/panes),roof+1,1,windows);
     bar(stern-1,roof,bow-stern+3);
     box(cabinBack,roof-cabin-1,cabinFront-cabinBack+1,cabin+2);
     bar(round((cabinFront+cabinBack)*.5),roof-cabin,1,cabin);
     bar(cabinBack-1,roof-cabin-1,cabinFront-cabinBack+3);
   });
 }
 // Clear only the covered boarding bays before drawing the moving cabins.
 const hillX=124+L,hillY=45,riverX=462+R,riverY=74;
 function platforms(){
   bar(hillX+21,hillY+1,10,15,0);
   bar(riverX+3,riverY+1,11,14,0);
   line(riverX+4,riverY+1,riverX+7,riverY+15);
 }
 function hillStation(x,y){
   // Timber diagonals meet at the waist of the glazed facade.
   box(x,y,21,17);
   for(let i=0;i<20;i+=10){
     for(const side of [0,10]){
       line(x+i+side,y,x+i+5,y+8);
       line(x+i+5,y+8,x+i+side,y+16);
     }
   }
   bar(x,y+8,21);
   bar(x-1,y-2,32,2,0);
   bar(x-1,y-2,29);bar(x+28,y-1,3);
   bar(x-1,y,32);dot(x-1,y-1);
   box(x,y+16,31,3);
   box(x+2,y+18,24,3);
   bar(x-1,y+20,29);
 }
 function riverStation(x,y){
   // Cantilever above the open platform and recessed lower floor.
   box(x+14,y,22,16);
   bar(x+17,y,1,16);
   bar(x+21,y+5,15);
   for(let i=21;i<35;i+=5)bar(x+i,y+5,1,10);
   box(x+3,y-2,33,3);
   box(x,y+15,36,3);
   box(x+3,y+17,30,5);
   for(let i=7;i<32;i+=5)bar(x+i,y+18,1,3);
   bar(x+1,y+21,35);
 }
 cloud(237+L,17,1);cloud(400+R,24);gulls(round(305+(L+R)/2),26);
 if(extra>185)cloud(round(L*.55),23);
 hills();
 // The cable lies in front of the woods and behind the two station roofs.
 moving.push(()=>{for(const i of front)frame[i]=fg[i]});
 platforms();
 // Both endpoints lie a full cabin width behind the front walls.
 cable([[hillX+12,hillY+4],[hillX+33,hillY+4],west,east,
        [riverX+1,riverY+3],[riverX+22,riverY+3]],10*256/span,round(span/5),14);
 for(let i=0;i<fg.length;i++)if(mask[i])front.push(i);
 return {W,H,draw(time,birds=3,travel=time,lit=false){
   birdCount=birds;cableOffset=travel;lights=lit;
   frame.set(bg);g=frame;t=time;
   for(const f of moving)f();
   hillStation(hillX,hillY);riverStation(riverX,riverY);
   return frame;
 }};
}
