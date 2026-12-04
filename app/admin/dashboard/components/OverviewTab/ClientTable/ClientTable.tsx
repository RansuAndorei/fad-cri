import { SkeletonStatus } from "@/app/components/Skeletons/Skeletons";
import { ROW_PER_PAGE } from "@/utils/constants";
import { DashboardClientType } from "@/utils/types";
import { Box, Center, Group, Paper, ScrollArea, Skeleton, Stack, Text, Title } from "@mantine/core";
import { IconTrophyFilled } from "@tabler/icons-react";
import { Dispatch, SetStateAction, useCallback, useRef } from "react";
import ClientItem from "./ClientItem";

type Props = {
  clientList: DashboardClientType[];
  loadMoreClient: (page: number) => void;
  isClientFetchable: boolean;
  clientOffset: number;
  setClientOffset: Dispatch<SetStateAction<number>>;
  isFetchingClient: boolean;
  isRefreshing: boolean;
};

const ClientTable = ({
  clientList,
  loadMoreClient,
  isClientFetchable,
  clientOffset,
  setClientOffset,
  isFetchingClient,
  isRefreshing,
}: Props) => {
  const viewportRef = useRef<HTMLDivElement>(null);

  const handleScroll = useCallback(() => {
    if (!isClientFetchable || isFetchingClient) return;
    const viewport = viewportRef.current;
    if (!viewport) return;

    const { scrollTop, scrollHeight, clientHeight } = viewport;
    const isAtBottom = scrollTop + clientHeight >= scrollHeight - 10;

    if (isAtBottom) {
      const newClientOffset = clientOffset + ROW_PER_PAGE + 1;
      loadMoreClient(newClientOffset);
      setClientOffset(newClientOffset);
    }
  }, [isClientFetchable, clientOffset, loadMoreClient, setClientOffset, isFetchingClient]);

  return (
    <Paper w={{ base: "100%" }} withBorder>
      <Group
        p="md"
        gap="xs"
        style={{
          borderBottom: "0.0625rem solid #dee2e6",
        }}
      >
        <Center c="green">
          <IconTrophyFilled />
        </Center>
        <Title order={4}>Top Client</Title>
      </Group>

      <ScrollArea onScrollCapture={handleScroll} h={410} viewportRef={viewportRef}>
        <Stack p="lg" mb="sm" gap={32}>
          {isRefreshing ? (
            <SkeletonStatus label="Loading top clients">
              <Stack gap={32}>
                {[0, 1, 2, 3].map((row) => (
                  <Skeleton key={row} height={44} />
                ))}
              </Stack>
            </SkeletonStatus>
          ) : clientList.length > 0 ? (
            clientList.map((client) => (
              <Box key={client.userData.userId}>
                <ClientItem client={client} />
              </Box>
            ))
          ) : (
            <Center h={175}>
              <Text fs="xl" c="dimmed" fw={600}>
                No data to display
              </Text>
            </Center>
          )}
          {isFetchingClient && !isRefreshing && (
            <SkeletonStatus label="Loading more clients">
              <Skeleton height={44} />
            </SkeletonStatus>
          )}
        </Stack>
      </ScrollArea>
    </Paper>
  );
};

export default ClientTable;
