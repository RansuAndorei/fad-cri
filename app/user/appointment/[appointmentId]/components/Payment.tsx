"use client";

import { insertError } from "@/app/actions";
import { getBookingFee } from "@/app/user/booking/actions";
import { useUserData } from "@/stores/useUserStore";
import {
  PAYMONGO_PAYMENT_FEE,
  PAYMONGO_PAYMENT_METHOD,
  PAYMONGO_PAYMENT_METHOD_LABEL,
} from "@/utils/constants";
import { formatDecimal, isAppError, statusToColor } from "@/utils/functions";
import { supabaseClient } from "@/utils/supabase/client";
import { PaymentMethodType, PaymentTableRow } from "@/utils/types";
import {
  Alert,
  Badge,
  Button,
  Flex,
  Group,
  Loader,
  Modal,
  Paper,
  Radio,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconInfoCircle, IconX } from "@tabler/icons-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type Props = {
  appointmentId: string;
  payment: PaymentTableRow | null;
};

const Payment = ({ appointmentId, payment }: Props) => {
  const userData = useUserData();
  const pathname = usePathname();

  const [method, setMethod] = useState<PaymentMethodType>("qrph");
  const [bookingFee, setBookingFee] = useState(0);
  const [opened, { open, close }] = useDisclosure(false);
  const [isFetchingFee, setIsFetchingFee] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    (async () => {
      if (!userData) return;
      try {
        setIsFetchingFee(true);
        const data = await getBookingFee(supabaseClient);
        setBookingFee(data);
      } catch (e) {
        notifications.show({
          message: "Something went wrong. Please try again later.",
          color: "red",
        });
        if (isAppError(e)) {
          await insertError(supabaseClient, {
            errorTableInsert: {
              error_message: e.message,
              error_url: pathname,
              error_function: "getBookingFee",
              error_user_email: userData.email,
              error_user_id: userData.id,
            },
          });
        }
      } finally {
        setIsFetchingFee(false);
      }
    })();
  }, [userData]);

  const paymentStatusAlert = (paymentStatus?: string) => {
    switch (paymentStatus) {
      case "PENDING":
        return (
          <Alert
            icon={<IconInfoCircle size={16} />}
            title="Payment Pending"
            color="blue"
            radius="md"
          >
            Your appointment is not final until payment is completed.
          </Alert>
        );
      case "FAILED":
        return (
          <Alert icon={<IconX size={16} />} title="Payment Failed" color="red" radius="md">
            Your payment could not be processed. Please try again.
          </Alert>
        );
      case "PAID":
        return (
          <Alert
            icon={<IconCheck size={16} />}
            title="Payment Successful"
            color="green"
            radius="md"
          >
            Your appointment has been confirmed!
          </Alert>
        );
      default:
        return null;
    }
  };

  const round2 = (x: number) => Math.round(x * 100) / 100;

  const getGrossAmount = (net: number, rate: number) => {
    const base = net / (1 - rate);

    for (let i = -2; i <= 2; i++) {
      const gross = round2(base + i * 0.01);
      const fee = round2(gross * rate);
      const computedNet = round2(gross - fee);

      if (computedNet === net) return gross;
    }

    return round2(base);
  };

  const handlePay = async () => {
    if (isLoading || isFetchingFee || !userData) return;

    setIsLoading(true);

    try {
      const rate = PAYMONGO_PAYMENT_FEE[method];

      const gross = getGrossAmount(bookingFee, rate);

      const res = await fetch("/api/payments/retry-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Math.round(gross * 100), // cents
          method,
          appointmentId,
          userId: userData.id,
          userEmail: userData.email,
        }),
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Request failed with status ${res.status}: ${errorText}`);
      }

      const data = await res.json();

      if (data.checkout_url) {
        window.location.href = data.checkout_url;
      }
    } catch (e) {
      notifications.show({
        message: "Something went wrong. Please try again later.",
        color: "red",
      });

      if (isAppError(e)) {
        await insertError(supabaseClient, {
          errorTableInsert: {
            error_message: e.message,
            error_url: pathname,
            error_function: "handlePay",
            error_user_email: userData.email,
            error_user_id: userData.id,
          },
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const renderPaymentModal = () => (
    <Modal
      opened={opened}
      onClose={close}
      title="Retry Payment"
      centered
      withCloseButton={false}
      closeOnClickOutside={false}
    >
      <form>
        <Stack p="xs">
          <Title order={5}>Choose Payment Method</Title>
          <Radio.Group value={method} onChange={(val) => setMethod(val as PaymentMethodType)}>
            <Stack>
              {PAYMONGO_PAYMENT_METHOD.map(({ label, value }) => (
                <Radio key={value} value={value} label={label} />
              ))}
            </Stack>
          </Radio.Group>

          <Stack mt="lg" gap="xs">
            {(() => {
              const rate = PAYMONGO_PAYMENT_FEE[method];

              const net = bookingFee;

              const baseGross = net / (1 - rate);

              const round2 = (x: number) => Math.round(x * 100) / 100;

              let gross = round2(baseGross);

              const fee = round2(gross * rate);
              const computedNet = round2(gross - fee);

              if (computedNet !== net) {
                gross = round2(gross + (net - computedNet));
              }

              const transferFee = round2(gross * rate);
              const totalAmount = gross;

              return (
                <>
                  <Group justify="space-between">
                    <Text size="sm" fw={500}>
                      Booking Fee
                    </Text>
                    <Text size="sm">₱{formatDecimal(net)}</Text>
                  </Group>

                  <Group justify="space-between">
                    <Text size="sm" fw={500}>
                      Payment Processing Fee
                    </Text>
                    <Text size="sm">₱{formatDecimal(transferFee)}</Text>
                  </Group>

                  <Group justify="space-between">
                    <Text fw={700}>Total Amount</Text>
                    <Text fw={700}>₱{formatDecimal(totalAmount)}</Text>
                  </Group>
                </>
              );
            })()}
          </Stack>
          <Flex gap="xs" align="center" justify="flex-end" mt="xs">
            <Button variant="light" onClick={close} disabled={isLoading}>
              Cancel
            </Button>
            <Button
              onClick={handlePay}
              disabled={isFetchingFee}
              leftSection={isLoading ? <Loader size="xs" color={"white"} /> : null}
            >
              {isLoading ? "Processing..." : "Pay Now"}
            </Button>
          </Flex>
        </Stack>
      </form>
    </Modal>
  );

  return (
    <Paper p={{ base: "sm", xs: "xl" }} shadow="xl" withBorder style={{ borderTop: 0 }}>
      <Stack gap="md">
        <Title c="dimmed" order={3}>
          Payment
        </Title>

        {paymentStatusAlert(payment?.payment_status)}

        {payment ? (
          <Stack>
            <Group justify="space-between" mt="lg">
              <Text fw={500}>Payment Method</Text>
              <Text fw={700}>
                {PAYMONGO_PAYMENT_METHOD_LABEL[payment.payment_method as PaymentMethodType]}
              </Text>
            </Group>

            <Stack mt="xs" gap="xs">
              {(() => {
                const gross = payment.payment_amount / 100;

                const rate = PAYMONGO_PAYMENT_FEE[payment.payment_method as PaymentMethodType];

                const transferFee = Math.round(gross * rate * 100) / 100;
                const basePrice = Math.round((gross - transferFee) * 100) / 100;

                return (
                  <>
                    <Group justify="space-between">
                      <Text size="sm" fw={500}>
                        Booking Fee
                      </Text>
                      <Text size="sm">₱{formatDecimal(basePrice)}</Text>
                    </Group>

                    <Group justify="space-between">
                      <Text size="sm" fw={500}>
                        Payment Processing Fee
                      </Text>
                      <Text size="sm">₱{formatDecimal(transferFee)}</Text>
                    </Group>

                    <Group justify="space-between">
                      <Text fw={700}>Total Amount</Text>
                      <Text fw={700}>₱{formatDecimal(gross)}</Text>
                    </Group>
                  </>
                );
              })()}
            </Stack>
            <Group justify="space-between" mt="xs">
              <Text fw={500}>Status</Text>
              <Badge color={statusToColor(payment.payment_status)}>{payment.payment_status}</Badge>
            </Group>

            {["CANCELLED", "FAILED"].includes(payment.payment_status) ? (
              <Button onClick={open}>Retry Payment</Button>
            ) : null}
            {renderPaymentModal()}
          </Stack>
        ) : null}

        {!payment ? (
          <Stack>
            <Title order={5}>Choose Payment Method</Title>
            <Radio.Group value={method} onChange={(val) => setMethod(val as PaymentMethodType)}>
              <Stack>
                {PAYMONGO_PAYMENT_METHOD.map(({ label, value }) => (
                  <Radio key={value} value={value} label={label} />
                ))}
              </Stack>
            </Radio.Group>

            <Stack mt="lg" gap="xs">
              {(() => {
                const rate = PAYMONGO_PAYMENT_FEE[method];

                const net = bookingFee;

                const baseGross = net / (1 - rate);

                const round2 = (x: number) => Math.round(x * 100) / 100;

                let gross = round2(baseGross);

                const fee = round2(gross * rate);
                const computedNet = round2(gross - fee);

                if (computedNet !== net) {
                  gross = round2(gross + (net - computedNet));
                }

                const transferFee = round2(gross * rate);
                const totalAmount = gross;

                return (
                  <>
                    <Group justify="space-between">
                      <Text size="sm" fw={500}>
                        Booking Fee
                      </Text>
                      <Text size="sm">₱{formatDecimal(net)}</Text>
                    </Group>

                    <Group justify="space-between">
                      <Text size="sm" fw={500}>
                        Payment Processing Fee
                      </Text>
                      <Text size="sm">₱{formatDecimal(transferFee)}</Text>
                    </Group>

                    <Group justify="space-between">
                      <Text fw={700}>Total Amount</Text>
                      <Text fw={700}>₱{formatDecimal(totalAmount)}</Text>
                    </Group>
                  </>
                );
              })()}
            </Stack>

            <Button
              mt="md"
              fullWidth
              onClick={handlePay}
              disabled={isFetchingFee}
              leftSection={isLoading ? <Loader size="xs" color={"white"} /> : null}
            >
              {isLoading ? "Processing..." : "Pay Now"}
            </Button>
          </Stack>
        ) : null}
      </Stack>
    </Paper>
  );
};

export default Payment;
