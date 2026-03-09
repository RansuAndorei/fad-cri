import { insertError } from "@/app/actions";
import { useUserData } from "@/stores/useUserStore";
import { ROW_PER_PAGE } from "@/utils/constants";
import { isAppError } from "@/utils/functions";
import { supabaseClient } from "@/utils/supabase/client";
import { DashboardClientType, DashboardTypeType, StackedBarChartDataType } from "@/utils/types";
import { Box, Flex, LoadingOverlay, Stack } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import moment from "moment";
import { usePathname } from "next/navigation";
import { Dispatch, SetStateAction, useEffect, useState } from "react";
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
  startDateFilter: Date | null;
  endDateFilter: Date | null;
  selectedDays: string | null;
  setIsFetching: Dispatch<SetStateAction<boolean>>;
};

const Overview = ({ startDateFilter, endDateFilter, selectedDays, setIsFetching }: Props) => {
  const pathname = usePathname();
  const userData = useUserData();

  const [isFetchingTotalAppointments, setIsFetchingTotalAppointments] = useState(true);
  const [isFetchingClient, setIsFetchingClient] = useState(true);
  const [isFetchingType, setIsFetchingType] = useState(true);
  const [isFetchingMonthlyStatistics, setIsFetchingMonthlyStatistics] = useState(false);

  const [appointmentStatusCount, setAppointmentStatusCount] = useState<RadialChartData[] | null>(
    null,
  );
  const [totalAppointmentCount, setTotalAppointmentCount] = useState(0);
  const [clientList, setClientList] = useState<DashboardClientType[]>([]);
  const [clientOffset, setClientOffset] = useState(0);
  const [isClientFetchable, setIsClientFetchable] = useState(true);

  const [totalTypeCount, setTotalTypeCount] = useState(0);
  const [typeList, setTypeList] = useState<DashboardTypeType[]>([]);
  const [typeOffset, setTypeOffset] = useState(0);
  const [isTypeFetchable, setIsTypeFetchable] = useState(true);

  const [monthlyChartData, setMonthlyChartData] = useState<StackedBarChartDataType[]>([]);

  useEffect(() => {
    if (!startDateFilter || !endDateFilter || !userData) return;
    const fetchOverviewData = async () => {
      endDateFilter?.setHours(23, 59, 59, 999);

      try {
        setIsFetching(true);
        setIsFetchingTotalAppointments(true);
        setIsFetchingClient(true);
        setIsFetchingMonthlyStatistics(true);

        const [
          { appointmentStatusCountData, totalCount },
          clientList,
          typeList,
          monthlyRequestData,
        ] = await Promise.all([
          fetchAppointmentStatusCount(supabaseClient, {
            startDate: moment(startDateFilter).format(),
            endDate: moment(endDateFilter).format(),
          }),
          fetchDashboardClientList(supabaseClient, {
            offset: clientOffset,
            limit: ROW_PER_PAGE,
            startDate: moment(startDateFilter).format(),
            endDate: moment(endDateFilter).format(),
          }),
          fetchDashboardTypeList(supabaseClient, {
            offset: typeOffset,
            limit: ROW_PER_PAGE,
            startDate: moment(startDateFilter).format(),
            endDate: moment(endDateFilter).format(),
          }),
          fetchAppointmentStatusMonthlyCount(supabaseClient, {
            startDate: moment(startDateFilter).format(),
            endDate: moment(endDateFilter).format(),
          }),
        ]);

        setAppointmentStatusCount(appointmentStatusCountData);
        setTotalAppointmentCount(totalCount);
        setTotalTypeCount(totalTypeCount);
        setClientList(clientList);
        setTypeList(typeList);
        setMonthlyChartData(monthlyRequestData.data);

        if (clientList.length < ROW_PER_PAGE) {
          setIsClientFetchable(false);
        }
        if (typeList.length < ROW_PER_PAGE) {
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
              error_function: "fetchOverviewData",
              error_user_email: userData.email,
              error_user_id: userData?.id,
            },
          });
        }
      } finally {
        setIsFetching(false);
        setIsFetchingTotalAppointments(false);
        setIsFetchingClient(false);
        setIsFetchingType(false);
        setIsFetchingMonthlyStatistics(false);
      }
    };
    fetchOverviewData();
  }, [selectedDays, startDateFilter, endDateFilter]);

  const loadMoreClient = async (newOffset: number) => {
    if (!userData) return;
    try {
      setIsFetchingClient(true);
      const newClientList = await fetchDashboardClientList(supabaseClient, {
        offset: newOffset,
        limit: ROW_PER_PAGE,
        startDate: moment(startDateFilter).format(),
        endDate: moment(endDateFilter).format(),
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
        startDate: moment(startDateFilter).format(),
        endDate: moment(endDateFilter).format(),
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
          <LoadingOverlay
            visible={isFetchingTotalAppointments}
            loaderProps={{ type: "bars" }}
            overlayProps={{ blur: 0, opacity: 0.5 }}
          />

          <AppointmentStatusTracker
            data={appointmentStatusCount || []}
            totalAppointmentCount={totalAppointmentCount}
          />
        </Box>
        <Box h={470} pos="relative" style={{ flex: 1 }} miw={300}>
          <LoadingOverlay
            visible={isFetchingClient}
            loaderProps={{ type: "bars" }}
            overlayProps={{ blur: 0, opacity: 0.5 }}
          />
          <ClientTable
            clientList={clientList.length > 0 ? clientList : []}
            loadMoreClient={loadMoreClient}
            isClientFetchable={isClientFetchable}
            clientOffset={clientOffset}
            setClientOffset={setClientOffset}
            isFetchingClient={isFetchingClient}
          />
        </Box>
        <Box h={470} pos="relative" style={{ flex: 1 }} miw={300}>
          <LoadingOverlay
            visible={isFetchingType}
            loaderProps={{ type: "bars" }}
            overlayProps={{ blur: 0, opacity: 0.5 }}
          />
          <TypeTable
            typeList={typeList.length > 0 ? typeList : []}
            loadMoreType={loadMoreType}
            isTypeFetchable={isTypeFetchable}
            typeOffset={typeOffset}
            setTypeOffset={setTypeOffset}
            isFetchingType={isFetchingType}
          />
        </Box>
      </Flex>

      <Box style={{ flex: 1 }} w="100%" pos="relative">
        <LoadingOverlay
          visible={isFetchingMonthlyStatistics}
          loaderProps={{ type: "bars" }}
          overlayProps={{ blur: 0, opacity: 0.5 }}
        />
        <MonthlyStatistics
          monthlyChartData={monthlyChartData}
          startDateFilter={startDateFilter}
          endDateFilter={endDateFilter}
        />
      </Box>
    </Stack>
  );
};

export default Overview;
