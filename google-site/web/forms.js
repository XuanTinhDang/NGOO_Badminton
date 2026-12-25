let clubForms, formsStop, responseStop, responseKey, formError = '', replies
const fieldTypes = {text:'Trả lời ngắn',long:'Đoạn văn',tel:'Điện thoại',email:'Email',date:'Ngày',number:'Số',one:'Chọn một',many:'Chọn nhiều',agree:'Xác nhận'}
const currentForm = () => clubForms?.find(f=>f.id===location.hash.split('/')[1])
const profileFields={auto:'Tự nhận diện',none:'Không liên kết',name:'Họ và tên',email:'Email',phone:'Số điện thoại',birthDate:'Ngày sinh',sub:'Trình độ / số năm chơi'}
function linkedField(q){
  if(!['text','long','email','tel','date'].includes(q.type))return ''
  if(q.binding && q.binding!=='auto')return Object.hasOwn(profileFields,q.binding)&&q.binding!=='none'?q.binding:''
  const label=q.label.toLowerCase().replace(/[?*:()]/g,'').trim().replace(/\s+/g,' ')
  if(/^(họ và tên|họ tên|tên đầy đủ|full name)( của bạn)?$/.test(label))return 'name'
  if(/^(email|e-mail|địa chỉ email)( liên hệ| của bạn)?$/.test(label))return 'email'
  if(/^(số điện thoại|điện thoại|sđt|sdt|phone)( liên hệ| của bạn)?$/.test(label))return 'phone'
  if(/^(ngày sinh|ngày tháng năm sinh|sinh nhật|date of birth)( của bạn)?$/.test(label))return 'birthDate'
  if(/^(trình độ|trình độ chơi cầu lông|trình độ [–-] số năm chơi cầu lông)$/.test(label))return 'sub'
  return ''
}
function memberInfo(){
  const p=session.items.find(x=>x.mine&&x.kind===1)
  return {name:p?.name||session.displayName,email:session.email,phone:session.phone,birthDate:session.birthDate,sub:p?.sub}
}
function needsMembership(){
  const p=session.items.find(x=>x.mine&&x.kind===1)
  return session.role!=='viewer' && (!p?.name?.trim()||!p.sub?.trim()||!session.phone||!session.birthDate)
}
const draftKey='ngooPendingResponse'
let responseDraft, resuming=false
try{responseDraft=JSON.parse(sessionStorage.getItem(draftKey))}catch{}
function storeDraft(value){
  responseDraft=value
  try{if(value)sessionStorage.setItem(draftKey,JSON.stringify(value));else sessionStorage.removeItem(draftKey)}catch{}
}
function pendingResponse(){
  const d=responseDraft
  if(!d)return null
  if(d.expires<Date.now() || (session.signed && d.uid && d.uid!==session.uid)){storeDraft(null);return null}
  if(page()===9 && d.id===location.hash.split('/')[1])return d
}
function continueMembership(draft,update=false){
  const info=memberInfo(),seed={}
  for(const key of ['name','phone','birthDate','sub']){
    if(draft.info[key] && (update||!info[key]||(key==='name'&&!session.items.some(p=>p.mine&&p.kind===1))))seed[key]=draft.info[key]
  }
  checkedProfile=session.loginKey
  add(1,undefined,false,undefined,{seed,draft})
}
function resumeResponse(){
  const d=pendingResponse()
  if(!d?.waiting||!session.signed||!acceptsResponses(currentForm())||modal.open||resuming)return
  resuming=true
  storeDraft({...d,uid:session.uid,waiting:false})
  if(needsMembership())continueMembership(responseDraft)
  else answerForm()
  resuming=false
}
const newQuestion = (label='',type='text',required=true,options=[]) => ({id:crypto.randomUUID(),label,type,required,options})
function tournamentTemplate(){
  return {title:'Giải cầu lông nội bộ lần 2 · NGOO Badminton',intro:'Chào năm mới 2027 · Thi đấu lúc 08:00 ngày 24/01/2027. Vui lòng đến trước 30 phút.\nLệ phí 200.000đ/người. Nội dung chuyển khoản: HỌ VÀ TÊN_ LE PHI GIAI NOI BO',open:true,
    questions:[newQuestion('Họ và tên'),newQuestion('Tên thường gọi trên sân','text',false),newQuestion('Số điện thoại','tel'),
    newQuestion('Bạn tham dự được lúc 08:00 ngày 24/01/2027?','one',true,['Có','Không']),
    newQuestion('Nội dung thi đấu','one',true,['Đôi nam','Đôi nam nữ']),
    newQuestion('Bạn cam kết tham gia đầy đủ, đúng giờ?','one',true,['Có','Không']),
    newQuestion('Ghi chú về lệ phí','text',false),newQuestion('Góp ý cho ban tổ chức','long',false),
    newQuestion('Tôi xác nhận thông tin chính xác và đồng ý với thể lệ giải.','agree')]}
}
const expiredForm=f=>!!f?.deadline && Date.now()>=f.deadline
const acceptsResponses=f=>f?.open && !expiredForm(f)
const localDeadline=f=>f?.deadline?new Date(f.deadline+7*3600000).toISOString().slice(0,16):''
function deadlineText(f){
  if(!f?.deadline)return f?.open?'Đang nhận phản hồi':'Đã đóng đăng ký'
  const [day,time]=localDeadline(f).split('T')
  const status=expiredForm(f)?'Đã hết hạn đăng ký':f.open?'Hạn đăng ký':'Đã đóng đăng ký · Hạn'
  return status+' · '+time+' ngày '+date(day)+' (giờ Việt Nam)'
}
let deadlineTimer
function scheduleDeadline(){
  clearTimeout(deadlineTimer)
  if(page()!==9||!clubForms)return
  const now=Date.now()
  const next=clubForms.reduce((t,f)=>f.deadline>now?Math.min(t,f.deadline):t,Infinity)
  if(Number.isFinite(next))deadlineTimer=setTimeout(render,Math.min(next-now+10,2147483647))
  const form=modal.querySelector('.answerForm')
  if(form && form.dataset.id===currentForm()?.id && !acceptsResponses(currentForm())){
    form.querySelector('.primary').disabled=true
    form.querySelector('[role=alert]').textContent=deadlineText(currentForm())+'. Không thể gửi hoặc sửa phản hồi.'
    form.querySelector('.deadline').textContent=deadlineText(currentForm())
  }
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&page()===9)render()})
function syncFormPage(){
  scheduleDeadline()
  const here=page()===9
  if(!here && formsStop){ formsStop(); formsStop=null; clubForms=null; formError='' }
  if(here && !formsStop && window.formDB){
    formsStop=formDB.watch(rows=>{
      try{
        clubForms=rows.map(f=>({...f,questions:JSON.parse(f.questions)})).sort((a,b)=>b.updated.toMillis()-a.updated.toMillis())
        formError=''
      }catch{formError='Không đọc được cấu trúc biểu mẫu.'}
      if(page()===9) render()
    },()=>{formError='Không tải được biểu mẫu. Hãy kiểm tra kết nối.';if(page()===9)render()})
  }
  const f=here && session.admin && currentForm()
  const key=f ? f.id+'/'+session.uid : ''
  if(responseKey!==key){
    responseStop?.(); responseStop=null; responseKey=key; replies=null; replyQuery=''
    if(f) responseStop=formDB.responses(f.id,rows=>{
      if(responseKey!==key)return
      replies=rows.sort((a,b)=>b.updated.toMillis()-a.updated.toMillis())
      drawResponses()
    },()=>{if(responseKey===key){replies=null;drawResponses('Không tải được danh sách phản hồi.')}})
  }
  if(f)drawResponses()
  if(here)queueMicrotask(resumeResponse)
}
function formsPage(){
  const add=session.admin?'<div><button onclick="editForm()">＋ Tạo mới</button><button onclick="editForm(true)">Dùng mẫu giải đấu</button></div>':''
  const top='<div class="formsHeader">'+head('Biểu mẫu',add)+'</div>'
  if(formError||!clubForms)return top+'<p>'+esc(formError||'Đang tải…')+'</p>'
  const f=currentForm()
  if(!f)return top+(clubForms.map(row=>`<a class="formChoice" href="#forms/${row.id}"><strong>${esc(row.title)}</strong><span>${deadlineText(row)} ↗</span></a>`).join('')||'<p>Chưa có biểu mẫu được đăng.</p>')
  return `<section class="formPage"><button onclick="go(9)">← Tất cả biểu mẫu</button>
    <div class="formIntro"><strong class="deadline" role="status">${deadlineText(f)}</strong><h2>${esc(f.title)}</h2><p>${esc(f.intro)}</p>
    ${acceptsResponses(f)?'<button class="primary" onclick="answerForm()" '+(session.signed===undefined?'disabled':'')+'>'+(pendingResponse()?'Tiếp tục điền':session.signed?'Điền / cập nhật phản hồi':'Điền biểu mẫu')+'</button>':''}
    <button onclick="copyFormLink(this)">Sao chép liên kết</button>
    ${session.admin?'<button onclick="editForm(false,true)">Chỉnh sửa</button><button onclick="editForm(false,true,true)">Nhân bản</button>':''}
    <div role="status"></div></div>${session.admin?'<section id="results"></section>':''}</section>`
}
async function copyFormLink(btn){
  try{await navigator.clipboard.writeText(location.href);btn.textContent='Đã sao chép'}catch{prompt('Liên kết biểu mẫu',location.href)}
}
function editForm(template=false,existing=false,duplicate=false){
  if(!session.admin)return
  const f=existing?currentForm():template?tournamentTemplate():{title:'',intro:'',questions:[newQuestion()],open:true}
  popup(existing&&!duplicate?'Chỉnh sửa biểu mẫu':'Tạo biểu mẫu',`<form class="formBuilder">
    <label>Tiêu đề<input name="heading" required maxlength="160" value="${esc(f.title)}"></label>
    <label>Mô tả và hướng dẫn<textarea name="intro" maxlength="4000" rows="4">${esc(f.intro)}</textarea></label>
    <label>Hạn đăng ký (giờ Việt Nam)<input type="datetime-local" name="deadline" min="1970-01-02T00:00" max="9999-12-31T23:59" value="${duplicate?'':localDeadline(f)}"></label>
    <small>Đến đúng giờ này, biểu mẫu ngừng nhận và sửa phản hồi. Để trống nếu không giới hạn thời gian.</small>
    <div class="questions"></div><button type="button" class="addField">＋ Thêm câu hỏi</button>
    <label><input type="checkbox" name="accepting" ${f.open?'checked':''}>Nhận phản hồi</label>
    <p>Tiêu đề, hướng dẫn và câu hỏi được công khai. Bỏ chọn “Nhận phản hồi” để đóng biểu mẫu. Khi thay đổi ý nghĩa câu hỏi, hãy tạo câu mới để tách cột Excel.</p>
    <p role="alert"></p><button class="primary">${existing&&!duplicate?'Lưu thay đổi':'Đăng biểu mẫu'}</button></form>`)
  const form=modal.querySelector('.formBuilder'),box=form.querySelector('.questions')
  function field(q){
    const el=document.createElement('fieldset')
    el.dataset.id=q.id
    el.innerHTML=`<label>Câu hỏi<input class="label" required maxlength="300" value="${esc(q.label)}"></label>
      <select aria-label="Kiểu trả lời">${Object.entries(fieldTypes).map(([key,label])=>`<option value="${key}" ${key===q.type?'selected':''}>${label}</option>`).join('')}</select>
      <label class="mapping">Liên kết với hồ sơ<select class="binding">${Object.entries(profileFields).map(([key,label])=>`<option value="${key}" ${key===q.binding?'selected':''}>${label}</option>`).join('')}</select></label>
      <textarea class="choices" rows="3" maxlength="1500" aria-label="Các lựa chọn" placeholder="Mỗi lựa chọn một dòng">${esc(q.options.join('\n'))}</textarea>
      <label><input type="checkbox" class="must" ${q.required?'checked':''}>Bắt buộc</label>
      <button type="button" aria-label="Đưa lên">↑</button><button type="button" aria-label="Đưa xuống">↓</button><button type="button">Xóa</button>`
    const type=el.querySelector('select'), choices=el.querySelector('.choices')
    type.onchange=()=>{choices.hidden=!['one','many'].includes(type.value);choices.required=!choices.hidden;choices.disabled=choices.hidden;el.querySelector('.mapping').hidden=!['text','long','email','tel','date'].includes(type.value)}
    type.onchange()
    const [up,down,remove]=el.querySelectorAll('button')
    up.onclick=()=>el.previousElementSibling?.before(el)
    down.onclick=()=>el.nextElementSibling?.after(el)
    remove.onclick=()=>el.remove()
    box.append(el)
    return el
  }
  f.questions.forEach(field)
  form.querySelector('.addField').onclick=()=>field(newQuestion()).querySelector('input').focus()
  form.onsubmit=async e=>{
    e.preventDefault()
    const save=form.querySelector('.primary')
    try{
      const title=form.elements.heading.value.trim()
      if(!title||!box.children.length)throw Error('Cần tiêu đề và ít nhất một câu hỏi.')
      const questions=[...box.children].map(el=>{
        const label=el.querySelector('.label').value.trim(),type=el.querySelector('select').value
        const options=['one','many'].includes(type)?[...new Set(el.querySelector('.choices').value.split('\n').map(v=>v.trim()).filter(Boolean))]:[]
        if(!label||(['one','many'].includes(type)&&!options.length))throw Error('Kiểm tra câu hỏi và các lựa chọn còn trống.')
        return {id:el.dataset.id,label,type,options,required:el.querySelector('.must').checked,binding:el.querySelector('.binding').value}
      })
      const schema=JSON.stringify(questions)
      if(schema.length>60000)throw Error('Biểu mẫu quá dài. Vui lòng rút gọn.')
      save.disabled=true
      const fields={title,intro:form.elements.intro.value,open:form.elements.accepting.checked,questions:schema}
      const when=form.elements.deadline.value
      if(when)fields.deadline=Date.parse(when+'+07:00')
      const id=await formDB.publish(existing&&!duplicate?f:null,fields)
      if(form.isConnected){modal.close();location.hash='forms/'+id}
    }catch(err){form.querySelector('[role=alert]').textContent=err.message;save.disabled=false}
  }
}

