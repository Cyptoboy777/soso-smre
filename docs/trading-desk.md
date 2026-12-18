# Operating SoSwapDEX

SoSwapDEX owns the interface, watchlists, research, sharing and pass management. SoDEX supplies exchange data and execution. The app does not run an exchange or custody user funds. The desk reads public data before a wallet connects. Opening a shared market never signs an order.

## Start here

- [Trading desk](https://soswapdex.xyz/) shows the relevant spot chart next to the editable quote. For two non-USDC tokens it charts the receive asset against USDC. Costs covers the full swap route. A chart close and an executable price can differ.
- Press Ctrl K or Command K to open search. Use the arrow keys and Enter to choose a page or market. In the chart, use the pointer, touch or arrow keys to inspect candles. Set an alert from the bell. Alerts use device storage and only run while the app is open. Mainnet and testnet alerts are separate. Legacy unlabelled alerts are treated as mainnet.
- [Pro Lab](https://soswapdex.xyz/?view=pro) supports two to five USDC pairs. It compares closed candles over one hour, one day, seven days, 30 days or 90 days. Gaps stop the study. Select an asset in Risk breakdown to return to the desk.
- The independent analytics endpoint returns relative price changes, worst peak-to-trough drawdown, sample standard deviation of interval percentage returns and Pearson correlations. Flat series have no defined correlation. Timestamps label the start of each candle. CSV uses UTC. Figures exclude fees and do not predict returns.

## Revenue activation

All public variables are built into the browser bundle. Put secrets in server-only Vercel environment variables. Use a preview project first and redeploy after configuration changes. Keep the checkout and sponsored links off until the operator has verified the merchant account, publication terms and destination.

| Channel | Configuration | What to reconcile |
| --- | --- | --- |
| Builder fees | Verify eligibility and builder ID on the [SoDEX builder page](https://sodex.com/become-a-builder). Set NEXT_PUBLIC_BUILDER_ENABLED to 1, NEXT_PUBLIC_BUILDER_ID to the verified ID and NEXT_PUBLIC_BUILDER_FEE to the chosen units. | Match actual eligible fills to SoDEX settlements. The app requests a maximum, and uses the lesser confirmed approval. A missing approval means zero. A request of 10 units is 0.01%. Perps requests are capped at 200 units. |
| Referral | Set NEXT_PUBLIC_REFERRAL_URL to the full verified HTTPS link on sodex.com or its subdomains. | Eligible onboarding and Invite disclose the possible referral reward. Use SoDEX referral records for payouts. A shared chart or campaign tag does not create a SoDEX referral. |
| Research passes | Follow the steps below. | Reconcile confirmed sales, refunds and revoked pass IDs with the seller's records. One activation can be repeated. |
| Sponsored placements | Set a plain-text title and an HTTPS URL for each slot. Use NEXT_PUBLIC_DESK_SPONSOR and NEXT_PUBLIC_DESK_SPONSOR_URL, or NEXT_PUBLIC_MARKETS_SPONSOR and NEXT_PUBLIC_MARKETS_SPONSOR_URL. | Desk appears below the tool cards. Markets appears below news. Both are mainnet only. Sell and settle placements directly with the advertiser. |
| Partnership enquiries | Set NEXT_PUBLIC_SPONSOR_CONTACT to the HTTPS contact form. | A vacant slot shows an enquiry link only if the contact form is configured. |

## Research passes

The default is a free preview. There is no automatic charge, recurring billing or automatic payment verification. Server validation protects the study endpoint in paid mode. No trading or wallet operation requires Pro.

1. Generate a random secret locally with a password manager or the following command. Store the same value privately with the issuer and as PRO_PASS_SECRET in the deployment. Use a separate secret for preview. Never put it in a public variable or share it in chat.

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

2. A configured secret of at least 32 characters enables pass checks. If it is missing or too short the app returns to free preview and hides checkout. Check /api/pro in a clean browser before selling. Expect mode basic for a locked deployment.
3. Add PRO_CHECKOUT_URL and PRO_SUPPORT_URL for the approved seller's hosted payment page and customer support. Set PRO_OFFER to a clear price, currency and duration matching checkout. Display delivery time, refund terms and support at checkout. All three fields are needed to display a purchase link. The payment page must collect a delivery contact.
4. Confirm settlement in the payment provider dashboard. Issue the paid duration once per verified order in a private terminal with PRO_PASS_SECRET supplied by your local secret manager. The example uses 30 days and Node 24.

   ```sh
   node --experimental-strip-types scripts/issue-pass.mjs 30
   ```

5. Save the revocation ID against the order. Deliver only the private pass to the buyer. The duration starts when issued. Passes are reusable bearer codes, so anyone with a copy can use the remaining time. The browser stores an HTTP-only cookie scoped to the research endpoint. Removal signs that browser out.
6. For a refund or shared code, append its ID to PRO_REVOKED_IDS as a comma-separated list and redeploy. Rotating the signing secret invalidates all existing passes. Confirm the gated study returns 403 after revocation. Keep all payment and pass data out of analytics.

## Measurement and checks

When custom analytics events are available and appropriate for the deployment, set NEXT_PUBLIC_CONVERSION_EVENTS to 1. Add approved public campaign labels to NEXT_PUBLIC_CAMPAIGNS, for example desk,newsletter. Share a chart from Invite using a matching label. Matching tags are included on events while the tag is in the URL. User-supplied labels outside that list are omitted from custom event properties. Never put personal information in a URL.

Review Campaign visit → Home preview → Spot fill, Referral opened, Pro opened → Pro checkout → Pro activated and Sponsor desk or markets view → click separately. A sponsor view requires half the link to be visible for one second. Event counts are directional and can include repeats. Only the exchange and merchant records confirm revenue.

Run npm test, npm run typecheck and npm run build. With npm start verify the chart, disabled amounts, cost sheet, watchlist, market sharing, mobile navigation, reduced motion and data errors. Use a separate preview deployment to verify sponsor destinations, no-pass denials, pass expiration, study exports and logout. Use the appropriate test network for wallet and fee approvals before enabling production fees.
