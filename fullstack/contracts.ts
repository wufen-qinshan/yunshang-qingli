export type Place = { id: string; name: string; cat: string; desc: string }
export type Trip = { origin: string; destination: string }
export type Route = Trip & {
  meters: number
  minutes: number
  points: number[][]
  steps: { road: string; meters: number }[]
}
export type Profile = { id: number; email: string; name: string; saved: Trip[] }
export type Pose = [string, number, number, number, number, boolean, ...number[]]
export type Player = { id: number; name: string; at: Pose }
export type Outgoing =
  | { type: 'away' }
  | { type: 'move'; at: Pose }
  | { type: 'gesture'; name: string }
  | { type: 'say'; text: string; nonce: string; scope: 'room' | 'nearby' }
export type Incoming =
  | { type: 'hello'; room: string; id: number }
  | { type: 'peers'; total: number; people: Player[]; zone: string }
  | { type: 'gesture'; id: number; name: string }
  | { type: 'say'; id: number; name: string; text: string; scope: 'room' | 'nearby'; nonce: string }
  | { type: 'error'; text: string }
