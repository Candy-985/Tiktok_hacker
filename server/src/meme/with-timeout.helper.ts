/**
 * 上游调用超时保护：平台文本模型 / 内容安全接口偶发挂起时，
 * 业务接口不能跟着一直挂着（小程序侧只会看到转圈），这里统一加超时并给出可重试的文案。
 */
export class UpstreamTimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UpstreamTimeoutError';
  }
}

/** 给 Promise 加超时；超时抛 UpstreamTimeoutError，原任务结果被丢弃 */
export function withTimeout<T>(task: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) {
        return;
      }
      settled = true;
      reject(new UpstreamTimeoutError(message));
    }, ms);
    // 不让超时定时器拖住进程退出
    (timer as unknown as { unref?: () => void }).unref?.();

    task.then(
      (value) => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}

/** 内容安全检测超时（短）与文本生成超时（长）的统一配置
 *  文本生成实际观测：短对话 ~11s，长系统提示词（含全量贴纸目录）+ JSON 双款输出可达 30s+，
 *  超时放宽到 45s（仍在小程序前端 60s 容器上限与 AI 平台下游 120s 之内），避免网关慢时段误报失败 */
export const CENSOR_TIMEOUT_MS = 8000;
export const GENERATE_TIMEOUT_MS = 45000;
