import * as T from 'three'

const rings=[
 [-.137,.018,.035,-.009],[-.126,.048,.056,-.002],[-.107,.075,.074,0],
 [-.078,.093,.083,-.001],[-.044,.104,.091,-.002],[-.006,.110,.093,-.004],
 [.030,.107,.094,-.006],[.065,.107,.092,-.013],[.101,.095,.082,-.015],
 [.130,.074,.068,-.017],[.148,.039,.044,-.020],[.154,.003,.009,-.022]
]
const gaussian=(v,s)=>Math.exp(-((v/s)**2))
function surface(rows,segments,vertex){
 const positions=[],indices=[],uv=[]
 rows.forEach((row,j)=>{
  for(let i=0;i<=segments;i++){
   positions.push(...vertex(row,(i/segments-.5)*Math.PI*2,j))
   uv.push(i/segments,j/(rows.length-1))
   if(i<segments&&j<rows.length-1){
    const a=j*(segments+1)+i
    indices.push(a,a+1,a+segments+1,a+1,a+segments+2,a+segments+1)
   }
  }
 })
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(indices);geometry.computeVertexNormals()
 return geometry
}
const faces=new Map(), haircuts=new Map(), skins=new Map()
const skinTones=[0xd1a385,0xc09273,0xe2b79d,0xcda48d,0xdcb094,0xb9896b]
function skinMap(){
 const size=128, data=new Uint8Array(size*size*4)
 let seed=749
 for(let i=0;i<data.length;i+=4){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const color=128+((seed>>>25)-64)*.56
  data.set([color,color,color,255],i)
 }
 const texture=new T.DataTexture(data,size,size,T.RGBAFormat)
 texture.wrapS=T.RepeatWrapping
 texture.wrapT=T.RepeatWrapping
 texture.repeat.set(1.1,1.4)
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter
 texture.generateMipmaps=true;texture.needsUpdate=true
 return texture
}
const pores=skinMap()
export function characterSkin(id,age){
 const key=(id%6)+':'+Math.floor(age/10)
 if(!skins.has(key))skins.set(key,new T.MeshPhysicalMaterial({color:skinTones[id%6],roughness:.72+Math.min(.08,age/900),clearcoat:.035,bumpMap:pores,bumpScale:.00165,vertexColors:true}))
 return skins.get(key)
}
export function faceMesh(head,id,age){
 if(!faces.has(id)){
  const geometry=surface(rings,40,([y,width,depth,offset],angle)=>{
  const widthVariation=.94+(id%6)*.026
  const jaw=(id%5-2)*.11*gaussian(y+.093,.065)
  const height=.94+(id%4)*.033
  const x=Math.sin(angle)*width*(widthVariation+jaw)
  const front=Math.max(0,Math.cos(angle))
  let z=depth*Math.cos(angle)+offset
  z+=front*(.032*gaussian(x,.024)*gaussian(y-.002,.049)+.010*gaussian(Math.abs(x)-.016,.011)*gaussian(y+.028,.013)+.011*gaussian(x,.043)*gaussian(y+.068,.038))
  z+=front*.012*gaussian(Math.abs(x)-.069,.025)*gaussian(y+.025,.03)
  z-=front*.014*gaussian(Math.abs(x)-.046,.024)*gaussian(y-.028,.018)
  return [x+(id%3-1)*y*.016,y*height,z]
  })
  const {position,uv}=geometry.attributes
  const colors=[]
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i)
   const front=Math.max(0,Math.cos((uv.getX(i)-.5)*Math.PI*2))
   const cheek=front*gaussian(Math.abs(x)-.067,.028)*gaussian(y+.030,.040)
   const eyeShadow=front*gaussian(Math.abs(x)-.046,.026)*gaussian(y-.007,.013)
   const stubble=(id%4===0?.16:.045)*front*gaussian(y+.108,.027)
   const warmth=.026*Math.sin(x*78+y*29+id)
   colors.push(1+cheek*.075-eyeShadow*.06-stubble+warmth,1-cheek*.062-eyeShadow*.15-stubble*.9+warmth,1-cheek*.085-eyeShadow*.13-stubble*.84+warmth)
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  faces.set(id,geometry)
 }
 const face=new T.Mesh(faces.get(id),characterSkin(id,age))
 face.castShadow=true;face.receiveShadow=true;head.add(face)
 return face
}
const hairColors=[0x242221,0x37302b,0x24272a,0x4e443e,0x525054,0x7b736b]
const hairMaterials=new Map()
function skullAt(y){
 const end=rings.findIndex(row=>row[0]>=y)
 if(end<=0)return end===0?rings[0]:rings.at(-1)
 const a=rings[end-1],b=rings[end]
 const t=(y-a[0])/(b[0]-a[0])
 return a.map((v,i)=>T.MathUtils.lerp(v,b[i],t))
}
export function scalpMesh(head,id,age){
 const style=id%12,key=id
 if(!haircuts.has(key)){
  const layers=Array.from({length:13},(_,i)=>i/12)
  const geometry=surface(layers,40,(t,a)=>{
   const front=Math.max(0,Math.cos(a)),back=Math.max(0,-Math.cos(a))
   const recession=(age>=47?.011:0)+.006*Math.sin(a*2+style)
   const line=.035+front*(.044+(style%3)*.014+recession)-back*(style>=9?.104:.047)
   const y=line+(1-t)*(.155-line)
   const [,w,d,z]=skullAt(y)
   const locks=1+Math.sin(a*(style===6?17:9)+t*3)*(.023+(style%3)*.014)
   return [Math.sin(a)*(w*(.94+(id%6)*.026)+.008*t)*locks+(style%3-1)*.01*(1-t),y*(.94+(id%4)*.033)+.01+.012*(1-t),Math.cos(a)*(d+.013*t)*locks+z]
  })
  const uv=geometry.attributes.uv,colors=[]
  for(let i=0;i<uv.count;i++){
   const strand=.87+.13*Math.sin(uv.getX(i)*185+uv.getY(i)*9)+.09*Math.sin(uv.getX(i)*66+style)
   const grey=age>46&&Math.sin(uv.getX(i)*333+i%4)>Math.max(.39,.94-(age-45)*.046)?.18:0
   colors.push(strand+grey,strand+grey,strand+grey)
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  haircuts.set(key,geometry)
 }
 const shade=age>=54?4+id%2:id%4
 if(!hairMaterials.has(shade))hairMaterials.set(shade,new T.MeshStandardMaterial({color:hairColors[shade],roughness:.8,side:T.DoubleSide,vertexColors:true}))
 const hair=new T.Mesh(haircuts.get(key),hairMaterials.get(shade))
 hair.castShadow=true;head.add(hair)
 return hair
}
