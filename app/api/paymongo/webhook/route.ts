import { createHmac, timingSafeEqual } from "node:crypto";
import sendAdminBookingEmail from "@/utils/email/sendAdminBookingEmail";
import { createSupabaseServiceRoleClient } from "@/utils/supabase/service-role";
import { AppointmentPaymentType } from "@/utils/types";
import { NextResponse } from "next/server";

type PayMongoPayment = {
  id?: string;
  attributes?: {
    amount?: number;
    net_amount?: number;
    currency?: string;
    status?: string;
    paid_at?: number;
    failed_code?: string;
    failed_message?: string;
    payment_intent_id?: string;
    metadata?: { paymentId?: string; appointmentId?: string; checkoutFlow?: string };
  };
};

type PayMongoEventDetails = {
  type?: string;
  livemode?: boolean;
  data?: {
    id?: string;
    attributes?: PayMongoPayment["attributes"] & {
      payment_intent?: { id?: string };
      payments?: PayMongoPayment[];
    };
  };
};

type PayMongoEvent = {
  event_type?: string;
  data?: { attributes?: PayMongoEventDetails } & PayMongoEventDetails;
};

type PaymentResult = {
  kind: "recorded" | "mismatch" | "unknown";
  paymentId?: string;
  notification?: { appointment: AppointmentPaymentType; email: string };
};

function verifySignature(body: Buffer, header: string, secret: string, live: boolean) {
  const parts = new URLSearchParams(header.replaceAll(",", "&"));
  const timestamp = parts.get("t");
  const signature = parts.get(live ? "li" : "te");
  if (!timestamp || !/^\d{10}$/.test(timestamp) || !signature || !/^[\da-f]{64}$/i.test(signature))
    return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;

  const expected = createHmac("sha256", secret).update(`${timestamp}.`).update(body).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}

export async function POST(request: Request) {
  const secret = process.env.PAYMONGO_WEBHOOK_SECRET?.trim();
  const checkoutKey = process.env.PAYMONGO_SECRET_KEY?.trim();
  if (!secret || !checkoutKey || !/^sk_(test|live)_/.test(checkoutKey)) {
    return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  }
  const live = checkoutKey.startsWith("sk_live_");
  const header = request.headers.get("Paymongo-Signature");
  if (!header) return NextResponse.json({ error: "Signature required." }, { status: 401 });
  const limit = 1024 * 1024;
  if (Number(request.headers.get("content-length")) > limit) {
    return NextResponse.json({ error: "Event is too large." }, { status: 413 });
  }
  const body = Buffer.from(await request.arrayBuffer());
  if (body.length > limit)
    return NextResponse.json({ error: "Event is too large." }, { status: 413 });
  if (!verifySignature(body, header, secret, live)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let payload: PayMongoEvent;
  try {
    payload = JSON.parse(body.toString("utf8"));
  } catch {
    return NextResponse.json({ error: "Invalid event." }, { status: 400 });
  }
  const event = payload?.event_type === "send.webhook" ? payload.data : payload?.data?.attributes;
  if (event?.livemode !== live) {
    return NextResponse.json({ error: "Invalid event mode." }, { status: 400 });
  }
  const checkoutEvent = event.type === "checkout_session.payment.paid";
  const failed = event.type === "payment.failed";
  if (event.type !== "payment.paid" && !checkoutEvent && !failed) {
    return NextResponse.json({ received: true });
  }

  const resource = event.data;
  const payment = checkoutEvent
    ? resource?.attributes?.payments?.find(({ attributes }) => attributes?.status === "paid")
    : resource;
  const details = payment?.attributes;
  if (!checkoutEvent && details?.metadata?.checkoutFlow === "pass_on_fees") {
    return NextResponse.json({ received: true });
  }
  const intentId = details?.payment_intent_id ?? resource?.attributes?.payment_intent?.id;
  const checkoutId = checkoutEvent ? resource?.id : undefined;
  const appCheckout =
    resource?.attributes?.metadata?.appointmentId ?? details?.metadata?.appointmentId;
  const paidAt = details?.paid_at;
  if (
    typeof payment?.id !== "string" ||
    (checkoutEvent ? typeof checkoutId !== "string" : typeof intentId !== "string") ||
    !details ||
    typeof details.amount !== "number" ||
    !Number.isSafeInteger(details.amount) ||
    details.amount < 1 ||
    typeof details.currency !== "string"
  ) {
    return NextResponse.json({ error: "Incomplete payment event." }, { status: 400 });
  }
  const timestamp =
    typeof paidAt === "number" &&
    Number.isSafeInteger(paidAt) &&
    paidAt > 0 &&
    paidAt <= Date.now() / 1000 + 300
      ? new Date(paidAt * 1000).toISOString()
      : null;

  try {
    const service = createSupabaseServiceRoleClient();
    const { data, error } = await service.rpc("record_booking_payment", {
      input_data: {
        kind: failed ? "failed" : "paid",
        intentId,
        checkoutId,
        paymentId: payment.id,
        amount: details.amount,
        netAmount: Number.isSafeInteger(details.net_amount) ? details.net_amount : undefined,
        currency: details.currency,
        paidAt: timestamp,
        failureCode: details.failed_code,
        failureMessage: details.failed_message,
      },
    });
    if (error) throw error;
    const result = data as PaymentResult;
    if (result.kind === "mismatch") {
      console.error("PayMongo event does not match the recorded checkout", {
        checkoutId,
        intentId,
      });
      return NextResponse.json({ error: "Payment requires investigation." }, { status: 422 });
    }
    if (result.kind === "unknown" && appCheckout) {
      return NextResponse.json({ error: "Checkout is not yet recorded." }, { status: 503 });
    }
    if (result.notification && result.paymentId) {
      await sendAdminBookingEmail(result.notification, result.paymentId);
      const { error: updateError } = await service
        .from("booking_notification")
        .update({ sent_at: new Date().toISOString() })
        .eq("payment_id", result.paymentId)
        .is("sent_at", null);
      if (updateError) throw updateError;
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("PayMongo event processing failed", error);
    return NextResponse.json({ error: "Payment event could not be processed." }, { status: 503 });
  }
}
