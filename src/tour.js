import {MathUtils as M} from 'three'
const $=s=>document.querySelector(s)
const labels=['Reveal','Headlights','Profile','Rear','Wheel','Paint','Cockpit','Finale']
const poses=[
// azimuth, elevation, distance, wheel focus, cockpit entry
[0,.79,.13,1.045,0,0],[1,0,.063,.88,0,0],[2,1.57,.105,1,0,0],[3,3.44,.145,.94,0,0],
[3.53,1.78,.19,1,0,0],[4,1.235,.095,1,1,0],[4.62,.93,.14,1,0,0],[5,.68,.16,1,0,0],
[5.38,1.57,.06,.98,0,0],[5.95,1.57,.06,.98,0,1],[6.2,1.57,.06,.98,0,1],
[6.72,1.57,.06,.98,0,0],[7,0,.037,.86,0,0]]
// Shape-preserving cubic tangents keep speed continuous and avoid overshooting a camera stop.
const slopes=poses.map((b,i)=>b.map((v,j)=>{
 if(!i||i===poses.length-1)return 0
 const a=poses[i-1],c=poses[i+1],l=(v-a[j])/(b[0]-a[0]),r=(c[j]-v)/(c[0]-b[0])
 return l*r>0?2*l*r/(l+r):0
}))
export function pose(p){
 let i=1;while(i<poses.length-1&&p>poses[i][0])i++
 let a=poses[i-1],b=poses[i],span=b[0]-a[0],k=M.clamp((p-a[0])/span,0,1)
 return a.slice(1).map((v,j)=>M.lerp(v,b[j+1],k*k*(3-2*k))+span*k*(1-k)*((1-k)*slopes[i-1][j+1]-k*slopes[i][j+1]))
}
export function tour(wake,paint,config){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),rail=$('#rail'),main=$('main'),name=$('#scene'),hint=$('#hint')
 let target=0,p=0,last=-1,was=-1,swatch=-1,override=false,scrolling=false
 const unit=()=>Math.max(1,(document.documentElement.scrollHeight-innerHeight)/7)
 function seek(i){stop();if(i===0)override=false;window.scrollTo({top:M.clamp(i,0,7)*unit(),behavior:'instant'});sync()}
 function sync(){
 let v=M.clamp(scrollY/unit(),0,7)
 if(Math.abs(v-Math.round(v))<.002)v=Math.round(v)
 if(playing||target===v)return
 target=v;scrolling=true;wake()
 }
 let scrubbing=false
 function scrub(e){
   const box=rail.getBoundingClientRect()
   seek(7*M.clamp((e.clientX-box.left-8)/(box.width-16),0,1))
 }
 rail.onpointerdown=e=>{if(e.target===rail){scrubbing=true;rail.setPointerCapture(e.pointerId);scrub(e)}}
 rail.onpointermove=e=>{if(scrubbing)scrub(e)}
 rail.onpointerup=rail.onpointercancel=()=>scrubbing=false
 const dots=labels.map((s,i)=>{
 const b=document.createElement('button');b.title=s;b.ariaLabel='Go to '+s;b.onclick=()=>seek(i);rail.append(b);return b
 })
 window.addEventListener('scroll',sync,{passive:true});window.addEventListener('resize',sync)
 window.addEventListener('keydown',e=>{
 if(document.body.classList.contains('racing')||$('dialog').open||e.altKey||e.metaKey||e.ctrlKey)return
 let d=['ArrowDown','PageDown'].includes(e.key)?1:['ArrowUp','PageUp'].includes(e.key)?-1:0
 if(!d)return
 e.preventDefault();seek(d>0?Math.floor(target+.03)+1:Math.ceil(target-.03)-1)
 })
 let playing=false,elapsed=0,previous=0
 const film=$('#film')
 function update(){
   document.body.classList.toggle('playing',playing)
   film.querySelector('span').textContent=playing?'Pause tour':p>6.98?'Replay':'Play tour'
   film.setAttribute('aria-pressed',playing)
   film.setAttribute('aria-label',film.querySelector('span').textContent)
   $('#pause').textContent=playing?'Ⅱ Pause tour':'▶ Play tour'
 }
 function stop(){
   if(!playing)return
   playing=false;previous=0;update();target=p;wake()
 }
 function play(){
   if(playing)return stop()
   if(p>6.98)p=0
   override=false;playing=true;previous=0;elapsed=p/7*30
   update();wake()
 }
 $('#race').addEventListener('click',stop);film.onclick=play;$('#pause').onclick=play
 for(const event of ['wheel','pointerdown','keydown'])window.addEventListener(event,e=>{
   if(!e.target.closest?.('#film,#pause,#quality,#sound'))stop()
 },{capture:true,passive:true})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 hint.onclick=()=>seek(p>6.85?0:Math.floor(target+.05)+1)
 $('#scene').onclick=()=>seek(p>6.85?0:Math.floor(target+.05)+1)
 $('#again').onclick=()=>seek(7)
 sync()
 return {seek,manual(){override=true},tick(dt){
 if(playing){
 const now=performance.now()
 if(previous)elapsed=Math.min(30,elapsed+Math.min(.28,(now-previous)/1000))
 previous=now
 target=p=elapsed/30*7
 window.scrollTo({top:p*unit(),behavior:'instant'})
 if(elapsed>=30)stop()
 else wake()
 }else if(p!==target){
 const delta=target-p
 p=reduced.matches?Math.round(target):p+M.clamp(delta*(1-Math.exp(-dt*7.5)),-dt*1.75,dt*1.75)
 if(Math.abs(target-p)<.002)p=target
 if(!reduced.matches&&p!==target)wake()
 }
 const index=Math.round(p),moving=scrolling
 scrolling=false
 if(p!==last){
 last=p
 rail.style.setProperty('--s',p/7)
 const transition=Math.abs(index-p)*2
 main.style.transform='translateY('+((index-p)*6)+'vh) scale('+(1-transition*.045)+')'
 main.style.opacity=String(1-M.smoothstep(transition,.5,1))
 $('#halo').style.transform='translate(-50%,-50%) scale('+(1+.075*Math.sin(p*Math.PI))+')'
 if(index!==was){

 was=index
 dots.forEach((b,i)=>{b.classList.toggle('past',i<index);b.setAttribute('aria-current',i===index?'step':'false')})
 name.innerHTML='<b>0'+(index+1)+'</b><span> / 08</span><i></i>'+labels[index];update()
 hint.textContent=index===7?'Replay':'Scroll to explore'
 $('h1').textContent=['LaFerrari','Ignition','Profile','Aero','Wheel','Finish','Cockpit','VELOCITY'][index]
 const quote=config.raceQuotes[index]
 const caption=$('main small')
 caption.classList.toggle('raceLine',Boolean(quote))
 caption.textContent=quote?'“'+quote+'”':index===0?'By '+config.profile.name:index===4?'Wheel detail':'Driver view'
 document.body.classList.toggle('finale',index===7)
 let spec=$('#spec')
 spec.replaceChildren()
 const showPrice=index===0||index===5||index===7
 spec.classList.toggle('price',showPrice)
 if(showPrice||(index>=1&&index<=3)){
 const [label,value]=showPrice?[config.price.label,config.price.value]:config.profile.rows[index-1]
 const title=document.createElement('b')
 title.textContent=value
 spec.append(title,label)
 }
 }
 if(p>=4.42&&p<=5.37){
 const n=Math.min(4,Math.floor((p-4.42)/.19))
 if(n!==swatch&&!override)paint(n)
 swatch=n
 }else{swatch=-1}
 }
 return {p,index,moving,playing,pose:pose(p)}
 }}
}
