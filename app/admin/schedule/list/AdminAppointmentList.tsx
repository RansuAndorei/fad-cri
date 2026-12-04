"use client";

import AdminPageHeader from "@/app/admin/components/AdminPageHeader";
import { APPOINTMENT_STATUS_OPTIONS, TIME_ZONE } from "@/utils/constants";
import { formatPeso, statusToColor } from "@/utils/functions";
import { SelectDataType } from "@/utils/types";
import {
  Badge,
  Button,
  Group,
  Pagination,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { DataTable } from "mantine-datatable";
import moment from "moment-timezone";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState, useTransition } from "react";
import {
  AppointmentFilters,
  appointmentDetailsHref,
  appointmentListHref,
  appointmentSorts,
  appointmentViews,
  readAppointmentFilters,
} from "./filters";
import type { AdminAppointment } from "./queries";

const dateTime = "ddd, MMM D, YYYY · h:mm A";

function clientName({ appointment_user }: AdminAppointment) {
  return appointment_user
    ? [appointment_user.user_first_name, appointment_user.user_last_name].filter(Boolean).join(" ")
    : "Client unavailable";
}

function PaymentBadge({ status }: { status?: string }) {
  if (!status)
    return (
      <Text size="sm" c="dimmed">
        No payment
      </Text>
    );
  return (
    <Badge variant="light" color={statusToColor(status)}>
      {status}
    </Badge>
  );
}

