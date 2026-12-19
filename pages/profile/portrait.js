const catalog = require('../onboarding/catalog')
const { slots } = require('../onboarding/schedule')
const { grades, goals, hours } = require('../onboarding/options')

const skillOptions = [...new Set(catalog.maps.join(' ').split(' ').concat(['项目协调', '资料整理']))]
const days = ['一', '二', '三', '四', '五', '六', '日']
const periods = ['上午', '下午', '晚上']
const groups = {
  basic: { title: '基本资料', icon: '人', keys: ['nickname', 'realName', 'school', 'campus', 'major', 'grade'] },
  interest: { title: '赛事兴趣', icon: '赛', keys: ['events', 'event'] },
  skills: { title: '技能与分工', icon: '技', keys: ['skills', 'skillNote'] },
  goals: { title: '参赛目标与协作', icon: '合', keys: ['goal', 'goalNote'] },
  time: { title: '时间与投入', icon: '时', keys: ['hours', 'time'] },
  experience: { title: '个人经历', icon: '历', keys: ['study', 'contest', 'club'] },
  availability: { title: '组队意向', keys: ['teamStatus', 'teamSize', 'teamNote'] },
  portfolio: { title: '作品与成果', keys: ['workTitle', 'workLink', 'workNote'] },
  contact: { title: '联系方式', icon: '联', keys: ['phone', 'qq', 'wechat'] }
}

const fields = {
  nickname: { label: '昵称', hint: '用于显示在画像气泡中央', maxlength: 16 },
  realName: { label: '真实姓名', required: true },
  school: { label: '学校', required: true },
  campus: { label: '可到校区', kind: 'tags', custom: true, hint: '输入校区名称' },
  major: { label: '专业', required: true },
  grade: { label: '年级', options: grades, required: true },
  events: { label: '竞赛方向', kind: 'tags', options: catalog.dirs },
  event: { label: '具体赛事', hint: '输入赛事名称' },
  skills: { label: '能承担的工作', kind: 'tags', custom: true, hint: '添加技能，例如交互原型' },
  skillNote: { label: '技能补充', kind: 'textarea', hint: '可以记录工具、熟练程度或作品' },
  goal: { label: '参赛目标', options: goals },
  goalNote: { label: '协作偏好', kind: 'textarea', hint: '例如：每周开一次线上会议，平时异步同步进度' },
  hours: { label: '每周投入', options: hours, required: true },
  time: { label: '每周可用时段', kind: 'week' },
  study: { label: '课程与作业', kind: 'textarea', hint: '记录课程、个人任务与成果' },
  contest: { label: '竞赛经历', kind: 'textarea', hint: '记录赛事、担任的角色和个人交付物' },
  club: { label: '社团经历', kind: 'textarea', hint: '记录活动、职责与成果' },
  teamStatus: { label: '当前组队状态', options: ['正在找队伍', '正在招募队友', '愿意接受邀约', '暂不组队'] },
  teamSize: { label: '偏好的队伍人数', options: ['2–3 人', '4–5 人', '6 人及以上', '人数不限'] },
  teamNote: { label: '组队补充', kind: 'textarea', hint: '例如：正在找数学建模队，倾向校内组队' },
  workTitle: { label: '代表作品或成果', maxlength: 80, hint: '填写作品、比赛成果或项目名称' },
  workLink: { label: '作品链接', maxlength: 500, hint: '填写作品展示页或项目仓库地址' },
  workNote: { label: '个人贡献', kind: 'textarea', hint: '说明你负责的部分、交付物或实际成果' },
  phone: { label: '手机号码', type: 'number', required: true },
  qq: { label: 'QQ 号' },
  wechat: { label: '微信号' }
}

function readRecord() {
  const saved = wx.getStorageSync(getApp().onboardingKey)
  return saved && saved.completed && saved.profile ? saved : null
}

function readPortrait() {
  const record = readRecord()
  if (!record) return null
  return {
    original: record.profile,
    current: { ...record.profile, ...record.profileEdits }
  }
}

function savePortrait(changes) {
  const record = readRecord()
  if (!record) throw new Error('Missing onboarding profile')
  wx.setStorageSync(getApp().onboardingKey, {
    ...record,
    profileEdits: { ...record.profileEdits, ...changes }
  })
}

function displayName(profile) {
  return profile.nickname || profile.realName || '我'
}

function groupRows(group, profile) {
  return group.keys.filter(key => key !== 'time').map(key => ({
    label: fields[key].label,
    tags: Array.isArray(profile[key]) ? profile[key] : [],
    value: typeof profile[key] === 'string' ? profile[key] : ''
  }))
}

function buildWeek(selected = []) {
  return periods.map(period => ({
    period,
    cells: days.map(day => {
      const value = '周' + day + period
      return { value, active: selected.includes(value) }
    })
  }))
}

function editorFields(group, draft) {
  return group.keys.map(key => {
    const field = fields[key]
    const value = draft[key]
    let options = field.options || []
    if (key === 'campus') options = catalog.schools[draft.school] || []
    if (key === 'skills') {
      const related = catalog.dirs
        .map((direction, i) => (draft.events || []).includes(direction) ? catalog.maps[i] : '')
        .filter(Boolean)
      options = related.length ? related.join(' ').split(' ').concat(['项目协调', '资料整理']) : skillOptions
    }
    if (field.kind === 'tags') {
      const selected = value || []
      return {
        ...field,
        key,
        chips: [...new Set([...selected, ...options])].map(label => ({ label, active: selected.includes(label) }))
      }
    }
    if (options.length) {
      const choices = [...new Set([value, ...options].filter(Boolean))]
      if (!field.required) choices.unshift('请选择')
      return { ...field, kind: 'picker', key, value, choices, index: Math.max(0, choices.indexOf(value)) }
    }
    return { ...field, key, value: value || '' }
  })
}

function validate(group, draft) {
  for (const key of groups[group].keys) {
    if (fields[key].required && !draft[key]) return '请填写' + fields[key].label
  }
  if (group === 'basic' && !draft.campus?.length) return '请添加至少一个可到校区'
  if (group === 'interest' && !draft.events?.length && !draft.event) return '请选择方向或填写赛事'
  if (group === 'skills' && !draft.skills?.length && !draft.skillNote) return '请添加技能或填写技能补充'
  if (group === 'goals' && !draft.goal && !draft.goalNote) return '请填写目标或协作偏好'
  if (group === 'time' && !draft.time?.length) return '请选择时段或标为时间待定'
  if (group === 'contact' && !/^1[3-9]\d{9}$/.test(draft.phone)) return '请输入有效的 11 位手机号'
  return ''
}

module.exports = { days, slots, groups, fields, readPortrait, savePortrait, displayName, groupRows, buildWeek, editorFields, validate }
