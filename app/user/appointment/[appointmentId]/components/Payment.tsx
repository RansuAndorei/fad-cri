"use client";

import PaymentBreakdown from "@/app/user/booking/components/PaymentBreakdown";
import { getPaymentMethodLabel, PAYMONGO_PAYMENT_METHOD } from "@/utils/constants";
import { statusToColor } from "@/utils/functions";
import { getBookingAmount } from "@/utils/paymentQuote";
import { AppointmentType, PaymentMethodType } from "@/utils/types";
import {
  Alert,
  Badge,
  Button,
  Group,
  Modal,
  Paper,
  Radio,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { useRouter } from "next/navigation";
import { Ref, useEffect, useState } from "react";
import ManualTransfer from "./ManualTransfer";

export type CheckoutReturn = "success" | "cancelled";

function getPaymentState(
  appointment: AppointmentType,
  serverTime: string,
  checkoutReturn?: CheckoutReturn,
) {
  const payment = appointment.payment;
  const isManual = payment?.payment_method === "manual_transfer";
  const paid = payment?.payment_status === "PAID";
  const processing =
    !isManual &&
    appointment.appointment_status === "PENDING" &&
    checkoutReturn === "success" &&
    !paid;
  const holdIsActive =
    !!appointment.appointment_hold_until &&
    Date.parse(appointment.appointment_hold_until) >
      Date.parse(`${serverTime.replace(" ", "T")}+08:00`);
  const canManage = appointment.appointment_status === "PENDING" && !paid && !processing;
  const pendingManual = isManual && payment?.payment_status === "PENDING" && canManage;
  const receiptSubmitted = !!(payment?.payment_receipt_path || payment?.payment_external_id);
  const canPay = canManage && !pendingManual;
  const canResume = canPay && holdIsActive && !!payment?.payment_checkout_url;
  return {
    payment,
    isManual,
    paid,
    processing,
    holdIsActive,
    canManage,
    pendingManual,
    receiptSubmitted,
    canPay,
    canResume,
  };
}

type Props = {
  appointment: AppointmentType;
  bookingFee: number;
  manualPaymentMode: boolean;
  transferQr?: string;
  checkoutReturn?: CheckoutReturn;
  controller: ReturnType<typeof useAppointmentPayment>;
  receiptInputRef: Ref<HTMLButtonElement>;
};

export function useAppointmentPayment(
  appointment: AppointmentType,
  serverTime: string,
  checkoutReturn?: CheckoutReturn,
) {
  const router = useRouter();
  const [method, setMethod] = useState<PaymentMethodType>("qrph");
  const [opened, { open, close }] = useDisclosure(false);
  const [isLoading, setIsLoading] = useState(false);
  const state = getPaymentState(appointment, serverTime, checkoutReturn);
  const { isManual, processing, canManage, canPay } = state;

  useEffect(() => {
    if (!processing) return;
    const interval = window.setInterval(() => router.refresh(), 4_000);
    const timeout = window.setTimeout(() => window.clearInterval(interval), 60_000);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
    };
  }, [processing, router]);

  const handlePay = async () => {
    if (isLoading || !canPay) return;
    setIsLoading(true);
    try {
      const response = await fetch("/api/payments/retry-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method, appointmentId: appointment.appointment_id }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || typeof data?.checkout_url !== "string") {
        notifications.show({
          message: data?.error ?? "Could not open checkout. Try again.",
          color: "red",
        });
        return;
      }
      window.location.assign(data.checkout_url);
    } catch {
      notifications.show({ message: "Could not reach checkout. Try again.", color: "red" });
    } finally {
      setIsLoading(false);
    }
  };

  const cancelCheckout = async () => {
    if (isLoading || !canManage) return;
    setIsLoading(true);
    try {
      const response = await fetch("/api/payments/cancel-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appointmentId: appointment.appointment_id }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        notifications.show({
          message: data?.error ?? "Could not cancel checkout. Try again.",
          color: "red",
        });
        return;
      }
      notifications.show({
        message: `${isManual ? "Transfer" : "Checkout"} cancelled. Your selected time was released.`,
      });
      router.refresh();
    } catch {
      notifications.show({ message: "Could not reach checkout. Try again.", color: "red" });
    } finally {
      setIsLoading(false);
    }
  };

  return { ...state, method, setMethod, opened, open, close, isLoading, handlePay, cancelCheckout };
}

