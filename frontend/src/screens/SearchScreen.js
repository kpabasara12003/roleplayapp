(function () {
  const {useState,useEffect,useRef}=React,h=React.createElement;
  const {Icon,ScenarioGrid,ScenarioSkeletons,StartStoryModal,ErrorBanner,EmptyState}=window.RPComponents;
  const modes=[['hybrid','Smart search','Meaning + keywords'],['semantic','By feeling','Similar themes'],['keyword','By title','Titles + creators']];
  function SearchScreen({params={},onNavigate}) {
    const input=window.RPNavigation.searchParams(params),query=input.q||'',type=input.search_type||'hybrid';
    const filterKeys=['genre','gender','tone','life_stage','mode'];
    const [draft,setDraft]=useState(query),[terms,setTerms]=useState([]),[scenarios,setScenarios]=useState([]),[preview,setPreview]=useState(null);
    const [loading,setLoading]=useState(true),[error,setError]=useState(null),[warning,setWarning]=useState(null),[cursor,setCursor]=useState(null);
    const [hasMore,setHasMore]=useState(false),[retry,setRetry]=useState(0),[filtersOpen,setFiltersOpen]=useState(()=>window.matchMedia('(min-width: 1000px)').matches);
    const sequence=useRef(0),pageBusy=useRef(false),searchRef=useRef(null);
    const active=filterKeys.filter(key=>input[key]);
    const hasCriteria=!!query||active.length>0;
    const requestKey=JSON.stringify(input);
    function update(change,replace=false){onNavigate('Search',{...input,q:draft.trim(),...change},{replace});}
    function submit(){if(!draft.trim()&&!active.length){searchRef.current?.focus();return;}if(draft.trim()===query)setRetry(n=>n+1);else update({q:draft.trim()});}
    function reset(){onNavigate('Search',{});}
    function clearFilters(){update(Object.fromEntries(filterKeys.map(key=>[key,''])),true);}
    async function load(next,version){
      if(pageBusy.current)return;pageBusy.current=true;setLoading(true);setError(null);
      try{
        const options=terms.length?terms:await window.RPApi.getCatalogFilters();
        const args={...input,limit:24,...(query?{search_type:type,...(next?{cursor:next}:{})}:(next?{before:next}:{}))};
        const result=hasCriteria?(query?await window.RPApi.searchCatalog(args):await window.RPApi.getCatalog(args)):[];
        if(version!==sequence.current)return;
        setTerms(options);setWarning(result.warning||null);
        const rows=(Array.isArray(result)?result:result.items).map(row=>({...row.definition,...row}));
        setScenarios(old=>next?[...old,...rows.filter(row=>!old.some(prev=>prev.id===row.id))]:rows);
        setCursor(query?result.next_cursor:rows.length?rows[rows.length-1].id:null);
        setHasMore(query?!!result.next_cursor:rows.length===24);
      }catch(error){if(version===sequence.current)setError(error);}
      finally{if(version===sequence.current){pageBusy.current=false;setLoading(false);}}
    }
    useEffect(()=>{const version=++sequence.current;pageBusy.current=false;setDraft(query);setWarning(null);setScenarios([]);setHasMore(false);setCursor(null);load(null,version);return()=>{sequence.current++;};},[requestKey,retry]);
    const label=(kind,slug)=>terms.find(t=>t.kind===kind&&t.slug===slug)?.label||slug.replaceAll('_',' ');
    function select(kind,title,values){return h('div',{className:'input-group',key:kind},h('label',{className:'label',htmlFor:'search-filter-'+kind},title),h('select',{id:'search-filter-'+kind,className:'select',value:input[kind]||'',onChange:e=>update({[kind]:e.target.value},true)},h('option',{value:''},'Any '+title.toLowerCase()),(values||terms.filter(t=>t.kind===kind&&t.slug!=='any')).map(t=>h('option',{key:t.slug,value:t.slug},t.label))));}
    return h('div',{className:'search-page'},
      h('header',{className:'page-intro'},h('div',null,h('span',{className:'eyebrow'},'FIND A STORY THAT FEELS LIKE YOU'),h('h1',null,'Search roleplays')),h('button',{className:'text-button',onClick:()=>onNavigate('Catalog')},'Back to Discover')),
      h('form',{className:'roleplay-search',onSubmit:e=>{e.preventDefault();submit();}},
        h('label',{htmlFor:'roleplay-query',className:'search-prompt-label'},'What kind of story are you looking for?'),
        h('div',{className:'search-input-row'},h(Icon,{name:'search',size:24}),h('textarea',{id:'roleplay-query',ref:searchRef,rows:2,maxLength:200,value:draft,onChange:e=>setDraft(e.target.value),placeholder:'A slow-burn romance in a rainy seaside town…','aria-describedby':'search-method-help',onKeyDown:e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();submit();}}}),h('button',{type:'submit',className:'btn-primary'},'Find roleplays')),
        h('div',{className:'search-modes','aria-label':'Search method'},modes.map(([value,title,description])=>h('button',{type:'button',key:value,className:'search-mode '+(type===value?'selected':''),'aria-pressed':type===value,onClick:()=>update({search_type:value},true)},h(Icon,{name:value==='keyword'?'book':value==='semantic'?'sparkle':'search',size:18}),h('span',null,h('strong',null,title),h('small',null,description)),value==='hybrid'&&h('span',{className:'recommended-label'},'Recommended')))),
        h('p',{className:'search-method-help',id:'search-method-help'},'Describe a theme, or enter a title or creator name. Press Enter to search; Shift+Enter adds a line.')),
      h('div',{className:'search-layout'},
        h('details',{className:'search-filters',open:filtersOpen,onToggle:e=>setFiltersOpen(e.currentTarget.open)},h('summary',null,h(Icon,{name:'filter',size:20}),'Refine your search',active.length>0&&h('span',{className:'filter-count'},active.length)),
          h('div',{className:'filter-fields'},select('genre','Genre'),select('gender','Character gender'),select('tone','Tone'),select('life_stage','Life stage'),select('mode','Play style',[{slug:'freeform',label:'Freeform'},{slug:'structured',label:'Guided adventure'}]),
            h('p',{className:'filter-note'},'Gender filters AI characters in the cast. Romance and young-adult collections use adult characters (18+).'),active.length>0&&h('button',{className:'text-button',onClick:clearFilters},'Clear filters'))),
        h('section',{className:'search-results','aria-label':'Roleplay search results','aria-busy':loading},
          h('div',{className:'results-heading'},h('h2',null,query?'Matches for your idea':hasCriteria?'Your selection':'A story starts with a feeling'),h('span',{className:'result-count',role:'status','aria-live':'polite'},loading?'Searching…':hasCriteria?`${scenarios.length}${hasMore?'+':''} ${scenarios.length===1?'scenario':'scenarios'} loaded`:'')),
          active.length>0&&h('div',{className:'active-filters'},active.map(key=>h('button',{key,className:'filter-chip selected',onClick:()=>update({[key]:''},true),'aria-label':'Remove '+label(key,input[key])+' filter'},label(key,input[key]),h(Icon,{name:'close',size:14})))),
          warning&&h('p',{className:'search-notice',role:'status'},warning),h(ErrorBanner,{error}),
          error&&h('button',{className:'btn-secondary',onClick:()=>setRetry(n=>n+1)},error.status===410?'Refresh results':'Try again'),
          loading&&hasCriteria&&!scenarios.length?h(ScenarioSkeletons):scenarios.length?h(ScenarioGrid,{scenarios,terms,onOpen:setPreview}):!error&&!hasCriteria?h('div',{className:'search-inspiration'},
            h('div',{className:'inspiration-icon'},h(Icon,{name:'sparkle',size:32})),h('h3',null,'Follow your imagination.'),h('p',null,'Try an idea below, write your own, or choose a genre. A setting is always optional.'),
            h('div',{className:'search-examples'},['A slow romance with an unexpected stranger','A mystery aboard the last train','A gentle fantasy about forgotten memories'].map(text=>h('button',{className:'search-example',key:text,onClick:()=>onNavigate('Search',{q:text})},h(Icon,{name:'search',size:17}),h('span',null,text)))),
            h('div',{className:'search-explore-genres'},terms.filter(t=>t.kind==='genre').map(t=>h('button',{key:t.slug,className:'filter-chip',onClick:()=>update({genre:t.slug})},t.label)))):
            !error&&!loading&&h(EmptyState,{message:'No scenarios match this combination. Try a broader idea or fewer filters.',action:{label:'Clear search and filters',onClick:reset}}),
          hasMore&&h('button',{className:'btn-secondary load-more',disabled:loading,onClick:()=>load(cursor,sequence.current)},loading?'Finding more…':'Show more scenarios'))),
      preview&&h(StartStoryModal,{scenario:preview,onClose:()=>setPreview(null),onStart:id=>onNavigate('ChatScreen',{conversationId:id})}));
  }
  window.RPScreens=window.RPScreens||{};window.RPScreens.Search=SearchScreen;
})();
