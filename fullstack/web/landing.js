// Legacy menus, bandwidth preferences and the photo gallery set their links
// at different times. Keep the React shell around both kinds of 3D views.
function connect(anchor) {
  if (!(anchor instanceof HTMLAnchorElement) || !anchor.href || anchor.origin !== location.origin) return
  const map = anchor.pathname === '/map.html'
  if (!map && anchor.pathname !== '/explore.html') return
  const target = new URL(anchor.href)
  target.pathname = '/campus.html'
  if (map) target.searchParams.set('view', 'map')
  anchor.href = target.href
}
function scan(node) {
  if (!(node instanceof Element)) return
  if (node instanceof HTMLAnchorElement) connect(node)
  else node.querySelectorAll('a[href]').forEach(connect)
}
scan(document.body)
new MutationObserver((records) => {
  for (const record of records) {
    if (record.type === 'attributes') connect(record.target)
    else record.addedNodes.forEach(scan)
  }
}).observe(document.body, { subtree: true, childList: true, attributeFilter: ['href'] })

// Use the selected landmark as the destination of the account-enabled route.
document.getElementById('route300').addEventListener(
  'click',
  (event) => {
    const id = document.getElementById('showcase').dataset.station
    if (!id) return
    event.stopImmediatePropagation()
    location.assign('/campus.html?panel=route&from=p29&to=' + (id === 'p29' ? 'p22' : id))
  },
  true,
)
