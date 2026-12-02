import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CATALOG_ITEMS, type CatalogItem } from '../data/seed/groceries';
import { addCheckoutItem } from '../lib/checkout';
import { playScanBeep } from '../lib/audio';
import { startQrScanner, QrScannerError, type QrScannerHandle } from '../lib/qrScanner';
import { createScanDebouncer } from '../logic/scanDebounce';
import { useDemoNow } from '../hooks/useDemoNow';
import { ScanToast } from '../components/ScanToast';
import { IllustrativeDataNote } from '../components/IllustrativeDataNote';
import { TapToAddGrid } from '../components/TapToAddGrid';

type CameraState = 'checking' | 'active' | 'unavailable';

const LONG_PRESS_MS = 800;
/** How long the "scanned" toast stays up before auto-dismissing. */
const TOAST_VISIBLE_MS = 1600;

function catalogItemBySku(skuId: string): CatalogItem | undefined {
  return CATALOG_ITEMS.find((item) => item.sku_id === skuId);
}

/**
 * F1 Checkout/Scan: camera QR scan with the hidden tap-to-add fallback, both sharing one
 * add path (beep + slide-in toast + write to today's purchase/inventory). See
 * ASSUMPTIONS.md for the "checkout always starts a new session on top of the seed" and
 * "visible + long-press fallback trigger" decisions.
 */
