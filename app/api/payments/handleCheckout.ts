import "server-only";

import { getBookingFee } from "@/app/user/booking/actions";
import { Json } from "@/utils/database";
import { MAX_IMAGE_BYTES, UPLOAD_IMAGE_TYPES } from "@/utils/imageTypes";
import { getBookingAmount, getManualTransferAmount, isCheckoutMethod } from "@/utils/paymentQuote";
import { isManualPaymentMode } from "@/utils/paymentMode";
import { checkRateLimit } from "@/utils/rateLimit";
import { createSupabaseServerClient } from "@/utils/supabase/server";
import { createSupabaseServiceRoleClient } from "@/utils/supabase/service-role";
import { NextResponse } from "next/server";
import {
  createCheckoutSession,
  expireCheckoutSession,
  getCheckoutConfig,
  isPayMongoCheckoutUrl,
} from "./checkout";

type CheckoutState =
  | { kind: "create"; appointmentId: string; paymentId: string }
  | { kind: "manual"; appointmentId: string }
  | { kind: "resume"; checkoutUrl: string }
  | { kind: "expire"; checkoutId: string }
  | { kind: "cancelled" }
  | {
      kind:
        | "starting"
        | "not_found"
        | "unavailable"
        | "forbidden"
        | "invalid_service"
        | "invalid_image"
        | "manual_under_review"
        | "slot_unavailable";
    };

const responses = {
  starting: ["Checkout is being prepared. Try again in a moment.", 409],
  not_found: ["Appointment not found.", 404],
  unavailable: ["This appointment is no longer eligible for payment.", 409],
  forbidden: ["This account cannot book an appointment.", 403],
  invalid_service: ["This service is no longer available.", 400],
  invalid_image: ["The uploaded image could not be verified.", 400],
  manual_under_review: ["This transfer is already awaiting verification.", 409],
  slot_unavailable: ["This time is no longer available. Please choose another time.", 409],
} as const;

const jsonError = (error: string, status: number) => NextResponse.json({ error }, { status });
const unavailable = () => jsonError("Checkout is unavailable. Please try again.", 503);
const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const schedulePattern = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;

function parseBooking(body: Record<string, unknown>): Json | undefined {
  const fields = body.bookingData as Record<string, unknown> | null;
  const schedule = body.combinedDateAndTime;
  if (
    !fields ||
    typeof fields.type !== "string" ||
    fields.type.length > 200 ||
    typeof schedule !== "string" ||
    !schedulePattern.test(schedule) ||
    !["with", "without"].includes(String(fields.removal)) ||
    !["with", "without"].includes(String(fields.reconstruction)) ||
    (fields.removal === "with" && !["fad", "not_fad"].includes(String(fields.removalType)))
  )
    return;

  const image = body.inspoData as Record<string, unknown> | null;
  let inspoData: Json = null;
  if (image != null) {
    const {
      attachment_name: name,
      attachment_path: path,
      attachment_mime_type: mime,
      attachment_size: size,
    } = image;
    if (
      typeof name !== "string" ||
      name.length > 255 ||
      typeof path !== "string" ||
      path.length > 400 ||
      typeof mime !== "string" ||
      !UPLOAD_IMAGE_TYPES.includes(mime) ||
      typeof size !== "number" ||
      !Number.isSafeInteger(size) ||
      size < 1 ||
      size > MAX_IMAGE_BYTES
    )
      return;
    inspoData = {
      attachment_name: name,
      attachment_path: path,
      attachment_mime_type: mime,
      attachment_size: size,
      attachment_bucket: "NAIL_INSPO",
    };
  }
  return {
    type: fields.type,
    schedule,
    inspoData,
    isWithRemoval: fields.removal === "with",
    isRemovalDoneByFadCri: fields.removal === "with" && fields.removalType === "fad",
    isWithReconstruction: fields.reconstruction === "with",
  };
}

