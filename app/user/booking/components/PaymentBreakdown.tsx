import { formatDecimal } from "@/utils/functions";
import { Group, Stack, Text } from "@mantine/core";

type Props = {
  amount: number;
  awaitingPayMongoFee?: boolean;
  includesQrPhAdjustment?: boolean;
};

export default function PaymentBreakdown({
  amount,
  awaitingPayMongoFee,
  includesQrPhAdjustment,
}: Props) {
  return (
    <Stack gap="xs">
      <Group justify="space-between">
        <Text fw={700}>{awaitingPayMongoFee ? "Booking Fee" : "Total Amount"}</Text>
        <Text fw={700}>₱{formatDecimal(amount / 100)}</Text>
      </Group>
      {awaitingPayMongoFee && (
        <Text size="sm" c="dimmed">
          PayMongo adds the processing fee and shows your total before you pay.
        </Text>
      )}
      {includesQrPhAdjustment && (
        <Text size="sm" c="dimmed">
          Includes the studio’s QR Ph pricing adjustment.
        </Text>
      )}
    </Stack>
  );
}
