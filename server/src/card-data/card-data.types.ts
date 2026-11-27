/**
 * 与 opencard/card-data/types.ts 保持同步（server 独立部署时随 CardDataModule 一起发布）。
 */

/** 情绪维度（卡内选款用） */
export interface MoodPayload {
  id: string;
  label: string;
  hint: string;
}

/** 卡内出炉的表情包设计稿 */
export interface DesignPayload {
  id: string;
  moodId: string;
  title: string;
  caption: string;
  subCaption?: string;
  usage: string;
  visualGag: string;
  mechanism: string;
  stickerImage: string;
}

/** 工厂模式视图（选情绪→出炉→换款/换配文） */
export interface FactoryViewPayload {
  moods: MoodPayload[];
  pools: Record<string, DesignPayload[]>;
  cardTitle: string;
  cardSubtitle: string;
  moodIntro: string;
  bakeCta: string;
  bakeAgainCta: string;
  swapCaptionCta: string;
  swapDesignCta: string;
  bakedHint: string;
}

/** 卡内全局状态文案 */
export interface CardCopyPayload {
  loadingText: string;
  errorText: string;
  retryText: string;
}

export interface CardDataViews {
  factory: FactoryViewPayload;
}

export interface CardData {
  contractVersion: string;
  displayMode: string;
  views: CardDataViews;
  copy: CardCopyPayload;
  meta?: {
    source?: string;
  };
}

/** 平台 dy_card/data 外层响应壳（固定） */
export interface DyCardApiResponse {
  success: boolean;
  data: string;
}
