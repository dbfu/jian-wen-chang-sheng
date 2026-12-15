// Keep complete grid rows together, even when descriptions wrap to different heights.
export function pageBounds(items,height){
  const bounds=[0]
  let start=items[0].offsetTop
  for(let i=0;i<items.length;){
    const row=i,top=items[i].offsetTop
    let rowHeight=0
    while(i<items.length&&items[i].offsetTop===top){
      rowHeight=Math.max(rowHeight,items[i].offsetHeight)
      i++
    }
    if(top>start&&top+rowHeight-start>height){
      bounds.push(row)
      start=top
    }
  }
  bounds.push(items.length)
  return bounds
}

export function paginatePanel(panel){
  const list=panel.querySelector('.training')
  if(!list?.childElementCount)return
  const items=[...list.children]
  const nav=document.createElement('nav')
  nav.className='page-controls'
  nav.setAttribute('aria-label','翻页')
  nav.innerHTML='<button aria-label="上一页">‹ 上一页</button><span aria-live="polite"></span><button aria-label="下一页">下一页 ›</button>'
  panel.append(nav)
  const [prev,label,next]=nav.children
  prev.disabled=next.disabled=true
  let pages=[],index=0
  function show(page){
    index=page
    items.forEach((item,i)=>item.hidden=i<pages[page]||i>=pages[page+1])
    label.textContent=(page+1)+' / '+(pages.length-1)
    const focused=document.activeElement
    prev.disabled=page===0
    next.disabled=page===pages.length-2
    if(focused===prev&&prev.disabled)next.focus({preventScroll:true})
    if(focused===next&&next.disabled)prev.focus({preventScroll:true})
  }
  prev.onclick=()=>show(index-1)
  next.onclick=()=>show(index+1)
  function layout(){
    const anchor=pages[index]||0
    items.forEach(item=>item.hidden=false)
    if(getComputedStyle(nav).display==='none')return
    pages=pageBounds(items,list.clientHeight)
    show(pages.findLastIndex(i=>i<=anchor))
  }
  const observer=new ResizeObserver(layout)
  // The list itself changes height when rotation restores continuous reading.
  observer.observe(panel.parentElement)
  return observer
}
