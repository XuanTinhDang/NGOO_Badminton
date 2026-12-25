import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import worker from './worker.mjs'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0001_entries.sql','utf8'))
const files=new Map()
const env={REDIRECT_TO_NGOO:false,NGOO_ADMIN:'admin@example.test',DB:{prepare(q){let s=db.prepare(q);return {bind(...a){return {first:()=>s.get(...a),all:()=>({results:s.all(...a)}),run:()=>({meta:s.run(...a)})}}}}},BUCKET:{put:(k,v)=>files.set(k,{body:v}),get:k=>files.get(k),delete:k=>files.delete(k)}}
const origin='https://example.test'
async function call(user,body,path='/api',status=200){
 const headers={origin,'Content-Type':'application/json','oai-authenticated-user-id':user,'oai-authenticated-user-email':user+'@example.test'}
 const r=await worker.fetch(new Request(origin+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined}),env)
 assert.equal(r.status,status)
 return path==='/api'?r.json():r.arrayBuffer()
}
const profile={action:'save',kind:1,name:'Mai',sub:'Doubles',count:234}
await call('',profile,'/api',401)
await call('mai',profile)
const p=(await call('admin')).items[0]
assert.equal(p.count,0)
assert.equal((await call('')).items.length,0)
await call('mai',{...p,action:'public'},'/api',403)
await call('admin',{...p,action:'public'})
await call('mai',{action:'save',kind:0,name:'Team',sub:'2026-12-24',cat:1,tags:[p.id],upload:'/9j/AA=='})
const post=(await call('mai')).items.find(x=>!x.kind)
await call('',null,post.photo,404)
await call('other',{...post,action:'delete'},'/api',403)
await call('admin',{...post,action:'public'})
await call('',null,post.photo)
const live=(await call('')).items.find(x=>!x.kind)
assert.deepEqual(live.tags,[p.id])
await call('admin',{...live,action:'rejected'})
await call('',null,post.photo,404)
const hidden=(await call('mai')).items.find(x=>!x.kind)
await call('mai',{...hidden,action:'delete'})
assert.equal(files.size,0)
console.log('PASS')


