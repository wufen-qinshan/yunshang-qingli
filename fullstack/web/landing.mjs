// Compose the local entrance from the same HTML and animation as the paper site.
// The public visit.html and its local-only navigation stay untouched.
export function landing(template) {
  function replace(before, after) {
    if (!template.includes(before)) throw new Error('Campus landing template changed: ' + before)
    template = template.replace(before, after)
  }
  replace(
    '<head>',
    `<head><script>
    if(new URLSearchParams(location.search).has('play')){
      location.replace('/campus.html'+location.search+location.hash)
    }
  </script>`,
  )
  replace(
    '</head>',
    `<link rel="stylesheet" href="/landing.css">
    <script defer src="/landing.js"></script></head>`,
  )
  replace('云上青理 · V300 · 青海理工学院', '云上青理 · 青海理工学院')
  replace('<button data-tab="1">校园导航</button>', '<a href="/campus.html?panel=route">校园导航</a>')
  replace(
    '</nav>',
    `<a href="/campus.html?panel=room">同行</a></nav>
    <div class="campus-links">
      <a class="campus-account" href="/campus.html?panel=account">账号</a>
      <a class="campus-games" href="/campus.html?play=lobby">
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
          <path d="M9 6h6q5-1 6 5l1 6q-1 5-5 1l-2-2H9l-2 2q-4 4-5-1l1-6q1-6 6-5Z"/>
          <path d="M6 11h4m-2-2v4m7-1h.2m2-2h.2"/>
        </svg>游戏
      </a>
    </div>`,
  )
  replace(
    '<div class="quick"><button data-tab="1">校园导航</button><button data-tab="2">校园助手</button></div>',
    `<div class="quick">
       <a href="/campus.html?panel=route">校园导航</a><button data-tab="2">校园助手</button>
       <a href="/campus.html?panel=room">同行房间</a><a href="/campus.html?panel=explore">漫游工具</a>
     </div>`,
  )
  replace(
    '<summary>我的校园</summary>',
    `<summary>我的校园</summary>
    <a href="/campus.html?panel=account">我的账号 <small>登录与收藏路线</small></a>
    <button data-tab="1">访客导航 <small>本机收藏与路线规划</small></button>`,
  )
  return template
}
