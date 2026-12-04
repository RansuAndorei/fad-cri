import { SkeletonStatus } from "@/app/components/Skeletons/Skeletons";
import { ROW_PER_PAGE } from "@/utils/constants";
import { DashboardTypeType } from "@/utils/types";
import { Box, Center, Group, Paper, ScrollArea, Skeleton, Stack, Text, Title } from "@mantine/core";
import { IconTrophyFilled } from "@tabler/icons-react";
import { Dispatch, SetStateAction, useCallback, useRef } from "react";
import TypeItem from "./TypeItem";

type Props = {
  typeList: DashboardTypeType[];
  loadMoreType: (page: number) => void;
  isTypeFetchable: boolean;
  typeOffset: number;
  setTypeOffset: Dispatch<SetStateAction<number>>;
  isFetchingType: boolean;
  isRefreshing: boolean;
};

const TypeTable = ({
  typeList,
  loadMoreType,
  isTypeFetchable,
  typeOffset,
  setTypeOffset,
  isFetchingType,
  isRefreshing,
}: Props) => {
  const viewportRef = useRef<HTMLDivElement>(null);

  const handleScroll = useCallback(() => {
    if (!isTypeFetchable || isFetchingType) return;
    const viewport = viewportRef.current;
    if (!viewport) return;

    const { scrollTop, scrollHeight, clientHeight } = viewport;
    const isAtBottom = scrollTop + clientHeight >= scrollHeight - 10;

    if (isAtBottom) {
      const newClientOffset = typeOffset + ROW_PER_PAGE + 1;
      loadMoreType(newClientOffset);
      setTypeOffset(newClientOffset);
    }
  }, [isTypeFetchable, typeOffset, loadMoreType, setTypeOffset, isFetchingType]);

  return (
    <Paper w={{ base: "100%" }} h={470} withBorder>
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
        <Title order={4}>Top Type</Title>
      </Group>

      <ScrollArea onScrollCapture={handleScroll} h={410} viewportRef={viewportRef}>
        <Stack p="lg" mb="sm" gap={32}>
          {isRefreshing ? (
            <SkeletonStatus label="Loading top service types">
              <Stack gap={32}>
                {[0, 1, 2, 3].map((row) => (
                  <Skeleton key={row} height={44} />
                ))}
              </Stack>
            </SkeletonStatus>
          ) : typeList.length > 0 ? (
            typeList.map((type) => {
              return (
                <Box key={type.typeLabel}>
                  <TypeItem type={type} />
                </Box>
              );
            })
          ) : (
            <Center h={175}>
              <Text fs="xl" c="dimmed" fw={600}>
                No data to display
              </Text>
            </Center>
          )}
          {isFetchingType && !isRefreshing && (
            <SkeletonStatus label="Loading more service types">
              <Skeleton height={44} />
            </SkeletonStatus>
          )}
        </Stack>
      </ScrollArea>
    </Paper>
  );
};

export default TypeTable;
