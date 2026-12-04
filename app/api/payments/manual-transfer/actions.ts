"use server";

import { createSupabaseServerClient } from "@/utils/supabase/server";

const errors: Record<string, string> = {
  invalid_reference: "Enter the bank reference using 4–80 letters, numbers, or hyphens.",
  invalid_receipt: "Could not upload the receipt. Choose a JPG, PNG, or WebP image and try again.",
  forbidden: "You do not have permission to update this payment.",
  not_found: "Payment not found.",
  unavailable: "This payment can no longer be updated. Refresh to check its status.",
  duplicate_reference: "This bank reference has already been credited to another payment.",
  already_paid: "This appointment already has a paid transaction. Review both payments.",
};

export async function processManualTransfer(
  paymentId: string,
  operation: "submit" | "approve" | "reject",
  reference?: string,
) {
  if (
    typeof paymentId !== "string" ||
    !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(paymentId) ||
    (reference !== undefined && (typeof reference !== "string" || reference.length > 80))
  ) {
    return { error: "Check the payment details and try again." };
  }

  const fallback = "Could not update the transfer. Please try again.";
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("process_manual_transfer", {
      requested_payment: paymentId,
      operation,
      bank_reference: operation === "approve" ? reference : undefined,
    });
    if (error) throw error;
    if (["submitted", "approved", "needs_resolution", "rejected"].includes(data)) {
      return { result: data };
    }
    return { error: errors[data] ?? fallback };
  } catch (error) {
    console.error("Manual transfer update failed", error);
    return { error: fallback };
  }
}
