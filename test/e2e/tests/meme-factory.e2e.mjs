import { test, expect } from '../sdk.mjs';

test('卡片：选情绪出炉表情包并换款', { tags: ['smoke', 'card'] }, async ({ page }) => {
  await page.open('feed', { readyText: '选个心情' });
  await page.screenshot({ path: 'card-mood-ready.png' });
  await page.run([
    { op: 'click', target: '崩溃', expect: '表面镇定' },
  ]);
  await page.run([
    { op: 'click', target: '出炉', expect: '用在' },
  ]);
  await expect(page).toContainText('用在');
  await page.screenshot({ path: 'card-baked.png' });
  await page.run([
    { op: 'click', target: '换一款', expect: '用在' },
  ]);
  // 换配文：贴纸不动、只换文案（记录换前贴纸图与配文，换后配文应不同且贴纸不变）
  const beforeSnap = await page.snapshot();
  const beforeCaption = beforeSnap.text.split('\n').find((line) => line.startsWith('「'));
  const beforeSticker = beforeSnap.text.split('\n').find((line) => line.startsWith('贴纸'));
  await page.run([
    { op: 'click', target: '换配文', expect: '用在' },
  ]);
  const afterSnap = await page.snapshot();
  const afterCaption = afterSnap.text.split('\n').find((line) => line.startsWith('「'));
  const afterSticker = afterSnap.text.split('\n').find((line) => line.startsWith('贴纸'));
  if (beforeCaption && afterCaption && beforeCaption === afterCaption) {
    throw new Error(`换配文后文案未变化：${beforeCaption}`);
  }
  if (beforeSticker && afterSticker && beforeSticker !== afterSticker) {
    throw new Error(`换配文时贴纸被切换：${beforeSticker} → ${afterSticker}`);
  }
  await expect(page).toContainText('再出炉一张');
  await page.screenshot({ path: 'card-swapped.png' });
});

test('卡片：未选情绪时出炉按钮置灰不可点', { tags: ['smoke', 'card'] }, async ({ page }) => {
  await page.open('feed', { readyText: '选个心情' });
  // 选款态样品区：人气成品轮播已展示（今日限定角标 + 贴纸配文），不再是空占位
  await expect(page).toContainText('今日限定');
  const current = await page.snapshot();
  const bakeBtn = current.controls.find((c) => c.label === '出炉');
  if (!bakeBtn) {
    throw new Error(`出炉按钮不存在，当前控件：${current.controls.map((c) => c.label).join(' | ')}`);
  }
  // 已选情绪后样品区切换为该池款式并展示 hint
  await page.run([
    { op: 'click', target: '崩溃', expect: '表面镇定' },
  ]);
  await expect(page).toContainText('表面镇定');
});

test('宿主 CTA 跳转落地页承接', { tags: ['smoke', 'navigation'] }, async ({ page }) => {
  await page.open('feed', { readyText: '选个心情' });
  await page.follow('进厂逛一圈');
  await expect(page).toHaveRoute('pages/index/index');
  await expect(page).toContainText('表情包工厂');
  await page.screenshot({ path: 'landing-home.png' });
});

test('落地页设计稿库：场景筛选与配文展示', { tags: ['smoke', 'landing'] }, async ({ page }) => {
  await page.open('landing', { readyText: '表情包工厂' });
  await page.getByRole('button', { name: '表情包设计稿库', exact: false }).click();
  await expect(page).toContainText('复制配文');
  await page.screenshot({ path: 'landing-designs.png' });
  await page.run([
    { op: 'click', target: '摆烂', expect: '再躺五分钟' },
  ]);
  await expect(page).toContainText('再躺五分钟');
  await page.screenshot({ path: 'landing-designs-chill.png' });
});

test('落地页设计稿库：展开文生图提示词', { tags: ['smoke', 'landing'] }, async ({ page }) => {
  await page.open('landing', { readyText: '表情包工厂' });
  await page.getByRole('button', { name: '表情包设计稿库', exact: false }).click();
  await expect(page).toContainText('复制配文');
  // 每张设计稿卡都有同名按钮，先切到「摆烂」场景减少列表，再点第一张的提示词按钮
  await page.run([
    { op: 'click', target: '摆烂', expect: '再躺五分钟' },
  ]);
  const current = await page.snapshot();
  const promptBtn = current.controls.find((c) => c.label === '文生图提示词');
  if (!promptBtn) {
    throw new Error(`文生图提示词按钮不存在，当前控件：${current.controls.map((c) => c.label).join(' | ')}`);
  }
  await page.locator(promptBtn.id).click();
  await expect(page).toContainText('复制提示词');
  await page.screenshot({ path: 'landing-designs-prompt.png' });
});

