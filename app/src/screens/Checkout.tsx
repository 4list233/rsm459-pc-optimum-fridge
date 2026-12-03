import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CHECKOUT_ITEMS, type CatalogItem } from '../data/seed/groceries';
import {
  addToFridge,
  checkoutTotal,
  itemsAddedLabel,
  recordCardCheckout,
  shouldAskToUpdateFridge,
  splitByFood,
  type CardCheckoutResult,
} from '../lib/checkout';
import { playScanBeep } from '../lib/audio';
import { startQrScanner, QrScannerError, type QrScannerHandle } from '../lib/qrScanner';
import { createScanDebouncer } from '../logic/scanDebounce';
import { useDemoNow } from '../hooks/useDemoNow';
import { useUser } from '../hooks/useAppData';
import { FoodIcon } from '../components/FoodArt';
import { BottomSheet } from '../components/BottomSheet';
import { ScanToast } from '../components/ScanToast';
import { IllustrativeDataNote } from '../components/IllustrativeDataNote';
import { TapToAddGrid } from '../components/TapToAddGrid';

type CameraState = 'checking' | 'active' | 'unavailable';

/** till -> collect -> tapping -> points -> ask -> receipt; "No thanks" goes collect -> receipt. */
type Phase = 'till' | 'collect' | 'tapping' | 'points' | 'ask' | 'receipt';

/** What happened to the fridge, for the receipt. */
type FridgeOutcome = { kind: 'added'; count: number } | { kind: 'not-now' } | { kind: 'no-card' };

const LONG_PRESS_MS = 800;
/** How long the "scanned" toast stays up before auto-dismissing. */
const TOAST_VISIBLE_MS = 1600;
/** Long enough for the room to see the card tap. */
const CARD_TAP_MS = 900;
/** Long enough to read "+N pts" aloud before the fridge question replaces it. */
const POINTS_VISIBLE_MS = 1600;
/** How long the automatic-add toast stays on the receipt. */
const FRIDGE_TOAST_MS = 4000;

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

function PointsEarned({ points }: { points: number }) {
  return (
    <>
      <p className="checkout-points-earned">+{points} pts added to your PC Optimum account</p>
      <p className="illustrative-data-note">illustrative</p>
    </>
  );
}

function ItemArt({ item }: { item: CatalogItem }) {
  return (
    <span className="checkout-item-art" aria-hidden="true">
      <FoodIcon name={item.item_name} category={item.category} />
    </span>
  );
}

/**
 * F1 Checkout: a simulated Loblaws till. Camera QR scan and the tap-to-add fallback share one
 * add path (beep + toast + receipt line). Nothing is written until the card is tapped, and
 * nothing reaches the fridge until the member agrees — see src/lib/checkout.ts and
 * ASSUMPTIONS.md "PC checkout".
 */
