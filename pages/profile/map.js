const { groups, readPortrait, displayName } = require('./portrait')

const dimensions = [
  { key: 'basic', tone: 'blue', icon: '▤', size: 1, summary: p => p.school || p.major },
  { key: 'interest', tone: 'violet', icon: '◎', size: 1.02, summary: p => p.event || p.events?.[0] },
  { key: 'skills', tone: 'mint', icon: '◇', size: 1.06, summary: p => p.skills?.[0] || p.skillNote },
  { key: 'goals', tone: 'peach', icon: '⚑', size: 1.06, label: '目标与协作', summary: p => p.goal || p.goalNote },
  { key: 'time', tone: 'sky', icon: '◷', size: 1.05, summary: p => p.hours },
  { key: 'experience', tone: 'rose', icon: '▱', size: 1.02, summary: p => p.contest || p.study || p.club },
  { key: 'availability', tone: 'lime', icon: '＋', size: 1, added: true, summary: p => p.teamStatus || p.teamSize || p.teamNote },
  { key: 'portfolio', tone: 'iris', icon: '✦', size: 1, added: true, summary: p => p.workTitle || p.workNote || (p.workLink ? '已填写作品链接' : '') }
]

function arrangeBubbles(bubbles, activeKey) {
  const activeIndex = bubbles.findIndex(bubble => bubble.key === activeKey)
  const step = 2 * Math.PI / bubbles.length
  return bubbles.map((bubble, index) => {
    const selected = index === activeIndex
    let angle = index * step - Math.PI / 2
    let radius = 1
    let scale = bubble.size
    if (selected) {
      radius = 0.87
      scale = 1.25
    } else if (activeIndex >= 0) {
      const offset = (index - activeIndex + bubbles.length) % bubbles.length
      if (offset === 1) angle += step * 0.13
      if (offset === bubbles.length - 1) angle -= step * 0.13
      scale *= 0.89
    }
    const x = (50 + Math.cos(angle) * 34 * radius).toFixed(2)
    const y = (50 + Math.sin(angle) * 36 * radius).toFixed(2)
    return { ...bubble, selected, position: 'left:' + x + '%;top:' + y + '%;transform:scale(' + scale + ')' }
  })
}

Page({
  data: { ready: false, loadError: false, original: false, bubbles: [], active: null },

  onShow() {
    this.loadMap()
  },

  loadMap() {
    let record
    try {
      record = readPortrait()
    } catch (error) {
      this.setData({ ready: false, loadError: true })
      return
    }
    if (!record) {
      this.setData({ ready: false, loadError: false })
      return
    }

    const { original, active } = this.data
    const profile = original ? record.original : record.current
    const bubbles = dimensions.filter(item => !original || !item.added).map(item => ({
      key: item.key,
      tone: item.tone,
      icon: item.icon,
      size: item.size,
      title: groups[item.key].title,
      label: item.label || groups[item.key].title,
      summary: item.summary(profile)?.trim() || (original ? '未填写' : '待补充')
    }))
    const selected = bubbles.find(bubble => bubble.key === active?.key) || null
    this.setData({
      ready: true, loadError: false, name: displayName(profile), active: selected,
      bubbles: arrangeBubbles(bubbles, selected?.key)
    })
  },

  switchView() {
    this.setData({ original: !this.data.original, active: null })
    this.loadMap()
  },

  selectDimension(e) {
    const { group } = e.currentTarget.dataset
    const { bubbles, active } = this.data
    const selected = group === active?.key ? null : bubbles.find(bubble => bubble.key === group)
    this.setData({ active: selected || null, bubbles: arrangeBubbles(bubbles, selected?.key) })
  },

  openDimension() {
    const { active, original } = this.data
    if (!active) return
    const mode = original ? '&original=1' : ''
    wx.navigateTo({ url: '/pages/profile/editor?group=' + active.key + mode })
  },

  startOnboarding() {
    wx.reLaunch({ url: '/pages/onboarding/index' })
  }
})
