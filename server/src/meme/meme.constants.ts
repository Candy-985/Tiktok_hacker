/**
 * 表情包工厂共享数据：情绪维度与表情包设计稿内容库。
 * 卡内出炉、卡片视图数据与落地页设计稿库共用同一份数据源，保证卡页一致。
 *
 * 设计稿按「表情包工厂」方法论组织：
 * - 每款含主配文（2~12 汉字）、使用场景、画面创意、文生图提示词、喜剧机制。
 * - 同批次覆盖反差 / 拟人 / 夸张 / 反转 / 潜台词 / 错位 / 自嘲 / 可爱攻击多种机制。
 * - 配文按真实聊天回复语气创作，避免同质化表达与同义反复。
 */

export interface MoodDefinition {
  id: string;
  label: string;
  hint: string;
}

export interface MemeDesign {
  id: string;
  /** 所属情绪维度 */
  moodId: string;
  /** 聊天场景分类（落地页设计稿库筛选用） */
  sceneTag: string;
  /** 款名 + 风格 */
  title: string;
  /** 主配文（2~12 汉字，最多两行） */
  caption: string;
  /** 副文案（可选） */
  subCaption?: string;
  /** 使用场景：适合什么时候发送 */
  usage: string;
  /** 画面创意：一句话视觉笑点 */
  visualGag: string;
  /** 喜剧机制标签 */
  mechanism: string;
  /** 贴纸插画地址 */
  stickerImage: string;
  /** 文生图提示词（完整可执行） */
  prompt: string;
}

export const NEGATIVE_PROMPT =
  '低清晰度、模糊、主体过小、复杂背景、多人拥挤、多余肢体、多余手指、五官错位、表情不清、文字乱码、水印、品牌标志、边框裁切主体';

export const SCENE_TAGS = [
  '开心',
  '感谢',
  '收到',
  '拒绝',
  '道歉',
  '催促',
  '崩溃',
  '摆烂',
  '阴阳',
  '震惊',
  '宠溺',
  '好奇',
] as const;

export const MOODS: MoodDefinition[] = [
  { id: 'breakdown', label: '崩溃', hint: '表面镇定，内心已经炸了' },
  { id: 'chill', label: '摆烂', hint: '情绪稳定，爱谁谁' },
  { id: 'wronged', label: '委屈', hint: '可怜巴巴，谁看谁心软' },
  { id: 'broke', label: '没钱', hint: '月底专属精神状态' },
  { id: 'lucky', label: '暴富', hint: '财迷的理直气壮' },
  { id: 'happy', label: '开心', hint: '甜度超标预警' },
];

