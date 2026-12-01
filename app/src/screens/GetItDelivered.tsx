import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWeeklyPlan } from '../hooks/useWeeklyPlan';
import { useDemoNow } from '../hooks/useDemoNow';
import { useUser } from '../hooks/useAppData';
import { computeDeliverySlot, buildMockDeliveryOrder } from '../logic/delivery';
import { placeMockDeliveryOrder } from '../lib/kitchenActions';
import { IllustrativeDataNote } from '../components/IllustrativeDataNote';
import type { DeliveryOrder, DeliveryOrderLine, DeliveryProvider } from '../data/types';

const PROVIDERS: Array<{ id: DeliveryProvider; label: string }> = [
  { id: 'pc_express_delivery', label: 'PC Express delivery' },
  { id: 'pc_express_pickup', label: 'PC Express pickup' },
  { id: 'uber_eats', label: 'Uber Eats' },
];

function formatSlot(date: Date): string {
  return date.toLocaleString('en-CA', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
}

/**
 * "Get it delivered" (Phase 3 mock, build brief item 6) — from the Next-week grocery list,
 * pick PC Express delivery, PC Express pickup, or Uber Eats; the slot shown for each is
 * computed to land before the plan's first cook day (src/logic/delivery.ts). Never a real
 * order: the confirmation step shows that explicitly, and no network call is ever made.
 */
export function GetItDelivered() {
  const navigate = useNavigate();
  const now = useDemoNow();
  const user = useUser();
  // Review finding #1: shares the exact same persisted plan (swaps included) as the
  // Next-week screen — previously this called useWeeklyPlan(new Set()), always ignoring
  // whatever had been swapped there.
  const plan = useWeeklyPlan();
  const [selectedProvider, setSelectedProvider] = useState<DeliveryProvider | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<DeliveryOrder | null>(null);
  const [busy, setBusy] = useState(false);
  // Review finding #3: a persistence failure must never be swallowed silently — surfaced
  // here rather than just resetting `busy` and leaving the presenter staring at an
  // unresponsive "Confirm order" button with no explanation.
  const [orderError, setOrderError] = useState<string | null>(null);

  const firstCookDate = plan && plan.days.length > 0 ? plan.days[0].date : null;

  const slotsByProvider = useMemo(() => {
    if (!firstCookDate) return {};
    return Object.fromEntries(PROVIDERS.map(({ id }) => [id, computeDeliverySlot(id, now, firstCookDate)]));
  }, [now, firstCookDate]);

  const lines: DeliveryOrderLine[] = useMemo(
    () =>
      (plan?.groceryList ?? []).map((line) => ({
        sku_id: line.sku_id,
        item_name: line.item_name,
        pack_label: line.pack_label,
        quantity: line.quantity,
        price: line.sale_price ?? line.regular_price,
      })),
    [plan]
  );

  if (!plan || !user || !firstCookDate) {
    return (
      <div className="delivery-screen">
        <h2>Get it delivered</h2>
        <p>Loading…</p>
      </div>
    );
  }

  const handleConfirm = async () => {
    if (!selectedProvider) return;
    setBusy(true);
    setOrderError(null);
    try {
      const order = buildMockDeliveryOrder({ userId: user.id, provider: selectedProvider, now, firstCookDate, lines });
      await placeMockDeliveryOrder(order); // idempotent (review finding #3) — confirming the same order twice is one record, not a thrown error
      setConfirmedOrder(order);
    } catch (err) {
      // Review finding #3: never swallow a persistence failure — show it so the presenter
      // (or a rehearsal) notices instead of a silently unresponsive "Confirm order" button.
      setOrderError(err instanceof Error ? err.message : 'Could not place the mock order — try again.');
    } finally {
      setBusy(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="delivery-screen delivery-confirmation">
        <h2>Order summary</h2>
        <p className="delivery-mock-banner">Concept mock: no real order placed.</p>
        <div className="card">
          <p className="delivery-confirmation-provider">{PROVIDERS.find((p) => p.id === confirmedOrder.provider)?.label}</p>
          <p className="delivery-confirmation-slot">
            Arriving {formatSlot(new Date(confirmedOrder.slot_start))} - {formatSlot(new Date(confirmedOrder.slot_end))}
          </p>
          <ul className="delivery-confirmation-lines">
            {confirmedOrder.lines.map((line) => (
              <li key={line.sku_id}>
                {line.item_name} ({line.pack_label}) x{line.quantity} — ${(line.price * line.quantity).toFixed(2)}
              </li>
            ))}
          </ul>
          <p className="delivery-confirmation-subtotal">Subtotal: ${confirmedOrder.subtotal.toFixed(2)}</p>
          <p className="delivery-confirmation-points">You'll earn {confirmedOrder.points_to_earn.toLocaleString()} points</p>
        </div>
        <button type="button" className="primary-button" onClick={() => navigate('/my-fridge/next-week')}>
          Back to Next week
        </button>
      </div>
    );
  }

  return (
    <div className="delivery-screen">
      <h2>Get it delivered</h2>
      <IllustrativeDataNote />
      <p>Choose how you'd like next week's groceries to arrive.</p>

      <div className="delivery-provider-list" role="radiogroup" aria-label="Delivery option">
        {PROVIDERS.map(({ id, label }) => {
          const slot = slotsByProvider[id];
          return (
            <button
              key={id}
              type="button"
              className={`card delivery-provider-option${selectedProvider === id ? ' active' : ''}`}
              aria-pressed={selectedProvider === id}
              onClick={() => setSelectedProvider(id)}
            >
              <span className="delivery-provider-label">{label}</span>
              {slot && (
                <span className="delivery-provider-slot">
                  {formatSlot(slot.slotStart)} - {formatSlot(slot.slotEnd)}{' '}
                  {slot.arrivesBeforeFirstCook ? (
                    <span className="badge badge-kit">in time</span>
                  ) : (
                    <span className="badge badge-danger">cutting it close</span>
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {orderError && (
        <p className="delivery-order-error" role="alert">
          {orderError}
        </p>
      )}

      <button type="button" className="primary-button" disabled={!selectedProvider || busy} onClick={() => void handleConfirm()}>
        {busy ? 'Confirming…' : 'Confirm order'}
      </button>
    </div>
  );
}
