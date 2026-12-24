/**
 * NANA 个人独立站总配置（V7 · 电影级全屏动效 × 水面拖尾 × 奶油画册弹窗）
 */
export const SITE_CONFIG = {
  contact: {
    wechatId: "NANA_WECHAT_PLACEHOLDER",
    wechatDisplay: "微信号待补充（上线前替换）",
    wechatQrUrl: "",
    douyinName: "Nana不只是设计师",
    douyinId: "52255770987",
    douyinShotUrl: "",
  },

  hero: {
    scenes: [
      {
        id: "01",
        tabLabel: "01 开场",
        image: "./assets/scenes/scene-01.jpg",
        depth: "./assets/scenes/depth-01.jpg",
        eyebrow: "AI INTERACTIVE ART · YOUTH PRACTICE",
        title: "让每一个天马行空的念头\n都有迹可循，有物可依。",
        body: "常年粉发、爱黑猫，用 AI 创造有情感与文化温度的交互作品。",
        primaryAction: { label: "进入下一个画面 ↓", action: "next" },
        secondaryAction: { label: "探索精选作品", href: "#works" },
      },
      {
        id: "02",
        tabLabel: "02 关于我",
        image: "./assets/scenes/scene-02.jpg",
        depth: "./assets/scenes/depth-02.jpg",
        eyebrow: "ABOUT NANA",
        title: "零基础自学跨界，\n让情绪与文化变得可触碰。",
        body: "从园林景观出发，零美术基础一步步跨界空间视觉；遇见 AI 后，用代码与光影留存声音、文化与牵挂。",
        primaryAction: { label: "进入下一个画面 ↓", action: "next" },
        secondaryAction: { label: "阅读完整自述 ↗", action: "open-about" },
      },
      {
        id: "03",
        tabLabel: "03 陪孩子造梦",
        image: "./assets/scenes/scene-03.jpg",
        depth: "./assets/scenes/depth-03.jpg",
        eyebrow: "YOUTH CREATIVE PRACTICE",
        title: "孩子负责天马行空，\n我们一起做成能玩的作品。",
        body: "不贩卖焦虑，不做流水线刷题。小班制陪伴孩子走完从手稿、审美到真实交互成品的造物闭环。",
        primaryAction: { label: "探索精选作品 ↓", href: "#works" },
        secondaryAction: { label: "和我聊聊 ↗", href: "#connect" },
      },
    ],
    // 接入一镜到底过渡视频后（如 "./assets/videos/trans-1-2.mp4"），切换时自动无缝播放真视频！
    transitions: {
      "0->1": "",
      "1->2": "",
    },
  },

  works: [
    {
      id: "voice",
      index: "01",
      featured: true,
      name: "《只有你这样叫我》",
      tag: "声音情绪肖像",
      cover: "./assets/works/voice.jpg",
      playLabel: "内置收声试玩",
      summary: "收集亲人唤你名字时的声波，化作一幅会呼吸的光影肖像。",
      quote: "“有些称呼只属于一个人，听见的那一秒，光就有了温度。”",
      story:
        "将亲人轻唤名字的音频波形与语调起伏转译为流动的文字光晕与人物轮廓，让看不见的牵挂变成可以珍藏的视觉记忆。",
      accentNote: "声波转译 · 实时光影",
    },
    {
      id: "window",
      index: "02",
      featured: false,
      name: "《另一边的窗》",
      tag: "跨城情感硬件实验",
      cover: "./assets/works/window.jpg",
      playLabel: "内置敲窗试玩",
      summary: "隔着两座城，敲一敲窗，另一边就会亮起微光。",
      quote: "“不必发长长的消息，亮一下灯，就知道你想我了。”",
      story:
        "基于 ESP32 打造的跨城市情感交互小窗实验。当一端轻触窗框，另一端远方的微光便会同步呼吸亮起，像一声无声的晚安。",
      accentNote: "ESP32 硬件 · 远程感应",
    },
    {
      id: "mor",
      index: "03",
      featured: false,
      name: "MÖR · 墨尔",
      tag: "互动留痕原型",
      cover: "./assets/works/mor.jpg",
      playLabel: "内置留痕试玩",
      summary: "把你的照片与颜色揉进蒙古文字母里，让作品真正记住你的存在。",
      quote: "“Mör 在蒙语里是足迹与痕迹——来看展的人，本身就是画的一部分。”",
      story:
        "观者的照片色彩会被实时提取、染色并编织进流动的蒙古文字母结构中。走开之后，你留下的那抹光依然停在作品里。",
      accentNote: "色彩采样 · 动态字体",
    },
    {
      id: "tree",
      index: "04",
      featured: false,
      name: "蒙古文 AI 交互圣诞树",
      tag: "文化光影交互",
      cover: "./assets/works/tree.jpg",
      playLabel: "内置点星试玩",
      summary: "当指尖靠近，古老的字迹在冬夜里亮成一棵会回应人的树。",
      quote: "“传统文化不该只被放进玻璃柜，它应该能被伸手触碰。”",
      story:
        "把熟悉的节日意象与蒙古文字母结合，通过手势感应与实时光影反馈，让每一次触碰都在树冠上生出独一无二的星火与留痕。",
      accentNote: "手势交互 · 实时光影",
    },
  ],

  programs: [
    {
      id: "lab-starter",
      badge: "8–12 岁 · 零基础入门",
      name: "AI 创意启蒙创造营",
      shortDesc:
        "从孩子自己的一句奇思妙想出发，亲手做出属于自己的互动小游戏、有声绘本或会回应人的小网页。",
      meta: "小班制 · 私信了解更多",
      format: "线上小班实时共创 · 全程互动引导",
      deliverable: "1 件带独立链接、发给家人就能点开玩的原创交互作品",
      syllabus: [
        { step: "一 · 捕获念头", detail: "把孩子天马行空的想法画成纸上手稿与故事分镜，创意完全由孩子主导。" },
        { step: "二 · 审美定调", detail: "一起挑选色彩、光影与视觉气质，拒绝粗糙流水线模板。" },
        { step: "三 · 交互搭建", detail: "用 AI 协作加入点击、声音或手势反馈，让画面真正活起来。" },
        { step: "四 · 发布讲述", detail: "生成专属线上作品链接，由孩子亲口向家人展示和讲述自己的创作。" },
      ],
    },
    {
      id: "lab-custom",
      badge: "12–16 岁 · 深度共创",
      name: "个性化交互作品营",
      shortDesc:
        "面向有独立表达欲的青少年。一对一梳理个人主题，从构思、视觉审美到交互落地，完整打磨一件代表作。",
      meta: "小班制 · 私信了解更多",
      format: "线上精品小班 + 个人主题一对一打磨",
      deliverable: "1 件完整交互代表作 + 专属线上作品展示页与创作手记",
      syllabus: [
        { step: "一 · 主题深挖", detail: "从个人兴趣、生活观察或文化记忆中确立独一无二的原创选题。" },
        { step: "二 · 视觉叙事", detail: "建立完整的页面节奏、视觉风格与交互原型，培养真实设计师视角。" },
        { step: "三 · 深度实现", detail: "人机协作完成核心互动逻辑、动效细节与手机真机调优。" },
        { step: "四 · 策展归档", detail: "沉淀可长期分享的独立作品展示页与创作手记，成为真实个人资产。" },
      ],
    },
  ],

  abilities: [
    { title: "审美判断力", desc: "分辨什么叫克制与好看，不再被粗糙的默认模板喂养。" },
    { title: "拆解与表达力", desc: "学会把脑海里模糊的灵感，说清楚、画出来、分步落地。" },
    { title: "人机主导权", desc: "学会指挥 AI 成为画笔与助手，而不是被 AI 替代思考。" },
    { title: "独立完成感", desc: "从 0 到 1 亲手做出能分享给全世界的真实交互作品。" },
  ],

  fit: {
    good: [
      "孩子爱发呆、爱编故事，对美和好玩的东西有好奇心",
      "希望孩子在 AI 时代学会主动创造，而不只是被动刷屏",
      "认可作品质量与独立思考，愿意给孩子留出摸索的时间",
    ],
    notGood: [
      "只追求短期考级拿证、套模板速成的家庭",
      "希望像传统软件班一样按步骤背快捷键的家庭",
    ],
  },

  faqs: [
    {
      q: "孩子完全零基础，不会画画也不会写代码能学吗？",
      a: "可以。不要求提前学过编程或素描，最重要的是孩子有好奇心和想表达的念头，创作方法会在课上一步步带着完成。",
    },
    {
      q: "用 AI 做作品，会不会变成“AI 代工”？",
      a: "不会。作品的主题设定、草稿构思、审美取舍和互动规则必须由孩子自己拍板，AI 只负责帮孩子把想法加速落地。",
    },
    {
      q: "家里需要准备什么设备？平板可以吗？",
      a: "建议准备一台普通笔记本或台式电脑（Windows / Mac 均可）加稳定网络，方便完整体验网页与交互创作；平板操作受限，不建议单独用平板上课。",
    },
    {
      q: "AI 工具需要家长额外花钱买会员吗？需要全程陪读吗？",
      a: "不需要提前购买任何付费软件或会员，课上会统一引导使用免费或已配置好的创作环境；也不要求家长懂代码或全程陪读。",
    },
    {
      q: "课程排期与分组怎么了解？",
      a: "采用线上精品小班制，保证每个孩子的想法都能被认真打磨。复制微信号或扫码私信，我会按孩子年龄发近期排期。",
    },
  ],
};
