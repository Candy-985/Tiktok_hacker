import type {
  AIPlatformOpenAPIResponse,
  GenerateResponseData,
} from '@open-dy/ai_coding_sdk/ai_platform_llm';

export type GenerateTextErrorKind =
  | 'gateway_error'
  | 'no_text'
  | 'auth_error'
  | 'timeout'
  | 'aborted'
  | 'request_error';

type GenerateTextErrorDetails = {
  errNo?: number;
  logId?: string;
  finishReason?: string;
  status?: number;
  cause?: unknown;
};

export class GenerateTextError extends Error {
  constructor(
    readonly kind: GenerateTextErrorKind,
    message: string,
    readonly details: GenerateTextErrorDetails = {},
  ) {
    super(message, { cause: details.cause });
    this.name = 'GenerateTextError';
  }
}

export type GeneratedText = {
  text: string;
  data: GenerateResponseData;
  logId?: string;
};

/** 非流式契约：Message 是对象；Content 优先，否则按顺序串联 Parts[].Text。 */
export function extractGenerateText(
  response: AIPlatformOpenAPIResponse<GenerateResponseData>,
): GeneratedText {  // 先处理业务失败，不能因 data 为空或仍带有文本而覆盖原始错误。
  if (response.err_no !== 0) {
    throw new GenerateTextError('gateway_error', response.err_msg || 'ai_platform_gateway_error', {
      errNo: response.err_no,
      logId: response.log_id,
    });
  }

  const data = response.data;
  const message = data?.Message;
  let text = '';
  if (message && typeof message === 'object') {
    if (typeof message.Content === 'string' && message.Content.trim()) {
      text = message.Content;
    } else if (Array.isArray(message.Parts)) {
      text = message.Parts
        .map((part) => (typeof part?.Text === 'string' ? part.Text : ''))
        .join('');
    }
  }

  if (!text.trim()) {
    // 仅表示成功响应没有可用正文，不能据此认定鉴权失败或模型未生成。
    throw new GenerateTextError('no_text', 'generate_succeeded_but_no_text', {
      errNo: response.err_no,
      logId: response.log_id,
      finishReason: data?.FinishReason,
    });
  }
  return { text, data, logId: response.log_id };
}

/** 只按明确的传输状态分类；保留 SDK 原始异常，不猜业务错误码含义。 */
export function normalizeGenerateTextError(error: unknown): GenerateTextError {
  if (error instanceof GenerateTextError) return error;
  const record =
    error && typeof error === 'object' ? (error as Record<string, unknown>) : {};
  const message =
    typeof record.message === 'string' && record.message
      ? record.message
      : 'ai_platform_request_error';
  return new GenerateTextError('request_error', message, { cause: error });
}
