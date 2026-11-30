const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
function load(file,extras={}){
 const storage=new Map();
 const context={window:{},document:{documentElement:{dataset:{}}},URL,Event,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)},...extras};
 vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(root,'src',file),'utf8'),context);
 return {context,storage};
}
test('authoring rejects blank names, fractional ages and excessive text',()=>{
 const {context}=load('validation.js'),v=context.window.RPValidation;
 assert.ok(v.character({name:'  ',age:'2.5'}).name);
 assert.ok(v.character({name:'Evelyn',age:'2.5'}).age);
 assert.equal(Object.keys(v.character({name:'Evelyn',age:''})).length,0);
 assert.ok(v.textErrors({title:'x'.repeat(101)},['title'],['title']).title);
});
test('rules JSON must be an object with safe keys and bounded nesting',()=>{
 const {context}=load('validation.js'),v=context.window.RPValidation;
 for(const input of ['[]','null','{"__proto__":{}}','{"x":{"constructor":{}}}', '['.repeat(50)]) assert.throws(()=>v.parseObject(input,'Rules'));
 const deeplyNested='{"x":'.repeat(42)+'{}'+'}'.repeat(42);
 assert.throws(()=>v.parseObject(deeplyNested,'Rules'),/deeply/);
 assert.equal(v.parseObject('{"transitions":[]}','Rules').transitions.length,0);
});
test('theme follows system, persists choice and updates document before rendering',()=>{
 const listeners={};const media={matches:true,addEventListener:(k,f)=>listeners[k]=f};
 const {context,storage}=load('theme.js',{window:{matchMedia:()=>media,addEventListener:(k,f)=>listeners[k]=f}});
 assert.equal(context.document.documentElement.dataset.theme,'dark');
 context.window.RPTheme.setChoice('light');assert.equal(storage.get('fable_theme'),'light');
 media.matches=true;listeners.change();assert.equal(context.document.documentElement.dataset.theme,'light');
 context.window.RPTheme.setChoice('system');assert.equal(context.document.documentElement.dataset.theme,'dark');
});
test('changing backend signs out instead of forwarding an old API key',async()=>{
 const map=new Map([['rp_api_key','old-key']]);let sent;
 const {context}=load('api/client.js',{window:{RPSession:{getApiKey:()=>map.get('rp_api_key'),clearAll:()=>map.delete('rp_api_key')}},fetch:async(url,options)=>{sent=options;return{status:200,ok:true,headers:{get:()=> 'application/json'},json:async()=>({})};}});
 context.window.RPApi.setApiBase('https://example.com');
 await context.window.RPApi.request('GET','/scenarios');
 assert.equal(sent.headers['X-API-Key'],undefined);assert.equal(sent.redirect,'error');assert.equal(sent.credentials,'omit');
});
test('unsafe server URLs cannot be selected',()=>{
 const {context}=load('api/client.js');
 for(const url of ['javascript:alert(1)','https://user:password@example.com','https://example.com?key=secret','https://example.com/#fragment']) assert.throws(()=>context.window.RPApi.setApiBase(url));
});
test('catalog search and filters go to the backend with correctly encoded query values',async()=>{
 const urls=[];
 const {context}=load('api/client.js',{URLSearchParams,window:{RPSession:{getApiKey:()=>null}},fetch:async(url)=>{urls.push(new URL(url));return{status:200,ok:true,headers:{get:()=> 'application/json'},json:async()=>[]};}});
 await context.window.RPApi.getCatalog({q:'tea & coffee',genre:'romance',gender:'female',before:'42'});
 assert.equal(urls[0].pathname,'/catalog/scenarios');
 assert.equal(urls[0].searchParams.get('q'),'tea & coffee');
 assert.equal(urls[0].searchParams.get('gender'),'female');
 assert.equal(urls[0].searchParams.get('before'),'42');
 await context.window.RPApi.getCatalogFilters();
 assert.equal(urls[1].pathname,'/catalog/filters');
 await context.window.RPApi.searchCatalog({q:'a quiet romance',search_type:'semantic'});
 assert.equal(urls[2].pathname,'/catalog/search');
 assert.equal(urls[2].searchParams.get('search_type'),'semantic');
});
test('the authoring entry is local-script-only and loads prepaint theme first',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert.ok(html.includes('Content-Security-Policy'));assert.ok(html.includes("script-src 'self'"));
 assert.ok(!html.includes('document.write'));assert.ok(html.includes('src/validation.js'));assert.ok(html.indexOf('src/validation.js')<html.indexOf('src/screens/ScenarioEditor.js'));assert.ok(html.indexOf('src/theme.js')<html.indexOf('styles/global.css'));
 assert.equal(html,fs.readFileSync(path.join(root,'app.html'),'utf8'));
});