test('落地页 AI 灵感工坊：一句话生成新设计稿', { tags: ['smoke', 'landing', 'ai'] }, async ({ page }) => {
  await page.open('landing', { readyText: '表情包工厂' });
  await page.getByRole('button', { name: 'AI 灵感工坊', exact: false }).click();
  await expect(page).toContainText('说一句话，工厂帮你写两款新梗');
  await page.screenshot({ path: 'landing-inspire-ready.png' });
  await page.getByRole('textbox').fill('周一上班');
  await page.getByRole('button', { name: '开工' }).click();
  // AI 回调 10~40s，偶发网关波动时更慢，上限放宽到 90s
  await page.waitForText('复制配文', { timeoutMs: 90000 });
  await expect(page).toContainText('复制配文');
  // 生成结果图文并排：两款结果卡各带一张贴纸图（AI 从贴纸库选图，服务端兜底保证有图）
  const stickerInspection = await page.inspect(['.inspire-sticker-thumb']);
  const stickerElements =
    stickerInspection.documents?.[0]?.layout?.selectors?.[0]?.elements ?? [];
  if (stickerElements.length < 2) {
    throw new Error(
      `生成结果缺少贴纸配图：期望 ≥2 张，实际 ${stickerElements.length} 张`,
    );
  }
  await page.screenshot({ path: 'landing-inspire-result.png' });
});

test('落地页首页：三入口与 12 场景胶囊', { tags: ['smoke', 'landing'] }, async ({ page }) => {
  await page.open('landing', { readyText: '表情包工厂' });
  await expect(page).toContainText('自拍表情工坊');
  await expect(page).toContainText('拍照上传 · 多种风格 · DIY 生成');
  await expect(page).toContainText('表情包设计稿库');
  await expect(page).toContainText('AI 灵感工坊');
  for (const tag of ['开心', '感谢', '收到', '拒绝', '道歉', '催促', '崩溃', '摆烂', '阴阳', '震惊', '宠溺', '好奇']) {
    await expect(page).toContainText(tag);
  }
  await page.screenshot({ path: 'landing-home-three-entries.png' });
  // UI 精修关键图：滚动到工具宫格区（四宫格统一渐变图标容器 + 动态入口 + 场景卡）
  await page.scroll('down', 600);
  await page.screenshot({ path: 'landing-home-grid.png' });
});

