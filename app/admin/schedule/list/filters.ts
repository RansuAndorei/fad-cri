import { APPOINTMENT_STATUS_OPTIONS, DATE_FORMAT } from "@/utils/constants";
import { AppointmentStatusEnum } from "@/utils/types";
import moment from "moment";

export const appointmentListPath = "/admin/schedule/list";
export const appointmentViews = [
  { value: "all", label: "All appointments" },
  { value: "today", label: "Today" },
  { value: "upcoming", label: "Upcoming" },
  { value: "review", label: "Needs payment review" },
] as const;

export type AppointmentView = (typeof appointmentViews)[number]["value"];
export type SearchParams = Record<string, string | string[] | undefined>;

export const appointmentSorts = [
  { value: "schedule-desc", label: "Appointment date, newest first" },
  { value: "schedule-asc", label: "Appointment date, soonest first" },
  { value: "created-desc", label: "Date booked, newest first" },
  { value: "created-asc", label: "Date booked, oldest first" },
] as const;

export function readAppointmentFilters(search: SearchParams) {
  const view = appointmentViews.find(({ value }) => value === search.view)?.value ?? "all";
  const date = (value: SearchParams[string]) =>
    typeof value === "string" && moment(value, DATE_FORMAT, true).isValid() ? value : "";
  const from = date(search.from);
  const to = date(search.to);
  const user =
    typeof search.user === "string" &&
    /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(search.user)
      ? search.user
      : "";
  const type = typeof search.type === "string" ? search.type : "";
  const status = (APPOINTMENT_STATUS_OPTIONS.find(({ value }) => value === search.status)?.value ??
    "") as AppointmentStatusEnum | "";
  const sort =
    appointmentSorts.find(({ value }) => value === search.sort)?.value ??
    (view === "all" ? "schedule-desc" : "schedule-asc");
  const requestedPage = typeof search.page === "string" ? Number(search.page) : 1;
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 100_000
      ? requestedPage
      : 1;
  return { view, from, to, user, type, status, sort, page };
}

export type AppointmentFilters = ReturnType<typeof readAppointmentFilters>;

export function appointmentListHref(filters: Partial<AppointmentFilters> = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value && !(key === "view" && value === "all") && !(key === "page" && value === 1)) {
      search.set(key, String(value));
    }
  }
  const query = search.toString();
  return query ? `${appointmentListPath}?${query}` : appointmentListPath;
}

export function appointmentDetailsHref(id: string, listHref: string, review = false) {
  const search = new URLSearchParams();
  if (review) search.set("tab", "payment");
  search.set("returnTo", listHref);
  return `${appointmentListPath}/${id}?${search}`;
}