export default function Payment({
  appointment,
  bookingFee,
  manualPaymentMode,
  transferQr,
  checkoutReturn,
  controller,
  receiptInputRef,
}: Props) {
  const {
    payment,
    isManual,
    paid,
    processing,
    holdIsActive,
    pendingManual,
    canPay,
    canResume,
    method,
    setMethod,
    opened,
    open,
    close,
    isLoading,
    handlePay,
    cancelCheckout,
  } = controller;

  return (
    <Paper p={{ base: "sm", xs: "xl" }} shadow="xl" withBorder style={{ borderTop: 0 }}>
      <Stack gap="md">
        <Title c="dimmed" order={3}>
          Payment
        </Title>
        {payment?.payment_review_reason && (
          <Alert color="orange" title="Payment received. Booking needs review.">
            Your payment was recorded, but the appointment time could not be confirmed. Contact Fad
            Cri for help.
          </Alert>
        )}
        {paid && !payment?.payment_review_reason && (
          <Alert color="green" title="Payment confirmed">
            Your booking fee has been received.
          </Alert>
        )}
        {processing && (
          <Alert color="blue" title="Confirming payment">
            We’re waiting for PayMongo to verify your payment.
          </Alert>
        )}
        {canPay && !manualPaymentMode && checkoutReturn === "cancelled" && holdIsActive && (
          <Alert title="You returned from checkout">
            You can continue your checkout while the hold is active.
          </Alert>
        )}
        {payment && (
          <>
            <Group justify="space-between">
              <Text fw={500}>Payment Method</Text>
              <Text>{getPaymentMethodLabel(payment.payment_method)}</Text>
            </Group>
            {!pendingManual && (
              <PaymentBreakdown
                amount={payment.payment_amount}
                awaitingPayMongoFee={!paid && payment.payment_expected_net_amount != null}
              />
            )}
            <Group justify="space-between">
              <Text fw={500}>Status</Text>
              <Badge color={statusToColor(payment.payment_status)}>{payment.payment_status}</Badge>
            </Group>
          </>
        )}
        {pendingManual && payment && (
          <ManualTransfer
            key={payment.payment_id}
            payment={payment}
            holdUntil={appointment.appointment_hold_until}
            qr={transferQr}
            cancelTransfer={cancelCheckout}
            cancelling={isLoading}
            receiptInputRef={receiptInputRef}
          />
        )}
        {isManual && payment?.payment_status === "FAILED" && (
          <Alert color="orange" title="Transfer could not be verified">
            Contact Fad Cri if your bank shows a completed transfer.
          </Alert>
        )}
        {canPay && (
          <Group>
            {manualPaymentMode ? (
              <Button loading={isLoading} onClick={handlePay}>
                Continue to bank transfer
              </Button>
            ) : canResume ? (
              <Button disabled={isLoading} onClick={handlePay}>
                Resume checkout
              </Button>
            ) : (
              <Button disabled={isLoading} onClick={open}>
                {payment ? "Retry payment" : "Pay booking fee"}
              </Button>
            )}
            {payment?.payment_checkout_url && payment.payment_status !== "CANCELLED" && (
              <Button variant="default" disabled={isLoading} onClick={cancelCheckout}>
                Cancel checkout
              </Button>
            )}
          </Group>
        )}
      </Stack>
      <Modal opened={opened} onClose={close} title="Pay booking fee" centered>
        <Stack>
          <Radio.Group
            label="Payment method"
            value={method}
            onChange={(value) => setMethod(value as PaymentMethodType)}
          >
            <Stack mt="xs">
              {PAYMONGO_PAYMENT_METHOD.map(({ label, value }) => (
                <Radio key={value} value={value} label={label} />
              ))}
            </Stack>
          </Radio.Group>
          <PaymentBreakdown amount={getBookingAmount(bookingFee)} awaitingPayMongoFee />
          <Button loading={isLoading} onClick={handlePay}>
            Open checkout
          </Button>
        </Stack>
      </Modal>
    </Paper>
  );
}
