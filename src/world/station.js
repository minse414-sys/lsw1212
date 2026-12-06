import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, mesh, sign, vehicle, person } from './models.js'
import { facade, garageInterior, glass, lobbyInterior, officeInterior } from './stationArchitecture.js'
const roomsByFloor=[
 [['소방차 차고','garage'],['행정 사무실','office'],['탕비실','kitchen'],['식당','dining'],['로비','lobby'],['휴게실','rest']],
 [['팀장실','office'],['소방서장실','chief'],['회의실','meeting'],['개인 사무실','office'],['직원 대기실','rest'],['체력 단련실','gym']]
]
const tileSize=64
const tilePixels=new Uint8Array(tileSize**2*4)
for(let i=0;i<tileSize**2;i++){
 const x=i%tileSize,y=Math.floor(i/tileSize)
 const seam=Math.min(x,y,tileSize-1-x,tileSize-1-y)
 const shade=seam===0?150:seam===1?185:208+(Math.imul(i+31,16777619)>>>26)%17
 tilePixels.set([shade,shade-4,shade-11,255],i*4)
}
const tileMap=new T.DataTexture(tilePixels,tileSize,tileSize)
tileMap.colorSpace=T.SRGBColorSpace
tileMap.wrapS=tileMap.wrapT=T.RepeatWrapping
tileMap.magFilter=T.LinearFilter;tileMap.minFilter=T.LinearMipmapLinearFilter
tileMap.generateMipmaps=true;tileMap.needsUpdate=true
const tileMaterial=new T.MeshStandardMaterial({map:tileMap,color:0xe4e0d5,roughness:.76})

function tileFloor(parent,x,y,z,w,d){
 const geometry=new T.PlaneGeometry(w,d)
 geometry.rotateX(-Math.PI/2)
 const uv=geometry.attributes.uv
 for(let i=0;i<uv.count;i++){
  uv.setXY(i,(x+(uv.getX(i)-.5)*w)/.76,(-z+(uv.getY(i)-.5)*d)/.76)
 }
 const floor=new T.Mesh(geometry,tileMaterial)
 floor.position.set(x,y,z);floor.receiveShadow=true
 parent.add(floor)
}

