const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
function environment(){
 const storage=new Map();
 const context={window:{RPApi:{}},console,setTimeout,clearTimeout,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};
 context.WebSocket=class {static OPEN=1;constructor(){context.sockets.push(this);} close(){} };context.sockets=[];
 vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(root,'src/api/ws.js'),'utf8'),context);
 return context;
}
test('backend payload retains turn identity and top-level game state',()=>{
 const e=environment(),ws=new e.window.RPWs.WsManager();let received;
 ws.on('*',v=>received=v);
 ws._handleFrame({stream_sequence_id:null,event_body:{event:'text_chunk',turn_id:'t',generation_id:'g',attempt:2,payload:{chunk:'hi',index:0}}});
 assert.equal(received.data.turn_id,'t');assert.equal(received.data.chunk,'hi');assert.equal(received.data.attempt,2);
 ws._handleFrame({event_body:{event:'engine_state_updated',current_state:{quest_flags:['done']}}});
 assert.equal(received.data.current_state.quest_flags[0],'done');
});
test('disconnect during ticket acquisition cannot open an orphan socket',async()=>{
 const e=environment();let resolve;e.window.RPApi.getTicket=()=>new Promise(r=>resolve=r);
 const ws=new e.window.RPWs.WsManager(),pending=ws.connect(7);ws.disconnect();resolve({ticket:'one-use'});await pending;
 assert.equal(e.sockets.length,0);
});
test('late callbacks from previous conversation cannot alter current connection',async()=>{
 const e=environment();e.window.RPApi.getTicket=async()=>({ticket:'ticket'});
 const ws=new e.window.RPWs.WsManager();await ws.connect(1);const old=e.sockets[0];await ws.connect(2);const current=e.sockets[1];
 old.onmessage({data:JSON.stringify({stream_sequence_id:99,event_body:{event:'turn_accepted'}})});
 assert.notEqual(ws._lastSeq,99);assert.equal(ws._ws,current);
});
test('old state versions cannot overwrite a newer snapshot',()=>{
 const e={window:{},React:{createContext:()=>({})}};vm.createContext(e);
 const source=fs.readFileSync(path.join(root,'src/store/conversationStore.js'),'utf8').replace('window.RPConvStore =','window.reducer = reducer; window.RPConvStore =');
 vm.runInContext(source,e);
 const original={gameState:{1:{state_version:4,inventory:['key']}}};
 assert.equal(e.window.reducer(original,{type:'SET_GAME_STATE',convId:1,gameState:{state_version:3}}),original);
});
test('edited source and browser runtime copies stay identical',()=>{
 for(const name of fs.readdirSync(path.join(root,'src'),{recursive:true}).filter(name=>/\.tsx?$/.test(name))){
  if (['api/client.ts','components/ConfirmDialog.tsx'].includes(name.replaceAll('\\','/'))) {
   const source=fs.readFileSync(path.join(root,'src',name),'utf8');
   const hash=require('node:crypto').createHash('sha256').update(source).digest('hex');
   assert.ok(fs.readFileSync(path.join(root,'src',name.replace(/\.tsx?$/,'.js')),'utf8').includes(`source-sha256: ${hash}`),name);
   continue;
  }
  assert.equal(fs.readFileSync(path.join(root,'src',name),'utf8'),fs.readFileSync(path.join(root,'src',name.replace(/\.tsx?$/,'.js')),'utf8'),name);
 }
});
