import * as T from 'three'
import {fit,identify,validate,V,loadAsset} from './model.js'
import {finishes} from './materials.js'
import {studio} from './render.js'
const $=id=>document.getElementById(id),cfg=window.VELOCITY,notes=[],chapters=['Ignition','Orbit','Paint','Cockpit','Finale']
const dialog=document.querySelector('dialog'),reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
const ease=x=>.5-.5*Math.cos(Math.PI*T.MathUtils.clamp(x,0,1)),PI=Math.PI
function button(holder,text,run,title=text){
 let b=document.createElement('button');b.textContent=text;b.title=title;b.setAttribute('aria-label',title);b.onclick=()=>{sound('click');run()};holder.append(b);return b
}
function open(title,lines=[]){
 document.querySelector('h2').textContent=title;$('content').replaceChildren()
 lines.forEach(t=>{let p=document.createElement('p');p.textContent=t;$('content').append(p)})
 if(!dialog.open)dialog.showModal()
}
$('close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
function metrics(){
 open('Concept specs')
 cfg.specs.forEach(([key,n,unit])=>{
  let r=document.createElement('div');r.className='row';r.innerHTML='<small></small><span></span>'
  r.firstChild.textContent=key;r.lastChild.textContent=n+' '+unit;$('content').append(r)
 })
}
$('metrics').onclick=$('specButton').onclick=metrics
let audio,enabled=false,motor=new Audio('engine.mp3')
motor.volume=.58
function sound(kind){
 if(!enabled)return
 if(kind==='start'){motor.currentTime=0;motor.play().catch(()=>{});return}
 const ac=audio,t=ac.currentTime,g=ac.createGain(),whoosh=kind==='air',duration=whoosh?.49:.052
 let src
 if(whoosh){
  src=ac.createBufferSource();let b=ac.createBuffer(1,Math.ceil(ac.sampleRate*duration),ac.sampleRate),data=b.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  src.buffer=b;let f=ac.createBiquadFilter();f.type='bandpass';f.frequency.setValueAtTime(320,t);f.frequency.exponentialRampToValueAtTime(2000,t+.37);src.connect(f);f.connect(g)
 }else{src=ac.createOscillator();src.frequency.setValueAtTime(1100,t);src.frequency.exponentialRampToValueAtTime(360,t+.04);src.connect(g)}
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(whoosh?.095:.05,t+duration*.27);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 g.connect(ac.destination);src.start();src.stop(t+duration)
}
$('sound').onclick=async()=>{
 audio??=new AudioContext();enabled=!enabled
 if(enabled){await audio.resume();sound('start')}else{motor.pause();revAudio?.pause();audio.suspend()}
 $('sound').setAttribute('aria-pressed',enabled);$('sound').setAttribute('aria-label',enabled?'Mute sound':'Turn sound on');$('sound').lastElementChild.textContent=enabled?'Sound on':'Sound off'
}
function count(ch){
 let start=performance.now(),id=++count.id
 let specs=(ch===1||ch===3)?cfg.specs.slice(3):cfg.specs.slice(0,3)
 $('metrics').innerHTML='<label>Concept specs &nbsp; ↗</label>'+specs.map(()=>'<div><span></span><small></small></div>').join('')
 function tick(t){
  if(id!==count.id)return
  let u=reduce?1:ease((t-start)/950)
  specs.forEach(([key,v,unit],i)=>{
   let el=$('metrics').children[i+1];el.title=key;el.dataset.key=key
   el.firstChild.textContent=typeof v==='number'?(u*v).toFixed(Number.isInteger(v)?0:1):v
   el.lastChild.textContent=unit
  })
  if(u<1)requestAnimationFrame(tick)
 }
 tick(start)
}
count.id=0
const progress=n=>{$('loading').querySelector('progress').value=n;$('loading').querySelector('p').textContent='Preparing studio   '+Math.round(n)+'%'}
const done=()=>{progress(100);$('loading').style.opacity=0;$('loading').style.pointerEvents='none';setTimeout(()=>$('loading').hidden=true,540)}
let standIn=!cfg.model.file,renderer,rig,root,size,parts,fx,ready=false
let index=0,view='front',shade=0,head=true,drag=null,baseAngle=.77,height=.245
let target=V(),token=0,paintToken=0,clusterTexture,boot=0
let poster,info=[],rot=0
const studioRequest=new URLSearchParams(location.search).get('studio')==='3d'
const gallery=standIn&&!studioRequest
function mode(){
 document.body.classList.toggle('look',!!poster)
 let switcher=$('switch')
 switcher.hidden=!standIn
 switcher.textContent=rig?'← Concept gallery':(studioRequest?'Back to gallery':'3D studio ↗')
 switcher.onclick=()=>{if(!rig&&!gallery&&!studioRequest){$('report').click();return}
 if(gallery&&!document.createElement('canvas').getContext('webgl2')){
 open('3D studio',['This browser has WebGL 2 disabled. The gallery shows concept artwork. Open the site in a WebGL 2 browser to rotate the 3D stand-in.']);return}
 location.search=studioRequest?'':'?studio=3d'}
}
let releaseTimer=0,held=false,spin=0,anim=0,prevTime=0,revAudio
function rev(on){
 if(on)clearTimeout(releaseTimer)
 if(on===held)return
 held=on;document.body.classList.toggle('held',held)
 if(on&&enabled){
 motor.pause()
 if(!revAudio){revAudio=new Audio('engine.mp3');revAudio.preservesPitch=false;revAudio.loop=true}
 revAudio.currentTime=.41;revAudio.volume=.45;revAudio.play().catch(()=>{})
 }
 if(!anim){prevTime=performance.now();anim=requestAnimationFrame(accel)}
}
function accel(t){
 let dt=Math.min(90,t-prevTime);prevTime=t
 spin=T.MathUtils.clamp(spin+dt*(held?.00072:-.00105),0,1)
 let power=spin*(.987+.013*Math.sin(t*.072))
 $('rpm').style.strokeDasharray=(power*100)+' 100'
 $('needle').style.transform='rotate('+(-62+power*124)+'deg)'
 $('rev').lastElementChild.textContent=power?Math.round(850+power*7650)+' RPM':'Hold to rev'
 document.documentElement.style.setProperty('--power',power)
 if(revAudio){revAudio.playbackRate=.71+power*.94;revAudio.volume=enabled?power*.75:0;if(!power&&!held)revAudio.pause()}
 if(rig){rig.key.intensity=2.5+power*3;draw()}
 anim=held||spin?requestAnimationFrame(accel):0
}
$('rev').onpointerdown=e=>{$('rev').setPointerCapture(e.pointerId);rev(true)}
function release(){
 clearTimeout(releaseTimer)
 if(spin<.38)releaseTimer=setTimeout(()=>rev(false),600)
 else rev(false)
}
$('rev').onlostpointercapture=release
$('rev').onpointerup=release
$('rev').onpointercancel=()=>rev(false)
$('rev').onclick=e=>{if(e.detail===0&&!held){rev(true);release()}}
$('rev').oncontextmenu=e=>e.preventDefault()
addEventListener('keydown',e=>{if(e.code==='Space'&&!dialog.open&&(e.target===document.body||e.target===$('rev'))){e.preventDefault();rev(true)}})
addEventListener('keyup',e=>{if(e.code==='Space')rev(false)})
addEventListener('blur',()=>rev(false))

function report(){
 let name=standIn?'Model coming soon':'Model details'
 $('report').querySelector('span').textContent=name+(notes.length&&rig?' · '+notes.length+(notes.length===1?' notice':' notices'):'')
 $('report').onclick=()=>open(name,[standIn?'A dark stand-in previews the studio until the final car arrives.':'Loaded '+cfg.model.file.split('/').pop(),...info,...notes])
}
function animate(ms,fn,finish){
 const start=performance.now(),id=++token
 function tick(t){if(id!==token)return;let u=reduce?1:Math.min(1,(t-start)/ms);fn(ease(u),u);if(u<1)requestAnimationFrame(tick);else finish?.()}
 tick(start)
}
function centre(k){return parts[k][0].box.getCenter(V())}
function near(k){
 let s=cfg.model.driverSide
 return parts[k].map(a=>a.box.getCenter(V())).sort((a,b)=>b.z-a.z+1.5*s*(b.x-a.x))[0]
}
const pinData={
 lights:['Headlights','The front light strips illuminate as the car enters the studio. Use the ignition control to switch them on or off.'],
 wheels:['Wheels','Explore the front wheel, rim and brake assembly up close.'],
 aero:['Aerodynamics','The rear aero surface helps manage airflow over the tail.'],
 steering:['Cockpit','Move through the driver window to inspect the steering wheel and instrument cluster.']
}
function pin(k,pos){
 if(!parts[k])return
 let p=rig?pos.clone().project(rig.camera):pos
 if(p.z>1||p.z< -1||Math.abs(p.x)>.92||Math.abs(p.y)>.56)return
 let [name,copy]=pinData[k]
 let b=button($('pins'),'+',()=>{
  open(name,[copy]);let jump=button($('content'),k==='lights'?(head?'Turn lights off':'Turn lights on'):k==='wheels'?'View wheel →':k==='aero'?'Rear view →':'Enter cockpit →',()=>{
   dialog.close();if(k==='lights')toggleLights();else if(k==='steering')go(3);else go(1,k==='aero'?'rear':'wheel')
  });jump.style.color='#ff713e'
 },name)
 b.style.left=(p.x+1)*50+'%';b.style.top=(1-p.y)*50+'%'
}
function pins(){
 $('pins').replaceChildren()
 if(index===3||index===4||view==='wheel')return
 if(!rig){
  const rect=poster.getBoundingClientRect(),loc=(u,v)=>V(2*(rect.left+rect.width*u)/innerWidth-1,1-2*(rect.top+rect.height*v)/innerHeight,0)
  if(view==='front'||view==='paint'){if(view==='front')pin('lights',loc(.35,.56));pin('wheels',loc(.524,.62))}
  if(view==='side'){pin('steering',loc(.43,.43));pin('wheels',loc(.266,.64))}
  if(view==='rear')pin('aero',loc(.32,.43))
  return
 }
 if(view==='rear'&&parts.aero)pin('aero',centre('aero'))
 if(view==='front'&&parts.lights)pin('lights',near('lights'))
 if(view!=='rear'&&parts.wheels)pin('wheels',near('wheels'))
 if(index===1&&view==='side'&&parts.steering&&parts.window)pin('steering',centre('window'))
}
function instruments(u){
 if(!fx)return
 fx.cluster.forEach(m=>m.emissiveIntensity=.06+u*1.4);fx.ambient.forEach(m=>m.emissiveIntensity=.18+u*1.9)
 if(!clusterTexture)return
 const h=clusterTexture.image.getContext('2d')
 h.fillStyle='#06080b';h.fillRect(0,0,640,240)
 for(let i=0;i<48;i++){
 h.fillStyle=i<(.13+.85*Math.sin(PI*u))*48?(i>38?'#ff4712':'#eaf8ff'):'#262930'
 h.fillRect(38+i*11.8,57-34*Math.sin(i/47*PI),8,15)
 }
 h.textAlign='center';h.font='bold 70px Arial';h.fillStyle='white';h.fillText('0',320,152)
 h.font='19px Arial';h.fillText('KM/H',320,181);h.fillStyle='#ff5c19';h.fillText('SPORT',127,139);h.fillText('N',512,139);clusterTexture.needsUpdate=true
}
function draw(){
 if(!rig)return
 rig.camera.lookAt(target);rig.camera.updateProjectionMatrix()
 rig.draw(target,view==='inside'&&rig.camera.position.length()<size.length()*.38)
}
function glow(u){
 if(fx)fx.lamps.forEach(m=>{m.emissiveIntensity=head?u*6:0;m.color.setScalar(head?u*.8:.012)})
 if(poster)document.body.classList.toggle('lights-off',!head)
}
function toggleLights(){head=!head;glow(1);draw();actions();if(head)sound('start')}
let sequence=0
function still(name){
 const id=++sequence,src='look/'+name+'.webp'
 if(poster.getAttribute('src')===src){pins();return}
 const next=new Image()
 next.onload=()=>{
  if(sequence!==id)return
  const prev=poster.cloneNode();prev.removeAttribute('id');prev.classList.add('prior')
  if(poster.getAttribute('src')){poster.before(prev);prev.animate([{opacity:1},{opacity:0}],{duration:reduce?1:490}).onfinish=()=>prev.remove()}
  poster.src=src;poster.className=(name==='inside'||name==='wheel')?'wide':'';poster.dataset.shot=name
  poster.animate([{opacity:.04,scale:name==='inside'?'.92':'1.07'},{opacity:1,scale:'1'}],{duration:reduce?1:790,easing:'cubic-bezier(.16,.74,.18,1)'})
  requestAnimationFrame(pins)
 }
 next.src=src
}
function paint(i){
 shade=i;actions();if(poster){still(i?"paint"+i:"front");return}
 if(!fx)return
 let from=fx.paint[0].color.clone(),to=new T.Color(cfg.paint[i][1]),id=++paintToken,start=performance.now()
 function step(t){
 if(id!=paintToken)return
 let u=reduce?1:ease((t-start)/750)
 fx.paint.forEach(m=>m.color.lerpColors(from,to,u));draw()
 if(u<1)requestAnimationFrame(step)
 }
 step(start)
}
function actions(){
 let el=$('actions');el.replaceChildren()
 if(index===1){
  for(let v of ['side','wheel','rear']){
   if(v==='wheel'&&!parts.wheels)continue
   let b=button(el,v[0].toUpperCase()+v.slice(1),()=>go(1,v));b.classList.toggle('active',v===view)
  }
 }
 if(index===2&&parts.body){
  cfg.paint.forEach(([name,c],i)=>{
   let b=button(el,'',()=>paint(i),name);b.className='swatch'+(i===shade?' active':'');b.style.setProperty('--paint',c);b.setAttribute('aria-pressed',i===shade)
  })
  let s=document.createElement('span');s.textContent=cfg.paint[shade][0];el.append(s)
 }
 if(index===0&&parts.lights){
  let b=button(el,head?'Lights on':'Lights off',toggleLights);b.setAttribute('aria-pressed',head);b.className='light'
 }
}
function framed(a,h){
 let cam=rig.camera,D=size.z,W=size.x,H=size.y
 const span=(Math.abs(Math.sin(a))*D+Math.abs(Math.cos(a))*W),depth=Math.abs(Math.cos(a))*D+Math.abs(Math.sin(a))*W
 let ratio=cam.aspect<.86?.89:.73
 let d=Math.max((span/(ratio*cam.aspect))/.5736,(H+h*D)/.251,depth*.72+3.1*H)
 return V(Math.sin(a)*d,H*.46+d*h,Math.cos(a)*d)
}
function route(v,old){
 const cam=rig.camera,start=cam.position.clone(),look=target.clone(),fov=cam.fov
 const sign=cfg.model.driverSide,s=size,aim=V(0,s.y*.46,0)
 let a={front:.78,side:1.57,rear:2.52,low:.53,paint:1.02}[v]??1.45
 let h={front:.204,side:.116,rear:.19,low:.049,paint:.234}[v]??.14
 a*=sign;baseAngle=a;height=h
 let end=framed(a,h),lens=32
 if(v==='wheel'){
  aim.copy(near('wheels'));let len=parts.wheels[0].box.getSize(V()).length()
  end=aim.clone().add(V(sign,.09,.29).multiplyScalar(Math.max(len*1.6,len*1.66/cam.aspect)));lens=27
 }
 if(v==='inside'||old==='inside'){
  let into=v==='inside',win=centre('window'),wheel=centre('steering')
  let eye=V(wheel.x,Math.max(win.y,wheel.y+s.y*.135),wheel.z-s.z*.149)
  let gate=win.clone();gate.x+=sign*s.x*.032
  let gateOut=gate.clone();gateOut.x+=sign*s.x*.46
  let begin=into?start:end,side=framed(sign*PI/2,.14)
  let arc=[]
  const az=Math.atan2(begin.x,begin.z),rad=Math.hypot(begin.x,begin.z)
  for(let i=1;i<=5;i++){let k=i/5,b=az+(sign*PI/2-az)*k,d=T.MathUtils.lerp(rad,Math.abs(side.x),k);arc.push(V(Math.sin(b)*d,T.MathUtils.lerp(begin.y,side.y,k),Math.cos(b)*d))}
  let curve=new T.CatmullRomCurve3([begin,...arc,gateOut,gate,eye])
  parts.window.forEach(({o,i})=>{let m=Array.isArray(o.material)?o.material[i]:o.material;m.visible=false})
  animate(2950,(k,u)=>{
   let x=into?k:1-k
   cam.position.copy(curve.getPoint(x))
   target.copy(into?look:aim).lerp(win,ease(x/.73)).lerp(wheel,ease((x-.63)/.33))
   if(cam.position.distanceTo(target)<.12)target.lerp(wheel,.85)
   cam.fov=T.MathUtils.lerp(into?fov:lens,cam.aspect<1?73:57,ease((x-.45)/.53))
   instruments(ease(((into?u:1-u)-.72)/.28));draw()
  },()=>{
   if(!into)parts.window.forEach(({o,i})=>{let m=Array.isArray(o.material)?o.material[i]:o.material;m.visible=true})
   pins()
  });return
 }
 if(parts.window)parts.window.forEach(({o,i})=>{let m=Array.isArray(o.material)?o.material[i]:o.material;m.visible=true})
 let az=Math.atan2(start.x,start.z),delta=Math.atan2(Math.sin(a-az),Math.cos(a-az))
 animate(old?1210:1710,(k,u)=>{
  if(old==='wheel'||v==='wheel'){cam.position.lerpVectors(start,end,k)}
  else{
   let r=T.MathUtils.lerp(Math.hypot(start.x,start.z),Math.hypot(end.x,end.z),k)
   cam.position.set(Math.sin(az+delta*k)*r,T.MathUtils.lerp(start.y,end.y,k),Math.cos(az+delta*k)*r)
  }
  target.lerpVectors(look,aim,k);cam.fov=T.MathUtils.lerp(fov,lens,k)
  if(v==='front'){glow(ease((u-.14)/.23));rig.key.position.x=-5+9*k;rig.key.intensity=.35+2.35*k}
  draw()
 },pins)
}
function go(i,v){
 let old=ready?view:null;if(old==='inside'&&i===3)return
 if(i<0||i>4)return
 if(ready&&(index!==i||v!==view))sound('air')
 index=i;document.body.dataset.phase=i;view=v||['front','side','paint','inside','low'][i]
 if(view==='inside'&&(!parts.steering||!parts.window))view='front'
 $('feature').textContent=i===3&&view!=='inside'?'Cockpit unavailable':i===2&&!parts.body?'Paint unavailable':''
 document.body.classList.remove('lights-off');head=true;if(rig&&view!=='front'){glow(1);rig.key.intensity=2.5}
 document.querySelector('h1').textContent=chapters[i]
 if(!reduce)document.querySelector('h1').animate([{opacity:0,transform:'translateY(15px)'},{opacity:1,transform:'none'}],{duration:620,easing:'cubic-bezier(.15,.8,.25,1)'})
 document.querySelector('.back').style.opacity=[0,4].includes(i)?1:0
 $('num').textContent='0'+(i+1)
 $('next').lastElementChild.textContent=i===4?'Back to start':'Scroll to explore'
 $('next').firstElementChild.style.transform=i===4?'rotate(180deg)':''
 $('prev').disabled=i===0;$('forward').disabled=i===4
 for(let el of [document.querySelector('nav'),$('track')])[...el.children].forEach((b,j)=>{b.classList.toggle('active',i===j);b.setAttribute('aria-current',j===i?'step':'false')})
 $('pins').replaceChildren();actions();count(i)
 if(rig)route(view,old)
 else{
  still(view==='paint'?(shade?'paint'+shade:'front'):view)
  if(view==='front'&&!reduce){
   poster.animate([{filter:'brightness(.23)'},{filter:'brightness(.37)',offset:.28},{filter:'brightness(1.35)',offset:.42},{filter:'brightness(1)'}],{duration:1300})
  }
 }
 ready=true
}
function walk(d){
 if(!ready||dialog.open)return
 const list=parts.wheels?['side','wheel','rear']:['side','rear']
 if(index===1&&list[list.indexOf(view)+d])go(1,list[list.indexOf(view)+d])
 else go(index+d,index+d===1&&d<0?'rear':undefined)
}
function controls(){
 chapters.forEach((title,i)=>{button(document.querySelector('nav'),title,()=>go(i));button($('track'),'',()=>go(i),title)})
 $('home').onclick=()=>go(0);$('next').onclick=()=>index===4?go(0):walk(1)
 $('prev').onclick=()=>go(index-1);$('forward').onclick=()=>go(index+1)
 let last=-1e4
 addEventListener('wheel',e=>{if(e.ctrlKey||dialog.open||Math.abs(e.deltaY)<6)return
  let now=performance.now();if(now-last>(index===3?2500:880)){walk(Math.sign(e.deltaY));last=now}
 },{passive:true})
 addEventListener('keydown',e=>{if(dialog.open)return
  if(['ArrowDown','ArrowRight','PageDown'].includes(e.key))walk(1)
  if(['ArrowUp','ArrowLeft','PageUp'].includes(e.key))walk(-1)
  if(e.key==='Home')go(0);if(e.key==='End')go(4)
 })
 let host=$('studio')
 host.onpointerdown=e=>{if(e.target.closest('button'))return;host.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,angle:baseAngle}}
 host.onpointermove=e=>{
  if(!drag||!rig||view==='wheel'||view==='inside')return
  let dx=e.clientX-drag.x
  if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(e.clientY-drag.y))return
  token++;glow(1);$('pins').replaceChildren();baseAngle=drag.angle-dx*.008
  target.set(0,size.y*.46,0);rig.camera.fov=32;rig.camera.position.copy(framed(baseAngle,height));draw()
 }
 host.onpointerup=e=>{if(!drag)return;let dy=drag.y-e.clientY,dx=e.clientX-drag.x
 if(Math.abs(dy)>35&&Math.abs(dy)>Math.abs(dx))walk(Math.sign(dy))
 else if(!rig&&Math.abs(dx)>45)walk(-Math.sign(dx))
 else pins()
 drag=null}
 host.onpointercancel=()=>drag=null
 addEventListener('resize',()=>{if(!rig){pins();return}rig.resize();if(view==='inside'){draw();pins()}else go(index,view)})
}
async function start(){
 const host=$('studio')
 try{
  progress(7)
  if(gallery)throw Error('Concept gallery');let canvas=document.createElement('canvas'),context=canvas.getContext('webgl2',{alpha:true,antialias:true})
  if(!context)throw Error('WebGL 2 unavailable')
  renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true,premultipliedAlpha:true})
  host.insertBefore(canvas,$('pins'))
  let c=standIn?{...cfg.model,file:"",rotation:[0,0,0],scale:1}:cfg.model,model
  try{model=fit(await loadAsset(c,renderer,progress,notes),c)}
  catch(e){if(standIn)throw e;standIn=true;notes.push('Model failed to load. Showing stand-in.');c={...c,file:'',scale:1,rotation:[0,0,0]};model=fit(await loadAsset(c,renderer,progress,notes),c)}
  ;({root,size}=model)
  parts=validate(identify(root,c,notes),size,notes)
  info.push('Matched parts: '+(Object.keys(parts).join(', ')||'none')+'.')
  fx=finishes(parts,cfg.paint[0][1])
  if(standIn&&fx.cluster.length){
   let tex=document.createElement('canvas');tex.width=640;tex.height=240
   clusterTexture=new T.CanvasTexture(tex);clusterTexture.colorSpace=T.SRGBColorSpace
   fx.cluster[0].emissiveMap=clusterTexture;fx.cluster[0].emissive.set(0xffffff);instruments(0)
  }
  progress(76);rig=await studio(renderer,root,size,notes)
  info.push(rig.low?'Performance mode · reduced effects.':'Studio mode · full effects.')
  rig.camera.position.copy(framed(.37,.11)).multiplyScalar(1.08);target.set(0,size.y*.46,0)
  progress(94)
 }catch(e){
  if(!gallery&&e.message!=="WebGL 2 unavailable")console.warn(e);renderer?.domElement.remove();rig=null;standIn=true;parts={wheels:true,steering:true,window:true,lights:true,body:true,aero:true}
  info.push('Gallery views are concept artwork. The interactive 3D studio uses a simplified stand-in until the final car is supplied.')
  if(!gallery)notes.push('Studio unavailable. Free camera movement and live model loading require WebGL 2.')
  poster=new Image();poster.id='poster';poster.onload=pins;poster.alt='Velocity concept artwork';host.insertBefore(poster,$('pins'))
 }
 if(poster){
   progress(44);poster.src='look/front.webp';await poster.decode().catch(()=>{});progress(90)
   for(let file of ['side','wheel','inside','rear','low']){let img=new Image();img.fetchPriority='low';img.src='look/'+file+'.webp'}
  }
  mode();report();controls();go(0);done()
}
start()