export async function handleCheckout(request: Request, action: "create" | "retry" | "cancel") {
  try {
    const session = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await session.auth.getUser();
    if (!user || authError) return jsonError("Please sign in again.", 401);
    const limited = checkRateLimit(user.id, { maxRequests: 10 });
    if (limited) return limited;

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return jsonError("Invalid checkout request.", 400);
    const manual = action !== "cancel" && isManualPaymentMode();
    const hostedMethod = action === "cancel" ? "qrph" : body.method;
    const method = manual
      ? "manual_transfer"
      : isCheckoutMethod(hostedMethod)
        ? hostedMethod
        : null;
    if (!method) return jsonError("Choose a supported payment method.", 400);
    const appointmentId =
      action !== "create" && typeof body.appointmentId === "string"
        ? body.appointmentId
        : undefined;
    if (action !== "create" && (!appointmentId || !uuidPattern.test(appointmentId))) {
      return jsonError("Invalid appointment.", 400);
    }
    const booking = action === "create" ? parseBooking(body) : undefined;
    if (action === "create" && !booking)
      return jsonError("Check the booking details and try again.", 400);
    const config = !manual && action !== "cancel" ? getCheckoutConfig() : null;
    if (!manual && action !== "cancel" && !config) return unavailable();

    let amount: number | undefined;
    if (action !== "cancel") {
      const bookingAmount = getBookingAmount(await getBookingFee(session));
      amount = manual ? getManualTransferAmount(bookingAmount) : bookingAmount;
      if (!Number.isSafeInteger(amount) || bookingAmount < 100 || amount > 999_999_999)
        return unavailable();
    }
    const service = createSupabaseServiceRoleClient();

    const begin = async (expiredCheckoutId?: string) => {
      const { data, error } = await service.rpc("begin_booking_checkout", {
        input_data: {
          userId: user.id,
          appointmentId,
          booking,
          amount,
          method,
          expiredCheckoutId,
          cancelOnly: action === "cancel",
        },
      });
      if (error) throw error;
      return data as CheckoutState;
    };

    let checkoutState = await begin();
    if (checkoutState.kind === "expire") {
      const providerConfig = config ?? getCheckoutConfig();
      const expired =
        providerConfig &&
        (await expireCheckoutSession(providerConfig.authorization, checkoutState.checkoutId).catch(
          () => false,
        ));
      if (!expired) {
        return jsonError(
          "Your previous checkout may still be processing. Check your payment status before paying again.",
          409,
        );
      }
      checkoutState = await begin(checkoutState.checkoutId);
      if (checkoutState.kind === "expire") return jsonError(...responses.starting);
    }
    if (checkoutState.kind === "manual" || (checkoutState.kind === "create" && manual)) {
      return NextResponse.json({
        checkout_url: `/user/appointment/${checkoutState.appointmentId}`,
      });
    }
    if (checkoutState.kind === "resume") {
      return isPayMongoCheckoutUrl(checkoutState.checkoutUrl)
        ? NextResponse.json({ checkout_url: checkoutState.checkoutUrl })
        : unavailable();
    }
    if (checkoutState.kind === "cancelled") return NextResponse.json({ cancelled: true });
    if (checkoutState.kind !== "create") {
      const [message, status] = responses[checkoutState.kind];
      return NextResponse.json({ error: message, code: checkoutState.kind }, { status });
    }
    if (!config || amount === undefined) return unavailable();

    const checkout = await createCheckoutSession({
      ...config,
      amount,
      method,
      appointmentId: checkoutState.appointmentId,
      paymentId: checkoutState.paymentId,
    });
    if (!checkout) {
      const { error } = await service.rpc("release_failed_checkout", {
        requested_payment: checkoutState.paymentId,
      });
      if (error) console.error("Could not release the failed checkout hold", error);
      return unavailable();
    }
    const { data, error } = await service
      .from("payment_table")
      .update({
        payment_expected_net_amount: amount,
        payment_checkout_id: checkout.checkoutSessionId,
        payment_checkout_url: checkout.checkoutUrl,
      })
      .eq("payment_id", checkoutState.paymentId)
      .eq("payment_status", "PENDING")
      .select("payment_id")
      .maybeSingle();
    if (error || !data) {
      // A timed-out write may have succeeded. Read it back before expiring a usable session.
      const { data: saved, error: lookupError } = await service
        .from("payment_table")
        .select("payment_checkout_id")
        .eq("payment_id", checkoutState.paymentId)
        .maybeSingle();
      if (saved?.payment_checkout_id === checkout.checkoutSessionId) {
        return NextResponse.json({ checkout_url: checkout.checkoutUrl });
      }
      if (
        !lookupError &&
        (await expireCheckoutSession(config.authorization, checkout.checkoutSessionId))
      ) {
        await service.rpc("release_failed_checkout", {
          requested_payment: checkoutState.paymentId,
        });
      }
      if (error) console.error("Could not store the PayMongo checkout", error);
      return unavailable();
    }
    return NextResponse.json({ checkout_url: checkout.checkoutUrl });
  } catch (error) {
    if (
      typeof error === "object" &&
      error &&
      "message" in error &&
      error.message === "booking_slot_unavailable"
    ) {
      return NextResponse.json(
        {
          error: "This time is no longer available. Please choose another time.",
          code: "slot_unavailable",
        },
        { status: 409 },
      );
    }
    console.error("Checkout failed", error);
    return unavailable();
  }
}
