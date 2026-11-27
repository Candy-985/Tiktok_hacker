/**
 * DEV 本地无有效委托令牌时的兜底：用应用凭证换取 client_token 并缓存。
 * 仅对无需用户授权的开放域 OpenAPI / AI 平台文本兜底模型使用；
 * 线上（APP_ENV!=DEV）走云调用链路，由平台注入鉴权，不使用本兜底。
 * 依据：OpenAPI 使用规范「DEV 本地无有效 delegatetoken 时的兜底」。
 */

const CLIENT_TOKEN_URL = 'https://open.douyin.com/oauth/client_token/';
/** 提前 5 分钟视为过期 */
const EXPIRE_BUFFER_MS = 5 * 60 * 1000;

type CachedToken = {
  token: string;
  expiresAt: number;
};

let cached: CachedToken | null = null;
let pendingFetch: Promise<string | undefined> | null = null;

async function fetchClientToken(): Promise<string | undefined> {
  const clientKey = process.env.APP_ID;
  const clientSecret = process.env.APP_ID_SECRET;
  if (!clientKey || !clientSecret) {
    console.error('[client-token] APP_ID / APP_ID_SECRET missing, skip token fetch');
    return undefined;
  }

  const body = new URLSearchParams({
    client_key: clientKey,
    client_secret: clientSecret,
    grant_type: 'client_credential',
  }).toString();

  const response = await fetch(CLIENT_TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!response.ok) {
    throw new Error(`client_token http ${response.status}`);
  }
  const payload = (await response.json()) as {
    data?: { access_token?: string; error_code?: number; expires_in?: number };
  };
  if (payload.data?.error_code !== 0 || !payload.data?.access_token) {
    throw new Error(`client_token exchange failed: ${payload.data?.error_code ?? 'unknown'}`);
  }
  const expiresInMs = (payload.data.expires_in ?? 7200) * 1000;
  cached = {
    token: payload.data.access_token,
    expiresAt: Date.now() + expiresInMs - EXPIRE_BUFFER_MS,
  };
  return cached.token;
}

/** 取可用的 client_token；失败时返回 undefined 并让调用方按原有错误路径处理 */
export async function getClientToken(): Promise<string | undefined> {
  if (process.env.APP_ENV !== 'DEV') {
    // 云调用环境不需要业务代码额外传 token
    return undefined;
  }
  if (cached && Date.now() < cached.expiresAt) {
    return cached.token;
  }
  if (!pendingFetch) {
    pendingFetch = fetchClientToken()
      .catch((error) => {
        console.error('[client-token] fetch failed:', error);
        return undefined;
      })
      .finally(() => {
        pendingFetch = null;
      });
  }
  return pendingFetch;
}
