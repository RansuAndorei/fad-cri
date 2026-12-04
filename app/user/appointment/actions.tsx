import { DATE_AND_TIME_FORMAT, TIME_ZONE } from "@/utils/constants";
import moment from "moment-timezone";
import { Database } from "@/utils/database";
import { AppointmentStatusEnum, AppointmentTableType } from "@/utils/types";
import { SupabaseClient } from "@supabase/supabase-js";

export const fetchAppointmentList = async (
  supabaseClient: SupabaseClient<Database>,
  params: {
    page: number;
    limit: number;
    sortStatus: {
      columnAccessor: string;
      direction: string;
    };
    userId: string | null;
    type: string | null;
    status: AppointmentStatusEnum | null;
    user: string | null;
    pastOnly?: boolean;
  },
) => {
  if (params.pastOnly && params.userId) {
    const { page, limit, sortStatus, userId, type, status } = params;
    const offset = (page - 1) * limit;
    const sortColumn =
      sortStatus.columnAccessor === "appointment_date_created"
        ? "appointment_date_created"
        : "appointment_schedule";
    let query = supabaseClient
      .from("appointment_table")
      .select("*, appointment_detail:appointment_detail_table!inner(*)", { count: "exact" })
      .eq("appointment_user_id", userId)
      .eq("appointment_is_disabled", false)
      .lt("appointment_schedule", moment.tz(TIME_ZONE).format(DATE_AND_TIME_FORMAT))
      .order(sortColumn, { ascending: sortStatus.direction === "asc" })
      .order("appointment_id")
      .range(offset, offset + limit - 1);
    if (type) query = query.eq("appointment_detail.appointment_detail_type", type);
    if (status) query = query.eq("appointment_status", status);

    const { data, count, error } = await query;
    if (error) throw error;
    return {
      data: data.map((appointment) => ({ ...appointment, appointment_user: null })),
      count: count ?? 0,
    };
  }

  const { data, error } = await supabaseClient.rpc("fetch_appointment_list", {
    input_data: params,
  });
  if (error) throw error;
  return data as { data: AppointmentTableType[]; count: number };
};

export async function fetchNextAppointment(
  supabaseClient: SupabaseClient<Database>,
  userId: string,
) {
  const now = moment.tz(TIME_ZONE);
  const { data, error } = await supabaseClient
    .from("appointment_table")
    .select("*, appointment_detail:appointment_detail_table!inner(*)")
    .eq("appointment_user_id", userId)
    .eq("appointment_is_disabled", false)
    .gte("appointment_schedule", now.format(DATE_AND_TIME_FORMAT))
    .or(
      `appointment_status.eq.SCHEDULED,and(appointment_status.eq.PENDING,appointment_hold_until.gt.${now.toISOString()})`,
    )
    .order("appointment_schedule")
    .order("appointment_id")
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? { ...data, appointment_user: null } : null;
}
