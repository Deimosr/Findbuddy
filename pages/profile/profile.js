const { readPortrait, displayName } = require('./portrait')

Page({
  data: { ready: false, loadError: false },

  onShow() {
    this.loadProfile()
  },

  loadProfile() {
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
    const profile = record.current
    const name = displayName(profile)
    this.setData({
      ready: true,
      loadError: false,
      name,
      initial: Array.from(name)[0],
      background: [profile.school, profile.major, profile.grade].filter(Boolean).join(' · ')
    })
  },

  startOnboarding() {
    wx.reLaunch({ url: '/pages/onboarding/index' })
  }
})
