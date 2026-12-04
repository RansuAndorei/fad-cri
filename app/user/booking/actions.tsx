import { DATE_AND_TIME_FORMAT, TIME_FORMAT } from "@/utils/constants";
import { Database } from "@/utils/database";
import { readWithRetry } from "@/utils/supabase/read";
import { SupabaseClient } from "@supabase/supabase-js";
import moment from "moment";

export const getBookingFee = async (supabaseClient: SupabaseClient<Database>) => {
  const { data, error } = await supabaseClient
    .from("system_setting_table")
    .select("system_setting_value")
    .eq("system_setting_key", "BOOKING_FEE")
    .order("system_setting_date_created", { ascending: false })
    .limit(1)
    .single();
  if (error) throw error;
  const fee = Number(data.system_setting_value);
  if (!Number.isFinite(fee) || fee <= 0) throw new Error("A valid booking fee is required.");
  return fee;
};

export const getServerTime = async (supabaseClient: SupabaseClient<Database>) => {
  const { data, error } = await supabaseClient.rpc("get_server_time");
  if (error) throw error;
  return data;
};

export const fetchServiceTypeList = async (supabaseClient: SupabaseClient<Database>) => {
  const data = await readWithRetry((signal) =>
    supabaseClient
      .from("service_type_table")
      .select("*")
      .eq("service_type_is_disabled", false)
      .order("service_type_label")
      .abortSignal(signal),
  );
  if (!data) throw new Error("No service types found");
  return data;
};

export const fetchScheduleSlot = (supabaseClient: SupabaseClient<Database>) =>
  readWithRetry((signal) =>
    supabaseClient.from("schedule_slot_table").select("*").abortSignal(signal),
  );

export const getMaxScheduleDate = async (supabaseClient: SupabaseClient<Database>) => {
  const data = await readWithRetry((signal) =>
    supabaseClient
      .from("system_setting_table")
      .select("system_setting_value")
      .eq("system_setting_key", "MAX_SCHEDULE_DATE_MONTH")
      .abortSignal(signal)
      .single(),
  );
  return Number(data.system_setting_value);
};

export const getDateAppointments = async (
  supabaseClient: SupabaseClient<Database>,
  params: {
    date: string;
  },
) => {
  const { date } = params;

  const appointments = await getOccupiedSlots(supabaseClient, date, date);
  return appointments.map((item) => moment(item.appointment_schedule).format(TIME_FORMAT));
};

export const getOccupiedSlots = async (
  supabaseClient: SupabaseClient<Database>,
  startDate: string,
  endDate: string,
) => {
  const { data, error } = await supabaseClient.rpc("get_occupied_slots", {
    start_date: moment(startDate).startOf("day").format(DATE_AND_TIME_FORMAT),
    end_date: moment(endDate).endOf("day").format(DATE_AND_TIME_FORMAT),
  });
  if (error) throw error;
  return data;
};

export const fetchReminders = (supabaseClient: SupabaseClient<Database>) =>
  readWithRetry((signal) =>
    supabaseClient.from("reminder_table").select("*").order("reminder_order").abortSignal(signal),
  );

export const recheckSchedule = async (
  supabaseClient: SupabaseClient<Database>,
  params: { schedule: string },
) => {
  const { schedule } = params;

  const { data, error } = await supabaseClient.rpc("get_occupied_slots", {
    start_date: schedule,
    end_date: schedule,
  });
  if (error) throw error;

  return data.length === 0;
};

export const rescheduleAppointment = async (
  supabaseClient: SupabaseClient<Database>,
  appointmentId: string,
  schedule: string,
) => {
  const { error } = await supabaseClient.rpc("reschedule_appointment", {
    requested_id: appointmentId,
    requested_schedule: schedule,
  });
  if (error) throw error;
};
