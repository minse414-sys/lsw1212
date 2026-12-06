import * as T from 'three'
import { characterSkin, complexions, faceFrontAt } from './face.js'

const bell=(value,width)=>Math.exp(-((value/width)**2))
const eyeTexture=makeEyeTexture()
const browMaterials=new Map()

function makeEyeTexture(){
 const width=256,height=128,data=new Uint8Array(width*height*4)
 for(let row=0;row<height;row++)for(let column=0;column<width;column++){
  const x=(column/(width-1)-.5)*.035,y=(row/(height-1)-.5)*.018
  const r=Math.hypot(x,y)/.0058,angle=Math.atan2(y,x)
  const fibers=.51+.16*Math.sin(angle*37+r*16)+.15*Math.sin(angle*63-r*8)+.11*Math.sin(angle*19+r*37)
  const limbus=T.MathUtils.smoothstep(r,.76,1)
  const amber=bell(r-.53,.19)
  const pupil=T.MathUtils.smoothstep(r,.37,.42)
  const boundary=T.MathUtils.smoothstep(r,.975,1.01)
  const rim=bell(Math.abs(x)-.016,.006)
  const vein=bell(Math.sin(y*880+Math.abs(x)*260+Math.sin(y*1030)*.35),.12)*rim*.22
  const iris=[52+fibers*42+amber*14,34+fibers*33+amber*9,24+fibers*23]
  const sclera=[207+rim*3,200-rim*15-vein*36,190-rim*13-vein*30]
  const color=iris.map((value,index)=>T.MathUtils.lerp(
   T.MathUtils.lerp(12,value*(1-limbus*.53),pupil),sclera[index],boundary,
  ))
  data.set([...color,255],(row*width+column)*4)
 }
 const texture=new T.DataTexture(data,width,height)
 texture.colorSpace=T.SRGBColorSpace
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter
 texture.generateMipmaps=true;texture.needsUpdate=true
 return texture
}

function strip(columns,rows,sample){
 const positions=[],colors=[],uv=[],indices=[]
 for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
  const u=i/columns,v=j/rows
  const {point,color}=sample(u,v)
  positions.push(...point);colors.push(...color);uv.push(u,v)
  if(i===columns||j===rows)continue
  const a=j*(columns+1)+i,b=a+columns+1
  indices.push(a,a+1,b,a+1,b+1,b)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(indices);geometry.computeVertexNormals()
 return geometry
}

function eyelidTargets(make){
 const geometry=make(1)
 geometry.morphAttributes.position=[]
 geometry.morphAttributes.normal=[]
 for(const opening of [0,1.30,.56]){
  const shape=make(opening)
  geometry.morphAttributes.position.push(shape.attributes.position)
  geometry.morphAttributes.normal.push(shape.attributes.normal)
 }
 return geometry
}

function eyeMaterial(center,gaze){
 const material=new T.MeshPhysicalMaterial({map:eyeTexture,roughness:.37,specularIntensity:.44})
 material.onBeforeCompile=shader=>{
  shader.uniforms.eyeCenter={value:center}
  shader.uniforms.eyeGaze={value:gaze}
  shader.vertexShader='uniform vec2 eyeCenter;\nuniform vec2 eyeGaze;\n'+shader.vertexShader
  shader.vertexShader=shader.vertexShader.replace('#include <morphtarget_vertex>',`#include <morphtarget_vertex>
   vMapUv = (transformed.xy - eyeCenter - eyeGaze) / vec2(0.035,0.018) + 0.5;
  `)
 }
 return material
}

