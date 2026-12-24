const tabs=['Trang chủ','Thành viên','Kỷ niệm','Lịch chơi','Bảng vàng','Nhật ký']
function toggleMenu(open=!nav.classList.contains('open')){
  nav.classList.toggle('open',open)
  menu.setAttribute('aria-expanded',open)
  menu.textContent=open?'✕':'☰'
}
const slides=[['ngoo_01','Cả đội lên sân'],['hero','Hội áo đỏ'],['ngoo_masoi','Một tối chơi Ma Sói'],['ngoo_nhau','Sau giờ đánh cầu']]
let slide=0
function changeSlide(step){
  slide=(slide+step+slides.length)%slides.length
  const [file,label]=slides[slide]
  featured.src='photos/'+file+'.jpg'
  featured.alt=label
  caption.textContent=label
  counter.textContent='0'+(slide+1)+' / 0'+slides.length
}
function homePage(){
  const [file,label]=slides[slide]
  return `<section class="hero">
  <div class="intro"><div class="kicker">THỦ DẦU MỘT &nbsp; / &nbsp; EST. 2025</div>
  <h1>NGOO<span>Badminton</span></h1>
  <p>Chung sân từ ngày 02.06.2025. Cùng lưu lại những pha cầu đẹp và những lần cười quên cả tỉ số.</p>
  <div class="actions"><button class="primary" onclick="add(0)">＋ Thêm kỷ niệm</button><button onclick="go(1)">Gặp cả đội ↗</button></div></div>
  <figure><img id="featured" src="photos/${file}.jpg" alt="${label}">
  <figcaption><strong id="caption" aria-live="polite">${label}</strong><small id="counter">0${slide+1} / 04</small><button aria-label="Ảnh trước" onclick="changeSlide(-1)">←</button><button aria-label="Ảnh sau" onclick="changeSlide(1)">→</button></figcaption>
  <svg class="star" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0V100M0 50H100M15 15L85 85M15 85L85 15" stroke="currentColor" stroke-width="13"/></svg>
  </figure></section>
  <button class="schedule" onclick="go(3)">
  <b><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6M17 2v6M3 11h18"/></svg>Lịch ra sân</b>
  <span>Thứ 2, 4, 6</span><span>17:30 – 19:30</span><span>Sân Thắng Lợi</span><b>Chi tiết ↗</b></button>`
  +head('Kỷ niệm gần đây',more(2))+gallery(true)
  +head('Thành viên',more(1))+grid(data[1].slice(0,3).map((d,i)=>member(i)))
}
const routes=['','members','gallery','event','rank','stories']
const categories=['Đánh cầu','Sinh nhật','Ma Sói','Ăn nhậu','Du lịch','Giải đấu']
let session={items:[]},data=[[],[]]
const archive=slides.map(([img,name],i)=>({kind:0,photo:'photos/'+img+'.jpg',cat:[0,3,2,3][i],name,sub:'',note:'Ảnh từ bộ sưu tập NGOO Badminton.',tags:[]}))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const date=d=>!d?'Ảnh nhóm':d.split('-').reverse().join('/')
const page=()=>Math.max(0,routes.indexOf(location.hash.slice(1)))
const nav=document.querySelector('nav')
let filter=-1
function go(i){filter=-1;location.hash=routes[i];render();scrollTo(0,0)}
function avatar(d){return d.photo?'<img class="avatar" src="'+esc(d.photo||"photos/ngoo_01.jpg")+'" alt="">':'<span class="avatar" style="background:'+['#ffdbd1','#ffe7c4','#d5e2ff'][d.name.length%3]+'">'+esc(d.name.split(/\s+/).slice(-2).map(x=>x[0]).join('').toUpperCase())+'</span>'}
function member(i,rank=''){let d=data[1][i];return `<button class="card person" onclick="showItem(1,${i})">${rank}${avatar(d)}<span class="info"><strong>${esc(d.name)}</strong><small>${rank?d.count+' buổi':esc(d.sub)}</small></span></button>`}
function card(d,i){return `<button class="card" onclick="showItem(0,${i})"><img class="cover" src="${esc(d.photo||"photos/ngoo_01.jpg")}" alt=""><span class="chip">${categories[d.cat]}</span><span class="info"><small>${date(d.sub)} &nbsp; · &nbsp; ${d.tags.length} thành viên</small><strong>${esc(d.name)}</strong></span></button>`}
function head(title,btn=''){return '<div class="row"><h2>'+title+'</h2>'+btn+'</div>'}
function more(p){return '<button onclick="go('+p+')">Xem tất cả &nbsp; →</button>'}
function grid(items){if(!items.length)return '<p>Chưa có hồ sơ được công khai. <button onclick="add(1)">Tạo hồ sơ</button></p>';return '<div class="grid">'+items.join('')+'</div>'}
function gallery(home=false){let items=data[0].map((d,i)=>home||filter===-1||filter===d.cat?card(d,i):'').filter(Boolean);return items.length?grid(home?items.slice(0,3):items):'<p>Chưa có kỷ niệm trong mục này. Hãy thêm ảnh đầu tiên nhé!</p>'}
function render(){toggleMenu(false)
let p=page()
login.textContent=session.admin?'Quản trị ('+session.items.filter(d=>d.state==='pending').length+')':session.signed?'Tài khoản':'Đăng nhập'
nav.innerHTML=[0,2,1,3,4,5].map(i=>'<button class="'+(i===p?'active':'')+'" onclick="go('+i+')" >'+tabs[i]+'</button>').join('')
let html=''
if(!p)html=homePage()
if(p===1)html=head(tabs[p],'<button onclick="add(1)">Hồ sơ của tôi</button>')+grid(data[1].map((d,i)=>member(i)))
if(p===2)html=head(tabs[p],'<button onclick="add(0)">＋ Kỷ niệm</button>')+'<div class="filters">'+['Tất cả',...categories].map((t,i)=>`<button class="${filter===i-1?'active':''}" onclick="filter=${i-1};render()">${t}</button>`).join('')+'</div>'+gallery()
if(p===3)html=head(tabs[p])+grid(['Thứ Hai','Thứ Tư','Thứ Sáu'].map(t=>`<article class="card info"><h2>${t}</h2><p>17:30 – 19:30</p>Sân Thắng Lợi · Thủ Dầu Một</article>`))+head('Hoạt động của nhóm',more(2))+gallery(true)
if(p===4)html=head('Bảng vàng chuyên cần')+'<p>Số buổi tham gia tích lũy</p>'+grid(data[1].map((d,i)=>i).sort((a,b)=>data[1][b].count-data[1][a].count).map((i,j)=>member(i,'#'+(j+1))))
if(p===5)html=head(tabs[p],'<button onclick="add(0)">＋ Viết kỷ niệm</button>')+data[0].map((d,i)=>`<button class="card story" onclick="showItem(0,${i})"><img src="${esc(d.photo||"photos/ngoo_01.jpg")}" alt=""><span class="info"><small>${date(d.sub)}</small><strong>${esc(d.name)}</strong><p>${esc(d.note)}</p></span></button>`).join('')
app.innerHTML=html+'<footer>NGOO Badminton · Chỉ nội dung đã duyệt được chia sẻ công khai. Ảnh từ <a href="https://ngoobadminton.vercel.app/#event">NGOO Badminton</a>.</footer>'
}
onhashchange=render
function popup(title,body){modal.innerHTML='<div class="row"><h2>'+esc(title)+'</h2><button aria-label="Đóng" onclick="modal.close()">✕</button></div>'+body;if(!modal.open)modal.showModal();modal.scrollTop=0}

