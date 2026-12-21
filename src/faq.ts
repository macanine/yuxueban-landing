export const questions = [
  ['语学伴和背单词 App 有什么区别？', '你可以用自己收藏的播客、文章和视频来学英语。每张闪卡都保留原句和出处，练习时还会遇到不同场景里的同一个表达。'],
  ['可以收藏哪些素材？', '产品演示涵盖截图、网页链接、PDF 和音视频，展示 AI 如何从原文或转写字幕中提取表达。官网体验使用预设素材，暂不接收个人文件。'],
  ['练习需要注册吗？', '官网的示例练习免费开放，无需注册。你可以试听发音、收藏闪卡、完成语境填空，答完后还能单独重练错题。'],
  ['每天需要花多长时间？', '可以从每天 5 到 10 分钟开始。先复习前一天收藏的表达，然后换一个情景，试着用它说一句自己的话。'],
  ['收藏会保存在哪里？', '官网体验的收藏仅保存在当前浏览器，清除网站数据后会消失。如果浏览器禁用了本地存储，刷新页面也会清空收藏。'],
  ['手机和电脑都能用吗？', '手机和电脑浏览器都能打开本页。手机上左右滑动即可换卡，电脑上可以点击箭头切换。两台设备上的示例收藏各自保存，互不同步。'],
]

export const schema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'SoftwareApplication',
      name: '语学伴',
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'iOS, Android, Web',
      inLanguage: 'zh-CN',
      url: 'https://macanine.github.io/yuxueban-landing/',
      description: '用视频、播客、文章和 PDF 生成带语境的英语闪卡和练习。',
    },
    {
      '@type': 'FAQPage',
      mainEntity: questions.map(([name, text]) => ({
        '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text },
      })),
    },
  ],
}