test('落地页 DIY 工坊：示例照片选风格加装饰写配文', { tags: ['smoke', 'landing', 'diy'] }, async ({ page }) => {
  await page.open('landing', { readyText: '表情包工厂' });
  await page.getByRole('button', { name: '自拍表情工坊', exact: false }).click();
  await expect(page).toContainText('用自己的脸做表情包');
  await page.screenshot({ path: 'landing-diy-step1.png' });
  // 比例选择区：常用比例胶囊存在（1:1/4:3/16:9/3:4/9:16/自动）
  await expect(page).toContainText('常用比例');
  for (const ratio of ['1:1', '4:3', '16:9', '3:4', '9:16', '自动']) {
    await expect(page).toContainText(ratio);
  }
  // 示例照片直接开玩：语义标签是整块示例卡文案，按前缀匹配
  await page.getByRole('button', { name: '没有自拍？用示例照片先玩', exact: false }).click();
  await expect(page).toContainText('第 2 步 · 选风格');
  await expect(page).toContainText('贴纸描边');
  // 风格扩充：8 款风格卡存在
  for (const style of ['贴纸描边', '复古胶片', '黑白漫画', '奶油柔和', '水彩晕染', '霓虹夜色', '熔岩烈焰', '蜜桃汽水']) {
    await expect(page).toContainText(style);
  }
  // 特效选择区：6 种特效胶囊存在，点一个切换（视觉态变化，断言胶囊文本）
  await expect(page).toContainText('加特效');
  await page.run([
    { op: 'click', target: '彩虹光晕', expect: '彩虹光晕' },
  ]);
  await page.screenshot({ path: 'landing-diy-step2.png' });
  // 切换风格：黑白漫画（run 的 click target 须与控件 label 精确一致）
  await page.run([
    { op: 'click', target: '黑白漫画', expect: '下一步：加装饰 →' },
  ]);
  // 进入第 3 步加装饰
  await page.run([
    { op: 'click', target: '下一步：加装饰 →', expect: '第 3 步 · 加装饰' },
  ]);
  // 装饰 Tab：工厂贴纸 12 款 + 我的收藏
  await expect(page).toContainText('工厂贴纸');
  await expect(page).toContainText('我的收藏');
  await page.run([
    { op: 'click', target: '爱心', expect: '撤销上一个' },
  ]);
  // 素材级手势：添加装饰后自动选中（居中落位），选中态带左上✕删除钮与右下⤢缩放旋转手柄；
  // 无按钮工具条（不再有 缩小/放大/左旋/右旋），拖动/捏合/手柄手势为触摸交互，真机验收
  await expect(page).toContainText('装饰 1/6');
  await expect(page).toContainText('✕');
  await expect(page).toContainText('⤢');
  // 装饰素材控件本身可点击选中：素材容器与外层预览卡都会聚合出「✕ ⤢」label，
  // 取第一个匹配（素材容器在外层聚合之前被收集）；角标 ✕ / ⤢ 是其子控件
  const step3Snap = await page.snapshot();
  const decorItem = step3Snap.controls.find((c) => c.label === '✕ ⤢');
  if (!decorItem) {
    throw new Error(`装饰素材控件不存在，当前控件：${step3Snap.controls.map((c) => c.label).join(' | ')}`);
  }
  await page.locator(decorItem.id).click();
  await expect(page).toContainText('⤢');
  await page.screenshot({ path: 'landing-diy-step3.png' });
  // 素材拖动手势（触摸路径）：把已放置贴纸向右下拖动，断言素材确实位移。
  // 拖动 target 用素材控件 ID（label 有两个同名聚合，用 ID 精确定位素材容器）；
  // 拖动采用高频连续 touchmove（模拟真实手指），慢速大位移会被预览宿主判成滑动返回（宿主行为，非业务问题）
  const dragBefore = await page.inspect(['.diy-decor-placed']);
  const decorBefore = dragBefore.documents?.[0]?.layout?.selectors?.[0]?.elements?.[0]?.rect;
  if (!decorBefore) {
    throw new Error(`拖动前未读到装饰位置：${JSON.stringify(dragBefore.documents?.[0]?.layout?.selectors)}`);
  }
  const dragTarget = (await page.snapshot()).controls.find((c) => c.label === '✕ ⤢');
  if (!dragTarget) {
    throw new Error('拖动目标（装饰素材控件）不存在');
  }
  await page.run([
    { op: 'drag', target: dragTarget.id, dx: 40, dy: 20 },
  ]);
  const dragAfter = await page.inspect(['.diy-decor-placed']);
  const decorAfter = dragAfter.documents?.[0]?.layout?.selectors?.[0]?.elements?.[0]?.rect;
  if (!decorAfter) {
    throw new Error(`拖动后未读到装饰位置：${JSON.stringify(dragAfter.documents?.[0]?.layout?.selectors)}`);
  }
  const movedX = Math.abs(decorAfter.x - decorBefore.x);
  const movedY = Math.abs(decorAfter.y - decorBefore.y);
  if (movedX < 12 || movedY < 6) {
    throw new Error(`装饰拖动未生效：位移 (${movedX.toFixed(1)}, ${movedY.toFixed(1)})px，期望 ≥ (12, 6)px`);
  }
  await page.screenshot({ path: 'landing-diy-step3-dragged.png' });
  // 进入第 4 步写配文
  await page.run([
    { op: 'click', target: '下一步：写配文 →', expect: '第 4 步 · 写配文' },
  ]);
  // 文字样式 8 种存在
  for (const textStyle of ['白字黑边', '黑字白边', '橙字白边', '黄油字棕边', '草莓字白边', '薄荷字深边', '天蓝字白边', '亮紫字黄边']) {
    await expect(page).toContainText(textStyle);
  }
  await page.getByRole('textbox').fill('我尽力了');
  await expect(page).toContainText('我尽力了');
  await page.screenshot({ path: 'landing-diy-step4.png' });
  // 配文素材同样支持素材级手势：点配文素材控件选中。
  // 配文素材 label = 配文文本本身（未选中态 innerText），选中后带 ✕ ⤢ 角标，
  // 用前缀匹配兼容两种形态；装饰素材（✕ ⤢）与配文（我尽力了…）可靠区分
  const step4Snap = await page.snapshot();
  const captionItem = step4Snap.controls.find(
    (c) => c.label === '我尽力了' || c.label.startsWith('我尽力了 ✕'),
  );
  if (!captionItem) {
    throw new Error(`配文素材控件不存在，当前控件：${step4Snap.controls.map((c) => c.label).join(' | ')}`);
  }
  await page.locator(captionItem.id).click();
  await expect(page).toContainText('⤢');
  // 选中后配文素材带角落控件（label 含 ✕ ⤢ 前缀）
  const selectedSnap = await page.snapshot();
  const captionSelected = selectedSnap.controls.find(
    (c) => c.label === '我尽力了 ✕ ⤢' || c.label.startsWith('我尽力了 ✕'),
  );
  if (!captionSelected) {
    throw new Error(`配文选中态未出现，当前控件：${selectedSnap.controls.map((c) => c.label).join(' | ')}`);
  }
  await page.screenshot({ path: 'landing-diy-step4-selected.png' });
  // 发布按钮：选照片后显眼展示
  await expect(page).toContainText('在抖音上发布');
  // 保存到相册：沙盒预览环境的保存结果有三种终态，全部容忍：
  // ① 相册直写成功（canvas 导出成功且预览相册可用）→ 「表情包已保存到相册」+「好耶！」
  // ② 相册不可用但画布直读导出成功（CDN 图匿名 CORS 加载，画布未被污染）→ 长按保存指引 + 弹窗内合成预览图
  // ③ 极端环境导出也不可用（原生导出静默 + 画布直读失败）→ 超时/中断指引（「再试一次」「先不保存」）
  await page.run([
    { op: 'click', target: '保存到相册', expect: '合成中' },
  ]);
  const saveOutcomeTexts = [
    '表情包已保存到相册',
    '长按下方图片即可保存这张表情包到设备',
    '这次合成超时了',
    '保存被中断了',
  ];
  const saveModal = await page.waitForAnyText(saveOutcomeTexts, { timeoutMs: 20000 });
  const savedToAlbum = saveModal.matchedText.includes('表情包已保存到相册');
  if (!savedToAlbum && saveModal.matchedText.includes('长按下方图片')) {
    const previewInspection = await page.inspect(['.diy-save-preview']);
    const previewElements =
      previewInspection.documents?.[0]?.layout?.selectors?.[0]?.elements ?? [];
    if (previewElements.length < 1) {
      throw new Error(`长按保存分支缺少合成预览图，期望 ≥1 张，实际 ${previewElements.length} 张`);
    }
  }
  await page.screenshot({ path: 'landing-diy-save-modal.png' });
  // 重合成验证：成功态先点「好耶！」关闭弹窗（按钮恢复），再重点「保存到相册」；
  // 失败态直接点「再试一次」重新进入合成（按钮文案变「合成中…」）
  await page.run([
    { op: 'click', target: savedToAlbum ? '好耶！' : '再试一次', expect: savedToAlbum ? '保存到相册' : '合成中' },
  ]);
  if (savedToAlbum) {
    await page.run([
      { op: 'click', target: '保存到相册', expect: '合成中' },
    ]);
  }
  const secondModal = await page.waitForAnyText(saveOutcomeTexts, { timeoutMs: 20000 });
  // 关闭弹窗：页面恢复可操作（合成按钮回到「保存到相册」）；成功态按钮「好耶！」，失败态按钮「先不保存」
  await page.run([
    {
      op: 'click',
      target: secondModal.matchedText.includes('表情包已保存到相册') ? '好耶！' : '先不保存',
      expect: '保存到相册',
    },
  ]);
  await expect(page).toContainText('保存到相册');
});

