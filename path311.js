// Metres relative to the same campus origin as app.js. Camera XYZ then target XYZ.
// The low passes use the south gate, circular plaza and the academic centre pool.
export const track311=[
 [0,   81, 12, 546, 91,10,483],
 [2.8, 97, 21, 532, 91,11,483],
 [5.0,119, 78, 475,104, 8,343],
 [7.8,116, 49, 367,101, 4,281],
 [9.5, 86, 46, 334,100, 7,263],
 [11,  93, 51, 290,105,13,144],
 [13.8,101,  3.1, 182,107,10, 89],
 [15,  104,  3.5, 181,109,11, 84],
 [17,  124, 80, 234,149,14, 80],
 [18.8,276,124, 302,377,12,139],
 [20.8,357, 36, 244,461,11,189],
 [22.8,355, 30, 180,461,12,189],
 [24.5,311,120, 225,431,14,158],
 [27,  311,383, 427, 71, 5, 56],
 [30,  128,675, 800,  0, 0,  0]
]
export const markers311=[1.6,8,14,21.6,30]
export const stops311=['p29','p33','p22','p23','p22']
// Monotone cubic Hermite interpolation prevents overshoot at low passes.
function slope(i,j){
 const a=track311[i-1],b=track311[i],c=track311[i+1]
 if(!a||!c)return 0
 const left=(b[j]-a[j])/(b[0]-a[0]),right=(c[j]-b[j])/(c[0]-b[0])
 return left*right>0?2*left*right/(left+right):0
}
export function sample311(t,out){
 t=Math.max(0,Math.min(30,t))
 let i=0
 while(i<track311.length-2&&track311[i+1][0]<t)i++
 const a=track311[i],b=track311[i+1],dt=b[0]-a[0],s=(t-a[0])/dt,k=s*s*(3-2*s)
 for(let j=1;j<=6;j++)out[j-1]=a[j]+(b[j]-a[j])*k+dt*s*(1-s)*((1-s)*slope(i,j)-s*slope(i+1,j))
 return out
}
