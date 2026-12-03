import { FridgeIcon } from './icons';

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
        {/* UI polish (§3.5): iOS-style push card — a plain navy rounded-square app icon (our own
            fridge glyph, not a brand logo), app name + "now", then the message. */}
        <span className="notification-banner-icon" aria-hidden="true">
          <FridgeIcon width={20} height={20} />
        </span>
        <span className="notification-banner-content">
          <span className="notification-banner-meta">
            <span className="notification-banner-title">{title}</span>
            <span className="notification-banner-time" aria-hidden="true">now</span>
          </span>
          <span className="notification-banner-text">{body}</span>
        </span>
      </button>
      <button type="button" className="notification-banner-dismiss" onClick={onDismiss} aria-label="Dismiss">
        ×
      </button>
    </div>
  );
}
