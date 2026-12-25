import {readFileSync as read,writeFileSync,mkdirSync,cpSync,readdirSync} from 'node:fs'
for(const dir of ['server','.openai','drizzle']) mkdirSync('dist/'+dir,{recursive:true})
cpSync('.openai/hosting.json','dist/.openai/hosting.json')
cpSync('drizzle','dist/drizzle',{recursive:true})
const assets={}
for(const path of ['index.html','app.js','style.css',...readdirSync('web/photos').filter(n=>n!=='ngoo_bad.jpg').map(n=>'photos/'+n)]){
  assets['/'+path]=read('web/'+path).toString('base64')
}
writeFileSync('dist/server/index.js','const assets='+JSON.stringify(assets)+';\n'+read('webpush.mjs','utf8')+'\n'+read('push.mjs','utf8')+'\n'+read('worker.mjs','utf8'))

