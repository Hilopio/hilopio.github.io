'use strict';
// Sunrise/sunset for Sparrow Hills. Convert UTC solar times to minutes in Moscow.
// NOAA approximation: https://gml.noaa.gov/grad/solcalc/solareqns.PDF
function moscowSun(now){
 const {PI,cos,sin,tan,acos}=Math,rad=PI/180,lat=55.71*rad;
 const day=86400000,midnight=Math.floor((now+3*3600000)/day)*day;
 const year=new Date(midnight).getUTCFullYear(),jan=Date.UTC(year,0,1);
 const g=2*PI*(midnight-jan)/(Date.UTC(year+1,0,1)-jan);
 const eq=229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g));
 const dec=.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)-.002697*cos(3*g)+.00148*sin(3*g);
 const half=4*acos(cos(90.833*rad)/(cos(lat)*cos(dec))-tan(lat)*tan(dec))/rad;
 const noon=720-4*37.55-eq+180;
 return {minute:(now-midnight)/60000+180,rise:noon-half,set:noon+half};
}

// Each palette covers the full screen. Keep the warmest colours near the water.
function skyAt({rise,set},minute){
 const night='0c1430 17254c 263963 667fbc 425988 96b8ff42';
 const day='73bdf1 a8dbf9 d6edfb fff5d4 c0d9eb fffbd29c';
 const keys=[
   [rise-105,night,21],
   [rise-40,'414b81 625a8b 896993 f2a38d 9092b4 ffb978aa',9],
   [rise,'9090cf bdb0df e5c6e0 ffc094 cbbfdd ffe09bdc',4],
   [rise+65,'90b8eb c9ddf6 f3e5ee ffcdb4 e1e9ed fff5bfdf',44],
   [rise+150,day,65],
   [set-150,day,75],
   [set-65,'999fdf c4c5f3 e7d1ef ffc9ae cbbfdd fff0c0dc',91],
   [set,'888ac7 b6afdf d5b3d6 efb39f adaed3 ff975efa',104],
   [set+40,'3e497c 575382 746891 e18e99 8983b0 ffa771bf',105],
   [set+105,night,21]
 ];
 let i=1;
 while(i<keys.length-1 && minute>keys[i][0])i++;
 const [start,a,x]=keys[i-1],[end,b,y]=keys[i];
 const t=Math.max(0,Math.min(1,(minute-start)/(end-start)));
 const blend=(v,w)=>v+(w-v)*t;
 const colors=a.replace(/[a-f0-9]{2}/g,(v,j)=>Math.round(blend(parseInt(v,16),parseInt(b.slice(j,j+2),16))).toString(16).padStart(2,'0'));
 const [top,high,mid,low,river,glow]=colors.split(' ');
 const twilight=Math.min(minute-rise,set-minute);
 const stars=Math.min(1,Math.max(0,(-twilight-18)/72));
 const background='radial-gradient(ellipse 60% 31% at '+blend(x,y).toFixed(1)+'% 91%,#'+glow+',transparent),'+
   'linear-gradient(#'+top+',#'+high+' 33%,#'+mid+' 69%,#'+low+' 87%,#'+river+')';
 return {background,stars,dark:twilight < -27,dimHeader:twilight < -15,lights:twilight < -12};
}
