import './boot.js';
const aux=[()=>import('./console.js?v=300d'),()=>import('./chat.js')];
if(document.getElementById('view'))aux.push(()=>import('./portal.js'),()=>import('./hike.js'),()=>import('./live.js'));
for(const start of aux)start().catch(console.error);