const statusNames={pending:'Chờ duyệt',public:'Đã công khai',rejected:'Chưa được duyệt'}
async function api(body){
  const res=await fetch('/api',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'})
  if(!res.headers.get('content-type')?.includes('application/json'))throw Error('Không thể kết nối máy chủ.')
  const result=await res.json()
  if(!res.ok)throw Error(result.error||'Thao tác không thành công.')
  return result
}
async function refresh(){
  session=await api()
  const live=session.items.filter(d=>d.state==='public')
  const people=live.filter(d=>d.kind===1)
  const posts=live.filter(d=>!d.kind).sort((a,b)=>b.sub.localeCompare(a.sub)).map(d=>({...d,tags:d.tags.map(id=>people.findIndex(x=>x.id===id)).filter(i=>i>=0)}))
  data=[[...posts,...archive],people]
  render()
}
function showItem(k,i){
  const d=data[k][i]
  let body=k?avatar(d)+'<p>'+esc(d.sub)+' · '+d.count+' buổi</p>':(d.photo?'<img src="'+esc(d.photo)+'" alt="">':'')+'<p>'+date(d.sub)+' · '+categories[d.cat]+'</p>'
  body+='<p>'+esc(d.note)+'</p>'
  body+=k?'<h3>Kỷ niệm được gắn thẻ</h3>'+(data[0].map((e,j)=>e.tags.includes(i)?`<button onclick="showItem(0,${j})">${esc(e.name)}</button>`:'').join('')||'Chưa có kỷ niệm.'):d.tags.map(j=>`<button onclick="showItem(1,${j})">${esc(data[1][j].name)}</button>`).join('')
  if(d.id&&(session.admin||d.mine))body+=`<p><button class="primary" onclick="review('${d.id}')">Quản lý</button></p>`
  popup(d.name,body)
}
const find=id=>session.items.find(d=>d.id===id)
function signIn(message=''){
  if(!session.signed)return popup('Đăng nhập','<p>Đăng nhập để tạo hồ sơ và gửi kỷ niệm cho nhóm. Email đăng nhập không hiển thị trên trang.</p><a target="_top" href="/signin-with-chatgpt?return_to=/">Đăng nhập bằng ChatGPT</a>')
  const list=session.items.filter(d=>session.admin||d.mine)
  const own=list.find(d=>d.mine&&d.kind)
  const section=state=>list.filter(d=>d.state===state).map(d=>`<button class="entry" onclick="review('${d.id}')"><span>${d.kind?'Hồ sơ':'Kỷ niệm'} · ${esc(d.name)}</span><small>${statusNames[state]}</small></button>`).join('')
  popup(session.admin?'Quản trị NGOO':'Tài khoản của tôi',`<p role="status">${esc(typeof message==='string'?message:'')}</p>
    <button class="primary" onclick="add(1)">${own?'Sửa':'Tạo'} hồ sơ của tôi</button><button onclick="add(0)">＋ Kỷ niệm</button>
    <h3>Chờ duyệt</h3>${section('pending')||'Không có nội dung chờ duyệt.'}
    <h3>${session.admin?'Quản lý nội dung':'Nội dung của tôi'}</h3>${section('rejected')+section('public')||'Chưa có nội dung.'}
    <p><button onclick="reloadAccount()">Làm mới</button><a target="_top" href="/signout-with-chatgpt?return_to=/">Đăng xuất</a></p>`)
}
async function reloadAccount(){try{await refresh();signIn()}catch(e){alert(e.message)}}
function review(id){
  const d=find(id)
  popup(d.name,`<p>${statusNames[d.state]} · ${d.kind?'Hồ sơ':categories[d.cat]}</p>
  ${d.photo?'<img src="'+esc(d.photo)+'" alt="">':''}
  <p>${d.kind?esc(d.sub)+' · '+d.count+' buổi':date(d.sub)}</p><p>${esc(d.note)}</p>
  <p>${(d.tags||[]).map(x=>esc(find(x)?.name||'')).join(' · ')}</p>
  ${session.admin?(d.state!=='public'?`<button class="primary" onclick="act('${id}','public')">Duyệt công khai</button>`:'')+(d.state!=='rejected'?`<button onclick="act('${id}','rejected')">${d.state==='public'?'Ẩn bài':'Từ chối'}</button>`:''):''}
  <button onclick="add(${d.kind},'${id}')">Chỉnh sửa</button><button onclick="act('${id}','delete')">Xóa</button>
  <p><button onclick="signIn()">Quay lại</button></p>`)
}
async function act(id,action){
  if(action==='delete'&&!confirm('Xóa vĩnh viễn nội dung này và ảnh đính kèm?'))return
  try{await api({id,action,revision:find(id).revision});await refresh();signIn('Đã cập nhật.')}catch(e){alert(e.message)}
}
function add(kind,id){
  if(!session.signed)return signIn()
  const d=(id?find(id):kind?session.items.find(x=>x.mine&&x.kind):null)||{}
  const today=new Date(Date.now()+7*3600000).toISOString().slice(0,10)
  popup(kind?'Hồ sơ thành viên':'Kỷ niệm của nhóm',`<form>
  <label>${kind?'Tên hiển thị':'Tiêu đề'}<input required name="name" maxlength="70" value="${esc(d.name||'')}"></label>
  <label>${kind?'Sở trường hoặc vị trí chơi':'Ngày diễn ra'}<input required name="sub" maxlength="80" type="${kind?'text':'date'}" value="${esc(d.sub||(kind?'':today))}"></label>
  <label>${kind?'Giới thiệu':'Câu chuyện'}<textarea name="note" rows="3" maxlength="2500">${esc(d.note||'')}</textarea></label>
  ${kind?(session.admin?`<label>Số buổi tham gia<input name="count" type="number" min="0" max="99999" value="${d.count||0}"></label>`:''):`
  <label>Chủ đề<select name="cat">${categories.map((c,i)=>`<option value="${i}" ${i===(d.cat??filter)?'selected':''}>${c}</option>`).join('')}</select></label>
  <details><summary>Gắn thẻ thành viên</summary>${data[1].map(p=>`<label><input type="checkbox" name="tags" value="${p.id}" ${d.tags?.includes(p.id)?'checked':''}>${esc(p.name)}</label>`).join('')||'Chưa có thành viên được duyệt.'}</details>`}
  <label>${d.photo?'Thay ảnh (để trống để giữ ảnh cũ)':'Ảnh'}<input type="file" name="image" accept="image/jpeg,image/png,image/webp"></label>
  <p>${session.admin?'Lưu sẽ công khai ngay.':'Nội dung gửi sẽ được duyệt trước khi công khai. Khi sửa, bản cũ sẽ tạm ẩn.'} Chỉ đăng ảnh khi người trong ảnh đồng ý.</p>
  <button class="primary">${session.admin?'Lưu và công khai':'Gửi duyệt'}</button><p role="alert"></p></form>`)
  modal.querySelector('form').onsubmit=async e=>{
    e.preventDefault()
    const form=e.target,values=new FormData(form),button=form.querySelector('button')
    button.disabled=true
    try{
      const file=values.get('image')
      const payload={action:'save',kind,id:d.id,revision:d.revision,name:values.get('name'),sub:values.get('sub'),note:values.get('note'),cat:+values.get('cat'),count:+values.get('count'),tags:values.getAll('tags')}
      if(file.size){
        if(file.size>20000000)throw Error('Vui lòng chọn ảnh dưới 20 MB.')
        const image=await createImageBitmap(file),canvas=document.createElement('canvas')
        const scale=Math.min(1,(kind?640:1600)/Math.max(image.width,image.height))
        canvas.width=image.width*scale;canvas.height=image.height*scale
        canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
        image.close()
        payload.upload=canvas.toDataURL('image/jpeg',.8).split(',')[1]
      }
      const result=await api(payload)
      await refresh()
      signIn(result.state==='public'?'Đã công khai.':'Đã gửi. Bạn có thể kiểm tra trạng thái tại đây.')
    }catch(error){form.querySelector('[role=alert]').textContent=error.message;button.disabled=false}
  }
}
refresh().catch(()=>{app.innerHTML='<p>Không tải được dữ liệu nhóm. <button onclick="location.reload()">Thử lại</button></p>'})
