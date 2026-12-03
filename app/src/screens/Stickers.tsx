import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CHECKOUT_ITEMS } from '../data/seed/groceries';

interface StickerEntry {
  skuId: string;
  itemName: string;
  dataUrl: string;
}

/**
 * Build brief item 2: a printable (CSS @media print) sheet of one QR per catalog item,
 * sized to fit a sticky note, generated entirely locally with the `qrcode` package (no
 * network). Route `/#/stickers` renders this standalone, without the phone-frame chrome —
 * see App.tsx.
 */
export function Stickers() {
  const [entries, setEntries] = useState<StickerEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function generate() {
      try {
        const results = await Promise.all(
          CHECKOUT_ITEMS.map(async (item) => ({
            skuId: item.sku_id,
            itemName: item.item_name,
            // QR payload = the bare sku_id (ASSUMPTIONS.md) — the Checkout scanner
            // (src/lib/qrScanner.ts) decodes this exact string back to a catalog lookup.
            dataUrl: await QRCode.toDataURL(item.sku_id, { margin: 1, width: 240 }),
          }))
        );
        if (!cancelled) setEntries(results);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
    }

    void generate();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="stickers-page">
      <p>Concept prototype — Team 6, RSM459</p>
      <p className="stickers-page-note">
        Print this page (each sticker is sized to fit a sticky note). Scan with the Checkout screen's camera,
        or use its tap-to-add grid if printing isn't available.
      </p>
      {error && <p className="stickers-page-error">Couldn't generate QR codes: {error}</p>}
      <div className="stickers-grid">
        {(entries ?? []).map((entry) => (
          <div key={entry.skuId} className="sticker">
            <img src={entry.dataUrl} alt={`QR code for ${entry.itemName}`} className="sticker-qr" />
            <span className="sticker-label">{entry.itemName}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
