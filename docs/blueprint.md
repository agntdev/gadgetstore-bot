# GadgetStore Bot — Bot specification

**Archetype:** commerce

**Voice:** professional and friendly — write every user-facing message, button label, error, and empty state in this voice.

A Telegram storefront for gadget sales with product browsing, cart, and offline payment collection. Orders are forwarded to admin group for processing.

> This is the complete contract for the bot. Implement EVERY entry point, flow, feature, integration, and edge case below. The completeness review checks the bot against this document after each build pass.

## Primary audience

- gadget consumers
- store admins

## Success criteria

- Admin group receives structured order messages
- Users can complete orders with cart and checkout flow
- Order status updates visible to users

## Entry points

Every feature must be reachable from the bot's command/button surface (button-first; only /start and /help are slash commands).

- **/start** (command, actor: user, command: /start) — Open main menu with browse/search options
- **Browse Categories** (button, actor: user, callback: browse:categories) — View product categories
- **Search** (button, actor: user, callback: search:start) — Search products by keywords
- **My Orders** (button, actor: user, callback: orders:view) — View recent order status

## Flows

### product_browsing
_Trigger:_ browse:categories

1. Show category list
2. Show category products with pagination
3. View product details
4. Add to cart

_Data touched:_ Product, Catalog

### search_flow
_Trigger:_ search:start

1. Enter search terms
2. Show search results
3. Select product to view
4. Add to cart

_Data touched:_ Product, Catalog

### checkout_flow
_Trigger:_ cart:checkout

1. Confirm delivery method
2. Collect shipping info
3. Confirm order summary
4. Place order

_Data touched:_ User session, Order

### admin_notifications
_Trigger:_ order:placed

1. Send order to admin group
2. Admin marks as processed
3. Notify user of status change

_Data touched:_ Order

## Data entities

Durable data (must survive a restart) uses the toolkit's persistent store, never in-memory maps.

- **Product** _(retention: persistent)_ — Catalog item for sale
  - fields: id, name, category, description, price, stock_status, images
- **Catalog** _(retention: persistent)_ — Collection of products organized by category
  - fields: categories, products
- **User session** _(retention: session)_ — Ephemeral cart and order data
  - fields: selected_items, shipping_info, contact_info
- **Order** _(retention: persistent)_ — Completed user order
  - fields: id, user_info, items, total, delivery_method, address, notes, timestamp, status

## Integrations

- **Telegram** (required) — Bot API messaging
- **Admin Group Chat** (required) — Order notifications and workflow
Call external APIs against their real contract (correct endpoints, ids, params); credentials from env. Do not fake responses.

## Owner controls

- Configure admin notification group
- Import/update product catalog
- View order history

## Notifications

- Order confirmation to user
- Admin group notification with order details
- Status update notifications to users

## Permissions & privacy

- Access to user's Telegram phone number (with permission)
- Storage of user contact info and order history

## Edge cases

- Out-of-stock items in cart
- Cart expiration after 7 days
- Admin group access control
- Invalid product IDs in catalog

## Required tests

- End-to-end order placement flow
- Admin notification and status update workflow
- Cart persistence across sessions

## Assumptions

- Admin group is preconfigured by owner
- Product catalog is managed externally (CSV or admin commands)
- Cart is cleared after 7 days of inactivity
