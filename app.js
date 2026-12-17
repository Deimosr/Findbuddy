App({
  onboardingKey: 'findbuddy.onboarding.v1',

  hasCompletedOnboarding() {
    const saved = wx.getStorageSync(this.onboardingKey)
    return !!(saved && saved.completed)
  }
})