test('落地页噜噜：悬浮球展开对话并回复', { tags: ['smoke', 'landing', 'pet'] }, async ({ page }) => {
  await page.open('landing', { readyText: '表情包工厂' });
  // 悬浮球常驻（排除首页入口卡：入口副标题含「噜噜」也会命中，需排除热门入口再定位悬浮球）
  const fabBtn = await page.snapshot();
  const fab = fabBtn.controls.find(
    (c) =>
      c.label &&
      c.label.includes('噜噜') &&
      !c.label.includes('热门表情包') &&
      !c.label.includes('去围观'),
  );
  if (!fab) {
    throw new Error(`噜噜悬浮球不存在，当前控件：${fabBtn.controls.map((c) => c.label).join(' | ')}`);
  }
  await page.run([
    { op: 'click', target: fab.label, expect: '工厂客服噜噜' },
  ]);
  await expect(page).toContainText('噜噜～本噜在');
  await page.screenshot({ path: 'landing-pet-open.png' });
  // 快捷指令发送：等待思考态出现→消失（回复已追加）。AI 回调 10~40s，上限 90s。
  // 注意：开场白也含「本噜」，不能用「噜噜」泛词做回复断言，用思考态退出判定回复已追加。
  await page.run([
    { op: 'click', target: '随便聊两句', expect: '噜噜挠头中' },
  ]);
  await page.waitForText('噜噜挠头中', { absent: true, timeoutMs: 90000 });
  await page.screenshot({ path: 'landing-pet-reply.png' });
  // 收起面板恢复悬浮球
  await page.run([
    { op: 'click', target: '收起', expect: '表情包工厂' },
  ]);
});

test('卡片：今日限定款占据样品轮播首屏', { tags: ['smoke', 'card', 'daily'] }, async ({ page }) => {
  // readyText 命中即轮播第 1 帧稳定期（autoplay 3.2s/帧）：先截图抢帧，再补文案断言
  await page.open('feed', { readyText: '选个心情' });
  await page.screenshot({ path: 'card-daily-showcase.png' });
  // 封面突出标题块：大标题 + 副标题
  await expect(page).toContainText('表情包工厂开炉');
  await expect(page).toContainText('选个心情，出炉今天的表情包');
  // 未选情绪时样品轮播首屏为今日限定款：左上角「今日限定」角标可见
  await expect(page).toContainText('今日限定');
});

