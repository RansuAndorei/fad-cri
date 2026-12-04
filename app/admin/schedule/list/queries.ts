import { DATE_AND_TIME_FORMAT, DATE_FORMAT, ROW_PER_PAGE, TIME_ZONE } from "@/utils/constants";
import { Database } from "@/utils/database";
import { SupabaseClient } from "@supabase/supabase-js";
import moment from "moment-timezone";
import { AppointmentFilters, AppointmentView } from "./filters";

type Client = SupabaseClient<Database>;

const APPOINTMENT_FIELDS =
  "appointment_id,appointment_status,appointment_schedule,appointment_user:user_table(user_first_name,user_last_name),appointment_detail:appointment_detail_table!inner(appointment_detail_type)";
const PAYMENT_FIELDS =
  "payment_id,payment_status,payment_method,payment_amount,payment_date_updated,payment_external_id";
const ALL_APPOINTMENTS =
  `${APPOINTMENT_FIELDS},payments:payment_table(${PAYMENT_FIELDS}),paid:payment_table(payment_status)` as const;
const REVIEW_APPOINTMENTS =
  `${APPOINTMENT_FIELDS},payments:payment_table!inner(${PAYMENT_FIELDS}),paid:payment_table(payment_status)` as const;

function scheduleBounds(view: AppointmentView, now: moment.Moment) {
  const today = now.clone().startOf("day").format(DATE_FORMAT);
  const tomorrow = now.clone().add(1, "day").startOf("day").format(DATE_FORMAT);
  if (view === "today") return { from: today, until: tomorrow };
  if (view === "upcoming") return { from: tomorrow, until: "" };
  return { from: "", until: "" };
}

function scheduleScope(view: AppointmentView, now: moment.Moment) {
  if (view === "today") return "appointment_status.neq.CANCELLED";
  if (view === "upcoming") {
    return `appointment_status.eq.SCHEDULED,and(appointment_status.eq.PENDING,appointment_hold_until.gt.${now.toISOString()})`;
  }
  return "";
}

const submittedTransfer = "payment_receipt_path.not.is.null,payment_external_id.not.is.null";

export async function fetchAdminAppointments(client: Client, filters: AppointmentFilters) {
  const now = moment.tz(TIME_ZONE);
  const review = filters.view === "review";
  const [sort, direction] = filters.sort.split("-");
  const offset = (filters.page - 1) * ROW_PER_PAGE;
  const { from, until } = scheduleBounds(filters.view, now);
  const scope = scheduleScope(filters.view, now);
  let query = client
    .from("appointment_table")
    .select(review ? REVIEW_APPOINTMENTS : ALL_APPOINTMENTS, { count: "exact" })
    .eq("appointment_is_disabled", false)
    .order(sort === "created" ? "appointment_date_created" : "appointment_schedule", {
      ascending: direction === "asc",
    })
    .order("appointment_id")
    .order("payment_date_created", { referencedTable: "payments", ascending: false })
    .order("payment_id", { referencedTable: "payments", ascending: false })
    .limit(1, { referencedTable: "payments" })
    .eq("paid.payment_status", "PAID")
    .limit(1, { referencedTable: "paid" })
    .range(offset, offset + ROW_PER_PAGE - 1);

  if (from) query = query.gte("appointment_schedule", from);
  if (until) query = query.lt("appointment_schedule", until);
  if (scope) query = query.or(scope);
  if (filters.from) query = query.gte("appointment_schedule", filters.from);
  if (filters.to) {
    query = query.lt(
      "appointment_schedule",
      moment(filters.to, DATE_FORMAT).add(1, "day").format(DATE_FORMAT),
    );
  }
  if (filters.user) query = query.eq("appointment_user_id", filters.user);
  if (filters.status) query = query.eq("appointment_status", filters.status);
  if (filters.type) query = query.eq("appointment_detail.appointment_detail_type", filters.type);
  if (review) {
    query = query
      .eq("payments.payment_method", "manual_transfer")
      .eq("payments.payment_status", "PENDING")
      .or(submittedTransfer, { referencedTable: "payments" });
  }

  const { data, count, error } = await query;
  if (error) throw error;
  return { records: data, count: count ?? 0 };
}

export type AdminAppointment = Awaited<
  ReturnType<typeof fetchAdminAppointments>
>["records"][number];

export async function fetchDashboardAppointmentCounts(client: Client) {
  const now = moment.tz(TIME_ZONE);
  const { from: today, until: tomorrow } = scheduleBounds("today", now);
  const [todayResult, upcomingResult, reviewsResult] = await Promise.all([
    client
      .from("appointment_table")
      .select("appointment_id", { count: "exact", head: true })
      .eq("appointment_is_disabled", false)
      .gte("appointment_schedule", today)
      .lt("appointment_schedule", tomorrow)
      .or(scheduleScope("today", now)),
    client
      .from("appointment_table")
      .select("appointment_id", { count: "exact", head: true })
      .eq("appointment_is_disabled", false)
      .gte("appointment_schedule", tomorrow)
      .or(scheduleScope("upcoming", now)),
    client
      .from("appointment_table")
      .select("appointment_id,payments:payment_table!inner(payment_id)", {
        count: "exact",
        head: true,
      })
      .eq("appointment_is_disabled", false)
      .eq("payments.payment_method", "manual_transfer")
      .eq("payments.payment_status", "PENDING")
      .or(submittedTransfer, { referencedTable: "payments" }),
  ]);
  return {
    today: todayResult.count,
    upcoming: upcomingResult.count,
    review: reviewsResult.count,
    asOf: now.format(DATE_AND_TIME_FORMAT),
  };
}
