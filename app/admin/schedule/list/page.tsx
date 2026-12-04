import { fetchServiceTypeList } from "@/app/user/booking/actions";
import { ROW_PER_PAGE } from "@/utils/constants";
import { createSupabaseServerClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import { fetchUserList } from "./actions";
import AdminAppointmentList from "./AdminAppointmentList";
import { appointmentListHref, readAppointmentFilters, SearchParams } from "./filters";
import { fetchAdminAppointments } from "./queries";

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const filters = readAppointmentFilters(await searchParams);
  const client = await createSupabaseServerClient();
  const [{ records, count }, services, clients] = await Promise.all([
    fetchAdminAppointments(client, filters),
    fetchServiceTypeList(client),
    fetchUserList(client),
  ]);
  const totalPages = Math.max(1, Math.ceil(count / ROW_PER_PAGE));
  if (filters.page > totalPages) redirect(appointmentListHref({ ...filters, page: totalPages }));

  return (
    <AdminAppointmentList
      key={appointmentListHref(filters)}
      filters={filters}
      records={records}
      count={count}
      totalPages={totalPages}
      clients={clients}
      services={services.map(({ service_type_label }) => service_type_label)}
    />
  );
}
