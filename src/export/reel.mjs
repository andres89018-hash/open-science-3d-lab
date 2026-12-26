/** Deterministic 9:16 vertical Reel (1080x1920) canvas recorder for WebGL/Three.js scenes. */

export const REEL_PRESET_9_16 = Object.freeze({
  width: 1080,
  height: 1920,
  fps: 30,
  mimeType: 'video/webm;codecs=vp9',
});

export function captureReelCanvas(
  canvas,
  { fps = REEL_PRESET_9_16.fps, durationSec = 10, mimeType = REEL_PRESET_9_16.mimeType } = {},
) {
  if (!canvas || typeof canvas.captureStream !== 'function') {
    throw new Error('Canvas con captureStream() es obligatorio para exportar Reel 9:16.');
  }
  const safeDurationMs = Math.max(1000, Math.min(60000, Math.round(Number(durationSec) * 1000)));
  const stream = canvas.captureStream(fps);
  const supportedMime =
    typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mimeType)
      ? mimeType
      : 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType: supportedMime });
  const chunks = [];

  return new Promise((resolve, reject) => {
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onerror = (ev) => reject(ev.error ?? new Error('MediaRecorder error'));
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: supportedMime }));
    };
    recorder.start();
    setTimeout(() => {
      if (recorder.state !== 'inactive') recorder.stop();
    }, safeDurationMs);
  });
}
