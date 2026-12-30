import * as T from 'three'
const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
// Translate the camera rig opposite the car's forward travel. The car,
// its reflection and its contact shadow stay in the same local space.
export function drivePose(eye,target,fov,aspect,t){
 const incoming=t>=.46
 const x=incoming?(1-t)/.54:t/.46
 const blend=ease(x,0,.87)
 const dir=eye.clone().sub(target)
 const a=Math.atan2(dir.x,dir.z)
 const side=a<0?-1:1
 const yaw=T.MathUtils.lerp(a,side*Math.PI/2,blend)
 const lens=T.MathUtils.lerp(fov,39,blend)
 const half=Math.tan(lens*Math.PI/360)
 const radius=T.MathUtils.lerp(dir.length(),Math.max(5.6,3.08/(aspect*half)),blend)
 const elevation=T.MathUtils.lerp(Math.atan2(dir.y,Math.hypot(dir.x,dir.z)),.105,blend)
 const span=3.15+(radius+1.4)*aspect*half
 const travel=span*Math.pow(x,2.35)*(incoming?-1:1)
 target.lerp(new T.Vector3(0,.62,0),blend)
 target.z-=travel
 eye.setFromSphericalCoords(radius,Math.PI/2-elevation,yaw).add(target)
 return {lens,travel,incoming}
}
export function swaps(button,run,engine,select,wake,count){
 const sound=engine.cloneNode(),reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let current=0,goal=0,next=0,elapsed=null,changed=false
 function begin(){
 if(goal===current)return
 if(reduced.matches){select(goal);return}
 elapsed=0;next=goal;changed=false;wake()
 button.classList.add('rolling')
 if(document.querySelector('#sound').classList.contains('live')){
 sound.currentTime=0;sound.volume=.28;sound.play().catch(()=>{})
 }
 }
 function cancel(){
 if(elapsed===null)return
 elapsed=null;run.roll();sound.pause();button.classList.remove('rolling')
 goal=current;wake()
 }
 function request(i){
 goal=i??(goal+1)%count
 if(elapsed===null)begin()
 else if(!changed&&goal!==current)next=goal
 }
 return {request,cancel,selected(i){current=i;if(elapsed===null)goal=i},
 tick(dt,eye,target,fov,aspect){
 if(elapsed===null)return fov
 elapsed+=Math.min(dt,.115)
 const t=Math.min(1,elapsed/1.85)
 const {lens,travel,incoming}=drivePose(eye,target,fov,aspect,t)
 if(incoming&&!changed){changed=true;select(next)}
 run.roll(travel)
 sound.volume=.28*(1-ease(t,.63,1))
 sound.playbackRate=.88+.54*Math.sin(t*Math.PI)
 if(t===1){const queued=goal;cancel();request(queued)}
 else wake()
 return lens
 }}
}
