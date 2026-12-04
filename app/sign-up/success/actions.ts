import { Database } from "@/utils/database";
import { SupabaseClient } from "@supabase/supabase-js";

export const recordConfirmationEmail = async (
  supabaseClient: SupabaseClient<Database>,
  params: {
    email: string;
  },
) => {
  const { email } = params;
  try {
    const { error } = await supabaseClient
      .from("email_resend_table")
      .insert({ email_resend_email: email })
      .abortSignal(AbortSignal.timeout(2_000));
    if (error) throw error;
  } catch (error) {
    console.warn("Could not record the confirmation email cooldown", error);
  }
};
