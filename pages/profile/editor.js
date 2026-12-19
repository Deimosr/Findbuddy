const { days, slots, groups, fields, readPortrait, savePortrait, groupRows, buildWeek, editorFields, validate } = require('./portrait')

Page({
  data: { ready: false, days, draft: {}, pending: {}, error: '' },

  onLoad({ group, original } = {}) {
    if (!Object.prototype.hasOwnProperty.call(groups, group)) return
    let record
    try {
      record = readPortrait()
    } catch (error) {
      wx.showToast({ title: '读取画像失败', icon: 'none' })
      return
    }
    if (!record) return
    this.group = group
    const section = groups[group]
    if (original === '1') {
      const initial = record.original
      const slots = initial.time || []
      wx.setNavigationBarTitle({ title: section.title })
      this.setData({
        ready: true,
        readOnly: true,
        title: section.title,
        rows: groupRows(section, initial),
        showWeek: group === 'time',
        week: buildWeek(slots),
        timeLabel: slots.includes('时间待定') ? '时间待定' : slots.length ? '可用时段' : '未填写可用时段'
      })
      return
    }
    wx.setNavigationBarTitle({ title: '编辑' + section.title })
    this.setData({ ready: true, title: section.title, draft: record.current })
    this.refreshFields()
  },

  refreshFields() {
    const { draft } = this.data
    this.setData({ form: editorFields(groups[this.group], draft), week: buildWeek(draft.time) })
  },

  change(key, value, refresh = true) {
    this.setData({ ['draft.' + key]: value, error: '' })
    if (refresh) this.refreshFields()
  },

  input(e) {
    this.change(e.currentTarget.dataset.key, e.detail.value, false)
  },

  commitInput(e) {
    if (e.currentTarget.dataset.key === 'school') this.refreshFields()
  },

  pick(e) {
    const { key, index } = e.currentTarget.dataset
    const choice = this.data.form[index].choices[Number(e.detail.value)]
    this.change(key, choice === '请选择' ? '' : choice)
  },

  toggle(e) {
    const { key, value } = e.currentTarget.dataset
    const list = this.data.draft[key] || []
    const exclusive = { events: '不限赛事', time: '时间待定' }[key]
    let next
    if (list.includes(value)) next = list.filter(item => item !== value)
    else if (value === exclusive) next = [value]
    else next = [...list.filter(item => item !== exclusive), value]
    if (key === 'time' && value !== exclusive) next = slots.filter(slot => next.includes(slot))
    if (key === 'events' && next.includes(exclusive)) this.setData({ 'draft.event': '' })
    this.change(key, next)
  },

  customInput(e) {
    this.setData({ ['pending.' + e.currentTarget.dataset.key]: e.detail.value })
  },

  addTag(e) {
    const { key } = e.currentTarget.dataset
    const value = (this.data.pending[key] || '').trim()
    if (!value) return
    const selected = this.data.draft[key] || []
    this.setData({ ['pending.' + key]: '' })
    this.change(key, [...new Set([...selected, value])])
  },

  save(e) {
    if (!this.data.ready || this.data.readOnly || this.saving) return
    const draft = this.data.draft
    const { value } = e.detail
    const changes = {}
    for (const key of groups[this.group].keys) {
      const source = Object.prototype.hasOwnProperty.call(value, key) ? value[key] : draft[key]
      changes[key] = Array.isArray(source) ? [...source] : (source || '').trim()
      if (fields[key].custom && this.data.pending[key]?.trim()) {
        changes[key] = [...new Set([...(source || []), this.data.pending[key].trim()])]
      }
    }
    if (this.group === 'interest' && changes.event) {
      changes.events = changes.events.filter(direction => direction !== '不限赛事')
    }
    const error = validate(this.group, changes)
    if (error) {
      this.setData({ error })
      wx.showToast({ title: error, icon: 'none' })
      return
    }
    this.saving = true
    try {
      savePortrait(changes)
    } catch (error) {
      this.saving = false
      this.setData({ error: '保存失败，请重试。' })
      return
    }
    wx.showToast({ title: '已保存', icon: 'success' })
    wx.navigateBack({ fail: () => wx.switchTab({ url: '/pages/profile/profile' }) })
  }
})
