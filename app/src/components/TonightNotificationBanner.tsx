import { useNavigate } from 'react-router-dom';
import { useTonightNotification } from '../hooks/useTonightNotification';
import { NotificationBanner } from './NotificationBanner';

/** Mounted once at the App root so the 2 PM banner can appear over any screen. */
export function TonightNotificationBanner() {
  const navigate = useNavigate();
  const { notification, dismiss } = useTonightNotification();

  if (!notification) return null;

  return (
    <NotificationBanner
      title={notification.title}
      body={notification.body}
      onOpen={() => {
        dismiss();
        navigate('/my-fridge/tonight');
      }}
      onDismiss={dismiss}
    />
  );
}
