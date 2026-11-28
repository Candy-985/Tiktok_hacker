import { Body, Controller, Get, Headers, HttpCode, Post, Query } from '@nestjs/common';
import { MemeService } from './meme.service';
import { InspireService } from './inspire.service';
import { PetService } from './pet.service';
import { BattleService } from './battle.service';
import { CensorService } from './censor.service';

/**
 * 表情包工厂业务接口：情绪维度 + 设计稿库 + AI 灵感工坊 + 噜噜 AI 宠物 + 斗图军师。
 * 设计稿与卡片数据共用同一份常量数据源，落地页设计稿库与灵感工坊从这里取数。
 */
@Controller('api')
export class MemeController {
  constructor(
    private readonly memeService: MemeService,
    private readonly inspireService: InspireService,
    private readonly petService: PetService,
    private readonly battleService: BattleService,
    private readonly censorService: CensorService,
  ) {}

  /**
   * 文本内容安全检测：前端在保存/生成/展示用户输入的文字之前调用。
   * 命中风险返回 violation，审核未完成返回 not_completed，两种情况都必须阻断后续流程。
   */
  @Post('meme/censor/text')
  @HttpCode(200)
  async censorUserText(
    @Body() body: { text?: string },
    @Headers('x-tt-logid') logid?: string,
    @Headers('x-dy-delegatetoken') delegateToken?: string,
  ) {
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    if (!text) {
      return { success: true, data: { status: 'pass', message: 'ok' } };
    }
    if (text.length > 500) {
      return { success: false, error: '文字太长啦，控制在 500 字以内' };
    }
    // 鉴权上下文全链路透传：logid 便于平台侧定位，delegateToken 作为应用凭证的兜底来源
    const verdict = await this.censorService.checkText(text, { logid }, delegateToken);
    return { success: true, data: verdict };
  }

  /**
   * 图片内容安全检测：前端在展示/合成用户上传图片之前调用。
   * 传 imageUrl（可下载的 https 地址）或 imageData（base64），两者都没有则判审核未完成。
   */
  @Post('meme/censor/image')
  @HttpCode(200)
  async censorUserImage(
    @Body() body: { imageUrl?: string; imageData?: string },
    @Headers('x-tt-logid') logid?: string,
    @Headers('x-dy-delegatetoken') delegateToken?: string,
  ) {
    const imageUrl = typeof body?.imageUrl === 'string' ? body.imageUrl.trim() : '';
    const imageData = typeof body?.imageData === 'string' ? body.imageData.trim() : '';
    if (!imageUrl && !imageData) {
      return { success: false, error: '没有收到图片，请重新上传' };
    }
    // 鉴权上下文全链路透传：logid 便于平台侧定位，delegateToken 作为应用凭证的兜底来源
    const verdict = await this.censorService.checkImage({ imageUrl, imageData }, { logid }, delegateToken);
    return { success: true, data: verdict };
  }

  @Get('meme/moods')
  @HttpCode(200)
  getMoods() {
    return {
      success: true,
      data: {
        moods: this.memeService.getMoods(),
      },
    };
  }

  @Get('meme/designs')
  @HttpCode(200)
  getDesigns(@Query('scene') scene?: string) {
    const designs = scene ? this.memeService.getDesignsByScene(scene) : this.memeService.getDesigns();
    return {
      success: true,
      data: {
        designs,
        sceneTags: this.memeService.getSceneTags(),
        negativePrompt: this.memeService.getNegativePrompt(),
      },
    };
  }

  @Get('meme/featured')
  @HttpCode(200)
  getFeatured() {
    return {
      success: true,
      data: {
        designs: this.memeService.getFeaturedDesigns(),
      },
    };
  }

  @Get('meme/diy-assets')
  @HttpCode(200)
  getDiyAssets() {
    return {
      success: true,
      data: {
        decorStickers: this.memeService.getDecorStickers(),
        samplePhoto: this.memeService.getDiySamplePhoto(),
      },
    };
  }

  @Get('meme/animated')
  @HttpCode(200)
  getAnimatedMemes(@Query('moodId') moodId?: string) {
    const animatedMemes = moodId
      ? this.memeService.getAnimatedMemesByMood(moodId)
      : this.memeService.getAnimatedMemes();
    return {
      success: true,
      data: {
        animatedMemes,
      },
    };
  }

  @Get('meme/hot')
  @HttpCode(200)
  getHotMemes(@Query('category') category?: string) {
    const hotMemes = category
      ? this.memeService.getHotMemesByCategory(category)
      : this.memeService.getHotMemes();
    return {
      success: true,
      data: {
        hotMemes,
        categories: this.memeService.getHotCategories(),
      },
    };
  }

  @Post('meme/inspire')
  @HttpCode(200)
  async inspire(
    @Body() body: { idea?: string },
    @Body('x-tt-openid') _openId?: string,
  ) {
    const idea = typeof body?.idea === 'string' ? body.idea.trim() : '';
    if (!idea) {
      return {
        success: false,
        error: '说一句你的情绪或场景，工厂才能开工',
      };
    }
    if (idea.length > 50) {
      return {
        success: false,
        error: '一句话太长啦，控制在 50 字以内',
      };
    }

    try {
      const designs = await this.inspireService.generateDesigns(idea);
      return {
        success: true,
        data: {
          idea,
          designs,
          negativePrompt: this.memeService.getNegativePrompt(),
        },
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : '工厂加工失败';
      console.error('[inspire] generate failed:', error);
      return {
        success: false,
        error: message,
      };
    }
  }

  @Post('meme/pet/chat')
  @HttpCode(200)
  async petChat(
    @Body() body: { question?: string },
    @Body('x-tt-openid') _openId?: string,
  ) {
    const question = typeof body?.question === 'string' ? body.question.trim() : '';
    if (!question) {
      return {
        success: false,
        error: '想问噜噜什么，先打一句噜',
      };
    }
    if (question.length > 100) {
      return {
        success: false,
        error: '问题太长啦，控制在 100 字以内噜',
      };
    }

    try {
      const reply = await this.petService.chat(question);
      return {
        success: true,
        data: {
          reply,
        },
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : '噜噜走神了，再问一次噜';
      console.error('[pet] chat failed:', error);
      return {
        success: false,
        error: message,
      };
    }
  }

  @Post('meme/battle')
  @HttpCode(200)
  async battle(
    @Body() body: { message?: string },
    @Body('x-tt-openid') _openId?: string,
  ) {
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    if (!message) {
      return {
        success: false,
        error: '先把对方的话丢进来，军师才能出招',
      };
    }
    if (message.length > 60) {
      return {
        success: false,
        error: '话太长啦，控制在 60 字以内',
      };
    }

    try {
      const moves = await this.battleService.pickMoves(message);
      return {
        success: true,
        data: {
          message,
          moves,
        },
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : '军师推演卡住了，再试一次';
      console.error('[battle] pick failed:', error);
      return {
        success: false,
        error: message,
      };
    }
  }
}
