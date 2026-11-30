(function () {
  const h=React.createElement;
  const {Icon,Modal,ErrorBanner}=window.RPComponents;
  function ScenarioCard({scenario,terms=[],onOpen,index=0}) {
    const s=scenario,cast=(s.definition?.cast||[]).filter(c=>c.is_ai);
    const label=slug=>terms.find(t=>t.kind==='genre'&&t.slug===slug)?.label||slug.replaceAll('_',' ');
    return h('article',{className:'scenario-card variant-'+index%4},
      h('button',{className:'scenario-card-cover',onClick:()=>onOpen(s),'aria-label':'Preview '+s.title},
        h('span',{className:'cover-label'},s.rules?.mode==='structured'?'GUIDED ADVENTURE':'FREEFORM ROLEPLAY'),
        h('div',{className:'cover-geometry','aria-hidden':true},h('span'),h('span'),h('span')),
        h('span',{className:'cover-caption'},s.place||'A character-led story'),h('span',{className:'cover-action'},h(Icon,{name:'book',size:17}),'Preview')),
      h('div',{className:'scenario-card-body'},h('div',{className:'scenario-tags'},(s.discovery?.genres||[]).slice(0,2).map(g=>h('span',{key:g},label(g)))),
        h('h3',null,h('button',{onClick:()=>onOpen(s)},s.title)),h('p',{className:'scenario-author',title:s.creator||'a storyteller'},'by '+(s.creator||'a storyteller')),
        h('p',{className:'scenario-premise'},s.introduction||'Meet the characters and make the next moment your own.'),
        h('div',{className:'scenario-card-footer'},h('div',{className:'cast-avatars','aria-hidden':true},cast.slice(0,3).map(c=>h('span',{key:c.id},c.name?.charAt(0)||'?'))),h('span',{className:'cast-names'},cast.map(c=>c.name).slice(0,2).join(' & ')||'Meet the cast'),
          h('button',{className:'card-play',onClick:()=>onOpen(s),'aria-label':'Meet the cast of '+s.title},h(Icon,{name:'chevron',size:18})))));
  }
  function ScenarioGrid({scenarios,terms,onOpen}) {
    return h('div',{className:'scenario-grid'},scenarios.map((s,i)=>h(ScenarioCard,{key:s.id,scenario:s,terms,onOpen,index:i})));
  }
  function ScenarioSkeletons() {
    return h('div',{className:'scenario-grid',role:'status','aria-label':'Loading scenarios'},[0,1,2].map(i=>h('div',{key:i,className:'scenario-skeleton','aria-hidden':true},h('div'),h('span'),h('span'),h('span'))));
  }
  function StartStoryModal({scenario,onStart,onClose}) {
    const {useState,useEffect,useRef}=React,Api=window.RPApi;
    const cast=(scenario.definition?.cast||[]).filter(c=>c.is_ai);
    const [aiCharId,setAiCharId]=useState(cast[0]?.id||''),[personaId,setPersonaId]=useState(''),[responseLen,setResponseLen]=useState('medium');
    const [personas,setPersonas]=useState([]),[loading,setLoading]=useState(false),[err,setErr]=useState(null),[personaError,setPersonaError]=useState(false);
    const busy=useRef(false),request=useRef(crypto.randomUUID());
    useEffect(()=>{let active=true;Api.getPersonas().then(rows=>{if(active)setPersonas(rows);}).catch(()=>{if(active)setPersonaError(true);});return()=>{active=false;};},[]);
    function change(setter,value){request.current=crypto.randomUUID();setErr(null);setter(value);}
    async function start(){
      if(busy.current||!aiCharId)return;busy.current=true;setLoading(true);setErr(null);
      try{const row=await Api.startChat({scenario_id:scenario.id,ai_character_id:aiCharId,request_id:request.current,preferences:{response_length:responseLen},...(personaId?{persona_id:personaId}:{})});onStart(row.conversation_id||row.id);}
      catch(error){setErr(error);}finally{busy.current=false;setLoading(false);}
    }
    const selected=cast.find(c=>String(c.id)===String(aiCharId));
    return h(Modal,{title:scenario.title,wide:true,busy:loading,onClose,footer:h(React.Fragment,null,h('button',{className:'btn-secondary',disabled:loading,onClick:onClose},'Keep exploring'),h('button',{className:'btn-primary',disabled:loading||!aiCharId,onClick:start},loading?'Starting your story…':'Start roleplay'))},
      h('div',{className:'scenario-preview'},h('span',{className:'eyebrow'},'YOUR NEXT CHAPTER'),h('p',{className:'preview-premise'},scenario.introduction||'A conversation, a connection, a story only you can tell.'),
        scenario.place&&h('p',{className:'preview-place'},scenario.place),
        h(ErrorBanner,{error:err}),!cast.length?h('p',null,'This scenario has no available AI character.'):h('div',{className:'preview-setup'},
          h('div',{className:'input-group'},h('label',{className:'label',htmlFor:'start-ai-char'},'Who would you like to meet?'),h('select',{id:'start-ai-char',className:'select',value:aiCharId,disabled:loading,onChange:e=>change(setAiCharId,e.target.value)},cast.map(c=>h('option',{value:c.id,key:c.id},c.name)))),
          selected&&h('div',{className:'character-intro'},h('span',{className:'character-monogram','aria-hidden':true},selected.name?.charAt(0)),h('div',null,h('strong',null,selected.name),h('p',null,selected.role_description||selected.personality||'Discover their story as you play.'))),
          h('div',{className:'form-row'},h('div',{className:'input-group form-col'},h('label',{className:'label',htmlFor:'start-persona'},'Your persona'),h('select',{id:'start-persona',className:'select',disabled:loading,value:personaId,onChange:e=>change(setPersonaId,e.target.value)},h('option',{value:''},'Play as yourself'),personas.map(p=>h('option',{key:p.id,value:p.id},p.name)))),
          h('div',{className:'input-group form-col'},h('label',{className:'label',htmlFor:'start-length'},'Reply length'),h('select',{id:'start-length',className:'select',disabled:loading,value:responseLen,onChange:e=>change(setResponseLen,e.target.value)},['short','medium','long'].map(value=>h('option',{key:value,value},value.charAt(0).toUpperCase()+value.slice(1)))))),
          personaError&&h('p',{className:'editor-help'},'Personas could not be loaded. You can still start without one.'),h('p',{className:'editor-help'},'This starts your own saved playthrough. Come back and continue whenever you like.'))));
  }
  window.RPComponents={...window.RPComponents,ScenarioCard,ScenarioGrid,ScenarioSkeletons,StartStoryModal};
})();