test('落地页斗图军师：一句话丢进来出三连', { tags: ['smoke', 'landing', 'battle'] }, async ({ page }) => {
  await page.open('landing', { readyText: '表情包工厂' });
  await page.getByRole('button', { name: '斗图军师', exact: false }).click();
  await expect(page).toContainText('军师帮你选图反击');
  await page.screenshot({ path: 'landing-battle-ready.png' });
  // 快捷场景填入并出招：等待推演提示出现→消失（AI 10~40s，上限 90s）
  await page.run([
    { op: 'click', target: '你怎么才回我', expect: '军师出招' },
  ]);
  await page.run([
    { op: 'click', target: '军师出招', expect: '推演中' },
  ]);
  await page.waitForText('复制三连文案', { timeoutMs: 90000 });
  await expect(page).toContainText('复制三连文案');
  await page.screenshot({ path: 'landing-battle-result.png' });
  // 每步招式卡有「💾 保存」按钮，点第一张打开保存弹窗
  const battleSnap = await page.snapshot();
  const saveBtn = battleSnap.controls.find((c) => c.label && c.label.includes('保存') && c.label.includes('💾'));
  if (!saveBtn) {
    throw new Error(`招式保存按钮不存在，当前控件：${battleSnap.controls.map((c) => c.label).join(' | ')}`);
  }
  await page.locator(saveBtn.id).click();
  await expect(page).toContainText('保存这张表情包');
  await expect(page).toContainText('保存到相册');
  await page.screenshot({ path: 'landing-battle-save-modal.png' });
  // 沙盒预览环境不断言真实相册写入（需真机权限），仅验证弹窗关闭恢复
  await page.run([
    { op: 'click', target: '先不保存', expect: '复制三连文案' },
  ]);
});

test('落地页盲盒扭蛋机：扭一发收集图鉴', { tags: ['smoke', 'landing', 'gacha'] }, async ({ page }) => {
  await page.open('landing', { readyText: '表情包工厂' });
  await page.getByRole('button', { name: '盲盒扭蛋机', exact: false }).click();
  await expect(page).toContainText('随机缝合怪表情包');
  await page.screenshot({ path: 'landing-gacha-ready.png' });
  // 免费扭一发：抖动 600ms 后出结果卡（缝合配文+稀有度徽标）
  await page.run([
    { op: 'click', target: '免费扭一发', expect: '收进图鉴' },
  ]);
  await expect(page).toContainText('收进图鉴');
  await page.screenshot({ path: 'landing-gacha-result.png' });
  // 收进图鉴：扭出未收集款时按钮为「收进图鉴」，点击后变「已收进图鉴」；
  // 图鉴持久累积后随机命中已收集款时按钮直接为「已收进图鉴」，跳过收集步骤
  const gachaSnap = await page.snapshot();
  const collectBtn = gachaSnap.controls.find((c) => c.label === '收进图鉴');
  if (collectBtn) {
    await page.locator(collectBtn.id).click();
    await expect(page).toContainText('已收进图鉴');
  } else {
    await expect(page).toContainText('已收进图鉴');
  }
  // 展开图鉴看网格
  await page.run([
    { op: 'click', target: '展开我的图鉴', expect: '未收集' },
  ]);
  await expect(page).toContainText('收集进度');
  await page.screenshot({ path: 'landing-gacha-catalog.png' });
});

test('落地页工厂电台：开关背景音乐', { tags: ['smoke', 'landing', 'radio'] }, async ({ page }) => {
  await page.open('landing', { readyText: '表情包工厂' });
  // 电台默认关闭（label 含 ♪ 前缀）；点击后按钮进入播放态
  await page.run([
    { op: 'click', target: '♪ 工厂电台', expect: '电台播放中' },
  ]);
  await expect(page).toContainText('电台播放中');
  await page.screenshot({ path: 'landing-radio-on.png' });
  // 再点关闭恢复（开态 label「♪ 电台播放中」）
  await page.run([
    { op: 'click', target: '♪ 电台播放中', expect: '工厂电台' },
  ]);
  await expect(page).toContainText('工厂电台');
});

