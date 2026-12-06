import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { characterSkin, faceMesh, scalpMesh } from '../npc/face.js'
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
function jacketGeometry(){
 const profile=[
  [.891,.171,.101], [.927,.185,.112], [.973,.181,.124],
  [1.026,.167,.124],[1.081,.176,.135],[1.145,.192,.126],
  [1.209,.218,.135],[1.264,.226,.131],[1.317,.210,.113],
  [1.351,.179,.102],[1.387,.094,.078],[1.414,.064,.064]
 ]
 const segments=24,positions=[],indices=[]
 for(const [i,[y,w,d]] of profile.entries()){
  for(let j=0;j<=segments;j++){
   const a=j/segments*Math.PI*2
   const fold=Math.sin(a*5+y*51)*.0032+Math.sin(a*3-y*39)*.0022
   positions.push(Math.sin(a)*(w+fold),y,Math.cos(a)*(d+fold))
   if(i<profile.length-1&&j<segments){
    const n=i*(segments+1)+j
    indices.push(n,n+1,n+segments+1,n+1,n+segments+2,n+segments+1)
   }
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setIndex(indices);geometry.computeVertexNormals()
 return geometry
}
const bodyGeo=jacketGeometry()
const limbGeo=new T.CapsuleGeometry(1,1,4,8)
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
 const skin=[0xd5a586,0xb98266,0xe5b999,0xc78b70,0xe4ab83][id%5]
 const skinMaterial=characterSkin(id,age)
 const hair=age>=54?0x777370:[0x252326,0x392c25,0x1e2220,0x5a4235][id%4]
 mesh(body,bodyGeo,uniform,0,0,0).material=material(uniform,true)
 const trousers=id>=90?uniform:0x27333b
 oval(body,trousers,0,.87,0,.187,.15,.108)
 oval(body,skin,0,1.425,0,.061,.102,.059)
 box(body,.096,1.245,.128,.061,.026,.012,0xd5ac66)
 if(id>=90){
  box(body,0,1.31,.139,.126,.15,.019,0xe4e2da)
  box(body,0,1.271,.153,.034,.16,.013,id===96?0x546d87:0x96604d)
  for(const s of [-1,1])box(body,s*.079,1.304,.152,.061,.16,.019,uniform).rotation.z=s*.32
 }else{
  const trim={구조:0xc9ae64,진압:0xb48e5b,구급:0x8bbab3,행정:0x87949e}[job]??0x9b9973
  box(body,0,1.08,.132,.013,.51,.022,0x26363b)
  box(body,0,1.017,.127,.38,.018,.018,trim)
  box(body,0,.912,.111,.34,.044,.027,0x222a2d)
  box(body,.039,.912,.13,.058,.035,.016,0x788582)
  for(const s of [-1,1]){
   box(body,s*.105,1.166,.134,.098,.082,.02,uniform)
   box(body,s*.105,1.206,.151,.106,.019,.015,0x293a40)
   box(body,s*.044,1.398,.068,.054,.063,.055,uniform).rotation.z=s*.35
  }
  if(job!=='행정'){
   box(body,-.136,1.271,.136,.058,.091,.024,0x222a2d)
   box(body,-.146,1.333,.133,.012,.083,.013,0x222a2d)
  }
 }
 const head=new T.Group();head.position.y=1.585;body.add(head)
 const width=.102+(id%6)*.002
 const eyeWidth=.039+(id%5)*.0017,eyeHeight=.019+(id%4)*.0018
 faceMesh(head,id,age)
 scalpMesh(head,id,age)
 if(id%12>=10)oval(head,hair,0,-.057,-.101,.054,.039,.062)
 const eyes=[],irises=[],brows=[]
 for(const s of [-1,1]){
  oval(head,skin,s*width,-.014,-.005,.015,.029,.02).material=skinMaterial
  oval(head,0x90634f,s*(width+.006),-.013,.007,.009,.017,.006)
  const eye=new T.Group();head.add(eye);eye.position.set(s*eyeWidth,eyeHeight+(s===1?(id%3-1)*.0016:0),.077)
  eyes.push(eye)
  oval(eye,0x423129,0,.0008,0,.019,.008,.009)
  oval(eye,0xddd2bf,0,0,.003,.017,.006,.01)
  const iris=oval(eye,0x554335,0,0,.012,.007,.006,.003);irises.push(iris)
  oval(iris,0x1e1b19,0,0,.72,.56,.6,.48)
  oval(iris,0xf5e9d2,-.27,.31,.87,.13,.15,.12)
  const brow=oval(head,hair,s*(eyeWidth+.002),eyeHeight+.022,.078,.023,.0027+(id%4)*.0007,.004)
  brow.rotation.z=s*.11;brows.push(brow)
  if(age>=43)oval(head,0xa17768,s*.069,.011,.07,.018,.0013,.003).rotation.z=s*.18
  oval(head,0x8f6355,s*.012,-.028,.104,.006,.003,.004)
 }
 const mouth=new T.Group();mouth.position.set(.001,-.066,.091);head.add(mouth)
 const mouthInside=oval(mouth,0x432520,0,0,0,.022,.003,.005)
 const teeth=oval(mouth,0xdbcdb4,0,.001,.004,.017,.0023,.002);teeth.visible=false
 const upperLip=oval(mouth,0x865246,0,.003,.001,.026,.0026,.006)
 const lowerLip=oval(mouth,0xa96d5e,0,-.005,.002,.024,.0035,.005)
 if(id%7===0||id===96){
  for(const s of [-1,1]){
   const frame=mesh(head,new T.TorusGeometry(.029,.0038,5,12),0x24292a,s*.043,.015,.102)
   frame.scale.y=.74
  }
  box(head,0,.021,.106,.028,.006,.009,0x24292a)
 }
 if(id%5===3)oval(head,hair,0,-.05,.098,.031,.007,.004)
 const arms=[],forearms=[],legs=[],shins=[],feet=[],hands=[],fingers=[]
 for(const s of [-1,1]){
  const shoulder=new T.Group();shoulder.position.set(s*.208,1.335,0);body.add(shoulder);arms.push(shoulder)
  shoulder.rotation.z=s*.105
  oval(shoulder,uniform,0,-.115,0,.066,.10,.063,limbGeo)
  if(id<90){
   oval(shoulder,0xb49b61,s*.049,-.064,.034,.023,.035,.034)
   box(shoulder,0,-.171,.055,.089,.018,.011,0x8d9a91)
  }
  const elbow=new T.Group();elbow.position.y=-.235;shoulder.add(elbow);forearms.push(elbow)
  oval(elbow,uniform,0,-.095,0,.053,.081,.052,limbGeo)
  const wrist=new T.Group();wrist.position.set(0,-.202,.006);elbow.add(wrist);hands.push(wrist)
  oval(wrist,skin,0,-.033,0,.037,.043,.021).material=skinMaterial
  const digits=[];fingers.push(digits)
  for(let finger=0;finger<5;finger++){
   const thumb=finger===0
   const digit=oval(wrist,skin,s*(thumb?.035:(finger-2.5)*.016),thumb?-.041:-.083,thumb?.006:.009,.008+Number(thumb)*.003,thumb?.025:.029-Math.abs(finger-2)*.004,.010)
   digit.rotation.z=thumb?s*.43:(finger-2.5)*.06
   digit.rotation.x=-.19;digit.material=skinMaterial
   digits.push(digit)
  }
  if(id%4===0&&s===-1)box(wrist,0,.004,.022,.048,.028,.012,0x353938)
  const hip=new T.Group();hip.position.set(s*.096,.859,0);body.add(hip);legs.push(hip)
  oval(hip,trousers,0,-.194,0,.079,.147,.08,limbGeo)
  if(id<90&&job!=='행정')box(hip,s*.057,-.215,.017,.051,.147,.101,trousers)
  const knee=new T.Group();knee.position.y=-.391;hip.add(knee);shins.push(knee)
  oval(knee,trousers,0,-.186,0,.065,.136,.064,limbGeo)
  const shoe=new T.Group();shoe.position.set(0,-.407,0);knee.add(shoe);feet.push(shoe)
  oval(shoe,0x1d2327,0,-.005,.052,.076,.057,.139)
  box(shoe,0,-.047,.051,.13,.023,.214,0x14191b)
 }
 group.scale.set(.87+(id%7)*.049,.93+(id%9)*.020,.89+(id%6)*.049)
 mergeUniform(body)
 return {group,body,head,arms,forearms,legs,shins,feet,hands,fingers,face:{eyes,irises,brows,mouth,mouthInside,teeth,upperLip,lowerLip}}
}
