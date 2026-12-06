import * as T from 'three'
import { characterSkin } from './face.js'

const handMeshes=new Map()

function loft(rows,sample){
 const points=[],colors=[],indices=[],uv=[],segments=20
 for(const [j,row] of rows.entries())for(let i=0;i<=segments;i++){
  const angle=i/segments*Math.PI*2
  const {point,shade}=sample(row,Math.sin(angle),Math.cos(angle))
  points.push(...point)
  colors.push(shade*1.018,shade*.967,shade*.936)
  uv.push(i/segments,j/(rows.length-1))
  if(i===segments||j===rows.length-1)continue
  const a=j*(segments+1)+i,b=a+segments+1
  indices.push(a,a+1,b,a+1,b+1,b)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(indices);geometry.computeVertexNormals()
 return geometry
}

const flat=value=>Math.sign(value)*Math.abs(value)**.69
const falloff=(value,width)=>Math.exp(-((value/width)**2))
const palms=[[-.071,.022,.006],[-.066,.027,.010],[-.058,.032,.012],[-.045,.034,.014],
 [-.030,.029,.015],[-.017,.025,.013],[-.007,.023,.011],[.005,.022,.010]]

function palmMesh(side){
 return loft(palms,([localY,width,depth],s,c)=>{
  const x=flat(s)*width-side*.002*falloff(localY+.064,.022)
  const atKnuckles=falloff(localY+.062,.012)
  const bones=.0015*falloff(Math.sin((x+.004)*205),.36)*atKnuckles
  const tendons=.0014*falloff(Math.sin((x+.004)*191),.43)*falloff(localY+.033,.028)
  const thenar=.0053*falloff(x-side*.016,.014)*falloff(localY+.032,.025)
  const z=flat(c)*depth+Math.max(0,c)*thenar-Math.max(0,-c)*(bones+tendons)
  const y=localY+x*side*.13*atKnuckles
  return {point:[x,y,z],shade:1-.12*atKnuckles+.04*falloff(localY+.015,.016)}
 })
}

function digitMesh(length,radius,distal){
 const rows=distal?[[-.56,.001,.001],[-.51,.69,.66],[-.40,.88,.75],[-.24,.87,.77],
  [-.09,.8,.72],[.015,.95,.84],[.11,.8,.70]]:[[-.67,.7,.72],[-.56,.91,.87],[-.47,1,.88],[-.38,.87,.77],
  [-.19,.84,.80],[-.04,.98,.94],[.074,.93,.82],[.13,.72,.65]]
 return loft(rows,([y,width,depth],s,c)=>{
  const crease=falloff(y+(distal?.11:.49),.047)
  const creaseShade=crease*(c>0?.13:.065)
  return {point:[flat(s)*radius*width,y*length,flat(c)*radius*depth*(1-.06*crease)],shade:.98-creaseShade}
 })
}

function nailMesh(length,radius){
 const geometry=new T.CircleGeometry(1,12)
 const positions=geometry.attributes.position,colors=[]
 for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),y=positions.getY(i)
  positions.setXYZ(i,x*radius*.63,-length*.34+y*length*.116,-radius*(.77-.15*x*x))
  colors.push(1.055,.88,.848)
 }
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(Array.from(geometry.index.array).reverse())
 geometry.computeVertexNormals()
 return geometry
}

function mount(parent,geometry,material){
 const mesh=new T.Mesh(geometry,material)
 mesh.receiveShadow=true
 parent.add(mesh)
}

export function addHand(wrist,side,id,age){
 if(!handMeshes.has(side))handMeshes.set(side,palmMesh(side))
 const skin=characterSkin(id,age)
 mount(wrist,handMeshes.get(side),skin)
 const fingers=[]
 for(let i=0;i<5;i++){
  const thumb=i===0
  const length=thumb?.033:[0,.043,.048,.045,.037][i]
  const radius=thumb?.009:.0068-(i===4?.001:0)
  const base=new T.Group(),tip=new T.Group()
  base.position.set(side*(thumb?.024:(i-2.5)*.014),thumb?-.026:-.061+(i-2.5)*.0011,thumb?.009:0)
  base.rotation.z=thumb?side*.57:side*(i-2.5)*.040
  base.rotation.x=-.27
  tip.position.y=-length*.53
  tip.rotation.x=-.34
  wrist.add(base);base.add(tip)
  const cacheKey='digit-'+i
  if(!handMeshes.has(cacheKey))handMeshes.set(cacheKey,[
   digitMesh(length,radius,false),digitMesh(length,radius,true),nailMesh(length,radius),
  ])
  const [proximal,distal,nail]=handMeshes.get(cacheKey)
  mount(base,proximal,skin);mount(tip,distal,skin);mount(tip,nail,skin)
  fingers.push({base,tip})
 }
 return fingers
}
