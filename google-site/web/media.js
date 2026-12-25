const mediaURLs = new Set()
function clearMedia() {
  for (const url of mediaURLs) URL.revokeObjectURL(url)
  mediaURLs.clear()
}
modal.addEventListener('close', () => { if (!modal.open) clearMedia() })
function mediaItem(file) {
  const video = file.type.startsWith('video/')
  const el = document.createElement(video ? 'video' : 'img')
  if (video) { el.controls = true; el.playsInline = true; el.preload = 'metadata' }
  el.src = URL.createObjectURL(file)
  mediaURLs.add(el.src)
  return el
}
async function displayMedia(d) {
  if (!d.parts) return
  const box = modal.querySelector('.attachments')
  if (!box) return
  try {
    const files = await loadMedia(d)
    if (box.isConnected) box.replaceChildren(...files.map(mediaItem))
  } catch { box.textContent = 'Không tải được tệp. Hãy mở lại bài viết.' }
}
function attachmentHTML(d) {
  return d.parts ? '<div class="attachments">Đang tải ảnh và video…</div>' : d.photo ? '<img src="' + esc(d.photo) + '" alt="">' : ''
}
async function resizePhoto(file, max) {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, max / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('Không nén được ảnh.')), 'image/jpeg', .8))
}
async function coverImage(files) {
  const first = files.find(f => f.type === 'image/jpeg')
  if (!first) return ''
  const thumb = await resizePhoto(first, 640)
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(thumb)
  })
}
function setupPicker(d) {
  const form = modal.querySelector('form'), picker = form.elements.filesInput
  const list = form.querySelector('.thumbs'), note = form.querySelector('.usage'), error = form.querySelector('[role=alert]')
  const submit = form.querySelector('.primary')
  const files = []
  const total = () => files.reduce((n, f) => n + f.size, 0)
  function draw() {
    for (const el of list.querySelectorAll('img,video')) { URL.revokeObjectURL(el.src); mediaURLs.delete(el.src) }
    note.textContent = files.length + '/10 tệp · ' + (total() / 1e6).toFixed(2) + ' / 6 MB sau khi nén ảnh'
    list.replaceChildren(...files.map((file, i) => {
      const tile = document.createElement('div'), remove = document.createElement('button')
      remove.type = 'button'
      remove.textContent = '×'
      remove.setAttribute('aria-label', 'Bỏ tệp ' + (i + 1))
      remove.onclick = () => { files.splice(i, 1); error.textContent = ''; draw() }
      tile.append(mediaItem(file), remove)
      return tile
    }))
  }
  function busy(value) { picker.disabled = submit.disabled = value; list.inert = value }
  picker.onchange = async () => {
    const selected = Array.from(picker.files)
    picker.value = ''
    busy(true)
    note.textContent = 'Đang xử lý tệp…'
    const skipped = []
    for (const file of selected) {
      try {
        if (files.length >= 10) throw Error('tối đa 10 tệp')
        let item = file
        if (['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
          if (file.size > 20000000) throw Error('ảnh vượt 20 MB')
          item = await resizePhoto(file, 1600)
        } else if (!['video/mp4', 'video/webm', 'video/quicktime'].includes(file.type)) throw Error('định dạng chưa hỗ trợ')
        if (!item.size || total() + item.size > 6000000) throw Error('tệp trống hoặc vượt tổng 6 MB')
        files.push(item)
      } catch (e) { skipped.push(file.name + ' — ' + e.message) }
    }
    if (!form.isConnected) return
    error.textContent = skipped.length ? 'Chưa thêm: ' + skipped.join(', ') : ''
    draw()
    busy(false)
  }
  busy(true)
    ; (async () => {
      try {
        if (d.parts) files.push(...await loadMedia(d))
        else if (d.photo) files.push(await (await fetch(d.photo)).blob())
        if (!form.isConnected) return
        draw()
        busy(false)
      } catch { error.textContent = 'Không tải được tệp cũ. Hãy mở lại để chỉnh sửa.' }
    })()
  return files
}