function readAnswers(row){
  try{
    const result=JSON.parse(row?.answers)
    return Array.isArray(result)?result.filter(a=>a && typeof a.id==='string' && typeof a.label==='string' && Array.isArray(a.values) && a.values.every(v=>typeof v==='string')):[]
  }catch{return []}
}
async function answerForm(){
  if(session.signed===undefined)return
  const f=currentForm(),uid=session.uid
  if(!acceptsResponses(f))return render()
  popup(f.title,'<p>Đang tải phản hồi…</p>')
  const marker=modal.lastElementChild
  let mine
  try{if(session.signed)mine=await formDB.mine(f.id,uid)}catch{marker.textContent='Không tải được phản hồi. Vui lòng thử lại.';return}
  if(!marker.isConnected||!modal.open||uid!==session.uid)return
  if(!acceptsResponses(currentForm()))return popup('Đăng ký đã đóng',deadlineText(currentForm()))
  const old=readAnswers(mine)
  const draft=pendingResponse(),info=memberInfo()
  const linked=f.questions.some(linkedField)
  const fields=f.questions.map((q,i)=>{
    const field=linkedField(q)
    const entered=draft?.answers.find(a=>a.id===q.id)?.values
    const previous=old.find(a=>a.id===q.id)?.values
    const values=entered?.length?entered:previous?.length?previous:[info[field]||'']
    const common=`name="q${i}" ${q.required&&q.type!=='many'?'required':''}`
    let control
    if(q.type==='one'||q.type==='many'||q.type==='agree'){
      const options=q.type==='agree'?['Đồng ý']:q.options
      control=options.map(opt=>`<label class="answerOption"><input type="${q.type==='one'?'radio':'checkbox'}" ${common} value="${esc(opt)}" ${values.includes(opt)?'checked':''}>${esc(opt)}</label>`).join('')
    }else if(q.type==='long')control=`<textarea aria-label="${esc(q.label)}" ${common} maxlength="3000" rows="4">${esc(values[0]||'')}</textarea>`
    else control=`<input aria-label="${esc(q.label)}" type="${esc(q.type)}" ${common} maxlength="300" ${q.type==='tel'?'pattern="[+]?[0-9 ]{9,20}"':''} value="${esc(values[0]||'')}">`
    return `<fieldset><legend>${i+1}. ${esc(q.label)}${q.required?' *':''}</legend>${field?'<small>Hồ sơ · '+profileFields[field]+'</small>':''}${control}</fieldset>`
  }).join('')
  popup(f.title,`<form class="answerForm" data-id="${f.id}"><strong class="deadline" role="status">${deadlineText(f)}</strong><p>${esc(f.intro)}</p><p>* Bắt buộc. Chủ nhóm và quản trị viên có thể xem và xuất phản hồi. Mỗi tài khoản có một phản hồi.</p>${fields}
    ${!session.signed?'<p>Điền trước, sau đó tạo tài khoản hoặc đăng nhập. Bản nháp được giữ trong thẻ này tối đa 30 phút.</p>':''}
    ${session.signed&&linked?'<button type="button" class="fromProfile">Điền từ hồ sơ</button>':''}
    ${session.signed&&linked&&!needsMembership()&&session.role!=='viewer'?'<button type="button" class="toProfile">Cập nhật hồ sơ từ biểu mẫu</button>':''}
    <p role="alert"></p><button class="primary">${!session.signed?'Tiếp tục đăng ký / đăng nhập':needsMembership()?'Hoàn thiện hồ sơ để tiếp tục':mine?'Cập nhật phản hồi':'Gửi phản hồi'}</button></form>`)
  const form=modal.querySelector('.answerForm')
  function transfer(update=false){
    const data=new FormData(form),info={}
    const answers=f.questions.map((q,i)=>{
      const values=data.getAll('q'+i).map(v=>v.trim()).filter(Boolean)
      const key=linkedField(q)
      if(key&&values.length&&!info[key])info[key]=values[0]
      return {id:q.id,values}
    })
    if(info.birthDate)info.birthDate=info.birthDate.replace(/^(\d{2})\/(\d{2})\/(\d{4})$/,'$3-$2-$1')
    storeDraft({id:f.id,uid,answers,info,waiting:!session.signed,expires:Date.now()+1800000})
    if(!session.signed)return authForm('register',info.email||'')
    continueMembership(responseDraft,update)
  }
  const from=form.querySelector('.fromProfile'),to=form.querySelector('.toProfile')
  if(from)from.onclick=()=>f.questions.forEach((q,i)=>{
    const value=memberInfo()[linkedField(q)]
    if(value)form.elements['q'+i].value=value
  })
  if(to)to.onclick=()=>transfer(true)
  form.noValidate=!session.signed||needsMembership()
  form.onsubmit=async e=>{
    e.preventDefault()
    const save=form.querySelector('.primary'),data=new FormData(form)
    try{
      if(!acceptsResponses(currentForm()))throw Error(deadlineText(currentForm()))
      if(!currentForm()?.updated.isEqual(f.updated)||uid!==session.uid)throw Error('Biểu mẫu đã thay đổi. Hãy mở lại.')
      if(!session.signed||needsMembership())return transfer()
      const answers=f.questions.map(({id,label,required},i)=>{
        const values=data.getAll('q'+i).map(v=>v.trim()).filter(Boolean)
        if(required&&!values.length){form.querySelectorAll('fieldset')[i].scrollIntoView();throw Error('Vui lòng trả lời câu '+(i+1)+'.')}
        return {id,label,values}
      })
      const payload=JSON.stringify([...answers,...old.filter(a=>!answers.some(q=>q.id===a.id))])
      if(payload.length>100000)throw Error('Phản hồi quá dài, hãy rút gọn.')
      save.disabled=true
      try { await formDB.submit(f,uid,payload) }
      catch(err){
        if(expiredForm(f)||err.code==='permission-denied')throw Error(expiredForm(f)?deadlineText(f):'Không thể gửi. Hãy kiểm tra hạn đăng ký và quyền tài khoản.')
        throw err
      }
      if(pendingResponse()){storeDraft(null);render()}
      if(form.isConnected)popup('Đã lưu phản hồi','<p>Cảm ơn bạn! Bạn có thể cập nhật lại khi biểu mẫu còn mở.</p><button class="primary" onclick="modal.close()">Đóng</button>')
    }catch(err){form.querySelector('[role=alert]').textContent=err.message;save.disabled=false}
  }
}
function responseTable(f){
  const columns=new Map(f.questions.map(q=>[q.id,q.label]))
  const rows=replies.map(r=>{
    const values=new Map()
    for(const a of readAnswers(r)){
      if(!columns.has(a.id))columns.set(a.id,a.label+' (cũ)')
      values.set(a.id,a.values.join('; '))
    }
    const person=session.directory.find(u=>u.uid===r.uid)
    return [r.updated.toDate().toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}),person?.name||person?.email||'Thành viên',values]
  })
  return [['Cập nhật (giờ VN)','Tài khoản',...columns.values()],...rows.map(([time,name,v])=>[time,name,...Array.from(columns.keys(),id=>v.get(id)||'')])]
}
let replyQuery=''
function replyName(f,row){
  const i=f.questions.findIndex(q=>linkedField(q)==='name')
  return (i>=0 && row[i+2]) || row[1]
}
function filterReplies(value){
  replyQuery=value
  const box=document.getElementById('results')
  const term=value.trim().toLocaleLowerCase('vi')
  let count=0
  for(const tr of box.querySelectorAll('tbody tr')){
    tr.hidden=!tr.textContent.toLocaleLowerCase('vi').includes(term)
    if(!tr.hidden)count++
  }
  box.querySelector('.noReplies').hidden=count>0
}
function showReply(index){
  const f=currentForm()
  if(!session.admin||!f||!replies?.[index])return
  const table=responseTable(f),row=table[index+1]
  popup('Chi tiết phản hồi',`<div class="replyDetails"><strong>${esc(replyName(f,row))}</strong>
    <small>${esc(row[0])} · Giờ Việt Nam</small>
    <dl>${table[0].slice(1).map((label,i)=>`<dt>${esc(label)}</dt><dd>${esc(row[i+1]||'—')}</dd>`).join('')}</dl></div>`)
}
function drawResponses(error){
  const box=document.getElementById('results')
  if(!box||!session.admin)return
  if(!replies){box.textContent=error||'Đang tải danh sách…';return}
  const f=currentForm(),rows=responseTable(f).slice(1)
  const phone=f.questions.findIndex(q=>linkedField(q)==='phone')
  const search=box.querySelector('input'),focused=search && document.activeElement===search
  const pos=search?.selectionStart,scroll=box.querySelector('.resultsScroll')?.scrollTop||0
  box.innerHTML=`<div class="replyBar"><h3>Phản hồi (${rows.length})</h3>
    ${rows.length?'<input type="search" aria-label="Tìm phản hồi" placeholder="Tìm tên, số điện thoại…" oninput="filterReplies(this.value)"><button onclick="exportForms(this)" title="Xuất tất cả phản hồi">↓ Xuất Excel</button>':''}</div>`+
    (rows.length?`<div class="resultsScroll"><table aria-label="Danh sách phản hồi"><tbody>${rows.map((row,i)=>{
      const name=replyName(f,row)
      const contact=phone>=0 && row[phone+2] || (name!==row[1]?row[1]:'')
      return `<tr><td><button class="replySummary" onclick="showReply(${i})" title="Xem chi tiết phản hồi">
      <span class="replyNumber">${i+1}</span><strong>${esc(name)}</strong><span class="replyContact">${esc(contact)}</span>
      <small>${esc(row[0])}</small><span class="replyArrow" aria-hidden="true">›</span></button></td>
      <td class="replyAction"><button class="danger" title="Xóa phản hồi" aria-label="Xóa phản hồi của ${esc(name)}" onclick="askRemoveReply(${i})"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg></button></td></tr>`
    }).join('')}</tbody></table><p class="noReplies" hidden>Không tìm thấy phản hồi phù hợp.</p></div>`:'<p>Chưa có phản hồi.</p>')
  if(!rows.length)return
  const input=box.querySelector('input')
  input.value=replyQuery
  filterReplies(replyQuery)
  box.querySelector('.resultsScroll').scrollTop=scroll
  if(focused){input.focus({preventScroll:true});input.setSelectionRange(pos,pos)}
}
function askRemoveReply(index){
  const f=currentForm(),reply=replies?.[index],actor=session.uid
  if(!session.admin||!f||!reply)return
  const row=responseTable(f)[index+1],time=row[0],name=replyName(f,row)
  popup('Xóa phản hồi?',`<p><strong>${esc(name)}</strong> · ${esc(time)}</p>
    <p>Toàn bộ câu trả lời của người này trong biểu mẫu “${esc(f.title)}” sẽ bị xóa vĩnh viễn. Tài khoản và hồ sơ thành viên vẫn được giữ nguyên.</p>
    <p role="alert"></p><button onclick="modal.close()" autofocus>Hủy</button><button class="danger confirmReply">Xóa phản hồi</button>`)
  const button=modal.querySelector('.confirmReply')
  button.onclick=async()=>{
    if(!session.admin||session.uid!==actor||currentForm()?.id!==f.id)return modal.close()
    button.disabled=true
    try{
      await formDB.removeResponse(f.id,reply)
      if(button.isConnected)modal.close()
    }catch(err){
      if(button.isConnected){
        modal.querySelector('[role=alert]').textContent=err.message
        button.disabled=false
      }
    }
  }
}
async function exportForms(btn){
  if(!session.admin||!replies?.length)return
  btn.disabled=true
  try{
    if(!window.ExcelJS)await new Promise((resolve,reject)=>{
      const script=document.createElement('script')
      script.src='exceljs.min.js';script.onload=resolve;script.onerror=reject;document.head.append(script)
    })
    if(!session.admin||!currentForm()||!btn.isConnected)return
    const book=new ExcelJS.Workbook(),sheet=book.addWorksheet('Phản hồi')
    const table=responseTable(currentForm())
    const filename=currentForm().title.replace(/[^\p{L}\p{N} _-]/gu,'').slice(0,80)
    sheet.addRows(table)
    sheet.views=[{state:'frozen',ySplit:1}]
    sheet.columns.forEach(col=>{col.width=30;col.alignment={wrapText:true,vertical:'top'}})
    sheet.getRow(1).eachCell(cell=>{cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF192238'}};cell.font={bold:true,color:{argb:'FFFFFFFF'}}})
    sheet.autoFilter={from:{row:1,column:1},to:{row:1,column:table[0].length}}
    const data=await book.xlsx.writeBuffer()
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([data],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
    a.download=filename+' - '+clubDay()+'.xlsx';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }catch{alert('Chưa xuất được Excel. Hãy kiểm tra kết nối và thử lại.')}
  finally{btn.disabled=false}
}
