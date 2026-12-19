import { createGifBuilder } from './gif-worker.js?v=46.2026.12.19.13.42';

export function createGifSession(w, h, delayCs = 17) {
  let worker = null;
  let fallbackBuilder = null;

  if (typeof Worker !== 'undefined') {
    try {
      worker = new Worker(new URL('./gif-worker.js?v=46.2026.12.19.13.42', import.meta.url), { type: 'module' });
      worker.postMessage({ type: 'init', w, h, delayCs });
    } catch {
      worker = null;
    }
  }

  return {
    pushFrame(rgba, index) {
      if (!worker) {
        if (!fallbackBuilder) fallbackBuilder = createGifBuilder(w, h, rgba, delayCs);
        fallbackBuilder.frame(rgba);
        return Promise.resolve();
      }
      return new Promise((resolve, reject) => {
        const onMessage = ({ data }) => {
          if (data.type === 'ack' && data.index === index) {
            cleanup();
            resolve();
          } else if (data.type === 'error') {
            cleanup();
            reject(new Error(data.message));
          }
        };
        const onError = err => {
          cleanup();
          reject(err instanceof Error ? err : new Error('GIF worker error'));
        };
        const cleanup = () => {
          worker.removeEventListener('message', onMessage);
          worker.removeEventListener('error', onError);
        };
        worker.addEventListener('message', onMessage);
        worker.addEventListener('error', onError);
        const copy = new Uint8ClampedArray(rgba);
        worker.postMessage({ type: 'frame', index, buffer: copy.buffer }, [copy.buffer]);
      });
    },
    finish() {
      if (!worker) return Promise.resolve(fallbackBuilder.finish());
      return new Promise((resolve, reject) => {
        const onMessage = ({ data }) => {
          if (data.type === 'done') {
            worker.terminate();
            worker = null;
            resolve(data.blob);
          } else if (data.type === 'error') {
            worker.terminate();
            worker = null;
            reject(new Error(data.message));
          }
        };
        const onError = err => {
          worker.terminate();
          worker = null;
          reject(err instanceof Error ? err : new Error('GIF worker error'));
        };
        worker.addEventListener('message', onMessage);
        worker.addEventListener('error', onError);
        worker.postMessage({ type: 'finish' });
      });
    },
    abort() {
      if (worker) {
        worker.terminate();
        worker = null;
      }
    }
  };
}