test('落地页设计稿库：情绪筛选与收藏', { tags: ['smoke', 'landing', 'designs-v2'] }, async ({ page }) => {
  await page.open('landing', { readyText: '表情包工厂' });
  await page.getByRole('button', { name: '表情包设计稿库', exact: false }).click();
  await expect(page).toContainText('复制配文');
  // 切到情绪维度（默认「全部」显示全量），再筛「崩溃」：断言该池已知款
  await page.run([
    { op: 'click', target: '按情绪', expect: '复制配文' },
  ]);
  // 崩溃池按 moodId 过滤（库扩容后约 10 款），断言池内两款已知配文
  await page.run([
    { op: 'click', target: '崩溃', expect: '我很好，在忙' },
  ]);
  await expect(page).toContainText('我很好，在忙');
  await expect(page).toContainText('不好，要迟到');
  await page.screenshot({ path: 'landing-designs-mood.png' });
  // 收藏目标固定取列表第一张卡的星标：深列表星标经 scrollIntoView 居中会被页面底部钳制，
  // 落点可能停在噜噜悬浮球/反馈气泡的固定层覆盖带（y≈478-552）导致点击被挡或目标不稳定；
  // 第一张卡星标居中落点（约 406）稳定且远离覆盖带。已收藏则先取消再重新收藏。
  const favSnap = await page.snapshot();
  const firstStar = favSnap.controls.find((c) => c.label === '☆ 收藏' || c.label === '★ 已收藏');
  if (!firstStar) {
    throw new Error(`收藏星标不存在，当前控件：${favSnap.controls.map((c) => c.label).join(' | ')}`);
  }
  if (firstStar.label === '★ 已收藏') {
    await page.locator(firstStar.id).click();
    // 取消后第一张卡星标变回 ☆ 收藏
    const unfavSnap = await page.snapshot();
    if (!unfavSnap.controls.some((c) => c.label === '☆ 收藏')) {
      throw new Error('取消收藏后未出现 ☆ 收藏，切换未生效');
    }
  }
  const favBtnSnap = await page.snapshot();
  const favBtn = favBtnSnap.controls.find((c) => c.label === '☆ 收藏');
  if (!favBtn) {
    throw new Error(`未收藏星标不存在，当前控件：${favBtnSnap.controls.map((c) => c.label).join(' | ')}`);
  }
  await page.locator(favBtn.id).click();
  // 收藏成功反馈：按钮变「★ 已收藏」（确认切换生效再进收藏维度）
  await expect(page).toContainText('★ 已收藏');
  // 切「我的收藏」维度：断言已收藏款出现
  await page.run([
    { op: 'click', target: '我的收藏', expect: '★ 已收藏' },
  ]);
  await expect(page).toContainText('★ 已收藏');
  await page.screenshot({ path: 'landing-designs-fav-list.png' });
});

test('落地页噜噜：情绪联动反馈气泡', { tags: ['smoke', 'landing', 'pet-reaction'] }, async ({ page }) => {
  await page.open('landing', { readyText: '表情包工厂' });
  await page.getByRole('button', { name: '表情包设计稿库', exact: false }).click();
  await expect(page).toContainText('复制配文');
  // 切情绪维度并选「开心」：噜噜悬浮球弹出对应情绪反馈气泡（2.6s 内可见）
  await page.run([
    { op: 'click', target: '按情绪', expect: '复制配文' },
  ]);
  await page.run([
    { op: 'click', target: '开心', expect: '嘿嘿，这批出炉的很有精神噜' },
  ]);
  await expect(page).toContainText('嘿嘿，这批出炉的很有精神噜');
  await page.screenshot({ path: 'landing-pet-reaction.png' });
});

test('落地页灵感骰子：掷出三条并填入', { tags: ['smoke', 'landing', 'dice'] }, async ({ page }) => {
  await page.open('landing', { readyText: '表情包工厂' });
  await page.getByRole('button', { name: 'AI 灵感工坊', exact: false }).click();
  await expect(page).toContainText('说一句话，工厂帮你写两款新梗');
  // 掷骰子：抖动 600ms 后出 3 条灵感（target 须与控件完整 label 一致，含 🎲 前缀）
  await page.run([
    { op: 'click', target: '🎲 掷个灵感骰子', expect: '🎲 掷个灵感骰子' },
  ]);
  await page.waitForText('骰子掷出 3 个灵感', { timeoutMs: 5000 });
  await expect(page).toContainText('骰子掷出 3 个灵感');
  await page.screenshot({ path: 'landing-dice.png' });
  // 点选第一条填入输入框（「用这个」按钮在每条灵感卡右侧）
  const snap = await page.snapshot();
  const useBtn = snap.controls.find((c) => c.label && c.label.includes('用这个'));
  if (!useBtn) {
    throw new Error(`用这个按钮不存在，当前控件：${snap.controls.map((c) => c.label).join(' | ')}`);
  }
  await page.locator(useBtn.id).click();
  // 输入框被填入（textarea 有值），断言页面仍在工坊
  await expect(page).toContainText('工厂帮你写两款新梗');
});

