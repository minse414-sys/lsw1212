// Local A* detours around furniture. The station's existing doorway waypoints
// remain the long-distance route so this search never needs the whole map.
export function detour(start,goal,blocked){
 const step=.46, span=6
 const open=[{x:0,z:0,cost:0,estimate:0,parent:null}]
 const seen=new Map([['0:0',0]])
 const directions=[[1,0],[0,1],[-1,0],[0,-1]]
 const wx=node=>start.x+node.x*step,wz=node=>start.z+node.z*step
 const heuristic=node=>Math.hypot(wx(node)-goal.x,wz(node)-goal.z)
 let best=open[0]
 for(let attempt=0;open.length&&attempt<70;attempt++){
  open.sort((a,b)=>a.estimate-b.estimate)
  const node=open.shift()
  if(heuristic(node)<heuristic(best))best=node
  if(heuristic(node)<step*.9)break
  for(const [dx,dz] of directions){
   const child={x:node.x+dx,z:node.z+dz,cost:node.cost+step,parent:node}
   const key=child.x+':'+child.z
   if(Math.abs(child.x)>span||Math.abs(child.z)>span||(seen.get(key)??Infinity)<=child.cost||blocked(wx(child),wz(child)))continue
   seen.set(key,child.cost)
   child.estimate=child.cost+heuristic(child)
   open.push(child)
  }
 }
 const path=[]
 for(let node=best;node.parent;node=node.parent)path.unshift({x:wx(node),z:wz(node)})
 return path
}