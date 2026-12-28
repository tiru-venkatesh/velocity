import * as T from 'three'
import {EXRLoader} from 'three/addons/loaders/EXRLoader.js'
import {V} from './model.js'
const vert=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
export async function studio(renderer,root,size,notes){
 let scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.012,110)
 const gpu=renderer.getContext(),ext=gpu.getExtension('WEBGL_debug_renderer_info')
 let low=innerWidth<780||navigator.deviceMemory<=4||navigator.hardwareConcurrency<=4||/swiftshader|llvmpipe/i.test(ext?gpu.getParameter(ext.UNMASKED_RENDERER_WEBGL):'')||!gpu.getExtension('EXT_color_buffer_float')
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.09
 const room=new T.Scene()
 try{
  let tex=await new EXRLoader().loadAsync('studio.exr')
  tex.mapping=T.EquirectangularReflectionMapping;room.background=tex;room.backgroundIntensity=.46
 }catch{notes.push('Studio HDRI unavailable. Softboxes active.')}
 for(let [x,y,z,w,h,p] of [[-4,3,0,8,.46,13],[4,2,0,7,.28,10],[0,4,-3,9,.65,12],[0,2,4,6,.55,6],[1,5,0,8,.21,8]]){
  let panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(p,p,p),side:T.DoubleSide}))
  panel.position.set(x,y,z);panel.lookAt(0,0,0);room.add(panel)
 }
 let gen=new T.PMREMGenerator(renderer)
 scene.environment=gen.fromScene(room,.018).texture;gen.dispose()
 const holder=new T.Group();holder.add(root);scene.add(holder,new T.HemisphereLight(0xe3eeff,0x27282b,.58))
 const key=new T.DirectionalLight(0xf0f6ff,2.5);key.position.set(4,5,2);scene.add(key)
 const rim=new T.DirectionalLight(0xffeada,2.2);rim.position.set(-3,3,-4);scene.add(rim)
 const mirror=new T.WebGLRenderTarget(384,216,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const ground=new T.Mesh(new T.PlaneGeometry(100,100),new T.ShaderMaterial({
 uniforms:{image:{value:mirror.texture},size:{value:size},useMirror:{value:low?0:1},res:{value:new T.Vector2()}},
 transparent:true,depthWrite:false,vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`uniform sampler2D image;uniform vec2 res;uniform float useMirror;uniform vec3 size;varying vec3 p;
 void main(){vec2 uv=gl_FragCoord.xy/res;vec2 q=abs(p.xz/size.xz);float a=length(q);
 float fade=1.-smoothstep(.6,4.5,a);
 float shadow=1.-smoothstep(.0,.23,length(max(q-vec2(.4,.402),0.)));
 vec3 base=vec3(.022,.024,.028)*(.22+.7*exp(-a*.82));
 vec3 reflected=texture2D(image,uv,2.35).rgb*useMirror;
 gl_FragColor=vec4((base+.21*reflected)*(1.-.97*shadow),fade);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}))
 ground.rotation.x=-Math.PI/2;ground.position.y=-.004;ground.renderOrder=-2;scene.add(ground)
 const dest=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:2})
 dest.depthTexture=new T.DepthTexture(1,1)
 const fx=new T.Scene(),quad=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const u={img:{value:dest.texture},dep:{value:dest.depthTexture},focus:{value:5},px:{value:new T.Vector2()}}
 fx.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,vertexShader:vert,fragmentShader:`
 varying vec2 v;uniform sampler2D img,dep;uniform vec2 px;uniform float focus;
 float depth(vec2 p){return 1.32/(110.-texture2D(dep,p).r*109.988);}
 void main(){
 vec4 c=texture2D(img,v);float z=depth(v);float coc=min(3.5,abs(z-focus)*1.75/max(focus,.5));
 float occ=0.;vec3 bloom=vec3(0.);vec4 blur=c*3.;
 for(int i=0;i<10;i++){
 float t=float(i)*2.4;vec2 dir=vec2(cos(t),sin(t))*px;
 vec2 q=v+dir*(2.+float(i)*.83);
 float delta=z-depth(q);occ+=smoothstep(.002,.04,delta)*(1.-smoothstep(.05,.55,delta));
 bloom+=max(texture2D(img,q).rgb-1.25,0.);
 blur+=texture2D(img,v+dir*coc*.85);
 }
 vec4 r=blur/13.;r.rgb*=1.-occ*.04;r.rgb+=min(bloom*.021,vec3(.35));
 gl_FragColor=r;
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }` })))
 function resize(){
  let w=innerWidth,h=innerHeight
  camera.aspect=w/h;camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,low?1.12:1.6,Math.sqrt((low?950000:2600000)/(w*h))))
  renderer.setSize(w,h,false)
  let v=ground.material.uniforms.res.value;renderer.getDrawingBufferSize(v)
  if(!low){dest.setSize(v.x,v.y);u.px.value.set(1/v.x,1/v.y);mirror.setSize(Math.ceil(v.x/3),Math.ceil(v.y/3))}
 }
 resize()
 function draw(target,inside){
  ground.visible=false
  if(!low&&!inside){
   holder.scale.y*=-1
   renderer.setRenderTarget(mirror);renderer.render(scene,camera)
   holder.scale.y*=-1
  }
  ground.visible=!inside
  u.focus.value=camera.position.distanceTo(target)
  renderer.setRenderTarget(low?null:dest);renderer.render(scene,camera)
  if(!low){renderer.setRenderTarget(null);renderer.render(fx,quad)}
 }
 return {draw,camera,resize,key,low}
}
