/**
 * 应用凭证兜底：用应用凭证换取 client_token 并缓存。
 *
 * censorImage / censorText 为开放域、无需用户授权、凭证类型 application_token 的 OpenAPI，
 * 平台规范明确允许使用应用侧凭证。线上容器若已注入 APP_ID_SECRET，显式凭证保证检测链路
 * 不依赖云调用隐式注入；凭证缺失或换取失败时返回 undefined，由云调用注入链路承接，
 * 两种链路任一生效即可完成检测。
 * 依据：OpenAPI 使用规范「DEV 本地无有效 delegatetoken 时的兜底」。
 */

const CLIENT_TOKEN_URL = 'https://open.douyin.com/oauth/client_token/';
/** 提前 5 分钟视为过期 */
const EXPIRE_BUFFER_MS = 5 * 60 * 1000;
/** 换取失败后的冷却期：避免凭证缺失的容器上每个请求都白等一次换取 */
const FAILURE_COOLDOWN_MS = 15 * 1000;

type CachedToken = {
  token: string;
  expiresAt: number;
};

let cached: CachedToken | null = null;
let pendingFetch: Promise<string | undefined> | null = null;
let lastFailureAt = 0;

async function fetchClientToken(): Promise<string | undefined> {
  const clientKey = process.env.APP_ID;
  const clientSecret = process.env.APP_ID_SECRET;
  if (!clientKey || !clientSecret) {
    // 容器未注入应用凭证：静默返回（由云调用注入链路承接），冷却期内不再重复打日志
    if (Date.now() - lastFailureAt >= FAILURE_COOLDOWN_MS) {
      lastFailureAt = Date.now();
      console.error('[client-token] APP_ID / APP_ID_SECRET missing, fallback to cloud injection');
    }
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
  if (cached && Date.now() < cached.expiresAt) {
    return cached.token;
  }
  if (Date.now() - lastFailureAt < FAILURE_COOLDOWN_MS) {
    return undefined;
  }
  if (!pendingFetch) {
    pendingFetch = fetchClientToken()
      .then((token) => {
        if (!token) {
          lastFailureAt = Date.now();
        }
        return token;
      })
      .catch((error) => {
        lastFailureAt = Date.now();
        console.error('[client-token] fetch failed:', error);
        return undefined;
      })
      .finally(() => {
        pendingFetch = null;
      });
  }
  return pendingFetch;
}