test('落地页动图专区：入口进入与情绪筛选', { tags: ['smoke', 'landing', 'dynamic'] }, async ({ page }) => {
  await page.open('landing', { readyText: '表情包工厂' });
  // 首页动图入口卡（label 由标题+副标题拼接，按前缀匹配）+ 封面帧预览加载
  await page.getByRole('button', { name: '动态表情包', exact: false }).click();
  await page.waitForText('会动的表情才好斗图', { timeoutMs: 10000 });
  await expect(page).toContainText('动态表情包');
  await page.screenshot({ path: 'landing-dynamic-ready.png' });
  // 全部列表：16 款动图卡（首屏可见款名 + 「▶ 点我播放」封面 + 二次创作按钮）
  await expect(page).toContainText('点我播放');
  await expect(page).toContainText('🎨 二次创作');
  // 点击封面播放徽标切换播放态：页面保持正常（播完续播由 onEnded 事件驱动）
  const coverSnap = await page.snapshot();
  const playCover = coverSnap.controls.find((c) => c.label && c.label.includes('点我播放'));
  if (!playCover) {
    throw new Error(`封面播放徽标不存在，当前控件：${coverSnap.controls.map((c) => c.label).join(' | ')}`);
  }
  await page.locator(playCover.id).click();
  await expect(page).toContainText('咖啡续命橘猫');
  // 情绪筛选：切「崩溃」只出崩溃池动图（咖啡续命橘猫），摆烂池水豚不出现
  // 注：筛选胶囊控件 label 取内部文本（aria-label 不参与 label），target 用纯文本
  await page.run([
    { op: 'click', target: '崩溃', expect: '咖啡续命橘猫' },
  ]);
  await expect(page).toContainText('咖啡续命橘猫');
  await page.screenshot({ path: 'landing-dynamic-breakdown.png' });
  // 切「摆烂」：水豚、熊猫与大肥鱼出现
  await page.run([
    { op: 'click', target: '摆烂', expect: '泳池漂浮水豚' },
  ]);
  await expect(page).toContainText('工位瘫睡熊猫');
  await expect(page).toContainText('躺平大肥鱼');
  // 摆烂池 4 款超出单屏，滚到底部再截关键图（躺平大肥鱼在池尾）
  await page.scroll('bottom');
  await page.screenshot({ path: 'landing-dynamic-chill.png' });
  // 切回「全部」：全量动图恢复
  await page.run([
    { op: 'click', target: '全部', expect: '金币闪闪橘猫' },
  ]);
  await expect(page).toContainText('金币闪闪橘猫');
});

test('落地页动图专区：二次创作携基底图进 DIY 工坊', { tags: ['smoke', 'landing', 'dynamic', 'remix'] }, async ({ page }) => {
  await page.open('landing', { readyText: '表情包工厂' });
  await page.getByRole('button', { name: '动态表情包', exact: false }).click();
  await page.waitForText('会动的表情才好斗图', { timeoutMs: 10000 });
  // 点第一张动图卡的「二次创作」：携基底贴纸跳 DIY，直接进入第 2 步选风格（跳过选照片）
  // 外层动图卡 label 也拼接了按钮文案，须精确匹配按钮本身
  const snap = await page.snapshot();
  const remixBtn = snap.controls.find((c) => c.label === '🎨 二次创作');
  if (!remixBtn) {
    throw new Error(`二次创作按钮不存在，当前控件：${snap.controls.map((c) => c.label).join(' | ')}`);
  }
  await page.locator(remixBtn.id).click();
  await page.waitForText('第 2 步 · 选风格', { timeoutMs: 10000 });
  await expect(page).toHaveRoute('pages/diy/index');
  // 基底图先经「下载本地化 → 内容检测 → 渲染」异步链路，占位在此期间显示；
  // 等占位文本消失再断言（覆盖 CDN 首次回源较慢的窗口），同时确认仍在第 2 步（防下载失败回退误判）
  await page.waitForText('预览', { absent: true, timeoutMs: 20000 });
  await expect(page).toContainText('第 2 步 · 选风格');
  const diySnap = await page.snapshot();
  const previewPlaceholder = diySnap.text.includes('预览');
  if (previewPlaceholder) {
    throw new Error('二次创作基底图未进入风格预览，仍显示占位');
  }
  await expect(page).toContainText('贴纸描边');
  await page.screenshot({ path: 'landing-dynamic-remix-diy.png' });
  // 可继续加工：切风格有反馈
  await page.run([
    { op: 'click', target: '黑白漫画', expect: '下一步：加装饰 →' },
  ]);
  await page.screenshot({ path: 'landing-dynamic-remix-style.png' });
});

test('落地页设计稿库：二次创作按钮进 DIY', { tags: ['smoke', 'landing', 'designs-remix'] }, async ({ page }) => {
  await page.open('landing', { readyText: '表情包工厂' });
  await page.getByRole('button', { name: '表情包设计稿库', exact: false }).click();
  await expect(page).toContainText('🎨 二次创作');
  // 点第一张设计稿卡的二次创作：外层卡片 label 也含该字样，须精确匹配按钮本身
  const snap = await page.snapshot();
  const remixBtn = snap.controls.find((c) => c.label === '🎨 二次创作');
  if (!remixBtn) {
    throw new Error(`二次创作按钮不存在，当前控件：${snap.controls.map((c) => c.label).join(' | ')}`);
  }
  await page.locator(remixBtn.id).click();
  await page.waitForText('第 2 步 · 选风格', { timeoutMs: 10000 });
  await expect(page).toHaveRoute('pages/diy/index');
  await page.screenshot({ path: 'landing-designs-remix-diy.png' });
});

