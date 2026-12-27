import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
export function sandbox(){
 const db=new DatabaseSync(':memory:')
 db.exec('PRAGMA foreign_keys=ON')
 db.exec(fs.readFileSync('drizzle/0000_meeting.sql','utf8'))
 return {prepare(sql){
  const s=db.prepare(sql);let values=[]
  return {bind(...v){values=v;return this},first(){return s.get(...values)},all(){return {results:s.all(...values)}},run(){return {meta:s.run(...values)}}}
 },batch(stmts){
  db.exec('BEGIN')
  try{const items=stmts.map(s=>s.run());db.exec('COMMIT');return items}
  catch(e){db.exec('ROLLBACK');throw e}
 }}
}
