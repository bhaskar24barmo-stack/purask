# STAGE 5 PROMPT: Payments, shipping, email, production workflow
Prerequisite: Stage 4 committed. I have Razorpay test keys, Shiprocket test/sandbox credentials and a Resend key in .env.local. Read AGENTS.md first. Build STAGE 5 ONLY.

1. Inspect and plan. Payment provider adapter interface (`lib/payments/`) with a Razorpay implementation.
2. Razorpay: server route creates a Razorpay order from a DB order (amount computed server-side), client opens Checkout, server verifies the signature, and a webhook endpoint (signature verified, idempotent) is the source of truth that sets order to `paid`. Handle failure, retry, and abandoned payments. Support UPI, cards, netbanking via Razorpay Checkout. Test in TEST MODE only and document results. Do not mark orders paid from the client.
3. Shipping: Shiprocket adapter: serviceability and rate check by pincode at checkout, create shipment from admin, store AWB and tracking URL, tracking sync (webhook or polling), status timeline in customer order page.
4. Emails via Resend with React Email templates: order confirmation, payment failed, shipped with tracking, design approved. Queue failures to retry; log them.
5. Production workflow: when a custom order is paid, auto-create a production job with artwork package; admin can approve/reject design (with reason emailed to customer), move through production statuses, and download the print package.
6. Refund/cancel flow in admin (Razorpay refund API) with audit log.
7. Legal pages: Shipping, Returns/Refunds, Privacy, Terms (templates marked "Review with a lawyer"), GST fields on invoice (configurable), generate a basic invoice PDF.
8. Quality gate: run a full test purchase in Razorpay test mode and a sandbox shipment; report exactly what was verified, what was not, and what I need to do to go live (KYC, live keys, webhook URLs).
