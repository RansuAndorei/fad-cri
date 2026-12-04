"use client";

import { insertError } from "@/app/actions";
import { AppointmentCardsSkeleton, TableSkeleton } from "@/app/components/Skeletons/Skeletons";
import { useUserData, useUserIsLoading } from "@/stores/useUserStore";
import { ROW_PER_PAGE, TIME_ZONE } from "@/utils/constants";
import {
  formatDate,
  formatTime,
  formatWordDate,
  isAppError,
  statusToColor,
} from "@/utils/functions";
import { supabaseClient } from "@/utils/supabase/client";
import { AppointmentStatusEnum, AppointmentTableType, SelectDataType } from "@/utils/types";
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Pagination,
  Container,
  Group,
  Paper,
  Stack,
  Text,
  Title,
  useComputedColorScheme,
  useMantineTheme,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconArrowsMaximize, IconCalendarMonth } from "@tabler/icons-react";
import { DataTable, DataTableSortStatus } from "mantine-datatable";
import moment from "moment-timezone";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { fetchAppointmentList } from "../actions";
import AppointmentFilter from "./AppointmentFilter";

export type AppointmentTableFilterType = {
  user: string | null;
  type: string | null;
  status: AppointmentStatusEnum | null;
};

type Props = {
  initialAppointmentList: AppointmentTableType[];
  initialAppointmentListCount: number;
  serviceTypeOptions: string[];
  userList?: SelectDataType[];
  pastOnly?: boolean;
  nextAppointment?: AppointmentTableType | null;
};

