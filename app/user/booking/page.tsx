import { insertError } from "@/app/actions";
import { DATE_AND_TIME_FORMAT, TIME_ZONE } from "@/utils/constants";
import { isAppError } from "@/utils/functions";
import { isManualPaymentMode } from "@/utils/paymentMode";
import { createSupabaseServerClient } from "@/utils/supabase/server";
import {
  ReminderTableRow,
  ScheduleSlotTableRow,
  SelectDataType,
  ServiceTypeTableRow,
} from "@/utils/types";
import moment from "moment-timezone";
import { redirect } from "next/navigation";
import { after } from "next/server";
import {
  fetchReminders,
  fetchScheduleSlot,
  fetchServiceTypeList,
  getMaxScheduleDate,
} from "./actions";
import BookingPage from "./components/BookingPage";

const Page = async ({ searchParams }: PageProps<"/user/booking">) => {
  const { service } = await searchParams;
  const serviceId = typeof service === "string" ? service : undefined;
  const supabaseClient = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabaseClient.auth.getUser();

  if (!user) {
    redirect("/");
  }

  let serviceTypeOptions: (SelectDataType & { disabled: boolean })[] = [];
  let initialService: string | undefined;
  let scheduleSlot: ScheduleSlotTableRow[] = [];
  let maxDateNumberOfMonths: number = 5;
  let maxScheduleDate: string = "";
  let reminderList: ReminderTableRow[] = [];
  const serverTime = moment.tz(TIME_ZONE).format(DATE_AND_TIME_FORMAT);
  try {
    let serviceTypeData: ServiceTypeTableRow[];
    [serviceTypeData, scheduleSlot, maxDateNumberOfMonths, reminderList] = await Promise.all([
      fetchServiceTypeList(supabaseClient),
      fetchScheduleSlot(supabaseClient),
      getMaxScheduleDate(supabaseClient),
      fetchReminders(supabaseClient),
    ]);
    initialService = serviceTypeData.find(
      (item) => item.service_type_id === serviceId && item.service_type_is_active,
    )?.service_type_label;
    serviceTypeOptions = serviceTypeData.map((serviceType) => ({
      label: serviceType.service_type_label,
      value: serviceType.service_type_label,
      disabled: !serviceType.service_type_is_active,
    }));
    maxScheduleDate = moment.tz(TIME_ZONE).add(maxDateNumberOfMonths, "months").format();
  } catch (e) {
    console.error("fetchBookingInitialData failed", e);
    if (isAppError(e)) {
      after(async () => {
        try {
          await insertError(supabaseClient, {
            errorTableInsert: {
              error_message: e.message,
              error_url: "/user/booking",
              error_function: "fetchBookingInitialData",
              error_user_email: user.email,
              error_user_id: user.id,
            },
            signal: AbortSignal.timeout(2_000),
          });
        } catch (logError) {
          console.error("Failed to record the booking data error", logError);
        }
      });
    }
    redirect("/error/500");
  }

  return (
    <BookingPage
      initialService={initialService}
      serviceTypeOptions={serviceTypeOptions}
      scheduleSlot={scheduleSlot}
      maxScheduleDate={maxScheduleDate}
      reminderList={reminderList.map((reminder) => reminder.reminder_value)}
      serverTime={serverTime}
      manualPaymentMode={isManualPaymentMode()}
    />
  );
};

export default Page;
