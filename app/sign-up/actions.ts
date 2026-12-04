import { bookingServiceHref } from "@/utils/bookingService";
import { Database } from "@/utils/database";
import { readWithRetry } from "@/utils/supabase/read";
import { SupabaseClient } from "@supabase/supabase-js";

export const checkIfEmailExists = async (
  supabaseClient: SupabaseClient<Database>,
  params: {
    email: string;
  },
) => {
  const { email } = params;
  const { count, error } = await supabaseClient
    .from("user_table")
    .select("*", { count: "exact", head: true })
    .eq("user_email", email);
  if (error) throw error;
  return Boolean(count);
};

export const getEmailResendTimer = async (
  supabaseClient: SupabaseClient<Database>,
  params: {
    email: string;
  },
) => {
  return readWithRetry((signal) =>
    supabaseClient.rpc("get_email_resend_timer", { input_data: params }).abortSignal(signal),
  );
};

export const signUpUser = async (
  supabaseClient: SupabaseClient<Database>,
  { email, password, service }: { email: string; password: string; service?: string },
) => {
  const { data, error } = await supabaseClient.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}${bookingServiceHref("/auth/callback", service)}`,
    },
  });
  if (error) throw error;

  if (data.user && data.user.identities && data.user.identities?.length > 0) {
    return { data };
  } else {
    return { data, customError: "Email already registered." };
  }
};
