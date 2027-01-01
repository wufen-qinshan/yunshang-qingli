import { useEffect, useRef, useState } from 'react'
// @ts-expect-error Reuse the original chapter names, start places and lighting.
import { stories, link } from '../../story.js'
import './games.css'

type Game = { id: string; name: string; note: string; url: string }
const chapters: Game[] = stories.map((story: { name: string; area: string }, i: number) => ({
  id: 'story-' + (i + 1),
  name: story.name,
  note: story.area,
  url: link(i).replace('explore.html', '/scene.html'),
}))
const games: Game[] = [
  { id: 'drive', name: '自由驾驶', note: '高原环线', url: '/scene.html?drive=1&time=sunset' },
  { id: 'shuttle', name: '校园接驳', note: '沿线停靠，接送乘客', url: '/scene.html?drive=1&line=1' },
  { id: 'mail', name: '星野邮差', note: '骑车穿过校园，送出五封信', url: '/scene.html?game=1' },
  {
    id: 'night',
    name: '雨夜驾驶',
    note: '开灯驶入雨中的校园',
    url: '/scene.html?drive=1&weather=rain&time=night',
  },
  { id: 'walk', name: '自由探索', note: '步行、单车、电动车与进楼', url: '/scene.html?place=p29' },
]
const quests: Game[] = [
  { id: 'gate', name: '中轴寻踪', note: '正南门到智慧学术中心', url: '/scene.html?place=p29&quest106=gate' },
  {
    id: 'courtyard',
    name: '书院寻迹',
    note: '寻找三处生活区入口',
    url: '/scene.html?place=p02&quest106=courtyard',
  },
  {
    id: 'lunch',
    name: '北区校园线',
    note: '沿北区步道寻找四个地点',
    url: '/scene.html?place=p08&quest106=lunch',
  },
  {
    id: 'parking',
    name: '平稳停车课',
    note: '南环大道定点停车',
    url: '/scene.html?drive=1&quest106=parking',
  },
]
const all = [...games, ...chapters, ...quests]
export const initialPlay = new URLSearchParams(location.search).get('play')
export const initialGame = all.find((g) => g.id === initialPlay)
export function gameFor(search: string) {
  const p = new URLSearchParams(search)
  if (p.has('quest106')) return quests.find((q) => q.id === p.get('quest106'))
  if (p.get('drive') === '1') {
    const id = p.get('line') === '1' ? 'shuttle' : p.get('weather') === 'rain' ? 'night' : 'drive'
    return games.find((g) => g.id === id)
  }
  if (p.get('game') === '1') return games.find((g) => g.id === 'mail')
  if (p.has('wind')) return chapters[Number(p.get('wind'))]
}

type Props = { close: () => void; launch: (game: Game) => void }
export function Games({ close, launch }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [category, setCategory] = useState('自由玩')
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])
  const list = category === '自由玩' ? games.slice(1) : category === '高原来信' ? chapters : quests
  return (
    <dialog
      ref={dialog}
      className="games"
      aria-labelledby="games-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div>
        <div className="game-title">
          <h2 id="games-title">校园游戏</h2>
          <button aria-label="关闭游戏大厅" onClick={close}>
            ×
          </button>
        </div>
        <button className="drive-cover" onClick={() => launch(games[0])}>
          <small>高原环线　/　2.26 km</small>
          <strong>自由驾驶</strong>
          <span>上车出发　→</span>
        </button>
        <nav aria-label="游戏分类">
          {['自由玩', '高原来信', '探索任务'].map((t) => (
            <button key={t} aria-pressed={category === t} onClick={() => setCategory(t)}>
              {t}
            </button>
          ))}
        </nav>
        <div className="game-list">
          {list.map((g) => (
            <button key={g.id} onClick={() => launch(g)}>
              {g.name}
              <small>{g.note}</small>
            </button>
          ))}
        </div>
        <p>
          驾驶时用方向键或 WASD，F 上下车，Q 换视角。手机用屏幕箭头。点暂停可换车、换装、进楼或调整追捕设置。
        </p>
      </div>
    </dialog>
  )
}

export function Explore({ visit }: { visit: (url: string) => void }) {
  return (
    <section className="explore">
      <h2>探索校园</h2>
      <p className="muted">在当前校园中切换场景</p>
      {[
        ['角色衣橱', '/scene.html?place=p29&tool=closet'],
        ['建筑与室内', '/scene.html?place=p29&tool=directory'],
        ['校园助手', '/scene.html?place=p29&assistant=1'],
        ['三维飞越', '/map.html?flight=1'],
        ['雨中青理', '/scene.html?place=p02&hour=7&weather=rain&time=dawn'],
        ['星轨幻想夜', '/scene.html?place=p33&art=1&time=night'],
      ].map(([name, url]) => (
        <button key={name} onClick={() => visit(url)}>
          {name}
          <span>→</span>
        </button>
      ))}
      <h3>原版校园</h3>
      <p className="muted">单独打开，保留当前漫游和房间。足迹保存在本机。</p>
      {[
        ['原版首页与实景夜色', '/visit.html'],
        ['校园短片 · 光迹', '/visit.html?film=0'],
        ['实景寻访', '/visit.html?compare=p29'],
        ['校园足迹', '/passport151.html'],
        ['四站实景路线', '/trail170.html'],
        ['校园 GIS 工作台', '/gis76.html'],
      ].map(([name, url]) => (
        <a key={name} href={url} target="_blank" rel="noopener">
          {name}
          <span>↗</span>
        </a>
      ))}
    </section>
  )
}
