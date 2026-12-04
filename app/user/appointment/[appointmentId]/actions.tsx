import { Database } from "@/utils/database";
import { signAppointmentImages } from "@/utils/supabase/appointmentImages";
import { createSupabaseServiceRoleClient } from "@/utils/supabase/service-role";
import { AppointmentType } from "@/utils/types";
import { SupabaseClient } from "@supabase/supabase-js";

export const getAppointmentData = async (
  supabaseClient: SupabaseClient<Database>,
  params: {
    appointmentId: string;
  },
) => {
  const { data, error } = await supabaseClient.rpc("get_appointment", {
    input_data: params,
  });
  if (error) throw error;
  if (!data) return null;
  const appointment = data as AppointmentType;
  const images =
    appointment.appointment_detail.appointment_nail_design ||
    appointment.appointment_completion?.appointment_completion_image;
  return images
    ? signAppointmentImages(createSupabaseServiceRoleClient(), appointment)
    : appointment;
};
