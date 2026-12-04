"use client";

import { processManualTransfer } from "@/app/api/payments/manual-transfer/actions";
import PaymentBreakdown from "@/app/user/booking/components/PaymentBreakdown";
import { TIME_ZONE } from "@/utils/constants";
import { MAX_IMAGE_BYTES, PAYMENT_RECEIPT_IMAGE_TYPES } from "@/utils/imageTypes";
import { supabaseClient } from "@/utils/supabase/client";
import { PaymentTableRow } from "@/utils/types";
import { Alert, Anchor, Button, FileInput, List, Paper, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import moment from "moment-timezone";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Ref, useEffect, useState, useTransition } from "react";

type Props = {
  payment: PaymentTableRow;
  holdUntil: string | null;
  qr?: string;
  cancelTransfer: () => void;
  cancelling: boolean;
  receiptInputRef: Ref<HTMLButtonElement>;
};

export default function ManualTransfer({
  payment,
  holdUntil,
  qr,
  cancelTransfer,
  cancelling,
  receiptInputRef,
}: Props) {
  const router = useRouter();
  const [receipt, setReceipt] = useState<File | null>(null);
  const [expiredHold, setExpiredHold] = useState<string | null>(null);
  const [isSubmitting, startTransition] = useTransition();
  const activeQr = holdUntil && expiredHold !== holdUntil ? qr : undefined;

  useEffect(() => {
    if (!qr || !holdUntil) return;
    const timeout = window.setTimeout(
      () => setExpiredHold(holdUntil),
      Math.max(0, Date.parse(holdUntil) - Date.now()),
    );
    return () => window.clearTimeout(timeout);
  }, [holdUntil, qr]);

  if (payment.payment_receipt_path || payment.payment_external_id) {
    return (
      <Stack>
        <PaymentBreakdown amount={payment.payment_amount} />
        <Alert color="blue" title="Transfer awaiting verification">
          {payment.payment_receipt_path
            ? "We received your receipt."
            : `We received reference ${payment.payment_external_id}.`}{" "}
          We’ll confirm your appointment after checking the bank transaction and the availability of
          your selected time.
        </Alert>
      </Stack>
    );
  }

  return (
    <Stack>
      <Paper withBorder radius="md" p="md">
        <PaymentBreakdown amount={payment.payment_amount} />
        {activeQr && (
          <Text mt="xs" size="sm">
            Slot held until{" "}
            <b>{moment(holdUntil).tz(TIME_ZONE).format("MMM D, h:mm A")} Manila time</b>.
          </Text>
        )}
      </Paper>
      {activeQr ? (
        <>
          <Alert color="blue" title="Pay by bank transfer">
            <List type="ordered" spacing="xs" withPadding>
              <List.Item>Scan or download the PNB QR, then open it in your banking app.</List.Item>
              <List.Item>Transfer the exact amount shown above and save your receipt.</List.Item>
              <List.Item>Upload and submit the receipt before the hold expires.</List.Item>
            </List>
            <Text size="sm" mt="sm">
              After you submit on time, your slot stays reserved during verification for up to 24
              hours or until your appointment starts, whichever comes first.
            </Text>
          </Alert>
          <Image
            src={activeQr}
            alt="PNB transfer QR for the booking fee"
            width={1170}
            height={2080}
            style={{ width: "100%", maxWidth: 340, height: "auto", alignSelf: "center" }}
            unoptimized
          />
          <Anchor href={activeQr} download="fad-cri-transfer-qr.jpg" ta="center">
            Download transfer QR
          </Anchor>
        </>
      ) : (
        <Alert color="orange" title="Your slot hold expired">
          Upload a receipt image if you already transferred. If you haven’t paid, cancel this
          transfer to choose another time.
        </Alert>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (isSubmitting || cancelling || !receipt) return;
          if (
            !PAYMENT_RECEIPT_IMAGE_TYPES.includes(receipt.type) ||
            receipt.size < 1 ||
            receipt.size > MAX_IMAGE_BYTES
          ) {
            notifications.show({ color: "red", message: "Choose a JPG, PNG, or WebP up to 5 MB." });
            return;
          }
          startTransition(async () => {
            try {
              const {
                data: { user },
                error,
              } = await supabaseClient.auth.getUser();
              if (error || !user) {
                notifications.show({
                  color: "red",
                  message: "Please sign in again to upload a receipt.",
                });
                return;
              }

              // Submitting also recovers an upload that succeeded on a previous attempt.
              await supabaseClient.storage
                .from("PAYMENT_RECEIPTS")
                .upload(`${user.id}/${payment.payment_id}`, receipt, { contentType: receipt.type });
              const response = await processManualTransfer(payment.payment_id, "submit");
              if (response.error) {
                notifications.show({ color: "red", message: response.error });
                return;
              }
              notifications.show({ message: "Receipt submitted for verification." });
              router.refresh();
            } catch {
              notifications.show({
                color: "red",
                message: "Could not submit the receipt. Please try again.",
              });
            }
          });
        }}
      >
        <Stack>
          <FileInput
            ref={receiptInputRef}
            label="Transfer receipt image"
            description="Choose a JPG, PNG, or WebP up to 5 MB that shows the amount and transaction reference."
            accept={PAYMENT_RECEIPT_IMAGE_TYPES.join(",")}
            value={receipt}
            onChange={setReceipt}
            disabled={isSubmitting || cancelling}
            clearable
            required
          />
          <Button type="submit" loading={isSubmitting} disabled={cancelling || !receipt}>
            Submit receipt
          </Button>
        </Stack>
      </form>
      <Text size="sm" c="dimmed">
        Cancel only if you haven’t sent the transfer.
      </Text>
      <Button
        variant="default"
        onClick={cancelTransfer}
        loading={cancelling}
        disabled={isSubmitting}
      >
        Cancel unpaid transfer
      </Button>
    </Stack>
  );
}