export default function AdminAppointmentList({
  filters,
  records,
  count,
  totalPages,
  clients,
  services,
}: {
  filters: AppointmentFilters;
  records: AdminAppointment[];
  count: number;
  totalPages: number;
  clients: SelectDataType[];
  services: string[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [from, setFrom] = useState(filters.from);
  const [to, setTo] = useState(filters.to);
  const [client, setClient] = useState<string | null>(filters.user || null);
  const [service, setService] = useState<string | null>(filters.type || null);
  const [status, setStatus] = useState<string | null>(filters.status || null);
  const [sort, setSort] = useState<string | null>(filters.sort);
  const review = filters.view === "review";
  const invalidDates = Boolean(from && to && from > to);
  const listHref = appointmentListHref(filters);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (invalidDates) return;
    const nextFilters = readAppointmentFilters({
      view: filters.view,
      from,
      to,
      user: client ?? "",
      type: service ?? "",
      status: status ?? "",
      sort: sort ?? "",
    });
    startTransition(() => router.push(appointmentListHref(nextFilters), { scroll: false }));
  }

  const rowAction = (record: AdminAppointment) => (
    <Button
      size="xs"
      variant="light"
      component={Link}
      href={appointmentDetailsHref(record.appointment_id, listHref, review)}
    >
      {review ? "Review transfer" : "View appointment"}
    </Button>
  );

  return (
    <Stack gap="md">
      <AdminPageHeader
        title={review ? "Bank transfers awaiting verification" : "Appointments"}
        actions={
          <Button component={Link} href="/admin/schedule/calendar" variant="light">
            Open calendar
          </Button>
        }
      />
      <Group gap="xs" component="nav" aria-label="Appointment views">
        {appointmentViews.map(({ value, label }) => (
          <Button
            key={value}
            component={Link}
            href={appointmentListHref({ view: value })}
            variant={filters.view === value ? "filled" : "default"}
            aria-current={filters.view === value ? "page" : undefined}
            size="sm"
          >
            {label}
          </Button>
        ))}
      </Group>
      <Paper withBorder p="md" radius="md" component="form" onSubmit={applyFilters}>
        <Stack gap="sm">
          <SimpleGrid cols={{ base: 1, xs: 2, lg: 3 }} spacing="sm">
            <Select
              label="Client"
              placeholder="All clients"
              data={clients}
              value={client}
              onChange={setClient}
              searchable
              clearable
            />
            <Select
              label="Service"
              placeholder="All services"
              data={[...new Set([...services, filters.type].filter(Boolean))]}
              value={service}
              onChange={setService}
              searchable
              clearable
            />
            <Select
              label="Booking status"
              placeholder="All statuses"
              data={APPOINTMENT_STATUS_OPTIONS}
              value={status}
              onChange={setStatus}
              clearable
            />
            <TextInput
              label="Scheduled from"
              type="date"
              value={from}
              onChange={(event) => setFrom(event.currentTarget.value)}
            />
            <TextInput
              label="Scheduled through"
              type="date"
              value={to}
              onChange={(event) => setTo(event.currentTarget.value)}
              error={invalidDates && "Choose a date on or after the start date."}
            />
            <Select
              label="Sort by"
              data={[...appointmentSorts]}
              value={sort}
              onChange={setSort}
              allowDeselect={false}
            />
          </SimpleGrid>
          <Group gap="xs">
            <Button type="submit" loading={pending} disabled={invalidDates}>
              Apply filters
            </Button>
            <Button
              component={Link}
              href={appointmentListHref({ view: filters.view })}
              variant="subtle"
            >
              Clear filters
            </Button>
            <Button
              variant="subtle"
              onClick={() => startTransition(() => router.refresh())}
              disabled={pending}
            >
              Refresh
            </Button>
          </Group>
        </Stack>
      </Paper>
      <Text size="sm" c="dimmed" role="status">
        {count}{" "}
        {review
          ? count === 1
            ? "transfer"
            : "transfers"
          : count === 1
            ? "appointment"
            : "appointments"}{" "}
        · Manila time
      </Text>
      {records.length === 0 ? (
        <Paper withBorder p="xl" radius="md">
          <Text>
            {review
              ? "No submitted transfers match these filters."
              : "No appointments match these filters."}
          </Text>
        </Paper>
      ) : (
        <>
          <Stack hiddenFrom="lg" gap="sm">
            {records.map((row) => {
              const payment = row.payments[0];
              return (
                <Paper key={row.appointment_id} withBorder p="md" radius="md">
                  <Stack gap="xs" align="start">
                    <Text fw={700}>{clientName(row)}</Text>
                    <Text size="sm">
                      {row.appointment_detail?.appointment_detail_type} ·{" "}
                      {moment.tz(row.appointment_schedule, TIME_ZONE).format(dateTime)}
                    </Text>
                    <Group gap="xs">
                      <Badge color={statusToColor(row.appointment_status)} variant="light">
                        {row.appointment_status}
                      </Badge>
                      <Group gap={4}>
                        <Text size="xs">Payment</Text>
                        <PaymentBadge
                          status={row.paid[0]?.payment_status ?? payment?.payment_status}
                        />
                      </Group>
                    </Group>
                    {review && payment && (
                      <Text size="sm">
                        {formatPeso(payment.payment_amount / 100)} · Submitted{" "}
                        {moment.tz(payment.payment_date_updated, TIME_ZONE).format(dateTime)}
                      </Text>
                    )}
                    {rowAction(row)}
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
          <Paper visibleFrom="lg" radius="md">
            <DataTable<AdminAppointment>
              withTableBorder
              borderRadius="md"
              highlightOnHover
              records={records}
              idAccessor="appointment_id"
              columns={[
                { accessor: "client", title: "Client", render: clientName },
                {
                  accessor: "service",
                  title: "Service",
                  render: (row) => row.appointment_detail?.appointment_detail_type,
                },
                {
                  accessor: "appointment_schedule",
                  title: "Scheduled",
                  render: (row) => moment.tz(row.appointment_schedule, TIME_ZONE).format(dateTime),
                },
                {
                  accessor: "appointment_status",
                  title: "Booking",
                  render: (row) => (
                    <Badge color={statusToColor(row.appointment_status)} variant="light">
                      {row.appointment_status}
                    </Badge>
                  ),
                },
                {
                  accessor: "payment",
                  title: "Payment",
                  render: (row) => (
                    <PaymentBadge
                      status={row.paid[0]?.payment_status ?? row.payments[0]?.payment_status}
                    />
                  ),
                },
                ...(review
                  ? [
                      {
                        accessor: "submission",
                        title: "Transfer submitted",
                        render: (row: AdminAppointment) => {
                          const payment = row.payments[0];
                          return (
                            payment && (
                              <Stack gap={0}>
                                <Text size="sm" fw={700}>
                                  {formatPeso(payment.payment_amount / 100)}
                                </Text>
                                <Text size="xs" c="dimmed">
                                  {moment
                                    .tz(payment.payment_date_updated, TIME_ZONE)
                                    .format(dateTime)}
                                </Text>
                              </Stack>
                            )
                          );
                        },
                      },
                    ]
                  : []),
                { accessor: "action", title: "", render: rowAction },
              ]}
            />
          </Paper>
        </>
      )}
      {totalPages > 1 && (
        <Pagination
          total={totalPages}
          value={filters.page}
          onChange={(page) =>
            startTransition(() =>
              router.push(appointmentListHref({ ...filters, page }), { scroll: false }),
            )
          }
          disabled={pending}
          size="sm"
          siblings={0}
        />
      )}
    </Stack>
  );
}
