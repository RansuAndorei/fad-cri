import { getServerTime } from "@/app/user/booking/actions";
import { Database } from "@/utils/database";
import { AppointmentPaymentType, AppointmentTableUpdate, PaymentTableUpdate } from "@/utils/types";
import { SupabaseClient } from "@supabase/supabase-js";

export const updatePayment = async (
  supabaseClient: SupabaseClient<Database>,
  params: {
    paymentData: PaymentTableUpdate;
    paymentIntentId: string;
  },
) => {
  const { paymentData, paymentIntentId } = params;
  const { error } = await supabaseClient
    .from("payment_table")
    .update(paymentData)
    .eq("payment_intent_id", paymentIntentId);
  if (error) throw error;
};

export const updateAppointment = async (
  supabaseClient: SupabaseClient<Database>,
  params: {
    appointmentData: AppointmentTableUpdate;
    appointmentId: string;
  },
) => {
  const { appointmentData, appointmentId } = params;

  const serverTime = await getServerTime(supabaseClient);
  const { error } = await supabaseClient
    .from("appointment_table")
    .update({ ...appointmentData, appointment_date_updated: serverTime })
    .eq("appointment_id", appointmentId);
  if (error) throw error;
};

export const updateAppointmentPayment = async (
  supabaseClient: SupabaseClient<Database>,
  params: {
    appointmentId: string;
  },
) => {
  const { data, error } = await supabaseClient.rpc("update_appointment_payment", {
    input_data: params,
  });
  if (error) throw error;
  return data as {
    appointment: AppointmentPaymentType;
    email: string;
  };
};
