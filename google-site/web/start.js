const loginButton = document.getElementById('login')
function offline(message) {
  loginButton.disabled = true
  document.querySelector('main').textContent = message
}
loginButton.disabled = true
if (location.protocol === 'file:') {
  offline('Đăng nhập Google cần trang web đã kết nối Firebase. Mở tệp HTML trên máy sẽ không đăng nhập được.')
} else {
  render()
  import('./google.js').then(() => { loginButton.disabled = false; document.querySelector('#register').disabled = false }).catch(() => {
    offline('Không thể kết nối Firebase. Hãy kiểm tra địa chỉ trang web và kết nối mạng rồi tải lại.')
  })
}


