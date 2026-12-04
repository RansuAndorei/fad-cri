"use client";

import SettingsHeader from "@/app/admin/settings/SettingsHeader";
import SettingsSaveBar from "@/app/admin/settings/SettingsSaveBar";

import { insertError } from "@/app/actions";
import { useUserData } from "@/stores/useUserStore";
import { LATE_FEE_LABEL_LIST } from "@/utils/constants";
import { isAppError } from "@/utils/functions";
import { supabaseClient } from "@/utils/supabase/client";
import { SettingsEnum } from "@/utils/types";
import {
  Badge,
  Box,
  Container,
  Divider,
  Group,
  NumberInput,
  Paper,
  Stack,
  Text,
  useMantineTheme,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCalendar, IconCurrencyPeso } from "@tabler/icons-react";
import { isEqual } from "lodash";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { updateSettings } from "../../actions";

type Props = {
  financialData: Record<SettingsEnum, string>;
};

const FinancialSettingsPage = ({ financialData }: Props) => {
  const theme = useMantineTheme();
  const pathname = usePathname();
  const userData = useUserData();

  const [initialFinancialSettings, setInitialFinancialSettings] =
    useState<Record<SettingsEnum, string>>(financialData);
  const [financialSettings, setFinancialSettings] =
    useState<Record<SettingsEnum, string>>(financialData);
  const [isLoading, setIsLoading] = useState(false);

  const [showErrors, setShowErrors] = useState(false);
  const feeError = (value: string) =>
    !value.trim() || !Number.isFinite(Number(value)) || Number(value) < 0
      ? "Enter a fee of ₱0 or more."
      : undefined;
  const months = Number(financialSettings.MAX_SCHEDULE_DATE_MONTH);
  const monthsError =
    !Number.isInteger(months) || months < 1 || months > 12
      ? "Enter a whole number from 1 to 12."
      : undefined;

  const updateLateFee = (label: SettingsEnum, amount: string) => {
    setFinancialSettings((prev) => ({
      ...prev,
      [label]: amount,
    }));
  };

  const handleSave = async () => {
    if (!userData) return;

    const lateFeeHasError = LATE_FEE_LABEL_LIST.some((_, index) =>
      feeError(financialSettings[`LATE_FEE_${index + 1}` as SettingsEnum]),
    );
    if (feeError(financialSettings.BOOKING_FEE) || monthsError || lateFeeHasError) {
      setShowErrors(true);
      return;
    }

    try {
      setIsLoading(true);
      await updateSettings(supabaseClient, {
        settings: Object.entries(financialSettings).map(([key, value]) => ({
          system_setting_key: key,
          system_setting_value: value,
        })),
      });
      setInitialFinancialSettings(financialSettings);
      setShowErrors(false);

      notifications.show({
        message: "Financial settings updated successfully.",
        color: "green",
      });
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
            error_function: "handleSave",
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
    <Container p={0} maw={1024} h="100%">
      <Stack>
        {/* Header */}
        <SettingsHeader title="Financial" description="Manage booking fees and late penalties" />

        <Paper p={{ base: "sm", xs: "xl" }} shadow="xl" radius="sm">
          <Stack gap="lg">
            {/* Booking Fee */}
            <Paper
              p={{ base: "sm", xs: "xl" }}
              radius="md"
              shadow="xs"
              style={{
                border: `2px solid ${theme.colors.dark[2]}`,
              }}
            >
              <Group mb="md">
                <IconCurrencyPeso size={24} />
                <Box>
                  <Text fw={600} size="lg">
                    Booking Fee
                  </Text>
                  <Text size="sm" c="dimmed">
                    Amount the studio receives after PayMongo processing fees
                  </Text>
                </Box>
              </Group>

              <NumberInput
                size="md"
                aria-label="Booking fee"
                error={showErrors && feeError(financialSettings.BOOKING_FEE)}
                value={financialSettings.BOOKING_FEE}
                onChange={(val) =>
                  setFinancialSettings((prev) => ({ ...prev, BOOKING_FEE: String(val) }))
                }
                prefix="₱"
                thousandSeparator=","
                min={0}
              />
            </Paper>

            {/* Max Schedule Date */}
            <Paper
              p={{ base: "sm", xs: "xl" }}
              radius="md"
              shadow="xs"
              style={{
                border: `2px solid ${theme.colors.dark[2]}`,
              }}
            >
              <Group mb="md">
                <IconCalendar size={24} />
                <Box>
                  <Text fw={600} size="lg">
                    Max Schedule Date
                  </Text>
                  <Text size="sm" c="dimmed">
                    Maximum months ahead for booking
                  </Text>
                </Box>
              </Group>

              <NumberInput
                size="md"
                aria-label="Maximum months ahead for booking"
                error={showErrors && monthsError}
                value={financialSettings.MAX_SCHEDULE_DATE_MONTH}
                onChange={(val) =>
                  setFinancialSettings((prev) => ({
                    ...prev,
                    MAX_SCHEDULE_DATE_MONTH: String(val),
                  }))
                }
                suffix=" months"
                min={1}
                max={12}
              />
            </Paper>

            {/* Late Fees */}
            <Paper
              p={{ base: "sm", xs: "xl" }}
              radius="md"
              shadow="xs"
              style={{
                border: `2px solid ${theme.colors.dark[2]}`,
              }}
            >
              <Box mb="md">
                <Text fw={600} size="lg">
                  Late Fees
                </Text>
                <Text size="sm" c="dimmed">
                  Progressive penalties for late arrivals
                </Text>
              </Box>

              <Divider my="md" />

              <Stack gap="md">
                {LATE_FEE_LABEL_LIST.map((label, index) => (
                  <Group key={label} align="center" gap="md">
                    <Badge size="lg" variant="light" w={180}>
                      {label}
                    </Badge>

                    <NumberInput
                      flex={1}
                      value={financialSettings[`LATE_FEE_${index + 1}` as SettingsEnum]}
                      aria-label={`Late fee for ${label}`}
                      error={
                        showErrors &&
                        feeError(financialSettings[`LATE_FEE_${index + 1}` as SettingsEnum])
                      }
                      onChange={(val) =>
                        updateLateFee(`LATE_FEE_${index + 1}` as SettingsEnum, String(val))
                      }
                      prefix="₱"
                      thousandSeparator=","
                      min={0}
                    />
                  </Group>
                ))}
              </Stack>
            </Paper>

            {/* Save Button */}
            <SettingsSaveBar
              dirty={!isEqual(initialFinancialSettings, financialSettings)}
              loading={isLoading}
              onSave={handleSave}
            />
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
};

export default FinancialSettingsPage;
