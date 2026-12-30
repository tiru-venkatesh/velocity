import {swaps} from './swap'
import {road} from './road'
import {quality} from './quality'
import {tour} from './tour'
import {steering,instruments,controls} from './cabin'
import {lite,details} from './lite'
import * as T from 'three'
import {V,loadAsset,fit,identify,validate} from './model'
import {finishes} from './materials'
import {studio} from './render'
const $=s=>document.querySelector(s),canvas=$('canvas'),config=window.VELOCITY,c=config.model,notes=[],tabs=[...document.querySelectorAll('nav button')],engine=new Audio('engine.mp3')
$('#creator').textContent=config.profile.name
for(const [label,value,url] of config.profile.rows){
 const row=document.createElement('div'),field=document.createElement(url?'a':'b')
 field.textContent=value
 if(url)field.href=url
 row.append(label,field)
 $('article').append(row)
}
$('#data').onclick=()=>{
 $('dialog').showModal();$('p').textContent=notes.join(' ')
}
$('#close').onclick=()=>$('dialog').close()
async function launch(){
 const renderer=canvas.getContext('webgl2',{alpha:true,antialias:true})?new T.WebGLRenderer({canvas,alpha:true,antialias:true}):null,asset=await loadAsset(renderer?c:{...c,file:c.lite||c.file},renderer,n=>$('progress').value=n,notes)
 const {root,size}=fit(asset,c),parts=validate(identify(root,c,notes),size,notes)
 const color=new T.Color(config.paint[0][1]),{paint,lamps,cluster}=finishes(parts,color)
 $('progress').value=73
 const {camera,scene,low,resize,draw}=renderer?await studio(renderer,root,size,notes):lite(canvas,root)
 const center=k=>parts[k]?.[0].box.getCenter(V()),wheel=parts.wheels?.map(e=>e.box.getCenter(V())).sort((a,b)=>b.z+b.x-a.z-a.x)[0],win=center('window'),steer=center('steering')
 tabs[3].disabled=!wheel;tabs[4].disabled=!win||!steer
 const gauges=instruments((await new T.TextureLoader().loadAsync('cluster.png')).image,!renderer),dash=gauges.texture
 for(const {o,box} of parts.cluster||[]){
 let g=o.geometry,uv=new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2),d=box.getSize(V())
 for(let i=0;i<uv.count;i++){let v=V().fromBufferAttribute(g.attributes.position,i).applyMatrix4(o.matrixWorld);uv.setXY(i,(box.max.x-v.x)/d.x,(v.y-box.min.y)/d.y)}
 g.setAttribute('uv',uv);o.material.map=o.material.emissiveMap=dash;o.material.emissive.set(0xffffff);o.material.color.set(0x222222)
 }
 root.traverse(o=>{if(!o.isMesh)return;let m=o.material,n=m.name
 if(/^(rim|disc|chrome)/i.test(n)){m.color.set(n.startsWith('rim')?0x474749:0x88888b);m.metalness=.87;m.roughness=.28}
 if(/^Material.14/.test(n))m.color.set(0xff9500)
 if(/^tread|^black|^wireframe_color_0x1C/.test(n))m.color.set(0x18181c)
 if(/^(Steering|Material.009|Interior_2)/.test(n))m.color.set(0x29282c)
 if(/glass|DriverWindow/i.test(n)){m.transparent=true;m.opacity=/^Glasses|DriverWindow/.test(n)?.68:.13;m.depthWrite=false;m.color.set(0x37404b);m.roughness=.12;if(m.transmission)m.transmission=low?0:.33}
 })
 if(renderer){
   const aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy())
   root.traverse(o=>{if(o.material?.map)o.material.map.anisotropy=aniso})
 }
 const cabin=new T.PointLight(0xffe4d7,0,1.1);scene.add(cabin);if(steer)cabin.position.copy(steer).add(V(.12,.25,-.19))
 let view=0,yaw=.72,pitch=.17,zoom=1,az=yaw,el=pitch,dist=1,close=0,step=0,dirty=3,prev=performance.now(),start=prev
 if(!renderer&&c.details)await details(root,c.details).catch(()=>notes.push("Detailed interior unavailable."))
 const rotate=steering(root,steer),ctrl=controls(engine,()=>dirty=3,()=>choose(0))
 const led=new T.PointLight(0xff3821,0,1.35);scene.add(led)
 if(steer)led.position.copy(steer).add(V(-.28,.08,-.17))
 let focus=0,passenger=0
 const mobile=()=>innerWidth/innerHeight<1
 let swap
 function selectPaint(i){
 swap?.selected(i)
 if(!parts.body)return
 $('#shade').textContent=['Rosso Corsa','Bianco Italia','Giallo Modena','Blu Tour de France','Nero Daytona'][i]||config.paint[i][0]
 color.set(config.paint[i][1]);[...$('#paint').children].forEach((b,j)=>{b.classList.toggle('active',i===j);b.setAttribute('aria-pressed',i===j)});dirty=3
 }
 if(parts.body)config.paint.forEach(([name,hex],i)=>{const b=document.createElement('button');b.title=name;b.ariaLabel=name;b.style.backgroundColor=hex;b.onclick=()=>{story.manual();swap.request(i)};$('#paint').append(b)})
 selectPaint(0)
 let dx=0,dy=0,pan=0,tilt=0,lastIndex=-1,inside=false
 const story=tour(()=>dirty=3,selectPaint,config)
 function reset(){pan=tilt=dx=dy=0;zoom=1;dirty=3}
 function choose(i){reset();story.seek([0,1,2,4,6][i])}
 tabs.forEach((b,i)=>b.onclick=()=>choose(i))
 const pts=new Map(),clamp=T.MathUtils.clamp
 ctrl.setReset(reset)
 const gap=()=>{let [a,b]=pts.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,e)}
 canvas.onpointerup=canvas.onpointercancel=e=>pts.delete(e.pointerId)
 canvas.onpointermove=e=>{let p=pts.get(e.pointerId);if(!p)return
 let last=pts.size===2?gap():0;pts.set(e.pointerId,e);dirty=2
 if(last){zoom=clamp(zoom*last/gap(),.55,1.55);return}
 let x=(p.x-e.x)*.008,y=(e.y-p.y)*.005
 if(inside){pan=clamp(pan+x,-1.4,1.4);tilt=clamp(tilt+y,-.65,.65)}
 else{dx+=x;dy=clamp(dy+y,-.16,1.2);if(view===3)dx=clamp(dx,-.5,1)}
 }
 canvas.addEventListener("wheel",e=>{if(!e.ctrlKey&&!e.shiftKey)return;e.preventDefault();zoom=clamp(zoom*Math.exp((e.deltaY||e.deltaX)*.003),.55,1.55);dirty=3},{passive:false})
 canvas.ondblclick=()=>{if(!run.active)choose(0)}
 const run=road(camera,root,parts,engine,()=>dirty=3)
 const next=$('#nextPaint')
 next.hidden=!parts.body
 swap=swaps(next,run,engine,i=>{
 selectPaint(i)
 paint.forEach(m=>m.color.copy(color))
 },()=>dirty=3,config.paint.length)
 next.onclick=()=>{story.manual();swap.request()}
 for(const event of ['pointerdown','click','keydown'])window.addEventListener(event,e=>{
 if(!e.target.closest?.('#nextPaint,#paint'))swap.cancel()
 },true)
 window.addEventListener('wheel',swap.cancel,{passive:true})
 const resolution=quality(renderer,low,resize,()=>dirty=3)
 $('progress').value=92
 const mix=T.MathUtils.lerp,smooth=(v,a,b)=>T.MathUtils.smoothstep(v,a,b)
 let first=true,lookX=0,lookY=0
 function frame(t){
 requestAnimationFrame(frame)
 const dt=Math.min(renderer?.065:.24,(t-prev)/1000),k=1-Math.exp(-dt*7),age=(t-start)/1000;prev=t
 if(!resolution.begin(t,run.active||dirty>0||age<1.4))return
 if(run.active){
 const aim=run.tick(dt)
 for(const m of lamps)m.emissiveIntensity=run.lights?9:0
 draw(aim,false,true,true)
 return
 }
 const {p,index,moving,playing,pose}=story.tick(dt)
 if(moving||playing){swap.cancel();reset()}
 const [heading,elevation,range,detail,entry]=pose
 step=win&&steer?entry:0;close=wheel?detail:0
 if(inside!==(step>.92)){
 inside=step>.92;ctrl.enter(inside);document.body.classList.toggle('inside',inside)
 }
 if(index!==lastIndex){
 lastIndex=index;view=[0,1,2,0,3,0,4,1][index]
 tabs.forEach((b,i)=>b.classList.toggle('active',i===view))
 }
 document.body.classList.toggle('detail',close>.32||step>.13)
 yaw=heading+dx;pitch=clamp(elevation+dy,.025,1.26)
 az+=Math.round((yaw-az)/6.283)*6.283
 az=mix(az,yaw,1-Math.exp(-dt*12));el=mix(el,pitch,1-Math.exp(-dt*12))
 const auto=playing&&step>.92
 const sweep=auto?Math.sin(Math.PI*clamp((p-5.86)/.41,0,1)):0
 const ride=ctrl.tick(t,dt,auto?8200*sweep:null)
 rotate(auto?.23*Math.sin((p-5.86)*15)*sweep:ride.angle);gauges.update(auto?8200*sweep:ride.rpm,ride.mode)
 const gc=auto?sweep*.9:Number(ride.cam===1&&view===4),pc=Number(ride.cam===2&&view===4)
 focus=mix(focus,gc,k*.78);passenger=mix(passenger,pc,k*.78)
 if(Math.abs(focus-gc)+Math.abs(passenger-pc)>.001)dirty=3
 led.color.set(ride.tone);led.intensity=step*(.13+ride.rpm/28000)
 root.userData.led=led.color;root.userData.power=led.intensity
 dist=mix(dist,zoom,k)
 if(!inside)pan=tilt=0
 const follow=1-Math.exp(-dt*14)
 lookX=mix(lookX,pan,follow);lookY=mix(lookY,tilt,follow)
 if(Math.abs(lookX-pan)+Math.abs(lookY-tilt)>.001)dirty=3
 const aspect=camera.aspect,w=mobile(),radius=(w?Math.max(5,5.28/aspect):Math.max(6.1,9.1/aspect))*dist*range
 let target=V(0,w?.51:.62,.22).lerp(wheel||V(),close)
 let dir=V(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el))
 let eye=target.clone().addScaledVector(dir,mix(Math.max(3,radius),.22+dist*Math.max(1.3,1.4/aspect),close))
 let fov=mix(w?52:35,32,close)
 if(step>0){
 let a=smooth(step,0,.58),b=smooth(step,.58,1),look=smooth(step,.32,1)
 let seat=steer.clone().add(V(0,.103,-.329)),open=win.clone().add(V(.22,.012,0))
 seat.x-=passenger*.055
 seat.y+=focus*.075+passenger*.022+Math.sin(t*.064)*.0016*ride.rpm/8500
 seat.z+=focus*.094
 eye.lerp(open,a).lerp(seat,b)
 let aim=seat.clone().add(V(Math.sin(lookX-passenger*1.19),-.266+lookY-.06*passenger,Math.cos(lookX-passenger*1.19)).normalize().multiplyScalar(.45))
 target.lerp(seat,a).lerp(aim,look)
 fov=mix(fov,mix(w?96:72,w?63:31,focus)*Math.min(1.25,dist),a)
 }
 for(const {o} of parts.window||[])o.visible=step<.04
 for(const m of cluster)m.emissiveIntensity=2*smooth(step,.77,1)
 cabin.intensity=.165*smooth(step,.4,.88)
 for(const m of lamps)m.emissiveIntensity=5*smooth(age,.22,.93)*(1+1.5*smooth(p,.45,.98)*(1-smooth(p,1,1.6)))
 paint.forEach(m=>m.color.lerp(color,k))
 if(playing&&close===0&&step===0)eye.y+=.045*Math.sin(p*4)
 fov=swap.tick(dt,eye,target,fov,aspect)
 camera.position.copy(eye);camera.lookAt(target);camera.fov=fov;camera.updateProjectionMatrix();draw(target,step>.55, !renderer&&step===0&&close<.12&&dirty>0&&age>1.4&&camera.position.lengthSq()>9)
 if(first){
 $('#loader').remove();document.body.classList.add('ready');first=false
 if(!renderer&&c.motion)loadAsset({...c,file:c.motion},null,()=>{},[]).then(obj=>{
 root.userData.motion=fit(obj,c).root
 }).catch(()=>notes.push('Using the detailed model during motion.'))
 }
 if(Math.abs(az-yaw)+Math.abs(el-pitch)+Math.abs(dist-zoom)<.001&&paint.every(m=>Math.abs(m.color.r-color.r)+Math.abs(m.color.g-color.g)+Math.abs(m.color.b-color.b)<.001))dirty--
 }
 requestAnimationFrame(frame)
}
launch().catch(e=>{console.error(e);$('#loader').innerHTML='<a href="frames.html">3D unavailable · Open stills ↗</a>';$('section').hidden=true})
