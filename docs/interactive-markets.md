# Quick swap release notes

For the current trading desk and monetization settings, see [Operating SoSwapDEX](trading-desk.md).

## What visitors can try

Quick swap starts with an editable 100 USDC to ETH example. It uses the same SoDEX order book and estimate function as Swap. The estimate updates when the user changes the amount, reverses the route or selects a token. The Costs button shows the route, estimated exchange fees, price impact and any active app fee. The total is an estimate. Actual fills can differ.

Preview swap opens the populated market form even if the last session used the advanced limit-order view. No wallet prompt or order is needed for a preview. The trading key in the current tab signs orders after confirmation. Closing the page may leave existing open exchange orders in place.

Market pulse shows listed BTC, ETH, SOL and LINK spot pairs. Its mini charts use up to 96 actual 15-minute closes. A missing series leaves the chart blank. Select a market to preview the pair, or use the star to save it on this device. On narrow screens the assistant is in the navigation menu.

## What changed in the fee flow

- The example configuration used 10 units while a missing or invalid fee previously selected 30. An omitted fee now means 10 units when enabled with a valid ID. A blank or invalid rate disables collection. Explicit valid settings remain in effect.
- An unconfirmed builder approval no longer substitutes the configured rate after a read failure. The current approval is scoped to the wallet and network. The lower of the configured and approved fees applies.
- Two-leg estimates use the second order's actual planned spend after the first taker fee and a 0.1% buffer retained in USDC. Both legs must meet the minimum separately.
- A new user can skip the Perps fee offer. The offer does not stand in the way of a reduce-only order. Spot users can review optional support after a confirmed swap and manage it in Settings.
- A failed order-book refresh clears the old quote. Older responses cannot replace the latest requested order book. A new preview cannot use a short, missing or below-minimum quote.

## Owner setup

Use a preview deployment with your own public values. Review the deployment settings before merging to main. A build with pre-existing environment values can enable monetisation even though the repository defaults are off.

| Setting | Behavior |
| --- | --- |
| `NEXT_PUBLIC_BUILDER_ENABLED` | Leave unset or use 0 to disable. Set to 1 only after confirming builder eligibility with SoDEX. |
| `NEXT_PUBLIC_BUILDER_ID` | Use your verified builder account ID. No ID is built into this change. |
| `NEXT_PUBLIC_BUILDER_FEE` | 10 units requests 0.01% per eligible fill. Set the rate explicitly for each deployment. |
| `NEXT_PUBLIC_REFERRAL_URL` | Use your actual HTTPS referral link on sodex.com or a subdomain. Eligible onboarding screens disclose the possible reward. |
| `NEXT_PUBLIC_CONVERSION_EVENTS` | Set to 1 if custom events are enabled on your Vercel Analytics plan and you want to record them. Disabled by default. |
| `NEXT_PUBLIC_ROUTE_FEE_BPS` | Remains disabled in the example. |

Public variables are bundled at build time. Rebuild after any change. Keep provider keys and all private credentials outside the repository.

## Measure the result

The optional event names are `Market selected`, `Home preview`, `Fee approved`, `Spot fill` and `Referral opened`. They count mainnet actions and pass no wallet address, order ID, token, amount or referral code as event properties. A preview click is different from a fill. A referral click is different from a paid conversion. Use SoDEX records for settled revenue.

For a constant rate, calculate gross builder fees as eligible filled volume × rate units ÷ 100,000. For example, 100,000 USDC of eligible fills at 10 units gives 10 USDC gross before costs. The older founder documents use a 30-unit scenario that would give 30 USDC on the same volume. Neither amount represents recorded earnings. If no fills carry an approved fee, builder revenue is zero.

## Checks before release

1. Run `npm ci`, `npm test`, `npm run typecheck` and `npm run build` using Node 24. Start with `npm start`.
2. With no wallet connected, edit the amount, expand Costs, flip the pair, change tokens and open Preview swap. The advanced layout preference must not hide the prefill.
3. Try a below-minimum amount, an unavailable market and a failed refresh. A clear message or retry should replace the unavailable quote.
4. Verify the referral destination, fee percentage, decline path and recording consent for your deployment. Confirm approval and revocation against the correct account on a test network before considering live use.
5. Review local and hosted behavior separately. Wallet signatures, live fees, settlement, paid API services and production analytics cannot be validated by the read-only preview.
