import { AllowedProviderId, isAllowedProvider } from '../providers/constants';

type PendingCall = {
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
};

class SandboxWorkerClient {
  private worker: Worker | null = null;
  private pending = new Map<string, PendingCall>();

  private getWorker(): Worker {
    if (typeof window === 'undefined') {
      throw new Error('SandboxWorker hanya berjalan di browser.');
    }
    if (!this.worker) {
      this.worker = new Worker(new URL('./provider.worker.ts', import.meta.url));
      this.worker.onmessage = (e: MessageEvent) => {
        const { id, ok, result, error, code } = e.data;
        const job = this.pending.get(id);
        if (!job) return;
        this.pending.delete(id);
        if (ok) {
          job.resolve(result);
        } else {
          const err = new Error(error);
          (err as Error & { code?: string }).code = code;
          job.reject(err);
        }
      };
    }
    return this.worker;
  }

  public call<T>(
    provider: AllowedProviderId,
    moduleName: 'catalog' | 'posts' | 'meta' | 'episodes' | 'stream',
    method: string,
    args: unknown[] = []
  ): Promise<T> {
    if (!isAllowedProvider(provider)) {
      return Promise.reject(new Error(`Provider tidak diizinkan: ${provider}`));
    }
    const id = crypto.randomUUID();
    const worker = this.getWorker();
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, {
        resolve: resolve as (v: unknown) => void,
        reject,
      });
      worker.postMessage({ id, provider, moduleName, method, args });
    });
  }

  public reset() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.pending.clear();
  }
}

export const sandboxClient = new SandboxWorkerClient();
