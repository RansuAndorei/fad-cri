"use client";

import { insertError, uploadImage } from "@/app/actions";
import { SkeletonStatus } from "@/app/components/Skeletons/Skeletons";
import { useUserData } from "@/stores/useUserStore";
import { PAYMONGO_PAYMENT_METHOD } from "@/utils/constants";
import { combineDateTime, isAppError } from "@/utils/functions";
import { getBookingAmount, getManualTransferAmount } from "@/utils/paymentQuote";
import { supabaseClient } from "@/utils/supabase/client";
import { AttachmentTableInsert, BookingFormValues, PaymentMethodType } from "@/utils/types";
import { Alert, Button, Group, Paper, Radio, Skeleton, Stack, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconAlertCircle } from "@tabler/icons-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useFormContext } from "react-hook-form";
import { getBookingFee, recheckSchedule } from "../actions";
import PaymentBreakdown from "./PaymentBreakdown";

type Props = {
  onSlotUnavailable: () => void;
  manualPaymentMode: boolean;
};

const Payment = ({ onSlotUnavailable, manualPaymentMode }: Props) => {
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
  const [isFetchingFee, setIsFetchingFee] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [bookingFee, setBookingFee] = useState<number | null>(null);
  const bookingAmount = bookingFee === null ? null : getBookingAmount(bookingFee);

  const { getValues } = useFormContext<BookingFormValues>();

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
  }, [pathname, userData]);

  const handlePay = async () => {
    if (isLoading || isFetchingFee || bookingFee === null || !userData) return;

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
        onSlotUnavailable();
        setIsLoading(false);
        return;
      }

      let inspoData: AttachmentTableInsert | null = null;

      if (inspo) {
        const { storagePath } = await uploadImage(supabaseClient, {
          image: inspo,
          bucket: "NAIL_INSPO",
          fileName: inspo.name,
        });

        inspoData = {
          attachment_name: inspo.name,
          attachment_path: storagePath,
          attachment_bucket: "NAIL_INSPO",
          attachment_mime_type: inspo.type,
          attachment_size: inspo.size,
        };
      }

      const res = await fetch("/api/payments/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method,
          bookingData: {
            type: bookingData.type,
            removal: bookingData.removal,
            removalType: bookingData.removalType,
            reconstruction: bookingData.reconstruction,
          },
          inspoData,
          combinedDateAndTime,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notifications.show({
          message: data?.error ?? "Could not open checkout. Try again.",
          color: "red",
        });
        if (data?.code === "slot_unavailable") {
          onSlotUnavailable();
        }
        return;
      }
      if (!data?.checkout_url) throw new Error("Checkout response did not include a payment link.");
      window.location.href = data.checkout_url;
    } catch (e) {
      notifications.show({
        message: "Could not open checkout. Please try again in a moment.",
        color: "red",
      });

      if (isAppError(e)) {
        void insertError(supabaseClient, {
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
          {manualPaymentMode
            ? "Continue to reserve your time for 30 minutes and get the bank transfer instructions."
            : "Your selected time is held for five minutes while you pay. Your appointment is confirmed when the payment is verified."}
        </Alert>
        <Stack>
          {manualPaymentMode ? (
            <Title order={5}>Manual bank transfer</Title>
          ) : (
            <>
              <Title order={5}>Choose Payment Method</Title>
              <Radio.Group
                aria-label="Payment method"
                value={method}
                onChange={(val) => setMethod(val as PaymentMethodType)}
              >
                <Stack>
                  {PAYMONGO_PAYMENT_METHOD.map(({ label, value }) => (
                    <Radio key={value} value={value} label={label} />
                  ))}
                </Stack>
              </Radio.Group>
            </>
          )}

          {isFetchingFee ? (
            <SkeletonStatus label="Loading booking fee">
              <Stack gap="xs">
                <Group justify="space-between">
                  <Skeleton height={20} width={105} />
                  <Skeleton height={20} width={65} />
                </Group>
                <Skeleton height={16} width="80%" />
              </Stack>
            </SkeletonStatus>
          ) : (
            bookingAmount !== null && (
              <PaymentBreakdown
                amount={manualPaymentMode ? getManualTransferAmount(bookingAmount) : bookingAmount}
                awaitingPayMongoFee={!manualPaymentMode}
                includesQrPhAdjustment={manualPaymentMode}
              />
            )
          )}

          <Button
            mt="md"
            fullWidth
            onClick={handlePay}
            disabled={isFetchingFee || bookingFee === null}
            loading={isLoading}
          >
            {manualPaymentMode ? "Continue to bank transfer" : "Pay Now"}
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
};

export default Payment;
