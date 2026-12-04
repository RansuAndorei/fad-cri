import { insertError } from "@/app/actions";
import { ROW_PER_PAGE } from "@/utils/constants";
import { isAppError } from "@/utils/functions";
import { createSupabaseServerClient } from "@/utils/supabase/server";
import { AppointmentTableType } from "@/utils/types";
import { redirect } from "next/navigation";
import { fetchServiceTypeList } from "../booking/actions";
import { fetchAppointmentList, fetchNextAppointment } from "./actions";
import AppointmentListPage from "./components/AppointmentListPage";

const Page = async ({ searchParams }: PageProps<"/user/appointment">) => {
  const pastOnly = (await searchParams).view === "past";
  const supabaseClient = await createSupabaseServerClient();

  const {
    data: { user },
  } = await supabaseClient.auth.getUser();

  if (!user) {
    redirect("/");
  }

  let initialAppointmentList: AppointmentTableType[] = [];
  let initialAppointmentListCount = 0;
  let nextAppointment: AppointmentTableType | null = null;
  let serviceTypeOptions: string[] = [];

  try {
    const [{ data: appointmentListData, count: appointmentListCount }, serviceTypeData, upcoming] =
      await Promise.all([
        fetchAppointmentList(supabaseClient, {
          page: 1,
          limit: ROW_PER_PAGE,
          sortStatus: {
            columnAccessor: "appointment_schedule",
            direction: "desc",
          },
          userId: user.id,
          type: null,
          status: null,
          user: null,
          pastOnly,
        }),
        fetchServiceTypeList(supabaseClient),
        pastOnly
          ? null
          : fetchNextAppointment(supabaseClient, user.id).catch((error) => {
              console.error("Could not load next appointment", error);
              return null;
            }),
      ]);

    nextAppointment = upcoming;
    initialAppointmentList = appointmentListData ?? [];
    initialAppointmentListCount = appointmentListCount ?? 0;
    serviceTypeOptions = serviceTypeData.map((value) => value.service_type_label);
  } catch (e) {
    if (isAppError(e)) {
      const pathname = `/user/appointment`;
      await insertError(supabaseClient, {
        errorTableInsert: {
          error_message: e.message,
          error_url: pathname,
          error_function: "getAppointmentData",
          error_user_email: user.email,
          error_user_id: user.id,
        },
      });
    }
    redirect("/error/500");
  }

  return (
    <AppointmentListPage
      key={pastOnly ? "past" : "all"}
      pastOnly={pastOnly}
      nextAppointment={nextAppointment}
      initialAppointmentList={initialAppointmentList}
      initialAppointmentListCount={initialAppointmentListCount}
      serviceTypeOptions={serviceTypeOptions}
    />
  );
};
export default Page;
