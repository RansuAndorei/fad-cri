"use client";

import SettingsHeader from "@/app/admin/settings/SettingsHeader";
import SettingsSaveBar from "@/app/admin/settings/SettingsSaveBar";

import { insertError } from "@/app/actions";
import { useUserData } from "@/stores/useUserStore";
import { DAYS_OF_THE_WEEK } from "@/utils/constants";
import { isAppError } from "@/utils/functions";
import { supabaseClient } from "@/utils/supabase/client";
import { DaysEnum, ScheduleSlotTableRow } from "@/utils/types";
import {
  ActionIcon,
  Badge,
  Button,
  Container,
  Divider,
  Flex,
  Paper,
  Stack,
  Text,
  TextInput,
  useMantineTheme,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconClock, IconPlus, IconTrash } from "@tabler/icons-react";
import { isEqual } from "lodash";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { v4 } from "uuid";
import { updateScheduleSlots } from "../actions";
import TimeInput from "./TimeInput";

type Props = {
  scheduleSlotData: ScheduleSlotTableRow[];
};

const SchedulingPage = ({ scheduleSlotData }: Props) => {
  const theme = useMantineTheme();
  const pathname = usePathname();
  const userData = useUserData();

  const [initialScheduleSlot, setInitialScheduleSlot] = useState(scheduleSlotData);
  const [scheduleSlots, setScheduleSlots] = useState(scheduleSlotData);
  const [isLoading, setIsLoading] = useState(false);

  const addSlot = (schedule_slot_day: DaysEnum) => {
    const newId = v4();
    setScheduleSlots([
      ...scheduleSlots,
      {
        schedule_slot_id: newId,
        schedule_slot_day,
        schedule_slot_time: "",
        schedule_slot_note: null,
      },
    ]);
  };

  const removeSlot = (schedule_slot_id: string) => {
    setScheduleSlots(scheduleSlots.filter((slot) => slot.schedule_slot_id !== schedule_slot_id));
  };

  const updateSlot = (schedule_slot_id: string, value: string) => {
    setScheduleSlots(
      scheduleSlots.map((slot) =>
        slot.schedule_slot_id === schedule_slot_id ? { ...slot, schedule_slot_time: value } : slot,
      ),
    );
  };

  const updateNote = (schedule_slot_id: string, value: string) => {
    setScheduleSlots(
      scheduleSlots.map((slot) =>
        slot.schedule_slot_id === schedule_slot_id ? { ...slot, schedule_slot_note: value } : slot,
      ),
    );
  };

  const [showErrors, setShowErrors] = useState(false);
  const slotKey = (slot: ScheduleSlotTableRow) =>
    `${slot.schedule_slot_day}-${slot.schedule_slot_time.length === 5 ? `${slot.schedule_slot_time}:00` : slot.schedule_slot_time}`;
  const times = scheduleSlots.reduce((counts, slot) => {
    const key = slotKey(slot);
    counts.set(key, (counts.get(key) ?? 0) + 1);
    return counts;
  }, new Map<string, number>());
  const slotError = (slot: ScheduleSlotTableRow) => {
    if (!slot.schedule_slot_time) return "Choose a time.";
    if ((times.get(slotKey(slot)) ?? 0) > 1) return "Another slot uses this time.";
  };

  const handleSave = async () => {
    if (!userData) return;

    if (scheduleSlots.some(slotError)) {
      setShowErrors(true);
      return;
    }

    try {
      setIsLoading(true);

      await updateScheduleSlots(supabaseClient, { scheduleSlots });
      setInitialScheduleSlot(scheduleSlots);
      setShowErrors(false);

      notifications.show({
        message: "Schedule slots updated successfully.",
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

  const groupedSlots = DAYS_OF_THE_WEEK.map((day) => ({
    day,
    slots: scheduleSlots.filter((slot) => slot.schedule_slot_day === day),
  }));

  return (
    <Container p={0} maw={1024}>
      <Stack>
        {/* Header */}
        <SettingsHeader
          title="Scheduling"
          description="Configure available time slots for booking"
        />

        <Paper p={{ base: "sm", xs: "xl" }} shadow="xl" radius="sm">
          <Stack gap="lg">
            {/* Grouped by Day */}
            {groupedSlots.map(({ day, slots }) => (
              <Paper
                key={day}
                p={{ base: "sm", xs: "xl" }}
                radius="lg"
                shadow="xs"
                style={{ border: `2px solid ${theme.colors.dark[2]}` }}
              >
                <Flex mb="md" align="center" gap="md">
                  <IconClock size={24} />
                  <Badge size="lg" variant="light">
                    {day}
                  </Badge>
                  <Text size="sm" c="dimmed">
                    {slots.length} slot{slots.length !== 1 ? "s" : ""}
                  </Text>
                </Flex>

                <Divider my="md" />

                {slots.length === 0 ? (
                  <Text c="dimmed" ta="center" py="md">
                    No slots for this day
                  </Text>
                ) : (
                  <Stack gap="md">
                    {slots.map((slot, index) => (
                      <Flex
                        key={slot.schedule_slot_id}
                        align="center"
                        justify="center"
                        gap="md"
                        wrap="wrap"
                      >
                        <Badge variant="light" radius="xl" h={30}>
                          {index + 1}
                        </Badge>
                        <TimeInput
                          schedule_slot_id={slot.schedule_slot_id}
                          label={`${day} slot ${index + 1} time`}
                          error={showErrors ? slotError(slot) : undefined}
                          value={slot.schedule_slot_time}
                          updateSlot={updateSlot}
                        />
                        <TextInput
                          style={{ flex: 1 }}
                          size="md"
                          placeholder="Additional note"
                          aria-label={`${day} slot ${index + 1} note`}
                          miw={200}
                          value={slot.schedule_slot_note || ""}
                          onChange={(e) => {
                            updateNote(slot.schedule_slot_id, e.currentTarget.value);
                          }}
                        />

                        <ActionIcon
                          color="red"
                          variant="light"
                          onClick={() => removeSlot(slot.schedule_slot_id)}
                        >
                          <IconTrash size={14} />
                        </ActionIcon>
                      </Flex>
                    ))}
                  </Stack>
                )}
                <Button
                  mt="lg"
                  variant="light"
                  leftSection={<IconPlus size={14} />}
                  fullWidth
                  onClick={() => addSlot(day)}
                >
                  Add Slot
                </Button>
              </Paper>
            ))}

            {/* Save Button */}

            <SettingsSaveBar
              dirty={!isEqual(initialScheduleSlot, scheduleSlots)}
              loading={isLoading}
              onSave={handleSave}
            />
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
};

export default SchedulingPage;