export function addEyes(head,id,age,hairColor){
 const eyes=[]
 if(!browMaterials.has(hairColor))browMaterials.set(hairColor,new T.MeshStandardMaterial({color:hairColor,roughness:.88,vertexColors:true,side:T.DoubleSide}))
 for(const side of [-1,1]){
  const centerX=side*(.039+(id%5)*.0017)
  const centerY=.021+(id%4)*.0012+(side===1?(id%3-1)*.0011:0)
  const width=.0152+(id%6)*.00034
  const upper=.0041+(id%4)*.00055,lower=.0030+(id%3)*.00032
  const gaze=new T.Vector2()
  const eye=new T.Group()
  const sample=(u,amount)=>{
   const along=u*2-1
   const arch=Math.max(0,1-along**2)**.78
   const x=centerX+along*width
   const seam=centerY+side*along*(.001+(id%5-2)*.0006)-.00035*arch
   return {x,arch,upper:seam+upper*arch*amount,lower:seam-lower*arch*amount,seam}
  }
  const sclera=eyelidTargets(opening=>strip(28,8,(u,v)=>{
   const shape=sample(u,opening)
   const y=T.MathUtils.lerp(shape.lower,shape.upper,v)
   const bulge=.00045+shape.arch*(.00025+.00095*Math.sin(v*Math.PI))
   return {point:[shape.x,y,faceFrontAt(shape.x,y,id)+bulge],color:[1,1,1]}
  }))
  const globe=new T.Mesh(sclera,eyeMaterial(new T.Vector2(centerX,centerY),gaze))
  globe.userData.ownedGeometry=true
  globe.userData.ownedMaterial=true
  eye.add(globe)
  for(const isUpper of [false,true]){
   const lid=eyelidTargets(opening=>strip(28,5,(u,v)=>{
    const shape=sample(u,opening)
    const t=isUpper?v:1-v
    const base=isUpper?shape.upper:shape.lower
    const y=base+(isUpper?.0088:-.0067)*shape.arch*t
    const ridge=shape.arch*(.00165*(1-t)+.00064*Math.sin(Math.PI*t))
    const shadow=bell(t,.22)*(.28+(isUpper?.33:.08))*shape.arch
    const crease=isUpper&&id%3!==0?.12*bell(t-.60,.13)*shape.arch:0
    const skin=complexions(shape.x,y,id)
    const color=skin.map((value,i)=>value*(1-shadow-crease-(i===0?0:.041*(1-t)*shape.arch)))
    const blendIntoSkin=.0017*T.MathUtils.smoothstep(t,.44,1)
    return {point:[shape.x,y,faceFrontAt(shape.x,y,id)+.0003+ridge-blendIntoSkin],color}
   }))
   const lidMesh=new T.Mesh(lid,characterSkin(id,age))
   lidMesh.userData.ownedGeometry=true
   lidMesh.morphTargetInfluences=globe.morphTargetInfluences
   eye.add(lidMesh)
  }
  const browGeometry=strip(40,4,(u,v)=>{
   const along=u*2-1,taper=Math.max(0,1-along**2)
   const x=centerX+side*along*.020
   const y=centerY+.0173+.0031*taper+along*.0011+taper**.7*(v-.5)*(.0031+id%4*.00045)
   const shade=.72+.16*Math.sin(along*130+v*8)+.12*Math.sin(along*241-v*10)
   return {point:[x,y,faceFrontAt(x,y,id)+.00065],color:[shade,shade,shade]}
  })
  const brow=new T.Mesh(browGeometry,browMaterials.get(hairColor))
  brow.userData.ownedGeometry=true
  eye.add(brow)
  head.add(eye)
  eyes.push({globe,brow,gaze})
 }
 return eyes
}

const frames=new T.MeshStandardMaterial({color:0x24292a,roughness:.48})
export function addGlasses(head,id){
 const center=.039+(id%5)*.0017,baseline=.024
 function frame(points,closed){
  const curve=new T.CatmullRomCurve3(points,closed)
  const glasses=new T.Mesh(new T.TubeGeometry(curve,closed?40:12,.00155,5,closed),frames)
  glasses.userData.ownedGeometry=true
  head.add(glasses)
 }
 for(const side of [-1,1]){
  const outline=[]
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8,x=side*center+.022*Math.cos(a),y=baseline+.014*Math.sin(a)
   outline.push(new T.Vector3(x,y,faceFrontAt(x,y,id)+.007))
  }
  frame(outline,true)
 }
 const bridge=[-1,-.5,0,.5,1].map(u=>{
  const x=u*(center-.021),y=baseline+.002*(1-u*u)
  return new T.Vector3(x,y,faceFrontAt(x,y,id)+.007)
 })
 frame(bridge,false)
}
