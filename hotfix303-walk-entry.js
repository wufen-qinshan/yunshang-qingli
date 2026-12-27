import './walk303-boot.js';
for(const start of [()=>import('./console.js?v=303drive'),()=>import('./chat.js'),()=>import('./portal.js'),()=>import('./hike.js'),()=>import('./live.js')]) start().catch(console.error);