function batch(group) {
 group.updateMatrixWorld(true)
 const sets=new Map()
 for(const object of [...group.children]){
  if(!object.geometry||object.material.map||object.material.transparent)continue
  if(!sets.has(object.material))sets.set(object.material,[])
  const geometry=object.geometry.index?object.geometry.toNonIndexed():object.geometry.clone()
  geometry.applyMatrix4(object.matrix)
  sets.get(object.material).push(geometry)
  group.remove(object)
 }
 for(const [material, geometries] of sets){
  const object=new T.Mesh(mergeGeometries(geometries),material)
  object.castShadow=true;object.receiveShadow=true;group.add(object)
  geometries.forEach(g=>g.dispose())
 }
}
export function createStation(scene) {
 const fixture=new T.Group();scene.add(fixture)
 const doors=[],walls=[],rooms=[],interactions=[],nodes=[],seats=[]
 const b=(...args)=>box(fixture,...args)
 function solid(x,y,z,w,h,d,c,floor=0) {
  b(x,y,z,w,h,d,c)
  walls.push({x,z,w,d,floor})
 }
 function wall(x,z,w,d,floor){
  solid(x,floor*3.7+1.76,z,w,3.52,d,0xd0d1c9,floor)
  b(x,floor*3.7+.115,z,w+.025,.23,d+.025,0x59656a)
 }
 function door(x,z,floor,label,wide=false){
  const y=floor*3.7, half=wide?1.72:1.05
  const shutter=label==='차량 출입구',entrance=label==='정문'
  const height=shutter?2.92:2.36
  const pivot=new T.Group();pivot.position.set(x-half,y,z);scene.add(pivot)
  const frameColor=0x414c54
  if(shutter){
   box(pivot,half,height*.5,0,half*2,height,.105,0x717e86)
   for(let i=1;i<16;i++)box(pivot,half,height*i/16,0,half*2,.016,.116,0x55636d)
   for(const edge of [x-half,x+half])b(edge,y+height*.50,z,.085,height,.16,frameColor)
  }else if(entrance){
   glass(pivot,half,1.18,0,half*2-.13,2.25,.052)
   for(const px of [.042,half,half*2-.042])box(pivot,px,1.18,0,.086,2.36,.12,frameColor)
   for(const py of [.044,2.316])box(pivot,half,py,0,half*2,.088,.12,frameColor)
   box(pivot,half*1.78,1.08,.108,.044,.36,.10,0xa6aaab)
  }else{
   box(pivot,half,1.18,0,half*2,2.36,.13,0x697777)
   box(pivot,half,1.67,.075,half*1.64,.57,.024,0x445158)
   box(pivot,half,1.67,.092,half*1.51,.49,.024,0x9bbbbc)
   box(pivot,half*1.78,1.05,.116,.105,.029,.13,0xacb0ac)
  }
  for(const dx of [-half-.10,half+.10])b(x+dx,y+height*.5,z,.20,height+.08,.24,frameColor)
  b(x,y+height+.033,z,half*2+.40,.107,.23,frameColor)
  if(!entrance&&!shutter)sign(fixture,label,x,2.70+y,z+.145,half*2.04,.29,'#39454c','#f1eee1')
  const item={x,y,z,pivot,floor,half,label,shutter,open:true,angle:-Math.PI/2}
  item.updatePose=()=>{
   if(shutter){
    const opening=T.MathUtils.clamp(-item.angle/(Math.PI/2),0,1)
    pivot.scale.y=1-opening*.92
    pivot.position.y=y+height*(1-pivot.scale.y)
   }else pivot.rotation.y=item.angle
  }
  item.updatePose()
  doors.push(item)
  return item
 }
 function table(x,y,z,w=2,d=.85,color=0x9e7960){
  solid(x,y+.78,z,w,.14,d,color,Math.round(y/3.7))
  for(const a of [-1,1])for(const c of [-1,1]) b(x+a*(w/2-.12),y+.36,z+c*(d/2-.11),.10,.73,.10,0x424743)
 }
 function chair(x,y,z,direction){
  seats.push({x,y,z,yaw:direction===1?0:Math.PI})
  b(x,y+.43,z,.52,.13,.52,0x455953);b(x,y+.72,z-direction*.23,.52,.48,.11,0x455953)
  for(const a of [-1,1])for(const c of [-1,1])b(x+a*.19,y+.19,z+c*.18,.06,.4,.06,0x343c38)
 }
 function desk(x,y,z){
  table(x,y,z,2,.95);b(x,y+1.15,z-.22,.7,.42,.08,0x252e31);b(x,y+1.15,z-.17,.59,.31,.02,0x799aa0)
  b(x,y+.91,z-.22,.11,.2,.11,0x394246);b(x,y+.86,z+.16,.55,.035,.18,0x303636)
  b(x+.71,y+.86,z-.17,.28,.03,.34,0xe4dfc6);chair(x,y,z+.77,-1)
 }
 const xCenters=[-12,0,12]
 for(let f=0;f<2;f++){
  const y=f*3.7
  b(0,y-.12,0,36,.24,25,f?0xb5bdb2:0xaeb6ab)
  tileFloor(fixture,0,y+.009,0,36,4.4)
  for(const s of [-1,1])for(let i=0;i<3;i++){
   const x=xCenters[i], z=s*7.36, corridorEdge=s*2.2, outer=s*12.5
   const [label,kind]=roomsByFloor[f][(s===-1?0:3)+i]
   rooms.push({x,z,y,label,kind,floor:f,side:s})
   if(['lobby','office','chief','meeting'].includes(kind))tileFloor(fixture,x,y+.009,s*7.35,12,10.3)
   const half=kind==='garage'?1.72:1.05
   const outerJamb=f===0&&(kind==='lobby'||kind==='garage')?1.72:1.4
   for(const side of [-1,1]){
    const width=6-half
    wall(x+side*(half+width/2),corridorEdge,width,.19,f)
    wall(x+side*(outerJamb+3.30)/2,outer,3.30-outerJamb,.22,f)
    wall(x+side*5.59,outer,.82,.22,f)
    wall(x+side*4.87,outer,.64,.22,f)
    b(x+side*3.94,y+.51,outer,1.23,1.02,.22,0xc9cdc2)
    b(x+side*3.94,y+2.99,outer,1.23,1.03,.22,0xc9cdc2)
    glass(fixture,x+side*3.94,y+1.74,outer,1.25,1.55,.064)
    b(x+side*3.94,y+1.74,outer,.073,1.55,.18,0x474f54)
    walls.push({x:x+side*3.94,z:outer,w:1.27,d:.22,floor:f})
   }
   door(x,corridorEdge,f,label,kind==='garage')
   if(f===0&&s===1&&i===1) door(x,outer,f,'정문',true)
   else if(f===0&&kind==='garage') door(x,outer,f,'차량 출입구',true)
   else wall(x,outer,2.85,.22,f)
   if(i===0) wall(-18,z,.24,10.3,f)
   if(i===2) wall(18,z,.24,10.3,f)
   if(i<2) wall(x+6,z,.20,10.3,f)
   for(const dx of [-3.3,3.3]){
    b(x+dx,y+3.35,z,2.65,.09,.32,0xe0ebd6)
    const tx=x+dx,tz=z+s*2
    if(['office','chief'].includes(kind))desk(tx,y,tz)
    if(['dining','meeting'].includes(kind)){
     table(tx,y,tz,2.9,1.25)
     for(const a of [-1,1])for(const c of [-1,1])chair(tx+a*.67,y,tz+c*1.04,-c)
    }
    if(kind==='kitchen'){
     table(tx,y,tz,2.85,.88)
     b(tx,y+1.05,tz,.47,.4,.37,dx<0?0x243035:0x869490)
     interactions.push({x:tx,y,z:tz,label:dx<0?'커피머신':'정수기',kind:dx<0?'coffee':'water'})
    }
    if(kind==='rest'){
     solid(tx,y+.31,tz,2.7,.62,1,0x687d61,f)
     b(tx,y+.81,tz+s*.42,2.7,.57,.19,0x60765b)
     for(const a of [-1,1])b(tx+a*1.19,y+.64,tz,.27,.29,1,0x7b886c)
     interactions.push({x:tx,y,z:tz,label:'소파에서 휴식',kind:'rest'})
    }
    if(kind==='gym'){
     solid(tx,y+.22,tz,1.13,.44,2.2,0x252f33,f)
     for(const a of [-1,1])b(tx+a*.47,y+.83,tz+.82,.1,1.35,.1,0x5f7173)
     b(tx,y+1.5,tz+.82,1.05,.21,.32,0x28383c)
    }
    if(kind==='lobby'){
     solid(tx,y+.53,tz,2.6,1.06,.86,0x667c70,f);b(tx,y+1.08,tz,2.7,.10,.96,0xc5ad82)
     b(tx,y+1.31,tz,.43,.43,.09,0x323e40)
    }
    b(x+dx,y+1.0,corridorEdge+s*.22,.16,.38,.18,0xb44630)
    b(x+dx,y+1.215,corridorEdge+s*.22,.11,.06,.13,0x283330)
   }
   if(kind==='kitchen'){
    solid(x+4.96,y+1,z+s*2.45,1.02,2,.8,0xdce1d5,f)
    b(x+4.55,y+1.22,z+s*2.45,.08,.28,.08,0x707a75)
   }
   if(kind==='garage')for(let i=0;i<5;i++)solid(x-5.34,y+1,z-2+i*.88,.73,2,.72,0x5d6d62,f)
   if(kind==='garage')garageInterior(fixture,solid,x,y,z)
   if(kind==='lobby')lobbyInterior(fixture,solid,x,y,z)
   if(kind==='office'&&f===0)officeInterior(fixture,x,y,z)
   nodes.push({x,z:0,y},{x,z:s*1.55,y},{x,z:s*3.15,y},{x,z,y})
  }
  wall(-18,0,.22,4.4,f)
  for(const z of [-2.28,2.28])wall(20.45,z,5,.19,f)
  wall(23,0,.23,4.6,f)
 }
 // Straight staircase with continuous collision height and visible treads.
 b(20.5,-.12,0,5,.24,4.5,0x9ca89c)
 for(let i=0;i<19;i++){
  const x=18.12+i*.231,y=(i+1)*3.7/19
  b(x,y/2,0,.233,y,2.65,0x809187)
  b(x,y,.0,.22,.035,2.65,0xc3bc9e)
 }
 b(22.68,3.6,0,.68,.22,4.43,0xaeb8ad)
 b(20.5,3.6,1.72,5,.2,.96,0xaeb8ad)
 b(20.4,4.16,1.24,4.2,.09,.07,0x324941)
 const lowerWay=sign(fixture,'계단  ·  2층 ↑',17.92,2.69,0,2.4,.37)
 lowerWay.rotation.y=-Math.PI/2
 const upperWay=sign(fixture,'계단  ·  1층 ↓',17.92,6.39,0,2.4,.37)
 upperWay.rotation.y=-Math.PI/2
 b(0,7.52,0,36.8,.28,25.7,0x43544e)
 for(let x=-16;x<=16;x+=8)b(x,7.86,0,2.6,.43,3.3,0x61736b)
 b(0,-.29,3,64,.55,59,0x75816a)
 b(0,-.038,19.25,37,.07,13.5,0x4b5657)
 for(let x=-16;x<=16;x+=3.4)b(x,.006,22,.055,.012,4.6,0xcdc7a8)
 for(let x=-14;x<=14;x+=4)b(x,.009,14,.08,.017,1.1,0xe6e0c8)
 facade(fixture,solid)
 for(const x of [-19,19,-10,10]){
  b(x,.17,15,3,.4,1.47,0x8c8265)
  for(const dx of [-.85,0,.85]){
   const tx=x+dx
   b(tx,.74,15,.16,.85,.15,0x69543b)
   mesh(fixture,new T.IcosahedronGeometry(.72,0),dx?0x536c3e:0x69864e,tx,1.4,15)
  }
 }
 const truck=vehicle(scene,-12,-8.5,0xb33228)
 truck.rotation.y=Math.PI
 sign(truck,'119',0,1.01,2.96,.57,.23,'#a62c23','#f4e9ce')
 const ambulance=vehicle(scene,-8,20,0xe8e5d5,'ambulance')
 const reserve=vehicle(scene,13.5,18.2,0xc84435)
 reserve.rotation.y=-.17
 sign(reserve,'119',0,1.65,2.94,.83,.27,'#a62c23','#f4e9ce')
 const car=vehicle(scene,6,20,0x364e5b,'car')
 const actor=person(scene,95,0x252d32);actor.group.position.set(4.5,0,17)
 const manager=person(scene,96,0x283746)
 manager.group.position.set(3.1,0,17.1)
 manager.group.rotation.y=.4
 sign(manager.group,'영업팀장',0,2.08,0,.83,.21)
 interactions.push({x:3.1,y:0,z:17.1,label:'영업팀장과 대화',kind:'manager'})
 interactions.push({x:6,y:0,z:19,label:'차량 · 일일 결산',kind:'finish'})
 interactions.push({x:1.2,y:0,z:8,label:'안내 데스크 · 영업 수첩',kind:'notebook'})
 batch(fixture)
 const bollards=new T.InstancedMesh(new T.CylinderGeometry(.085,.13,.83,8),new T.MeshStandardMaterial({color:0xd9a94f,roughness:.8}),12)
 const matrix=new T.Matrix4()
 for(let i=0;i<12;i++){
  const x=i<6?-16+i*2.22:5+i%6*2.22
  bollards.setMatrixAt(i,matrix.makeTranslation(x,.415,13.45))
 }
 bollards.castShadow=true;bollards.receiveShadow=true;scene.add(bollards)
 function floorAt(x,z,previous) {
  if(x>=18&&x<=23&&Math.abs(z)<2.18){
   if(x>=22.4)return 3.7
   const t=T.MathUtils.clamp((x-18)/4.4,0,1)
   if(z>1.22 && previous>2.9)return 3.7
   return t*3.7
  }
  if(x<18&&x>-18&&Math.abs(z)<12.52&&previous>2.05)return 3.7
  return 0
 }
 function blocked(x,z,y,r=.29){
  if(x < -28+r||x>28-r||z< -20+r||z>27-r)return true
  if(x>18.02&&x<22.4&&z>1.22&&z<2.19&&y<2.9)return true
  if(x>17.93&&x<18.18&&Math.abs(z)<1.22&&y>3.4)return true
  const f=y>2.05?1:0
  for(const w of walls){
   if(w.floor===f&&Math.abs(x-w.x)<w.w/2+r&&Math.abs(z-w.z)<w.d/2+r)return true
  }
  for(const d of doors){
   if(d.floor!==f)continue
   if(d.shutter){
    if(d.angle>-1.28&&Math.abs(x-d.x)<d.half+r&&Math.abs(z-d.z)<r+.07)return true
    continue
   }
   const dx=x-(d.x-d.half), dz=z-d.z
   const along=dx*Math.cos(d.angle)-dz*Math.sin(d.angle)
   const across=dx*Math.sin(d.angle)+dz*Math.cos(d.angle)
   if(along>-r&&along<d.half*2+r&&Math.abs(across)<r+.07)return true
  }
  if(y<.4)for(const v of [truck,car,ambulance,reserve])if(Math.abs(x-v.position.x)<1.08+r&&Math.abs(z-v.position.z)<(v===truck||v===reserve?2.85:2.25)+r)return true
  return false
 }
 function location(x,z,y){
  if(x>17.9&&x<23.2&&Math.abs(z)<2.3)return '계단'
  if(Math.abs(x)>18||Math.abs(z)>12.5)return '주차장'
  if(Math.abs(z)<2.2)return (y>2?'2':'1')+'층 복도'
  return rooms.find(r=>r.floor===(y>2?1:0)&&r.side===Math.sign(z)&&Math.abs(x-r.x)<6.1)?.label||'소방서'
 }
 return {doors,rooms,interactions,nodes,seats,truck,actor,manager,floorAt,blocked,location}
}
