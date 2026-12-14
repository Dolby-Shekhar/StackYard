# UI/UX overhaul: what changed and why

No new dependencies were added. Run it exactly as before. **Rebuild the backend** (`cd backend && npm run build`) if you start it with `npm start`, because `dist/` is compiled output.

## Navigation and layout
- One shared app shell: sticky navbar (marketplace, orders, dashboard, search, theme toggle, cart with live count, account menu), footer, skip-to-content link, scroll reset on navigation. Previously every page had its own header and no way to move between them consistently.
- Cart is now a slide-over available on every page (it used to exist only on the marketplace page, and "Add to cart" on a product page threw you back to the catalog).
- Light and dark themes (follows the system setting, remembered, no flash on load).
- Proper 404 page, per-page browser tab titles, and sign-in now returns you to the page you were trying to reach.

## Marketplace
- Filters were decorative. Now working: search (name, description, category, tags), multi-select categories with counts, price range, in-stock only, and sorting.
- Filters live in the URL, so back/forward and shared links work. Active filters show as removable chips.
- Mobile gets a filter sheet; cards are scannable (stock status, rating, price, one-tap add).
- Loading skeletons, retryable error state, and helpful empty states.

## Product page
- Breadcrumbs, quantity selector, line total, stock-aware button, tag links, related products.
- Reviews: the API existed but the UI never showed them. Now you can read reviews and write one.
- Removed invented details ("4.7 day avg. cycle", fake vendor IDs).

## Cart and checkout
- Quantity stepper, remove, and a total that mirrors the backend (10% tax, $12 shipping).
- Order confirmation inside the drawer, plus a new **Orders** page with expandable line items.

## Dashboard
- The numbers were hardcoded for everyone ($1.24M GMV, etc.). Now computed from real data, per role (buyer: orders, spend, open orders, cart; vendor/admin: listings, units, inventory value, low stock).
- Tabs: Overview and My catalog (vendors) or Sell on the marketplace (buyers, 3-step onboarding).
- Catalog table with inline edit of price and stock, and a two-step delete confirmation.
- Recommendation "match" no longer shows values like 16030%.

## Forms and feedback
- Server error messages are shown (before, you always saw "Request failed with status code 401").
- Toasts for success and failure, labelled fields with autocomplete, show/hide password.
- Accessible by default: visible focus rings, focus-trapped dialogs with Escape to close, labelled controls, reduced-motion support.

## Backend fixes made along the way
- **Security:** `POST /auth/register` accepted `role: "admin"` from anyone. It now only allows buyer or vendor.
- **Security:** any vendor could edit or delete any other vendor's product, and PATCH accepted arbitrary fields. Now owner/admin only, with a field allow-list.
- New `PATCH /marketplace/cart/:productId` to set a quantity; add-to-cart now validates quantity and stock.
- Product slugs get a unique suffix, so two products with the same name no longer fail with a duplicate-key error.

## Not changed, but worth your attention
- `backend/.env`, `backend/cookies.txt`, `cookies.txt` and `register-response.json` are in the repo. Rotate any secrets in them and add a `.gitignore`.
- `backend/dist/` is committed build output. Consider ignoring it.
- The catalog endpoint returns at most 50 products; add pagination before the catalog outgrows that.
- Recommendations use a fixed profile (Software, $1,500 average order), not the user's real history.
