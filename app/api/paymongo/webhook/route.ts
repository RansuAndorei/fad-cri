import { insertError } from "@/app/actions";
import sendAdminBookingEmail from "@/utils/email/sendAdminBookingEmail";
import { isAppError } from "@/utils/functions";
import { checkRateLimit } from "@/utils/rateLimit";
import { createSupabaseServiceRoleClient } from "@/utils/supabase/service-role";
import { NextResponse } from "next/server";
import { updateAppointmentPayment, updatePayment } from "./actions";

export async function POST(req: Request) {
  const rateLimitResponse = checkRateLimit(req);
  if (rateLimitResponse) return rateLimitResponse;

  const supabaseClient = await createSupabaseServiceRoleClient();
  const pathname = new URL(req.url).pathname;
  const payload = await req.json();

  try {
    const event = payload.data.attributes.type;
    const paymentId = payload.data.id;
    const attributes = payload.data.attributes.data.attributes;
    const paymentIntentId = attributes.payment_intent_id;

    if (event === "payment.paid") {
      const appointmentId = attributes.metadata.appointmentId;
      const datePaid = attributes.paid_at
        ? new Date(attributes.paid_at * 1000).toISOString()
        : null;

      const [appointmentData] = await Promise.all([
        updateAppointmentPayment(supabaseClient, {
          appointmentId,
        }),
        updatePayment(supabaseClient, {
          paymentData: {
            payment_status: "PAID",
            payment_external_id: paymentId,
            payment_date_paid: datePaid,
            payment_date_updated: new Date().toISOString(),
          },
          paymentIntentId,
        }),
      ]);
      await sendAdminBookingEmail(appointmentData);
    }

    if (event === "payment.failed") {
      await updatePayment(supabaseClient, {
        paymentData: {
          payment_status: "FAILED",
          payment_failure_message: attributes.failed_message ?? "Unknown error",
          payment_failure_code: attributes.failed_code ?? null,
          payment_date_updated: new Date().toISOString(),
        },
        paymentIntentId,
      });
    }

    return new NextResponse("OK", { status: 200 });
  } catch (e) {
    if (isAppError(e)) {
      await insertError(supabaseClient, {
        errorTableInsert: {
          error_message: e.message,
          error_url: pathname,
          error_function: "webhook",
        },
      });
      return NextResponse.json({ error: e.message }, { status: 500 });
    }
  }
}
