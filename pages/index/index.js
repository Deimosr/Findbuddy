Page({
  data: {
    statusHeight: 24,
    toolbarHeight: 44
  },

  onLoad() {
    const window = wx.getWindowInfo()
    const capsule = wx.getMenuButtonBoundingClientRect()
    const statusHeight = window.statusBarHeight || 24

    this.setData({
      statusHeight,
      toolbarHeight: capsule.height
        ? capsule.height + 2 * Math.max(0, capsule.top - statusHeight)
        : 44
    })
  },

  onShow() {
    if (!getApp().hasCompletedOnboarding()) {
      wx.reLaunch({ url: '/pages/onboarding/index' })
    }
  },

  onPublish() {
    wx.showToast({ title: '发布功能暂未开放', icon: 'none' })
  }
})
