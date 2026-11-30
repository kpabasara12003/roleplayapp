// Discover: a focused home for published scenarios and saved stories.
(function () {
  const {useState,useEffect}=React,h=React.createElement;
  const {Icon,ScenarioGrid,ScenarioSkeletons,StartStoryModal,ErrorBanner,EmptyState}=window.RPComponents;
  function Catalog({onNavigate}) {
    const [scenarios,setScenarios]=useState([]),[terms,setTerms]=useState([]),[recent,setRecent]=useState([]);
    const [loading,setLoading]=useState(true),[error,setError]=useState(null),[attempt,setAttempt]=useState(0),[preview,setPreview]=useState(null);
    useEffect(()=>{
      let active=true;setLoading(true);setError(null);
      Promise.all([window.RPApi.getCatalog({limit:9}),window.RPApi.getCatalogFilters()]).then(([rows,options])=>{
        if(active){setScenarios(rows.map(row=>({...row.definition,...row})));setTerms(options);}
      }).catch(error=>{if(active)setError(error);}).finally(()=>{if(active)setLoading(false);});
      window.RPApi.getConversations({limit:3}).then(rows=>{if(active)setRecent(rows.filter(row=>row.status!=='archived').slice(0,1));}).catch(()=>{});
      return()=>{active=false;};
    },[attempt]);
    return h('div',{className:'discover-page'},
      h('header',{className:'page-intro'},h('div',null,h('span',{className:'eyebrow'},'A SPACE FOR YOUR IMAGINATION'),h('h1',null,'Discover')),h('button',{className:'btn-secondary',onClick:()=>onNavigate('Search')},h(Icon,{name:'search',size:18}),'Find a roleplay')),
      h('section',{className:'discovery-hero'},
        h('div',{className:'hero-copy'},h('span',{className:'hero-kicker'},h(Icon,{name:'sparkle',size:16}),'A different kind of escape'),
          h('h2',null,'A little curiosity.',h('br'),h('em',null,'An entirely new story.')),
          h('p',null,'Meet someone unexpected. Follow a feeling. Make the next chapter yours, one conversation at a time.'),
          h('div',{className:'hero-actions'},h('button',{className:'btn-primary',onClick:()=>onNavigate('Search')},'Explore roleplays'),h('button',{className:'btn-ghost',onClick:()=>onNavigate('MyScenarios')},h(Icon,{name:'plus',size:17}),'Create a scenario'))),
        h('div',{className:'hero-vignette','aria-hidden':true},h('div',{className:'vignette-orbit'}),h('div',{className:'vignette-card'},h('span',{className:'eyebrow'},'AN OPEN INVITATION'),h('span',{className:'vignette-symbol'},'f.'),h('p',null,'Every story begins',h('br'),'with a possibility.'),h('div',{className:'vignette-line'})))),
      recent.length>0&&h('section',{className:'continue-section','aria-label':'Continue your recent story'},h('div',{className:'continue-icon'},h(Icon,{name:'book',size:26})),h('div',{className:'continue-copy'},h('span',{className:'eyebrow'},'RIGHT WHERE YOU LEFT OFF'),h('h2',null,recent[0].title||'Your saved story'),h('p',null,'Your conversation and choices are waiting for you.')),h('button',{className:'btn-secondary',onClick:()=>onNavigate('ChatScreen',{conversationId:recent[0].id})},'Continue story')),
      h('section',{className:'home-library','aria-label':'Published roleplay scenarios'},
        h('div',{className:'section-heading'},h('div',null,h('span',{className:'eyebrow'},'FIND YOUR NEXT CONNECTION'),h('h2',null,'Stories worth stepping into')),h('button',{className:'text-button',onClick:()=>onNavigate('Search')},'Search all roleplays',h(Icon,{name:'search',size:17}))),
        h('div',{className:'genre-shortcuts','aria-label':'Explore by genre'},terms.filter(t=>t.kind==='genre').map(t=>h('button',{key:t.slug,className:'filter-chip',onClick:()=>onNavigate('Search',{genre:t.slug})},t.label))),
        h(ErrorBanner,{error}),error&&h('button',{className:'btn-secondary',onClick:()=>setAttempt(a=>a+1)},'Try again'),
        loading?h(ScenarioSkeletons):scenarios.length?h(ScenarioGrid,{scenarios,terms,onOpen:setPreview}):!error&&h(EmptyState,{message:'A new library starts with one story. Create a scenario and publish it for others to discover.',action:{label:'Create a scenario',onClick:()=>onNavigate('MyScenarios')}})),
      h('section',{className:'creator-invitation'},h('div',null,h('span',{className:'eyebrow'},'SOMETHING ONLY YOU COULD IMAGINE'),h('h2',null,'A character. A situation. A spark.'),h('p',null,'You don’t need a whole world. Start with a simple idea and give it someone to talk to.')),h('button',{className:'btn-secondary',onClick:()=>onNavigate('MyScenarios')},'Create your own')),
      h('footer',{className:'studio-footer'},h('span',null,'fable. / A place to become'),h('span',null,'Your choices leave a mark.')),
      preview&&h(StartStoryModal,{scenario:preview,onClose:()=>setPreview(null),onStart:id=>onNavigate('ChatScreen',{conversationId:id})}));
  }
  window.RPScreens=window.RPScreens||{};window.RPScreens.Catalog=Catalog;
})();
