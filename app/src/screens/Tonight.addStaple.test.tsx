// fake-indexeddb polyfills IndexedDB in vitest's node environment — same convention as
// Tonight.test.tsx. This file seeds its own small, custom scenario (one recipe needing one
// missing staple) rather than the full resetDemo() seed, so the suggested "tonight's meal"
// is deterministic and guaranteed to be missing soy sauce.
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Tonight } from './Tonight';
import { ShopList } from './ShopList';
import { GetItDelivered } from './GetItDelivered';
import { setNow } from '../lib/demoClock';
import { ALL_TABLE_NAMES, db } from '../lib/db';
import { USER_ID } from '../data/seed/buildSeed';
import type { InventoryItem, Recipe, RecipeIngredient, RecipeStaple, StapleStatus, User } from '../data/types';

const NOW = new Date(2026, 11, 4, 9, 0, 0); // local morning — "tonight's meal" mode, not tired-night auto-switch

const RECIPE: Recipe = {
  id: 'recipe-test-tonight-staple',
  name: 'Test soy-garlic dish',
  time_minutes: 10,
  step_count: 2,
  is_tired_night: true,
  instructions: ['Step 1', 'Step 2'],
};

const INGREDIENT: RecipeIngredient = { recipe_id: RECIPE.id, sku_id: 'spinach', item_name: 'Spinach', quantity_needed: 1 };
const STAPLE: RecipeStaple = { recipe_id: RECIPE.id, sku_id: 'soy_sauce', item_name: 'Soy sauce' };

function makeUser(): User {
  return {
    id: USER_ID,
    display_name: 'Jonathan',
    cook_time_preference: 'dinner_only',
    points_total: 0,
    streak_count: 0,
    takeout_cost_per_meal: 22,
    created_at: NOW.toISOString(),
  };
}

function makeInventoryItem(): InventoryItem {
  return {
    id: 'inv-test-spinach',
    user_id: USER_ID,
    purchase_item_id: 'purchase-item-test-spinach',
    item_name: 'Spinach',
    category: 'Produce',
    sku_id: 'spinach',
    is_no_name: true,
    logged_at: NOW.toISOString(),
    est_use_by_min: new Date(2026, 11, 6).toISOString(),
    est_use_by_max: new Date(2026, 11, 8).toISOString(),
    manual_override: false,
    manual_override_value: null,
    status: 'active',
    unit_price: 3.49,
    quantity: 1,
  };
}

function makeStapleStatusOut(): StapleStatus {
  return { id: 'staple-status-soy-sauce', user_id: USER_ID, sku_id: 'soy_sauce', level: 'out', updated_at: NOW.toISOString() };
}

async function seedScenario(): Promise<void> {
  await Promise.all(ALL_TABLE_NAMES.map((t) => db[t].clear()));
  await db.users.add(makeUser());
  await db.recipes.add(RECIPE);
  await db.recipeIngredients.add(INGREDIENT);
  await db.recipeStaples.add(STAPLE);
  await db.stapleStatuses.add(makeStapleStatusOut());
  await db.inventoryItems.add(makeInventoryItem());
  setNow(NOW);
}

describe('Tonight "Add missing to Shop list"', () => {
  beforeEach(seedScenario);

  it('names what is missing with a working "Add missing to Shop list" button', async () => {
    render(
      <MemoryRouter>
        <Tonight />
      </MemoryRouter>
    );

    expect((await screen.findByText('Missing:')).closest('p')).toHaveTextContent('Missing: soy sauce');
    expect(await screen.findByRole('button', { name: 'Add missing to Shop list' })).toBeInTheDocument();
  });

  it('"Add missing" persists across unmount/remount', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <MemoryRouter>
        <Tonight />
      </MemoryRouter>
    );

    await screen.findByText('Missing:');
    await user.click(screen.getByRole('button', { name: 'Add missing to Shop list' }));
    expect(await screen.findByRole('button', { name: 'Added to Shop list' })).toBeInTheDocument();

    const rows = await db.stapleAdditions.where('user_id').equals(USER_ID).toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0].sku_id).toBe('soy_sauce');

    unmount();
    render(
      <MemoryRouter>
        <Tonight />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Added to Shop list' })).toBeInTheDocument();
    });
  });

  it('the added staple appears in the "Get it delivered" subtotal', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <MemoryRouter>
        <Tonight />
      </MemoryRouter>
    );

    await screen.findByText('Missing:');
    await user.click(screen.getByRole('button', { name: 'Add missing to Shop list' }));
    await screen.findByRole('button', { name: 'Added to Shop list' });
    unmount();

    render(
      <MemoryRouter>
        <GetItDelivered />
      </MemoryRouter>
    );

    const pickupOption = await screen.findByRole('button', { name: /PC Express pickup/i });
    await user.click(pickupOption);
    const confirmButton = screen.getByRole('button', { name: /Confirm order/i });
    await waitFor(() => expect(confirmButton).toBeEnabled());
    await user.click(confirmButton);

    expect(await screen.findByText(/Soy sauce/i)).toBeInTheDocument();
    const order = (await db.deliveryOrders.toArray())[0];
    expect(order.lines.some((l) => l.sku_id === 'soy_sauce')).toBe(true);
    expect(order.subtotal).toBeGreaterThanOrEqual(2.49); // soy sauce's own catalog price, at minimum
  });

  it('the added item appears at the top of the Shop list, once', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <MemoryRouter>
        <Tonight />
      </MemoryRouter>
    );
    await user.click(await screen.findByRole('button', { name: 'Add missing to Shop list' }));
    await screen.findByRole('button', { name: 'Added to Shop list' });
    unmount();

    render(<ShopList />);
    expect(await screen.findByRole('region', { name: 'Added for your meals' })).toHaveTextContent('Soy sauce');
    expect(screen.getAllByText('Soy sauce')).toHaveLength(1);
    expect(screen.getAllByRole('heading', { level: 3 })[0]).toHaveTextContent('Added for your meals');
  });
});
