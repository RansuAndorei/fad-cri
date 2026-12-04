"use client";

import Reminders from "@/app/user/booking/components/Reminders";
import { TIME_ZONE } from "@/utils/constants";
import { statusToColor } from "@/utils/functions";
import { AppointmentType, ScheduleSlotTableRow } from "@/utils/types";
import { Badge, Button, Container, Group, Paper, Stack, Tabs, Text, Title } from "@mantine/core";
import {
  IconBell,
  IconCalendarCheck,
  IconCircleCheck,
  IconCreditCard,
  IconListDetails,
} from "@tabler/icons-react";
import moment from "moment-timezone";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import Completion from "./Completion";
import Payment, { CheckoutReturn, useAppointmentPayment } from "./Payment";
import Summary from "./Summary";

type Props = {
  appointmentData: AppointmentType;
  serverTime: string;
  reminderList: string[];
  scheduleSlot: ScheduleSlotTableRow[];
  specificAddress: string;
  pinLocation: string;
  bookingFee: number;
  manualPaymentMode: boolean;
  transferQr?: string;
  checkoutReturn?: CheckoutReturn;
};

const AppointmentPage = ({
  appointmentData,
  serverTime,
  reminderList,
  scheduleSlot,
  specificAddress,
  pinLocation,
  bookingFee,
  manualPaymentMode,
  transferQr,
  checkoutReturn,
}: Props) => {
  const router = useRouter();
  const controller = useAppointmentPayment(appointmentData, serverTime, checkoutReturn);
  const {
    payment,
    paid,
    processing,
    pendingManual,
    receiptSubmitted,
    canPay,
    canResume,
    isLoading,
    handlePay,
  } = controller;
  const [tab, setTab] = useState<string | null>(
    checkoutReturn || pendingManual ? "payment" : "summary",
  );
  const receiptInput = useRef<HTMLButtonElement>(null);
  const paymentTab = useRef<HTMLButtonElement>(null);
  const schedule = moment.tz(appointmentData.appointment_schedule, TIME_ZONE);
  const paymentStatus = payment?.payment_review_reason
    ? "Payment received · needs review"
    : processing
      ? "Confirming payment"
      : pendingManual && receiptSubmitted
        ? "Receipt awaiting verification"
        : paid
          ? "Payment confirmed"
          : payment?.payment_status === "FAILED"
            ? "Payment could not be verified"
            : payment?.payment_status === "CANCELLED"
              ? "Payment cancelled"
              : canPay || pendingManual
                ? "Booking fee due"
                : null;
  const nextAction = processing
    ? "Check payment status"
    : pendingManual && !receiptSubmitted
      ? "Upload receipt"
      : canPay && canResume && !manualPaymentMode
        ? "Resume checkout"
        : canPay
          ? "Go to payment"
          : null;

  const handleNextAction = () => {
    if (processing) {
      router.refresh();
      return;
    }
    if (canResume && !manualPaymentMode) {
      void handlePay();
      return;
    }
    setTab("payment");
    window.requestAnimationFrame(() => {
      if (pendingManual) receiptInput.current?.focus();
      else paymentTab.current?.focus();
    });
  };

  return (
    <Container size="md" py="xl">
      <Paper withBorder radius="lg" p={{ base: "md", sm: "xl" }}>
        <Stack gap="sm">
          <Group justify="space-between" gap="xs">
            <Group gap="xs" wrap="nowrap">
              <IconCalendarCheck size={22} aria-hidden />
              <Title order={2}>{appointmentData.appointment_detail.appointment_detail_type}</Title>
            </Group>
            <Badge color={statusToColor(appointmentData.appointment_status)}>
              {appointmentData.appointment_status}
            </Badge>
          </Group>
          <Text fw={600}>
            {schedule.format("ddd, MMM D, YYYY")} · {schedule.format("h:mm A")} Manila time
          </Text>
          {paymentStatus && (
            <Text c="dimmed" aria-live="polite">
              {paymentStatus}
            </Text>
          )}
          {nextAction && (
            <Button loading={isLoading} onClick={handleNextAction} style={{ alignSelf: "start" }}>
              {nextAction}
            </Button>
          )}
        </Stack>
      </Paper>
      <Tabs value={tab} onChange={setTab} mt="lg" variant="outline">
        <Tabs.List>
          <Tabs.Tab value="summary" leftSection={<IconListDetails size={12} />}>
            Summary
          </Tabs.Tab>
          <Tabs.Tab value="reminders" leftSection={<IconBell size={12} />}>
            Reminders
          </Tabs.Tab>
          <Tabs.Tab ref={paymentTab} value="payment" leftSection={<IconCreditCard size={12} />}>
            Payment
          </Tabs.Tab>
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
            specificAddress={specificAddress}
            pinLocation={pinLocation}
          />
        </Tabs.Panel>
        <Tabs.Panel value="reminders">
          <Reminders reminderList={reminderList} isWithTopBorder={false} />
        </Tabs.Panel>

        <Tabs.Panel value="payment">
          <Payment
            appointment={appointmentData}
            bookingFee={bookingFee}
            manualPaymentMode={manualPaymentMode}
            transferQr={transferQr}
            checkoutReturn={checkoutReturn}
            controller={controller}
            receiptInputRef={receiptInput}
          />
        </Tabs.Panel>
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
