const club='https://ngoo-badminton-tdm.web.app'
const firestore='https://firestore.googleapis.com/v1/projects/ngoo-badminton-tdm/databases/(default)/documents/'
function allowedEndpoint(value){
 try{
  const u=new URL(value)
  return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&value.length<2048&&(
    (u.hostname==='fcm.googleapis.com'&&/^\/(fcm|wp)\//.test(u.pathname))||
    (u.hostname==='updates.push.services.mozilla.com'&&u.pathname.startsWith('/wpush/'))||
    u.hostname==='web.push.apple.com'||u.hostname.endsWith('.notify.windows.com'))
 }catch{return false}
}
async function pushAPI(request,env,ctx){
 const origin=request.headers.get('Origin')
 if(![club,'https://ngoo-badminton-tdm.firebaseapp.com'].includes(origin))return new Response('Forbidden',{status:403})
 const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Cache-Control':'no-store','Vary':'Origin'}
 const reply=(value,status=200)=>Response.json(value,{headers,status})
 if(request.method==='OPTIONS')return new Response(null,{headers,status:204})
 const vapid={...JSON.parse(env.NGOO_VAPID),subject:club}
 if(request.method==='GET')return reply({key:vapid.publicKey})
 if(request.method!=='POST'||request.headers.get('Content-Type')!=='application/json'||Number(request.headers.get('Content-Length'))>5000)return reply({},400)
 const body=await request.json()
 const db=env.DB
 if(body.action==='subscribe'||body.action==='unsubscribe'){
  const sub=body.subscription
  if(!allowedEndpoint(sub?.endpoint)||!/^B[A-Za-z0-9_-]{86}$/.test(sub.keys?.p256dh)||!/^[A-Za-z0-9_-]{22}$/.test(sub.keys?.auth))return reply({},400)
  if(body.action==='unsubscribe'){
   await db.prepare('DELETE FROM subscriptions WHERE endpoint=? AND json_extract(payload,\'$.keys.auth\')=?').bind(sub.endpoint,sub.keys.auth).run()
  }else{
   await db.prepare('INSERT INTO subscriptions VALUES(?,?,?) ON CONFLICT(endpoint) DO UPDATE SET payload=excluded.payload').bind(sub.endpoint,JSON.stringify({endpoint:sub.endpoint,keys:{auth:sub.keys.auth,p256dh:sub.keys.p256dh}}),Date.now()).run()
  }
  return reply({ok:true})
 }
 const {type,id}=body
 if(body.action!=='publish'||!['schedule','entries'].includes(type)||!(/^[a-zA-Z0-9]{20}$/).test(id))return reply({},400)
 const event=type+'/'+id
 const check=await fetch(firestore+event,{headers:{'Cache-Control':'no-cache'}})
 if(!check.ok)return reply({},404)
 const entry=await check.json(),fields=entry.fields
 const schedule=type==='schedule'
 const time=Date.parse(entry.updateTime)
 if(!Number.isFinite(time)||Date.now()-time>900000||
   (schedule?fields.version?.integerValue!=='1':fields.kind?.integerValue!=='0'||fields.state?.stringValue!=='public'))return reply({},409)
 const sent=await db.prepare('INSERT OR IGNORE INTO sent_events VALUES(?,?)').bind(event,time).run()
 if(sent.meta.changes){
  const message={title:schedule?'NGOO · Lịch chơi mới':'NGOO · Kỷ niệm mới',
   body:schedule?fields.venue.stringValue:fields.name.stringValue,route:schedule?'event':'gallery',tag:event}
  const rows=await db.prepare('SELECT payload FROM subscriptions WHERE created<=?').bind(time).all()
  const send=async row=>{
   const sub=JSON.parse(row.payload)
   const payload=await buildPushPayload({data:message,options:{ttl:86400}},sub,vapid)
   const result=await fetch(sub.endpoint,{...payload,redirect:'error'})
   if([404,410].includes(result.status))await db.prepare('DELETE FROM subscriptions WHERE endpoint=?').bind(sub.endpoint).run()
   else if(!result.ok)console.error('Push response',result.status)
  }
  const deliver=async()=>{
   for(let i=0;i<rows.results.length;i+=5){
    const results=await Promise.allSettled(rows.results.slice(i,i+5).map(send))
    if(results.some(r=>r.status==='rejected'))console.error('Push delivery failed')
   }
  }
  if(ctx?.waitUntil)ctx.waitUntil(deliver());else await deliver()
 }
 return reply({ok:true})
}
