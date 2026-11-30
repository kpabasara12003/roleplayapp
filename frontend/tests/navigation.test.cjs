const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..','src');
function navigation(){const ctx={window:{},URLSearchParams};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,'navigation.js'),'utf8'),ctx);return ctx.window.RPNavigation;}
test('search URLs round-trip natural language and filters without losing punctuation',()=>{
 const nav=navigation(),params={q:'rain, tea & first meetings?',genre:'romance',gender:'female',search_type:'semantic'};
 const route=nav.fromHash(nav.toHash('Search',params));
 assert.equal(route.screen,'Search');assert.deepEqual(JSON.parse(JSON.stringify(route.params)),params);
});
test('hash routing distinguishes search, discovery, story and authoring pages',()=>{
 const nav=navigation();assert.equal(nav.fromHash('#/discover').screen,'Catalog');assert.equal(nav.fromHash('#/search').screen,'Search');
 assert.equal(nav.fromHash('#/story/12').params.conversationId,12);assert.equal(nav.fromHash('#/scenario/24').params.scenarioId,24);
 for(const bad of ['#/story/-1','#/scenario/nope','#/unknown'])assert.equal(nav.fromHash(bad),null);
});
test('search URL input is bounded and unrelated fields are dropped',()=>{
 const value=navigation().searchParams({q:'x'.repeat(250),secret:'ignored',search_type:'unsupported',tone:42});
 assert.equal(value.q.length,200);assert.equal(value.secret,undefined);assert.equal(value.tone,undefined);assert.equal(value.search_type,undefined);
});
test('dark is the default while explicit system preference still follows the OS',()=>{
 const media={matches:false,addEventListener(){}};
 const context={window:{matchMedia:()=>media,addEventListener(){}},document:{documentElement:{dataset:{}}},localStorage:{getItem:()=>null,setItem(){}}};
 vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(root,'theme.js'),'utf8'),context);
 assert.equal(context.document.documentElement.dataset.theme,'dark');context.window.RPTheme.setChoice('system');assert.equal(context.document.documentElement.dataset.theme,'light');
});

function searchHarness(params={},responses={}){
 const calls=[],writes=[],slots=[],effects=[],cleanups=[];let pointer=0;
 const React={createElement:(type,props,...children)=>({type,props:props||{},children:children.flat(Infinity)}),
  useState(initial){const i=pointer++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;return [slots[i],value=>{slots[i]=typeof value==='function'?value(slots[i]):value;writes.push(i);}];},
  useRef(initial){const i=pointer++;return slots[i]||(slots[i]={current:initial});},
  useEffect(fn,deps){const i=pointer++;if(!slots[i]||deps.some((value,n)=>value!==slots[i][n])){slots[i]=deps;effects.push(fn);}}};
 const api={getCatalogFilters:async()=>[{kind:'genre',slug:'romance',label:'Romance'}],
  getCatalog:async args=>{calls.push(['browse',args]);return responses.browse?responses.browse(args):[];},
  searchCatalog:async args=>{calls.push(['search',args]);return responses.search?responses.search(args):{items:[],next_cursor:null};}};
 const context={React,URLSearchParams,window:{RPApi:api,RPComponents:{},matchMedia:()=>({matches:true})}};
 vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(root,'navigation.js'),'utf8'),context);vm.runInContext(fs.readFileSync(path.join(root,'screens','SearchScreen.js'),'utf8'),context);
 let tree;const nav=[];
 function render(){pointer=0;tree=context.window.RPScreens.Search({params,onNavigate:(...args)=>nav.push(args)});for(const fn of effects.splice(0)){const clean=fn();if(clean)cleanups.push(clean);}return tree;}
 function find(predicate,node=tree){if(!node||typeof node!=='object')return null;if(predicate(node))return node;for(const child of node.children||[]){const found=find(predicate,child);if(found)return found;}return null;}
 return {render,find,calls,writes,nav,cleanup:()=>cleanups.forEach(fn=>fn())};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
test('opening Search or typing a draft does not send semantic requests',async()=>{
 const app=searchHarness();app.render();await settle();
 assert.equal(app.calls.length,0);
 app.find(node=>node.type==='textarea').props.onChange({target:{value:'a quiet romance'}});app.render();await settle();assert.equal(app.calls.length,0);
 app.find(node=>node.type==='form').props.onSubmit({preventDefault(){}});
 assert.equal(app.nav[0][0],'Search');assert.equal(app.nav[0][1].q,'a quiet romance');
});
test('a genre selection without text uses database browsing rather than embeddings',async()=>{
 const app=searchHarness({genre:'romance'});app.render();await settle();assert.equal(app.calls[0][0],'browse');assert.equal(app.calls[0][1].genre,'romance');
});
test('ranked search pages use their cursor, not an ID-based before parameter',async()=>{
 const app=searchHarness({q:'a train mystery',search_type:'semantic'},{search:async args=>({items:[{id:args.cursor?2:1,definition:{title:'Story'}}],next_cursor:args.cursor?null:'ranked-token:1'})});
 app.render();await settle();app.render();
 const button=app.find(node=>node.type==='button'&&node.children.includes('Show more scenarios'));assert.ok(button);button.props.onClick();await settle();
 assert.equal(app.calls[1][1].cursor,'ranked-token:1');assert.equal(app.calls[1][1].before,undefined);assert.equal(app.calls[1][1].search_type,'semantic');
});
test('clearing filters preserves the idea and resubmitting the same idea refreshes results',async()=>{
 const app=searchHarness({q:'a quiet story',genre:'romance'});app.render();await settle();app.render();
 app.find(node=>node.type==='button'&&node.children.includes('Clear filters')).props.onClick();
 assert.equal(app.nav[0][1].q,'a quiet story');assert.equal(app.nav[0][1].genre,'');
 app.find(node=>node.type==='form').props.onSubmit({preventDefault(){}});app.render();await settle();
 assert.equal(app.calls.length,2);
});
test('responses arriving after route cleanup cannot update a different search page',async()=>{
 let resolve;const app=searchHarness({q:'old query'},{search:()=>new Promise(r=>resolve=r)});app.render();await settle();app.cleanup();const count=app.writes.length;
 resolve({items:[{id:1,definition:{}}],next_cursor:null});await settle();assert.equal(app.writes.length,count);
});
