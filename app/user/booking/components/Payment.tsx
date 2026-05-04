"use client";

import { insertError, uploadImage } from "@/app/actions";
import { useUserData } from "@/stores/useUserStore";
import { PAYMONGO_PAYMENT_FEE, PAYMONGO_PAYMENT_METHOD } from "@/utils/constants";
import { combineDateTime, formatDecimal, isAppError } from "@/utils/functions";
import { supabaseClient } from "@/utils/supabase/client";
import { AttachmentTableInsert, BookingFormValues, PaymentMethodType } from "@/utils/types";
import {
  Alert,
  Button,
  Group,
  Loader,
  LoadingOverlay,
  Paper,
  Radio,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconAlertCircle } from "@tabler/icons-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useFormContext } from "react-hook-form";
import { getBookingFee, recheckSchedule } from "../actions";

type Props = {
  handleStepChange: (nextStep: number) => Promise<void>;
};

const Payment = ({ handleStepChange }: Props) => {
  const pathname = usePathname();
  const userData = useUserData();
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (ref.current) {
      ref.current.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
      ref.current.focus();
    }
  }, []);

  const [method, setMethod] = useState<PaymentMethodType>("qrph");
  const [isFetchingFee, setIsFetchingFee] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [bookingFee, setBookingFee] = useState(0);

  const { getValues, setValue } = useFormContext<BookingFormValues>();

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

  const handlePay = async () => {
    if (isLoading || isFetchingFee || !userData) return;

    setIsLoading(true);

    try {
      const bookingData = getValues();
      const inspo = bookingData.inspo;

      const combinedDateAndTime = combineDateTime(
        bookingData.scheduleDate,
        bookingData.scheduleTime,
      );

      const isStillAvailable = await recheckSchedule(supabaseClient, {
        schedule: combinedDateAndTime,
      });

      if (!isStillAvailable) {
        notifications.show({
          message: "Sorry, this schedule is no longer available. Please select a different time.",
          color: "orange",
        });
        setValue("scheduleDate", "");
        setValue("scheduleTime", "");
        handleStepChange(2);
        setIsLoading(false);
        return;
      }

      let inspoData: AttachmentTableInsert | null = null;

      if (inspo) {
        const { publicUrl } = await uploadImage(supabaseClient, {
          image: inspo,
          bucket: "NAIL_INSPO",
          fileName: inspo.name,
        });

        inspoData = {
          attachment_name: inspo.name,
          attachment_path: publicUrl,
          attachment_bucket: "NAIL_INSPO",
          attachment_mime_type: inspo.type,
          attachment_size: inspo.size,
        };
      }

      const rate = PAYMONGO_PAYMENT_FEE[method];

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

      const gross = getGrossAmount(bookingFee, rate);

      const res = await fetch("/api/payments/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Math.round(gross * 100), // cents (THIS is what PayMongo receives)
          method,
          bookingData,
          inspoData,
          userId: userData.id,
          userEmail: userData.email,
          combinedDateAndTime,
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

  return (
    <Paper p={{ base: "lg", xs: "xl" }} shadow="xl" withBorder ref={ref}>
      <Stack gap="md">
        <LoadingOverlay visible={isFetchingFee} />
        <Title c="dimmed" order={3}>
          Payment
        </Title>
        <Alert
          icon={<IconAlertCircle size={16} />}
          title="Please Note"
          color="blue"
          radius="md"
          variant="light"
        >
          Once you proceed to payment, the details can no longer be edited. Your appointment will
          only be confirmed after the payment is successfully received.
        </Alert>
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
      </Stack>
    </Paper>
  );
};

export default Payment;
