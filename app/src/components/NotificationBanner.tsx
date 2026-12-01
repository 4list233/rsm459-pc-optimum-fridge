interface NotificationBannerProps {
  title: string;
  body: string;
  onOpen: () => void;
  onDismiss: () => void;
}

/**
 * F3 build brief item 5: an in-app banner "styled like a push notification" that fires when
 * the demo clock first crosses 2 PM. Purely presentational — src/hooks/useTonightNotification.ts
 * owns the "when does this show, with what recipe" logic.
 */
export function NotificationBanner({ title, body, onOpen, onDismiss }: NotificationBannerProps) {
  return (
    <div className="notification-banner" role="alert">
      <button type="button" className="notification-banner-body" onClick={onOpen}>
        <span className="notification-banner-title">{title}</span>
        <span className="notification-banner-text">{body}</span>
      </button>
      <button type="button" className="notification-banner-dismiss" onClick={onDismiss} aria-label="Dismiss">
        ×
      </button>
    </div>
  );
}
