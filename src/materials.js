import * as T from 'three'
export function finishes(parts,paintColor){
 const paint=[],lamps=[],cluster=[],ambient=[]
 const maps={}
 function grain(k){
  if(maps[k])return maps[k]
  const N=128,p=new Uint8Array(N*N*4),n=p.slice()
  let seed=527
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let y=0;y<N;y++){
   let line=rnd()
   for(let x=0;x<N;x++){
    let i=(y*N+x)*4,v=k=='metal'?line*.85+.15*rnd():k=='aero'?(((x>>3)+(y>>3))%2?.5+.45*Math.cos(y*Math.PI/2):.5+.45*Math.sin(x*Math.PI/2)):rnd()
    let a=k=='body'?8:30
    p.set([255,Math.floor(173+v*82),255,255],i)
    n.set([128+(rnd()-.5)*a,128+(v-.5)*a,255,255],i)
   }
  }
  return maps[k]=[p,n].map(a=>{const t=new T.DataTexture(a,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(6,6);t.generateMipmaps=true;t.minFilter=T.LinearMipMapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t})
 }
 for(let [k,entries] of Object.entries(parts))for(let {o,i,material:m} of entries){
  let opt={name:m.name,color:m.color||0x222222,side:T.DoubleSide,map:m.map||null,roughness:m.roughness??.5,metalness:m.metalness??0}
  if(k==='body')Object.assign(opt,{color:paintColor,metalness:.72,clearcoat:1,clearcoatRoughness:.105,roughness:.29})
  else if(k==='glass'||k==='window')Object.assign(opt,{color:0x86939f,roughness:.075,ior:1.48,transmission:.69,thickness:.045,metalness:0})
  else if(k==='metal')Object.assign(opt,{metalness:.92,roughness:.36,anisotropy:.48})
  else if(k==='aero')Object.assign(opt,{color:0x222324,roughness:.39,clearcoat:.58})
  else if(k==='wheels')Object.assign(opt,{roughness:.88,metalness:0})
  else if(k==='steering'||k==='leather')Object.assign(opt,{roughness:.72,sheen:.32,sheenColor:0x606064})
  else if(k==='rear'||k==='ambient'||k==='lights'||k==='cluster')Object.assign(opt,{emissive:k==='lights'?0xe9f7ff:k==='rear'?0xff1105:0xff500e,emissiveIntensity:k==='rear'?2:.02})
  else continue
  if(o.geometry.attributes.uv&&!['window','glass','lights','rear','cluster','ambient'].includes(k)){
   let [r,n]=grain(k);opt.normalMap=m.normalMap||n;opt.roughnessMap=m.roughnessMap||r
  }
  let a=new T.MeshPhysicalMaterial(opt)
  if(k==='body')paint.push(a)
  if(k==='lights')lamps.push(a)
  if(k==='ambient')ambient.push(a)
  if(k==='cluster'){a.emissiveMap=m.map||null;cluster.push(a)}
  if(Array.isArray(o.material)){o.material=o.material.slice();o.material[i]=a}else o.material=a
 }
 return {paint,lamps,cluster,ambient}
}
