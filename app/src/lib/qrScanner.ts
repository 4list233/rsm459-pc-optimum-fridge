/**
 * F1 / build brief item 1: thin wrapper around @zxing/browser's continuous QR decoder.
 * Kept as its own module (rather than calling @zxing/browser directly from
 * src/screens/Checkout.tsx) so component tests can mock *this* file — "mock the camera
 * library" from the build brief — without depending on zxing's own API surface
 * (ASSUMPTIONS.md).
 *
 * Day-3 bundle-size pass (build brief item 7): `@zxing/browser` is dynamically imported
 * inside startQrScanner() rather than statically at module top, so it lands in its own
 * chunk instead of the main bundle — most visitors to the Fridge/Tonight/Savings/etc.
 * screens never touch the camera at all. vite-plugin-pwa's `workbox.globPatterns` globs
 * every built JS file in dist/, so this chunk is still precached for offline (F10) even
 * though it's not in the initial load.
 */
type ZxingBrowserModule = typeof import('@zxing/browser');
let zxingModulePromise: Promise<ZxingBrowserModule> | null = null;

function loadZxing(): Promise<ZxingBrowserModule> {
  zxingModulePromise ??= import('@zxing/browser');
  return zxingModulePromise;
}

export interface QrScannerHandle {
  stop(): void;
}

export type QrScannerErrorReason = 'permission-denied' | 'no-camera' | 'unknown';

export class QrScannerError extends Error {
  reason: QrScannerErrorReason;
  constructor(reason: QrScannerErrorReason, message: string) {
    super(message);
    this.reason = reason;
  }
}

function classifyStartError(err: unknown): QrScannerError {
  if (err instanceof DOMException) {
    if (err.name === 'NotAllowedError' || err.name === 'SecurityError') {
      return new QrScannerError('permission-denied', 'Camera permission was denied.');
    }
    if (err.name === 'NotFoundError') {
      return new QrScannerError('no-camera', 'No camera was found on this device.');
    }
  }
  const message = err instanceof Error ? err.message : String(err);
  return new QrScannerError('unknown', message);
}

/**
 * Starts continuously decoding QR codes from the given <video> element using the device's
 * camera. `onDecode` fires once per successfully decoded QR payload (the caller is
 * responsible for its own duplicate-scan debouncing — see src/logic/scanDebounce.ts).
 * Rejects with a QrScannerError if the camera can't be started at all (permission denied,
 * no camera, etc.) so the caller can fall back to the tap-to-add grid (F1's hidden fallback).
 */
export async function startQrScanner(videoEl: HTMLVideoElement, onDecode: (text: string) => void): Promise<QrScannerHandle> {
  const { BrowserQRCodeReader } = await loadZxing();
  const reader = new BrowserQRCodeReader();
  try {
    const controls = await reader.decodeFromVideoDevice(undefined, videoEl, (result, error) => {
      if (result) {
        onDecode(result.getText());
        return;
      }
      // zxing's continuous decoder calls back with a NotFoundException on every frame where
      // no code is in view — that's the expected steady state while the camera is just
      // pointed at nothing in particular, not a real error worth surfacing.
      if (error && error.getKind() !== 'NotFoundException') {
        console.warn('[qrScanner] decode error', error);
      }
    });
    return { stop: () => controls.stop() };
  } catch (err) {
    throw classifyStartError(err);
  }
}
