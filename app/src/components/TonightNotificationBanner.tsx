import { useState } from 'react';
import { isClassWalkthrough } from '../lib/demoScope';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAutoLoggedPurchaseRaw } from '../hooks/useAppData';
import { useTonightNotification } from '../hooks/useTonightNotification';
import { NotificationBanner } from './NotificationBanner';

/**
 * Mounted once at the App root so a push can appear over any screen: the auto-logged purchase
 * while it waits for an answer, otherwise the 2 PM dinner nudge (they share one slot).
 */
export function TonightNotificationBanner() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { notification, dismiss } = useTonightNotification();
  const auto = useAutoLoggedPurchaseRaw();
  const [dismissedPurchaseId, setDismissedPurchaseId] = useState<string | null>(null);

  if (
    auto?.purchase.fridge_status === 'pending' &&
    auto.purchase.id !== dismissedPurchaseId &&
    pathname !== '/my-fridge/purchase' &&
    !(isClassWalkthrough && pathname === '/my-fridge')
  ) {
    const { purchase } = auto;
    return (
      <NotificationBanner
        title="PC Optimum"
        body={`Your ${purchase.store_banner} purchase is in. Tap to update My Fridge.`}
        onOpen={() => {
          setDismissedPurchaseId(purchase.id);
          navigate('/my-fridge/purchase');
        }}
        onDismiss={() => setDismissedPurchaseId(purchase.id)}
      />
    );
  }

  if (!notification) return null;

  return (
    <NotificationBanner
      title={notification.title}
      body={notification.body}
      onOpen={() => {
        dismiss();
        navigate('/my-fridge/tonight', { state: { mode: 'tonight' } });
      }}
      onDismiss={dismiss}
    />
  );
}
