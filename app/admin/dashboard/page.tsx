import { createSupabaseServerClient } from "@/utils/supabase/server";
import { fetchDashboardAppointmentCounts } from "../schedule/list/queries";
import AdminDashboardPage from "./components/AdminDashboardPage";

export default async function Page() {
  const client = await createSupabaseServerClient();
  const counts = await fetchDashboardAppointmentCounts(client);
  return <AdminDashboardPage counts={counts} />;
}
