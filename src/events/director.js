export function createDirector(day,stage,handlers){
 const marks=day.marks
 const trigger=(key,fn)=>{
  if(marks.includes(key))return
  marks.push(key);fn()
 }
 function update(progress){
  if(progress>=1/3)trigger('lunch',()=>handlers.lunch())
  if(progress>=.51)trigger('afternoon',()=>handlers.afternoon())
  if(progress>=.63)trigger('shift',()=>handlers.shift())
  if(progress>=.21)trigger('check',()=>handlers.message('지금 몇 개 했냐? 오전에 집중해라.'))
  if(progress>=.54)trigger('message',()=>handlers.message('점심 먹고 다시 집중하자.'))
  if(progress>=day.eventAt)trigger('dispatch',()=>handlers.dispatch())
  if(progress>=.33+day.eventAt*.28&&(stage>=2||day.eventAt<.25))trigger('rival',()=>handlers.rival())
  if(stage>=5&&progress>.82)trigger('last',()=>handlers.message('마지막 교대다. 지금 가능한 고객부터 만나봐.'))
 }
 return {update,trigger}
}