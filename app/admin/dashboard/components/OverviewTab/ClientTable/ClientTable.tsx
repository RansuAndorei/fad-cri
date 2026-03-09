import { ROW_PER_PAGE } from "@/utils/constants";
import { DashboardClientType } from "@/utils/types";
import { Box, Center, Group, Paper, ScrollArea, Stack, Text, Title } from "@mantine/core";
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
};

const ClientTable = ({
  clientList,
  loadMoreClient,
  isClientFetchable,
  clientOffset,
  setClientOffset,
  isFetchingClient,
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
          {clientList.length > 0 ? (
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
        </Stack>
      </ScrollArea>
    </Paper>
  );
};

export default ClientTable;
