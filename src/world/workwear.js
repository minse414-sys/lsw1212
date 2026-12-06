import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

const work=[
 [.89,.173,.107],[.92,.187,.114],[.98,.184,.122],[1.035,.178,.125],
 [1.11,.194,.130],[1.19,.211,.133],[1.28,.219,.128],[1.334,.213,.113],
 [1.36,.193,.101],[1.379,.099,.077],[1.414,.061,.060],
]
const suit=[
 [.891,.160,.102],[.919,.183,.109],[.965,.177,.117],[1.046,.170,.122],
 [1.13,.190,.127],[1.23,.208,.134],[1.30,.219,.128],[1.345,.218,.115],
 [1.366,.201,.098],[1.388,.093,.075],[1.412,.060,.057],
]
const orangeUniforms=[0xc95820,0xda6425,0xc45a26,0xd26e27,0xc65d24,0xd2672f]
export const customerUniform=id=>orangeUniforms[id%orangeUniforms.length]

function contour(value,power){
 return Math.sign(value)*Math.abs(value)**(2/power)
}

function tailored(profile,power,creases=0){
 const positions=[],uv=[],indices=[],segments=28
 for(const [row,[y,width,depth,shift=0]] of profile.entries()){
  for(let i=0;i<=segments;i++){
   const a=i/segments*Math.PI*2
   const fold=creases*Math.sin(a*4+y*60)*Math.sin(a*2-y*12)
   positions.push(contour(Math.sin(a),power)*(width+fold),y,shift+contour(Math.cos(a),power)*(depth+fold))
   uv.push(i/segments,y*3)
   if(i===segments||row===profile.length-1)continue
   const n=row*(segments+1)+i,m=n+segments+1
   indices.push(n,n+1,m,n+1,m+1,m)
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setIndex(indices);geometry.computeVertexNormals()
 return geometry
}

const neck=tailored([[1.370,.074,.064,-.009],[1.410,.061,.055,-.013],[1.448,.053,.047,-.017],
 [1.479,.053,.048,-.019],[1.508,.060,.049,-.014],[1.542,.062,.047,-.009]],2.2,.0016)
const neckColors=[]
for(let i=0;i<neck.attributes.position.count;i++){
 const u=neck.attributes.uv.getX(i),y=neck.attributes.position.getY(i)
 const collarShade=T.MathUtils.smoothstep(y,1.37,1.47)
 const tendon=.035*Math.cos(u*Math.PI*8+y*24)
 const value=.84+collarShade*.13+tendon
 neckColors.push(value,value*.98,value*.96)
}
neck.setAttribute('color',new T.Float32BufferAttribute(neckColors,3))

const clothGeometry={
 work:tailored(work,3.1,.0017),suit:tailored(suit,2.85,.001),
 shirtCollar:tailored([[1.384,.070,.064],[1.407,.064,.059,-.005],[1.425,.061,.055,-.010]],2.3),
 workArm:tailored([[-.25,.050,.050],[-.20,.053,.056],[-.14,.065,.061],[-.09,.067,.067],[-.036,.069,.064],[.005,.051,.047],[.022,.012,.018]],2.9,.002),
 suitArm:tailored([[-.25,.050,.050],[-.18,.055,.053],[-.095,.061,.057],[-.03,.068,.063],[.007,.055,.050],[.023,.018,.018]],2.75,.001),
 cuff:tailored([[-.21,.038,.038],[-.183,.041,.041],[-.13,.047,.045],[-.071,.052,.051],[-.026,.053,.053],[.012,.046,.045]],2.85,.002),
 shin:tailored([[-.402,.049,.056],[-.351,.054,.059],[-.26,.059,.060],[-.137,.064,.066],[-.048,.064,.071],[.025,.059,.068]],2.7,.002),
 belt:tailored([[.897,.182,.113],[.901,.185,.115],[.922,.192,.119],[.929,.190,.117]],3.1),
 shoeUpper:tailored([[-.042,.065,.127,.047],[-.031,.067,.129,.047],[-.013,.062,.123,.046],
  [.003,.056,.104,.033],[.022,.051,.078,.012],[.044,.046,.056,-.009],[.058,.043,.048,-.012]],2.7,.001),
 outsole:tailored([[-.059,.0001,.0001,.046],[-.059,.062,.122,.046],[-.057,.067,.128,.046],[-.044,.069,.131,.046],[-.036,.065,.127,.046]],2.9),
}

const fibers=new Uint8Array(32*32*4)
for(let i=0;i<32*32;i++){
 const column=i%32,row=Math.floor(i/32)
 const height=126+((column+row)%3===0?20:-5)+((column*17+row*11)%13)
 fibers.set([height,height,height,255],i*4)
}
const weave=new T.DataTexture(fibers,32,32)
weave.wrapS=weave.wrapT=T.RepeatWrapping
weave.repeat.set(4,4)
weave.magFilter=T.LinearFilter;weave.minFilter=T.LinearMipmapLinearFilter
weave.generateMipmaps=true;weave.needsUpdate=true
const fabric=new Map()

function textile(color){
 if(!fabric.has(color))fabric.set(color,new T.MeshStandardMaterial({
  color,roughness:.91,bumpMap:weave,bumpScale:.00042,
 }))
 return fabric.get(color)
}

function mount(parent,geometry,material){
 const mesh=new T.Mesh(geometry,material)
 mesh.castShadow=true;mesh.receiveShadow=true
 parent.add(mesh)
 return mesh
}

export function wear(parent,kind,color){
 return mount(parent,clothGeometry[kind],textile(color))
}

export function addNeck(parent,skin){
 return mount(parent,neck,skin)
}

function upperTrousers(){
 const position=[],uv=[],indices=[],joints=[],weights=[]
 const segments=24,half=segments/2
 const seamPairs=[[],[]]
 for(const [sideIndex,side] of [-1,1].entries()){
  function ring(limit,shape){
   const start=position.length/3
   for(let i=0;i<=limit;i++){
    const angle=i/segments*Math.PI*2
    const {x,y,z,thigh}=shape(i,Math.sin(angle),Math.cos(angle))
    position.push(side*x,y,z)
    uv.push(sideIndex===1?i/segments:1-i/segments,y*3)
    joints.push(0,sideIndex+1,0,0)
    weights.push(1-thigh,thigh,0,0)
   }
   return start
  }
  function join(upper,lower,limit){
   for(let i=0;i<limit;i++){
    const a=upper+i,b=lower+i
    if(side===1)indices.push(a,b,a+1,a+1,b,b+1)
    else indices.push(a,a+1,b,a+1,b+1,b)
   }
  }
  const waist=ring(half,(_,s,c)=>({x:.181*contour(s,2.9),y:.916,z:.108*contour(c,2.9),thigh:0}))
  const hips=ring(half,(_,s,c)=>({x:.183*contour(s,2.8),y:.880,z:.106*contour(c,2.8),thigh:.18*Math.abs(s)}))
  const fork=ring(segments,(i,s,c)=>i<=half
   ?{x:.183*contour(s,2.7),y:.839+.008*s,z:.092*contour(c,2.6),thigh:.56*Math.abs(s)}
   :{x:0,y:.813+.026*Math.abs(c),z:.092*contour(c,2.6),thigh:0})
  seamPairs[sideIndex].push(waist,waist+half,hips,hips+half,fork,fork+half)
  for(let i=half+1;i<=segments;i++)seamPairs[sideIndex].push(fork+i)
  join(waist,hips,half);join(hips,fork,half)
  let previous=fork
  for(const [y,width,depth,thigh] of [
   [.800,.086,.086,.91],[.737,.078,.083,1],[.65,.071,.077,1],
   [.54,.064,.072,1],[.485,.061,.069,1],[.445,.057,.067,1],
  ]){
   const next=ring(segments,(_,s,c)=>({
    x:.096+width*contour(s,2.65),y,z:depth*contour(c,2.65),thigh,
   }))
   join(previous,next,segments)
   previous=next
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
 geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 geometry.setIndex(indices)
 geometry.computeVertexNormals()
 const normals=geometry.attributes.normal
 const a=new T.Vector3(),b=new T.Vector3()
 for(const [i,left] of seamPairs[0].entries()){
  const right=seamPairs[1][i]
  a.fromBufferAttribute(normals,left).add(b.fromBufferAttribute(normals,right)).normalize()
  normals.setXYZ(left,a.x,a.y,a.z);normals.setXYZ(right,a.x,a.y,a.z)
 }
 return geometry
}

const trousersGeometry=upperTrousers()

export function dressTrousers(body,legs,color){
 const pelvis=new T.Bone()
 body.add(pelvis)
 const trousers=new T.SkinnedMesh(trousersGeometry,textile(color))
 trousers.castShadow=true;trousers.receiveShadow=true
 trousers.name='trousers'
 body.add(trousers)
 body.updateWorldMatrix(true,true)
 trousers.bind(new T.Skeleton([pelvis,...legs]))
 trousers.computeBoundingSphere()
 trousers.boundingSphere.radius+=.29
 return pelvis
}

const buckleGeometry=new T.BoxGeometry(.046,.029,.008)
const buckleInset=new T.BoxGeometry(.032,.016,.002)
const beltLoop=new T.BoxGeometry(.012,.041,.004)

export function dressBelt(body,color){
 wear(body,'belt',0x302d29)
 for(const angle of [-2.4,-1.22,-.49,.49,1.22,2.4]){
  const loop=mount(body,beltLoop,textile(shade(color,.74)))
  loop.position.set(.191*contour(Math.sin(angle),3.1),.913,.119*contour(Math.cos(angle),3.1))
  loop.rotation.y=angle
 }
 const buckle=mount(body,buckleGeometry,textile(0x73746c))
 buckle.position.set(.009,.913,.124)
 const inset=mount(body,buckleInset,textile(0x3f3930))
 inset.position.set(.012,.913,.128)
}

const laceGeometries=Array.from({length:4},(_,i)=>{
 const z=.013+i*.015,y=[.061,.058,.052,.044][i],w=.026+i*.0018
 const path=new T.CatmullRomCurve3([
  new T.Vector3(-w,y-.002,z-.003),new T.Vector3(0,y+.003,z),new T.Vector3(w,y-.002,z+.003),
 ])
 return new T.TubeGeometry(path,7,.0013,4,false)
})

export function dressShoes(foot,side,formal){
 const leather=formal?0x221c19:0x22272a
 wear(foot,'outsole',formal?0x181616:0x161a1d)
 const upper=wear(foot,'shoeUpper',leather)
 upper.rotation.y=side*.035
 for(const lace of laceGeometries)mount(foot,lace,textile(formal?0x302722:0x3d4344))
}

function jacketFront(x,y,formal){
 const profile=formal?suit:work
 const upper=profile.findIndex(ring=>ring[0]>y)
 const a=profile[Math.max(0,upper-1)],b=profile[upper<0?profile.length-1:upper]
 const t=a===b?0:T.MathUtils.clamp((y-a[0])/(b[0]-a[0]),0,1)
 const width=T.MathUtils.lerp(a[1],b[1],t),depth=T.MathUtils.lerp(a[2],b[2],t)
 const power=formal?2.85:3.1
 return depth*Math.max(0,1-Math.min(1,Math.abs(x/width))**power)**(1/power)
}

function panel(parent,points,color,formal,offset=.004){
 const outline=points.map(([x,y])=>new T.Vector2(x,y))
 const triangles=T.ShapeUtils.triangulateShape(outline,[])
 const positions=[],uv=[]
 for(const triangle of triangles){
  const [a,b,c]=triangle.map(i=>points[i])
  const steps=4
  const sample=(u,v)=>{
   u/=steps;v/=steps
   const w=1-u-v
   const x=a[0]*w+b[0]*u+c[0]*v,y=a[1]*w+b[1]*u+c[1]*v
   const lift=(a[2]||0)*w+(b[2]||0)*u+(c[2]||0)*v
   positions.push(x,y,jacketFront(x,y,formal)+offset+lift)
   uv.push(x*3,y*3)
  }
  for(let i=0;i<steps;i++)for(let j=0;j<steps-i;j++){
   sample(i,j);sample(i+1,j);sample(i,j+1)
   if(i+j<steps-1){sample(i+1,j);sample(i+1,j+1);sample(i,j+1)}
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const panelGeometry=mergeVertices(geometry)
 panelGeometry.computeVertexNormals()
 return mount(parent,panelGeometry,textile(color))
}

function trim(parent,path,color,radius,formal,offset=.006){
 const curve=new T.CatmullRomCurve3(path.map(([x,y])=>new T.Vector3(x,y,jacketFront(x,y,formal)+offset)))
 mount(parent,new T.TubeGeometry(curve,Math.max(4,path.length*3),radius,4,false),textile(color))
}

function shade(color,factor){
 return new T.Color(color).multiplyScalar(factor).getHex()
}

export function dressJacket(body,color,job,id){
 const formal=id>=90
 wear(body,formal?'suit':'work',color)
 const seam=shade(color,.62),edge=shade(color,1.22)
 if(formal){
  wear(body,'shirtCollar',0xdeddd3)
  panel(body,[[-.063,1.391],[.063,1.391],[.074,1.332],[0,1.086],[-.074,1.332]],0xdeddd3,true,.006)
  panel(body,[[-.017,1.344],[0,1.358],[.018,1.344],[.012,1.322],[-.012,1.322]],id===96?0x456783:0x80504c,true,.014)
  panel(body,[[-.010,1.324],[.010,1.324],[.019,1.163],[.002,1.142],[-.018,1.162]],id===96?0x385d7c:0x75423f,true,.011)
  for(const side of [-1,1]){
   const mirror=points=>points.map(([x,y,z])=>[x*side,y,z])
   panel(body,mirror([[.058,1.395,.007],[.105,1.367,.012],[.129,1.324,.008],[.096,1.322,.010],
    [.117,1.289,.005],[.024,1.118,.003],[.043,1.266,.010]]),edge,true,.014)
   panel(body,mirror([[.013,1.347,.002],[.059,1.394,.004],[.070,1.356,.006],[.031,1.320,.003]]),0xeeeae2,true,.012)
   trim(body,mirror([[.115,1.286],[.079,1.217],[.033,1.136]]),edge,.00125,true,.018)
   trim(body,mirror([[.091,1.04],[.136,1.045],[.178,1.049]]),seam,.0023,true)
  }
  trim(body,[[.084,1.228],[.136,1.233],[.174,1.238]],seam,.0023,true)
  if(id===96)panel(body,[[.108,1.236],[.157,1.239],[.152,1.249],[.129,1.246],[.113,1.251]],0xb8c7d3,true)
  for(const y of [1.09,1.005,.953]){
   const button=mount(body,buttonGeometry,textile(seam))
   button.rotation.x=Math.PI/2
   button.position.set(.008,y,jacketFront(.008,y,true)+.007)
  }
  return
 }
 const trimColor={구조:0xc9ae64,진압:0xb48e5b,구급:0x8bbab3,행정:0x87949e}[job]??0x9b9973
 panel(body,[[-.013,.936],[.013,.936],[.012,1.368],[-.012,1.368]],seam,false)
 trim(body,[[0,.948],[0,1.12],[0,1.285],[0,1.378]],edge,.0018,false)
 for(const side of [-1,1]){
  const mirror=points=>points.map(([x,y,z])=>[x*side,y,z])
  panel(body,mirror([[.043,1.392,.005],[.071,1.414,.008],[.087,1.382,.006],[.060,1.324,.008],[.014,1.361,.003]]),edge,false,.008)
  panel(body,mirror([[.054,1.198],[.151,1.205],[.152,1.147],[.139,1.135],[.059,1.137]]),shade(color,.87),false,.008)
  panel(body,mirror([[.05,1.209],[.155,1.217],[.156,1.195],[.116,1.184],[.051,1.191]]),edge,false,.010)
  trim(body,mirror([[.056,1.211],[.102,1.216],[.148,1.219]]),seam,.0012,false,.014)
  panel(body,mirror([[.024,1.012],[.174,1.021],[.172,1.038],[.024,1.031]]),trimColor,false,.004)
  trim(body,mirror([[.080,1.345],[.137,1.335],[.192,1.312]]),seam,.0018,false)
 }
 panel(body,[[.069,1.259],[.134,1.259],[.134,1.281],[.069,1.281]],trimColor,false)
}

const buttonGeometry=new T.CylinderGeometry(.0048,.0055,.0032,10)
