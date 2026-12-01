import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DemoControlStrip } from './DemoControlStrip';

/** Three taps inside this window toggle the demo control strip (build brief item 7). */
const TRIPLE_TAP_WINDOW_MS = 600;
/**
 * App-shell restyle: the hidden debug view used to be reachable by long-pressing the old
 * full-width Header bar (removed — see Header.tsx's doc comment). This label is the one
 * element mounted on every screen regardless of route, so the long-press gesture moved here.
 */
const LONG_PRESS_MS = 800;

/** Always visible, per PRD §3 assumptions. */
export function Footer() {
  const navigate = useNavigate();
  const [showControls, setShowControls] = useState(false);
  const tapCountRef = useRef(0);
  const tapResetTimerRef = useRef<number | null>(null);
  const longPressTimerRef = useRef<number | null>(null);

  const handleTap = () => {
    tapCountRef.current += 1;
    if (tapResetTimerRef.current !== null) {
      window.clearTimeout(tapResetTimerRef.current);
    }
    tapResetTimerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
    }, TRIPLE_TAP_WINDOW_MS);

    if (tapCountRef.current >= 3) {
      tapCountRef.current = 0;
      setShowControls((visible) => !visible);
    }
  };

  const startLongPress = () => {
    longPressTimerRef.current = window.setTimeout(() => navigate('/debug'), LONG_PRESS_MS);
  };
  const cancelLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  return (
    <>
      {showControls && <DemoControlStrip onClose={() => setShowControls(false)} />}
      <footer
        className="app-footer"
        onClick={handleTap}
        onMouseDown={startLongPress}
        onMouseUp={cancelLongPress}
        onMouseLeave={cancelLongPress}
        onTouchStart={startLongPress}
        onTouchEnd={cancelLongPress}
        onTouchCancel={cancelLongPress}
      >
        Concept prototype — Team 6, RSM459
      </footer>
    </>
  );
}
