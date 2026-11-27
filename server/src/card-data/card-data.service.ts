import { Injectable } from '@nestjs/common';
import type { CardData, DesignPayload } from './card-data.types';
import { MemeService } from '../meme/meme.service';
import { FACTORY_COPY } from '../meme/meme.constants';

const CONTRACT_VERSION = '2.0.0';

/**
 * 组装整张卡的全量 CardData：情绪维度 + 每个情绪的款式池 + 状态文案。
 * 换款/换配文/再出炉由前端在池内循环，前端只切换视图、不做业务拼装。
 * 该接口是 Feed 分发关键路径，只做内存数据组装，无慢查询、无写操作。
 */
@Injectable()
export class CardDataService {
  constructor(private readonly memeService: MemeService) {}

  buildCardData(_openId?: string, _delegateToken?: string): CardData {
    const moods = this.memeService.getMoods();
    const pools: Record<string, DesignPayload[]> = {};
    for (const mood of moods) {
      pools[mood.id] = this.memeService.getDesignsByMood(mood.id).map((design) => ({
        id: design.id,
        moodId: design.moodId,
        title: design.title,
        caption: design.caption,
        subCaption: design.subCaption,
        usage: design.usage,
        visualGag: design.visualGag,
        mechanism: design.mechanism,
        stickerImage: design.stickerImage,
      }));
    }

    return {
      contractVersion: CONTRACT_VERSION,
      displayMode: 'factory',
      views: {
        factory: {
          moods,
          pools,
          cardTitle: FACTORY_COPY.cardTitle,
          cardSubtitle: FACTORY_COPY.cardSubtitle,
          moodIntro: FACTORY_COPY.moodIntro,
          bakeCta: FACTORY_COPY.bakeCta,
          bakeAgainCta: FACTORY_COPY.bakeAgainCta,
          swapCaptionCta: FACTORY_COPY.swapCaptionCta,
          swapDesignCta: FACTORY_COPY.swapDesignCta,
          bakedHint: FACTORY_COPY.bakedHint,
        },
      },
      copy: {
        loadingText: FACTORY_COPY.loadingText,
        errorText: FACTORY_COPY.errorText,
        retryText: FACTORY_COPY.retryText,
      },
      meta: {
        source: 'meme-factory',
      },
    } satisfies CardData;
  }

  buildDyCardResponse(openId?: string, delegateToken?: string): { success: boolean; data: string } {
    try {
      const payload = this.buildCardData(openId, delegateToken);
      return {
        success: true,
        data: JSON.stringify(payload),
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : '获取卡片数据失败';
      console.error('[CardData] build failed:', error);
      return {
        success: false,
        data: JSON.stringify({ error: message }),
      };
    }
  }
}
