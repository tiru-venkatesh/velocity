import * as T from 'three'
import {V} from './model'
const $=s=>document.querySelector(s)
export function steering(root,center){
 const sets=[],axis=V(0,-.29,1).normalize(),q=new T.Quaternion()
 if(!center)return ()=>{}
 root.traverse(o=>{
 if(!o.isMesh||!['Steering','Inside_stickers','sreerean_wheel_buttons','Interior_2.001'].includes(o.material.name))return
 let g=o.geometry.clone(),p=g.attributes.position,n=g.attributes.normal,a=[],back=o.matrixWorld.clone().invert(),normal=new T.Matrix3().getNormalMatrix(o.matrixWorld)
 for(let i=0;i<p.count;i++){
 const v=V().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).sub(center)
 if(['Steering','sreerean_wheel_buttons'].includes(o.material.name)||Math.abs(v.x)<.19&&Math.abs(v.y)<.15&&Math.abs(v.z)<.086)a.push([i,v,V().fromBufferAttribute(n,i).applyNormalMatrix(normal)])
 }
 if(!a.length)return
 o.geometry=g
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(p.count*3),3))
 const pos=g.attributes.position,norm=new T.BufferAttribute(new Float32Array(n.count*3),3)
 g.setAttribute('normal',norm)
 for(let i=0;i<p.count;i++){pos.setXYZ(i,p.getX(i),p.getY(i),p.getZ(i));norm.setXYZ(i,n.getX(i),n.getY(i),n.getZ(i))}
 sets.push({o,pos,norm,a,back,bn:new T.Matrix3().getNormalMatrix(back)})
 })
 let last=0
 return angle=>{
 if(angle===last)return
 last=angle;q.setFromAxisAngle(axis,angle)
 let v=V()
 for(const {o,pos,norm,a,back,bn} of sets){
 for(let [i,loc,n] of a){
 v.copy(loc).applyQuaternion(q).add(center).applyMatrix4(back);pos.setXYZ(i,v.x,v.y,v.z)
 v.copy(n).applyQuaternion(q).applyNormalMatrix(bn);norm.setXYZ(i,v.x,v.y,v.z)
 }
 pos.needsUpdate=norm.needsUpdate=true
 }
 }
}
export function instruments(img,software){
 const canvas=document.createElement('canvas');canvas.width=software?768:1500;canvas.height=software?256:510
 const d=canvas.getContext('2d',{willReadFrequently:software}),texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
 let last=-1,modeLast=""
 function update(rpm,mode="Sport"){
 let r=Math.round(rpm/40)*40
 if(r===last&&mode===modeLast)return;modeLast=mode
 last=r;d.setTransform(canvas.width/1500,0,0,canvas.height/510,0,0);d.drawImage(img,0,0,1500,510)
 d.fillStyle='#050608';d.fillRect(641,384,238,66);d.fillStyle=mode==='Wet'?'#66caff':mode==='Sport'?'#ffb400':'#ff3921'
 d.font='bold 40px Arial';d.textAlign='center';d.fillText(mode.toUpperCase(),760,432)
 let t=(142+r/9000*256.5)*Math.PI/180
 d.lineWidth=14;d.strokeStyle='#ff3820';d.beginPath();d.arc(760,263,237,142*Math.PI/180,t);d.stroke()
 d.beginPath();d.moveTo(760+Math.cos(t)*83,263+Math.sin(t)*83);d.lineTo(760+Math.cos(t)*209,263+Math.sin(t)*209);d.stroke()
 d.fillStyle='#050608';d.fillRect(1030,324,310,68)
 for(let j=0;j<17;j++){d.fillStyle=r>j*510?j<13?'#ffb000':'#ff2915':'#303030';d.fillRect(1030+16*j,335,11,32)}
 texture.needsUpdate=true;if(software)texture.userData.pixels=d.getImageData(0,0,768,256).data
 }
 update(0);return {texture,update}
}
export function controls(engine,wake,exit){
 const modes=['Sport','Race','Wet'],tops=[8150,8840,5550],response=[4,6.5,2.1]
 let mode=0
 $('#mode').onclick=()=>{mode=(mode+1)%3;$('#mode').textContent=modes[mode];wake()}
 let on=false,push=false,turn=0,rpm=0,angle=0,boot=-1,cam=0,active=false,enabled=false
 const status=$('#ignition'),rev=$('#rev'),read=$('#readout'),bar=$('#bar'),views=[...document.querySelectorAll('#seats button')]
 for(let i=0;i<22;i++)bar.append(document.createElement('i'))
 function audio(){
 if(enabled&&on){engine.loop=true;engine.volume=.5;engine.play().catch(()=>{})}
 else engine.pause()
 }
 engine.onended=()=>{if(!active){enabled=false;$('#sound').classList.remove('live');$('#sound').setAttribute('aria-pressed','false');$('#sound').textContent='Sound off'}}
 $('#sound').onclick=()=>{enabled=!enabled;$('#sound').classList.toggle('live',enabled);$('#sound').setAttribute('aria-pressed',enabled);$('#sound').textContent=enabled?'Sound on':'Sound off'
 if(active)audio()
 else if(enabled){engine.loop=false;engine.currentTime=0;engine.play().catch(()=>{})}else engine.pause()}
 function toggle(){
 on=!on;push=false;boot=on?performance.now():-1
 status.textContent=on?'Stop':'Start';status.setAttribute('aria-pressed',on);rev.disabled=!on
 document.body.classList.toggle('running',on);engine.currentTime=0;audio();wake()
 }
 status.onclick=toggle
 function hold(el,fn){
 el.onpointerdown=e=>{if(el.disabled)return;el.setPointerCapture(e.pointerId);fn(true);wake()}
 el.onpointerup=el.onlostpointercapture=el.onpointercancel=()=>{fn(false);wake()}
 el.oncontextmenu=e=>e.preventDefault()
 el.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();fn(true);wake()}}
 el.onkeyup=e=>{if(e.key===' '||e.key==='Enter'){fn(false);wake()}}
 el.onblur=()=>{fn(false);wake()}
 }
 hold(rev,v=>push=v);hold($('#left'),v=>turn=v?-1:0);hold($('#right'),v=>turn=v?1:0)
 let reset=()=>{}
 function preset(i){cam=i;views.forEach((b,j)=>b.classList.toggle('active',i===j));reset();wake()}
 views.forEach((b,i)=>b.onclick=()=>preset(i))
 $('#leave').onclick=exit
 addEventListener('keydown',e=>{
 if(!active||$('dialog').open||e.repeat)return
 if(e.key==='Escape')exit()
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')turn=e.key==='ArrowLeft'?-1:1
 if(e.code==='Space'&&on&&e.target===document.body){e.preventDefault();push=true}
 wake()
 })
 addEventListener('keyup',e=>{if(e.key.startsWith('Arrow'))turn=0;if(e.code==='Space')push=false;wake()})
 addEventListener('blur',()=>{turn=0;push=false;wake()})
 const lamp=$('#ambient'),tones=['#ff442b','#57caff','#af7aff','#ffb251'];let tone=0
 lamp.onclick=()=>{tone=(tone+1)%tones.length;document.body.style.setProperty('--led',tones[tone]);wake()}
 return {setReset(fn){reset=fn},enter(v){
 if(active===v)return
 active=v;turn=0;push=false
 if(!v&&on)toggle()
 if(v){engine.pause();preset(0)}
 },tick(t,dt,demo){
 const age=(t-boot)/1000,init=on&&age<1.35
 const target=on?(push?tops[mode]+Math.sin(t*.036)*130:init?900+7200*Math.sin(age*Math.PI/1.35):900):0
 rpm+=(target-rpm)*(1-Math.exp(-dt*(push?response[mode]:7)))
 angle+=(turn*.65-angle)*(1-Math.exp(-dt*6))
 if(Math.abs(angle-turn*.65)<.002)angle=turn*.65
 if(Math.abs(rpm-target)<6)rpm=target
 if(init||push||angle!==turn*.65||rpm!==target)wake()
 if(on&&enabled)engine.playbackRate=.85+rpm*.000092
 const shown=demo??rpm
 read.textContent=Math.round(shown/10)*10
 if(active){let count=Math.round(shown/9000*22)
 if(bar.dataset.count!==String(count)){bar.dataset.count=count;[...bar.children].forEach((el,i)=>el.classList.toggle('lit',i<count))}
 document.body.style.setProperty('--power',(.11+shown/32000).toFixed(2))}
 return {rpm,mode:modes[mode],angle,cam,tone:tones[tone],on}
 }}
}
