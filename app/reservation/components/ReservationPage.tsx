"use client";

import { insertError } from "@/app/actions";
import { fetchBlockedSchedules } from "@/app/admin/schedule/calendar/actions";
import CTASection from "@/app/components/Shared/CTASection/CTASection";
import HeroSection from "@/app/components/Shared/HeroSection/HeroSection";
import {
  DATE_AND_TIME_FORMAT,
  DATE_FORMAT,
  DAYS_OF_THE_WEEK,
  TIME_FORMAT,
} from "@/utils/constants";
import { isAppError } from "@/utils/functions";
import { supabaseClient } from "@/utils/supabase/client";
import {
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Container,
  Divider,
  Grid,
  Group,
  Paper,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Title,
  useComputedColorScheme,
  useMantineTheme,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import {
  IconAlertCircle,
  IconCalendar,
  IconCalendarBolt,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconInfoCircle,
} from "@tabler/icons-react";
import moment, { Moment } from "moment";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchAppointmentPerMonth, fetchScheduleSlot } from "../actions";

type TimeSlot = {
  time: string;
  available: boolean;
  appointmentId?: string;
  note?: string;
};

type DaySchedule = {
  day: Moment;
  slots: TimeSlot[];
};

type Props = {
  maxScheduleDateMonth: number;
  serverTime: string;
};

