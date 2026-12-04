"use client";

import { processManualTransfer } from "@/app/api/payments/manual-transfer/actions";
import { getPaymentMethodLabel } from "@/utils/constants";
import { formatDecimal, statusToColor } from "@/utils/functions";
import { PaymentTableRow } from "@/utils/types";
import {
  Alert,
  Anchor,
  Badge,
  Button,
  Group,
  Modal,
  Paper,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCheck, IconInfoCircle, IconX } from "@tabler/icons-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type Props = {
  payment: PaymentTableRow;
  receiptUrl?: string;
};

const Payment = ({ payment, receiptUrl }: Props) => {
  const router = useRouter();
  const [decision, setDecision] = useState<"approve" | "reject" | null>(null);
  const [isUpdating, startTransition] = useTransition();
  const [reference, setReference] = useState("");
  const isManual = payment.payment_method === "manual_transfer";
  const canReview =
    isManual && payment.payment_status === "PENDING" && (payment.payment_external_id || receiptUrl);

  const reviewTransfer = () => {
    if (!decision || isUpdating) return;
    startTransition(async () => {
      const response = await processManualTransfer(
        payment.payment_id,
        decision,
        decision === "approve" && !payment.payment_external_id ? reference.trim() : undefined,
      );
      if (response.error) {
        notifications.show({ color: "red", message: response.error });
        return;
      }
      setDecision(null);
      notifications.show({
        color: response.result === "needs_resolution" ? "orange" : "green",
        message:
          response.result === "needs_resolution"
            ? "Transfer verified. Contact the customer to arrange a refund or another time."
            : response.result === "approved"
              ? "Transfer verified and appointment confirmed."
              : "Transfer rejected and slot hold released.",
      });
      router.refresh();
    });
  };

  const paymentStatusAlert = (paymentStatus: string) => {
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

  return (
    <Paper p={{ base: "sm", xs: "xl" }} shadow="xl" withBorder style={{ borderTop: 0 }}>
      <Stack gap="md">
        <Title c="dimmed" order={3}>
          Payment
        </Title>

        {payment.payment_review_reason ? (
          <Alert color="orange" title="Payment needs review">
            {isManual
              ? "The transfer was verified but the appointment time is unavailable. Contact the customer to arrange a refund or another time."
              : "PayMongo reported a successful payment, but the appointment time could not be confirmed. Review the transaction in PayMongo and contact the customer."}
          </Alert>
        ) : (
          paymentStatusAlert(payment.payment_status)
        )}

        <Stack>
          <Group justify="space-between" mt="lg">
            <Text fw={500}>Payment Method</Text>
            <Text fw={700}>{getPaymentMethodLabel(payment.payment_method)}</Text>
          </Group>

          <Group justify="space-between">
            <Text fw={700}>
              {payment.payment_status !== "PAID" && payment.payment_expected_net_amount != null
                ? "Expected Net Booking Fee"
                : "Total Amount"}
            </Text>
            <Text fw={700}>₱{formatDecimal(payment.payment_amount / 100)}</Text>
          </Group>
          {payment.payment_status === "PAID" && payment.payment_expected_net_amount != null && (
            <Group justify="space-between">
              <Text fw={500}>Net Booking Fee</Text>
              <Text>₱{formatDecimal(payment.payment_expected_net_amount / 100)}</Text>
            </Group>
          )}

          <Group justify="space-between">
            <Text fw={500}>Status</Text>
            <Badge color={statusToColor(payment.payment_status)}>{payment.payment_status}</Badge>
          </Group>
          {isManual && payment.payment_external_id && (
            <Group justify="space-between">
              <Text fw={500}>Bank reference</Text>
              <Text>{payment.payment_external_id}</Text>
            </Group>
          )}
          {receiptUrl && (
            <Stack gap="xs">
              <Text fw={500}>Transfer receipt</Text>
              <Anchor href={receiptUrl} target="_blank" rel="noopener noreferrer" w="fit-content">
                <Image
                  src={receiptUrl}
                  alt="Customer’s transfer receipt. Open to view the full image."
                  width={450}
                  height={400}
                  style={{
                    display: "block",
                    maxWidth: "100%",
                    maxHeight: 400,
                    width: "auto",
                    height: "auto",
                    objectFit: "contain",
                  }}
                  unoptimized
                />
                View full receipt
              </Anchor>
            </Stack>
          )}
          {payment.payment_receipt_path && !receiptUrl && (
            <Alert color="orange" title="Receipt could not be loaded">
              Refresh the page to try again.
            </Alert>
          )}
          {canReview && (
            <Group>
              <Button onClick={() => setDecision("approve")}>Verify transfer</Button>
              <Button variant="default" onClick={() => setDecision("reject")}>
                Reject transfer
              </Button>
            </Group>
          )}
        </Stack>
      </Stack>
      <Modal
        opened={decision !== null}
        onClose={() => !isUpdating && setDecision(null)}
        title={decision === "approve" ? "Verify bank transfer" : "Reject bank transfer"}
        centered
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            reviewTransfer();
          }}
        >
          <Stack>
            <Text size="sm">
              {decision === "approve"
                ? `Match the transaction reference and confirm a credit of ₱${formatDecimal(payment.payment_amount / 100)} in the bank record. The appointment will be confirmed if the slot is available.`
                : "Reject this payment if the bank record does not match. This releases the slot hold."}
            </Text>
            {decision === "approve" && !payment.payment_external_id && (
              <TextInput
                label="Verified bank reference"
                value={reference}
                onChange={(event) => setReference(event.currentTarget.value)}
                minLength={4}
                maxLength={80}
                required
              />
            )}
            <Button
              type="submit"
              color={decision === "reject" ? "red" : undefined}
              loading={isUpdating}
            >
              {decision === "approve" ? "Confirm verified transfer" : "Reject transfer"}
            </Button>
          </Stack>
        </form>
      </Modal>
    </Paper>
  );
};

export default Payment;
