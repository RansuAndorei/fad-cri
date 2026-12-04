import { insertError } from "@/app/actions";
import { fetchBlockedSchedules } from "@/app/admin/schedule/calendar/actions";
import { SkeletonStatus } from "@/app/components/Skeletons/Skeletons";
import { useUserData } from "@/stores/useUserStore";
import { DATE_FORMAT, TIME_FORMAT } from "@/utils/constants";
import { isAppError } from "@/utils/functions";
import { supabaseClient } from "@/utils/supabase/client";
import { BookingFormValues, ScheduleSlotTableRow } from "@/utils/types";
import { Alert, Button, Group, Paper, Radio, Skeleton, Stack, Text, Title } from "@mantine/core";
import { DatePickerInput } from "@mantine/dates";
import moment from "moment";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { getOccupiedSlots } from "../actions";

type Props = {
  scheduleSlot: ScheduleSlotTableRow[];
  maxScheduleDate: string;
  serverTime: string;
  slotChanged: boolean;
  onAvailabilityCheck: () => void;
};

const LOOKAHEAD_DAYS = 14;

const Schedule = ({
  scheduleSlot,
  maxScheduleDate,
  serverTime,
  slotChanged,
  onAvailabilityCheck,
}: Props) => {
  const pathname = usePathname();
  const userData = useUserData();
  const requestId = useRef(0);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [nextDate, setNextDate] = useState<string | null>(null);
  const [searchedThrough, setSearchedThrough] = useState<string | null>(null);
  const {
    control,
    formState: { errors },
    watch,
    setValue,
    clearErrors,
  } = useFormContext<BookingFormValues>();
  const date = watch("scheduleDate");
  const availableSlots = watch("availableSlot");
  const note = watch("scheduleNote");
  const maxDate = moment(maxScheduleDate).format(DATE_FORMAT);
  const minDate = moment(serverTime).add(1, "day").format(DATE_FORMAT);

  useEffect(
    () => () => {
      requestId.current += 1;
    },
    [],
  );

  const readSlots = async (startDate: string, endDate: string) => {
    const [appointments, blocked] = await Promise.all([
      getOccupiedSlots(supabaseClient, startDate, endDate),
      fetchBlockedSchedules(supabaseClient, { startDate, endDate }),
    ]);
    const occupied = new Set(
      appointments.map(({ appointment_schedule }) =>
        moment(appointment_schedule).format(`${DATE_FORMAT} ${TIME_FORMAT}`),
      ),
    );
    return (selectedDate: string): BookingFormValues["availableSlot"] => {
      const day = moment(selectedDate).locale("en").format("dddd").toUpperCase();
      const blockedTimes = blocked
        .filter(({ blocked_schedule_date }) => blocked_schedule_date === selectedDate)
        .map(({ blocked_schedule_time }) => blocked_schedule_time);
      if (blockedTimes.includes(null)) return [];

      return scheduleSlot
        .filter(
          ({ schedule_slot_day, schedule_slot_time }) =>
            schedule_slot_day === day &&
            !blockedTimes.includes(schedule_slot_time) &&
            !occupied.has(`${selectedDate} ${schedule_slot_time}`),
        )
        .sort((a, b) => a.schedule_slot_time.localeCompare(b.schedule_slot_time))
        .map(({ schedule_slot_time, schedule_slot_note }) => {
          const time = moment(schedule_slot_time, TIME_FORMAT).format("h:mm A");
          return { value: time, label: time, note: schedule_slot_note };
        });
    };
  };

  const checkDate = async (selectedDate: string, searchAfter = selectedDate) => {
    const id = ++requestId.current;
    setIsLoading(true);
    setLoadError(false);
    setNextDate(null);
    setSearchedThrough(null);
    onAvailabilityCheck();
    setValue("scheduleDate", selectedDate, { shouldDirty: true });
    setValue("scheduleTime", "", { shouldDirty: true });
    setValue("scheduleNote", null);
    setValue("availableSlot", []);
    clearErrors(["scheduleDate", "scheduleTime"]);
    try {
      const getSlots = await readSlots(selectedDate, selectedDate);
      if (requestId.current !== id) return;
      const slots = getSlots(selectedDate);
      setValue("availableSlot", slots);
      if (slots.length) return;

      const lastDate = moment.min(moment(searchAfter).add(LOOKAHEAD_DAYS, "days"), moment(maxDate));
      const firstDate = moment(searchAfter).add(1, "day");
      if (firstDate.isAfter(lastDate)) return;

      const end = lastDate.format(DATE_FORMAT);
      const getLaterSlots = await readSlots(firstDate.format(DATE_FORMAT), end);
      if (requestId.current !== id) return;
      setSearchedThrough(end);
      for (const day = firstDate; !day.isAfter(lastDate); day.add(1, "day")) {
        const candidate = day.format(DATE_FORMAT);
        if (getLaterSlots(candidate).length > 0) {
          setNextDate(candidate);
          break;
        }
      }
    } catch (error) {
      if (requestId.current === id) setLoadError(true);
      if (userData && isAppError(error)) {
        void insertError(supabaseClient, {
          errorTableInsert: {
            error_message: error.message,
            error_url: pathname,
            error_function: "checkDate",
            error_user_email: userData.email,
            error_user_id: userData.id,
          },
        }).catch(console.error);
      }
    } finally {
      if (requestId.current === id) setIsLoading(false);
    }
  };

  return (
    <Paper p={{ base: "lg", xs: "xl" }} shadow="xl" withBorder>
      <Stack gap="md">
        <Title order={3}>Choose a date and time</Title>
        <Text c="dimmed">All times are in Manila time.</Text>
        <Controller
          name="scheduleDate"
          control={control}
          rules={{ required: "Choose a date." }}
          render={({ field }) => (
            <DatePickerInput
              {...field}
              label="Date"
              placeholder="Pick a date"
              error={errors.scheduleDate?.message}
              required
              value={field.value || null}
              minDate={minDate}
              maxDate={maxDate}
              onChange={(value) => {
                if (value) void checkDate(value);
              }}
            />
          )}
        />

        <Controller
          name="scheduleTime"
          control={control}
          rules={{ required: "Choose an available time." }}
          render={({ field }) => (
            <Stack gap="xs">
              <div aria-live="polite" aria-atomic="true">
                {!isLoading && date && (loadError || slotChanged) && (
                  <Alert
                    color={slotChanged ? "orange" : "red"}
                    title={
                      slotChanged
                        ? "That time is no longer available"
                        : "Couldn’t check availability"
                    }
                  >
                    <Button
                      type="button"
                      variant="light"
                      mt="xs"
                      onClick={() => void checkDate(date)}
                    >
                      Check available times
                    </Button>
                  </Alert>
                )}
                {!isLoading &&
                  date &&
                  !loadError &&
                  !slotChanged &&
                  availableSlots.length === 0 && (
                    <Alert title="No times available on this date">
                      {nextDate ? (
                        <Button
                          type="button"
                          variant="light"
                          mt="xs"
                          onClick={() => void checkDate(nextDate)}
                        >
                          Show times for {moment(nextDate).format("ddd, MMM D")}
                        </Button>
                      ) : (
                        <Stack gap="xs">
                          <Text size="sm">
                            {searchedThrough
                              ? `No openings through ${moment(searchedThrough).format("MMM D")}.`
                              : "Choose another date from the calendar."}
                          </Text>
                          {searchedThrough && searchedThrough < maxDate && (
                            <Button
                              type="button"
                              variant="light"
                              style={{ alignSelf: "start" }}
                              onClick={() => void checkDate(date, searchedThrough)}
                            >
                              Look for later dates
                            </Button>
                          )}
                        </Stack>
                      )}
                    </Alert>
                  )}
              </div>
              {isLoading ? (
                <SkeletonStatus label="Checking availability">
                  <Stack gap="xs">
                    <Skeleton height={16} width={105} />
                    <Group gap="xs">
                      {[0, 1, 2].map((slot) => (
                        <Skeleton key={slot} height={46} width={100} radius="md" />
                      ))}
                    </Group>
                  </Stack>
                </SkeletonStatus>
              ) : availableSlots.length > 0 ? (
                <Radio.Group
                  label="Available times"
                  name={field.name}
                  value={field.value}
                  error={errors.scheduleTime?.message}
                  required
                  onChange={(value) => {
                    field.onChange(value);
                    const slot = availableSlots.find((item) => item.value === value);
                    setValue("scheduleNote", slot?.note ?? null, { shouldDirty: true });
                  }}
                >
                  <Group gap="xs" mt="xs">
                    {availableSlots.map((slot, index) => (
                      <Radio.Card
                        key={slot.value}
                        value={slot.value}
                        radius="md"
                        p="sm"
                        ref={index === 0 ? field.ref : undefined}
                      >
                        <Group gap="xs" wrap="nowrap">
                          <Radio.Indicator />
                          <Text size="sm" fw={600}>
                            {slot.label}
                          </Text>
                        </Group>
                      </Radio.Card>
                    ))}
                  </Group>
                </Radio.Group>
              ) : errors.scheduleTime ? (
                <Text size="sm" c="red" role="alert">
                  {errors.scheduleTime.message}
                </Text>
              ) : null}
            </Stack>
          )}
        />

        {note && <Alert title="About this time">{note}</Alert>}
      </Stack>
    </Paper>
  );
};

export default Schedule;
