const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
const json=(body,status=200)=>Response.json(body,{status,headers})
const fail=(error,status=400)=>json({error},status)
const uuid=()=>crypto.randomUUID()
const clean=(s,n)=>typeof s==='string'?s.trim().slice(0,n):''
const publicPhotos=['hero','ngoo_01','ngoo_02','ngoo_masoi','ngoo_nhau']
export default {async fetch(request,env,ctx){
  if(new URL(request.url).pathname==='/notify')return pushAPI(request,env,ctx)
  if(env.REDIRECT_TO_NGOO !== false){
    if(!['GET','HEAD'].includes(request.method))return fail('Trang đã chuyển sang https://ngoo-badminton-tdm.web.app',410)
    return Response.redirect('https://ngoo-badminton-tdm.web.app/',302)
  }
  try{return await handle(request,env)}
  catch(e){console.error(e.message);return fail('Máy chủ đang bận. Vui lòng thử lại.',500)}
}}
async function handle(req,env){
  const url=new URL(req.url),path=url.pathname
  if(path!='/api'&&!path.startsWith('/media/')){
    const name=path==='/'?'/index.html':path
    if(!Object.hasOwn(assets,name))return fail('Không tìm thấy',404)
    const type={html:'text/html',css:'text/css',js:'text/javascript',jpg:'image/jpeg'}[name.split('.').pop()]
    return new Response(Uint8Array.from(atob(assets[name]),c=>c.charCodeAt(0)),{headers:{'Content-Type':type,'Cache-Control':type==='image/jpeg'?'public,max-age=86400':'no-cache'}})
  }
  const uid=req.headers.get('oai-authenticated-user-id')||''
  const admin=Boolean(uid&&env.NGOO_ADMIN&&req.headers.get('oai-authenticated-user-email')?.toLowerCase()===env.NGOO_ADMIN.toLowerCase())
  const sql=(q,...args)=>env.DB.prepare(q).bind(...args)
  const get=id=>sql('SELECT * FROM entries WHERE id=?',id).first()
  if(path.startsWith('/media/')){
    const row=await get(path.slice(7))
    if(!row||(!admin&&row.owner!==uid&&row.state!=='public'))return fail('Không tìm thấy ảnh',404)
    const key=JSON.parse(row.content).image
    const file=key&&await env.BUCKET.get(key)
    return file?new Response(file.body,{headers:{...headers,'Content-Type':'image/jpeg'}}):fail('Không tìm thấy ảnh',404)
  }
  if(req.method==='GET'){
    const {results}=await sql("SELECT * FROM entries WHERE state='public' OR owner=? OR ?=1 ORDER BY created DESC",uid,+admin).all()
    return json({admin,signed:!!uid,items:results.map(row=>{
      const {image,...fields}=JSON.parse(row.content)
      return {...fields,id:row.id,revision:row.revision,kind:row.kind,state:row.state,mine:row.owner===uid,
        photo:image?'/media/'+row.id+'?v='+row.revision:fields.photo}
    })})
  }
  if(!uid)return fail('Bạn cần đăng nhập.',401)
  if(req.method!=='POST'||req.headers.get('Origin')!==url.origin||req.headers.get('Content-Type')!=='application/json')return fail('Yêu cầu không hợp lệ.',403)
  if(+req.headers.get('Content-Length')>2100000)return fail('Ảnh quá lớn.',413)
  const b=await req.json()
  const row=b.id?await get(b.id):null
  if(b.id&&!row)return fail('Nội dung đã bị xóa.',404)
  if(row&&!admin&&row.owner!==uid)return fail('Bạn không có quyền sửa.',403)
  const conflict=()=>fail('Dữ liệu đã thay đổi. Hãy tải lại trang.',409)
  if(row&&b.revision!==row.revision)return conflict()
  const old=row?JSON.parse(row.content):{}
  if(b.action==='delete'&&row){
    const result=await sql('DELETE FROM entries WHERE id=? AND revision=?',row.id,row.revision).run()
    if(!result.meta.changes)return conflict()
    if(old.image)await env.BUCKET.delete(old.image)
    return json({ok:true})
  }
  const revision=uuid()
  if(['public','rejected'].includes(b.action)&&row&&admin){
    const result=await sql('UPDATE entries SET state=?,revision=? WHERE id=? AND revision=?',b.action,revision,row.id,row.revision).run()
    return result.meta.changes?json({ok:true}):conflict()
  }
  if(b.action!=='save')return fail('Không đủ quyền.',403)
  const kind=row?.kind??b.kind
  if(![0,1].includes(kind))return fail('Sai loại nội dung.')
  const id=row?.id||uuid()
  if(!row&&kind&&await sql('SELECT id FROM entries WHERE owner=? AND kind=1',uid).first())return fail('Bạn đã có hồ sơ. Hãy mở tài khoản để chỉnh sửa.')
  if(!row&&!admin&&(await sql("SELECT COUNT(*) n FROM entries WHERE owner=? AND state!='public'",uid).first()).n>=20)return fail('Hãy chờ duyệt hoặc xóa bớt bản gửi.')
  const content={name:clean(b.name,70),sub:clean(b.sub,80),note:clean(b.note,2500),image:old.image||null,photo:old.photo||''}
  if(!content.name||!content.sub)return fail('Hãy nhập đủ thông tin.')
  if(kind)content.count=admin&&Number.isInteger(b.count)?Math.max(0,Math.min(99999,b.count)):old.count||0
  else{
    if(!/^\d{4}-\d\d-\d\d$/.test(content.sub)||!Number.isFinite(Date.parse(content.sub))||![0,1,2,3,4,5].includes(b.cat))return fail('Kiểm tra ngày và chủ đề.')
    content.cat=b.cat
    content.tags=[...new Set(b.tags||[])].filter(x=>typeof x==='string'&&/^[a-f0-9-]{36}$/.test(x)).slice(0,60)
    if(admin&&publicPhotos.includes(b.stock))content.photo='photos/'+b.stock+'.jpg'
  }
  if(b.upload){
    if(typeof b.upload!=='string'||b.upload.length>2000000||!b.upload.startsWith('/9j/'))return fail('Ảnh không hợp lệ hoặc quá lớn.')
    const bytes=Uint8Array.from(atob(b.upload),c=>c.charCodeAt(0))
    content.image=uuid()
    await env.BUCKET.put(content.image,bytes)
  }
  const state=admin?'public':'pending'
  const result=await (row?sql('UPDATE entries SET content=?,state=?,revision=? WHERE id=? AND revision=?',JSON.stringify(content),state,revision,id,row.revision)
    :sql('INSERT OR IGNORE INTO entries VALUES (?,?,?,?,?,?,?)',id,uid,kind,state,JSON.stringify(content),revision,Date.now())).run()
  if(!result.meta.changes){if(b.upload)await env.BUCKET.delete(content.image);return conflict()}
  if(b.upload&&old.image)await env.BUCKET.delete(old.image)
  return json({ok:true,state})
}


