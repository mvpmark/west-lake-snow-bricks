// A small Mealy transducer. Only the relation to an action lives here.
// The boat, warmth, people and remembered events belong to the world outside it.
export const modes = Object.freeze(['open','attend','tied','blank'])
export const labels = Object.freeze({open:'照见',attend:'应缘',tied:'系于相',blank:'守白'})
export const signals = Object.freeze(['take','hold','release','hush','return'])
export const resting = Object.freeze({mode:'open', hand:''})
const edge = (mode, hand, effect) => ({next:{mode,hand},effect})
const clear = output => edge('open','',output)

/**
 * Input {op, call, done}. "call" is the situation available NOW.
 * The held object can differ from it. There is no timer, score, winning
 * state, identity or rule that standing still is a mistake.
 */
export function turn(state, {op,call='',done=false}) {
  const {mode,hand} = state
  if (op==='return') return clear('notice')
  if (op==='hush') return call ? edge('blank','','veil') : clear('rest')
  if (mode==='blank') return edge('blank','','veil')
  if (op==='take' && !hand) return call ? edge('attend',call,'begin') : clear('rest')
  if (op==='release') return clear(hand && done ? 'carry' : 'rest')
  if ((op==='hold' || op==='take') && hand) {
    if (call && call!==hand) return edge('tied',hand,'screen')
    return edge('attend',hand,call && !done ? 'do' : 'stay')
  }
  return clear('rest')
}

export const effectText = {
  begin:'有所回应',do:'继续照料',stay:'停一停',screen:'旧景盖住了新信号',
  carry:'手松开，事情留下来',rest:'歇手',veil:'眼前只剩白',notice:'重见眼前'
}
export const opText = {take:'伸手',hold:'仍然按住',release:'松手',hush:'合眼',return:'睁眼'}
export const same = (a,b) => a.mode===b.mode && a.hand===b.hand
export function observe(state, input, at, scene) {
  const {next,effect} = turn(state,input)
  return {from:state,to:next,input,effect,at,scene}
}

// Re-run an actual player input with a single changed condition.
// Both paths go through the same function the scene uses.
export function imagine(event, alternate) {
  return observe(event.from,{...event.input,...alternate},event.at,event.scene)
}
export function replay(events) {
  let current=resting
  for (const e of events) {
    if (!same(current,e.from)) return false
    const {next,effect}=turn(current,e.input)
    if (!same(next,e.to) || effect!==e.effect) return false
    current=next
  }
  return current
}
