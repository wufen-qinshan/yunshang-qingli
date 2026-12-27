// All dimensions in metres, local forward is -Z. The walkable aisle is left free.
export function furnish(type,p,floor,{box:B,circle:C,sign:S,desk,chair,win,accent,blocks}){
 const teak=0xad6743,birch=0xedc893,cream=0xfff8e5,navy=0x183849,metal=0x687f82,green=0x357161
 const color='#'+accent.toString(16).padStart(6,'0')
 function plaque(text,x=0,z=-6.48,w=6,bg=color){S(text,x,2.47,z,w,.81,bg,'#fff5da')}
 function plant(x,z){
  B(teak,x,.26,z,.56,.52,.55,true)
  for(let i=0;i<6;i++)B([0x51855d,0x659649,0x4e7466][i%3],x+.18*Math.sin(i*3),.77,z+.18*Math.cos(i*3),.21,.52+(i%3)*.42,.22)
 }
 function rack(x,z,w,books=true){
  B(teak,x,1.19,z,w,2.38,.52,true)
  for(let j=0;j<5;j++){
   B(navy,x,.316+j*.436,z+.265,w-.113,.382,.04)
   const n=Math.floor((w-.15)/(books?.115:.33))
   for(let i=0;i<n;i++){
    const c=[0x8ba59c,0xe6bd65,0xbb6455,0x4c7595,0xeeeee0,accent,0x597663][(j*11+i*i+i*3+floor)%7]
    const h=.24+(i*13+j*7)%6*.019
    const a=x-w/2+.14+i*(w-.18)/n
    B(c,a,.134+j*.436+h/2,z+.373,books?.102:.25,h,.177)
    B(cream,a,.15+j*.436+h*.63,z+.467,books?.071:.165,.025,.014)
   }
  }
 }
 function sofa(x,z){
  B(accent,x,.333,z,2.61,.55,1,true);B(accent,x,.779,z-.41,2.64,.69,.24)
  for(const i of [-1,0,1])B(cream,x+i*.77,.596,z,.75,.137,.79)
  for(const d of [-1,1])B(teak,x+1.24*d,.572,z,.17,.42,1)
  B(birch,x,.261,z+1.59,1.84,.47,.83,true);B(cream,x,.51,z+1.59,.47,.03,.32)
 }
 function counter(label){
  B(accent,0,.565,-3.35,6.1,1.13,.85,true);B(birch,0,1.152,-3.35,6.24,.1,.96)
  for(let i=-16;i<=16;i++)B(teak,i*.18,.53,-2.91,.058,1.03,.04)
  S(label,0,.686,-2.86,2.59,.48,color)
  for(let s of [-1,1]){
   B(navy,s*1.7,1.471,-3.44,.8,.535,.072)
   B(metal,s*1.7,1.28,-3.52,.077,.25,.17)
   plant(s*3.85,-3.2)
  }
 }
 if(type==='court'){
  B(0xd9a462,0,.012,0,11.4,.02,13.16)
  for(let i=-10;i<=10;i++)B(0xb67f52,i*.54,.026,0,.013,.008,13.12)
  B(accent,0,.038,-4.05,3.27,.03,4.76)
  for(const s of [-1,1]){
   B(cream,s*1.68,.055,-4.06,.08,.02,4.83)
   B(cream,s*5.1,.052,0,.08,.02,12.37)
   B(accent,s*4.6,1.38,-6.54,2.13,2.6,.112)
  }
  for(let i=0;i<96;i++){
   const t=Math.PI*2*i/96
   B(cream,1.23*Math.cos(t),.056,-1.65+1.23*Math.sin(t),.095,.017,.095)
   B(0xe85329,.34*Math.cos(t),2.417,-5.64+.34*Math.sin(t),.049,.05,.05)
   if(i%8===0)B(cream,.292*Math.cos(t),2.2,-5.64+.292*Math.sin(t),.018,.42,.018)
  }
  B(navy,0,2.68,-6.23,2.19,1.39,.09)
  B(cream,0,2.68,-6.16,2.04,1.25,.07)
  S('青理  00    :    00  客队',3.3,2.52,-6.44,3.4,.92,'#102030','#ffbd55')
  return
 }
 for(const s of [-1,1]){
  for(let i=0;i<4;i++){
   const z=i*3.05-4.75
   B(0xb3d9e4,5.69*s,1.98,z,.061,2.18,2.56)
   B(metal,5.61*s,1.97,z,.08,2.21,.042)
   B(teak,5.624*s,.759,z,.22,.105,2.92)
  }
  B(accent,s*5.66,.35,0,.14,.7,13.2)
  for(let i=-2;i<=2;i++){
   B(navy,s*2.86,3.13,i*2.42,.04,.65,.04)
   B(accent,s*2.86,2.89,i*2.42,.62,.17,.62)
   B(cream,s*2.86,2.79,i*2.42,.52,.064,.52)
  }
 }
 if(type==='library'){
  // Slatted wood soffit, with continuous reading lights as on the library photo.
  for(let i=-24;i<=24;i++){
   B(i%5===0?0xfff8cd:0x75482b,i*.229,3.335,0,i%5===0?.077:.13,.142,13.13)
  }
  for(let z of [-4.47,-1.18,1.97]){
   for(let s of [-1,1]){
    B(0x243948,3.42*s,3.12,z,3.94,.085,.16)
    B(0xfff3de,3.42*s,3.06,z,3.77,.04,.132)
   }
  }
  for(let i=-10;i<=10;i++)B(0xa68565,.51*i,.014,0,.014,.014,13)

  plaque('智慧学术中心   /   图书阅览区')
  for(const s of [-1,1]){
   for(const z of [-5.71,-2.74,.4])rack(s*3.27,z,3.78)
   desk(s*3.01,3.02,3.54,birch)
   for(let i=-1;i<=1;i++){
    const x=3.01*s+i*1.06
    chair(x,3.59,accent);B(cream,x,.819,3,.442,.04,.336);B(teak,x,.84,3,.02,.025,.34)
    B(metal,x+.34,1.04,3,.03,.46,.031);B(green,x+.27,1.27,3,.36,.14,.22)
   }
   blocks.push([s<0?-4.4:1.6,3.31,s<0?-1.6:4.4,3.89])
   plant(s*1.17,-5.62)
  }
  return
 }
 if(type==='dining'||type==='staff'){
  const menu=type==='staff'?['家常菜','教工餐厅','面点']:['牛肉面','丁香园  ·  '+floor+'F','青海酿皮']
  for(let i=-1;i<=1;i++){
   const x=i*3.54
   B(navy,x,1.71,-5.82,3.39,2.88,.73,true)
   B(0xb5d8d4,x,1.57,-5.39,3.21,1.24,.13)
   plaque(menu[i+1],x,-5.36,3.31,['#a95137','#19665e','#b37529'][i+1])
   B(teak,x,.54,-4.64,3.49,1.07,1.28,true)
   B(birch,x,1.116,-4.64,3.52,.104,1.33)
   for(let j=-2;j<=2;j++){
    B(metal,x+j*.6,1.23,-4.56,.55,.18,.65)
    B([0xd59845,0x68a045,0xe6d39a,0xb65b36,0x93b955][j+2],x+j*.6,1.336,-4.56,.46,.055,.57)
   }
  }
  for(const s of [-1,1])for(const z of [-1.65,1.04,3.73]){
   const x=s*2.93
   B(birch,x,.78,z,2.91,.1,1,true)
   for(const k of [-1,1]){
    B(teak,x+k,.39,z,.077,.76,.75)
    B(accent,x,.42,z+k*.91,2.64,.089,.44,true)
    for(const j of [-1,1])B(navy,x+j*.88,.195,z+k*.91,.12,.39,.2)
   }
   B(cream,x,.94,z,.35,.22,.21)
   for(const j of [-1,1]){
    const u=x+j*.55
    B(0x2a6672,u,.85,z,.51,.035,.375)
    B(cream,u,.883,z,.45,.039,.32)
    B(0xf6e6c6,u-.089,.922,z,.211,.05,.22)
    B(0xe67939,u+.116,.918,z-.06,.13,.042,.092)
    B(0x578644,u+.116,.919,z+.06,.13,.042,.092)
    for(const k of [-1,1])B(teak,u+.21+k*.014,.917,z,.013,.012,.311)
   }
  }
  return
 }
 if(type==='market'){plaque('丁香园 · 生活服务中心');for(const s of [-1,1])for(let j=0;j<3;j++)rack(3*s,-5.63+j*3.57,3.67,false);return}
 if(type==='computer'||type==='studio'){
  const studio=type==='studio'
  plaque(studio?'创新工坊   /   校园建模':'计算机实验室')
  for(const s of [-1,1])for(const z of [-4.14,-1.48,1.18,3.84]){
   const x=2.98*s
   desk(x,z,3.85,birch)
   for(const d of [-1,1]){
    const a=x+d*.86
    chair(a,z+.57,accent)
    if(studio&&d>0){
     for(let j=0;j<4;j++)B([birch,teak,cream,accent][j],a,1+j*.18,z,1.1-j*.21,.215,.53-j*.065)
    }else{
     B(metal,a,1.081,z,.065,.58,.08);B(navy,a,1.34,z,1.15,.69,.062)
     B(0x398db0,a,1.34,z+.042,1.05,.59,.028)
     for(let j=0;j<5;j++)B(j%2?cream:0x85dfba,a-.2+j*.029,1.51-j*.079,z+.061,.44+j*.06,.023,.012)
     B(navy,a,.83,z+.205,.659,.036,.169)
    }
   }
   blocks.push([s<0?-4.27:1.69,z+.31,s<0?-1.69:4.27,z+.86])
  }
  return
 }
 if(type==='club'){
  B(teak,0,.25,-4.62,10,.5,3.56,true)
  B(navy,0,1.93,-6.45,9.97,3,.22)
  plaque('青理社团之夜',0,-6.25,6,'#702d40')
  for(const s of [-1,1]){
   for(let i=0;i<7;i++)B(i%2?0xa33a45:0x842438,s*(4.8-i*.24),1.95,-5.62,.26,3.1,.26)
   B(metal,s*1.07,1.173,-3.87,.047,1.4,.047);C(navy,s*1.07,1.895,-3.84,.085,.22)
   for(let j=0;j<3;j++)for(let i=0;i<4;i++){chair(s*(1.3+i*.89),j*1.7-.66,0xa0344b);blocks.push([s*(1.3+i*.89)-.26,j*1.7-.91,s*(1.3+i*.89)+.26,j*1.7-.41])}
  }
  return
 }
 if(type==='lounge'||type==='stand'){
  for(const s of [-1,1]){
   win(3.25*s,-6.61,3.58)
   sofa(3*s,-3.83);sofa(3*s,1.06);plant(4.9*s,-3.33);plant(4.86*s,1.41)
  }
  plaque(p.name,0,-6.37,2.69)
  if(type==='stand'){
   B(0x449351,0,.028,-.44,2.04,.019,10.64)
   for(const s of [-1,1])B(cream,.96*s,.041,-.44,.043,.01,10.61)
  }
  return
 }
 if(type==='energy'){
  plaque('光照与清洁能源展')
  for(const s of [-1,1])for(const z of [-3.96,-.24,3.48]){
   B(cream,3*s,.521,z,2.21,1.04,1.33,true)
   B(navy,3*s,1.079,z,2.23,.068,1.35)
   for(let k=-2;k<=2;k++)B(0x346093,3*s+k*.37,1.159,z,.33,.1,.99)
   B(navy,3*s,1.767,z-.44,.057,1.23,.057);C(accent,3*s,2.43,z-.365,.419,.16)
  }
  return
 }
 const label={clinic:'校医院 · 导诊服务',guest:p.name+' · 访客接待',service:'后勤保障 · 服务中心'}[type]
 plaque(label)
 counter(type==='clinic'?'导诊台':type==='guest'?'校园导览':'服务台')
 if(type==='clinic'){
  B(0x318a83,0,1.613,-6.28,.23,.82,.05);B(0x318a83,0,1.613,-6.26,.82,.23,.05)
  for(const s of [-1,1])for(let j=0;j<3;j++)for(let i=0;i<3;i++){
   const x=s*(1.88+i*.77),z=-.23+1.65*j
   chair(x,z,0x62a6ac);blocks.push([x-.26,z-.25,x+.26,z+.27])
  }
 }else for(const s of [-1,1]){sofa(3*s,.42);plant(4.92*s,.33)}
}
