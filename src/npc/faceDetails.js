import * as T from 'three'
import { characterSkin, complexions, earAttachment, faceFrontAt } from './face.js'

const bell=(value,width)=>Math.exp(-((value/width)**2))
const mouthCache=new Map()
const enamel=new T.MeshStandardMaterial({color:0xd9c6ad,vertexColors:true,roughness:.59})
const mouthTargets=[{open:1},{round:1},{curve:1},{curve:-1},{spread:1}]

function grid(columns,rows,vertex,reverse=false){
 const positions=[],colors=[],uv=[],indices=[]
 for(let row=0;row<=rows;row++){
  for(let column=0;column<=columns;column++){
   const u=column/columns,v=row/rows
   const {position,color}=vertex(u,v,row)
   positions.push(...position);colors.push(...color);uv.push(u,v)
   if(column>=columns||row>=rows)continue
   const a=row*(columns+1)+column,b=a+columns+1
   if(reverse)indices.push(a,b,a+1,a+1,b,b+1)
   else indices.push(a,a+1,b,a+1,b+1,b)
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(indices)
 geometry.computeVertexNormals()
 return geometry
}

function withMouthTargets(make){
 const geometry=make()
 geometry.morphAttributes.position=[]
 geometry.morphAttributes.normal=[]
 for(const target of mouthTargets){
  const shape=make(target)
  geometry.morphAttributes.position.push(shape.attributes.position)
  geometry.morphAttributes.normal.push(shape.attributes.normal)
 }
 return geometry
}

function mouthGeometry(id){
 const center=-.064*(.94+(id%4)*.033)+(id%7-3)*.00062
 const width=.023+(id%8)*.00095
 const top=.0042+(id%5)*.00044
 const bottom=.0051+(id%6)*.00047
 function outline(along,{open=0,round=0,curve=0,spread=0}){
  const distance=Math.abs(along)
  const taper=Math.max(0,1-along**2)
  const silhouette=taper**.72
  const corner=distance**2
  const x=(id%3-1)*.0008+along*width*(1-.20*round+.12*spread)
  const seam=center+(id%5-2)*.00055*corner+(id%3-1)*.00058*along+.0041*curve*corner
  const opening=(.00018+.015*open)*silhouette
  return {distance,taper,silhouette,x,innerUpper:seam+opening*.22,innerLower:seam-opening*.78}
 }
 const lips=withMouthTargets((pose={})=>grid(28,12,(u,v,row)=>{
  const along=u*2-1
  const {distance,taper,silhouette,x,innerUpper,innerLower}=outline(along,pose)
  const cupid=.79+.26*bell(distance-.28,.16)-.12*bell(distance,.12)
  const upper=row>=8,lower=row<=4
  const lip=upper||lower
  const t=upper?(row-8)/4:lower?(4-row)/4:(row-4)/4
  const thickness=upper?top*cupid:bottom*(1-.13*distance)
  const y=lip?(upper?innerUpper:innerLower)+(upper?1:-1)*thickness*silhouette*t:T.MathUtils.lerp(innerLower,innerUpper,t)
  const ridge=(.0017*(1-t)+Math.sin(t*Math.PI)*(upper?.00145:.0023))*silhouette
  const z=faceFrontAt(x,y,id)+.00055+(lip?ridge:.0017*silhouette*Math.abs(2*t-1))+.0013*(pose.round||0)*silhouette
  const skin=complexions(x,y,id)
  const pigment=lip?(1-t**2.2)*taper**.32:1
  const lipLines=lip?.021*bell(Math.sin(along*62+id),.25)*Math.sin(t*Math.PI):0
  const ink=lip?(upper?[.91,.57,.56]:[1,.65,.64]):[.39,.18,.17]
  const color=skin.map((value,index)=>value*(T.MathUtils.lerp(1,ink[index],pigment)-lipLines))
  return {position:[x,y,z],color}
 }))
 const teeth=withMouthTargets((pose={})=>grid(56,4,(u,v)=>{
  const along=(u*2-1)*.63
  const {x,innerUpper,silhouette}=outline(along,pose)
  const slot=u*8
  const gap=bell(slot-Math.round(slot),.12)
  const y=innerUpper-.0003-(1-v)*(.0019+.001*silhouette)*(.83+.17*(1-gap))
  const z=faceFrontAt(x,y,id)+(.0022+.0013*(pose.round||0)-.0008*gap)*silhouette
  const shade=.94-.27*gap-.12*Math.abs(along)-.08*v
  return {position:[x,y,z],color:[shade,shade,shade]}
 }))
 return {lips,teeth}
}

export function makeMouth(head,id,age){
 if(!mouthCache.has(id))mouthCache.set(id,mouthGeometry(id))
 const geometry=mouthCache.get(id)
 const mouth=new T.Mesh(geometry.lips,characterSkin(id,age))
 const teeth=new T.Mesh(geometry.teeth,enamel)
 teeth.morphTargetInfluences=mouth.morphTargetInfluences
 teeth.visible=false
 mouth.add(teeth)
 mouth.receiveShadow=true
 head.add(mouth)
 return {mouth,teeth}
}

export function addEars(head,id,age){
 for(const side of [-1,1]){
  const height=.034+(id%7)*.00095
  const width=.018+(id%5)*.0007
  const center=-.010+(id%3-1)*.002+side*.0008
  const geometry=grid(28,16,(u,r)=>{
   const angle=u*Math.PI*2
   const vertical=Math.cos(angle)*r,horizontal=Math.sin(angle)*r
   const frontness=horizontal
   const y=center+height*vertical
   const z=-.008+width*horizontal*(.91+.21*vertical)-vertical*.008
   const rim=.010*bell(r-.79,.105)*(.87+.18*vertical)
   const antihelix=.007*bell(r-.51+.13*frontness,.10)*bell(frontness+.27,.53)*bell(vertical-.11,.66)
   const upperFork=.003*bell(frontness-.06,.16)*bell(vertical-.46,.14)
   const concha=bell(frontness-.23,.25)*bell(vertical+.14,.32)
   const tragus=.0065*bell(frontness-.57,.17)*bell(vertical+.12,.18)
   const lobe=.0085*bell(vertical+.72,.22)*bell(frontness-.04,.49)
   const recessed=.0045*concha
   const depth=earAttachment(y,id)-.0085+(.013+rim+antihelix+upperFork+tragus+lobe-recessed)*(1-r**7)
   const shade=1-.37*concha-.06*bell(r-.64,.11)
   const cartilage=1-T.MathUtils.smoothstep(r,.70,1)
   return {position:[side*depth,y,z],color:[shade*(1+.03*cartilage),shade*(1-.07*cartilage),shade*(1-.11*cartilage)]}
  },side>0)
  const ear=new T.Mesh(geometry,characterSkin(id,age))
  ear.userData.ownedGeometry=true
  ear.castShadow=true
  ear.receiveShadow=true
  head.add(ear)
 }
}
