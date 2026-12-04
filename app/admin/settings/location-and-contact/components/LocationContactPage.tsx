"use client";

import SettingsHeader from "@/app/admin/settings/SettingsHeader";
import SettingsSaveBar from "@/app/admin/settings/SettingsSaveBar";

import { insertError } from "@/app/actions";
import { useUserData } from "@/stores/useUserStore";
import { isAppError } from "@/utils/functions";
import { supabaseClient } from "@/utils/supabase/client";
import { SettingsEnum } from "@/utils/types";
import {
  Box,
  Button,
  Container,
  Group,
  Paper,
  Stack,
  Text,
  TextInput,
  Textarea,
  useComputedColorScheme,
  useMantineTheme,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconMail, IconMap, IconMap2, IconPhone } from "@tabler/icons-react";
import { isEqual } from "lodash";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { updateSettings } from "../../actions";

type Props = {
  locationAndContactData: Record<SettingsEnum, string>;
};

const LocationContactPage = ({ locationAndContactData }: Props) => {
  const theme = useMantineTheme();
  const pathname = usePathname();
  const userData = useUserData();
  const computedColorScheme = useComputedColorScheme();

  const isDark = computedColorScheme === "dark";

  const [initialLocationAndContactSettings, setInitialLocationAndContactSettings] =
    useState<Record<SettingsEnum, string>>(locationAndContactData);
  const [locationAndContactSettings, setLocationAndContactSettings] =
    useState<Record<SettingsEnum, string>>(locationAndContactData);
  const [isLoading, setIsLoading] = useState(false);

  const [showErrors, setShowErrors] = useState(false);
  const { SPECIFIC_ADDRESS, PIN_LOCATION, CONTACT_NUMBER } = locationAndContactSettings;
  const addressError = SPECIFIC_ADDRESS.trim() ? undefined : "Enter the studio address.";
  const pinError = !PIN_LOCATION.trim()
    ? "Enter the map location."
    : !/^https?:\/\/(?:(?:www\.)?google\.com\/maps(?:[/?]|$)|maps\.app\.goo\.gl\/|goo\.gl\/maps\/)/i.test(
          PIN_LOCATION,
        )
      ? "Enter a valid Google Maps link."
      : undefined;
  const phoneError = CONTACT_NUMBER.trim() ? undefined : "Enter the studio contact number.";

  const handleSave = async () => {
    if (!userData) return;

    if (addressError || pinError || phoneError) {
      setShowErrors(true);
      return;
    }

    try {
      setIsLoading(true);
      await updateSettings(supabaseClient, {
        settings: Object.entries(locationAndContactSettings).map(([key, value]) => ({
          system_setting_key: key,
          system_setting_value: value,
        })),
      });
      setInitialLocationAndContactSettings(locationAndContactSettings);
      setShowErrors(false);

      notifications.show({
        message: "Location and Contact settings updated successfully.",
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
        <SettingsHeader
          title="Location & Contact"
          description="Update studio address and contact information"
        />

        <Paper p={{ base: "sm", xs: "xl" }} shadow="xl" radius="sm">
          <Stack gap="lg">
            {/* Specific Address */}
            <Paper
              p={{ base: "sm", xs: "xl" }}
              radius="md"
              shadow="xs"
              style={{
                border: `2px solid ${theme.colors.dark[2]}`,
              }}
            >
              <Group mb="md">
                <IconMap size={24} />
                <Box>
                  <Text fw={600} size="lg">
                    Specific Address
                  </Text>
                  <Text size="sm" c="dimmed">
                    Complete studio address
                  </Text>
                </Box>
              </Group>

              <Textarea
                size="md"
                aria-label="Studio address"
                error={showErrors && addressError}
                value={locationAndContactSettings.SPECIFIC_ADDRESS}
                onChange={(e) => {
                  const value = e.currentTarget.value;
                  setLocationAndContactSettings((prev) => ({
                    ...prev,
                    SPECIFIC_ADDRESS: value,
                  }));
                }}
                placeholder="Building, floor, unit, street, barangay"
                minRows={3}
              />
            </Paper>

            {/* Pin Location */}
            <Paper
              p={{ base: "sm", xs: "xl" }}
              radius="md"
              shadow="xs"
              style={{
                border: `2px solid ${theme.colors.dark[2]}`,
              }}
            >
              <Group mb="md">
                <IconMap2 size={24} />
                <Box>
                  <Text fw={600} size="lg">
                    Google Maps Link
                  </Text>
                  <Text size="sm" c="dimmed">
                    Share your exact location
                  </Text>
                </Box>
              </Group>

              <TextInput
                size="md"
                aria-label="Map location"
                value={locationAndContactSettings.PIN_LOCATION}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  const value = e.currentTarget.value;
                  const trimmedValue = value.trim();
                  setLocationAndContactSettings((prev) => ({
                    ...prev,
                    PIN_LOCATION: trimmedValue,
                  }));
                }}
                placeholder="Paste Google Maps URL here"
                error={(showErrors || Boolean(PIN_LOCATION)) && pinError}
              />

              {locationAndContactSettings.PIN_LOCATION && (
                <Box mt="md">
                  <Button
                    component="a"
                    href={locationAndContactSettings.PIN_LOCATION}
                    target="_blank"
                    variant={isDark ? "filled" : "light"}
                    size="sm"
                    radius="md"
                  >
                    Preview on Google Maps
                  </Button>
                </Box>
              )}
            </Paper>

            {/* Contact Number */}
            <Paper
              p={{ base: "sm", xs: "xl" }}
              radius="md"
              shadow="xs"
              style={{
                border: `2px solid ${theme.colors.dark[2]}`,
              }}
            >
              <Group mb="md">
                <IconPhone size={24} />
                <Box>
                  <Text fw={600} size="lg">
                    Contact Number
                  </Text>
                  <Text size="sm" c="dimmed">
                    Phone number for inquiries
                  </Text>
                </Box>
              </Group>

              <TextInput
                aria-label="Contact number"
                error={showErrors && phoneError}
                value={locationAndContactSettings.CONTACT_NUMBER}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  let value = e.currentTarget.value;
                  value = value.replace(/\D/g, "");
                  if (value.length > 10) {
                    value = value.slice(0, 10);
                  }
                  if (value && !value.startsWith("9")) {
                    return;
                  }
                  setLocationAndContactSettings((prev) => ({
                    ...prev,
                    CONTACT_NUMBER: value,
                  }));
                }}
                placeholder="9123456789"
                size="md"
                leftSection={<Text>+63</Text>}
              />
            </Paper>

            {/* Email */}
            <Paper
              p={{ base: "sm", xs: "xl" }}
              radius="md"
              shadow="xs"
              style={{
                border: `2px solid ${theme.colors.dark[2]}`,
              }}
            >
              <Group mb="md">
                <IconMail size={24} />
                <Box>
                  <Text fw={600} size="lg">
                    Email
                  </Text>
                  <Text size="sm" c="dimmed">
                    Email for inquiries
                  </Text>
                </Box>
              </Group>

              <TextInput
                type="email"
                aria-label="Contact email"
                value={locationAndContactSettings.EMAIL}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  const value = e.currentTarget.value.trim();
                  setLocationAndContactSettings((prev) => ({
                    ...prev,
                    EMAIL: value,
                  }));
                }}
                placeholder="name@example.com"
                size="md"
              />
            </Paper>

            {/* Save Button */}
            <SettingsSaveBar
              dirty={!isEqual(initialLocationAndContactSettings, locationAndContactSettings)}
              loading={isLoading}
              onSave={handleSave}
            />
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
};

export default LocationContactPage;
