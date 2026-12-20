"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { formatInr } from "@/lib/catalog";
import { useUniverse, type DemoOrder } from "@/lib/universe-store";
import { Container } from "@/components/ui/Container";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { DemoBadge } from "@/components/ui/Badge";

export default function CheckoutPage() {
  const {
    cart,
    subtotalInr,
    discountInr,
    deliveryInr,
    totalInr,
    placeSandboxOrder,
    clearCart,
    user,
  } = useUniverse();

  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pin, setPin] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Razorpay (Sandbox Architecture)");
  const [submittedOrder, setSubmittedOrder] = useState<DemoOrder | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    const order = placeSandboxOrder({
      customerName: name,
      email,
      totalInr,
      paymentMethod,
      items: cart,
    });
    setSubmittedOrder(order);
    clearCart();
  };

  return (
    <section className="min-h-screen bg-obsidian pb-20 pt-24 text-bone">
      <Container>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-industrial/25 pb-5">
          <div className="space-y-1">
            <SectionLabel>SANDBOX ARCHITECTURE</SectionLabel>
            <h1 className="font-[family-name:var(--font-condensed)] text-4xl font-bold uppercase tracking-[0.06em] sm:text-5xl">
              CHECKOUT
            </h1>
          </div>
          <DemoBadge />
        </div>

        <div className="mb-8 flex items-start gap-3 border border-burgundy/60 bg-burgundy/15 p-4 text-xs leading-relaxed text-bone">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-chrome" />
          <div>
            <p className="font-semibold uppercase tracking-[0.2em]">
              SANDBOX / PROTOTYPE MODE — NO REAL PAYMENT PROCESSED
            </p>
            <p className="mt-1 text-chrome">
              Razorpay, UPI, and Card payment flows require server-side merchant
              keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, webhook secret).
              Submitting this form records a local prototype order marked{" "}
              <span className="text-bone">PENDING VERIFICATION (SANDBOX)</span>{" "}
              and does not fake a live payment confirmation.
            </p>
          </div>
        </div>

        {submittedOrder ? (
          <div className="max-w-2xl space-y-4 border border-industrial/35 bg-graphite/50 p-8">
            <SectionLabel>SANDBOX ORDER RECORDED</SectionLabel>
            <h2 className="font-[family-name:var(--font-condensed)] text-3xl font-bold uppercase tracking-[0.06em]">
              REFERENCE: {submittedOrder.id}
            </h2>
            <p className="text-xs uppercase tracking-[0.2em] text-chrome">
              STATUS: {submittedOrder.status}
            </p>
            <p className="text-sm text-chrome">
              Saved to your local Account Order History & Admin Dashboard. Connect
              Razorpay test/live keys in `.env.local` before accepting real
              payments.
            </p>
            <div className="flex gap-3 pt-2">
              <Link
                href="/account"
                className="inline-flex min-h-[44px] items-center bg-bone px-5 text-xs font-bold uppercase tracking-[0.22em] text-obsidian"
              >
                VIEW IN ACCOUNT
              </Link>
              <Link
                href="/shop"
                className="inline-flex min-h-[44px] items-center border border-chrome/50 px-5 text-xs font-semibold uppercase tracking-[0.22em] text-bone"
              >
                CONTINUE SHOPPING
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form onSubmit={handleSubmit} className="space-y-4 border border-industrial/30 bg-graphite/40 p-6 lg:col-span-7">
              <h2 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-[0.06em]">
                DELIVERY DETAILS
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="FULL NAME" className="min-h-[44px] border border-industrial/35 bg-obsidian px-3 text-xs uppercase tracking-[0.16em] text-bone" />
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="EMAIL ADDRESS" className="min-h-[44px] border border-industrial/35 bg-obsidian px-3 text-xs uppercase tracking-[0.16em] text-bone" />
                <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="PHONE (+91)" className="min-h-[44px] border border-industrial/35 bg-obsidian px-3 text-xs uppercase tracking-[0.16em] text-bone" />
                <input required value={pin} onChange={(e) => setPin(e.target.value)} placeholder="PIN CODE (6 DIGITS)" className="min-h-[44px] border border-industrial/35 bg-obsidian px-3 text-xs uppercase tracking-[0.16em] text-bone" />
              </div>

              <input required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="STREET / APARTMENT / LANDMARK" className="min-h-[44px] w-full border border-industrial/35 bg-obsidian px-3 text-xs uppercase tracking-[0.16em] text-bone" />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="CITY" className="min-h-[44px] border border-industrial/35 bg-obsidian px-3 text-xs uppercase tracking-[0.16em] text-bone" />
                <input required value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="STATE" className="min-h-[44px] border border-industrial/35 bg-obsidian px-3 text-xs uppercase tracking-[0.16em] text-bone" />
              </div>

              <div className="space-y-2 pt-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-industrial">
                  PAYMENT ARCHITECTURE
                </p>
                {[
                  "Razorpay (Sandbox Architecture)",
                  "UPI / QR (Requires Razorpay Merchant Keys)",
                  "Credit / Debit Card (Requires Razorpay Merchant Keys)",
                ].map((method) => (
                  <label key={method} className="flex cursor-pointer items-center gap-3 border border-industrial/30 bg-obsidian p-3 text-xs uppercase tracking-[0.16em]">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === method}
                      onChange={() => setPaymentMethod(method)}
                    />
                    <span>{method}</span>
                  </label>
                ))}
              </div>

              <button
                type="submit"
                disabled={cart.length === 0}
                className="mt-4 min-h-[48px] w-full cursor-pointer bg-bone text-xs font-bold uppercase tracking-[0.26em] text-obsidian hover:bg-chrome disabled:opacity-40"
              >
                RECORD SANDBOX ORDER ({formatInr(totalInr)})
              </button>
            </form>

            <div className="h-fit space-y-4 border border-industrial/30 bg-graphite/50 p-6 lg:col-span-5">
              <h2 className="font-[family-name:var(--font-condensed)] text-2xl font-bold uppercase tracking-[0.06em]">
                SUMMARY ({cart.length})
              </h2>
              <div className="space-y-2 border-b border-industrial/25 pb-4 text-xs">
                {cart.map((i) => (
                  <div key={i.key} className="flex justify-between gap-2 text-chrome">
                    <span>
                      {i.name} × {i.quantity} ({i.size})
                    </span>
                    <span className="shrink-0 text-bone">
                      {formatInr(i.priceInr * i.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="space-y-1.5 text-xs uppercase tracking-[0.18em]">
                <div className="flex justify-between text-chrome">
                  <span>SUBTOTAL</span>
                  <span>{formatInr(subtotalInr)}</span>
                </div>
                {discountInr > 0 && (
                  <div className="flex justify-between text-chrome">
                    <span>DISCOUNT</span>
                    <span>-{formatInr(discountInr)}</span>
                  </div>
                )}
                <div className="flex justify-between text-chrome">
                  <span>DELIVERY</span>
                  <span>{deliveryInr === 0 ? "FREE" : formatInr(deliveryInr)}</span>
                </div>
                <div className="flex justify-between border-t border-industrial/25 pt-2 font-bold text-bone">
                  <span>TOTAL (DEMO)</span>
                  <span>{formatInr(totalInr)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </Container>
    </section>
  );
}
