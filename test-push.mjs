import worker from './dist/server/index.js'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {generateKeyPairSync,randomBytes} from 'node:crypto'
const sql=new DatabaseSync(':memory:')
sql.exec(readFileSync('drizzle/0002_notifications.sql','utf8'))
function pair(){
 const k=generateKeyPairSync('ec',{namedCurve:'prime256v1'}).privateKey.export({format:'jwk'})
 return {privateKey:k.d,publicKey:Buffer.concat([Buffer.from([4]),Buffer.from(k.x,'base64url'),Buffer.from(k.y,'base64url')]).toString('base64url')}
}
const env={NGOO_VAPID:JSON.stringify(pair()),DB:{prepare:q=>({bind:(...a)=>({run:()=>({meta:sql.prepare(q).run(...a)}),all:()=>({results:sql.prepare(q).all(...a)})})})}}
const request=b=>worker.fetch(new Request('https://test.example/notify',{method:'POST',headers:{Origin:'https://ngoo-badminton-tdm.web.app','Content-Type':'application/json'},body:JSON.stringify(b)}),env)
const subscription={endpoint:'https://fcm.googleapis.com/fcm/send/demo',keys:{auth:randomBytes(16).toString('base64url'),p256dh:pair().publicKey}}
let count=0
global.fetch=async(url,data)=>{
 if(url.includes('firestore.googleapis.com'))return Response.json({updateTime:new Date().toISOString(),fields:{version:{integerValue:'1'},venue:{stringValue:'NGOO'}}})
 assert.equal(url,subscription.endpoint);assert(data.headers.authorization);assert(data.body.length>0);count++;return new Response('',{status:201})
}
assert.equal((await request({action:'subscribe',subscription})).status,200)
const event={action:'publish',type:'schedule',id:'aaaaaaaaaaaaaaaaaaaa'}
await request(event);await request(event)
assert.equal(count,1)
await request({action:'unsubscribe',subscription})
await request({...event,id:'bbbbbbbbbbbbbbbbbbbb'})
assert.equal(count,1)
console.log('PASS')
