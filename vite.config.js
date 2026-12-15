import { defineConfig } from 'vite'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { parse } from 'node:path'
import { fileURLToPath } from 'node:url'

// Only the small loading previews and glyph subsets travel with the document.
function criticalCss(){
  const source=new URL('./src/critical.css',import.meta.url)
  return readFileSync(source,'utf8').replace(/url\((\.\/loading\/[\w-]+\.(webp|woff))\)/g,(_,file,ext)=>{
    const mime=ext==='webp'?'image/webp':'font/woff'
    return 'url(data:'+mime+';base64,'+readFileSync(new URL(file,source),'base64')+')'
  })
}

// Recompute on each HTML request in dev, and once when building the static site.
function assetList(html){
  if(html.includes('id="asset-list"'))return
  const root=fileURLToPath(new URL('./public/',import.meta.url))
  const files=Object.create(null)
  for(const file of readdirSync(root,{recursive:true})){
    if(!/\.(webp|svg|woff)$/.test(file))continue
    const {name}=parse(file)
    if(files[name])throw new Error('重复的素材名称 '+name)
    const hash=createHash('sha256').update(readFileSync(root+file)).digest('hex').slice(0,16)
    files[name]='./'+file.replaceAll('\\','/')+'?v='+hash
  }
  // The game fetches the full title once. WebKit can download a preload twice.
  return [
    {tag:'style',injectTo:'head',attrs:{id:'critical-css'},children:criticalCss()},
    {tag:'script',injectTo:'head',attrs:{id:'asset-list',type:'application/json'},children:JSON.stringify(files)}
  ]
}

export default defineConfig({
  base: './',
  plugins: [{ name:'game-assets', transformIndexHtml:assetList }],
  server: { host: true },
  preview: { host: true }
})
