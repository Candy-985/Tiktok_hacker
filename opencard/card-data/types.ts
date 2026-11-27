/**
 * CardData 类型定义（SSOT）。
 * 扩展业务时改本文件，并同步 server/src/card-data/card-data.types.ts 与 buildCardData() 返回值。
 * `@/services/card-data` 会 re-export 本文件全部类型；业务类型写在这里即可从服务层导入。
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
  /** 每个情绪维度的款式池（含全部设计稿字段，落地页设计稿库同源） */
  pools: Record<string, DesignPayload[]>;
  /** 封面突出大标题（选款态） */
  cardTitle: string;
  /** 封面突出副标题（选款态） */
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
