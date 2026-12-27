// Geometry shared by the visible front axles. Positive steer turns right (+local x).
export function axle74(centre,sideOffset,wheelbase){
 const tangent=Math.tan(centre)
 return Math.atan2(wheelbase*tangent,wheelbase-sideOffset*tangent)
}