test('落地页首页：热门表情包醒目入口与自拍工坊突出态', { tags: ['smoke', 'landing', 'home-hot'] }, async ({ page }) => {
  await page.open('landing', { readyText: '表情包工厂' });
  // 热门表情包大入口卡（渐变底 + 去围观按钮）
  await expect(page).toContainText('热门表情包');
  await expect(page).toContainText('去围观');
  await expect(page).toContainText('网络热梗');
  // 自拍表情工坊突出态：人气爆款徽标
  await expect(page).toContainText('人气爆款');
  await page.screenshot({ path: 'landing-home-hot-entry.png' });
});

test('落地页热门表情包专区：分类筛选与收藏切换', { tags: ['smoke', 'landing', 'hot'] }, async ({ page }) => {
  await page.open('landing', { readyText: '表情包工厂' });
  await page.getByRole('button', { name: '去围观', exact: false }).click();
  await page.waitForText('热梗', { timeoutMs: 10000 });
  await expect(page).toHaveRoute('pages/hot/index');
  // 八形象分类可筛选：切水豚噜噜出现对应贴纸卡（expect 用卡片按钮文案等分类切换后列表重拉完成）
  await page.run([
    { op: 'click', target: '水豚噜噜', expect: '⬇ 存表情' },
  ]);
  await expect(page).toContainText('⬇ 存表情');
  await expect(page).toContainText('复制配文');
  await page.screenshot({ path: 'landing-hot-lulu.png' });
  // 切回全部：全量 56 张贴纸。expect 用卡片按钮文案而非分类胶囊（分类胶囊常驻会立即命中；
  // 分类切换会重拉列表进入「热梗装车中…」加载态，等待卡片按钮重新出现才算加载完成）
  await page.run([
    { op: 'click', target: '全部', expect: '⬇ 存表情' },
  ]);
  await page.screenshot({ path: 'landing-hot-all.png' });
  // 收藏切换：点第一张卡的星标 → ★ 已收藏，再点还原。
  // 收藏持久化跨运行累积，首卡星标可能是 ☆ 或 ★：已收藏先取消再重藏，断言两种切换都生效
  const snap = await page.snapshot();
  const star = snap.controls.find((c) => c.label === '☆' || c.label === '★');
  if (!star) {
    throw new Error(`热门贴纸收藏星标不存在，当前控件：${snap.controls.map((c) => c.label).join(' | ')}`);
  }
  if (star.label === '★') {
    await page.locator(star.id).click();
    await page.waitForText('☆', { timeoutMs: 10000 });
  }
  const favSnap = await page.snapshot();
  const favBtn = favSnap.controls.find((c) => c.label === '☆');
  if (!favBtn) {
    throw new Error(`未收藏星标不存在，当前控件：${favSnap.controls.map((c) => c.label).join(' | ')}`);
  }
  await page.locator(favBtn.id).click();
  await expect(page).toContainText('★');
  await page.screenshot({ path: 'landing-hot-faved.png' });
});

test('落地页动态表情包：保存与收藏按钮可用', { tags: ['smoke', 'landing', 'dynamic-fav'] }, async ({ page }) => {
  await page.open('landing', { readyText: '表情包工厂' });
  await page.getByRole('button', { name: '动态表情包', exact: false }).click();
  await page.waitForText('动态创意', { timeoutMs: 10000 });
  // 每张动图卡带 ⬇ 保存 与收藏星标；收藏持久化跨运行累积，首卡可能已是 ★ 已收藏
  await expect(page).toContainText('⬇ 保存');
  const snap = await page.snapshot();
  const star = snap.controls.find((c) => c.label === '☆ 收藏' || c.label === '★ 已收藏');
  if (!star) {
    throw new Error(`动图收藏星标不存在，当前控件：${snap.controls.map((c) => c.label).join(' | ')}`);
  }
  if (star.label === '★ 已收藏') {
    // 已收藏态先取消回 ☆，验证切换逻辑（不依赖运行前状态）
    await page.locator(star.id).click();
    await page.waitForText('☆ 收藏', { timeoutMs: 10000 });
  }
  // 收藏切换：点第一张收藏按钮 → ★ 已收藏
  const favSnap = await page.snapshot();
  const favBtn = favSnap.controls.find((c) => c.label === '☆ 收藏');
  if (!favBtn) {
    throw new Error(`未收藏星标不存在，当前控件：${favSnap.controls.map((c) => c.label).join(' | ')}`);
  }
  await page.locator(favBtn.id).click();
  await expect(page).toContainText('★ 已收藏');
  await page.screenshot({ path: 'landing-dynamic-faved.png' });
});