export const MEME_DESIGNS: MemeDesign[] = [
  // ============ 崩溃（打工/学习场景为主） ============
  {
    id: 'cat-zen-crash',
    moodId: 'breakdown',
    sceneTag: '崩溃',
    title: '表面镇定橘猫｜反差',
    caption: '我很好，在忙',
    usage: '被追问进度但毫无进度时，礼貌搪塞',
    visualGag: '衬衫橘猫单手托腮半眯眼，桌面文件堆成山，咖啡杯空了三个',
    mechanism: '反差',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/e8e41145db75.png',
    prompt:
      '一只圆滚滚的橘白猫，穿着明显偏大的白色衬衫，单手托腮半眯眼，嘴角僵硬下撇，眼神空洞失去高光；桌上堆满文件和三个空咖啡杯。主体大特写居中、占画面约八成，奶油黄背景色块铺满画幅四边，奶油黄与灰蓝配色，柔和顶光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'cat-offline',
    moodId: 'breakdown',
    sceneTag: '崩溃',
    title: '大脑离线橘猫｜拟人',
    caption: '脑子已离线',
    usage: '开会走神被点名、突然忘了要说啥',
    visualGag: '橘猫头顶冒出小小的缓冲转圈符号，眼神放空',
    mechanism: '拟人',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/d3e93b0e26a1.png',
    prompt:
      '一只圆滚滚的橘白猫，穿着白色衬衫，双爪扶额，眼睛失去高光呈放空圆点状，头顶悬浮一个加载中的转圈图标；背景简化。主体居中半身近景，奶油黄与灰蓝配色，柔和顶光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'box-panic-run',
    moodId: 'breakdown',
    sceneTag: '崩溃',
    title: '慌张纸箱人｜夸张',
    caption: '马上到！马上！',
    usage: '迟到路上回消息，或被突然 cue',
    visualGag: '纸箱小人狂奔，速度线拉满，头顶汗滴飞溅',
    mechanism: '夸张',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/f5daca6b8748.png',
    prompt:
      '一个方方正正的纸箱拟人小人，长着小手小脚，大眼睛睁圆，眉毛下垂，嘴角微张冒汗，四肢大幅摆动呈狂奔姿态，身后拉出速度线，周围点缀汗滴符号。主体居中全身近景，背景浅绿简化，暖橙与浅棕配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'box-ohno',
    moodId: 'breakdown',
    sceneTag: '崩溃',
    title: '事态不对纸箱人｜夸张',
    caption: '不好，要迟到',
    usage: '早上睁眼看到闹钟的那一刻发出去',
    visualGag: '纸箱小人急刹脚步回头，惊出冷汗',
    mechanism: '夸张',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/79633b83a369.png',
    prompt:
      '一个方方正正的纸箱拟人小人，长着小手小脚，大眼睛瞪圆，嘴巴张成 O 形，额头一滴大汗，身体急停后仰，脚下扬起尘土线条。主体居中全身近景，背景浅绿简化，暖橙与浅棕配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },

  // ============ 摆烂（躺平/不回消息） ============
  {
    id: 'bear-lie-phone',
    moodId: 'chill',
    sceneTag: '摆烂',
    title: '已读不回小熊｜反差',
    caption: '已读，但人已躺平',
    usage: '看到消息但不想回，提前打个招呼',
    visualGag: '小熊赖在被窝里举着手机，半眯眼一脸淡定',
    mechanism: '反差',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/fcea47bbd33c.png',
    prompt:
      '一只圆脸棕色小熊，穿着黄色格子睡衣躺在床上盖着被子，一只爪子举着手机，半眯眼嘴巴微嘟，脸颊有红晕，表情慵懒淡定。主体大特写居中、占画面约八成，暖黄背景色块铺满画幅四边，暖黄与奶油白配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'bear-five-min',
    moodId: 'chill',
    sceneTag: '摆烂',
    title: '再躺五分钟小熊｜自嘲',
    caption: '再躺五分钟',
    usage: '被叫起床、被催出门时的标准回复',
    visualGag: '小熊把被子拉过头顶只露出耳朵，死守被窝',
    mechanism: '自嘲',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/560f2975d110.png',
    prompt:
      '一只圆脸棕色小熊，穿着黄色格子睡衣，整个人缩进被子里，被子拉到头顶只露出两只小耳朵和一撮呆毛，闭眼装睡，被子边缘露出手机一角。被窝团大特写居中、占画面约八成，暖黄背景色块铺满画幅四边，暖黄与奶油白配色，柔和晨光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'cat-no-work',
    moodId: 'chill',
    sceneTag: '摆烂',
    title: '拒绝营业橘猫｜潜台词',
    caption: '今天不营业',
    usage: '周末被约出门、被安排任务时礼貌拒绝',
    visualGag: '橘猫把工牌摘下来扣在桌上，身体后仰摊平',
    mechanism: '潜台词',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/ffd87e955307.png',
    prompt:
      '一只圆滚滚的橘白猫，穿着白色衬衫，一条胳膊向后舒展摊在椅背上，身体放松后仰，眼睛半闭嘴角上扬带点得意，另一只爪子把一张工牌扣在桌面上。主体居中半身近景，背景简化，奶油黄与灰蓝配色，柔和顶光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },

  // ============ 委屈（求放过/撒娇） ============
  {
    id: 'dumpling-nibble',
    moodId: 'wronged',
    sceneTag: '道歉',
    title: '被夹小笼包｜拟人',
    caption: '轻点夹，我乖',
    usage: '闯祸后道歉、被调侃时求放过',
    visualGag: '小笼包被筷子夹起，委屈脸＋腮红，头顶冒感叹号',
    mechanism: '拟人',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/6b2aaf475c25.png',
    prompt:
      '一个白白胖胖的拟人小笼包，长着可爱脸蛋和粉色腮红，眉毛下垂呈八字，嘴巴瘪成委屈的弧形，头顶被一双筷子轻轻夹住，头顶悬浮一个感叹号；旁边汤碗里还泡着一个同伴小笼包。主体大特写居中、占画面约七成，奶白圆角底板铺满画幅、四角圆润，奶白与浅棕配色，柔和暖光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'dumpling-letme',
    moodId: 'wronged',
    sceneTag: '拒绝',
    title: '求放过小笼包｜反转',
    caption: '这次能不去吗',
    usage: '不想参加的聚会/加班，弱弱试探一句',
    visualGag: '小笼包双手合十举过头顶，眼神闪躲',
    mechanism: '反转',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/223085a0460c.png',
    prompt:
      '一个白白胖胖的拟人小笼包，双手合十举过头顶作恳求状，眼睛小心翼翼看向一侧，眉毛下垂，嘴巴微瘪，脸颊泛红。主体居中近景，背景简化，奶白与浅棕配色，柔和暖光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'bun-wink',
    moodId: 'wronged',
    sceneTag: '收到',
    title: '俏皮眨眼包子｜可爱攻击',
    caption: '好哒，交给我',
    usage: '接下小任务、回应请求时显得乖巧可靠',
    visualGag: '圆包子单眼 wink，头顶爱心，旁边一碟蘸料',
    mechanism: '可爱攻击',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/b6dfe628f4c9.png',
    prompt:
      '一个圆滚滚蓬松的白色小笼包，趴在桌面上，一只眼睛俏皮眨起，另一只眼睛弯弯，嘴巴微微撅起，脸颊粉色腮红，头顶悬浮一颗小爱心，旁边放着一小碗红色蘸料。主体居中近景，背景简化，奶白与橙红配色，柔和暖光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },

  // ============ 没钱（月底/算账） ============
  {
    id: 'hamster-count',
    moodId: 'broke',
    sceneTag: '摆烂',
    title: '精打细算仓鼠｜自嘲',
    caption: '穷得很稳定',
    usage: '被问近况、被晒消费时自嘲接梗',
    visualGag: '仓鼠扒着几粒瓜子，面前金币只有薄薄一摞',
    mechanism: '自嘲',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/f3923ec61bc9.png',
    prompt:
      '一只圆滚滚的仓鼠，脸颊鼓鼓，额头一撮呆毛，半眯眼嘴巴撅起，双手扒着一小堆瓜子，面前只摆着薄薄一摞金币，表情无语中带心累。主体大特写居中、占画面约八成，咖啡橙背景色块铺满画幅四边，暖橙与奶白配色，柔和顶光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'hamster-count-2',
    moodId: 'broke',
    sceneTag: '摆烂',
    title: '精打细算仓鼠｜自嘲',
    caption: '钱包比我先下班',
    usage: '月中就没钱了的实况转播',
    visualGag: '仓鼠扒着几粒瓜子，面前金币只有薄薄一摞',
    mechanism: '自嘲',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/f3923ec61bc9.png',
    prompt:
      '一只圆滚滚的仓鼠，脸颊鼓鼓，额头一撮呆毛，半眯眼嘴巴撅起，双手扒着一小堆瓜子，面前只摆着薄薄一摞金币，表情无语中带心累。主体大特写居中、占画面约八成，咖啡橙背景色块铺满画幅四边，暖橙与奶白配色，柔和顶光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'hamster-money-gone',
    moodId: 'broke',
    sceneTag: '崩溃',
    title: '余额沉思仓鼠｜潜台词',
    caption: '钱去哪了',
    usage: '看完账单/余额后的第一反应',
    visualGag: '仓鼠盯着空空的钱包，头顶飘出问号',
    mechanism: '潜台词',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/956771198da1.png',
    prompt:
      '一只圆滚滚的仓鼠，脸颊鼓鼓，半眯眼盯着面前一个打开的空钱包，双手摊开耸肩，头顶悬浮两个大大的问号，表情写满困惑与无语。主体大特写居中、占画面约八成，咖啡橙背景色块铺满画幅四边，暖橙与奶白配色，柔和顶光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'hamster-money-gone-2',
    moodId: 'broke',
    sceneTag: '崩溃',
    title: '余额沉思仓鼠｜潜台词',
    caption: '余额和我都沉默了',
    usage: '查完余额不想说话的瞬间',
    visualGag: '仓鼠盯着空空的钱包，头顶飘出问号',
    mechanism: '潜台词',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/956771198da1.png',
    prompt:
      '一只圆滚滚的仓鼠，脸颊鼓鼓，半眯眼盯着面前一个打开的空钱包，双手摊开耸肩，头顶悬浮两个大大的问号，表情写满困惑与无语。主体大特写居中、占画面约八成，咖啡橙背景色块铺满画幅四边，暖橙与奶白配色，柔和顶光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'hamster-tight',
    moodId: 'broke',
    sceneTag: '拒绝',
    title: '本月告急仓鼠｜反转',
    caption: '预算只剩快乐',
    usage: '拒绝拼单/剁手链接时的体面回复',
    visualGag: '仓鼠抱紧瘪钱包，义正词严地摇头',
    mechanism: '反转',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/227d6ad73a98.png',
    prompt:
      '一只圆滚滚的仓鼠，穿着打补丁的小马甲，双手紧紧抱住一个干瘪的旧钱包，闭眼用力摇头，腮帮鼓起，表情坚决又心酸。主体居中半身近景，背景简化为柔和咖啡橙，暖橙与奶白配色，柔和顶光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'hamster-tight-2',
    moodId: 'broke',
    sceneTag: '拒绝',
    title: '本月告急仓鼠｜反转',
    caption: '这单我不参战',
    usage: '朋友发起拼单时的礼貌拒绝',
    visualGag: '仓鼠抱紧瘪钱包，义正词严地摇头',
    mechanism: '反转',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/227d6ad73a98.png',
    prompt:
      '一只圆滚滚的仓鼠，穿着打补丁的小马甲，双手紧紧抱住一个干瘪的旧钱包，闭眼用力摇头，腮帮鼓起，表情坚决又心酸。主体居中半身近景，背景简化为柔和咖啡橙，暖橙与奶白配色，柔和顶光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'cat-pocket-empty',
    moodId: 'broke',
    sceneTag: '崩溃',
    title: '翻袋橘猫｜夸张',
    caption: '兜比脸干净',
    usage: '月底吃土、别人晒消费时的自嘲',
    visualGag: '橘猫翻遍口袋倒出一颗纽扣，表情心酸',
    mechanism: '夸张',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/64cec2e933b5.png',
    prompt:
      '一只圆滚滚的橘白猫低头翻遍自己衣服口袋，口袋里只倒出一颗纽扣，眼神下垂眉毛皱起，嘴巴委屈下撇，表情失落尴尬。主体居中半身近景，背景简化暖橙，暖橙与奶白配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'cat-pocket-empty-2',
    moodId: 'broke',
    sceneTag: '崩溃',
    title: '翻袋橘猫｜夸张',
    caption: '就剩一颗纽扣',
    usage: '月底盘点家当的惨状汇报',
    visualGag: '橘猫翻遍口袋倒出一颗纽扣，表情心酸',
    mechanism: '夸张',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/64cec2e933b5.png',
    prompt:
      '一只圆滚滚的橘白猫低头翻遍自己衣服口袋，口袋里只倒出一颗纽扣，眼神下垂眉毛皱起，嘴巴委屈下撇，表情失落尴尬。主体居中半身近景，背景简化暖橙，暖橙与奶白配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'cat-calc-cry',
    moodId: 'broke',
    sceneTag: '崩溃',
    title: '算账橘猫｜拟人',
    caption: '算完更穷了',
    usage: '记账、对完账单后的崩溃总结',
    visualGag: '橘猫按碎屏计算器，屏幕余额显示 0',
    mechanism: '拟人',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/1e0751d9e195.png',
    prompt:
      '一只橘白相间的胖橘猫，一只爪子按着计算器，另一只爪子揉眼睛擦泪，皱眉眯眼嘴巴微张，屏幕显示余额为 0，表情震惊心累。主体居中近景，背景奶白简化，暖橘与奶白配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'cat-calc-cry-2',
    moodId: 'broke',
    sceneTag: '崩溃',
    title: '算账橘猫｜拟人',
    caption: '账不会骗人，人会',
    usage: '月底对账的扎心时刻发出',
    visualGag: '橘猫按碎屏计算器，屏幕余额显示 0',
    mechanism: '拟人',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/1e0751d9e195.png',
    prompt:
      '一只橘白相间的胖橘猫，一只爪子按着计算器，另一只爪子揉眼睛擦泪，皱眉眯眼嘴巴微张，屏幕显示余额为 0，表情震惊心累。主体居中近景，背景奶白简化，暖橘与奶白配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'penguin-patched-scarf',
    moodId: 'broke',
    sceneTag: '崩溃',
    title: '补丁围巾企鹅｜错位',
    caption: '穷得瑟瑟发抖',
    usage: '天冷又没钱买新衣服时的惨叫',
    visualGag: '企鹅裹打补丁围巾缩成一团，头顶飘雪',
    mechanism: '错位',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/c93a72b2d8e8.png',
    prompt:
      '一只圆滚滚的企鹅，黑白身体橙色小嘴，裹着一条打满补丁的厚围巾，眯眼眉毛下垂，缩成一团瑟瑟发抖，头顶飘着雪花。主体居中全身近景，背景浅蓝简化，黑白与暖米黄配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'penguin-patched-scarf-2',
    moodId: 'broke',
    sceneTag: '崩溃',
    title: '补丁围巾企鹅｜错位',
    caption: '风度是富人专属',
    usage: '硬撑体面但又冻又穷的场合',
    visualGag: '企鹅裹打补丁围巾缩成一团，头顶飘雪',
    mechanism: '错位',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/c93a72b2d8e8.png',
    prompt:
      '一只圆滚滚的企鹅，黑白身体橙色小嘴，裹着一条打满补丁的厚围巾，眯眼眉毛下垂，缩成一团瑟瑟发抖，头顶飘着雪花。主体居中全身近景，背景浅蓝简化，黑白与暖米黄配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'cat-empty-bowl',
    moodId: 'broke',
    sceneTag: '震惊',
    title: '捧碗橘猫｜夸张',
    caption: '碗比脸干净',
    usage: '月底吃土的惨状实况',
    visualGag: '橘猫捧空碗瞪圆眼睛，难以置信',
    mechanism: '夸张',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/875aeca18aae.png',
    prompt:
      '一只橘黄色的圆脸猫咪，双手捧着一个空空的碗，眼睛瞪大嘴巴微张，一脸震惊懵住，旁边有强调线。主体居中半身近景，背景淡黄简化，暖橘与奶白配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'cat-empty-bowl-2',
    moodId: 'broke',
    sceneTag: '震惊',
    title: '捧碗橘猫｜夸张',
    caption: '今天也很贫穷',
    usage: '日常晒穷、月底打卡专用',
    visualGag: '橘猫捧空碗瞪圆眼睛，难以置信',
    mechanism: '夸张',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/875aeca18aae.png',
    prompt:
      '一只橘黄色的圆脸猫咪，双手捧着一个空空的碗，眼睛瞪大嘴巴微张，一脸震惊懵住，旁边有强调线。主体居中半身近景，背景淡黄简化，暖橘与奶白配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },

  // ============ 暴富（发工资/中奖/求好运） ============
  {
    id: 'hamster-gold-rain',
    moodId: 'lucky',
    sceneTag: '开心',
    title: '金币雨仓鼠｜错位',
    caption: '工资到账！',
    usage: '发薪日官宣、收到转账时的第一声欢呼',
    visualGag: '背带裤仓鼠被金币雨砸中，瞪圆眼睛张开嘴',
    mechanism: '错位',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/56884334bfd4.png',
    prompt:
      '一只金黄色的小仓鼠，穿着蓝色背带裤，脸颊白白胖胖，眼睛瞪得大大的，嘴巴张成 O 形，双手捧着金币，周围金币漫天飞舞下落，表情惊喜又不知所措。主体大特写居中、占画面约八成，金币雨不超出底板边缘，暖黄与浅蓝配色，明快光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'hamster-lucky-in',
    moodId: 'lucky',
    sceneTag: '开心',
    title: '好运进账仓鼠｜可爱攻击',
    caption: '好运正在进账',
    usage: '求好运、接好运、晒小确幸的日子发',
    visualGag: '仓鼠抱金币闭眼许愿，头顶冒出星星',
    mechanism: '可爱攻击',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/ed2746c195fb.png',
    prompt:
      '一只金黄色的小仓鼠，穿着蓝色背带裤，双手把一枚大金币抱在胸前，闭眼仰头微笑，脸颊泛红，头顶悬浮三颗闪亮小星星。主体居中全身近景，背景薄荷绿简化，暖黄与浅蓝配色，明快光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },

  // ============ 开心（日常甜/夸夸/感谢） ============
  {
    id: 'bear-tongue-happy',
    moodId: 'happy',
    sceneTag: '开心',
    title: '吐舌小熊｜拟人',
    caption: '嘿嘿，被夸了',
    usage: '被夸、被感谢、心情好到飘的时候',
    visualGag: '小熊从画框探出头吐舌卖萌，爱心乱飞',
    mechanism: '拟人',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/6e3de520d7a2.png',
    prompt:
      '一只圆滚滚的白色小熊，圆脸小耳朵，头顶一撮卷卷毛，眯眼吐舌做鬼脸，脸颊粉粉的，从画框里探出上半身，周围点缀小爱心。主体大特写居中、占画面约八成，淡紫背景色块铺满画幅四边，白色与橘粉配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'panda-milk-tea',
    moodId: 'happy',
    sceneTag: '感谢',
    title: '奶茶比心熊猫｜可爱攻击',
    caption: '请你喝奶茶',
    usage: '谢朋友帮忙、请客、和好专用甜度炸弹',
    visualGag: '熊猫一手举奶茶一手比心，眯眼大笑',
    mechanism: '可爱攻击',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/fefeb0b7a77d.png',
    prompt:
      '一只圆滚滚的黑白小熊猫，脸颊带粉色腮红，眯眼大笑张着小嘴，一只爪子握着插着吸管的奶茶杯，杯里有珍珠，另一只爪子在胸前比爱心。主体大特写居中、占画面约八成，浅粉背景色块铺满画幅四边，黑白与暖黄配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'cat-done-work',
    moodId: 'happy',
    sceneTag: '收到',
    title: '下班橘猫｜反差',
    caption: '下班了，失联',
    usage: '准时下班通知全组，或宣告今晚不在线',
    visualGag: '橘猫拎包甩门，嘴角压不住地上扬',
    mechanism: '反差',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/4b997a0edb92.png',
    prompt:
      '一只圆滚滚的橘白猫，穿着白色衬衫，一只爪子拎着小方包大步流星，另一只爪子向后挥手告别，嘴角大幅度上扬，眼睛弯成月牙，身后是一道敞开的门。主体居中全身近景，背景简化，奶油黄与灰蓝配色，傍晚暖光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'box-gift-run',
    moodId: 'happy',
    sceneTag: '催促',
    title: '飞速纸箱人｜错位',
    caption: '冲了，别催',
    usage: '被催进度/催出门时表明已经拼尽全力',
    visualGag: '纸箱人自带火箭尾焰狂奔，脚下生风',
    mechanism: '错位',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/a7e9c8eacfb7.png',
    prompt:
      '一个方方正正的纸箱拟人小人，长着小手小脚，眼睛炯炯有神充满干劲，嘴角上扬咧嘴笑，四肢摆出冲刺姿势狂奔，身后拖出速度线和两条小小的火箭尾焰，脚边扬起尘土。主体居中全身近景，背景浅绿简化，暖橙与浅棕配色，明快光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },

  // ============ 第二批：震惊 / 宠溺 / 好奇 / 感谢 / 道歉 / 催促补齐 ============
  {
    id: 'bunny-wink-2',
    moodId: 'wronged',
    sceneTag: '好奇',
    title: '俏皮眨眼包子｜可爱攻击',
    caption: '好哒好哒，听你的',
    usage: '撒娇答应、俏皮应下的甜答',
    visualGag: '白色小笼包俏皮眨眼，头顶小爱心',
    mechanism: '可爱攻击',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/b6dfe628f4c9.png',
    prompt:
      '一个圆滚滚蓬松的白色小笼包，趴在桌面上，一只眼睛俏皮眨起，另一只眼睛弯弯，嘴巴微微撅起，脸颊粉色腮红，头顶悬浮一颗小爱心，旁边放着一小碗红色蘸料。主体居中近景，背景简化，奶白与橙红配色，柔和暖光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'bunny-shock-2',
    moodId: 'wronged',
    sceneTag: '震惊',
    title: '惊掉耳朵兔｜夸张',
    caption: '我不信，除非再讲一遍',
    usage: '听到大瓜时凑近追问的名场面',
    visualGag: '白兔双眼瞪圆嘴巴张成 O 形，耳朵竖成天线',
    mechanism: '夸张',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/b3405999e73d.png',
    prompt:
      '一只白色小兔，双眼瞪得滚圆，嘴巴张成大 O 形，两只长耳朵竖直立起像天线，一只爪子抬在胸前，周围点缀两三个感叹号。主体居中半身近景，背景淡青简化，奶白与浅灰配色，明亮光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'capy-chill-stare',
    moodId: 'chill',
    sceneTag: '震惊',
    title: '淡定水豚｜反差',
    caption: '哦，这样啊',
    usage: '别人惊天动地你云淡风轻的万能回复',
    visualGag: '水豚叼着小草面无表情，头顶冒出一滴冷静汗',
    mechanism: '反差',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/a55c5677a8bf.png',
    prompt:
      '一只圆滚滚的水豚，嘴里叼着一根绿色小草，双眼半睁面无表情，嘴角平直，头顶右上角悬浮一滴小小的冷静汗珠，姿态放松。主体居中半身近景，背景奶油色简化，暖棕与奶白配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'cat-hug-cheeks',
    moodId: 'happy',
    sceneTag: '宠溺',
    title: '捧脸橘猫｜可爱攻击',
    caption: '怎么这么可爱',
    usage: '看到萌娃萌宠、对象发可爱自拍时回复',
    visualGag: '橘猫双爪捧脸害羞眯眼，脸颊泛红',
    mechanism: '可爱攻击',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/7e5a5ad48964.png',
    prompt:
      '一只圆滚滚的橘猫，双爪捧着自己的脸颊，眯眼害羞微笑，脸颊两团粉红腮红明显，头顶漂着两颗小爱心。主体居中半身近景，背景奶油黄简化，暖橙与奶白配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'puppy-hug-love',
    moodId: 'happy',
    sceneTag: '宠溺',
    title: '拥抱飞吻柴犬｜可爱攻击',
    caption: '抱住，别想跑',
    usage: '对喜欢的人/宠物的理直气壮式疼爱',
    visualGag: '柴犬张开双臂飞扑拥抱，身边爱心环绕',
    mechanism: '可爱攻击',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/c24c68463c1b.png',
    prompt:
      '一只金黄柴犬，张开双臂做出飞扑拥抱的姿势，眼睛弯成月牙咧嘴大笑，脸颊粉红，身体周围环绕四五颗小爱心，一只爪子上还有飞吻手势。主体居中全身近景，背景浅粉简化，暖黄与浅粉配色，明快光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'panda-smug-sofa',
    moodId: 'happy',
    sceneTag: '宠溺',
    title: '得意熊猫｜反差',
    caption: '没错，是我宠的',
    usage: '晒自家宠爱对象、宣布护短宣言',
    visualGag: '熊猫瘫在沙发上叉腰得意笑，眉毛上挑',
    mechanism: '反差',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/44d25c7a5743.png',
    prompt:
      '一只圆滚滚的黑白熊猫，舒舒服服瘫坐在橙色沙发上，双手叉腰，眉毛得意上挑，咧嘴大笑，下巴微抬。主体居中半身近景，背景奶油色简化，黑白与暖橙配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'piggy-gold-party',
    moodId: 'lucky',
    sceneTag: '开心',
    title: '金币堆小猪｜夸张',
    caption: '暴富第一步达成',
    usage: '刚发工资/拿到小奖金的庆祝宣言',
    visualGag: '小猪趴在金币堆上眯眼笑，周围金币散落',
    mechanism: '夸张',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/4e96f0e761e5.png',
    prompt:
      '一只粉粉的小猪，眯眼咧嘴幸福地趴在一座金币小山上，一只爪子抓着金币往下撒，周围金币散落飞舞，脸颊泛红。主体居中全身近景，背景奶油黄简化，粉白与亮黄配色，明快光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'chick-cheer',
    moodId: 'happy',
    sceneTag: '感谢',
    title: '加油小鸡｜可爱攻击',
    caption: '冲鸭，你最棒',
    usage: '鼓励朋友面试/考试/比赛前的应援',
    visualGag: '白色小鸡张翅蹦跳加油，周围闪光星星',
    mechanism: '可爱攻击',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/a1cb6a5ac3c8.png',
    prompt:
      '一只圆滚滚的白色小鸡，闭眼张嘴开心欢呼，两只小翅膀张开上下挥舞做加油状，身体蹦跳离地，周围点缀闪光星星和黄色感叹号。主体居中全身近景，背景淡黄简化，奶白与亮黄配色，明快光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'shiba-tears-2',
    moodId: 'wronged',
    sceneTag: '道歉',
    title: '流泪柴犬｜拟人',
    caption: '这次真的记住了',
    usage: '再犯前一次错时的加码卖惨',
    visualGag: '柴犬两行宽面条泪，嘴角撇成波浪线',
    mechanism: '拟人',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/ab3c55cafb98.png',
    prompt:
      '一只金黄柴犬，双眼流下两行夸张的宽面条眼泪，眉毛下垂成八字，嘴角向下撇，爪子捂脸的一半，表情委屈到极点。主体居中半身近景，背景淡蓝简化，暖黄与浅灰配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'cat-please-2',
    moodId: 'wronged',
    sceneTag: '好奇',
    title: '星星眼橘猫｜可爱攻击',
    caption: '那我不客气了！',
    usage: '被答应好事时的星星眼接受',
    visualGag: '橘猫双眼变星星，双手合十期待前倾',
    mechanism: '可爱攻击',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/098b1b1b9f8d.png',
    prompt:
      '一只圆滚滚的橘猫，双眼变成亮晶晶的星星形状，双手合十举在胸前，身体微微前倾，嘴巴张开露出期待的笑，头顶漂着小星星。主体居中半身近景，背景奶油黄简化，暖橙与亮黄配色，明快光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'piggy-gold-party-2',
    moodId: 'lucky',
    sceneTag: '开心',
    title: '金币堆小猪｜夸张',
    caption: '今天我是小富猪',
    usage: '突然有点小钱的快乐宣言',
    visualGag: '小猪趴在金币堆上眯眼笑，周围金币散落',
    mechanism: '夸张',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/4e96f0e761e5.png',
    prompt:
      '一只粉粉的小猪，眯眼咧嘴幸福地趴在一座金币小山上，一只爪子抓着金币往下撒，周围金币散落飞舞，脸颊泛红。主体居中全身近景，背景奶油黄简化，粉白与亮黄配色，明快光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'hamster-lucky-in-2',
    moodId: 'lucky',
    sceneTag: '开心',
    title: '好运进账仓鼠｜可爱攻击',
    caption: '锦鲤本鲤就是我',
    usage: '转发好运、接住彩蛋的自信发言',
    visualGag: '仓鼠抱金币闭眼许愿，头顶冒出星星',
    mechanism: '可爱攻击',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/ed2746c195fb.png',
    prompt:
      '一只金黄色的小仓鼠，穿着蓝色背带裤，双手把一枚大金币抱在胸前，闭眼仰头微笑，脸颊泛红，头顶悬浮三颗闪亮小星星。主体居中全身近景，背景薄荷绿简化，暖黄与浅蓝配色，明快光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },

  // ============ 第三批：开心池同贴纸补充配文（换配文不换图专用） ============
  {
    id: 'bear-tongue-happy-2',
    moodId: 'happy',
    sceneTag: '开心',
    title: '吐舌小熊｜拟人',
    caption: '心情好到冒泡',
    usage: '日常开心、心情飞起的瞬间',
    visualGag: '小熊从画框探出头吐舌卖萌，爱心乱飞',
    mechanism: '拟人',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/6e3de520d7a2.png',
    prompt:
      '一只圆滚滚的白色小熊，圆脸小耳朵，头顶一撮卷卷毛，眯眼吐舌做鬼脸，脸颊粉粉的，从画框里探出上半身，周围点缀小爱心。主体大特写居中、占画面约八成，淡紫背景色块铺满画幅四边，白色与橘粉配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'panda-milk-tea-2',
    moodId: 'happy',
    sceneTag: '感谢',
    title: '奶茶比心熊猫｜可爱攻击',
    caption: '多加珍珠，谢谢啦',
    usage: '请客点单、感谢奶茶投喂的回礼',
    visualGag: '熊猫一手举奶茶一手比心，眯眼大笑',
    mechanism: '可爱攻击',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/fefeb0b7a77d.png',
    prompt:
      '一只圆滚滚的黑白小熊猫，脸颊带粉色腮红，眯眼大笑张着小嘴，一只爪子握着插着吸管的奶茶杯，杯里有珍珠，另一只爪子在胸前比爱心。主体大特写居中、占画面约八成，浅粉背景色块铺满画幅四边，黑白与暖黄配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'cat-hug-cheeks-2',
    moodId: 'happy',
    sceneTag: '宠溺',
    title: '捧脸橘猫｜可爱攻击',
    caption: 'awsl，心化成一滩',
    usage: '被萌到失语的官方认证回复',
    visualGag: '橘猫双爪捧脸害羞眯眼，脸颊泛红',
    mechanism: '可爱攻击',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/7e5a5ad48964.png',
    prompt:
      '一只圆滚滚的橘猫，双爪捧着自己的脸颊，眯眼害羞微笑，脸颊两团粉红腮红明显，头顶漂着两颗小爱心。主体居中半身近景，背景奶油黄简化，暖橙与奶白配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'puppy-hug-love-2',
    moodId: 'happy',
    sceneTag: '宠溺',
    title: '拥抱飞吻柴犬｜可爱攻击',
    caption: '粘人浓度 100%',
    usage: '对喜欢的人宣告粘人属性',
    visualGag: '柴犬张开双臂飞扑拥抱，身边爱心环绕',
    mechanism: '可爱攻击',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/c24c68463c1b.png',
    prompt:
      '一只金黄柴犬，张开双臂做出飞扑拥抱的姿势，眼睛弯成月牙咧嘴大笑，脸颊粉红，身体周围环绕四五颗小爱心，一只爪子上还有飞吻手势。主体居中全身近景，背景浅粉简化，暖黄与浅粉配色，明快光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'chick-cheer-2',
    moodId: 'happy',
    sceneTag: '感谢',
    title: '加油小鸡｜可爱攻击',
    caption: '别怕，我罩你',
    usage: '给朋友打气的可爱担当发言',
    visualGag: '白色小鸡张翅蹦跳加油，周围闪光星星',
    mechanism: '可爱攻击',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/a1cb6a5ac3c8.png',
    prompt:
      '一只圆滚滚的白色小鸡，闭眼张嘴开心欢呼，两只小翅膀张开上下挥舞做加油状，身体蹦跳离地，周围点缀闪光星星和黄色感叹号。主体居中全身近景，背景淡黄简化，奶白与亮黄配色，明快光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'cat-please',
    moodId: 'wronged',
    sceneTag: '好奇',
    title: '星星眼橘猫｜可爱攻击',
    caption: '真的可以吗',
    usage: '听到好提议时眼睛发亮地确认',
    visualGag: '橘猫双眼变星星，双手合十期待前倾',
    mechanism: '可爱攻击',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/098b1b1b9f8d.png',
    prompt:
      '一只圆滚滚的橘猫，双眼变成亮晶晶的星星形状，双手合十举在胸前，身体微微前倾，嘴巴张开露出期待的笑，头顶漂着小星星。主体居中半身近景，背景奶油黄简化，暖橙与亮黄配色，明快光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },

  // ============ 阴阳（潜台词/反转专场） ============
  {
    id: 'capy-fake-smile',
    moodId: 'chill',
    sceneTag: '阴阳',
    title: '假笑水豚｜潜台词',
    caption: '祝她幸福，真的',
    usage: '听说前任新恋情、朋友凡尔赛时的标准回复',
    visualGag: '水豚叼着小草挤出营业假笑，太阳穴冒青筋',
    mechanism: '潜台词',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/87ac551038bc.png',
    prompt:
      '一只圆滚滚的水豚，嘴角努力上扬挤出僵硬的营业假笑，但太阳穴位置悬浮一个漫画式青筋符号，双眼半睁无光，嘴里还叼着一根小草。主体居中半身近景，背景奶油色简化，暖棕与奶白配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'panda-nice-say',
    moodId: 'chill',
    sceneTag: '阴阳',
    title: '礼貌熊猫｜反转',
    caption: '说得真好，下次别说了',
    usage: '朋友说了句漂亮的废话时体面回击',
    visualGag: '熊猫双手鼓掌但眼神已经放空',
    mechanism: '反转',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/3b0cf274de5d.png',
    prompt:
      '一只黑白熊猫，双手合在一起做出礼貌鼓掌的姿势，但双眼完全放空呈死鱼眼状态，嘴角勉强上扬，头顶悬浮一个省略号。主体居中半身近景，背景淡灰简化，黑白与浅灰配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  // ============ 第四批：专属贴合贴纸升级 + 新款式扩充 ============
  {
    id: 'cat-overload',
    moodId: 'breakdown',
    sceneTag: '崩溃',
    title: '过载橘猫｜夸张',
    caption: '我先宕机一会儿',
    usage: '被连环追问、脑子转不动时的免打扰声明',
    visualGag: '橘猫头顶冒烟，眼下黑眼圈，瘫软摊爪',
    mechanism: '夸张',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/7b2a4dc0f025.png',
    prompt:
      '一只圆滚滚的橘白虎斑猫，橘色条纹清晰，头顶冒着两缕灰蓝色螺旋烟雾，眼下两团淡淡黑眼圈，眼睛半睁无光，舌头微微吐出，一只爪子软软摊开，肩膀垮塌，身体瘫软后仰，头顶悬浮一个小小的黄色感叹号预警符号。主体居中半身近景，置于浅灰蓝圆角方形背景框内，奶油黄与灰蓝配色，柔和顶光，二维粗描边贴纸插画，画面中没有任何文字，高清，1:1。',
  },
  {
    id: 'cat-overload-2',
    moodId: 'breakdown',
    sceneTag: '崩溃',
    title: '过载橘猫｜夸张',
    caption: '恢复出厂中，勿念',
    usage: '彻底过载、宣布重启自己时发',
    visualGag: '橘猫头顶冒烟，眼下黑眼圈，瘫软摊爪',
    mechanism: '夸张',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/7b2a4dc0f025.png',
    prompt:
      '一只圆滚滚的橘白虎斑猫，橘色条纹清晰，头顶冒着两缕灰蓝色螺旋烟雾，眼下两团淡淡黑眼圈，眼睛半睁无光，舌头微微吐出，一只爪子软软摊开，肩膀垮塌，身体瘫软后仰，头顶悬浮一个小小的黄色感叹号预警符号。主体居中半身近景，置于浅灰蓝圆角方形背景框内，奶油黄与灰蓝配色，柔和顶光，二维粗描边贴纸插画，画面中没有任何文字，高清，1:1。',
  },
  {
    id: 'panda-monday',
    moodId: 'chill',
    sceneTag: '摆烂',
    title: '周一熊猫｜反差',
    caption: '周一，勿扰',
    usage: '周一早上发群里的能量预警',
    visualGag: '熊猫瘫在工位，头顶乌云飘雨',
    mechanism: '反差',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/fd36b6885d9c.png',
    prompt:
      '一只圆滚滚的黑白大熊猫，黑眼圈像熬了通宵一样又大又深，整个人瘫软趴在办公桌前的椅子上，双臂垂落，头顶悬浮一朵小灰色乌云，乌云下飘着三四滴浅蓝雨滴，桌上放着半杯凉咖啡。主体居中半身近景，置于浅灰白圆角方形背景框内，黑白与浅灰蓝配色，柔和灰调光线，二维粗描边贴纸插画，画面中没有任何文字，高清，1:1。',
  },
  {
    id: 'panda-monday-2',
    moodId: 'chill',
    sceneTag: '摆烂',
    title: '周一熊猫｜反差',
    caption: '电量仅剩 1%',
    usage: '上班第一天就想下班的实况',
    visualGag: '熊猫瘫在工位，头顶乌云飘雨',
    mechanism: '反差',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/fd36b6885d9c.png',
    prompt:
      '一只圆滚滚的黑白大熊猫，黑眼圈像熬了通宵一样又大又深，整个人瘫软趴在办公桌前的椅子上，双臂垂落，头顶悬浮一朵小灰色乌云，乌云下飘着三四滴浅蓝雨滴，桌上放着半杯凉咖啡。主体居中半身近景，置于浅灰白圆角方形背景框内，黑白与浅灰蓝配色，柔和灰调光线，二维粗描边贴纸插画，画面中没有任何文字，高清，1:1。',
  },
  {
    id: 'bun-sorry',
    moodId: 'wronged',
    sceneTag: '道歉',
    title: '鞠躬小笼包｜拟人',
    caption: '对不起，下次不敢',
    usage: '闯祸后第一时间挂出来的诚意',
    visualGag: '小笼包九十度鞠躬，头顶冷汗',
    mechanism: '拟人',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/9e04afda4725.png',
    prompt:
      '一个白白胖胖的拟人小笼包，顶部一圈精致褶皱清晰，身体深深弯成九十度鞠躬，双手合十贴在身前，头顶顶着两滴大大的漫画式冷汗珠，旁边飘着一缕淡淡蒸汽，表情看不见但姿态极度诚恳。主体居中全身近景，置于奶白圆角方形背景框内，奶白与浅棕配色，柔和暖光，二维粗描边贴纸插画，画面中没有任何文字，高清，1:1。',
  },
  {
    id: 'bun-sorry-2',
    moodId: 'wronged',
    sceneTag: '道歉',
    title: '鞠躬小笼包｜拟人',
    caption: '是我，全是我',
    usage: '主动揽责、平息对方怒火的认怂',
    visualGag: '小笼包九十度鞠躬，头顶冷汗',
    mechanism: '拟人',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/9e04afda4725.png',
    prompt:
      '一个白白胖胖的拟人小笼包，顶部一圈精致褶皱清晰，身体深深弯成九十度鞠躬，双手合十贴在身前，头顶顶着两滴大大的漫画式冷汗珠，旁边飘着一缕淡淡蒸汽，表情看不见但姿态极度诚恳。主体居中全身近景，置于奶白圆角方形背景框内，奶白与浅棕配色，柔和暖光，二维粗描边贴纸插画，画面中没有任何文字，高清，1:1。',
  },
  {
    id: 'hamster-dirt',
    moodId: 'broke',
    sceneTag: '阴阳',
    title: '吃土仓鼠｜错位',
    caption: '土有点难吃',
    usage: '月底吃土的真实测评报告',
    visualGag: '仓鼠捧碗吃土，表情一言难尽',
    mechanism: '错位',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/bf3977712872.png',
    prompt:
      '一只圆滚滚的金色仓鼠，标志性鼓鼓颊囊和短爪特征清晰，双手捧着一只小小的粗糙陶碗，碗里是一堆棕褐色泥土，一双筷子戳在土里，仓鼠半眯眼一脸一言难尽地撇着嘴，头顶悬浮三条尴尬竖线，脸颊微微鼓起。主体居中半身近景，置于浅咖啡橙圆角方形背景框内，暖棕与奶白配色，柔和顶光，二维粗描边贴纸插画，画面中没有任何文字，高清，1:1。',
  },
  {
    id: 'hamster-dirt-2',
    moodId: 'broke',
    sceneTag: '阴阳',
    title: '吃土仓鼠｜错位',
    caption: '本月改吃西北风',
    usage: '穷到换口味的黑色幽默',
    visualGag: '仓鼠捧碗吃土，表情一言难尽',
    mechanism: '错位',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/bf3977712872.png',
    prompt:
      '一只圆滚滚的金色仓鼠，标志性鼓鼓颊囊和短爪特征清晰，双手捧着一只小小的粗糙陶碗，碗里是一堆棕褐色泥土，一双筷子戳在土里，仓鼠半眯眼一脸一言难尽地撇着嘴，头顶悬浮三条尴尬竖线，脸颊微微鼓起。主体居中半身近景，置于浅咖啡橙圆角方形背景框内，暖棕与奶白配色，柔和顶光，二维粗描边贴纸插画，画面中没有任何文字，高清，1:1。',
  },
  {
    id: 'cat-fortune',
    moodId: 'lucky',
    sceneTag: '收到',
    title: '招财橘猫｜拟人',
    caption: '铃一响，钱到账',
    usage: '发薪日、收到转账时的招财宣言',
    visualGag: '招财猫姿势橘猫举铃，眼睛变星星',
    mechanism: '拟人',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/28e3dbcfaaea.png',
    prompt:
      '一只圆滚滚的橘白虎斑猫，橘色条纹清晰，摆出经典招财猫坐姿，一只爪子举着一只金色小铃铛，另一只爪子抱着一只红色小福袋，眼睛变成亮晶晶的星星形状，咧嘴大笑，脸颊泛红，头顶悬浮两枚发光小金币，身边环绕金色光点。主体居中全身近景，置于浅红金圆角方形背景框内，暖橘与亮金配色，喜庆明快光线，二维粗描边贴纸插画，画面中没有任何文字，高清，1:1。',
  },
  {
    id: 'cat-fortune-2',
    moodId: 'lucky',
    sceneTag: '收到',
    title: '招财橘猫｜拟人',
    caption: '好运已签收',
    usage: '接住好运、晒小确幸的认证回复',
    visualGag: '招财猫姿势橘猫举铃，眼睛变星星',
    mechanism: '拟人',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/28e3dbcfaaea.png',
    prompt:
      '一只圆滚滚的橘白虎斑猫，橘色条纹清晰，摆出经典招财猫坐姿，一只爪子举着一只金色小铃铛，另一只爪子抱着一只红色小福袋，眼睛变成亮晶晶的星星形状，咧嘴大笑，脸颊泛红，头顶悬浮两枚发光小金币，身边环绕金色光点。主体居中全身近景，置于浅红金圆角方形背景框内，暖橘与亮金配色，喜庆明快光线，二维粗描边贴纸插画，画面中没有任何文字，高清，1:1。',
  },
  {
    id: 'bunny-jump',
    moodId: 'happy',
    sceneTag: '开心',
    title: '起飞小兔｜夸张',
    caption: '快乐到起飞',
    usage: '周五下班、收到好消息的起飞瞬间',
    visualGag: '小兔腾空欢呼，彩带纸屑环绕',
    mechanism: '夸张',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/84c5e5e91151.png',
    prompt:
      '一只雪白的圆脸小兔，两只长耳朵向后飞扬，闭眼张嘴开心欢呼，双手张开成 V 形，双脚离地腾空跳起，身体周围环绕彩色纸屑彩带和三四颗星星，脸部粉色腮红，头顶一道上升的动线弧。主体居中全身近景，置于浅粉紫圆角方形背景框内，奶白与亮粉配色，明快光线，二维粗描边贴纸插画，画面中没有任何文字，高清，1:1。',
  },
  {
    id: 'bunny-jump-2',
    moodId: 'happy',
    sceneTag: '开心',
    title: '起飞小兔｜夸张',
    caption: '今天我请客',
    usage: '心情好到想请全世界的豪横时刻',
    visualGag: '小兔腾空欢呼，彩带纸屑环绕',
    mechanism: '夸张',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/84c5e5e91151.png',
    prompt:
      '一只雪白的圆脸小兔，两只长耳朵向后飞扬，闭眼张嘴开心欢呼，双手张开成 V 形，双脚离地腾空跳起，身体周围环绕彩色纸屑彩带和三四颗星星，脸部粉色腮红，头顶一道上升的动线弧。主体居中全身近景，置于浅粉紫圆角方形背景框内，奶白与亮粉配色，明快光线，二维粗描边贴纸插画，画面中没有任何文字，高清，1:1。',
  },

  // ============ 第五批：专属贴纸同图配文补齐（换配文不换图专用） ============
  {
    id: 'cat-zen-crash-2',
    moodId: 'breakdown',
    sceneTag: '崩溃',
    title: '表面镇定橘猫｜反差',
    caption: '在忙，但没忙什么',
    usage: '被问进度时的体面搪塞',
    visualGag: '橘猫单手托腮半眯眼，文件堆成山',
    mechanism: '反差',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/e8e41145db75.png',
    prompt: '一只圆滚滚的橘白猫，穿着明显偏大的白色衬衫，单手托腮半眯眼，嘴角僵硬下撇，眼神空洞失去高光；桌上堆满文件和三个空咖啡杯。主体大特写居中、占画面约八成，奶油黄背景色块铺满画幅四边，奶油黄与灰蓝配色，柔和顶光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'cat-offline-2',
    moodId: 'breakdown',
    sceneTag: '崩溃',
    title: '大脑离线橘猫｜拟人',
    caption: '刚才走神了，请重问',
    usage: '开会走神被点名重述时用',
    visualGag: '橘猫头顶断电图标，眼神放空',
    mechanism: '拟人',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/d3e93b0e26a1.png',
    prompt: '一只圆滚滚的橘白猫，穿着白色衬衫，双爪扶额，眼睛失去高光呈放空圆点状，头顶悬浮一个加载中的转圈图标；背景简化。主体居中半身近景，奶油黄与灰蓝配色，柔和顶光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'box-panic-run-2',
    moodId: 'breakdown',
    sceneTag: '崩溃',
    title: '慌张纸箱人｜夸张',
    caption: '堵车也想飞过去',
    usage: '赶路回消息的极限表态',
    visualGag: '纸箱小人狂奔，速度线拉满',
    mechanism: '夸张',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/f5daca6b8748.png',
    prompt: '一个方方正正的纸箱拟人小人，长着小手小脚，大眼睛睁圆，眉毛下垂，嘴角微张冒汗，四肢大幅摆动呈狂奔姿态，身后拉出速度线，周围点缀汗滴符号。主体居中全身近景，背景浅绿简化，暖橙与浅棕配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'box-ohno-2',
    moodId: 'breakdown',
    sceneTag: '崩溃',
    title: '事态不对纸箱人｜夸张',
    caption: '闹钟它自己先响的',
    usage: '早上睁眼看到时间的甩锅',
    visualGag: '纸箱小人急刹回头，惊出冷汗',
    mechanism: '夸张',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/79633b83a369.png',
    prompt: '一个方方正正的纸箱拟人小人，长着小手小脚，大眼睛瞪圆，嘴巴张成 O 形，额头一滴大汗，身体急停后仰，脚下扬起尘土线条。主体居中全身近景，背景浅绿简化，暖橙与浅棕配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'bear-lie-phone-2',
    moodId: 'chill',
    sceneTag: '摆烂',
    title: '已读不回小熊｜反差',
    caption: '手机不离手，人不出门',
    usage: '周末宅家的官宣口径',
    visualGag: '小熊赖在被窝里举着手机',
    mechanism: '反差',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/fcea47bbd33c.png',
    prompt: '一只圆脸棕色小熊，穿着黄色格子睡衣躺在床上盖着被子，一只爪子举着手机，半眯眼嘴巴微嘟，脸颊有红晕，表情慵懒淡定。主体大特写居中、占画面约八成，暖黄背景色块铺满画幅四边，暖黄与奶油白配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'bear-five-min-2',
    moodId: 'chill',
    sceneTag: '摆烂',
    title: '再躺五分钟小熊｜自嘲',
    caption: '被窝封印，解咒失败',
    usage: '怎么叫都叫不起的回应',
    visualGag: '小熊缩进被子只露耳朵',
    mechanism: '自嘲',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/560f2975d110.png',
    prompt: '一只圆脸棕色小熊，穿着黄色格子睡衣，整个人缩进被子里，被子拉到头顶只露出两只小耳朵和一撮呆毛，闭眼装睡，被子边缘露出手机一角。被窝团大特写居中、占画面约八成，暖黄背景色块铺满画幅四边，暖黄与奶油白配色，柔和晨光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'cat-no-work-2',
    moodId: 'chill',
    sceneTag: '摆烂',
    title: '拒绝营业橘猫｜潜台词',
    caption: '今日菜单：什么都不做',
    usage: '拒绝安排的佛系宣言',
    visualGag: '橘猫把工牌扣在桌上，后仰摊平',
    mechanism: '潜台词',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/ffd87e955307.png',
    prompt: '一只圆滚滚的橘白猫，穿着白色衬衫，一条胳膊向后舒展摊在椅背上，身体放松后仰，眼睛半闭嘴角上扬带点得意，另一只爪子把一张工牌扣在桌面上。主体居中半身近景，背景简化，奶油黄与灰蓝配色，柔和顶光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'dumpling-nibble-2',
    moodId: 'wronged',
    sceneTag: '道歉',
    title: '被夹小笼包｜拟人',
    caption: '别捏，会漏气',
    usage: '被调侃被捏脸时的求饶',
    visualGag: '小笼包被筷子夹起，委屈脸',
    mechanism: '拟人',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/6b2aaf475c25.png',
    prompt: '一个白白胖胖的拟人小笼包，长着可爱脸蛋和粉色腮红，眉毛下垂呈八字，嘴巴瘪成委屈的弧形，头顶被一双筷子轻轻夹住，头顶悬浮一个感叹号；旁边汤碗里还泡着一个同伴小笼包。主体大特写居中、占画面约七成，奶白圆角底板铺满画幅、四角圆润，奶白与浅棕配色，柔和暖光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'dumpling-letme-2',
    moodId: 'wronged',
    sceneTag: '拒绝',
    title: '求放过小笼包｜反转',
    caption: '让我缓缓，再答复',
    usage: '不想立刻答应的拖延战术',
    visualGag: '小笼包双手合十，眼神闪躲',
    mechanism: '反转',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/223085a0460c.png',
    prompt: '一个白白胖胖的拟人小笼包，双手合十举过头顶作恳求状，眼睛小心翼翼看向一侧，眉毛下垂，嘴巴微瘪，脸颊泛红。主体居中近景，背景简化，奶白与浅棕配色，柔和暖光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'hamster-gold-rain-2',
    moodId: 'lucky',
    sceneTag: '开心',
    title: '金币雨仓鼠｜错位',
    caption: '泼天的富贵轮到我了',
    usage: '意外之财到手的嘚瑟',
    visualGag: '仓鼠被金币雨砸中，瞪圆眼睛',
    mechanism: '错位',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/56884334bfd4.png',
    prompt: '一只金黄色的小仓鼠，穿着蓝色背带裤，脸颊白白胖胖，眼睛瞪得大大的，嘴巴张成 O 形，双手捧着金币，周围金币漫天飞舞下落，表情惊喜又不知所措。主体大特写居中、占画面约八成，金币雨不超出底板边缘，暖黄与浅蓝配色，明快光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'cat-done-work-2',
    moodId: 'happy',
    sceneTag: '收到',
    title: '下班橘猫｜反差',
    caption: '今天的班就上到这里',
    usage: '准点关机、宣告下线的底气',
    visualGag: '橘猫拎包甩门，嘴角上扬',
    mechanism: '反差',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/4b997a0edb92.png',
    prompt: '一只圆滚滚的橘白猫，穿着白色衬衫，一只爪子拎着小方包大步流星，另一只爪子向后挥手告别，嘴角大幅度上扬，眼睛弯成月牙，身后是一道敞开的门。主体居中全身近景，背景简化，奶油黄与灰蓝配色，傍晚暖光，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'box-gift-run-2',
    moodId: 'happy',
    sceneTag: '催促',
    title: '飞速纸箱人｜错位',
    caption: '人在电梯，门已关',
    usage: '被催到极限时的花式回执',
    visualGag: '纸箱人自带尾焰狂奔',
    mechanism: '错位',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/a7e9c8eacfb7.png',
    prompt: '一个方方正正的纸箱拟人小人，长着小手小脚，眼睛炯炯有神充满干劲，嘴角上扬咧嘴笑，四肢摆出冲刺姿势狂奔，身后拖出速度线和两条小小的火箭尾焰，脚边扬起尘土。主体居中全身近景，背景浅绿简化，暖橙与浅棕配色，明快光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'bunny-shock-repeat',
    moodId: 'wronged',
    sceneTag: '震惊',
    title: '惊掉耳朵兔｜夸张',
    caption: '瓜太大了，我先坐稳',
    usage: '听到大瓜的第一反应',
    visualGag: '白兔瞪圆眼，耳朵竖成天线',
    mechanism: '夸张',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/b3405999e73d.png',
    prompt: '一只白色小兔，双眼瞪得滚圆，嘴巴张成大 O 形，两只长耳朵竖直立起像天线，一只爪子抬在胸前，周围点缀两三个感叹号。主体居中半身近景，背景淡青简化，奶白与浅灰配色，明亮光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'capy-chill-stare-2',
    moodId: 'chill',
    sceneTag: '震惊',
    title: '淡定水豚｜反差',
    caption: '就这？我见过更大的',
    usage: '云淡风轻的万能回复',
    visualGag: '水豚叼草面无表情',
    mechanism: '反差',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/a55c5677a8bf.png',
    prompt: '一只圆滚滚的水豚，嘴里叼着一根绿色小草，双眼半睁面无表情，嘴角平直，头顶右上角悬浮一滴小小的冷静汗珠，姿态放松。主体居中半身近景，背景奶油色简化，暖棕与奶白配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'panda-smug-sofa-2',
    moodId: 'happy',
    sceneTag: '宠溺',
    title: '得意熊猫｜反差',
    caption: '我惯的，怎么了',
    usage: '护短名场面的底气宣言',
    visualGag: '熊猫瘫沙发叉腰得意笑',
    mechanism: '反差',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/44d25c7a5743.png',
    prompt: '一只圆滚滚的黑白熊猫，舒舒服服瘫坐在橙色沙发上，双手叉腰，眉毛得意上挑，咧嘴大笑，下巴微抬。主体居中半身近景，背景奶油色简化，黑白与暖橙配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'shiba-tears-again',
    moodId: 'wronged',
    sceneTag: '道歉',
    title: '流泪柴犬｜拟人',
    caption: '下次还敢，但今天先怂',
    usage: '屡教不改的真诚认怂',
    visualGag: '柴犬两行宽面条泪，嘴角波浪线',
    mechanism: '拟人',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/ab3c55cafb98.png',
    prompt: '一只金黄柴犬，双眼流下两行夸张的宽面条眼泪，眉毛下垂成八字，嘴角向下撇，爪子捂脸的一半，表情委屈到极点。主体居中半身近景，背景淡蓝简化，暖黄与浅灰配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'capy-fake-smile-2',
    moodId: 'chill',
    sceneTag: '阴阳',
    title: '假笑水豚｜潜台词',
    caption: '我没事，真的没事',
    usage: '强颜欢笑时的口是心非',
    visualGag: '水豚营业假笑，太阳穴冒青筋',
    mechanism: '潜台词',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/87ac551038bc.png',
    prompt: '一只圆滚滚的水豚，嘴角努力上扬挤出僵硬的营业假笑，但太阳穴位置悬浮一个漫画式青筋符号，双眼半睁无光，嘴里还叼着一根小草。主体居中半身近景，背景奶油色简化，暖棕与奶白配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
  {
    id: 'panda-nice-say-2',
    moodId: 'chill',
    sceneTag: '阴阳',
    title: '礼貌熊猫｜反转',
    caption: '好棒，给你鼓掌',
    usage: '敷衍捧场的礼貌掌声',
    visualGag: '熊猫鼓掌但眼神放空',
    mechanism: '反转',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/3b0cf274de5d.png',
    prompt: '一只黑白熊猫，双手合在一起做出礼貌鼓掌的姿势，但双眼完全放空呈死鱼眼状态，嘴角勉强上扬，头顶悬浮一个省略号。主体居中半身近景，背景淡灰简化，黑白与浅灰配色，柔和光线，二维粗描边贴纸插画，底部预留一行文案空间，高清，1:1。',
  },
];

/** DIY 工坊装饰贴纸（自拍表情合成叠加用） */
export interface DecorSticker {
  id: string;
  label: string;
  image: string;
}

export const DECOR_STICKERS: DecorSticker[] = [
  {
    id: 'deco-heart',
    label: '爱心',
    image:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/a5ea21d5f120.png',
  },
  {
    id: 'deco-star',
    label: '星星',
    image:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/eee3c91d4d63.png',
  },
  {
    id: 'deco-angry',
    label: '爆怒',
    image:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/406b48fd9e36.png',
  },
  {
    id: 'deco-bow',
    label: '蝴蝶结',
    image:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/f9a1565b162f.png',
  },
  {
    id: 'deco-thunder',
    label: '闪电',
    image:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/0c865502329d.png',
  },
  {
    id: 'deco-crown',
    label: '皇冠',
    image:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/87ce30f3fd0e.png',
  },
  {
    id: 'deco-rainbow',
    label: '彩虹',
    image:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/0edd58d9e744.png',
  },
  {
    id: 'deco-cloud',
    label: '云朵',
    image:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/b522d0f3dec0.png',
  },
  {
    id: 'deco-flame',
    label: '火焰',
    image:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/8cb5a191fe62.png',
  },
  {
    id: 'deco-coffee',
    label: '咖啡',
    image:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/0d7532b7348c.png',
  },
  {
    id: 'deco-tear',
    label: '泪滴',
    image:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/127c098c0c04.png',
  },
  {
    id: 'deco-sparkle',
    label: '光芒',
    image:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/dae31e32ee6a.png',
  },
];

/** DIY 工坊示例照片（无自拍时的试玩素材） */
export const DIY_SAMPLE_PHOTO =
  'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/imagex-q75/85dcf34a7e8b.jpg';

/** 动态表情包（工厂 AI 生成短循环动图）：AI 生成的循环短视频 + 封面帧 + 二次创作基底贴纸 */
export interface AnimatedMeme {
  id: string;
  /** 情绪维度（与卡片情绪一致） */
  moodId: string;
  /** 款名 + 机制 */
  title: string;
  /** 主配文 */
  caption: string;
  /** 使用场景 */
  usage: string;
  /** 动图视频地址（4s 循环 mp4） */
  videoUrl: string;
  /** 封面帧（视频首帧 jpg，用作 video poster 与列表缩略） */
  coverImage: string;
  /** 二次创作基底贴纸（静态 1:1 贴纸图，进 DIY 工坊加工） */
  stickerImage: string;
  /** 动态创意一句话 */
  motionGag: string;
}

export const ANIMATED_MEMES: AnimatedMeme[] = [
  {
    id: 'gif-coffee-crash',
    moodId: 'breakdown',
    title: '咖啡续命橘猫｜反差',
    caption: '表面平静，内心崩溃',
    usage: '被追问进度、强撑镇定时发',
    videoUrl:
      'https://lf-aihub.douyinvod.com/obj/developer/card_7710648780945099547_ext/dbcdbe9f7a23.mp4',
    coverImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/2b2fc30fbe5e.png',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/2b2fc30fbe5e.png',
    motionGag: '橘猫喝咖啡喝到一半瞳孔地震，头顶滋滋冒蒸汽',
  },
  {
    id: 'gif-box-dash',
    moodId: 'breakdown',
    title: '原地狂奔纸箱人｜夸张',
    caption: '马上到！马上！',
    usage: '迟到路上、被突然点名时发',
    videoUrl:
      'https://lf-aihub.douyinvod.com/obj/developer/card_7710648780945099547_ext/dd0cf598e709.mp4',
    coverImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/816084a43dd3.png',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/816084a43dd3.png',
    motionGag: '纸箱小人在原地疯狂小碎步，汗滴与速度线拉满',
  },
  {
    id: 'gif-capy-float',
    moodId: 'chill',
    title: '泳池漂浮水豚｜松弛',
    caption: '已读，但人已躺平',
    usage: '不想动、拒绝加班时发',
    videoUrl:
      'https://lf-aihub.douyinvod.com/obj/developer/card_7710648780945099547_ext/3356e3e4c0ec.mp4',
    coverImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/14d4a863251d.png',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/14d4a863251d.png',
    motionGag: '水豚趴泳圈上随水波轻轻起伏，头顶 ZZZ 缓缓冒出',
  },
  {
    id: 'gif-rich-cat',
    moodId: 'lucky',
    title: '金币闪闪橘猫｜得意',
    caption: '工资到账！发财了！',
    usage: '发工资、抢到红包时发',
    videoUrl:
      'https://lf-aihub.douyinvod.com/obj/developer/card_7710648780945099547_ext/770f0e8f634b.mp4',
    coverImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/65e4541fdaa6.png',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/65e4541fdaa6.png',
    motionGag: '橘猫抱钱袋眼睛变星星，金币粒子不断向上飘',
  },
  {
    id: 'gif-dog-teary',
    moodId: 'wronged',
    title: '眼泪汪汪小柴犬｜可怜',
    caption: '我真的知道错了',
    usage: '道歉、卖惨求原谅时发',
    videoUrl:
      'https://lf-aihub.douyinvod.com/obj/developer/card_7710648780945099547_ext/6a80436f4714.mp4',
    coverImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/6df32a804e8d.png',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/6df32a804e8d.png',
    motionGag: '小柴犬先无辜眨眼再瘪嘴落泪，头顶飘小雨滴',
  },
  {
    id: 'gif-bunny-like',
    moodId: 'happy',
    title: '疯狂点赞小兔｜开心',
    caption: '嘿嘿，被夸了',
    usage: '被夸、收到好消息时发',
    videoUrl:
      'https://lf-aihub.douyinvod.com/obj/developer/card_7710648780945099547_ext/9cfda10dad94.mp4',
    coverImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/4105509220a0.png',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/4105509220a0.png',
    motionGag: '小兔举手机疯狂戳屏点赞，爱心粒子不断飘出',
  },
  {
    id: 'gif-broke-cat',
    moodId: 'broke',
    title: '捂紧钱包橘猫｜心碎',
    caption: '穷得很稳定',
    usage: '月底吃土、看到账单时发',
    videoUrl:
      'https://lf-aihub.douyinvod.com/obj/developer/card_7710648780945099547_ext/e5a978bdfa2a.mp4',
    coverImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/01a90f920a63.png',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/01a90f920a63.png',
    motionGag: '橘猫捂钱袋警惕张望，看到账单瞬间石化',
  },
  {
    id: 'gif-panda-lazy',
    moodId: 'chill',
    title: '工位瘫睡熊猫｜摆烂',
    caption: '今天不营业，明天再说',
    usage: '想下班、周一上班时发',
    videoUrl:
      'https://lf-aihub.douyinvod.com/obj/developer/card_7710648780945099547_ext/a440f809a651.mp4',
    coverImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/7562cc6dadaa.png',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/7562cc6dadaa.png',
    motionGag: '熊猫瘫在工位椅上打转滑行，气泡「明天再说」缓缓冒出',
  },
  // ============ 热门形象动图（第二期：网络热梗角色专场，形象与热门表情包专区一致） ============
  {
    id: 'gif-capy-dance',
    moodId: 'happy',
    title: '跳舞噜噜｜开心',
    caption: '噜噜开始营业',
    usage: '心情好、开工营业时发',
    videoUrl:
      'https://lf-aihub.douyinvod.com/obj/developer/card_7710648780945099547_ext/ee39fd32bfd7.mp4',
    coverImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/imagex-q75/fce58519ac88.png',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/imagex-q75/fce58519ac88.png',
    motionGag: '水豚噜噜扭腰摆爪跳噜噜舞，头顶橘子一颠一颠',
  },
  {
    id: 'gif-capy-onsen',
    moodId: 'chill',
    title: '温泉噜噜｜松弛',
    caption: '泡着呢，勿扰',
    usage: '休息中、不想被打扰时发',
    videoUrl:
      'https://lf-aihub.douyinvod.com/obj/developer/card_7710648780945099547_ext/39bca199443d.mp4',
    coverImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/imagex-q75/469851947c58.png',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/imagex-q75/469851947c58.png',
    motionGag: '水豚噜噜泡温泉随水波起伏，热气泡泡缓缓上升',
  },
  {
    id: 'gif-labubu-rich',
    moodId: 'lucky',
    title: '暴富拉布布｜得意',
    caption: '暴富啦',
    usage: '发工资、收到红包时发',
    videoUrl:
      'https://lf-aihub.douyinvod.com/obj/developer/card_7710648780945099547_ext/0d9661c05941.mp4',
    coverImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/b4cea5bf0051.png',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/b4cea5bf0051.png',
    motionGag: '拉布布抱紧金币开心摇晃，金币缓缓飘落',
  },
  {
    id: 'gif-lulu-eat',
    moodId: 'happy',
    title: '干饭lulu猪｜满足',
    caption: '干饭第一名',
    usage: '开饭、炫饭时发',
    videoUrl:
      'https://lf-aihub.douyinvod.com/obj/developer/card_7710648780945099547_ext/0c91415714f8.mp4',
    coverImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/imagex-q75/6205fb45ae72.png',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/imagex-q75/6205fb45ae72.png',
    motionGag: 'lulu猪端碗开饭，扒一口抬头憨笑',
  },
  {
    id: 'gif-dog-sad',
    moodId: 'wronged',
    title: '委屈狗狗｜可怜',
    caption: '不是我干的',
    usage: '被误会、认怂求原谅时发',
    videoUrl:
      'https://lf-aihub.douyinvod.com/obj/developer/card_7710648780945099547_ext/7f19aae55b12.mp4',
    coverImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/3d9904ce4d5e.png',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/3d9904ce4d5e.png',
    motionGag: '狗狗泪汪汪大眼睛一眨一眨，委屈巴巴看着你',
  },
  {
    id: 'gif-cat-puff',
    moodId: 'breakdown',
    title: '炸毛猫猫｜炸毛',
    caption: '莫挨老子',
    usage: '生气、想哈气时发',
    videoUrl:
      'https://lf-aihub.douyinvod.com/obj/developer/card_7710648780945099547_ext/0f5893f035f5.mp4',
    coverImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/imagex-q75/bee9f9430235.png',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/imagex-q75/bee9f9430235.png',
    motionGag: '猫猫全身炸毛哈气，前爪快速拍打警告',
  },
  {
    id: 'gif-kangaroo-cash',
    moodId: 'lucky',
    title: '数钱袋鼠｜暴富',
    caption: '跑单王',
    usage: '晒收入、赚到了时发',
    videoUrl:
      'https://lf-aihub.douyinvod.com/obj/developer/card_7710648780945099547_ext/ce16ac65c2b2.mp4',
    coverImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/24367d3a6d36.png',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/24367d3a6d36.png',
    motionGag: '袋鼠抱紧金币，金币叮叮当当地飘出',
  },
  {
    id: 'gif-fish-slack',
    moodId: 'chill',
    title: '躺平大肥鱼｜摆烂',
    caption: '服务器宕机了',
    usage: '想躺平、摸鱼充电时发',
    videoUrl:
      'https://lf-aihub.douyinvod.com/obj/developer/card_7710648780945099547_ext/63dbffdf487e.mp4',
    coverImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/6da67b485b45.png',
    stickerImage:
      'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/6da67b485b45.png',
    motionGag: '大肥鱼趴地吹泡泡充能，迷迷糊糊睁眼还没睡醒',
  },
];

/** 热门表情包（网络热梗风原创潮玩贴纸，按形象分类展示） */
export interface HotMeme {
  id: string;
  /** 形象分类（与 HOT_CATEGORIES 对应） */
  category: string;
  /** 贴纸插画地址 */
  stickerImage: string;
  /** 表情配文（表情包梗） */
  caption: string;
  /** 一句话梗点 */
  vibe: string;
}

/** 热门表情包形象分类：按网络热度排序 */
export const HOT_CATEGORIES = [
  '水豚噜噜',
  '拉布布',
  '奶龙',
  'lulu猪',
  '美团袋鼠',
  '大肥鱼',
  '搞怪猫猫',
  '狗狗',
] as const;

const HOT_IMG_BASE =
  'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/imagex-q75/'

export const HOT_MEMES: HotMeme[] = [
  // ============ 水豚噜噜 ============
  {
    id: 'hot-capy-dance',
    category: '水豚噜噜',
    stickerImage: 'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/imagex-q75/fce58519ac88.png',
    caption: '噜噜开始营业',
    vibe: '谁在学噜跳舞',
  },
  {
    id: 'hot-capy-onsen',
    category: '水豚噜噜',
    stickerImage: 'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/imagex-q75/469851947c58.png',
    caption: '泡着呢，勿扰',
    vibe: '温泉噜噜含橘量超标',
  },
  {
    id: 'hot-capy-pat',
    category: '水豚噜噜',
    stickerImage: `${HOT_IMG_BASE}c50bb95553d9.jpeg`,
    caption: '再摸一下',
    vibe: '摸头杀瞬间的顺从',
  },
  {
    id: 'hot-capy-cheers',
    category: '水豚噜噜',
    stickerImage: `${HOT_IMG_BASE}92097a7d8d53.jpeg`,
    caption: '奶茶续命',
    vibe: '干杯，明天再说',
  },
  {
    id: 'hot-capy-flat',
    category: '水豚噜噜',
    stickerImage: `${HOT_IMG_BASE}0e65ff07a705.jpeg`,
    caption: '躺平噜',
    vibe: '四脚朝天式摆烂',
  },
  {
    id: 'hot-capy-shock',
    category: '水豚噜噜',
    stickerImage: `${HOT_IMG_BASE}f982af8f23c0.jpeg`,
    caption: '噜噜吓噜了',
    vibe: '橘子掉了级别的震惊',
  },
  {
    id: 'hot-capy-avatar',
    category: '水豚噜噜',
    stickerImage: 'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/imagex-q75/aa82279de272.png',
    caption: '看你噜',
    vibe: '呆萌大脸凝视中',
  },
  // ============ 拉布布 ============
  {
    id: 'hot-labubu-hip',
    category: '拉布布',
    stickerImage: `${HOT_IMG_BASE}a104b35bbb22.png`,
    caption: '一般般啦',
    vibe: '小怪兽的凡尔赛',
  },
  {
    id: 'hot-labubu-grin',
    category: '拉布布',
    stickerImage: `${HOT_IMG_BASE}bfbb778b6881.png`,
    caption: '略略略',
    vibe: '坏笑程度堪比黄毛',
  },
  {
    id: 'hot-labubu-rich',
    category: '拉布布',
    stickerImage: 'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/b4cea5bf0051.png',
    caption: '暴富啦',
    vibe: '抱着金币不撒手',
  },
  {
    id: 'hot-labubu-flat',
    category: '拉布布',
    stickerImage: `${HOT_IMG_BASE}8d01b8042e97.png`,
    caption: '不想营业',
    vibe: '四仰八叉的摆烂怪',
  },
  // ============ 奶龙 ============
  {
    id: 'hot-nailong-happy',
    category: '奶龙',
    stickerImage: 'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/ce0823df4660.png',
    caption: '奶龙出击',
    vibe: '今天也是元气满满',
  },
  {
    id: 'hot-nailong-confused',
    category: '奶龙',
    stickerImage: 'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/d4fdd4bc4fb3.png',
    caption: '就这？',
    vibe: '小小的脑袋大大的疑惑',
  },
  {
    id: 'hot-nailong-slack',
    category: '奶龙',
    stickerImage: 'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/imagex-q75/96f81932d698.png',
    caption: '躺了，勿扰',
    vibe: '摆烂是奶龙的必修课',
  },
  {
    id: 'hot-labubu-cry',
    category: '拉布布',
    stickerImage: `${HOT_IMG_BASE}9e745ab353de.png`,
    caption: '呜呜呜',
    vibe: '眼泪汪汪的毛绒怪兽',
  },
  {
    id: 'hot-labubu-ask',
    category: '拉布布',
    stickerImage: `${HOT_IMG_BASE}80610b7772a9.png`,
    caption: '啊？',
    vibe: '歪头杀式疑问',
  },
  // ============ 奶龙 ============
  {
    id: 'hot-nailong-tease',
    category: '奶龙',
    stickerImage: `${HOT_IMG_BASE}d0160f81d86e.png`,
    caption: '嘿嘿嘿',
    vibe: '憋不住的坏笑',
  },
  {
    id: 'hot-nailong-rich',
    category: '奶龙',
    stickerImage: `${HOT_IMG_BASE}e0dd10c86b54.png`,
    caption: '一夜暴富了',
    vibe: '抱金不撒手的奶龙',
  },
  {
    id: 'hot-nailong-hug',
    category: '奶龙',
    stickerImage: `${HOT_IMG_BASE}df699386c071.png`,
    caption: '抱一个嘛',
    vibe: '委屈巴巴求贴贴',
  },
  {
    id: 'hot-nailong-cry',
    category: '奶龙',
    stickerImage: `${HOT_IMG_BASE}9e3ab61fca81.png`,
    caption: '哇的一声哭出来',
    vibe: '奶龙的眼泪不值钱',
  },
  // ============ lulu猪 ============
  {
    id: 'hot-lulu-heart',
    category: 'lulu猪',
    stickerImage: `${HOT_IMG_BASE}bc51d580b672.png`,
    caption: '给你比个心',
    vibe: '今天也是爱你的猪猪',
  },
  {
    id: 'hot-lulu-eat',
    category: 'lulu猪',
    stickerImage: 'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/imagex-q75/6205fb45ae72.png',
    caption: '开炫罐头',
    vibe: '干饭猪猪炫饭第一名',
  },
  {
    id: 'hot-lulu-angry',
    category: 'lulu猪',
    stickerImage: `${HOT_IMG_BASE}b3fe2b2080da.png`,
    caption: '气鼓鼓哼唧唧',
    vibe: '哄不好的小猪脾气',
  },
  {
    id: 'hot-lulu-sleep',
    category: 'lulu猪',
    stickerImage: `${HOT_IMG_BASE}0273f0fe4f70.png`,
    caption: '困了困了',
    vibe: '一秒入睡的神级选手',
  },
  // ============ 美团袋鼠 ============
  {
    id: 'hot-kangaroo-sprint',
    category: '美团袋鼠',
    stickerImage: `${HOT_IMG_BASE}ae68425875da.png`,
    caption: '马上到！',
    vibe: '超时边缘的疯狂狂奔',
  },
  {
    id: 'hot-kangaroo-salute',
    category: '美团袋鼠',
    stickerImage: `${HOT_IMG_BASE}eccbdcdb4426.png`,
    caption: '收到安排',
    vibe: '呆滞脸秒回好评',
  },
  {
    id: 'hot-kangaroo-badrate',
    category: '美团袋鼠',
    stickerImage: `${HOT_IMG_BASE}a2e1e2ada985.png`,
    caption: '差评？!',
    vibe: '呆滞小眼瞬间瞪圆',
  },
  {
    id: 'hot-kangaroo-cash',
    category: '美团袋鼠',
    stickerImage: 'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/24367d3a6d36.png',
    caption: '跑单王',
    vibe: '月入过万鼠鼠暴富',
  },
  {
    id: 'hot-kangaroo-rest',
    category: '美团袋鼠',
    stickerImage: `${HOT_IMG_BASE}d043684722b2.png`,
    caption: '不接单了',
    vibe: '众包鼠鼠的摆烂瞬间',
  },
  {
    id: 'hot-kangaroo-far',
    category: '美团袋鼠',
    stickerImage: `${HOT_IMG_BASE}2df777273b40.png`,
    caption: '这单有点远',
    vibe: '地址在几环外啊',
  },
  // ============ 大肥鱼 ============
  {
    id: 'hot-fish-think',
    category: '大肥鱼',
    stickerImage: `${HOT_IMG_BASE}df9caa7d6c1b.png`,
    caption: '深度思考中',
    vibe: '大数据量推理的样子',
  },
  {
    id: 'hot-fish-shock',
    category: '大肥鱼',
    stickerImage: `${HOT_IMG_BASE}4a8ffd4f6e6e.png`,
    caption: '我成大肥鱼了？',
    vibe: '认出自己时的瞳孔地震',
  },
  {
    id: 'hot-fish-brag',
    category: '大肥鱼',
    stickerImage: `${HOT_IMG_BASE}ae4d5ca7d4ff.png`,
    caption: '吐泡泡玩',
    vibe: '推理完毕开始摸鱼',
  },
  {
    id: 'hot-fish-sad',
    category: '大肥鱼',
    stickerImage: `${HOT_IMG_BASE}22eb4064cede.png`,
    caption: '我尽力了',
    vibe: '生成不出答案的委屈',
  },
  {
    id: 'hot-fish-jump',
    category: '大肥鱼',
    stickerImage: 'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/ebe99240d82b.png',
    caption: '接住了！',
    vibe: '这条鱼今天很兴奋',
  },
  {
    id: 'hot-fish-slack',
    category: '大肥鱼',
    stickerImage: 'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/6da67b485b45.png',
    caption: '服务器宕机了',
    vibe: '算力不足躺平充能',
  },
  // ============ 搞怪猫猫 ============
  {
    id: 'hot-cat-eyeroll',
    category: '搞怪猫猫',
    stickerImage: `${HOT_IMG_BASE}d5027095cf2c.png`,
    caption: '就这？',
    vibe: '白眼翻到后脑勺',
  },
  {
    id: 'hot-cat-puff',
    category: '搞怪猫猫',
    stickerImage: 'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/imagex-q75/bee9f9430235.png',
    caption: '莫挨老子',
    vibe: '炸毛哈气双倍防御',
  },
  {
    id: 'hot-cat-shy',
    category: '搞怪猫猫',
    stickerImage: `${HOT_IMG_BASE}8cb71834e2c0.png`,
    caption: '歪头看看你',
    vibe: '无辜大眼卖萌中',
  },
  {
    id: 'hot-cat-laugh',
    category: '搞怪猫猫',
    stickerImage: `${HOT_IMG_BASE}1799d849ec02.png`,
    caption: '哈哈哈哈哈',
    vibe: '笑到满地打滚',
  },
  // ============ 狗狗 ============
  {
    id: 'hot-dog-wag',
    category: '狗狗',
    stickerImage: `${HOT_IMG_BASE}2898323837d5.png`,
    caption: '终于等到你',
    vibe: '尾巴摇出残影',
  },
  {
    id: 'hot-dog-sad',
    category: '狗狗',
    stickerImage: 'https://lf-aihub.douyinpic.com/obj/developer/card_7710648780945099547_ext/3d9904ce4d5e.png',
    caption: '不是我干的',
    vibe: '心虚到搓手手',
  },
  {
    id: 'hot-dog-guard',
    category: '狗狗',
    stickerImage: `${HOT_IMG_BASE}01a697fb4c0a.png`,
    caption: '护食警告',
    vibe: '离我饭碗远一点',
  },
  {
    id: 'hot-dog-shock',
    category: '狗狗',
    stickerImage: `${HOT_IMG_BASE}0f547d6220da.png`,
    caption: '不会吧？！',
    vibe: '当场瞪圆了狗眼',
  },
];


/** 卡内状态与按钮文案 */
export const FACTORY_COPY = {
  brandLine: '叮——表情包工厂开机',
  cardTitle: '表情包工厂开炉',
  cardSubtitle: '选个心情，出炉今天的表情包',
  loadingText: '工厂开机中…',
  errorText: '工厂机器打了个盹',
  retryText: '重新开机',
  bakeCta: '出炉',
  bakeAgainCta: '再出炉一张',
  swapCaptionCta: '换配文',
  swapDesignCta: '换一款',
  moodIntro: '选个心情，出炉今天的表情包',
  bakedHint: '点下方按钮继续换，更多款式在工厂主页',
} as const;