export function Checkout() {
  const navigate = useNavigate();
  const now = useDemoNow();
  const member = useUser();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const debouncerRef = useRef(createScanDebouncer());
  const toastTimerRef = useRef<number | null>(null);
  const headerPressTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const addingRef = useRef(false);
  const toastKeyRef = useRef(0);

  const [cameraState, setCameraState] = useState<CameraState>('checking');
  const [cameraUnavailableReason, setCameraUnavailableReason] = useState<string | null>(null);
  const [showTapGrid, setShowTapGrid] = useState(false);
  const [toast, setToast] = useState<{ item: CatalogItem; key: number } | null>(null);
  const [scanned, setScanned] = useState<CatalogItem[]>([]);
  const [addError, setAddError] = useState<string | null>(null);
  const [result, setResult] = useState<CardCheckoutResult | null>(null);
  const [outcome, setOutcome] = useState<FridgeOutcome | null>(null);
  const [showFridgeToast, setShowFridgeToast] = useState(false);
  const [phase, setPhase] = useState<Phase>('till');
  // Mirrors `phase` so a late scan callback or a second tap sees the current value at once,
  // not a stale closure over the state.
  const phaseRef = useRef<Phase>('till');
  const goTo = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };
  const tillOpen = phase === 'till';

  const handleAdd = useCallback((skuId: string) => {
    if (phaseRef.current !== 'till') return; // a scan that lands after "Finish & pay"
    // Deliberately real monotonic time, not the demo clock (which freezes and jumps): the
    // debounce only collapses the camera re-reading one code across consecutive frames.
    if (!debouncerRef.current.shouldAccept(skuId, performance.now())) return;
    const item = CHECKOUT_ITEMS.find((c) => c.sku_id === skuId);
    if (!item) {
      setAddError(`Unrecognized item code: ${skuId}`);
      return;
    }
    playScanBeep();
    setScanned((prev) => [...prev, item]);
    setAddError(null);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastKeyRef.current += 1;
    setToast({ item, key: toastKeyRef.current });
    toastTimerRef.current = window.setTimeout(() => setToast(null), TOAST_VISIBLE_MS);
  }, []);

  // The camera runs only while the till is open: "Finish & pay" stops it and releases its
  // tracks (the camera light must go off), and closing the points sheet starts it again.
  useEffect(() => {
    if (!tillOpen) return;
    let cancelled = false;
    let handle: QrScannerHandle | null = null;
    const videoEl = videoRef.current;

    async function start() {
      setCameraState('checking');
      if (!window.isSecureContext) {
        // getUserMedia is refused outside HTTPS/localhost — the biggest demo-day technical
        // risk (PRD §11) — so go straight to the fallback with a plain explanation.
        setCameraUnavailableReason('Camera needs HTTPS (see README.md "On a phone, same Wi-Fi") — add items below instead.');
        setCameraState('unavailable');
        setShowTapGrid(true);
        return;
      }
      if (!videoEl) return;
      try {
        const started = await startQrScanner(videoEl, (text) => {
          // A decode already in flight when this session stopped must not count as a scan.
          if (!cancelled) handleAdd(text);
        });
        if (cancelled) {
          started.stop(); // finished starting only after the till closed
          return;
        }
        handle = started;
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
      handle?.stop();
      // `MediaStream` doesn't exist in jsdom, hence the typeof guard.
      const stream = videoEl?.srcObject;
      if (videoEl && typeof MediaStream !== 'undefined' && stream instanceof MediaStream) {
        stream.getTracks().forEach((track) => track.stop());
        videoEl.srcObject = null;
      }
    };
  }, [tillOpen, handleAdd]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (headerPressTimerRef.current !== null) window.clearTimeout(headerPressTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!showFridgeToast) return;
    const timer = window.setTimeout(() => setShowFridgeToast(false), FRIDGE_TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [showFridgeToast]);

  const startHeaderLongPress = () => {
    headerPressTimerRef.current = window.setTimeout(() => setShowTapGrid(true), LONG_PRESS_MS);
  };
  const cancelHeaderLongPress = () => {
    if (headerPressTimerRef.current !== null) {
      window.clearTimeout(headerPressTimerRef.current);
      headerPressTimerRef.current = null;
    }
  };

  const showReceipt = (next: FridgeOutcome) => {
    setOutcome(next);
    goTo('receipt');
  };

  const handleTapCard = async () => {
    if (phaseRef.current !== 'collect') return;
    setAddError(null);
    goTo('tapping');
    await wait(CARD_TAP_MS);
    if (!mountedRef.current) return; // left the screen (or Reset) before the tap registered
    let recorded: CardCheckoutResult;
    try {
      recorded = await recordCardCheckout(scanned, now);
    } catch (err) {
      setAddError(err instanceof Error ? err.message : String(err));
      goTo('collect');
      return;
    }
    if (!mountedRef.current) return;
    setResult(recorded);
    goTo('points');
    await wait(POINTS_VISIBLE_MS);
    if (!mountedRef.current) return;
    try {
      if (await shouldAskToUpdateFridge()) {
        if (mountedRef.current) goTo('ask');
        return;
      }
      if (!mountedRef.current) return;
      const count = await addToFridge(recorded.additions, now);
      if (!mountedRef.current) return;
      setShowFridgeToast(true);
      showReceipt({ kind: 'added', count });
    } catch (err) {
      // The purchase is already recorded; asking lets the member retry only the fridge part.
      setAddError(err instanceof Error ? err.message : String(err));
      goTo('ask');
    }
  };

  const handleUpdateFridge = async () => {
    if (!result || addingRef.current) return; // a double tap must not add everything twice
    addingRef.current = true;
    try {
      const count = await addToFridge(result.additions, now);
      setAddError(null);
      showReceipt({ kind: 'added', count });
    } catch (err) {
      setAddError(err instanceof Error ? err.message : String(err));
    } finally {
      addingRef.current = false;
    }
  };

  const handleNotNow = () => {
    if (addingRef.current) return;
    showReceipt({ kind: 'not-now' });
  };

  const total = checkoutTotal(scanned);
  const { food, nonFood } = splitByFood(scanned);
  const errorNote = addError && (
    <p className="checkout-add-error" role="alert">
      {addError}
    </p>
  );

  if (phase === 'receipt' && outcome) {
    return (
      <div className="checkout-screen checkout-receipt">
        {showFridgeToast && outcome.kind === 'added' && (
          <div className="scan-toast checkout-fridge-toast" role="status">
            {itemsAddedLabel(outcome.count)}
          </div>
        )}
        <h2>Checkout complete</h2>
        <IllustrativeDataNote />
        <p className="illustrative-data-note">Concept mock: no real order placed.</p>
        <div className="card">
          <p className="checkout-receipt-summary">
            {outcome.kind === 'added' && itemsAddedLabel(outcome.count)}
            {outcome.kind === 'not-now' && 'Not added to My Fridge'}
            {outcome.kind === 'no-card' &&
              "No PC Optimum card — this purchase isn't linked, so My Fridge wasn't updated"}
          </p>
          {result && <PointsEarned points={result.points} />}
          <ul className="checkout-receipt-list">
            {scanned.map((item, i) => (
              <li key={`${item.sku_id}-${i}`} className="checkout-item-row">
                <ItemArt item={item} />
                <span>
                  {item.item_name} — ${item.price.toFixed(2)}
                  {item.is_no_name ? ' · No Name' : ''}
                </span>
              </li>
            ))}
          </ul>
          <p className="till-total">
            <span>Total</span>
            <span>${total.toFixed(2)}</span>
          </p>
          <div className="checkout-flow-buttons">
            {outcome.kind === 'no-card' && (
              <button type="button" className="primary-button" onClick={() => navigate('/my-fridge/add/manual')}>
                Add manually
              </button>
            )}
            <button
              type="button"
              className={outcome.kind === 'no-card' ? 'btn-secondary' : 'primary-button'}
              onClick={() => navigate('/my-fridge')}
            >
              Go to Fridge
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-screen">
      <IllustrativeDataNote />
      <p className="illustrative-data-note">Concept mock: no real order placed.</p>
      <div
        className="checkout-till-header"
        onMouseDown={startHeaderLongPress}
        onMouseUp={cancelHeaderLongPress}
        onMouseLeave={cancelHeaderLongPress}
        onTouchStart={startHeaderLongPress}
        onTouchEnd={cancelHeaderLongPress}
        onTouchCancel={cancelHeaderLongPress}
      >
        <span className="checkout-till-header-label">Loblaws · Till 4</span>
        <span className="checkout-till-header-count">{scanned.length} scanned</span>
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

      <div className="till-lines">
        <ul className="checkout-receipt-list" aria-label="Scanned items">
          {/* Newest first, so the item just scanned is always in view. */}
          {scanned
            .map((item, i) => (
              <li key={i} className="till-line">
                <ItemArt item={item} />
                <span className="till-line-name">{item.item_name}</span>
                <span>${item.price.toFixed(2)}</span>
              </li>
            ))
            .reverse()}
        </ul>
      </div>
      <div className="till-total">
        <span>Total</span>
        <span data-testid="till-total">${total.toFixed(2)}</span>
      </div>

      <button
        type="button"
        className="primary-button checkout-finish-button"
        onClick={() => goTo('collect')}
        disabled={scanned.length === 0}
      >
        Finish &amp; pay
      </button>

      {tillOpen && errorNote}

      {cameraState === 'active' && !showTapGrid && (
        <button type="button" className="checkout-manual-add-button" onClick={() => setShowTapGrid(true)}>
          + Add manually
        </button>
      )}

      {showTapGrid && <TapToAddGrid onAdd={handleAdd} />}

      <BottomSheet
        open={phase === 'collect' || phase === 'tapping'}
        onClose={phase === 'collect' ? () => goTo('till') : undefined}
        title="Collect PC Optimum points?"
        footer={
          <>
            {phase === 'tapping' ? (
              <p role="status">Tapping card…</p>
            ) : (
              <div className="checkout-flow-buttons">
                <button type="button" className="primary-button" onClick={() => void handleTapCard()}>
                  Tap my PC Optimum card
                </button>
                <button type="button" className="btn-secondary" onClick={() => showReceipt({ kind: 'no-card' })}>
                  No thanks
                </button>
              </div>
            )}
            {errorNote}
          </>
        }
      >
        <div className={`pc-mock-card${phase === 'tapping' ? ' pc-mock-card-tapping' : ''}`}>
          <span className="pc-mock-card-brand">PC Optimum (mock card)</span>
          <span className="pc-mock-card-name">{member?.display_name ?? 'Jonathan'}</span>
        </div>
      </BottomSheet>

      <BottomSheet open={phase === 'points'} title="PC Optimum">
        {result && <PointsEarned points={result.points} />}
      </BottomSheet>

      <BottomSheet
        open={phase === 'ask'}
        title="You just checked out. Update My Fridge with this purchase?"
        footer={
          <>
            <div className="checkout-flow-buttons">
              <button
                type="button"
                className="primary-button"
                disabled={food.length === 0}
                onClick={() => void handleUpdateFridge()}
              >
                Yes, update My Fridge
              </button>
              <button type="button" className="btn-secondary" onClick={handleNotNow}>
                Not now
              </button>
            </div>
            {errorNote}
          </>
        }
      >
        <div className="checkout-sheet-lists">
          <h4>Going in your fridge ({food.length})</h4>
          <ul className="checkout-receipt-list">
            {food.map((item, i) => (
              <li key={i} className="checkout-item-row">
                <ItemArt item={item} />
                <span>{item.item_name}</span>
              </li>
            ))}
          </ul>
          {/* Shown even at 0, so "nothing skipped" is stated rather than implied. */}
          <h4>Not food — skipped ({nonFood.length})</h4>
          <ul className="checkout-receipt-list">
            {nonFood.map((item, i) => (
              <li key={i} className="checkout-item-row">
                <ItemArt item={item} />
                <span>{item.item_name}</span>
              </li>
            ))}
          </ul>
        </div>
      </BottomSheet>
    </div>
  );
}
