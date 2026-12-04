"use client";

import AdminPageHeader from "@/app/admin/components/AdminPageHeader";
import Completion from "@/app/user/appointment/[appointmentId]/components/Completion";
import { statusToColor } from "@/utils/functions";
import { AppointmentType, ScheduleSlotTableRow } from "@/utils/types";
import { Anchor, Badge, Container, Group, Stack, Tabs, Text } from "@mantine/core";
import {
  IconArrowLeft,
  IconCircleCheck,
  IconCreditCard,
  IconListDetails,
} from "@tabler/icons-react";
import { TIME_ZONE } from "@/utils/constants";
import moment from "moment-timezone";
import Link from "next/link";
import Payment from "./Payment";
import Summary from "./Summary";

type Props = {
  appointmentData: AppointmentType;
  serverTime: string;
  scheduleSlot: ScheduleSlotTableRow[];
  receiptUrl?: string;
  clientName: string;
  backHref: string;
  initialTab: "summary" | "payment";
};

const AppointmentPage = ({
  appointmentData,
  serverTime,
  scheduleSlot,
  receiptUrl,
  clientName,
  backHref,
  initialTab,
}: Props) => {
  const schedule = moment.tz(appointmentData.appointment_schedule, TIME_ZONE);
  const payment = appointmentData.payment;
  return (
    <Container size="lg" p={0}>
      <Anchor component={Link} href={backHref} size="sm" c="dimmed">
        <Group gap={6} display="inline-flex" wrap="nowrap">
          <IconArrowLeft size={14} />
          {backHref === "/admin/schedule/calendar" ? "Back to calendar" : "Back to appointments"}
        </Group>
      </Anchor>
      <Stack gap="xs" my="md">
        <AdminPageHeader
          title={clientName}
          context={
            <Text size="sm" c="dimmed">
              {appointmentData.appointment_detail.appointment_detail_type}
            </Text>
          }
        />
        <Text>{schedule.format("dddd, MMM D, YYYY [at] h:mm A")} · Manila time</Text>
        <Group gap="xs">
          <Badge variant="light" color={statusToColor(appointmentData.appointment_status)}>
            Booking: {appointmentData.appointment_status}
          </Badge>
          <Badge variant="light" color={payment ? statusToColor(payment.payment_status) : "gray"}>
            Payment: {payment?.payment_status ?? "None"}
          </Badge>
        </Group>
      </Stack>

      <Tabs key={initialTab} defaultValue={initialTab} mt="lg" variant="outline">
        <Tabs.List>
          <Tabs.Tab value="summary" leftSection={<IconListDetails size={12} />}>
            Summary
          </Tabs.Tab>
          {appointmentData.payment ? (
            <Tabs.Tab value="payment" leftSection={<IconCreditCard size={12} />}>
              Payment
            </Tabs.Tab>
          ) : null}
          {appointmentData.appointment_completion ? (
            <Tabs.Tab value="completion" leftSection={<IconCircleCheck size={12} />}>
              Completion
            </Tabs.Tab>
          ) : null}
        </Tabs.List>

        <Tabs.Panel value="summary">
          <Summary
            appointmentData={appointmentData}
            serverTime={serverTime}
            scheduleSlot={scheduleSlot}
          />
        </Tabs.Panel>

        {appointmentData.payment ? (
          <Tabs.Panel value="payment">
            <Payment payment={appointmentData.payment} receiptUrl={receiptUrl} />
          </Tabs.Panel>
        ) : null}

        {appointmentData.appointment_completion ? (
          <Tabs.Panel value="completion">
            <Completion completionData={appointmentData.appointment_completion} />
          </Tabs.Panel>
        ) : null}
      </Tabs>
    </Container>
  );
};

export default AppointmentPage;
