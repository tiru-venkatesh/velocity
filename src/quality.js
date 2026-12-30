export function quality(renderer,low,resize,wake){
 const button=document.querySelector('#quality'),out=document.querySelector('#pixels')
 const canvas=document.querySelector('canvas')
 const limit=renderer?Math.min(renderer.capabilities.maxTextureSize,renderer.getContext().getParameter(renderer.getContext().MAX_RENDERBUFFER_SIZE)):4096
 const budget=renderer?(low?1100000:2600000):440000
 let mode='Auto',factor=1,slow=0,fast=0,still=false,last=0,until=0,again=false
 function change(){
   const w=innerWidth,h=innerHeight
   const native=devicePixelRatio||1
   const maxPixels=mode==='UHD'?3840*2160:mode==='Eco'?1200000:renderer?(low?2800000:8294400):2600000
   const peak=mode==='UHD'&&renderer&&!low?3840*2160:budget
   const pixels=still?maxPixels:Math.min(peak,budget*factor)*(mode==='Eco'?.6:1)
   const scale=Math.min((still?(mode==='UHD'?Infinity:Math.max(native,1.5)):mode==='UHD'&&renderer&&!low?Infinity:Math.max(native,1)),Math.sqrt(pixels/(w*h)),Math.min(limit,3840)/Math.max(w,h))
   resize(scale)
   out.textContent=canvas.width+' × '+canvas.height
   button.title='Render quality · '+out.textContent+' · Click to cycle'
 }
 button.onclick=()=>{
   mode=({Auto:'UHD',UHD:'Eco',Eco:'Auto'})[mode]
   button.textContent=mode;button.setAttribute('aria-label','Render quality '+mode)
   factor=1;slow=fast=0;again=true;wake()
 }
 window.addEventListener('resize',()=>{again=true;wake()})
 change()
 return {
   begin(t,active){
     if(active){
       until=t+340
       const ms=t-last
       if(last&&!still&&ms>0&&ms<400){
        slow=ms>26?slow+1:0;fast=ms<19?fast+1:0
        if(slow>=6&&factor>(!renderer&&document.body.classList.contains('racing')?.7:.5)){factor*=.68;again=true;slow=0}
        const top=renderer&&!low&&mode==="UHD"?8294400/budget:1
        if(fast>100&&factor<top){factor=Math.min(top,factor*1.35);again=true;fast=0}
       }
       last=t
     }else last=0
     const next=!active&&t>=until
     if(next!==still||again){still=next;again=false;change();return true}
     return active
   }
 }
}
