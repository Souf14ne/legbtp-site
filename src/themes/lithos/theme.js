/* ===== Habillage « Lithos » (v2 bis) : lampe qui révèle le sous-sol sur l'accueil ===== */
{
const hero=document.getElementById('lx'),rev=document.getElementById('lx-rev'),ring=document.getElementById('lx-ring');
if(hero&&rev){
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const m={x:0,y:0},s={x:0,y:0};let user=false,box=hero.getBoundingClientRect(),t0=performance.now(),run=false;
 const place=()=>{box=hero.getBoundingClientRect()};
 m.x=s.x=box.width*.3;m.y=s.y=box.height*.7;
 const set=(x,y)=>{for(const el of [rev,ring]){el.style.setProperty('--x',x+'px');el.style.setProperty('--y',y+'px')}};
 addEventListener('resize',place);
 hero.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;user=true;const r=hero.getBoundingClientRect();m.x=e.clientX-r.left;m.y=e.clientY-r.top});
 hero.addEventListener('pointerleave',()=>{user=false});
 const tick=t=>{
  if(!run)return;
  if(!user){const k=(t-t0)/1000;m.x=box.width*(.5+.3*Math.sin(k*.45));m.y=box.height*(.74+.11*Math.sin(k*.9))}
  s.x+=(m.x-s.x)*.1;s.y+=(m.y-s.y)*.1;set(s.x,s.y);requestAnimationFrame(tick)};
 /* l'animation ne tourne que si l'accueil est affiché et visible à l'écran */
 const go=on=>{if(still){set(box.width*.3,box.height*.7);return}if(on&&!run){run=true;place();requestAnimationFrame(tick)}else if(!on)run=false};
 const io=new IntersectionObserver(es=>es.forEach(e=>go(e.isIntersecting)));io.observe(hero);
}
/* page affichée : sert au style (en-tête posé sur l'accueil) */
const mark=()=>{const v=document.querySelector('section[data-view].show');document.documentElement.dataset.v=v?v.dataset.view:''};
const mo=new MutationObserver(mark);document.querySelectorAll('section[data-view]').forEach(x=>mo.observe(x,{attributes:true,attributeFilter:['class']}));mark();
}
