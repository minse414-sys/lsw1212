import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { characterSkin, faceMesh, scalpMesh } from '../npc/face.js'
import { addEars, makeMouth } from '../npc/faceDetails.js'
import { addEyes, addGlasses } from '../npc/eyes.js'
import { addHand } from '../npc/hands.js'
import { addNeck, dressBelt, dressJacket, dressShoes, dressTrousers, wear } from './workwear.js'
const materials = new Map()
const boxes = new Map()
export function material(color,smooth=false) {
 const key=smooth?'smooth-'+color:color
 if(!materials.has(key)) materials.set(key,new T.MeshStandardMaterial({color,roughness:.82,flatShading:!smooth}))
 return materials.get(key)
}
export function box(parent,x,y,z,w,h,d,color) {
 const key=[w,h,d].join(',')
 if(!boxes.has(key)) boxes.set(key,new T.BoxGeometry(w,h,d))
 return mesh(parent,boxes.get(key),color,x,y,z)
}
export function mesh(parent,geometry,color,x,y,z) {
 const object=new T.Mesh(geometry,material(color))
 object.position.set(x,y,z)
 object.castShadow=true
 object.receiveShadow=true
 parent.add(object)
 return object
}
export function sign(parent,label,x,y,z,w=3,h=.45,background='#202e2b',foreground='#f1eacc') {
 const canvas=document.createElement('canvas')
 canvas.width=512; canvas.height=96
 const ctx=canvas.getContext('2d')
 ctx.fillStyle=background;ctx.fillRect(0,0,512,96)
 ctx.strokeStyle=foreground;ctx.lineWidth=2;ctx.strokeRect(7,7,498,82)
 ctx.font='bold 42px sans-serif';ctx.textBaseline='middle';ctx.textAlign='center'
 ctx.fillStyle=foreground;ctx.fillText(label,256,48,476)
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace
 const object=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}))
 object.position.set(x,y,z);parent.add(object)
 return object
}
const wheel=new T.CylinderGeometry(.39,.39,.24,12)
export function vehicle(parent,x,z,color,kind='truck') {
 const g=new T.Group();g.position.set(x,0,z);parent.add(g)
 const truck=kind==='truck', sedan=kind==='car', length=truck?5.8:sedan?4.2:4.8
 box(g,0,.72,0,1.94,.52,length,color)
 box(g,0,1.37,truck?1.58:.70,1.75,sedan?.63:1.1,1.72,color)
 box(g,0,1.49,truck?2.46:1.58,1.55,.48,.035,0x263e48)
 for(const side of [-1,1]){
  box(g,side*.887,1.49,truck?1.64:.72,.025,.43,1.32,0x304956)
  for(const end of [-1,1]) {
   const tire=mesh(g,wheel,0x1c2122,side*.97,.42,end*(length*.32));tire.rotation.z=Math.PI/2
   box(g,side*.63,.78,end*(length/2+.025),.35,.19,.065,end===1?0xffe0a3:0xe84b3c)
  }
  if(truck) for(let i=0;i<3;i++) box(g,side*.963,1.43,-2.02+i*.79,.04,.88,.67,0x9ca9a5)
 }
 box(g,0,.49,length/2,1.98,.21,.19,0xa4acaa)
 box(g,0,.82,length/2+.04,.67,.2,.04,0x292d30)
 if(!sedan){
  box(g,0,1.54,-1.14,1.9,1.29,truck?3.2:2.4,color)
  box(g,0,2.02,-1.17,1.93,.12,truck?3.2:2.4,0xf2df9d)
  box(g,-.48,2.12,1.65,.56,.16,.35,0xf04636)
  box(g,.48,2.12,1.65,.56,.16,.35,0x4da8ee)
 }else box(g,0,.98,0,1.85,.15,3.97,color)
 return g
}
const faceGeo=new T.SphereGeometry(1,16,12)
function oval(parent,color,x,y,z,w,h,d,geometry=faceGeo){
 const part=mesh(parent,geometry,color,x,y,z)
 if(geometry===faceGeo)part.material=material(color,true)
 part.scale.set(w,h,d)
 return part
}
function mergeUniform(body){
 const batches=new Map()
 for(const object of body.children){
  if(!object.isMesh||!object.geometry.hasAttribute('uv'))continue
  if(!batches.has(object.material))batches.set(object.material,[])
  batches.get(object.material).push(object)
 }
 for(const [material,parts] of batches){
  if(parts.length<2)continue
  const geometries=parts.map(part=>{
   part.updateMatrix()
   return (part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone()).applyMatrix4(part.matrix)
  })
  const joined=mergeGeometries(geometries)
  geometries.forEach(geometry=>geometry.dispose())
  if(!joined)continue
  const mesh=new T.Mesh(joined,material)
  mesh.castShadow=true;mesh.receiveShadow=true
  body.remove(...parts);body.add(mesh)
 }
}
export function person(parent,id,uniform=0x374c54,job='',age=32) {
 const group=new T.Group();parent.add(group)
 const body=new T.Group();group.add(body)
 const outfit=new T.Group();body.add(outfit)
 const skinMaterial=characterSkin(id,age)
 dressJacket(outfit,uniform,job,id)
 const trousers=id>=90?uniform:new T.Color(uniform).multiplyScalar(.59).getHex()
 const neck=addNeck(body,skinMaterial)
 if(id<90){
  dressBelt(outfit,uniform)
  if(job!=='행정'){
   box(outfit,-.136,1.271,.137,.046,.076,.022,0x222a2d)
   box(outfit,-.146,1.323,.134,.009,.071,.011,0x222a2d)
  }
 }
 const head=new T.Group();head.position.y=1.585;body.add(head)
 const arms=[],forearms=[],legs=[],shins=[],feet=[],hands=[],fingers=[],trouserCuffs=[]
 for(const s of [-1,1]){
  const shoulder=new T.Group();shoulder.position.set(s*.208,1.335,0);body.add(shoulder);arms.push(shoulder)
  shoulder.rotation.z=s*.105
  wear(shoulder,id>=90?'suitArm':'workArm',uniform)
  if(id<90){
   box(shoulder,s*.058,-.063,.039,.014,.061,.029,0x8b794e).rotation.y=s*.28
   box(shoulder,0,-.171,.055,.089,.018,.011,0x8d9a91)
  }
  const elbow=new T.Group();elbow.position.y=-.235;shoulder.add(elbow);forearms.push(elbow)
  wear(elbow,'cuff',uniform)
  if(id>=90){
   const cuff=wear(elbow,'cuff',0xe4e2d9)
   cuff.scale.set(.86,.063,.87);cuff.position.y=-.204
   for(const y of [-.196,-.181,-.166])oval(elbow,0x1d252c,s*.032,y,-.025,.0045,.0045,.0035)
  }
  const wrist=new T.Group();wrist.position.set(0,-.202,.006);elbow.add(wrist);hands.push(wrist)
  fingers.push(addHand(wrist,s,id,age))
  if(id%4===0&&s===-1)box(wrist,0,.004,.022,.048,.028,.012,0x353938)
  const hip=new T.Bone();hip.position.set(s*.096,.859,0);body.add(hip);legs.push(hip)
  if(id<90&&job!=='행정')box(hip,s*.057,-.215,.017,.037,.13,.093,trousers)
  const knee=new T.Group();knee.position.y=-.391;hip.add(knee);shins.push(knee)
  const shinCloth=wear(knee,'shin',trousers)
  trouserCuffs.push(shinCloth)
  const shoe=new T.Group();shoe.position.set(0,-.407,0);knee.add(shoe);feet.push(shoe)
  dressShoes(shoe,s,id>=90)
 }
 const pelvis=dressTrousers(body,legs,trousers)
 mergeUniform(outfit)
 const panels=outfit.children.map(mesh=>{
  mesh.updateMatrix()
  mesh.geometry=mesh.geometry.clone().applyMatrix4(mesh.matrix)
  mesh.position.set(0,0,0);mesh.rotation.set(0,0,0);mesh.scale.set(1,1,1)
  return {mesh,base:mesh.geometry.attributes.position.array.slice(),normals:mesh.geometry.attributes.normal.array.slice()}
 })
 const skinMeshes=[neck]
 for(const hand of hands)hand.traverse(part=>{if(part.material===skinMaterial)skinMeshes.push(part)})
 const face={}
 let current
 function setLook(preset=null){
  const visualId=preset?.visualId??id
  if(current===visualId)return false
  current=visualId

  const last=head.userData.look
  if(last){
   head.remove(last)
   last.traverse(part=>{
    if(part.userData.ownedGeometry)part.geometry.dispose()
    if(part.userData.ownedMaterial)part.material.dispose()
   })
  }
  const look=new T.Group()
  head.add(look)
  head.userData.look=look
  faceMesh(look,visualId,age)
  addEars(look,visualId,age)
  scalpMesh(look,visualId,age)
  head.userData.hairDetail=look.userData.hairDetail
  head.userData.hairStyle=look.userData.hairStyle
  head.userData.hairProxy=look.userData.hairProxy
  head.userData.hairColor=look.userData.hairColor
  const hair=age>=54?0x777370:[0x252326,0x392c25,0x1e2220,0x5a4235][visualId%4]
  face.eyes=addEyes(look,visualId,age,hair)
  Object.assign(face,makeMouth(look,visualId,age))
  if(preset?.glasses??(id%7===0||id===96))addGlasses(look,visualId)
  const skin=characterSkin(visualId,age)
  for(const mesh of skinMeshes)mesh.material=skin
  head.scale.set(preset?.headWidth??1,preset?.headLength??1,preset?.headDepth??1)
  group.scale.set(preset?1:.87+(id%7)*.049,preset?.height??(.93+(id%9)*.020),preset?1:.89+(id%6)*.049)
  const {shoulders=1,depth=1,waist=1,hips=1,arm=1,leg=1}=preset||{}
  for(const {mesh,base,normals} of panels){
   const {position,normal}=mesh.geometry.attributes
   for(let i=0;i<position.count;i++){
    const offset=i*3,y=base[offset+1]
    const fit=T.MathUtils.smoothstep(y,.97,1.34)
    const width=T.MathUtils.lerp(waist,shoulders,fit)
    const front=T.MathUtils.lerp(1+(waist-1)*.75,depth,fit)
    position.setXYZ(i,base[offset]*width,y,base[offset+2]*front)
    const nx=normals[offset]/width,ny=normals[offset+1],nz=normals[offset+2]/front
    const magnitude=Math.hypot(nx,ny,nz)||1
    normal.setXYZ(i,nx/magnitude,ny/magnitude,nz/magnitude)
   }
   position.needsUpdate=true;normal.needsUpdate=true
   mesh.geometry.computeBoundingSphere()
  }
  neck.scale.set(.82+.18*shoulders,1,.86+.14*depth)
  pelvis.scale.set(waist,1,1+(waist-1)*.75)
  for(let i=0;i<2;i++){
   const side=i===0?-1:1
   arms[i].position.x=side*.208*shoulders
   arms[i].scale.set(arm,1,.25+arm*.75)
   legs[i].position.x=side*.096*hips
   legs[i].scale.set(leg,1,1)
   trouserCuffs[i].scale.z=.36+leg*.64
  }
  return true
 }
 setLook()
 return {group,body,head,arms,forearms,legs,shins,feet,hands,fingers,face,setLook}
}