const ReservationPage = ({ maxScheduleDateMonth, serverTime }: Props) => {
  const { colors } = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();
  const pathname = usePathname();
  const isMobile = useMediaQuery("(max-width: 992px)");
  const slotsRef = useRef<HTMLDivElement | null>(null);

  const isDark = computedColorScheme === "dark";
  const maxMonth = moment(serverTime).add(maxScheduleDateMonth, "months");

  const [selectedDate, setSelectedDate] = useState<Moment | null>(null);
  const [selectedTime, setSelectedTime] = useState<{ time: string; note?: string } | null>(null);
  const [currentMonth, setCurrentMonth] = useState(moment(serverTime));
  const [days, setDays] = useState<DaySchedule[]>([]);
  const [isFetching, setIsFetching] = useState(true);
  const firstWeekday = currentMonth.clone().startOf("month").day();

  const fetchSchedule = useCallback(
    async (signal: AbortSignal) => {
      try {
        const schedules: DaySchedule[] = [];
        const startOfMonth = currentMonth.clone().startOf("month");
        const endOfMonth = currentMonth.clone().endOf("month");
        const day = startOfMonth.clone();

        const formattedStartOfMonth = startOfMonth.format(DATE_AND_TIME_FORMAT);
        const formattedEndOfMonth = endOfMonth.format(DATE_AND_TIME_FORMAT);

        const [slotsData, appointmentsData, blockedSchedule] = await Promise.all([
          fetchScheduleSlot(supabaseClient),
          fetchAppointmentPerMonth(supabaseClient, {
            startOfMonth: formattedStartOfMonth,
            endOfMonth: formattedEndOfMonth,
          }),
          fetchBlockedSchedules(supabaseClient, {
            startDate: formattedStartOfMonth,
            endDate: formattedEndOfMonth,
          }),
        ]);

        const isBlocked = (date: string, slotTime: string) => {
          return blockedSchedule.some((blocked) => {
            if (blocked.blocked_schedule_date !== date) return false;
            if (!blocked.blocked_schedule_time) return true;
            return blocked.blocked_schedule_time === slotTime;
          });
        };

        while (day.isSameOrBefore(endOfMonth, "day")) {
          const isPast = day.isSameOrBefore(moment(serverTime), "day");

          const dayName = day.format("dddd").toUpperCase();
          const daySlots = slotsData?.filter((s) => s.schedule_slot_day === dayName) || [];

          const bookedTimes =
            appointmentsData
              ?.filter((a) => moment(a.appointment_schedule).isSame(day, "day"))
              .map((a) => moment(a.appointment_schedule).format(TIME_FORMAT)) || [];

          const slots: TimeSlot[] = !isPast
            ? daySlots.map((s) => ({
                time: s.schedule_slot_time,
                available:
                  !bookedTimes.includes(s.schedule_slot_time) &&
                  !isBlocked(day.format(DATE_FORMAT), s.schedule_slot_time),
                appointmentId: undefined,
                note: s.schedule_slot_note || "",
              }))
            : [];

          schedules.push({ day: day.clone(), slots });
          day.add(1, "day");
        }
        if (!signal.aborted) setDays(schedules);
      } catch (e) {
        if (signal.aborted) return;
        notifications.show({
          message: "Something went wrong. Please try again later.",
          color: "red",
        });
        if (isAppError(e)) {
          await insertError(supabaseClient, {
            errorTableInsert: {
              error_message: e.message,
              error_url: pathname,
              error_function: "fetchSchedule",
            },
          });
        }
      } finally {
        if (!signal.aborted) setIsFetching(false);
      }
    },
    [currentMonth, pathname, serverTime],
  );

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) void fetchSchedule(controller.signal);
    });
    return () => controller.abort();
  }, [fetchSchedule]);

  const handleMonthChange = (direction: "prev" | "next") => {
    setIsFetching(true);
    setDays([]);
    setSelectedDate(null);
    setCurrentMonth((prev) =>
      direction === "prev" ? prev.clone().subtract(1, "month") : prev.clone().add(1, "month"),
    );
  };

  const handleDateSelect = (day: Moment) => {
    setSelectedDate(day);
    setSelectedTime(null);

    setTimeout(() => {
      if (slotsRef.current) {
        slotsRef.current.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
        slotsRef.current.focus();
      }
    }, 0);
  };

  const handleTimeSelect = (time: string, note?: string) => {
    setSelectedTime({ time, note });
  };

  const selectedDaySlots = useMemo(() => {
    if (!selectedDate) return [];
    const daySchedule = days.find((d) => d.day.isSame(selectedDate, "day"));
    return daySchedule?.slots || [];
  }, [selectedDate, days]);

  const getSlotColor = (available: number, total: number) => {
    const percentage = (available / total) * 100;
    if (percentage === 0 || total === 0) return "dark";
    if (percentage <= 24) return "red";
    if (percentage <= 49) return "orange";
    if (percentage <= 74) return "yellow";
    return "green";
  };

  return (
    <Box
      style={{
        minHeight: "100vh",
        background: `linear-gradient(135deg, ${
          isDark ? colors.dark[6] : colors.gray[1]
        } 0%, ${isDark ? colors.gray[6] : colors.gray[2]} 100%)`,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <Container size="xl" py={isMobile ? "xl" : 80}>
        <Stack gap={50}>
          {/* Hero Section */}
          <Stack align="center">
            <HeroSection
              icon={IconCalendar}
              badgeLabel="Book Appointment"
              title="Make a Reservation"
              description="Choose your service, pick a date and time, and book your appointment in just a few
            simple steps."
            />
          </Stack>

          {/* Calendar Section */}
          <Paper p={{ base: "xs", md: 60 }} radius={isMobile ? "md" : "xl"} shadow="lg">
            <Box>
              <Stack align="center" mb={40}>
                <Title order={2}>Pick Date & Time</Title>
                <Text c="dimmed" ta="center">
                  Choose your preferred appointment slot
                </Text>
              </Stack>

              {/* Calendar Month Navigation */}
              <Card withBorder radius="md" mb="lg">
                <Grid gutter="xs" justify="center" align="center" style={{ textAlign: "center" }}>
                  <Grid.Col
                    span={{ base: 12, xs: 12, sm: 12, md: 4 }}
                    style={{ display: "flex", justifyContent: "center" }}
                  >
                    <Button
                      variant="light"
                      leftSection={<IconChevronLeft size={16} />}
                      onClick={() => handleMonthChange("prev")}
                      disabled={isFetching || currentMonth.isSame(moment(serverTime), "month")}
                      style={{ minWidth: 200 }}
                    >
                      Previous
                    </Button>
                  </Grid.Col>

                  <Grid.Col
                    span={{ base: 12, xs: 12, sm: 12, md: 4 }}
                    style={{ display: "flex", justifyContent: "center" }}
                  >
                    <Title order={3}>{currentMonth.format("MMMM YYYY")}</Title>
                  </Grid.Col>

                  <Grid.Col
                    span={{ base: 12, xs: 12, sm: 12, md: 4 }}
                    style={{ display: "flex", justifyContent: "center" }}
                  >
                    <Button
                      variant="light"
                      rightSection={<IconChevronRight size={16} />}
                      onClick={() => handleMonthChange("next")}
                      disabled={isFetching || currentMonth.isSame(maxMonth, "month")}
                      style={{ minWidth: 200 }}
                    >
                      Next
                    </Button>
                  </Grid.Col>
                </Grid>
              </Card>

              <SimpleGrid cols={7} spacing={{ base: 4, sm: "xs" }} mb="xl" aria-busy={isFetching}>
                {DAYS_OF_THE_WEEK.map((day) => (
                  <Text key={day} ta="center" fw={600} c="dimmed" size={isMobile ? "xs" : "sm"}>
                    {isMobile ? day.slice(0, 3) : day}
                  </Text>
                ))}

                {Array.from({ length: firstWeekday }, (_, index) => (
                  <Box key={`offset-${index}`} aria-hidden />
                ))}

                {isFetching &&
                  Array.from({ length: currentMonth.daysInMonth() }, (_, index) => (
                    <Skeleton key={`loading-${index}`} h={{ base: 58, md: 80 }} aria-hidden />
                  ))}

                {!isFetching &&
                  days.map(({ day, slots }) => {
                    const isPast = day.isSameOrBefore(moment(serverTime), "day");
                    const isSelected = selectedDate?.isSame(day, "day");
                    const hasSlots = slots.length > 0;
                    const availableSlots = slots.filter((s) => s.available).length;
                    const slotLabel = `${availableSlots} ${availableSlots === 1 ? "slot" : "slots"}`;

                    return (
                      <Card
                        key={day.format(DATE_FORMAT)}
                        component="button"
                        type="button"
                        disabled={!hasSlots || isPast}
                        aria-pressed={isSelected}
                        aria-label={day.format("dddd, MMMM D, YYYY")}
                        withBorder
                        radius="md"
                        p={{ base: 2, sm: "xs" }}
                        mih={{ base: 58, md: 80 }}
                        w="100%"
                        style={{
                          opacity: isPast ? 0.45 : 1,
                          cursor: hasSlots && !isPast ? "pointer" : "not-allowed",
                          borderColor: isSelected
                            ? isDark
                              ? colors.gray[4]
                              : colors.dark[5]
                            : undefined,
                          boxShadow: isSelected ? "inset 0 0 0 1px currentColor" : undefined,
                          background: isSelected
                            ? "rgba(180, 180, 180, 0.1)"
                            : isDark
                              ? colors["dark"][7]
                              : "white",
                        }}
                        onClick={() => handleDateSelect(day)}
                      >
                        <Stack gap={4} align="center" justify="center" h="100%">
                          <Text fw={600} ta="center" size={isMobile ? "xs" : "md"}>
                            {day.format("D")}
                          </Text>
                          {!isPast && (
                            <Badge
                              size="xs"
                              color={getSlotColor(availableSlots, slots.length)}
                              variant="light"
                              maw="100%"
                              title={slotLabel}
                            >
                              {isMobile ? availableSlots : slotLabel}
                            </Badge>
                          )}
                        </Stack>
                      </Card>
                    );
                  })}
              </SimpleGrid>

              {/* Time Slots */}
              {selectedDate && (
                <Box ref={slotsRef} tabIndex={-1}>
                  <Divider mb="lg" />
                  <Group align="center" mb="md" gap="xs">
                    <Text>Available slots for </Text>
                    <Text fw="bold">{selectedDate.format("MMMM D, YYYY")}</Text>
                  </Group>

                  {selectedDaySlots.length === 0 ? (
                    <Alert icon={<IconAlertCircle />} color="yellow">
                      No available time slots for this date. Please select another date.
                    </Alert>
                  ) : (
                    <SimpleGrid
                      cols={{ base: 2, sm: 3, md: 4, lg: 5 }}
                      spacing={isMobile ? 4 : "sm"}
                    >
                      {selectedDaySlots.map((slot) => (
                        <Button
                          key={slot.time}
                          variant={selectedTime?.time === slot.time ? "filled" : "light"}
                          disabled={!slot.available}
                          onClick={() => slot.available && handleTimeSelect(slot.time, slot.note)}
                          leftSection={<IconClock size={16} />}
                          styles={{
                            label: {
                              textDecoration: !slot.available ? "line-through" : "none",
                            },
                          }}
                          color={isDark ? "dark.1" : "dark"}
                          size={isMobile ? "sm" : "md"}
                        >
                          {moment(slot.time, TIME_FORMAT).format("hh:mm A")}
                        </Button>
                      ))}
                    </SimpleGrid>
                  )}

                  {selectedTime?.note ? (
                    <Alert
                      icon={<IconInfoCircle size={16} />}
                      title="Additional Information"
                      color="blue"
                      radius="md"
                      variant="light"
                      mt="sm"
                    >
                      {selectedTime.note}
                    </Alert>
                  ) : null}
                </Box>
              )}
            </Box>
          </Paper>

          {/* CTA Section */}
          <CTASection
            icon={IconCalendarBolt}
            title="Let's get your nails scheduled!"
            description="Spotted the perfect slot? Let’s lock in your gorgeous nails!"
          />
        </Stack>
      </Container>
    </Box>
  );
};

export default ReservationPage;
