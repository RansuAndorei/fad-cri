"use client";

import AdminPageHeader from "@/app/admin/components/AdminPageHeader";
import { appointmentListHref } from "@/app/admin/schedule/list/filters";
import type { fetchDashboardAppointmentCounts } from "@/app/admin/schedule/list/queries";
import { DATE_FORMAT, TIME_ZONE } from "@/utils/constants";
import {
  Anchor,
  Button,
  Group,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { DatePickerInput } from "@mantine/dates";
import {
  IconArrowUpRight,
  IconCalendarEvent,
  IconCalendarTime,
  IconReceipt,
} from "@tabler/icons-react";
import moment from "moment-timezone";
import Link from "next/link";
import { useState } from "react";
import Overview from "./OverviewTab/Overview";
import classes from "../../admin.module.css";

const DATE_RANGES = [
  { value: "ytd", label: "Year to date" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "365", label: "Last 365 days" },
  { value: "custom", label: "Custom range" },
];

export default function AdminDashboardPage({
  counts,
}: {
  counts: Awaited<ReturnType<typeof fetchDashboardAppointmentCounts>>;
}) {
  const now = moment.tz(counts.asOf, TIME_ZONE);
  const today = now.format(DATE_FORMAT);
  const yearStart = now.clone().startOf("year").format(DATE_FORMAT);
  const [range, setRange] = useState("ytd");
  const [start, setStart] = useState(yearStart);
  const [end, setEnd] = useState(today);

  const cards = [
    { view: "today", title: "Today’s appointments", icon: IconCalendarEvent },
    { view: "upcoming", title: "Upcoming appointments", icon: IconCalendarTime },
    { view: "review", title: "Transfers awaiting review", icon: IconReceipt },
  ] as const;

  function changeRange(value: string | null) {
    if (!value) return;
    setRange(value);
    if (value === "custom") return;
    setStart(
      value === "ytd"
        ? yearStart
        : now
            .clone()
            .subtract(Number(value) - 1, "days")
            .format(DATE_FORMAT),
    );
    setEnd(today);
  }

  return (
    <Stack gap="lg">
      <AdminPageHeader
        title="Dashboard"
        context={
          <Text size="sm" c="dimmed">
            {now.format("dddd, MMMM D, YYYY")} · Manila time
          </Text>
        }
        actions={
          <Button component={Link} href="/admin/schedule/calendar" variant="light">
            Open calendar
          </Button>
        }
      />
      <SimpleGrid cols={{ base: 1, sm: 3 }}>
        {cards.map(({ view, title, icon: Icon }) => (
          <Paper key={view} p="md" withBorder radius="md" className={classes.shortcut}>
            <Anchor
              component={Link}
              href={appointmentListHref({ view })}
              c="inherit"
              underline="never"
            >
              <Stack gap="xs">
                <Group justify="space-between">
                  <Icon size={20} stroke={1.6} aria-hidden />
                  <IconArrowUpRight size={16} stroke={1.6} aria-hidden />
                </Group>
                <Text fw={600} size="sm">
                  {title}
                </Text>
                <Text fw={700} size={counts[view] === null ? "sm" : "xl"}>
                  {counts[view] ?? "Count unavailable"}
                </Text>
              </Stack>
            </Anchor>
          </Paper>
        ))}
      </SimpleGrid>
      <Stack gap="md">
        <Group justify="space-between" gap="sm" align="flex-end">
          <Title order={2} size="h3">
            Appointment reports
          </Title>
          <Group align="flex-start" gap="xs">
            <Select
              label="Report period"
              data={DATE_RANGES}
              value={range}
              onChange={changeRange}
              allowDeselect={false}
            />
            {range === "custom" && (
              <>
                <DatePickerInput
                  label="Start date"
                  value={start}
                  onChange={(value) => value && setStart(value)}
                  maxDate={end}
                  valueFormat="MMM D, YYYY"
                />
                <DatePickerInput
                  label="End date"
                  value={end}
                  onChange={(value) => value && setEnd(value)}
                  minDate={start}
                  maxDate={today}
                  valueFormat="MMM D, YYYY"
                />
              </>
            )}
          </Group>
        </Group>
        <Overview startDateFilter={start} endDateFilter={end} />
      </Stack>
    </Stack>
  );
}
