import youtube from './assets/sources/youtube.svg'
import spotify from './assets/sources/spotify.svg'
import instagram from './assets/sources/instagram.svg'
import podcasts from './assets/sources/applepodcasts.svg'
import ted from './assets/sources/ted.svg'
import bilibili from './assets/sources/bilibili.svg'

export const sources = { youtube, spotify, instagram, podcasts, ted, bilibili }

export const cards = [
  {
    id: 'serendipity', term: 'serendipity', phonetic: '/ˌser.ənˈdɪp.ə.ti/', pos: 'n.',
    meaning: '意外之喜，美好的巧合', source: 'YouTube · 旅行 Vlog', icon: youtube,
    example: ['Finding this café was pure ', 'serendipity', '.'],
    translation: '偶然发现这家咖啡馆，真是意外之喜。',
    question: 'I found my favorite book by chance. It was pure ___.',
    hint: '我偶然找到了最喜欢的书，真是意外之喜。',
    choices: ['serendipity', 'resilience', 'determination'],
  },
  {
    id: 'ice', term: 'break the ice', phonetic: '/breɪk ði aɪs/', pos: 'idiom',
    meaning: '打破沉默，缓和气氛', source: 'Apple Podcasts · 日常对话', icon: podcasts,
    example: ['A joke can ', 'break the ice', '.'],
    translation: '讲个笑话可以活跃气氛。',
    question: 'We were all a little nervous, so I told a funny story to ___.',
    hint: '大家都有点紧张，我就讲了个趣事来活跃气氛。',
    choices: ['lose track of time', 'break the ice', 'call it a day'],
  },
  {
    id: 'fresh', term: 'a fresh start', phonetic: '/ə freʃ stɑːrt/', pos: 'n.',
    meaning: '一个新的开始', source: 'Instagram · 生活随笔', icon: instagram,
    example: ['This city gave me ', 'a fresh start', '.'],
    translation: '这座城市让我有机会重新开始。',
    question: 'After a tough year, she wanted to leave the past behind and make ___.',
    hint: '熬过艰难的一年，她想放下过去，重新开始。',
    choices: ['a quick stop', 'a good point', 'a fresh start'],
  },
  {
    id: 'resilience', term: 'resilience', phonetic: '/rɪˈzɪl.jəns/', pos: 'n.',
    meaning: '韧性，复原力', source: '心理学演讲', icon: ted, iconLabel: 'TED',
    example: ['Small setbacks build ', 'resilience', '.'],
    translation: '小挫折能让人更有韧性。',
    question: 'The ability to bounce back after a setback is called ___.',
    hint: '从挫折中恢复过来的能力叫作韧性。',
    choices: ['curiosity', 'resilience', 'serendipity'],
  },
  {
    id: 'track', term: 'lose track of', phonetic: '/luːz træk əv/', pos: 'phr.',
    meaning: '忘记，跟不上……的进展', source: 'Spotify · 读书播客', icon: spotify,
    example: ['I often ', 'lose track of', ' time reading.'],
    translation: '我看书经常忘了时间。',
    question: 'I get so absorbed in painting that I often ___ time.',
    hint: '我画画太投入，经常忘了时间。',
    choices: ['lose track of', 'make room for', 'save up for'],
  },
]

export type Card = (typeof cards)[number]

export const steps = [
  { title: '随手收藏', detail: '保存截图、网页链接、PDF 或音视频。比如听播客时，记下让你会心一笑的那句话。' },
  { title: '读懂原句', detail: 'AI 标出值得学的表达，配上释义和原句。下次翻到这张卡，还能找到当时的播客。' },
  { title: '换个场景练', detail: '把刚听到的表达放进新对话。试着用它讲讲你第一次见到新同事的情景。' },
]
