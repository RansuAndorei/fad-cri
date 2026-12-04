import { TIME_ZONE } from "@/utils/constants";
import { statusToColorHex } from "@/utils/functions";
import { MonthlySalesDataTypeWithTotal } from "@/utils/types";
import { Box, Center, Flex, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { IconChartBar, IconSquareRoundedFilled } from "@tabler/icons-react";
import { capitalize } from "lodash";
import moment from "moment-timezone";
import { useState } from "react";
import StackedBarChart from "../Chart/StackedBarChart";

type Props = {
  startDateFilter: string;
  endDateFilter: string;
  monthlyChartData: MonthlySalesDataTypeWithTotal["data"];
};

const statusList = ["PENDING", "SCHEDULED", "COMPLETED", "CANCELLED"];

const MonthlyStatistics = ({ startDateFilter, endDateFilter, monthlyChartData }: Props) => {
  const [selectedFilter, setSelectedFilter] = useState<string[]>([]);

  const filterChart = (status: string) =>
    setSelectedFilter((previous) =>
      previous.includes(status)
        ? previous.filter((filter) => filter !== status)
        : [...previous, status],
    );
  const chartData = monthlyChartData.map((month) => ({
    ...month,
    pending: selectedFilter.includes("PENDING") ? 0 : month.pending,
    scheduled: selectedFilter.includes("SCHEDULED") ? 0 : month.scheduled,
    completed: selectedFilter.includes("COMPLETED") ? 0 : month.completed,
    cancelled: selectedFilter.includes("CANCELLED") ? 0 : month.cancelled,
  }));

  const startDate = moment.tz(startDateFilter, TIME_ZONE).format("MMM D, YYYY");
  const endDate = moment.tz(endDateFilter, TIME_ZONE).format("MMM D, YYYY");
  const xAxisChartLabel = startDate === endDate ? startDate : `${startDate} to ${endDate}`;

  return (
    <Paper w="100%" h="100%" p="lg" withBorder style={{ flex: 1 }}>
      <Stack>
        <Group gap="apart">
          <Group gap="xs" mb="sm">
            <Center c="green">
              <IconChartBar />
            </Center>
            <Title order={3}>Monthly Statistics</Title>
          </Group>
          <Group fz={14}>
            {statusList.map((status, idx) => (
              <Flex
                key={status + idx}
                gap={4}
                w="fit-content"
                onClick={() => filterChart(status)}
                style={{ cursor: "pointer" }}
              >
                <Box>
                  <IconSquareRoundedFilled color={statusToColorHex(status)} />
                </Box>
                <Text fw={600} td={selectedFilter.includes(status) ? "line-through" : ""}>
                  {capitalize(status)}
                </Text>
              </Flex>
            ))}
          </Group>
        </Group>
        <Box p="xs" w="100%">
          {monthlyChartData.length > 0 ? (
            <StackedBarChart
              data={chartData}
              xAxisLabel={xAxisChartLabel}
              yAxisLabel="No. of Appointments"
            />
          ) : (
            <Center mih={600}>
              <Text size="xl" c="dimmed" fw={600}>
                No data to display
              </Text>
            </Center>
          )}
        </Box>
      </Stack>
    </Paper>
  );
};

export default MonthlyStatistics;
