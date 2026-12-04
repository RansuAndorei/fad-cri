import { insertError } from "@/app/actions";
import { SkeletonStatus } from "@/app/components/Skeletons/Skeletons";
import { useUserData } from "@/stores/useUserStore";
import { ROW_PER_PAGE, TIME_ZONE } from "@/utils/constants";
import { isAppError } from "@/utils/functions";
import { supabaseClient } from "@/utils/supabase/client";
import { DashboardClientType, DashboardTypeType, StackedBarChartDataType } from "@/utils/types";
import { Box, Flex, Paper, Skeleton, Stack } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import moment from "moment-timezone";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  fetchAppointmentStatusCount,
  fetchAppointmentStatusMonthlyCount,
  fetchDashboardClientList,
  fetchDashboardTypeList,
} from "../../actions";
import { RadialChartData } from "../Chart/RadialChart";
import AppointmentStatusTracker from "./AppointmentStatusTracker";
import ClientTable from "./ClientTable/ClientTable";
import MonthlyStatistics from "./MonthlyStatistics";
import TypeTable from "./TypeTable/TypeTable";

type Props = {
  startDateFilter: string;
  endDateFilter: string;
};

const Overview = ({ startDateFilter, endDateFilter }: Props) => {
  const pathname = usePathname();
  const userData = useUserData();

  const [isFetchingTotalAppointments, setIsFetchingTotalAppointments] = useState(true);
  const [isFetchingClient, setIsFetchingClient] = useState(true);
  const [isFetchingType, setIsFetchingType] = useState(true);

  const [appointmentStatusCount, setAppointmentStatusCount] = useState<RadialChartData[] | null>(
    null,
  );
  const [totalAppointmentCount, setTotalAppointmentCount] = useState(0);
  const [clientList, setClientList] = useState<DashboardClientType[]>([]);
  const [clientOffset, setClientOffset] = useState(0);
  const [isClientFetchable, setIsClientFetchable] = useState(true);

  const [typeList, setTypeList] = useState<DashboardTypeType[]>([]);
  const [typeOffset, setTypeOffset] = useState(0);
  const [isTypeFetchable, setIsTypeFetchable] = useState(true);

  const [monthlyChartData, setMonthlyChartData] = useState<StackedBarChartDataType[]>([]);

  useEffect(() => {
    if (!startDateFilter || !endDateFilter || !userData) return;
    let active = true;
    const bounds = {
      startDate: moment.tz(startDateFilter, TIME_ZONE).format(),
      endDate: moment.tz(endDateFilter, TIME_ZONE).endOf("day").format(),
    };
    const fetchOverviewData = async () => {
      try {
        setIsFetchingTotalAppointments(true);
        setIsFetchingClient(true);
        setIsFetchingType(true);

        const [
          { appointmentStatusCountData, totalCount },
          clientList,
          typeList,
          monthlyRequestData,
        ] = await Promise.all([
          fetchAppointmentStatusCount(supabaseClient, bounds),
          fetchDashboardClientList(supabaseClient, { ...bounds, offset: 0, limit: ROW_PER_PAGE }),
          fetchDashboardTypeList(supabaseClient, { ...bounds, offset: 0, limit: ROW_PER_PAGE }),
          fetchAppointmentStatusMonthlyCount(supabaseClient, bounds),
        ]);

        if (!active) return;
        setAppointmentStatusCount(appointmentStatusCountData);
        setTotalAppointmentCount(totalCount);
        setClientList(clientList);
        setTypeList(typeList);
        setMonthlyChartData(monthlyRequestData.data);

        setClientOffset(0);
        setTypeOffset(0);
        setIsClientFetchable(clientList.length === ROW_PER_PAGE);
        setIsTypeFetchable(typeList.length === ROW_PER_PAGE);
      } catch (e) {
        if (!active) return;
        notifications.show({
          message: "Something went wrong. Please try again later.",
          color: "red",
        });
        if (isAppError(e)) {
          await insertError(supabaseClient, {
            errorTableInsert: {
              error_message: e.message,
              error_url: pathname,
              error_function: "fetchOverviewData",
              error_user_email: userData.email,
              error_user_id: userData?.id,
            },
          });
        }
      } finally {
        if (active) {
          setIsFetchingTotalAppointments(false);
          setIsFetchingClient(false);
          setIsFetchingType(false);
        }
      }
    };
    const timer = window.setTimeout(fetchOverviewData, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [startDateFilter, endDateFilter, pathname, userData]);

  const loadMoreClient = async (newOffset: number) => {
    if (!userData) return;
    try {
      setIsFetchingClient(true);
      const newClientList = await fetchDashboardClientList(supabaseClient, {
        offset: newOffset,
        limit: ROW_PER_PAGE,
        startDate: moment.tz(startDateFilter, TIME_ZONE).format(),
        endDate: moment.tz(endDateFilter, TIME_ZONE).endOf("day").format(),
      });
      setClientList((prev) => [...prev, ...newClientList]);

      if (newClientList.length < ROW_PER_PAGE) {
        setIsClientFetchable(false);
      }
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
            error_function: "loadMoreClient",
            error_user_email: userData.email,
            error_user_id: userData?.id,
          },
        });
      }
    } finally {
      setIsFetchingClient(false);
    }
  };

  const loadMoreType = async (newOffset: number) => {
    if (!userData) return;
    try {
      setIsFetchingType(true);
      const newTypeList = await fetchDashboardTypeList(supabaseClient, {
        offset: newOffset,
        limit: ROW_PER_PAGE,
        startDate: moment.tz(startDateFilter, TIME_ZONE).format(),
        endDate: moment.tz(endDateFilter, TIME_ZONE).endOf("day").format(),
      });
      setTypeList((prev) => [...prev, ...newTypeList]);
      if (newTypeList.length < ROW_PER_PAGE) {
        setIsTypeFetchable(false);
      }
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
            error_function: "loadMoreType",
            error_user_email: userData.email,
            error_user_id: userData.id,
          },
        });
      }
    } finally {
      setIsFetchingType(false);
    }
  };

  return (
    <Stack w="100%" align="center" pos="relative">
      <Flex w="100%" align="flex-start" justify="center" gap="md" wrap="wrap">
        <Box h={470} pos="relative" style={{ flex: 1 }} miw={300}>
          {isFetchingTotalAppointments ? (
            <Paper h="100%" withBorder p="lg">
              <SkeletonStatus label="Loading appointment totals">
                <Stack gap="xl">
                  <Skeleton height={24} width="70%" />
                  <Skeleton circle height={175} mx="auto" />
                  <Skeleton height={18} width="85%" />
                  <Skeleton height={18} width="68%" />
                  <Skeleton height={18} width="75%" />
                </Stack>
              </SkeletonStatus>
            </Paper>
          ) : (
            <AppointmentStatusTracker
              data={appointmentStatusCount || []}
              totalAppointmentCount={totalAppointmentCount}
            />
          )}
        </Box>
        <Box h={470} pos="relative" style={{ flex: 1 }} miw={300}>
          <ClientTable
            clientList={clientList.length > 0 ? clientList : []}
            loadMoreClient={loadMoreClient}
            isClientFetchable={isClientFetchable}
            clientOffset={clientOffset}
            setClientOffset={setClientOffset}
            isFetchingClient={isFetchingClient}
            isRefreshing={isFetchingTotalAppointments}
          />
        </Box>
        <Box h={470} pos="relative" style={{ flex: 1 }} miw={300}>
          <TypeTable
            typeList={typeList.length > 0 ? typeList : []}
            loadMoreType={loadMoreType}
            isTypeFetchable={isTypeFetchable}
            typeOffset={typeOffset}
            setTypeOffset={setTypeOffset}
            isFetchingType={isFetchingType}
            isRefreshing={isFetchingTotalAppointments}
          />
        </Box>
      </Flex>

      <Box style={{ flex: 1 }} w="100%" pos="relative">
        {isFetchingTotalAppointments ? (
          <Paper withBorder p="lg">
            <SkeletonStatus label="Loading monthly statistics">
              <Stack>
                <Skeleton height={28} width="40%" />
                <Flex gap="sm" h={{ base: 220, sm: 400 }} align="flex-end">
                  {[32, 55, 43, 78, 66, 89, 56, 70, 49, 62, 70, 55].map((height, index) => (
                    <Skeleton key={index} height={`${height}%`} style={{ flex: 1 }} />
                  ))}
                </Flex>
              </Stack>
            </SkeletonStatus>
          </Paper>
        ) : (
          <MonthlyStatistics
            monthlyChartData={monthlyChartData}
            startDateFilter={startDateFilter}
            endDateFilter={endDateFilter}
          />
        )}
      </Box>
    </Stack>
  );
};

export default Overview;
