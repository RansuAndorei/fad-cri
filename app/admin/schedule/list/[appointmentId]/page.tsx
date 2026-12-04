import { insertError } from "@/app/actions";
import { createSupabaseServerClient } from "@/utils/supabase/server";
import { AppointmentType, ScheduleSlotTableRow } from "@/utils/types";
import { notFound, redirect } from "next/navigation";

import { getAppointmentData } from "@/app/user/appointment/[appointmentId]/actions";
import { fetchScheduleSlot } from "@/app/user/booking/actions";
import { DATE_AND_TIME_FORMAT, TIME_ZONE } from "@/utils/constants";
import { isAppError } from "@/utils/functions";
import moment from "moment-timezone";
import AppointmentPage from "./components/AppointmentPage";
import { appointmentListPath, SearchParams } from "../filters";

type Props = {
  params: Promise<{ appointmentId: string }>;
  searchParams: Promise<SearchParams>;
};

const Page = async ({ params, searchParams }: Props) => {
  const [{ appointmentId }, { tab, returnTo }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(appointmentId)) notFound();
  const supabaseClient = await createSupabaseServerClient();

  const {
    data: { user },
  } = await supabaseClient.auth.getUser();

  if (!user) {
    redirect("/");
  }

  let appointmentData: AppointmentType | null;
  let scheduleSlot: ScheduleSlotTableRow[] = [];
  const serverTime = moment.tz(TIME_ZONE).format(DATE_AND_TIME_FORMAT);
  try {
    const [appointment, scheduleSlotData] = await Promise.all([
      getAppointmentData(supabaseClient, {
        appointmentId,
      }),
      fetchScheduleSlot(supabaseClient),
    ]);
    appointmentData = appointment;
    scheduleSlot = scheduleSlotData;
  } catch (e) {
    if (isAppError(e)) {
      const pathname = `/admin/schedule/list/${appointmentId}`;
      await insertError(supabaseClient, {
        errorTableInsert: {
          error_message: e.message,
          error_url: pathname,
          error_function: "getAdminAppointmentData",
          error_user_email: user.email,
          error_user_id: user.id,
        },
      });
    }
    redirect("/error/500");
  }

  if (!appointmentData) notFound();

  const receiptPath = appointmentData.payment?.payment_receipt_path;
  const [receipt, client] = await Promise.all([
    receiptPath
      ? supabaseClient.storage.from("PAYMENT_RECEIPTS").createSignedUrl(receiptPath, 900)
      : undefined,
    supabaseClient
      .from("user_table")
      .select("user_first_name,user_last_name")
      .eq("user_id", appointmentData.appointment_user_id)
      .maybeSingle(),
  ]);
  const clientName = client.data
    ? [client.data.user_first_name, client.data.user_last_name].filter(Boolean).join(" ")
    : "Client unavailable";
  const backHref =
    typeof returnTo === "string" &&
    (returnTo.startsWith(appointmentListPath + "?") || returnTo === "/admin/schedule/calendar")
      ? returnTo
      : appointmentListPath;
  if (receipt?.error) console.error("Could not sign payment receipt", receipt.error.message);

  return (
    <AppointmentPage
      appointmentData={appointmentData}
      serverTime={serverTime}
      scheduleSlot={scheduleSlot}
      receiptUrl={receipt?.data?.signedUrl}
      clientName={clientName}
      backHref={backHref}
      initialTab={
        appointmentData.payment &&
        (tab === "payment" ||
          (tab !== "summary" && appointmentData.payment.payment_method === "manual_transfer"))
          ? "payment"
          : "summary"
      }
    />
  );
};

export default Page;
