import * as T from 'three'
import {V} from './model'
export function lite(canvas,root){
 const camera=new T.PerspectiveCamera(35,1,.01,100),scene=new T.Scene(),ctx=canvas.getContext('2d'),meshes=[]
 let w,h,image,z,pix
 function resize(f){
 f=f||Math.min(1,Math.sqrt(440000/(innerWidth*innerHeight)))
 w=canvas.width=Math.round(innerWidth*f);h=canvas.height=Math.round(innerHeight*f)
 image=ctx.createImageData(w,h);pix=image.data;z=new Float32Array(w*h);camera.aspect=w/h
 }
 resize()
 const quick=[],cache=new Map()
 function setup(o,dst=meshes,material=o.material){
 if(!o.isMesh)return
 const g=o.geometry,m=material,n=m.name,p=g.attributes.position,v=V(),normal=new T.Matrix3().getNormalMatrix(o.matrixWorld),a=new Float32Array(p.count*8),b=new Float32Array(p.count*6)
 const glass=/glass|DriverWindow/i.test(n)
 if(/head_lights_glasses|break_lights_glasses/.test(n))return
 for(let i=0,j=0;i<p.count;i++,j+=8){
 v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray(a,j)
 v.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(normal).toArray(a,j+3)
 if(g.attributes.uv){a[j+6]=g.attributes.uv.getX(i);a[j+7]=g.attributes.uv.getY(i);if(o.material.map){let map=o.material.map;a[j+6]=a[j+6]*map.repeat.x+map.offset.x;a[j+7]=a[j+7]*map.repeat.y+map.offset.y}}
 }
 let tex=cache.get(n)
 if(!tex&&m.map?.image?.width&&n!=='Cluster'){
 let c=document.createElement('canvas'),d=c.getContext('2d');c.width=c.height=1024;d.drawImage(m.map.image,0,0,1024,1024);tex=d.getImageData(0,0,1024,1024).data;cache.set(n,tex)
 }
 dst.push({o,m,n,a,b,tex,glass,ver:p.version,normal,idx:g.index?.array||Uint32Array.from({length:p.count},(_,i)=>i),body:n==='Body',metal:/rim|disc|chrome|Disk/.test(n),dark:/black|Carbon|tread|Material.009|Interior_2|Steering/.test(n)})
 }
 const matrix=new T.Matrix4()
 function draw(t,inside,fast=false){
 if(!meshes.length)root.traverse(o=>setup(o))
 if(fast&&root.userData.motion&&!quick.length){
 const materials=new Map(meshes.map(({m})=>[m.name,m]))
 root.userData.motion.traverse(o=>{if(o.isMesh)setup(o,quick,materials.get(o.material.name))})
 }
 camera.updateMatrixWorld();let e=matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements
 z.fill(0);pix.fill(0)
 for(let mesh of (fast&&quick.length?quick:meshes)){
 let {o,m,n,a,b,idx,tex,glass,body,metal,dark}=mesh
 if(!inside&&camera.position.lengthSq()>8&&/^(Inside_stickers|Cluster|Steering|Interior_2|Material.009|sreerean|seat|Seets)/.test(n))continue
 const p=o.geometry.attributes.position
 if(mesh.ver!==p.version||o.userData.turning){
 mesh.normal.getNormalMatrix(o.matrixWorld);o.userData.turning=false
 let v=V()
 for(let i=0;i<p.count;i++){
 v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray(a,i*8)
 v.fromBufferAttribute(o.geometry.attributes.normal,i).applyNormalMatrix(mesh.normal).toArray(a,i*8+3)
 }
 mesh.ver=p.version
 }
 const panel=n==='Cluster'
 if(panel)tex=m.map.userData.pixels
 const tw=panel?768:1024,th=panel?256:1024
 const lightColor=root.userData.led,power=root.userData.power
 if(!o.visible||glass&&inside)continue
 if(inside&&/^(tread|disc|rim|chrome|visse|Headlight|tail_lights|Material.1|Disk)/.test(n))continue
 const offset=panel&&inside?.018:n==="Inside_stickers"&&inside?.055:n==="Logos"?.0001:0
 const color=m.color.clone().convertLinearToSRGB(),cr=color.r*255,cg=color.g*255,cb=color.b*255,glow=m.emissiveIntensity||0
 for(let j=0,k=0;j<a.length;j+=8,k+=6){
 let x=a[j],y=a[j+1],zz=a[j+2],q=1/(e[3]*x+e[7]*y+e[11]*zz+e[15])
 b[k+2]=q;if(q<0||q>80)continue
 b[k]=(1+(e[0]*x+e[4]*y+e[8]*zz+e[12])*q)*w*.5
 b[k+1]=(1-(e[1]*x+e[5]*y+e[9]*zz+e[13])*q)*h*.5
 let nx=a[j+3],ny=a[j+4],nz=a[j+5],vx=camera.position.x-x,vy=camera.position.y-y,vz=camera.position.z-zz,l=1/Math.sqrt(vx*vx+vy*vy+vz*vz),dot=(nx*vx+ny*vy+nz*vz)*l
 let ry=2*dot*ny-vy*l,rx=2*dot*nx-vx*l,rz=2*dot*nz-vz*l
 let diff=.32+.53*Math.max(0,ny)+.28*Math.abs(nx*.85+nz*.4)+.13*dot
 let stripe=Math.max(0,1-Math.abs(ry-.49-.15*rx)*16,1-Math.abs(ry-.79+.19*rz)*22,1-Math.abs(ry-.1)*34)
 let edge=1-Math.abs(dot),rim=edge*edge*edge
 let shine=(body||metal||glass?1:dark?.092:.18)*(stripe*stripe*215+rim*78+Math.max(0,ry)*22)
 if(body)diff=diff*1.22+(ry>0?.1:0)
 if(glass){diff=.22;shine*=.68}
 if(inside)diff=Math.max(.83,diff)
 let r=cr*diff,g=cg*diff,blue=cb*diff
 if(inside&&dark){
 const light=power*290*(.18+Math.max(0,-nx)*.82)*Math.max(0,1-Math.abs(zz-.38))
 r+=lightColor.r*light;g+=lightColor.g*light;blue+=lightColor.b*light
 }
 if(glow>0){r+=m.emissive.r*glow*150;g+=m.emissive.g*glow*150;blue+=m.emissive.b*glow*150}
 b[k+3]=r+shine+(body?rim*86:0);b[k+4]=g+shine;b[k+5]=blue+shine
 }
 for(let i=0;i<idx.length;i+=3){
 let A=idx[i]*6,B=idx[i+1]*6,C=idx[i+2]*6,qa=b[A+2],qb=b[B+2],qc=b[C+2]
 if(Math.min(qa,qb,qc)<=0||Math.max(qa,qb,qc)>80)continue
 let x=b[A],y=b[A+1],x1=b[B],y1=b[B+1],x2=b[C],y2=b[C+1],dx=x1-x,dy=y1-y,s=x2-x,t=y2-y,det=dx*t-dy*s
 if(Math.abs(det)<.001)continue
 let left=Math.max(0,Math.ceil(Math.min(x,x1,x2))),right=Math.min(w-1,Math.floor(Math.max(x,x1,x2))),top=Math.max(0,Math.ceil(Math.min(y,y1,y2))),bot=Math.min(h-1,Math.floor(Math.max(y,y1,y2)))
 if(left>right||top>bot)continue
 for(let py=top;py<=bot;py++){
 let l=left,r=right
 if(right-left>32){
 let e0=dy?(py-y)/dy:-1,e1=t?(py-y)/t:-1,e2=y2!==y1?(py-y1)/(y2-y1):-1
 let l0=e0>=0&&e0<=1?x+dx*e0:NaN,l1=e1>=0&&e1<=1?x+s*e1:NaN,l2=e2>=0&&e2<=1?x1+(x2-x1)*e2:NaN
 if(!isFinite(l0))l0=l2
 if(!isFinite(l1))l1=l2
 if(isFinite(l0)&&isFinite(l1)){l=Math.max(left,Math.floor(Math.min(l0,l1)));r=Math.min(right,Math.ceil(Math.max(l0,l1)))}
 }
 for(let px=l;px<=r;px++){
 let u=((px-x)*t-(py-y)*s)/det;if(u<0||u>1)continue
 let v=((py-y)*dx-(px-x)*dy)/det;if(v<0||v+u>1)continue
 let a0=1-u-v,d=a0*qa+u*qb+v*qc,j=py*w+px
 if(d+offset<=z[j])continue
 z[j]=d+offset;j*=4
 if(tex){
 const aa=A/6*8+6,bb=B/6*8+6,cc=C/6*8+6
 let tx=(a0*qa*a[aa]+u*qb*a[bb]+v*qc*a[cc])/d,ty=(a0*qa*a[aa+1]+u*qb*a[bb+1]+v*qc*a[cc+1])/d
 let ti=4*((Math.floor((m.map.flipY?1-ty:ty)*th)&(th-1))*tw+(panel?Math.max(0,Math.min(tw-1,Math.floor(tx*tw))):Math.floor(tx*tw)&1023)),lum=n==='Cluster'?glow*.63:1
 pix[j]=tex[ti]*lum;pix[j+1]=tex[ti+1]*lum;pix[j+2]=tex[ti+2]*lum
 }else for(let c=0;c<3;c++)pix[j+c]=a0*b[A+3+c]+u*b[B+3+c]+v*b[C+3+c]
 pix[j+3]=255
 }
 }
 }
 }
 ctx.putImageData(image,0,0)
 if(!inside){
 ctx.globalCompositeOperation='destination-over'
 const pt=(x,y)=>{let p=V(x,.001,y).project(camera);return [(1+p.x)*w/2,(1-p.y)*h/2]}
 ctx.fillStyle='#040304';ctx.shadowColor='black';ctx.shadowBlur=Math.min(60,w*.025);ctx.beginPath()
 for(let i=0;i<64;i++){let a=i*Math.PI/32;ctx.lineTo(...pt(1.06*Math.cos(a),2.43*Math.sin(a)))}
 ctx.fill();ctx.shadowBlur=0;ctx.globalCompositeOperation='source-over'
 }
 }
 return {camera,scene,draw,resize,low:true}
}
export async function details(root,file){
 const bytes=await (await fetch(file)).arrayBuffer(),u=new Uint32Array(bytes),f=new Float32Array(bytes)
 for(let j=0;j<u.length;){
 const name=['Steering','Inside_stickers','sreerean_wheel_buttons','Interior_2.001','Material.009'][u[j++]],count=u[j++],num=u[j++]
 let o;root.traverse(v=>{if(v.material?.name===name)o=v})
 if(o){
 let g=new T.BufferGeometry(),p=new Float32Array(3*count),n=p.slice(),uv=new Float32Array(2*count)
 for(let i=0,k=j;i<count;i++,k+=8){
 p.set(f.subarray(k,k+3),i*3);n.set(f.subarray(k+3,k+6),i*3);uv.set(f.subarray(k+6,k+8),i*2)
 }
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('uv',new T.BufferAttribute(uv,2))
 g.setIndex(new T.BufferAttribute(u.slice(j+8*count,j+8*count+num),1))
 g.applyMatrix4(o.matrixWorld.clone().invert());o.geometry=g
 if(o.material.map){o.material.map=o.material.map.clone();o.material.map.repeat.set(1,1);o.material.map.offset.set(0,0)}
 }
 j+=8*count+num
 }
}
