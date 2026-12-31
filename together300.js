// Public pages only. Carry campus stop IDs, never local account or invite data.
(() => {
 const cloud = 'https://qingli-together.proudherb8.chatgpt.site/'
 const get = id => document.getElementById(id)
 const valid = id => /^p\d{1,2}$/.test(id || '')
 const query = new URLSearchParams(location.search)
 function link() {
  const start = get('source')?.value || query.get('from') || window.campusLocation?.() || query.get('place')
  const end = get('target')?.value || query.get('to')
  const from = valid(start) ? start : 'p29'
  const to = valid(end) && end !== from ? end : from === 'p22' ? 'p29' : 'p22'
  return cloud + '?' + new URLSearchParams({from, to})
 }
 const trip = get('cloudTrip')
 if (trip) {
  const update = () => {
   const same = get('source').value === get('target').value
   trip.hidden = same
   trip.style.display = same ? 'none' : ''
   trip.href = link()
  }
  new MutationObserver(update).observe(get('walk151'), {attributes:true, attributeFilter:['href']})
  document.addEventListener('change', update)
  trip.addEventListener('click', update)
  update()
  return
 }
 function connect() {
  const intro = get('hikeIntro'), badge = get('liveBadge')
  if (intro && !get('cloudRoom')) {
   const a = document.createElement('a')
   a.id = 'cloudRoom'
   a.textContent = '外部文字房间 · 最多 24 人 · 不同步位置 ↗'
   a.style.cssText = 'display:block;padding:12px 0;text-align:center;color:inherit;text-decoration:underline;text-underline-offset:4px'
   a.href = link()
   a.target = '_blank'
   a.rel = 'noopener noreferrer'
   a.onclick = () => { a.href = link() }
   intro.prepend(a)
  }
  if (badge && !badge.dataset.together) {
   badge.dataset.together = '1'
   const label = () => {
    if (badge.textContent.includes('未开放')) badge.textContent = '外部文字房间'
   }
   label()
   new MutationObserver(label).observe(badge, {childList:true})
   badge.addEventListener('click', e => {
    e.preventDefault()
    e.stopImmediatePropagation()
    window.open(link(), '_blank', 'noopener,noreferrer')
   }, true)
  }
  if (badge && intro) observer.disconnect()
 }
 const observer = new MutationObserver(connect)
 observer.observe(document.body, {childList:true, subtree:true})
 connect()
})()
