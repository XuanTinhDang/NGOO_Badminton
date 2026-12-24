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
const people=['Minh Anh','Hoàng Nam','Thu Hà','Quốc Bảo','Thanh Vy','Tuấn Kiệt'].map((name,i)=>({name,sub:['Đánh đôi • Thuận tay phải','Đánh đơn • Thuận tay trái','Bắt lưới • Thuận tay phải'][i%3],note:['“Một trận nữa rồi về!”','“Còn cầu là còn đánh.”','“Cứ để mình lo trên lưới!”'][i%3],count:[18,16,15,13,11,10][i]}))
const events=[
['Sinh nhật cùng nhà NGOO','ngoo_02',1,'20','Một chiếc bánh mang màu sắc riêng của cả nhóm. Cảm ơn mọi người đã cùng nhau chuẩn bị!'],
['Hết giờ cầu, tới giờ săn sói','ngoo_masoi',2,'16','Vừa rời sân, cả nhóm lại ngồi chung một bàn. Lần này ai cũng khẳng định mình là dân làng.'],
['Một bữa tối đông đủ','ngoo_nhau',3,'11','Có người đến muộn, có người phải về sớm. May mà vẫn kịp chụp chung một tấm.'],
['Cùng nhau ra sân','ngoo_01',0,'09','Màu áo quen thuộc của cả nhóm trên sân Thắng Lợi.'],
['Những chiếc áo đỏ','hero',3,'04','Một buổi gặp mặt với cả đội sau giờ tập.']
].map(([name,img,cat,day,note],i)=>({name,photo:'photos/'+img+'.jpg',cat,sub:'2026-12-'+day,note,tags:[i,i+1,(i+3)%6]}))
const key='ngoo-demo-v2',data=JSON.parse(localStorage.getItem(key)||'null')||[events,people]
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const date=d=>d.split('-').reverse().join('/')
const page=()=>Math.max(0,routes.indexOf(location.hash.slice(1)))
const nav=document.querySelector('nav')
let filter=-1
function go(i){filter=-1;location.hash=routes[i];render();scrollTo(0,0)}
function avatar(d){return d.photo?'<img class="avatar" src="'+esc(d.photo)+'" alt="">':'<span class="avatar" style="background:'+['#ffdbd1','#ffe7c4','#d5e2ff'][d.name.length%3]+'">'+esc(d.name.split(/\s+/).slice(-2).map(x=>x[0]).join('').toUpperCase())+'</span>'}
function member(i,rank=''){let d=data[1][i];return `<button class="card person" onclick="showItem(1,${i})">${rank}${avatar(d)}<span class="info"><strong>${esc(d.name)}</strong><small>${rank?d.count+' buổi':esc(d.sub)}</small></span></button>`}
function card(d,i){return `<button class="card" onclick="showItem(0,${i})"><img class="cover" src="${esc(d.photo)}" alt=""><span class="chip">${categories[d.cat]}</span><span class="info"><small>${date(d.sub)} &nbsp; · &nbsp; ${d.tags.length} thành viên</small><strong>${esc(d.name)}</strong></span></button>`}
function head(title,btn=''){return '<div class="row"><h2>'+title+'</h2>'+btn+'</div>'}
function more(p){return '<button onclick="go('+p+')">Xem tất cả &nbsp; →</button>'}
function grid(items){return '<div class="grid">'+items.join('')+'</div>'}
function gallery(home=false){let items=data[0].map((d,i)=>home||filter===-1||filter===d.cat?card(d,i):'').filter(Boolean);return items.length?grid(home?items.slice(0,3):items):'<p>Chưa có kỷ niệm trong mục này. Hãy thêm ảnh đầu tiên nhé!</p>'}
function render(){toggleMenu(false)
let p=page(),id=sessionStorage.getItem('ngooProfile')
login.textContent=id!==null&&data[1][id]?data[1][id].name:'Hồ sơ mẫu'
nav.innerHTML=[0,2,1,3,4,5].map(i=>'<button class="'+(i===p?'active':'')+'" onclick="go('+i+')" >'+tabs[i]+'</button>').join('')
let html=''
if(!p)html=homePage()
if(p===1)html=head(tabs[p],'<button onclick="add(1)">＋ Thành viên</button>')+grid(data[1].map((d,i)=>member(i)))
if(p===2)html=head(tabs[p],'<button onclick="add(0)">＋ Kỷ niệm</button>')+'<div class="filters">'+['Tất cả',...categories].map((t,i)=>`<button class="${filter===i-1?'active':''}" onclick="filter=${i-1};render()">${t}</button>`).join('')+'</div>'+gallery()
if(p===3)html=head(tabs[p])+grid(['Thứ Hai','Thứ Tư','Thứ Sáu'].map(t=>`<article class="card info"><h2>${t}</h2><p>17:30 – 19:30</p>Sân Thắng Lợi · Thủ Dầu Một</article>`))+head('Hoạt động của nhóm',more(2))+gallery(true)
if(p===4)html=head('Bảng vàng chuyên cần')+'<p>Số buổi tham gia tích lũy · Dữ liệu minh họa</p>'+grid(data[1].map((d,i)=>i).sort((a,b)=>data[1][b].count-data[1][a].count).map((i,j)=>member(i,'#'+(j+1))))
if(p===5)html=head(tabs[p],'<button onclick="add(0)">＋ Viết kỷ niệm</button>')+data[0].map((d,i)=>`<button class="card story" onclick="showItem(0,${i})"><img src="${esc(d.photo)}" alt=""><span class="info"><small>${date(d.sub)}</small><strong>${esc(d.name)}</strong><p>${esc(d.note)}</p></span></button>`).join('')
app.innerHTML=html+'<footer>Demo • Hồ sơ, ngày đăng và thẻ thành viên là dữ liệu mẫu. Nội dung bạn thêm lưu trên trình duyệt này. Ảnh từ <a href="https://ngoobadminton.vercel.app/#event">NGOO Badminton</a>.</footer>'
}
onhashchange=render;render()
function popup(title,body){modal.innerHTML='<div class="row"><h2>'+esc(title)+'</h2><button aria-label="Đóng" onclick="modal.close()">✕</button></div>'+body;if(!modal.open)modal.showModal();modal.scrollTop=0}
function signIn(){popup('Chọn hồ sơ demo','<p>Chế độ trải nghiệm trên máy này, chưa xác thực tài khoản.</p>'+data[1].map((d,i)=>`<button onclick="sessionStorage.setItem('ngooProfile',${i});render();showItem(1,${i})">${esc(d.name)}</button>`).join('')+'<button onclick="sessionStorage.removeItem(\'ngooProfile\');modal.close();render()">Đăng xuất</button>')}
function showItem(k,i){
let d=data[k][i]
popup(d.name,k?avatar(d)+'<p>'+esc(d.sub)+' · '+d.count+' buổi</p><p>'+esc(d.note)+'</p><h3>Kỷ niệm được gắn thẻ</h3>'+(data[0].map((e,j)=>e.tags.includes(i)?`<button onclick="showItem(0,${j})">${esc(e.name)} ↗</button>`:'').join('')||'Chưa có kỷ niệm.'):`<img src="${esc(d.photo)}" alt=""><p>${date(d.sub)} · ${categories[d.cat]}</p><p>${esc(d.note)}</p>`+d.tags.map(j=>`<button class="active" onclick="showItem(1,${j})">${esc(data[1][j].name)}</button>`).join(' '))}
function add(k=page()===2?1:0){let now=new Date();now.setMinutes(now.getMinutes()-now.getTimezoneOffset())
popup('Thêm mới',`<p>Chỉ lưu trên trình duyệt này. Người khác sẽ không thấy nội dung bạn thêm.</p><form><label>Loại nội dung<select onchange="add(+this.value)"><option value="0">Kỷ niệm</option><option value="1" ${k?'selected':''}>Thành viên</option></select></label><label>${k?'Tên người chơi':'Tên kỷ niệm'}<input name="titleText" maxlength="70" required pattern=".*\\S.*"></label><label>${k?'Sở trường hoặc vị trí chơi':'Ngày diễn ra'}<input name="sub" required ${k?'maxlength="80"':'type="date" value="'+now.toISOString().slice(0,10)+'"'}></label><label>${k?'Giới thiệu':'Câu chuyện'}<textarea name="note" rows="3"></textarea></label>${k?'':'<label>Chủ đề<select name="cat">'+categories.map((t,i)=>'<option value="'+i+'" '+(filter===i?'selected':'')+'>'+t+'</option>').join('')+'</select></label><details><summary>Gắn thẻ thành viên</summary>'+data[1].map((d,i)=>'<label><input type="checkbox" name="tags" value="'+i+'" '+(sessionStorage.getItem("ngooProfile")===String(i)?"checked":"")+'>'+esc(d.name)+'</label>').join('')+'</details>'}<label>Ảnh (tùy chọn)<input type="file" accept="image/*" name="photo"></label><button class="primary">Lưu ${k?'thành viên':'kỷ niệm'}</button><p role="alert"></p></form>`)
modal.querySelector('form').onsubmit=async e=>{e.preventDefault();let f=e.target,v=new FormData(f),file=v.get('photo'),photo='';f.querySelector('button').disabled=true
try{if(file.size){let b=await createImageBitmap(file),c=document.createElement('canvas'),r=Math.min(1,1100/Math.max(b.width,b.height));c.width=b.width*r;c.height=b.height*r;c.getContext('2d').drawImage(b,0,0,c.width,c.height);photo=c.toDataURL('image/jpeg',.8)}
let next=data.map(a=>a.slice());next[k][k?"push":"unshift"]({name:v.get('titleText').trim(),sub:v.get('sub'),note:v.get('note'),count:0,cat:+v.get("cat"),tags:v.getAll("tags").map(Number),photo:photo||(k?"":"photos/ngoo_01.jpg")});if(!k)next[k].sort((a,b)=>b.sub.localeCompare(a.sub));localStorage.setItem(key,JSON.stringify(next));data[k]=next[k];modal.close();go(k?1:2)}catch(err){f.querySelector('p').textContent='Không lưu được. Hãy kiểm tra dung lượng trình duyệt hoặc thử ảnh khác.';f.querySelector('button').disabled=false}}}



