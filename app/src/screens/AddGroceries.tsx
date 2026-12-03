import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CATALOG_ITEMS, type CatalogItem } from '../data/seed/groceries';
import { SNAP_SAMPLES, type SnapKind } from '../data/seed/snapSamples';
import { addToFridge, itemsAddedLabel, type FridgeAddition } from '../lib/checkout';
import { useDemoNow } from '../hooks/useDemoNow';
import { FoodIcon } from '../components/FoodArt';
import { CameraIcon } from '../components/icons';
import { IllustrativeDataNote } from '../components/IllustrativeDataNote';
import { TapToAddGrid } from '../components/TapToAddGrid';

/** Long enough to read as "working", short enough for the stage (build brief: ~1.5 s). */
const READING_MS = 1500;

const SNAP_COPY: Record<SnapKind, { title: string; intro: string; reading: string; found: string }> = {
  receipt: {
    title: 'Snap a receipt',
    intro: 'Shopped at another store? Take a photo of the receipt.',
    reading: 'Reading receipt…',
    found: 'FreshCo receipt',
  },
  fridge: {
    title: 'Snap your fridge',
    intro: 'Take a photo of what is already in your fridge.',
    reading: 'Looking at your fridge…',
    found: 'Spotted in your fridge',
  },
};

/** Shared write for both screens: one add per press, and a failure is shown, not swallowed. */
function useFridgeAdd() {
  const now = useDemoNow();
  const busyRef = useRef(false);
  const [addedCount, setAddedCount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const add = async (items: FridgeAddition[]) => {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      setAddedCount(await addToFridge(items, now));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      busyRef.current = false;
    }
  };
  return { add, addedCount, error };
}

function AddedCard({ count }: { count: number }) {
  const navigate = useNavigate();
  return (
    <div className="card snap-added">
      <p role="status">{itemsAddedLabel(count)}</p>
      <button type="button" className="primary-button" onClick={() => navigate('/my-fridge')}>
        Go to Fridge
      </button>
    </div>
  );
}

/**
 * Simulated photo add. The chosen photo is never read, uploaded or stored: picking one only
 * starts the canned result, and the input is cleared straight away so the file is let go.
 */
export function SnapAdd({ kind }: { kind: SnapKind }) {
  const copy = SNAP_COPY[kind];
  const items = SNAP_SAMPLES[kind];
  const { add, addedCount, error } = useFridgeAdd();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const [phase, setPhase] = useState<'capture' | 'reading' | 'review'>('capture');
  const [checked, setChecked] = useState<boolean[]>(() => items.map((item) => item.food));

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    []
  );

  const startReading = () => {
    setPhase('reading');
    timerRef.current = window.setTimeout(() => setPhase('review'), READING_MS);
  };
  const handlePhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = (e.target.files?.length ?? 0) > 0;
    e.target.value = '';
    if (picked) startReading();
  };

  const selected = items.filter((_, i) => checked[i]);

  return (
    <div className="checkout-screen">
      <h2>{copy.title}</h2>
      <p className="illustrative-data-note">Concept mock: photo recognition simulated</p>
      <IllustrativeDataNote />
      {addedCount !== null ? (
        <AddedCard count={addedCount} />
      ) : phase === 'capture' ? (
        <div className="card checkout-flow-buttons">
          <p className="snap-intro">{copy.intro} Your photo is not uploaded or saved.</p>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            data-testid="snap-input"
            onChange={handlePhoto}
          />
          <button type="button" className="primary-button" onClick={() => inputRef.current?.click()}>
            <CameraIcon width={18} height={18} />
            Take a photo
          </button>
          <button type="button" className="btn-secondary" onClick={startReading}>
            Use sample photo
          </button>
        </div>
      ) : phase === 'reading' ? (
        <div className="card snap-reading" role="status">
          {copy.reading}
        </div>
      ) : (
        <div className="card snap-review">
          <h3>{copy.found}</h3>
          {items.map((item, i) => (
            <div key={item.sku_id} className="snap-row">
              <label>
                <input
                  type="checkbox"
                  checked={checked[i]}
                  disabled={!item.food}
                  onChange={(e) => {
                    const on = e.target.checked;
                    setChecked((prev) => prev.map((v, j) => (j === i ? on : v)));
                  }}
                />
                <span className="checkout-item-art" aria-hidden="true">
                  <FoodIcon name={item.item_name} category={item.category} />
                </span>
                {item.item_name}
              </label>
              {!item.food ? (
                <span className="badge badge-sm">Not food</span>
              ) : kind === 'fridge' ? (
                <span className="badge badge-sm">estimated, check me</span>
              ) : (
                <span>${item.price.toFixed(2)}</span>
              )}
            </div>
          ))}
          <button
            type="button"
            className="primary-button"
            disabled={selected.length === 0}
            onClick={() => void add(selected)}
          >
            Add {selected.length} to My Fridge
          </button>
        </div>
      )}
      {error && (
        <p className="checkout-add-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function ManualAdd() {
  const { add, addedCount, error } = useFridgeAdd();
  const [items, setItems] = useState<CatalogItem[]>([]);

  const pick = (skuId: string) => {
    const item = CATALOG_ITEMS.find((c) => c.sku_id === skuId);
    if (item) setItems((prev) => [...prev, item]);
  };

  return (
    <div className="checkout-screen">
      <h2>Add manually</h2>
      <IllustrativeDataNote />
      {addedCount !== null ? (
        <AddedCard count={addedCount} />
      ) : (
        <>
          <p>{items.length === 0 ? 'Tap what you bought.' : items.map((i) => i.item_name).join(', ')}</p>
          <button
            type="button"
            className="primary-button"
            disabled={items.length === 0}
            onClick={() => void add(items.map((i) => ({ ...i, purchase_item_id: null })))}
          >
            Add {items.length} to My Fridge
          </button>
          {items.length > 0 && (
            <button type="button" className="btn-text" onClick={() => setItems([])}>
              Clear
            </button>
          )}
          <TapToAddGrid items={CATALOG_ITEMS} onAdd={pick} />
        </>
      )}
      {error && (
        <p className="checkout-add-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