const AppointmentListPage = ({
  initialAppointmentList,
  initialAppointmentListCount,
  serviceTypeOptions,
  userList,
  pastOnly = false,
  nextAppointment,
}: Props) => {
  const userData = useUserData();
  const isAccountLoading = useUserIsLoading();
  const pathname = usePathname();
  const { colors } = useMantineTheme();
  const computedColorScheme = useComputedColorScheme();

  const isDark = computedColorScheme === "dark";
  const isAdmin = userList !== undefined;

  const [appointmentList, setAppointmentList] = useState(initialAppointmentList);
  const [appointmentListCount, setAppointmentListCount] = useState(initialAppointmentListCount);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [sortStatus, setSortStatus] = useState<DataTableSortStatus<AppointmentTableType>>({
    columnAccessor: "appointment_schedule",
    direction: "desc",
  });
  const methods = useForm<AppointmentTableFilterType>({
    defaultValues: {
      type: null,
      status: null,
    },
  });
  const { getValues, handleSubmit } = methods;

  const handleFetchAppointmentList = async (
    formData: AppointmentTableFilterType & { page: number },
    sort = sortStatus,
  ) => {
    if (!userData) {
      notifications.show({
        message: "User data is not available. Please refresh the page.",
        color: "red",
      });
      return;
    }
    try {
      setIsLoading(true);
      const { type, status, page, user } = formData;

      const { data, count } = await fetchAppointmentList(supabaseClient, {
        page,
        limit: ROW_PER_PAGE,
        sortStatus: sort,
        userId: userData.id,
        type,
        status,
        user: isAdmin ? user : null,
        pastOnly,
      });
      setAppointmentList(data);
      setAppointmentListCount(count);
    } catch (e) {
      if (isAppError(e)) {
        await insertError(supabaseClient, {
          errorTableInsert: {
            error_message: e.message,
            error_url: pathname,
            error_function: "handleFetchAppointmentList",
            error_user_email: userData.email,
            error_user_id: userData.id,
          },
        });
      }
      notifications.show({
        message: "Something went wrong. Please try again later.",
        color: "red",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePagination = async (newPage: number) => {
    if (page === newPage) return;
    setPage(newPage);
    const values = getValues();
    await handleFetchAppointmentList({ ...values, page: newPage });
  };

  const onSubmit = async (data: AppointmentTableFilterType) => {
    setPage(1);
    await handleFetchAppointmentList({ ...data, page: 1 });
  };

  const handleRefresh = async () => {
    const values = getValues();
    setPage(1);
    await handleFetchAppointmentList({ ...values, page: 1 });
  };

  return (
    <Container py="xl">
      <Stack gap="xs">
        <Group mb="md" wrap="nowrap">
          <IconCalendarMonth color="gray" />
          <Title order={2}>{isAdmin ? "Appointment List" : "My appointments"}</Title>
        </Group>
        {!isAdmin && (
          <Group gap="xs" mb="md">
            <Button
              component={Link}
              href="/user/appointment"
              variant={pastOnly ? "default" : "filled"}
              aria-current={!pastOnly ? "page" : undefined}
            >
              All appointments
            </Button>
            <Button
              component={Link}
              href="/user/appointment?view=past"
              variant={pastOnly ? "filled" : "default"}
              aria-current={pastOnly ? "page" : undefined}
            >
              Past appointments
            </Button>
          </Group>
        )}
        {!isAdmin && nextAppointment && (
          <Box hiddenFrom="md" mb="md">
            <Title order={3} mb="xs">
              Next appointment
            </Title>
            <CustomerAppointmentCard appointment={nextAppointment} featured />
          </Box>
        )}
        <Paper shadow="xl" withBorder p={{ base: "xs", xs: "xl" }}>
          <Stack gap="sm">
            <FormProvider {...methods}>
              <form onSubmit={handleSubmit(onSubmit)}>
                <AppointmentFilter
                  handleRefresh={handleRefresh}
                  isLoading={isLoading || isAccountLoading}
                  serviceTypeOptions={serviceTypeOptions}
                  userList={userList}
                />
              </form>
            </FormProvider>
            {!isAdmin && (
              <Stack hiddenFrom="md" gap="sm">
                <Title order={3} size="h4">
                  {pastOnly ? "Appointment history" : "Appointment list"}
                </Title>
                {isLoading ? (
                  <AppointmentCardsSkeleton />
                ) : appointmentList.length === 0 ? (
                  <Text c="dimmed">No appointments found.</Text>
                ) : (
                  appointmentList.map((appointment) => (
                    <CustomerAppointmentCard
                      key={appointment.appointment_id}
                      appointment={appointment}
                    />
                  ))
                )}
                {appointmentListCount > ROW_PER_PAGE && (
                  <Pagination
                    total={Math.ceil(appointmentListCount / ROW_PER_PAGE)}
                    value={page}
                    onChange={handlePagination}
                    disabled={isLoading || isAccountLoading}
                    size="sm"
                    siblings={0}
                    boundaries={1}
                  />
                )}
              </Stack>
            )}
            <Box visibleFrom={isAdmin ? undefined : "md"}>
              {isLoading ? (
                <TableSkeleton
                  label="Loading appointments"
                  columns={isAdmin ? 6 : 5}
                  minHeight={400}
                />
              ) : (
                <DataTable<AppointmentTableType>
                  className="custom-appointment-table"
                  minHeight={400}
                  idAccessor="appointment_id"
                  withTableBorder
                  highlightOnHover
                  striped
                  records={appointmentList}
                  totalRecords={appointmentListCount}
                  recordsPerPage={ROW_PER_PAGE}
                  page={page}
                  onPageChange={(nextPage) => {
                    if (!isAccountLoading) void handlePagination(nextPage);
                  }}
                  sortStatus={sortStatus}
                  onSortStatusChange={(sort) => {
                    if (isAccountLoading) return;
                    setSortStatus(sort);
                    setPage(1);
                    void handleFetchAppointmentList({ ...getValues(), page: 1 }, sort);
                  }}
                  styles={{
                    header: {
                      backgroundColor: isDark ? colors.dark[3] : colors.dark[4],
                      color: "white",
                      transition: "background-color 0.2s ease",
                    },
                  }}
                  columns={[
                    ...(isAdmin
                      ? [
                          {
                            accessor: "appointment_user",
                            title: "Name",
                            render: ({ appointment_user }: AppointmentTableType) => {
                              if (!appointment_user) return null;
                              return (
                                <Text>
                                  {[
                                    appointment_user.user_first_name,
                                    appointment_user.user_last_name,
                                  ].join(" ")}
                                </Text>
                              );
                            },
                          },
                        ]
                      : []),
                    {
                      accessor: "appointment_detail.appointment_detail_type",
                      title: "Service Type",
                      render: ({ appointment_detail }) => (
                        <Text>{appointment_detail.appointment_detail_type}</Text>
                      ),
                    },
                    {
                      accessor: "appointment_date_created",
                      title: "Date Created",
                      textAlign: "center",
                      sortable: true,
                      render: ({ appointment_date_created }) => (
                        <Text>{formatDate(new Date(appointment_date_created))}</Text>
                      ),
                    },
                    {
                      accessor: "appointment_status",
                      title: "Appointment Status",
                      textAlign: "center",
                      render: ({ appointment_status }) => (
                        <Badge color={statusToColor(appointment_status)}>
                          {appointment_status}
                        </Badge>
                      ),
                    },
                    {
                      accessor: "appointment_schedule",
                      title: "Date Scheduled",
                      sortable: true,
                      render: ({ appointment_schedule }) => (
                        <Stack gap={0}>
                          <Text>Date: {formatWordDate(new Date(appointment_schedule))}</Text>
                          <Text>Time: {formatTime(new Date(appointment_schedule))}</Text>
                        </Stack>
                      ),
                    },
                    {
                      accessor: "appointment_id",
                      title: "View",
                      textAlign: "center",
                      render: ({ appointment_id }) => (
                        <ActionIcon
                          aria-label="View appointment"
                          component={Link}
                          href={
                            isAdmin
                              ? `/admin/schedule/list/${appointment_id}`
                              : `/user/appointment/${appointment_id}`
                          }
                          variant="light"
                        >
                          <IconArrowsMaximize size={14} />
                        </ActionIcon>
                      ),
                    },
                  ]}
                />
              )}
            </Box>
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
};

function CustomerAppointmentCard({
  appointment,
  featured = false,
}: {
  appointment: AppointmentTableType;
  featured?: boolean;
}) {
  const schedule = moment.tz(appointment.appointment_schedule, TIME_ZONE);
  const pending = appointment.appointment_status === "PENDING";
  return (
    <Paper withBorder radius="md" p="md">
      <Stack gap="xs" align="start">
        <Group justify="space-between" w="100%" gap="xs">
          <Text fw={700}>
            {appointment.appointment_detail?.appointment_detail_type ?? "Appointment"}
          </Text>
          <Badge color={statusToColor(appointment.appointment_status)}>
            {appointment.appointment_status}
          </Badge>
        </Group>
        <Text>
          {schedule.format("ddd, MMM D, YYYY")} · {schedule.format("h:mm A")} Manila time
        </Text>
        <Button
          component={Link}
          href={`/user/appointment/${appointment.appointment_id}`}
          variant={featured ? "filled" : "light"}
        >
          {pending ? "Review booking" : "View appointment"}
        </Button>
      </Stack>
    </Paper>
  );
}

export default AppointmentListPage;
