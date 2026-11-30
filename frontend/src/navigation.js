/* Small hash router: works with the existing static server and browser Back. */
(function () {
  const paths={Catalog:'discover',Search:'search',SavedStories:'stories',MyScenarios:'studio',Preferences:'preferences',PersonasScreen:'personas'};
  const fields=['q','genre','tone','gender','life_stage','mode','search_type'];
  function searchParams(input={}) {
    const output={};
    for(const field of fields)if(typeof input[field]==='string'&&input[field].trim())output[field]=input[field].trim().slice(0,field==='q'?200:50);
    if(!['hybrid','semantic','keyword'].includes(output.search_type))delete output.search_type;
    return output;
  }
  function toHash(screen,params={}) {
    if(screen==='ScenarioEditor')return '#/scenario/'+encodeURIComponent(params.scenarioId);
    if(screen==='ChatScreen'||screen==='MemoryScreen')return '#/'+(screen==='ChatScreen'?'story':'memory')+'/'+encodeURIComponent(params.conversationId);
    const query=screen==='Search'?new URLSearchParams(searchParams(params)).toString():'';
    return '#/'+(paths[screen]||'discover')+(query?'?'+query:'');
  }
  function fromHash(hash) {
    const [path,query='']=String(hash).replace(/^#\/?/,'').split('?');
    const screen=Object.keys(paths).find(key=>paths[key]===path);
    if(screen)return {screen,params:screen==='Search'?searchParams(Object.fromEntries(new URLSearchParams(query))):{}};
    const match=/^(scenario|story|memory)\/([1-9]\d*)$/.exec(path);
    if(match)return {screen:{scenario:'ScenarioEditor',story:'ChatScreen',memory:'MemoryScreen'}[match[1]],params:{[match[1]==='scenario'?'scenarioId':'conversationId']:Number(match[2])}};
    return null;
  }
  window.RPNavigation={toHash,fromHash,searchParams};
})();