export function Checkout() {
  const navigate = useNavigate();
  const now = useDemoNow();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scannerHandleRef = useRef<QrScannerHandle | null>(null);
  const debouncerRef = useRef(createScanDebouncer());
  const toastTimerRef = useRef<number | null>(null);
  const headerPressTimerRef = useRef<number | null>(null);

  const [cameraState, setCameraState] = useState<CameraState>('checking');
  const [cameraUnavailableReason, setCameraUnavailableReason] = useState<string | null>(null);
  const [showTapGrid, setShowTapGrid] = useState(false);
  const [toast, setToast] = useState<{ item: CatalogItem; key: number } | null>(null);
  const [scannedThisSession, setScannedThisSession] = useState<CatalogItem[]>([]);
  const [finished, setFinished] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const toastKeyRef = useRef(0);
  // Review finding #3: mirrors `finished` into a ref so the camera's async start()/onDecode
  // callbacks (which can fire well after this render, including a startQrScanner() call that
  // only resolves after "Finish checkout" was already pressed) can check the *current* value
  // synchronously instead of a stale closure over the `finished` state at the time they were
  // created.
  const finishedRef = useRef(false);

  const showScannedToast = useCallback((item: CatalogItem) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastKeyRef.current += 1;
    setToast({ item, key: toastKeyRef.current });
    toastTimerRef.current = window.setTimeout(() => setToast(null), TOAST_VISIBLE_MS);
  }, []);

  const handleAdd = useCallback(
    async (skuId: string) => {
      if (finishedRef.current) {
        // Review finding #3: "Finish checkout" was already pressed — ignore any callback
        // that still manages to fire (a late scanner decode, or a camera start that only
        // resolves after finish; see the camera effect below). Checked before the debounce
        // so a late duplicate doesn't even touch the debouncer's state.
        return;
      }
      if (!debouncerRef.current.shouldAccept(skuId, performance.now())) {
        // Review finding #1: deliberately real monotonic time here, not the demo clock
        // (`now`, everywhere else in this file/app) — the demo clock freezes after a
        // reset and can jump backwards (DemoControlStrip's "+1 day" etc.), either of which
        // would make a genuine re-scan 2+ real seconds later look like an instant duplicate,
        // or suppress a code outright. The debounce exists purely to collapse the camera
        // re-firing the same code across consecutive video frames, which is about real
        // elapsed wall-clock time, not where the demo clock currently points.
        // Duplicate scan of the same code within the debounce window (build brief item 1)
        // — expected steady state while the camera keeps the same code in frame, not an
        // error, so there is nothing to show the user.
        return;
      }
      const catalog = catalogItemBySku(skuId);
      if (!catalog) {
        setAddError(`Unrecognized item code: ${skuId}`);
        return;
      }
      try {
        await addCheckoutItem(skuId, now);
        playScanBeep();
        showScannedToast(catalog);
        setScannedThisSession((prev) => [...prev, catalog]);
        setAddError(null);
      } catch (err) {
        setAddError(err instanceof Error ? err.message : String(err));
      }
    },
    [now, showScannedToast]
  );

  // handleAdd closes over `now`, which changes on every demo-clock tick; keep a ref so the
  // scanner callback (bound once, below) always calls the latest version instead of a stale
  // closure from whatever render happened to be active when the camera effect first ran.
  const handleAddRef = useRef(handleAdd);
  useEffect(() => {
    handleAddRef.current = handleAdd;
  }, [handleAdd]);

  useEffect(() => {
    let cancelled = false;

    async function start() {
      if (!window.isSecureContext) {
        // getUserMedia is refused outside a secure context (HTTPS, or localhost). This is
        // the single biggest demo-day technical risk (PRD §11) — fail straight to the
        // fallback with a plain explanation rather than letting the browser throw.
        if (!cancelled) {
          setCameraUnavailableReason('Camera needs HTTPS (see README.md "On a phone, same Wi-Fi") — add items below instead.');
          setCameraState('unavailable');
          setShowTapGrid(true);
        }
        return;
      }
      const videoEl = videoRef.current;
      if (!videoEl) return;
      try {
        const handle = await startQrScanner(videoEl, (text) => {
          void handleAddRef.current(text);
        });
        if (cancelled || finishedRef.current) {
          // Review finding #3: "Finish checkout" was pressed while the camera was still
          // starting up (startQrScanner() resolved late) — stop it immediately instead of
          // leaving the camera light on and setting cameraState to 'active' behind the
          // receipt view.
          handle.stop();
          return;
        }
        scannerHandleRef.current = handle;
        setCameraState('active');
      } catch (err) {
        if (cancelled) return;
        const reason =
          err instanceof QrScannerError && err.reason === 'permission-denied'
            ? 'Camera access was denied — add items below instead.'
            : err instanceof QrScannerError && err.reason === 'no-camera'
              ? 'No camera was found on this device — add items below instead.'
              : "The camera couldn't start — add items below instead.";
        setCameraUnavailableReason(reason);
        setCameraState('unavailable');
        setShowTapGrid(true);
      }
    }

    void start();

    return () => {
      cancelled = true;
      scannerHandleRef.current?.stop();
      scannerHandleRef.current = null;
    };
    // handleAdd is intentionally not a dependency: re-running this effect every time `now`
    // ticks would restart the camera stream, which would flicker the live preview for no
    // reason. The scanner's onDecode closure reads `now` fresh via handleAddRef instead.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (headerPressTimerRef.current !== null) window.clearTimeout(headerPressTimerRef.current);
    };
  }, []);

  // Review finding #3: "Finish checkout" shows the receipt but, without this, never actually
  // stopped the camera — decoding kept running (so a late scan still added items, now behind
  // a screen with no add-path UI at all) and the camera's light/MediaStream stayed on, which
  // would be a visible, confusing bug live on stage. Stop decoding and release every track on
  // the <video> element's stream the moment `finished` flips true, and keep finishedRef in
  // sync so the async callbacks above can check it synchronously.
  useEffect(() => {
    finishedRef.current = finished;
    if (!finished) return;

    scannerHandleRef.current?.stop();
    scannerHandleRef.current = null;

    // `MediaStream` doesn't exist at all in some test environments (jsdom) — guard with
    // `typeof` so this stays a no-op there instead of throwing, the same "don't let a
    // missing browser API break the flow" posture as src/lib/audio.ts's beep.
    const stream = videoRef.current?.srcObject;
    if (typeof MediaStream !== 'undefined' && stream instanceof MediaStream) {
      stream.getTracks().forEach((track) => track.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
    }
  }, [finished]);

  const startHeaderLongPress = () => {
    headerPressTimerRef.current = window.setTimeout(() => setShowTapGrid(true), LONG_PRESS_MS);
  };
  const cancelHeaderLongPress = () => {
    if (headerPressTimerRef.current !== null) {
      window.clearTimeout(headerPressTimerRef.current);
      headerPressTimerRef.current = null;
    }
  };

  if (finished) {
    return (
      <div className="checkout-screen checkout-receipt">
        <h2>Checkout complete</h2>
        <IllustrativeDataNote />
        <div className="card">
          <p className="checkout-receipt-summary">
            {scannedThisSession.length} item{scannedThisSession.length === 1 ? '' : 's'} logged to My Fridge
          </p>
          <ul className="checkout-receipt-list">
            {scannedThisSession.map((item, i) => (
              <li key={`${item.sku_id}-${i}`}>
                {item.item_name} — ${item.price.toFixed(2)}
                {item.is_no_name ? ' · No Name' : ''}
              </li>
            ))}
          </ul>
          <button type="button" className="primary-button" onClick={() => navigate('/my-fridge')}>
            Go to Fridge
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-screen">
      <IllustrativeDataNote />
      <div
        className="checkout-till-header"
        onMouseDown={startHeaderLongPress}
        onMouseUp={cancelHeaderLongPress}
        onMouseLeave={cancelHeaderLongPress}
        onTouchStart={startHeaderLongPress}
        onTouchEnd={cancelHeaderLongPress}
        onTouchCancel={cancelHeaderLongPress}
      >
        <span className="checkout-till-header-label">Till · No Frills</span>
        <span className="checkout-till-header-count">{scannedThisSession.length} scanned</span>
      </div>

      <div className="checkout-camera-wrap">
        <video
          ref={videoRef}
          className="checkout-camera-video"
          style={{ display: cameraState === 'active' ? 'block' : 'none' }}
          muted
          playsInline
        />
        {cameraState === 'checking' && <p className="checkout-camera-status">Starting camera…</p>}
        {cameraState === 'unavailable' && cameraUnavailableReason && (
          <p className="checkout-camera-status checkout-camera-status-reason">{cameraUnavailableReason}</p>
        )}
        {toast && <ScanToast item={toast.item} animationKey={toast.key} />}
      </div>

      {addError && <p className="checkout-add-error">{addError}</p>}

      {cameraState === 'active' && !showTapGrid && (
        <button type="button" className="checkout-manual-add-button" onClick={() => setShowTapGrid(true)}>
          + Add manually
        </button>
      )}

      {showTapGrid && (
        <TapToAddGrid
          onAdd={(skuId) => void handleAdd(skuId)}
        />
      )}

      <button
        type="button"
        className="primary-button checkout-finish-button"
        onClick={() => setFinished(true)}
        disabled={scannedThisSession.length === 0}
      >
        Finish checkout
      </button>
    </div>
  );
}
