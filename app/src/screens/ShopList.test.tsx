import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { ShopList } from './ShopList';
import { resetDemo } from '../lib/reset';
import { ALL_TABLE_NAMES, db } from '../lib/db';

describe('Smart Shopping List screen (F8)', () => {
  beforeEach(async () => {
    await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
    await resetDemo();
  });

  it('shows a loading state instead of "your fridge is stocked" before the live queries resolve (demo-safety fix)', () => {
    render(<ShopList />);

    // Synchronously right after mount — before any `await` lets the live queries' deferred
    // first run settle. This is exactly the window that used to render "Nothing's run out
    // yet — your fridge is stocked" as if that were the real, settled answer; see Home.tsx's
    // `user === undefined` guard for the same pattern used elsewhere in this app.
    expect(screen.getByText('Loading…')).toBeInTheDocument();
    expect(screen.queryByText(/your fridge is stocked/i)).not.toBeInTheDocument();
  });

  it('flags spinach ("didn\'t finish last time") and never flags eggs, at the top of the screen', async () => {
    render(<ShopList />);

    const spinachFlag = await screen.findByText(/You bought spinach/i);
    expect(spinachFlag).toBeInTheDocument();

    // The flag cards (build brief item 2: "the most visually prominent thing") render before
    // the "Your list" section in document order.
    const yourListHeading = screen.getByRole('heading', { name: 'Your list' });
    expect(spinachFlag.compareDocumentPosition(yourListHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    // Several of this screen's live queries resolve across separate renders (see the "Kit
    // restock" test's comment below) — a negative assertion checked only once, right after
    // the first thing to appear, can catch a transient intermediate render rather than the
    // final, settled one. Wrap it in waitFor so it's checked against the settled DOM.
    await waitFor(() => {
      expect(screen.queryByText(/You bought eggs/i)).not.toBeInTheDocument();
    });
  });

  it('does not call the fridge "stocked" for a new member with no regulars yet', async () => {
    await db.shoppingListItems.clear();
    render(<ShopList />);
    expect(await screen.findByText(/No regulars yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/your fridge is stocked/i)).not.toBeInTheDocument();
  });

  it('flags bell peppers too (a second flagged sku, per MVP-SCOPE.md §4)', async () => {
    render(<ShopList />);
    expect(await screen.findByText(/You bought bell peppers/i)).toBeInTheDocument();
  });

  it('shows a "Kit restock" tag once a No Name tired-night kit item is used up', async () => {
    // Seed inventory has 1 unit of every item active; cook it down to 0 to simulate "used up".
    // Phase 2-3: the seed now also has historical (already-cooked) pasta rows feeding the
    // learning engine (buildSeed.ts) — pick today's *active* row specifically.
    const pastaItem = (await db.inventoryItems.toArray()).find((i) => i.sku_id === 'pasta' && i.status === 'active')!;
    await db.inventoryItems.update(pastaItem.id, { status: 'cooked', quantity: 0 });

    render(<ShopList />);
    // Phase 2-3: with more seeded tables to resolve (the live queries this screen reads
    // now include the staple tracker, flyer, etc.), "Pasta" can land in the DOM on an
    // intermediate render before its sibling shelf-life query has resolved (so the "Kit
    // restock" tag, which depends on that second query, briefly isn't there yet) — wait for
    // the tag itself rather than asserting immediately once the name text exists.
    await waitFor(async () => {
      const pastaRow = await screen.findByText('Pasta');
      const card = pastaRow.closest('.shop-list-item');
      expect(card).not.toBeNull();
      expect(card!.textContent).toMatch(/Kit restock/);
    });
  });

  it('does not list a tracked item that still has active stock', async () => {
    render(<ShopList />);
    await screen.findByText(/You bought spinach/i); // wait for the first render to settle
    // Milk is tracked (ASSUMPTIONS.md's SHOPPING_LIST_SKUS) but today's seeded checkout still
    // has 1 active unit — it hasn't "run out" yet.
    //
    // Flaky-test fix (Codex review): this screen's live queries (trackedItems, inventory,
    // etc.) resolve across several separate renders, same as the "Kit restock" test below —
    // asserting synchronously right after the first thing to appear (spinach's flag card) can
    // catch an intermediate render where a later-resolving query hasn't landed yet, rather
    // than the final, settled one. Wrap the negative assertion in waitFor so it's checked
    // against the settled DOM, not whichever render happens to be current the instant after
    // the first `await`.
    await waitFor(() => {
      expect(screen.queryByText('Milk 2%')).not.toBeInTheDocument();
    });
  });

  it('shows a "You could make…" suggestion once the list + inventory together cover a recipe', async () => {
    render(<ShopList />);
    // Today's seeded inventory already has every ingredient for every available recipe —
    // "You could make…" should list at least one.
    expect(await screen.findByRole('heading', { name: 'You could make…' })).toBeInTheDocument();
  });
});
