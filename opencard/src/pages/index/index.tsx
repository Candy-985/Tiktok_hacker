import { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Image, Swiper, SwiperItem } from '@tarojs/components';
import { useLoad, useCardTaro } from '@tarojs/taro';
import {
  extractOpenCardLoadData,
  resolveCardData,
  type CardData,
  type DesignPayload,
  type OpenCardLoadData,
} from '@/services/card-data';
import './index.css';

/** 未选情绪时展示的人气样品池（按情绪顺序各取一款，最多 6 款不重复贴纸） */
const FEATURED_MOOD_ORDER = [
  'breakdown',
  'chill',
  'happy',
  'wronged',
  'lucky',
  'broke',
];

/** 今日限定：按日期哈希从全库确定性选出一款（与落地页同算法） */
function getTodayKey(): string {
  const now = new Date();
  const shanghai = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  const year = shanghai.getUTCFullYear();
  const month = String(shanghai.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shanghai.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function hashString(text: string): number {
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) % 1000000007;
  }
  return hash;
}

export default function IndexPage() {
  const taroRef = useRef<openCardTaro>();
  const mountedRef = useRef(true);
  const bootstrappedRef = useRef(false);
  const loadDataRef = useRef<OpenCardLoadData>();

  const [cardData, setCardData] = useState<CardData | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [activeMoodId, setActiveMoodId] = useState<string | null>(null);
  const [currentDesign, setCurrentDesign] = useState<DesignPayload | null>(null);
  const [baked, setBaked] = useState(false);
  /** 样品轮播当前帧：caption 移出 Swiper 后按帧索引联动显示 */
  const [activeShowcaseIndex, setActiveShowcaseIndex] = useState(0);
  /** 用户手动滑动后停掉自动轮播，停在滑到的那张（不再跳回第一张） */
  const [showcaseAutoPlay, setShowcaseAutoPlay] = useState(true);
  /** 出炉动效序号：递增触发贴纸弹出/配文淡入/标签盖章重播 */
  const [popSeq, setPopSeq] = useState(0);
  /** 换配文时贴纸不动，只有配文淡入 */
  const [captionOnly, setCaptionOnly] = useState(false);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const bootstrapCardData = useCallback(async () => {
    const taro = taroRef.current;
    if (!taro) {
      return;
    }

    try {
      const data = await resolveCardData(taro, loadDataRef.current);
      if (!mountedRef.current) {
        return;
      }
      if (!data) {
        setLoadError(true);
        return;
      }
      setCardData(data);
      setLoadError(false);
    } catch (error) {
      console.error('[card] bootstrap failed', error);
      if (mountedRef.current) {
        setLoadError(true);
      }
    }
  }, []);

  const tryBootstrapCardData = useCallback(() => {
    if (bootstrappedRef.current || !taroRef.current) {
      return;
    }
    bootstrappedRef.current = true;
    void bootstrapCardData();
  }, [bootstrapCardData]);

  useLoad((...args: unknown[]) => {
    const query = args[0] as Record<string, unknown> | undefined;
    const data = args[1] as OpenCardLoadData | undefined;
    loadDataRef.current = extractOpenCardLoadData(query, data);
    tryBootstrapCardData();
  });

  useCardTaro((taro) => {
    taroRef.current = taro;
    tryBootstrapCardData();
  });

  const factoryView = cardData?.views.factory;
  const copy = cardData?.copy;

  const moods = factoryView?.moods ?? [];
  const pools = factoryView?.pools ?? {};
  const activePool = activeMoodId ? pools[activeMoodId] ?? [] : [];

  /** 今日限定款：全库按日期确定性选出；已出现在人气池中时以限定款优先 */
  const dailyDesign: DesignPayload | null = (() => {
    const allDesigns = Object.values(pools).flat();
    if (allDesigns.length === 0) {
      return null;
    }
    const dailyId = allDesigns[hashString(getTodayKey()) % allDesigns.length].id;
    return allDesigns.find((item) => item.id === dailyId) ?? null;
  })();

  /**
   * 选款态样品：未选情绪时为 6 款不同款式循环（今日限定款居首带角标，其后按人气顺序去重）；
   * 已选情绪展示该池前 6 款
   */
  const showcaseDesigns: DesignPayload[] = activeMoodId
    ? activePool.slice(0, 6)
    : (() => {
        const featured: DesignPayload[] = [];
        const usedStickers = new Set<string>();
        for (const moodId of FEATURED_MOOD_ORDER) {
          const pool = pools[moodId] ?? [];
          const design = pool.find((item) => !usedStickers.has(item.stickerImage));
          if (design) {
            featured.push(design);
            usedStickers.add(design.stickerImage);
          }
        }
        if (!dailyDesign) {
          return featured.slice(0, 6);
        }
        const rest = featured.filter((item) => item.id !== dailyDesign.id);
        return [dailyDesign, ...rest].slice(0, 6);
      })();

  /** 从当前情绪款式池随机出一款（避免与当前款重复） */
  const pickRandomDesign = useCallback(
    (pool: DesignPayload[], excludeId?: string): DesignPayload | null => {
      if (pool.length === 0) {
        return null;
      }
      if (pool.length === 1) {
        return pool[0];
      }
      let candidate = pool[Math.floor(Math.random() * pool.length)];
      let guard = 0;
      while (excludeId && candidate.id === excludeId && guard < 8) {
        candidate = pool[Math.floor(Math.random() * pool.length)];
        guard += 1;
      }
      return candidate;
    },
    [],
  );

  const handlePickMood = useCallback((moodId: string) => {
    setActiveMoodId(moodId);
    setBaked(false);
    setCurrentDesign(null);
    setActiveShowcaseIndex(0);
    setShowcaseAutoPlay(true);
  }, []);

  const handleBake = useCallback(() => {
    if (!activeMoodId) {
      return;
    }
    const pool = pools[activeMoodId] ?? [];
    const design = pickRandomDesign(pool, currentDesign?.id);
    if (design) {
      setCurrentDesign(design);
      setBaked(true);
      setCaptionOnly(false);
      setPopSeq((seq) => seq + 1);
    }
  }, [activeMoodId, pools, pickRandomDesign, currentDesign?.id]);

  /**
   * 换配文：贴纸保持不动，仅轮换文案。
   * 优先在同贴纸的配文组内循环；组内仅 1 条时，借用同情绪池里其他款的配文
   * （配文语义与情绪一致，跨款轮换同样成立），保证点击永远只换文案、不换图。
   */
  const handleSwapCaption = useCallback(() => {
    if (!activePool.length || !currentDesign) {
      return;
    }
    const sameSticker = activePool.filter(
      (item) => item.stickerImage === currentDesign.stickerImage,
    );
    let next: DesignPayload | null = null;
    if (sameSticker.length > 1) {
      const index = sameSticker.findIndex((item) => item.id === currentDesign.id);
      next = sameSticker[(index + 1) % sameSticker.length];
    } else {
      // 同贴纸无更多配文：从同池其他配文中随机挑一条与当前不同的
      const otherCaptions = activePool.filter(
        (item) => item.id !== currentDesign.id && item.caption !== currentDesign.caption,
      );
      next = otherCaptions.length > 0 ? pickRandomDesign(otherCaptions) : null;
    }
    if (next) {
      setCurrentDesign({
        ...next,
        // 关键：贴纸沿用当前款，配文与场景文案取新值
        stickerImage: currentDesign.stickerImage,
      });
      setCaptionOnly(true);
      setPopSeq((seq) => seq + 1);
    }
  }, [activePool, currentDesign, pickRandomDesign]);

  /** 换一款：同情绪下一款（贴纸与配文一起变） */
  const handleSwapDesign = useCallback(() => {
    if (!activePool.length || !currentDesign) {
      return;
    }
    const differentSticker = activePool.filter(
      (item) => item.stickerImage !== currentDesign.stickerImage,
    );
    const pool = differentSticker.length > 0 ? differentSticker : activePool;
    const design = pickRandomDesign(pool, currentDesign.id);
    if (design) {
      setCurrentDesign(design);
      setCaptionOnly(false);
      setPopSeq((seq) => seq + 1);
    }
  }, [activePool, currentDesign, pickRandomDesign]);

  const handleRetryLoad = useCallback(() => {
    bootstrappedRef.current = false;
    setLoadError(false);
    tryBootstrapCardData();
  }, [tryBootstrapCardData]);

  const canBake = Boolean(activeMoodId) && activePool.length > 0;

  return (
    <View className="widget-root">
      <View className="widget-body widget-adaptive" __lynx_timing_flag="__lynx_timing_actual_fmp">
        {loadError && !cardData ? (
          <View className="card-state">
            <Text className="card-state-title">{copy?.errorText ?? '工厂机器打了个盹'}</Text>
            <View className="card-state-retry" onClick={handleRetryLoad}>
              <Text className="card-state-retry-text">{copy?.retryText ?? '重新开机'}</Text>
            </View>
          </View>
        ) : null}

        {!loadError && !cardData ? (
          <View className="card-state">
            <Text className="card-state-title">{copy?.loadingText ?? '工厂开机中…'}</Text>
          </View>
        ) : null}

        {cardData && factoryView ? (
          <View className="card-main">
            {!baked ? (
              <View className="card-hero">
                <View className="card-hero-title-row">
                  <View className="card-hero-accent" />
                  <Text className="card-hero-title">
                    {factoryView.cardTitle ?? '表情包工厂开炉'}
                  </Text>
                </View>
                <Text className="card-hero-subtitle">
                  {factoryView.cardSubtitle ?? factoryView.moodIntro}
                </Text>
              </View>
            ) : null}
            <View className="mood-section">
              <View className="mood-grid">
                {moods.map((mood) => (
                  <View
                    key={mood.id}
                    className={`mood-pill ${activeMoodId === mood.id ? 'is-active' : ''}`}
                    onClick={() => handlePickMood(mood.id)}
                  >
                    <Text className="mood-pill-text">{mood.label}</Text>
                  </View>
                ))}
              </View>
            </View>

            {baked && currentDesign ? (
              <View className="bake-result">
                <View className="result-stage">
                  <Image
                    className={`result-sticker ${captionOnly ? '' : 'is-popping'}`}
                    key={`sticker-${popSeq}-${captionOnly ? 'hold' : 'pop'}`}
                    src={currentDesign.stickerImage}
                    mode="aspectFit"
                    onError={() => console.warn('[card] sticker image failed', currentDesign.id)}
                  />
                </View>
                <View className="result-info">
                  <Text
                    className="result-caption is-entering"
                    key={`caption-${popSeq}`}
                  >
                    {currentDesign.caption}
                  </Text>
                  <Text className="result-usage">{`用在：${currentDesign.usage}`}</Text>
                  <View className="result-meta-row">
                    <View className="mechanism-tag is-stamping" key={`tag-${popSeq}`}>
                      <Text className="mechanism-tag-text">{currentDesign.mechanism}</Text>
                    </View>
                  </View>
                  <View className="result-actions">
                    <View className="result-secondary-btn" onClick={handleSwapCaption}>
                      <Text className="result-secondary-btn-text">{factoryView.swapCaptionCta}</Text>
                    </View>
                    <View className="result-secondary-btn" onClick={handleSwapDesign}>
                      <Text className="result-secondary-btn-text">{factoryView.swapDesignCta}</Text>
                    </View>
                  </View>
                </View>
              </View>
            ) : (
              <View className="bake-showcase">
                <View className="showcase-stage">
                  <Swiper
                    className="showcase-swiper"
                    indicatorDots={showcaseDesigns.length > 1}
                    indicatorColor="rgba(255,255,255,0.3)"
                    indicatorActiveColor="rgb(255,138,61)"
                    current={activeShowcaseIndex}
                    autoplay={showcaseAutoPlay && showcaseDesigns.length > 1}
                    interval={3200}
                    circular={showcaseDesigns.length > 1}
                    onChange={(event) => {
                      const next = event?.detail?.current
                      if (typeof next === 'number' && next >= 0 && next < showcaseDesigns.length) {
                        // 用户滑动后暂停自动轮播，稳定停在当前帧（不回跳第一张）
                        if (!showcaseAutoPlay && next === activeShowcaseIndex) {
                          return
                        }
                        setActiveShowcaseIndex(next)
                        setShowcaseAutoPlay(false)
                      }
                    }}
                  >
                    {showcaseDesigns.map((design, index) => (
                      <SwiperItem key={design.id}>
                        <View className="showcase-item">
                          <View className="showcase-figure">
                            <Image
                              className="showcase-sticker"
                              src={design.stickerImage}
                              mode="aspectFit"
                              onError={() =>
                                console.warn('[card] showcase image failed', design.id)
                              }
                            />
                            {!activeMoodId && index === 0 && dailyDesign?.id === design.id ? (
                              <View className="showcase-daily-badge">
                                <Text className="showcase-daily-badge-text">今日限定</Text>
                              </View>
                            ) : null}
                          </View>
                        </View>
                      </SwiperItem>
                    ))}
                  </Swiper>
                </View>
                <Text className="showcase-caption" numberOfLines={1}>
                  {showcaseDesigns[activeShowcaseIndex]?.caption ?? ''}
                </Text>
                {activeMoodId ? (
                  <Text className="showcase-hint">
                    {moods.find((m) => m.id === activeMoodId)?.hint ?? '点下方出炉按钮'}
                  </Text>
                ) : null}
              </View>
            )}
          </View>
        ) : null}
      </View>

      {cardData && factoryView && !loadError ? (
        <View className="widget-footer">
          <View
            className={`widget-primary-cta ${canBake ? '' : 'is-disabled'}`}
            onClick={() => {
              if (!canBake) {
                return;
              }
              handleBake();
            }}
          >
            <Text className="widget-primary-cta-text">
              {baked ? factoryView.bakeAgainCta : factoryView.bakeCta}
            </Text>
          </View>
          {baked ? <Text className="footer-hint">{factoryView.bakedHint}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}
