# Misal Hub: Petpooja POS integration plan

Status: **order sending, callbacks, duplicate protection, payment statuses and retry are built on the `petpooja` branch, switched off, and tested only against fakes. Nothing is merged or in production.** See section 14.
Source: Petpooja Online Ordering API v2.1.0 (<https://onlineorderingapisv210.docs.apiary.io/>), read in full on 5 December 2026.

No keys or passwords belong in this file or anywhere in this repository.

## 1. Summary

- The integration is possible without redesigning the website or checkout. We add a server-side step after payment and a few endpoints for Petpooja to call.
- **Petpooja needs its own copy of the menu.** `Save Order` identifies dishes by Petpooja item IDs. The documented menu APIs only move the menu from Petpooja to us (push and fetch). None of them sends our menu into Petpooja.
- **Gaps in the current system** must be closed first (section 5). The main ones: order lines are stored only as text, the delivery pin has no columns of its own, there is no failed or refunded payment status, and a failed save after a Razorpay webhook is not retried.
- The documentation says nothing about **KOT printing, duplicate orders, retries, or authentication of Petpooja's calls to us**. These need answers from Petpooja (section 11).

## 2. How the website works today

| Part | What it is |
|---|---|
| Website and backend | Next.js on Vercel (serverless: no always-running process) |
| Database | Google Sheet, written by `apps-script/Code.gs` (tabs: Orders, Customers, Menu, Settings, and others) |
| Prices and delivery rules | `src/data/menu.ts`, `src/lib/pricing.ts`. The server re-prices every cart |
| Create order | `POST /api/checkout/create`: signs the customer in, prices the cart, works out delivery, creates the Razorpay order, saves an "Awaiting payment" row |
| Confirm payment | `POST /api/checkout/verify` (checks Razorpay's signature) and `POST /api/razorpay/webhook` (checks the webhook signature). Both mark the row "Paid"; the script ignores the second one |
| After payment | The script e-mails the shop and the customer. Staff type the ETA and progress in the Sheet |
| Customer tracking | The website reads progress from the Sheet |

Order reference format: `MHyymmdd-XXXX`. Payment: online only (no cash on delivery).

## 3. What the Petpooja API offers

| API | Who calls whom | Use for Misal Hub | Needed |
|---|---|---|---|
| Save Order (`save_order`) | We call Petpooja | Send each paid order to the POS. It arrives as Pending until staff accept or reject | Yes |
| Order Callback (`/callback`) | Petpooja calls us | Accepted, cancelled, food ready, dispatched, delivered | Yes |
| Update Order Status (`update_order_status`) | We call Petpooja | Cancel only (`status = -1`) | Yes |
| Fetch Menu (`mapped_restaurant_menus`) | We call Petpooja | Read item IDs to build and check our mapping | Yes |
| Push Menu (`/pushmenu_endpoint`) | Petpooja calls us | Told when the POS menu changes | Recommended |
| Item stock on / off (`/item_stock`, `/item_stock_off`) | Petpooja calls us | Mark dishes out of stock on the website | Recommended |
| Store status get / update | Petpooja calls us | Staff open or close online ordering from the POS | Confirm with Petpooja |
| Rider information | We call Petpooja | Send our delivery person's name and phone | Optional, later |

## 4. Proposed order flow

1. Customer places the order. Checkout stays as it is.
2. The backend creates the order reference and saves the order, now including the structured order lines and delivery pin. Payment status: `PENDING`.
3. Razorpay calls our webhook. The backend checks the signature, then checks that the Razorpay order ID and the **amount** match the saved order. Status becomes `PAID`.
4. The backend **claims** the order for sending (one atomic step in the Sheet script, which already uses a lock). Only the caller that wins the claim sends it.
5. The backend calls `Save Order`. On success it stores the Petpooja order ID.
6. Staff accept or reject on the POS.
7. Petpooja calls our callback. The backend updates the order's progress.
8. The website tracker shows the new progress. The alert app is notified.

The browser's `verify` call may start steps 4 and 5 sooner, but only after the server has itself fetched the payment from Razorpay and confirmed it is captured for the right amount. A browser redirect alone never marks an order paid.

The webhook should answer Razorpay quickly and send to Petpooja after replying.

## 5. Gaps in the current system, and how the build closes them

The checkout, the Razorpay integration and the website pages are not changed. Everything is added beside them.

| Gap | How it is closed |
|---|---|
| The Orders tab stores items as text | `apps-script/Petpooja.gs` keeps the structured lines and delivery pin in its own **Petpooja** tab, from data the checkout already sends |
| Statuses are "Awaiting payment" and "Paid" only | The Petpooja tab has `PENDING`, `PAID`, `FAILED`, `REFUNDED`. The existing Status column is unchanged |
| No amount check, no failed or refund events | A second Razorpay webhook, `/api/petpooja/razorpay`, asks Razorpay about the payment and compares the amount |
| A failed Sheet save is not retried | The second webhook answers with an error so Razorpay redelivers; the order is also retried by the timed job |
| Order reference is random and unchecked | An order whose reference is used twice is not sent, and staff are warned |

## 6. Field mapping: Save Order

Endpoint (development, from the documentation): `https://47pfzh5sf2.execute-api.ap-southeast-1.amazonaws.com/V1/save_order`

### Credentials and restaurant

| Petpooja field | Our source |
|---|---|
| `app_key`, `app_secret`, `access_token` | Server environment variables |
| `Restaurant.details.restID` (required) | Server environment variable (mapping ID from Petpooja) |
| `res_name`, `address`, `contact_information` | `SHOP` in `src/lib/pricing.ts` (should match the Petpooja outlet) |

### Customer

| Petpooja field | Our source | Note |
|---|---|---|
| `name` | Order name | |
| `phone` | Order phone | 10 digits, already validated |
| `email` | Signed-in account e-mail | |
| `address` | Delivery address | Pickup: what to send is a question for Petpooja |
| `latitude`, `longitude` | Checkout map pin | New columns needed |

### Order

| Petpooja field | Required | Value |
|---|---|---|
| `orderID` | Yes | Our order reference |
| `preorder_date`, `preorder_time`, `created_on` | Yes | Order time converted to **India time** (the server runs on UTC). Formats `yyyy-mm-dd`, `HH:mm:ss`, `yyyy-mm-dd HH:mm:ss` |
| `order_type` | Yes | Delivery = `H`, Pickup = `P` |
| `payment_type` | Yes | `ONLINE` |
| `collect_cash` | No | Not sent (cash on delivery only) |
| `delivery_charges` | | Our delivery fee (`0` when free) |
| `dc_tax_percentage`, `dc_tax_amount` | Yes | `0` unless the GST answer says otherwise |
| `packing_charges`, `pc_tax_percentage`, `pc_tax_amount` | Tax fields yes | `0` (the website promises no packaging fee) |
| `service_charge`, `sc_tax_amount` | Yes | `0` |
| `discount_total`, `discount_type` | | MISAL10 amount, `F` (fixed) |
| `tax_total` | | Depends on GST setup |
| `total` | | Our order total: food minus discount plus delivery. Must equal the Razorpay amount |
| `description` | | Customer notes, plus "Paid online" and the Razorpay payment ID |
| `callback_url` | | `<PETPOOJA_CALLBACK_BASE>/api/petpooja/callback/<per-order secret>` (see section 9) |
| `enable_delivery` | | Delivery: `1` (our own rider). Pickup: confirm with Petpooja |
| `advanced_order` / `urgent_order` | | `N` / `false` |
| `table_no`, `no_of_persons` | | `""`, `"0"` |
| `min_prep_time`, `otp`, `ondc_bap` | No | Not sent at first |
| `device_type` / `udid` | `device_type` yes | `Web` / `""` |

### Order items

| Petpooja field | Required | Value |
|---|---|---|
| `id` | | Petpooja item ID, or variation item ID (from the mapping) |
| `name` | Yes | Item name as in Petpooja |
| `price` | Yes | Unit price |
| `quantity` | Yes | Quantity |
| `item_discount` | Yes | The item's share of MISAL10, rounded so the shares add up exactly |
| `final_price` | Yes | Price after discount (**confirm: per unit or per line**) |
| `item_tax` | Yes | Per GST setup; empty if none |
| `tax_inclusive`, `gst_liability` | | Per GST setup |
| `variation_id`, `variation_name` | If used | Only if Petpooja models Jain or sizes as variations |
| `description` | | "Jain" for Jain lines |
| `AddonItem.details` | | Empty. Website extras (pav, cheese, farsan) are separate items |

`Tax.details`: Petpooja tax IDs if GST applies, otherwise empty. `Discount.details`: one entry titled `MISAL10`, type `F`, when the offer is used.

### Response

| Response | Action |
|---|---|
| `success = "1"` | Store `orderID` (Petpooja's) against our order |
| `errorCode SO_105` (order details) or `SO_106` (item details) | Do not resend unchanged. Alert staff and record the validation errors |
| Timeout or server error | See section 9 |

## 7. Field mapping: calls from Petpooja

### Order callback

| `status` | Meaning | Website progress | Alert |
|---|---|---|---|
| `1`, `2`, `3` | Accepted | Preparing; ETA from `minimum_prep_time` if staff have not typed one | Order accepted |
| `5` | Food ready | Pickup: Ready for pickup. Delivery: stays Preparing | Food ready |
| `4` | Dispatched | Out for delivery; show `rider_name` and `rider_phone_number` | |
| `10` | Delivered | Delivered | |
| `-1` | Cancelled or rejected | Cancelled; show `cancel_reason` | **Urgent: refund needed** |

Rules: check `restID`; match `orderID` to our reference; ignore unknown statuses; never move an order backwards; flag `is_modified = Yes` for staff, because the amount paid may no longer match.

Until staff accept, the tracker can show "Waiting for the restaurant to confirm" in the existing message line, so no redesign is needed.

### Stock

`{ restID, type: item | addon, inStock, itemID[] }` → map Petpooja IDs to our IDs → set **Available** in the existing Menu tab (the website already blocks unavailable dishes). `autoTurnOnTime` / `customTurnOnTime` need a timed script step to switch the dish back on.

### Store status

Maps to Delivery and Pickup in the existing Settings tab. `turn_on_time` and `reason` go into the customer message.

## 8. Menu mapping

- The website has **72 priced regular dishes and 26 Jain-priced dishes**, plus 3 seasonal dishes with no price. The temporary test item is never sent.
- Each `our dish ID + regular/Jain` needs one Petpooja ID: either a separate item ("Misal Pav (Jain)") or a variation.
- The website stays the source of truth for what customers see and pay. Petpooja must hold the same names and prices.
- The mapping lives in one file in the repository. A check compares it with Fetch Menu and lists missing dishes and price differences.
- An unmapped dish must be caught before payment, not after.
- Push Menu only records changes and warns about differences. It does not change website prices automatically.

## 9. Failures, duplicates and security

**Petpooja unavailable.** The paid order is already safe in the Sheet. Keep a POS status (`NOT SENT`, `SENDING`, `SENT`, `FAILED`), the attempt count and the last error. A timed trigger in the Sheet script asks the backend to retry with growing gaps. After a few minutes without success, alert staff to enter the order by hand, then stop automatic retries for that order.

**Duplicates.** One atomic claim per order before sending. The documentation does not say whether Petpooja rejects a repeated `orderID`, and there is no "check order" API. So after a **timeout** we do not know whether the order arrived: until Petpooja confirms it is safe to resend, ask staff to check the POS instead of resending.

**Fake callbacks.** The documentation shows no signature or password on calls to us. We put a per-order secret in `callback_url`, and a long secret in the stock and store endpoint addresses, and check `restID`. Ask Petpooja whether they also offer IP addresses or a header. Register addresses without a trailing slash (the website redirects those).

**Rejected paid order.** Alert staff and refund from the Razorpay dashboard at first. The refund webhook then sets `REFUNDED`. Automatic refunds only if the owner asks for them later.

**Customer cancellation.** Call Update Order Status with `-1`. Error `UOS_105` means the restaurant has already changed the order.

## 10. The open questions

| Question | What the documentation says | Plan until confirmed |
|---|---|---|
| Does Save Order create a KOT automatically? | Not mentioned | Ask; test on the POS |
| Payment fields and modes | `payment_type`: COD, CARD, CREDIT, ONLINE, OTHER. `collect_cash` for COD. No field for a payment ID | `ONLINE`; payment ID in `description` |
| Can our menu be the source of truth? | Orders need Petpooja item IDs | True for the website; Petpooja holds a matching copy |
| Two-way menu sync? | Only Petpooja → us is documented | One way, with difference warnings |
| Multiple outlets | Each outlet has its own `restID` / menu sharing code | One now; keep it per outlet in settings |
| Callback statuses | `-1`, `1/2/3`, `4`, `5`, `10` | Section 7. Ask how 1, 2 and 3 differ |
| Petpooja temporarily unavailable | Not mentioned | Section 9 |
| Duplicate submissions | Not mentioned | Section 9 |

Also unclear in the documentation: `tax_inclusive` is also written `is_tax_inclusive`; `contact_information` is capitalised differently in places; no production addresses are listed.

## 11. What is missing

### From Petpooja

- Sandbox `app_key`, `app_secret`, `access_token`
- Sandbox `restID` / menu sharing code, and a test outlet with POS login to accept and reject orders
- Production credentials and `restID` (later)
- Production addresses for save order, update status and fetch menu
- Developer account access (<https://developerapi.petpooja.com/>)
- Where to register our menu, stock and store status addresses

### From Misal Hub

- The menu entered in Petpooja, including how Jain dishes are set up
- GST: registered or not, rate, prices inclusive or not, tax on delivery (confirm with the accountant)
- Razorpay **test** keys and a test webhook secret
- A separate **test Google Sheet** with its own Apps Script deployment, so tests never touch live orders
- Android alert app: where its code is, and how it receives notifications (it is not in this repository)
- Decision on cash on delivery. The website is online-payment only today

### Server settings (names only)

`PETPOOJA_ENABLED` (off unless `1`), `PETPOOJA_APP_KEY`, `PETPOOJA_APP_SECRET`, `PETPOOJA_ACCESS_TOKEN`, `PETPOOJA_REST_ID`, `PETPOOJA_SAVE_ORDER_URL`, `PETPOOJA_CALLBACK_BASE`, `PETPOOJA_CALLBACK_SECRET`, `PETPOOJA_CRON_SECRET`, `PETPOOJA_RZP_WEBHOOK_SECRET` (optional), `PETPOOJA_RETRY_UNKNOWN` (leave empty), `PETPOOJA_TIMEOUT_MS` (optional).

Apps Script properties: `PETPOOJA` = `YES`, `PETPOOJA_RETRY_URL`, `PETPOOJA_CRON_SECRET`.

Values go only into Vercel (test settings for testing) or Apps Script properties.

### Questions to send Petpooja

1. Does a saved order create a KOT automatically, or only after acceptance? Can that be configured?
2. If we send the same `orderID` twice, is the second one rejected? How can we check whether an order arrived after a timeout?
3. Do you retry callbacks? What response body do you expect? Do you send a signature, header or fixed IP addresses?
4. What is the difference between callback statuses 1, 2 and 3? Is a rejection always `-1`?
5. Is `final_price` per unit or per line? Is `item_discount` per unit or per line?
6. What should `address` and `enable_delivery` be for pickup orders?
7. How should Jain versions of a dish be set up: separate items or variations?
8. With GST included in our prices (or no GST), what should the tax fields contain?
9. If staff modify an order, how do we learn the new items and amount?
10. Please share staging and production addresses and credentials, and any rate limits.
11. Are the stock and store status endpoints required for certification? Is there a certification checklist?

## 12. Stages

| Stage | Work | Needs | Changes live ordering? |
|---|---|---|---|
| 0 | Send questions; collect credentials | Petpooja, owner | No |
| 1 | Payment statuses, structured order lines, delivery pin, amount check, webhook retry | Test Sheet | Only after testing and approval |
| 2 | Order builder, Petpooja client, mapping file, automated tests against a stand-in Petpooja | Nothing | No (switched off) |
| 3 | Callback, stock, store status and menu endpoints | Nothing to build; Petpooja to test | No (switched off) |
| 4 | Retry queue, duplicate protection, staff and app alerts | App details | No (switched off) |
| 5 | Sandbox testing on a test deployment with the test Sheet | All of section 11 | No |
| 6 | Production: new Apps Script version, production settings, `PETPOOJA_ENABLED` on, one watched real order | All tests passed, owner approval | Yes |

Work happens on the `petpooja` branch. It is merged only after stage 5 passes. `vercel.json` on this branch switches off automatic deployments for it; sandbox testing needs a deliberate test deployment (its own Vercel project, or previews switched back on with test settings only). If Vercel's protection blocks Petpooja's test calls, it needs an exception.

## 13. Test plan

| Test | Expected result |
|---|---|
| Successful online payment | One `PAID` order, one POS order, matching total |
| Failed online payment | `FAILED`, nothing sent to the POS; a later successful attempt on the same order sends it once |
| Cash on delivery | Not offered on the website. Only if the owner decides to add it |
| Accepted order | Tracker shows Preparing with ETA |
| Rejected order | Tracker shows Cancelled with reason; refund alert; `REFUNDED` after refund |
| Duplicate prevention | Webhook and verify together, repeated webhooks and retries create one POS order |
| Out-of-stock item | Stock-off from the POS blocks the dish at checkout; stock-on restores it |
| Add-ons and variations | Extras arrive as items; Jain lines arrive with the right ID and note |
| Delivery charges and taxes | Fee, free delivery from Rs 500, MISAL10 and tax fields match the POS bill |
| KOT | Prints at the expected moment |
| Multiple simultaneous orders | 20 orders together: none lost or doubled |
| Petpooja down or slow | Paid order kept, retried or handed to staff, alert raised |
| Fake or wrong callback | Rejected, order unchanged |
| Wrong amount in a webhook | Order not marked paid; alert raised |

## 14. What is built (on `petpooja`, switched off)

| File | What it does |
|---|---|
| `apps-script/Petpooja.gs` | Petpooja tab, payment statuses, one-time claim, retries, callbacks into the Orders tab, e-mail warnings |
| `apps-script/Code.gs` | Two hook lines; behaves as before without `Petpooja.gs` or without `PETPOOJA = YES` |
| `src/app/api/petpooja/razorpay` | Second Razorpay webhook: verifies, records payment status, sends the order |
| `src/app/api/petpooja/callback/[token]` | Receives Petpooja status updates |
| `src/app/api/petpooja/retry` | Sends what is due; called by the Sheet's timed job |
| `src/lib/petpooja/`, `src/lib/server/petpooja/` | Order body, response handling, mapping, settings |
| `src/data/petpooja-map.json` | Dish mapping. **Empty until Petpooja item IDs are known** |
| `scripts/petpooja-mapping.mjs` | `check` lists unmapped dishes; `draft menu.json` proposes a mapping from a saved Fetch Menu answer |
| `tests/petpooja.test.ts`, `tests/petpooja.integration.mjs` | `npm test`, and `npm run build && npm run test:petpooja` |

### POS status in the Petpooja tab

`NOT SENT` → `SENDING` → `SENT`. `RETRY`: certainly not delivered, retried after about 1, 5, 10 and 15 minutes (the timed job runs every 5), then `MANUAL`. `FAILED`: refused; fix the cause and set the cell back to `NOT SENT`. `CHECK POS`: unknown whether it arrived; look at the POS first. `SKIPPED`: test item or cancelled order.

### Assumptions to confirm with Petpooja

- `item_discount` and `final_price` are per line (`discountBasis` in the mapping can switch to per unit).
- Pickup orders send `address` "Pickup at the shop", empty location and `enable_delivery` 1.
- Only tax already included in the price is supported (`gst` in the mapping); none is sent by default.
- A refusal is `success: "0"`; anything unclear is treated as unknown and not resent.

### Not built yet

Stock on/off, store status and push menu endpoints; cancelling from the website (`update_order_status`); automatic refunds; alerts to the Android app (warnings go by e-mail); rider information.

### Switching on for sandbox testing

1. Use a **test** Google Sheet. Add `Code.gs` and `Petpooja.gs`, set the script properties, deploy, run `petpoojaInstallTrigger` once.
2. Fill `petpooja-map.json` (`node scripts/petpooja-mapping.mjs check` must report no missing dishes).
3. Make a test deployment of the website with Razorpay **test** keys, the test script address and the `PETPOOJA_*` settings.
4. In Razorpay test mode add a second webhook: `<test address>/api/petpooja/razorpay`, events `payment.captured`, `order.paid`, `payment.failed`, `refund.processed`.
5. Run the test plan in section 13 with Petpooja's sandbox.

Switch the script on (`PETPOOJA = YES`) **before** the website setting, and add the Razorpay webhook last.
