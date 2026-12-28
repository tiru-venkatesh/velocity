import fs from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js'
import {MTLLoader} from 'three/addons/loaders/MTLLoader.js'
import {fit,identify,validate} from './src/model.js'
import assert from 'node:assert/strict'
global.window={};await import('./dist/config.js')
const c=window.VELOCITY.model
let root=(await new GLTFLoader().parseAsync(fs.readFileSync('dist/models/stand-in.glb').buffer,'')).scene
for(let a of [root,new OBJLoader().setMaterials(new MTLLoader().parse('newmtl Paint\nKd 1 0 0','')).parse('o Merged\nv 1 -25 100\nv 6 0 30\nv 3 -20 50\nusemtl Paint\nf 1 2 3')]){
 let m=fit(a,c),notes=[],parts=validate(identify(m.root,c,notes),m.size,notes)
 console.log(m.size,Object.keys(parts),notes)
 assert(parts.body);assert(Math.abs(m.size.z-4.7)<.01)
 if(a===root)assert(parts.window&&parts.steering&&parts.wheels&&parts.cluster)
 else assert(!parts.wheels&&notes.length)
}
import * as T from 'three'
import {finishes} from './src/materials.js'
const m=fit(root,{...c,rotation:[0,90,0],scale:2})
const bounds=new T.Box3().setFromObject(m.root,true)
assert(Math.abs(bounds.min.y)<.00001&&Math.abs(bounds.getCenter(new T.Vector3()).x)<.00001)
assert(Math.abs(m.size.x-9.4)<.0001)
const testCar=fit(root,c)
const parts=validate(identify(testCar.root,c,[]),testCar.size,[])
const materials=finishes(parts,'#383e46')
assert(materials.paint[0].isMeshPhysicalMaterial&&materials.paint[0].clearcoat>0)
assert(materials.lamps.length===2&&materials.cluster.length===1)
const glass=parts.window[0].o.material
assert(glass.transmission>0)
let merged=new T.Group()
const mesh=new T.Mesh(new T.BoxGeometry(2,1,5),new T.MeshStandardMaterial());mesh.name='Wheel';merged.add(mesh)
let mergedTest=fit(merged,c),notices=[]
assert(!validate(identify(mergedTest.root,c,notices),mergedTest.size,notices).wheels)
assert(notices.some(s=>s.includes('Wheel close-up')))
console.log('GLB, OBJ/MTL, orientation, floor, material and merged-part tests passed.')
