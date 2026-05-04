"use client";
import { formatPeso } from "@/utils/functions";
import {
  Alert,
  Anchor,
  Box,
  Button,
  Checkbox,
  Container,
  Flex,
  Group,
  List,
  Paper,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import {
  IconAlertCircle,
  IconAlertTriangle,
  IconBan,
  IconCancel,
  IconHeadset,
  IconHistory,
  IconPin,
  IconSparkles,
} from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = {
  bookingFee: number;
  lateFee: number[];
  bannedReason?: string;
};

const BookingInfoPage = ({ bookingFee, lateFee, bannedReason }: Props) => {
  const router = useRouter();

  const [agreed, setAgreed] = useState(false);

  const isBanned = Boolean(bannedReason);

  const handleProceed = () => {
    sessionStorage.setItem("bookingInfoAgreed", "true");
    if (agreed) router.push("/user/booking");
  };

  return (
    <Container size="md" py="xl">
      <Flex align="center" justify="space-between" wrap="wrap" mb="md">
        <Group wrap="nowrap">
          <IconSparkles color="#fab005" />
          <Title order={2}>Before You Book: Policy and Guidelines</Title>
        </Group>
        <Button variant="light" onClick={() => router.push("/user/appointment")}>
          View My Appointments
        </Button>
      </Flex>

      {isBanned && (
        <Alert
          icon={<IconBan size={20} />}
          title="Your booking access has been restricted"
          color="red"
          variant="light"
          mb="md"
          radius="md"
          styles={{
            root: { borderLeft: "4px solid var(--mantine-color-red-6)" },
            title: { fontSize: "var(--mantine-font-size-sm)", fontWeight: 700 },
          }}
        >
          <Stack gap="xs">
            <Text size="sm" c="red.9">
              You are currently <b>banned from making bookings</b>. This is typically due to a
              cancelled appointment with an unpaid balance.
            </Text>

            <Box p="xs" bg="red.1" style={{ borderRadius: "var(--mantine-radius-sm)" }}>
              <Group gap="xs" align="flex-start">
                <IconAlertCircle
                  size={14}
                  color="var(--mantine-color-red-7)"
                  style={{ marginTop: 2, flexShrink: 0 }}
                />
                <Text size="sm" c="red.8">
                  <b>Reason:</b> {bannedReason}
                </Text>
              </Group>
            </Box>

            <Group gap="xs">
              <IconHeadset size={14} color="var(--mantine-color-red-7)" style={{ flexShrink: 0 }} />
              <Text size="sm" c="red.9">
                Please{" "}
                <Anchor
                  size="sm"
                  c="red.7"
                  fw={600}
                  href="https://www.facebook.com/fad.cri"
                  target="_blank"
                >
                  contact us
                </Anchor>{" "}
                to resolve this issue before you can book again.
              </Text>
            </Group>
          </Stack>
        </Alert>
      )}

      <Paper withBorder p={{ base: "lg", xs: "xl" }} radius="md" shadow="lg">
        <Stack gap="md">
          <Group>
            <IconPin color="#15aabf" size={16} />
            <Text fw={700}>APPOINTMENT & RESERVATIONS</Text>
          </Group>

          <List spacing="xs" size="sm" withPadding pr="xl">
            <List.Item>
              A <b>reservation fee of {formatPeso(bookingFee)} is required to secure your slot</b>.
              This <b>fee is non-refundable</b>, but{" "}
              <b>deductible from your total bill after the service</b>, provided there are no late
              arrivals, cancellations, or rescheduling.
            </List.Item>

            <List.Item>
              A <b>10-minute grace period</b> is given.{" "}
              <b>Failure to arrive within this window will be considered late</b>, and corresponding
              fee shall apply.
            </List.Item>

            <List.Item>
              For arrivals after 10 minutes, the appointment is <b>subject to approval</b>, and the
              following <b>late fees</b> apply:
              <List spacing="xs" size="sm" listStyleType="disc" pl="md">
                <List.Item>
                  <b>{formatPeso(lateFee[0])} (11–20 minutes late)</b>
                </List.Item>
                <List.Item>
                  <b>{formatPeso(lateFee[1])} (21–39 minutes late)</b>
                </List.Item>
                <List.Item>
                  <b>{formatPeso(lateFee[2])} (40 minutes to 1 hour late)</b>
                </List.Item>
                <List.Item>
                  <b>
                    {formatPeso(lateFee[3])} (more than 1 hour late) — if you still wish to proceed,
                    this will be subject to approval
                  </b>
                </List.Item>
              </List>
            </List.Item>

            <List.Item>
              <b>No-show or no heads-up after 30 minutes:</b> your appointment{" "}
              <b>will be cancelled automatically</b>, and a{" "}
              <b>cancellation fee equal to your total bill</b> must be paid.
            </List.Item>

            <List.Item>
              <b>NO RESERVATION, NO APPOINTMENT. FIRST-TO-RESERVE BASIS.</b>
            </List.Item>
          </List>

          <Group mt="md">
            <IconHistory size={16} color="#228be6" />
            <Text fw={700}>RESCHEDULING</Text>
          </Group>

          <List spacing="xs" size="sm" withPadding pr="xl">
            <List.Item>
              Rescheduling is allowed <b>only once</b> and must be done{" "}
              <b>at least 3 days before the appointment</b>.
            </List.Item>
            <List.Item>
              Rescheduling <b>less than 3 days before</b> requires making a <b>new reservation</b>.
            </List.Item>
            <List.Item>
              A rescheduled appointment is <b>no longer deductible</b>, as it will serve as your{" "}
              <b>rescheduling fee</b>.
            </List.Item>
            <List.Item>
              <b>No rescheduling is allowed for December</b>.
            </List.Item>
            <List.Item>
              <b>Rescheduling is only allowed within the same month</b>.
            </List.Item>
            <List.Item>
              Please <b>book another slot</b> if needed.
            </List.Item>
          </List>

          <Group mt="md">
            <IconCancel size={16} color="#fa5252" />
            <Text fw={700}>CANCELLATION</Text>
          </Group>

          <List spacing="xs" size="sm" withPadding pr="xl">
            <List.Item>
              Please note that{" "}
              <b>
                cancelled appointments require full payment. Unpaid cancelled appointments may
                result in restricted or banned booking access
              </b>
              .
            </List.Item>
          </List>

          <Group mt="md">
            <IconAlertTriangle color="#fd7e14" size={16} />
            <Text fw={700}>SQUEEZE-IN REQUESTS</Text>
          </Group>

          <List spacing="xs" size="sm" withPadding pr="xl">
            <List.Item>
              <b>Squeeze-in slots are limited and subject to approval</b>.
            </List.Item>
            <List.Item>
              <b>Additional fee: ₱1,000.00 - ₱1,500.00</b>
            </List.Item>
          </List>

          <Checkbox
            label="I have read and understood the policies above and agree to comply with the terms."
            checked={agreed}
            onChange={(event) => setAgreed(event.currentTarget.checked)}
            mt="lg"
            disabled={isBanned}
          />

          <Button onClick={handleProceed} disabled={!agreed || isBanned} fullWidth>
            Proceed to Booking
          </Button>
        </Stack>
      </Paper>
    </Container>
  );
};

export default BookingInfoPage;
