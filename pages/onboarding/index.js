const catalog = require('./catalog')
const {slots, recognize} = require('./schedule')
const home = '/pages/index/index'
const titles = ['先认识一下你','你在哪所高校就读？','你想参加哪类竞赛？','你能为团队承担哪些工作？','这次参赛，你最看重什么？','什么时候方便一起备赛？','再认识你一点','确认你的组队画像']
const goals = ['积累首次参赛经验','学习新技能','完成可展示作品','争取奖项','验证创业想法','参与科研实践','认识长期队友','看具体项目再定']
const hours = ['不足 3 小时','3–5 小时','6–9 小时','10–14 小时','15 小时及以上','暂不确定']
const aliases = {'美赛':'美国大学生数学建模','大挑':'课外学术科技','小挑':'创业计划大赛','三创赛':'电子商务','电赛':'电子设计竞赛','研数模':'研究生数学建模','大广赛':'广告艺术','国赛':'全国大学生数学建模'}
const schools = [...new Set([...Object.keys(catalog.schools),...catalog.names])]
const events = [...new Set(catalog.events.flatMap(name=>{
  const marker=name.indexOf('①')
  if(marker<0)return [name]
  const parent=name.slice(0,marker).replace(/[-—]+$/,'')
  return [name,...name.slice(marker).split(/[①②③④⑤]/).filter(Boolean).map(part=>parent+' · '+part.replace(/[、，]+$/,''))]
}))]
const field = (key,label,placeholder,type='text') => ({key,label,placeholder,type})
const find = (items,query) => {
  const term=(query||'').trim().toLowerCase()
  return term?items.filter(item=>item.toLowerCase().includes(term)).sort((a,b)=>Number(b.toLowerCase().startsWith(term))-Number(a.toLowerCase().startsWith(term))):[]
}
function skillsFor(p){
  const chosen=catalog.dirs.flatMap((dir,i)=>p.events.includes(dir)||p.event.includes(dir)||(i===1&&/创新大赛|挑战杯/.test(p.event))?[catalog.maps[i]]:[])
  return [...new Set((chosen.length?chosen:catalog.maps).join(' ').split(' ').concat(['项目协调','资料整理']))]
}
Page({
 data:{step:0,title:'',blocks:[],summary:[],ready:false,photos:[],reading:false,sheetStatus:'',profile:{realName:'',grade:'',major:'',phone:'',qq:'',wechat:'',school:'',campus:[],events:[],event:'',skills:[],goal:'',time:[],hours:''}},
 onLoad(options = {}){
  this.replaying = options.preview === '1' && getApp().hasCompletedOnboarding()
  if(getApp().hasCompletedOnboarding() && !this.replaying){this.goHome();return}
  this.refresh()
 },
 onUnload(){clearTimeout(this.welcomeTimer)},
 goHome(){
  wx.switchTab({url:home,fail:()=>{this.setData({navigationFailed:true});wx.showToast({title:'进入首页失败，请重试',icon:'none'})}})
 },
 refresh(){
  const {step,profile:p}=this.data
  const choice=(key,label,values,single=false)=>({key,label,kind:'choice',single,options:values.map(value=>({value,active:single?p[key]===value:(p[key]||[]).includes(value)}))})
  const input=(key,label,hint,type='text')=>({...field(key,label,hint,type),kind:'input',value:p[key]||''})
  const search=(key,label,hint,results)=>({...input(key,label,hint),kind:'search',results})
  let blocks=[]
  switch(step){
   case 0:blocks=[input('realName','真实姓名','请输入真实姓名'),choice('grade','年级',['大一','大二','大三','大四','研究生'],true),search('major','专业','输入专业关键词，例如计算机、设计',p.majorPicked?[]:find(catalog.majors,p.major)),input('phone','手机号码 · 必填','11 位手机号码','number'),input('qq','QQ 号 · 选填','请输入 QQ 号'),input('wechat','微信号 · 选填','请输入微信号')];break
   case 1:blocks=[search('schoolQuery','搜索并选择学校','输入学校名称',p.school?[]:find(schools,p.schoolQuery))];if(p.school)blocks.push(choice('campus','方便到哪些校区？（必选，可多选）',[...(catalog.schools[p.school]||[]),...(p.customCampuses||[])]),input('customCampus','添加其他可到校区','输入校区名称'));break
   case 2:blocks=[choice('events','选择感兴趣的竞赛方向，可多选',catalog.dirs),search('eventQuery','搜索具体赛事（选填）','输入比赛名称或简称，如美赛、蓝桥杯',find(events,aliases[p.eventQuery]||p.eventQuery))];break
   case 3:blocks=[choice('skills','与你的赛事兴趣相关 · 可多选',skillsFor(p)),input('skillNote','补充我的技能（选填）','例如：我会用 Figma 制作交互原型','textarea')];break
   case 4:blocks=[choice('goal','选择当前最重要的一项',goals,true),input('goalNote','补充我的协作意愿（选填）','例如：每周集中讨论一次','textarea')];break
   case 5:blocks=[choice('time','确认可备赛时段 · 点击可调整',[...slots,'时间待定']),choice('hours','每周可投入多久？',hours,true)];break
   case 6:blocks=[input('study','哪门课或哪份作业能体现你的能力？','写下课程名称、你完成的任务和成果，例如用 Python 分析问卷并完成可视化报告。','textarea'),input('contest','竞赛经历','赛事、担任的角色及个人交付物','textarea'),input('club','社团经历','活动、实际职责及完成的成果','textarea')];break
  }
  const ready=[p.realName.trim()&&p.grade&&p.major.trim()&&/^1[3-9]\d{9}$/.test(p.phone.trim()),p.school&&p.campus.length,p.events.length||p.event,p.skills.length||p.skillNote?.trim(),p.goal||p.goalNote?.trim(),!this.data.reading&&p.time.length&&p.hours,true,true]
  const summary=step===7?Object.entries({'基本信息':[p.realName,p.grade,p.major,p.school,...p.campus],'联系方式':[p.phone,p.qq,p.wechat],'赛事兴趣':[...p.events,p.event],'技能与目标':[...p.skills,p.skillNote,p.goal,p.goalNote],'时间与投入':[...p.time,p.hours],'补充资料':[p.study,p.contest,p.club]}).map(([label,values])=>({label,value:values.filter(Boolean).join(' · ')})).filter(row=>row.value):[]
  this.setData({title:titles[step],blocks,summary,ready:!!ready[step],progress:Math.min(100,(step+1)*12.5)})
 },
 edit(e){
  const key=e.currentTarget.dataset.key,value=e.detail.value
  const patch={['profile.'+key]:value}
  if(key==='major')patch['profile.majorPicked']=false
  if(key==='schoolQuery'&&this.data.profile.school!==value)Object.assign(patch,{'profile.school':'','profile.campus':[],'profile.customCampuses':[]})
  this.setData(patch);this.refresh()
 },
 pick(e){
  const {key,value}=e.currentTarget.dataset,p=this.data.profile
  if(key==='major'){this.setData({'profile.major':value,'profile.majorPicked':true})}
  if(key==='schoolQuery'){this.setData({'profile.school':value,'profile.schoolQuery':value,'profile.campus':[],'profile.customCampuses':[],'profile.customCampus':''})}
  if(key==='eventQuery'){this.setData({'profile.event':value,'profile.eventQuery':'','profile.events':p.events.filter(v=>v!=='不限赛事')})}
  this.refresh()
 },
 toggle(e){
  const {key,value}=e.currentTarget.dataset
  const p=this.data.profile,old=p[key]
  const exclusive=key==='events'?'不限赛事':key==='time'?'时间待定':''
  const next=Array.isArray(old)?old.includes(value)?old.filter(v=>v!==value):value===exclusive?[value]:[...old.filter(v=>v!==exclusive),value]:old===value?'':value
  const patch={['profile.'+key]:next}
  if(key==='events'&&next.includes(exclusive))patch['profile.event']=''
  this.setData(patch);this.refresh()
 },
 clearEvent(){this.setData({'profile.event':''});this.refresh()},
 addCampus(){
  const p=this.data.profile,value=(p.customCampus||'').trim()
  if(!value)return
  const listed=(catalog.schools[p.school]||[]).includes(value)
  this.setData({'profile.campus':[...new Set([...p.campus,value])],'profile.customCampuses':listed?p.customCampuses||[]:[...new Set([...(p.customCampuses||[]),value])],'profile.customCampus':''})
  this.refresh()
 },
 pickPhotos(){
  const count=9-this.data.photos.length
  if(count<=0){wx.showToast({title:'最多选择 9 张课表',icon:'none'});return}
  wx.chooseImage({count,sourceType:['album'],sizeType:['original'],success:res=>{
   this.setData({photos:[...new Set([...this.data.photos,...res.tempFilePaths])].slice(0,9),sheetStatus:''})
  }})
 },
 removePhoto(e){this.setData({photos:this.data.photos.filter((_,i)=>i!==Number(e.currentTarget.dataset.index)),sheetStatus:''})},
 async readPhotos(){
  if(this.data.reading||!this.data.photos.length)return
  this.setData({reading:true,sheetStatus:'正在识别并合并课表…'});this.refresh()
  try{
   const result=await recognize(this.data.photos)
   const status=result.failed.length?'第 '+result.failed.join('、')+' 张无法可靠识别，请补充清晰原图或手动确认。':'已识别 '+result.busy.length+' 个有课时段，请核对候选空档。'
   this.setData({sheetStatus:status,'profile.time':result.failed.length?this.data.profile.time:result.free})
  }catch(error){this.setData({sheetStatus:'识别未完成，可以手动勾选时间。'})}
  finally{this.setData({reading:false});this.refresh()}
 },
 back(){if(this.data.reading||this.data.step<=0)return;this.move(this.data.step-1)},
 move(step){this.setData({step});this.refresh();wx.pageScrollTo({scrollTop:0,duration:0})},
 next(){
  if(!this.data.ready)return
  const {step,profile}=this.data
  if(step===2)this.setData({'profile.skills':profile.skills.filter(v=>skillsFor(profile).includes(v))})
  if(step<7){this.move(step+1);return}
  try{
   const {schoolQuery,eventQuery,majorPicked,customCampus,customCampuses,...answers}=profile
   if(!this.replaying)wx.setStorageSync(getApp().onboardingKey,{completed:true,profile:answers})
  }catch(error){wx.showToast({title:'保存失败，请重试',icon:'none'});return}
  this.setData({step:8})
  wx.pageScrollTo({scrollTop:0,duration:0})
  this.welcomeTimer=setTimeout(()=>this.goHome(),3250)
 }
})
