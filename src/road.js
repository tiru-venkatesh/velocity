import * as T from 'three'
const $=q=>document.querySelector(q)
export function road(camera,root,parts,engine,wake){
 const bg=$('#asphalt'),fx=$('#flare'),ctx=bg.getContext('2d'),gl=fx.getContext('2d')
 let active=false,front=true,boost=false,brake=false,lights=true,speed=0,distance=0,time=0,power=0
 const audio=engine.cloneNode();audio.loop=true;audio.preservesPitch=false
 function sound(){
 if(active&&$('#sound').classList.contains('live')){engine.pause();audio.play().catch(()=>{})}
 else audio.pause()
 }
 $('#sound').addEventListener('click',sound)
 const wheels=new Map()
 function collect(model){
 if(!model||wheels.has(model))return
 const list=[]
 model.traverse(o=>{
 if(!o.isMesh||!/^rim\.|^tread|^disc\./i.test(o.material?.name))return
 const box=new T.Box3().setFromObject(o,true),c=box.getCenter(new T.Vector3())
 if(box.max.z-box.min.z>1||box.max.x-box.min.x>.6)return
 list.push({o,c,local:o.matrix.clone(),orig:o.matrixWorld.clone(),inv:o.parent.matrixWorld.clone().invert(),auto:o.matrixAutoUpdate})
 })
 wheels.set(model,list)
 }
 function spin(metres=distance,turning=active){
 collect(root);collect(root.userData.motion)
 const rot=new T.Matrix4().makeRotationX(metres/.33)
 for(const list of wheels.values())for(const {o,c,orig,inv,local,auto} of list){
 o.matrixAutoUpdate=turning?false:auto
 if(turning){
 o.matrix.makeTranslation(-c.x,-c.y,-c.z).multiply(orig).premultiply(rot)
 o.matrix.setPosition(new T.Vector3().setFromMatrixPosition(o.matrix).add(c))
 o.matrix.premultiply(inv)
 }else o.matrix.copy(local)
 o.updateMatrixWorld(true);o.userData.turning=true
 }
 }
 function toggle(v){
 document.body.classList.remove('boosting');active=v;speed=distance=time=power=0;front=true;boost=brake=false;lights=true
 document.body.classList.toggle('racing',v)
 $('#boost').setAttribute('aria-pressed',false);$('#beams').setAttribute('aria-pressed',true)
 $('#angle').textContent='Chase cam'
 if(v){engine.pause();$('#garage').focus({preventScroll:true})}
 else{spin();$('#race').focus({preventScroll:true})}
 sound();wake()
 }
 $('#race').onclick=()=>toggle(true);$('#garage').onclick=()=>toggle(false)
 $('#angle').onclick=()=>{front=!front;$('#angle').textContent=front?'Chase cam':'Front cam'}
 $('#beams').onclick=()=>{lights=!lights;$('#beams').setAttribute('aria-pressed',lights)}
 $('#boost').onclick=()=>{boost=!boost;$('#boost').setAttribute('aria-pressed',boost)}
 const stop=$('#brake')
 stop.onpointerdown=e=>{stop.setPointerCapture(e.pointerId);brake=true}
 stop.onlostpointercapture=()=>brake=false
 window.addEventListener('blur',()=>brake=false)
 window.addEventListener('keydown',e=>{
 if(!active||$('dialog').open)return
 if(e.key==='Escape')toggle(false)
 if(e.key==='ArrowDown'||(e.code==='Space'&&e.target===stop)){e.preventDefault();brake=true}
 if(!e.repeat&&e.code==='KeyT')$('#boost').click()
 })
 window.addEventListener('keyup',e=>{if(e.key==='ArrowDown'||e.code==='Space')brake=false})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.pause();else sound()})
 const lampPoints=(parts.lights||[]).map(({box})=>box.getCenter(new T.Vector3()).lerp(new T.Vector3(box.getCenter(new T.Vector3()).x,box.min.y,box.max.z),.55))
 function tick(dt){
 time+=dt
 power+=((boost&&!brake?1:0)-power)*(1-Math.exp(-4*dt))
 const max=boost?370:300
 speed=T.MathUtils.clamp(speed+dt*(brake?-104:time<.65?0:speed>max?-38:(42-speed*.083)+power*32),0,boost||speed>300?370:300)
 if(!boost&&!brake&&speed>298&&speed<303)speed=300
 distance+=speed*dt/3.6
 const gear=Math.min(7,1+Math.floor(speed/52)),rev=(speed-(gear-1)*52)/(gear===7?58:52)
 audio.playbackRate=.78+rev*.68+power*.22;audio.volume=.18+.28*rev
 $('#speed').textContent=Math.round(speed)
 $('#gear').textContent='G'+gear+'   /   '+(brake?'BRAKING':boost?'TURBO':speed>=300?'MAX SPEED':'SPORT')
 $('#revs').style.transform='scaleX('+(.08+.92*rev)+')'
 document.body.classList.toggle('boosting',boost&&!brake)
 spin()
 const sign=front?1:-1,ratio=camera.aspect,zoom=speed/370
 camera.fov=38+zoom*10+power*9
 const depth=2.35+Math.max(2.28,1.54/ratio)/Math.tan(camera.fov*Math.PI/360)+power*.35
 const height=front?1.01:1.83
 camera.position.set(.32*Math.sin(time*.6),height+zoom*.006*Math.sin(time*27),sign*depth)
 const aim=new T.Vector3(0,.78,0)
 camera.lookAt(aim);camera.updateProjectionMatrix();camera.updateMatrixWorld()
 const W=innerWidth,H=innerHeight,dpr=Math.min(1.5,devicePixelRatio,Math.sqrt(2200000/(W*H)))
 for(const c of [ctx,gl]){
 if(c.canvas.width!==Math.round(W*dpr)||c.canvas.height!==Math.round(H*dpr)){c.canvas.width=Math.round(W*dpr);c.canvas.height=Math.round(H*dpr)}
 c.setTransform(dpr,0,0,dpr,0,0)
 }
 gl.clearRect(0,0,W,H)
 const v=new T.Vector3()
 function pt(x,y,d){
 v.set(x*sign,y,sign*(depth-d)).project(camera)
 return [(v.x+1)*W*.5,(1-v.y)*H*.5]
 }
 function quad(a,b,c,d,color){
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.lineTo(...d);ctx.fill()
 }
 function beam(c,x,y,r,rgb,strength=1,stretch=1){
 c.save();c.translate(x,y);c.scale(stretch,1)
 const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'rgba('+rgb+','+strength+')');g.addColorStop(.22,'rgba('+rgb+','+strength*.37+')');g.addColorStop(1,'rgba('+rgb+',0)')
 c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore()
 }
 const [mid,h]=pt(0,0,1000)
 const sky=ctx.createLinearGradient(0,0,0,H)
 sky.addColorStop(0,'#03050e');sky.addColorStop(.27,'#14223e');sky.addColorStop(h/H,'#bd605c');sky.addColorStop(1,'#150c12')
 ctx.fillStyle=sky;ctx.fillRect(0,0,W,H)
 const rand=n=>{const v=Math.sin(n*32.64+8.5)*41327;return v-Math.floor(v)}
 for(let layer=0;layer<2;layer++)for(let i=0;i<74;i++){
 const seed=i+73*layer,x=i*W/72,b=H*(.018+(.14-layer*.05)*rand(seed)**2)*Math.min(1,Math.abs(x-mid)/W*6),w=W/72*(.7+rand(seed+321))
 ctx.fillStyle=layer?'#11172a':'#343049';ctx.fillRect(x,h-b,w,b+2)
 ctx.fillStyle=layer?'#ffb78885':'#eccabb66'
 for(let j=0;j<Math.floor(b/7);j++)if(rand(j+seed*73)>.47)ctx.fillRect(x+2+(j%3)*w*.21,h-b+4+j*7,w*.13,1)
 }
 const asphalt=ctx.createLinearGradient(0,h,0,H)
 asphalt.addColorStop(0,'#484055');asphalt.addColorStop(.39,'#1b202d');asphalt.addColorStop(1,'#090b11')
 ctx.fillStyle=asphalt;ctx.fillRect(0,h,W,H)
 const shadow=pt(0,0,depth-1.3)
 beam(ctx,...shadow,H*.105,'0,0,0',1,Math.min(4,W/H*4))
 function strip(x,w,y,a,b,col){quad(pt(x,y,a),pt(x+w,y,a),pt(x+w,y,b),pt(x,y,b),col)}
 for(const side of [-1,1]){
 strip(side*5.7,.12,0,.5,1000,'#b3bbd0')
 for(let y of [.25,.48,.71])strip(side*6,.09,y,.5,1000,y===.71?'#ff5342':'#778099')
 for(let i=22;i>=0;i--){
 const z=i*10+((sign*distance%10)+10)%10
 strip(side*2.04,.12,0,Math.max(.5,z),z+4,'#cad6e6')
 if(z<2)continue
 const [x,y]=pt(side*6,0,z),top=pt(side*6,5,z),end=pt(side*4.7,5,z)
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(...top);ctx.lineTo(...end);ctx.lineWidth=Math.max(.6,H*.052/z);ctx.strokeStyle='#111728';ctx.stroke()
 ctx.fillStyle='#effaff';ctx.fillRect(end[0]-H*.11/z,end[1],H*.22/z,Math.max(1,H*.05/z))
 beam(ctx,...end,H*.85/z,'158,209,255',.82,1+power)
 beam(ctx,x,y,H*.25/z,'255,62,29',.94,1.4)
 strip(side*5.87,.075,.59,z,z+.7+zoom*3,'#ff5139')
 }
 }
 if(lights){
 for(const s of [-1,1]){
 for(let i=0;i<12;i++){
 const f=i/12
 const q=pt(s*(.71+f*.52),0,front?(depth-2.1)*(1-.58*f):depth+2.1+f*21)
 beam(ctx,...q,H*(front?.052+.096*f:.036+.02*f),'169,209,255',(.16-.14*f),front?1.9:2.6)
 }
 }
 if(front)for(const l of lampPoints){
 const q=pt(l.x,l.y,depth-l.z)
 beam(gl,...q,Math.min(W,H)*.094,'173,216,255',.82)
 beam(gl,...q,Math.min(W,H)*.018,'240,252,255',1,4)
 }
 }
 if(!front)for(const s of [-1,1]){
 const q=pt(s*.81,.68,depth-2.16)
 beam(gl,...q,Math.min(W,H)*.105,'255,35,10',brake?1:.55)
 if(power>.03)beam(gl,...pt(s*.68,.23,depth-2.29),Math.min(W,H)*.085,'94,184,255',power,1.5)
 }
 if(power>.02){
 gl.strokeStyle='rgba(167,220,255,'+power*.52+')'
 for(let i=0;i<52;i++){
 const x=(i%2?1:-1)*W*.88,y=H*Math.sin(i*75),f=.32+((time*1.4+i*.618)%1)*.51
 gl.beginPath();gl.moveTo(mid+x*f,h+y*f);gl.lineTo(mid+x*(f+.15),h+y*(f+.15));gl.stroke()
 }
 }
 return aim
 }
 return {roll(m){spin(m,m!=null)},get active(){return active},get lights(){return lights},tick}
}
