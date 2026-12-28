import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js'
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js'
import {MTLLoader} from 'three/addons/loaders/MTLLoader.js'
export const V=(...a)=>new T.Vector3(...a)
export async function loadAsset(c,renderer,progress,notes){
 let manager=new T.LoadingManager(),file=c.file||c.placeholder
 manager.onError=url=>notes.push('Could not load '+url.split('/').pop().slice(0,80))
 const update=e=>{if(e.total)progress(10+54*e.loaded/e.total)}
 if(/\.obj$/i.test(file)){
  let obj=new OBJLoader(manager)
  if(c.mtl){
   let m=new MTLLoader(manager)
   if(c.textures)m.setResourcePath(c.textures.replace(/\/?$/,'/'))
   try{const materials=await m.loadAsync(c.mtl);materials.preload();obj.setMaterials(materials)}
   catch{notes.push('Material library unavailable. Using named surfaces.')}
  }
  let model=await obj.loadAsync(file,update)
  return model
 }
 if(!/\.gl(b|tf)$/i.test(file))throw Error('Expected GLB or OBJ')
 const loader=new GLTFLoader(manager),draco=new DRACOLoader(manager).setDecoderPath('decoders/')
 loader.setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder)
 let ktx
 if(renderer){ktx=new KTX2Loader(manager).setTranscoderPath('decoders/').detectSupport(renderer);loader.setKTX2Loader(ktx)}
 try{return (await loader.loadAsync(file,update)).scene}finally{draco.dispose();ktx?.dispose()}
}
export function fit(asset,c){
 let root=new T.Group();root.add(asset)
 root.rotation.set(...c.rotation.map(T.MathUtils.degToRad))
 let box=new T.Box3().setFromObject(root,true),sz=box.getSize(V())
 if(!Number.isFinite(sz.length())||Math.min(...sz.toArray())<1e-7)throw Error('No usable 3D bounds')
 root.scale.setScalar(4.7*c.scale/Math.max(...sz.toArray()))
 box.setFromObject(root,true);root.position.copy(box.getCenter(V())).negate();root.position.y=-box.min.y
 root.updateMatrixWorld(true);box.setFromObject(root,true)
 return {root,size:box.getSize(V())}
}
const matches=(name,pat)=>new RegExp('^'+pat.split('*').map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('.*')+'$','i').test(name)
export function identify(root,c,notes){
 const rules=Object.entries(c.parts),parts={},unmatched=new Set()
 function match(name){
  let keys=rules.filter(([k,ps])=>ps.some(p=>matches(name,p))).map(([k])=>k)
  if(keys.length>1)keys=keys.filter(k=>k!='interior')
  if(keys.length>1){unmatched.add(name);return 'ambiguous'}
  return keys[0]
 }
 root.traverse(o=>{
  if(!o.isMesh)return
  let mats=Array.isArray(o.material)?o.material:[o.material]
  let kinds=mats.map(m=>match(m.name||''))
  const node=match(o.name),multiple=new Set(kinds).size>1
  mats.forEach((material,i)=>{
   let key=multiple?kinds[i]:node&&node!='interior'?node:kinds[i]||node
   if(!key||key=='ambiguous')return
   let box=new T.Box3()
   if(mats.length>1){
    let g=o.geometry,p=V()
    for(let group of g.groups.filter(x=>x.materialIndex===i)){
     for(let n=group.start;n<group.start+group.count;n++)
      box.expandByPoint(p.fromBufferAttribute(g.attributes.position,g.index?g.index.getX(n):n).applyMatrix4(o.matrixWorld))
    }
   }else box.setFromObject(o,true)
   if(!box.isEmpty())(parts[key]??=[]).push({o,i,material,box})
  })
 })
 if(unmatched.size)notes.push('Ambiguous names skipped: '+[...unmatched].join(', '))
 return parts
}
export function validate(parts,size,notes){
 for(let [k,v] of Object.entries(parts)){
  if(['body','interior','glass','leather','metal','aero'].includes(k))continue
  parts[k]=v.filter(({box})=>{
   let d=box.getSize(V()).divide(size)
   if(k==='wheels')return d.z<.49&&d.x<.43
   if(k==='lights'||k==='rear')return d.z<.45&&d.y<.5
   if(k==='window')return d.x<.49&&d.z<.76
   if(k==='steering'||k==='cluster')return d.x<.48&&d.z<.38
   return true
  })
  if(!parts[k].length)delete parts[k]
 }
 for(let [k,name] of Object.entries({body:'Paint control',lights:'Headlight reveal',wheels:'Wheel close-up',aero:'Aero hotspot',window:'Driver window entry',steering:'Steering close-up',cluster:'Instrument startup',glass:'Glass finish'})){
  if(!parts[k])notes.push(name+' skipped — '+k+' missing, merged or unmatched.')
 }
 if(!parts.window||!parts.steering)notes.push('Cockpit glide disabled. Exterior view retained.')
 return parts
}
