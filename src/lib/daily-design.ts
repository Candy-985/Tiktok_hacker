/**
 * 今日限定款：按当天日期（上海时区）从款式列表确定性选出一款。
 * 兴趣卡样品轮播首屏、落地页首页横幅与盲盒扭蛋机共用同一算法，
 * 保证卡上看到的限定款 = 落地页可收进图鉴的那一款。纯前端选择逻辑，不写库。
 */

/** 形如 2026-11-24 的日期字符串（按上海时区） */
function getTodayKey(): string {
  const now = new Date();
  // 上海时区 = UTC+8，用 UTC 偏移换算保证跨时区一致
  const shanghai = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  const year = shanghai.getUTCFullYear();
  const month = String(shanghai.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shanghai.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** 简单字符串哈希（确定性，同一天结果稳定） */
function hashString(text: string): number {
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) % 1000000007;
  }
  return hash;
}

/** 今日限定款：当日全库确定性选出同一款 */
export function pickDailyDesign<T extends { id: string }>(designs: T[]): T | null {
  if (designs.length === 0) {
    return null;
  }
  const seed = hashString(getTodayKey());
  return designs[seed % designs.length];
}
