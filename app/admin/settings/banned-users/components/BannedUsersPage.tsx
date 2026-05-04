"use client";

import { insertError } from "@/app/actions";
import { useUserData } from "@/stores/useUserStore";
import { ROW_PER_PAGE } from "@/utils/constants";
import { isAppError } from "@/utils/functions";
import { supabaseClient } from "@/utils/supabase/client";
import { BannedUserWithUserType, UserTableRow } from "@/utils/types";
import {
  ActionIcon,
  Avatar,
  Badge,
  Box,
  Button,
  ComboboxItem,
  Container,
  Divider,
  Flex,
  Group,
  Modal,
  Paper,
  Select,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
  Tooltip,
  useComputedColorScheme,
  useMantineTheme,
} from "@mantine/core";
import { useDebouncedValue, useDisclosure } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import {
  IconBan,
  IconCheck,
  IconRefresh,
  IconSearch,
  IconShieldOff,
  IconUserOff,
  IconUsers,
  IconX,
} from "@tabler/icons-react";
import { DataTable, DataTableSortStatus } from "mantine-datatable";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { banUser, getBannedUsers, getUsers, unbanUser } from "../actions";

const BannedUsersPage = () => {
  const theme = useMantineTheme();
  const pathname = usePathname();
  const userData = useUserData();
  const computedColorScheme = useComputedColorScheme();
  const isDark = computedColorScheme === "dark";

  const [bannedUsers, setBannedUsers] = useState<BannedUserWithUserType[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [isFetching, setIsFetching] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeCount, setActiveCount] = useState(0);
  const [inactiveCount, setInactiveCount] = useState(0);

  // Pagination
  const [page, setPage] = useState(1);

  // Ban modal
  const [banReason, setBanReason] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [userOptions, setUserOptions] = useState<ComboboxItem[]>([]);
  const [isFetchingUsers, setIsFetchingUsers] = useState(false);
  const [banModalOpened, { open: openBanModal, close: closeBanModal }] = useDisclosure(false);

  // Filters
  const [searchName, setSearchName] = useState("");
  const [searchReason, setSearchReason] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [debouncedName] = useDebouncedValue(searchName, 400);
  const [debouncedReason] = useDebouncedValue(searchReason, 400);

  // Sort
  const [sortStatus, setSortStatus] = useState<DataTableSortStatus<BannedUserWithUserType>>({
    columnAccessor: "banned_user_date_created",
    direction: "desc",
  });

  const fetchBannedUsers = useCallback(
    async (resetPage = false) => {
      if (!userData) return;
      const currentPage = resetPage ? 1 : page;
      if (resetPage) setPage(1);

      try {
        setIsFetching(true);
        const { data, count, activeCount, inactiveCount } = await getBannedUsers(supabaseClient, {
          page: currentPage,
          pageSize: ROW_PER_PAGE,
          searchName: debouncedName,
          searchReason: debouncedReason,
          status: statusFilter,
          sortBy: sortStatus.columnAccessor as string,
          sortDirection: sortStatus.direction,
        });
        setBannedUsers(data);
        setTotalRecords(count);
        setActiveCount(activeCount);
        setInactiveCount(inactiveCount);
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
              error_function: "fetchBannedUsers",
              error_user_email: userData.email,
              error_user_id: userData.id,
            },
          });
        }
      } finally {
        setIsFetching(false);
      }
    },
    [userData, page, debouncedName, debouncedReason, statusFilter, sortStatus, pathname],
  );

  // Fetch on page change
  useEffect(() => {
    fetchBannedUsers();
  }, [page, sortStatus]);

  useEffect(() => {
    fetchBannedUsers(true);
  }, [debouncedName, debouncedReason, statusFilter]);

  const handleOpenBanModal = async () => {
    if (!userData) return;
    try {
      setIsFetchingUsers(true);
      openBanModal();
      const users = await getUsers(supabaseClient);
      setUserOptions(
        users.map((user: UserTableRow) => ({
          value: user.user_id,
          label: `${user.user_first_name} ${user.user_last_name} — ${user.user_email}`,
        })),
      );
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
            error_function: "handleOpenBanModal",
            error_user_email: userData.email,
            error_user_id: userData.id,
          },
        });
      }
    } finally {
      setIsFetchingUsers(false);
    }
  };

  const handleBanUser = async () => {
    if (!userData || !selectedUserId || !banReason.trim()) return;
    try {
      setIsLoading(true);
      await banUser(supabaseClient, {
        userId: selectedUserId,
        bannedByUserId: userData.id,
        reason: banReason.trim(),
      });
      await fetchBannedUsers(true);
      notifications.show({ message: "User banned successfully.", color: "green" });
      closeBanModal();
      setBanReason("");
      setSelectedUserId(null);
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
            error_function: "handleBanUser",
            error_user_email: userData.email,
            error_user_id: userData.id,
          },
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleUnban = async (bannedUserId: string) => {
    if (!userData) return;
    try {
      setIsLoading(true);
      await unbanUser(supabaseClient, {
        bannedUserId,
        unbannedByUserId: userData.id,
      });
      await fetchBannedUsers();
      notifications.show({ message: "User unbanned successfully.", color: "green" });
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
            error_function: "handleUnban",
            error_user_email: userData.email,
            error_user_id: userData.id,
          },
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const unbanModal = (bannedUserId: string, userName: string) =>
    modals.openConfirmModal({
      title: "Confirm Unban",
      children: (
        <Text size="sm">
          Are you sure you want to unban <b>{userName}</b>? They will regain booking access.
        </Text>
      ),
      labels: { confirm: "Unban", cancel: "Cancel" },
      confirmProps: { color: "green" },
      onConfirm: () => handleUnban(bannedUserId),
      centered: true,
    });

  return (
    <Container p={0} maw={1024} h="100%">
      {/* Ban Modal */}
      <Modal
        opened={banModalOpened}
        onClose={() => {
          closeBanModal();
          setBanReason("");
          setSelectedUserId(null);
        }}
        title={<Text fw={700}>Ban User</Text>}
        centered
        radius="md"
      >
        <Stack>
          <Text size="sm" c="dimmed">
            Select a user and provide a reason for banning. They will lose access to booking.
          </Text>
          <Select
            label="User"
            placeholder="Search by name or email"
            data={userOptions}
            value={selectedUserId}
            onChange={setSelectedUserId}
            searchable
            disabled={isFetchingUsers}
            required
          />
          <Textarea
            label="Reason"
            placeholder="e.g. Cancelled appointment with unpaid balance"
            value={banReason}
            onChange={(e) => setBanReason(e.currentTarget.value)}
            minRows={3}
            required
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={closeBanModal}>
              Cancel
            </Button>
            <Button
              color="red"
              leftSection={<IconBan size={14} />}
              onClick={handleBanUser}
              loading={isLoading}
              disabled={!banReason.trim() || !selectedUserId}
            >
              Ban User
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Stack>
        <Group>
          <Box>
            <Title order={2}>Banned Users</Title>
            <Text c="dimmed">Manage user booking restrictions and bans.</Text>
          </Box>
        </Group>

        <Paper p={{ base: "xs", xs: "xl" }} shadow="xl" radius="sm">
          {/* Stats */}
          <Flex mb="lg" wrap="wrap" gap="xs">
            <Paper
              p="md"
              radius="md"
              shadow="sm"
              style={{ border: `2px solid ${theme.colors.blue[1]}`, flex: 1 }}
            >
              <Group gap="xs">
                <IconUsers size={24} style={{ color: theme.colors.blue[6] }} />
                <Box>
                  <Text size="sm" c="dimmed">
                    Total Results
                  </Text>
                  <Text size="xl" fw={700} style={{ color: theme.colors.blue[7] }}>
                    {totalRecords}
                  </Text>
                </Box>
              </Group>
            </Paper>
            <Paper
              p="md"
              radius="md"
              shadow="sm"
              style={{ border: `2px solid ${theme.colors.red[1]}`, flex: 1 }}
            >
              <Group gap="xs">
                <IconUserOff size={24} style={{ color: theme.colors.red[6] }} />
                <Box>
                  <Text size="sm" c="dimmed">
                    Active Bans
                  </Text>
                  <Text size="xl" fw={700} style={{ color: theme.colors.red[7] }}>
                    {activeCount}
                  </Text>
                </Box>
              </Group>
            </Paper>
            <Paper
              p="md"
              radius="md"
              shadow="sm"
              style={{ border: `2px solid ${theme.colors.green[1]}`, flex: 1 }}
            >
              <Group gap="xs">
                <IconCheck size={24} style={{ color: theme.colors.green[6] }} />
                <Box>
                  <Text size="sm" c="dimmed">
                    Unbanned
                  </Text>
                  <Text size="xl" fw={700} style={{ color: theme.colors.green[7] }}>
                    {inactiveCount}
                  </Text>
                </Box>
              </Group>
            </Paper>
          </Flex>

          {/* Table */}
          <Paper
            p="xl"
            radius="md"
            shadow="sm"
            style={{ border: `2px solid ${theme.colors.dark[1]}` }}
          >
            <Flex justify="space-between" mb="md" align="center" wrap="wrap" gap="xs">
              <Flex gap="lg" align="center" wrap="wrap">
                <Box>
                  <Text fw={600} size="lg">
                    Banned Users
                  </Text>
                  <Text size="sm" c="dimmed">
                    View and manage user booking bans
                  </Text>
                </Box>
                <Button
                  leftSection={<IconRefresh size={14} />}
                  variant={isDark ? "filled" : "light"}
                  onClick={() => fetchBannedUsers()}
                  disabled={isFetching}
                >
                  Refresh
                </Button>
              </Flex>
              <Button leftSection={<IconBan size={16} />} color="red" onClick={handleOpenBanModal}>
                Ban User
              </Button>
            </Flex>

            <Divider my="md" />

            {/* Filters */}
            <Flex gap="xs" mb="md" wrap="wrap">
              <TextInput
                placeholder="Search by name"
                leftSection={<IconSearch size={14} />}
                value={searchName}
                onChange={(e) => setSearchName(e.currentTarget.value)}
                rightSection={
                  searchName ? (
                    <ActionIcon variant="subtle" onClick={() => setSearchName("")}>
                      <IconX size={12} />
                    </ActionIcon>
                  ) : null
                }
                style={{ flex: 1, minWidth: 160 }}
              />
              <TextInput
                placeholder="Search by reason"
                leftSection={<IconSearch size={14} />}
                value={searchReason}
                onChange={(e) => setSearchReason(e.currentTarget.value)}
                rightSection={
                  searchReason ? (
                    <ActionIcon variant="subtle" onClick={() => setSearchReason("")}>
                      <IconX size={12} />
                    </ActionIcon>
                  ) : null
                }
                style={{ flex: 1, minWidth: 160 }}
              />
              <Select
                placeholder="Filter by status"
                data={[
                  { value: "banned", label: "Banned" },
                  { value: "unbanned", label: "Unbanned" },
                ]}
                value={statusFilter}
                onChange={setStatusFilter}
                clearable
                style={{ minWidth: 160 }}
              />
            </Flex>

            <DataTable
              columns={[
                {
                  accessor: "banned_user_user_id",
                  title: "User",
                  render: (record) => (
                    <Group gap="xs">
                      <Avatar color="blue" radius="xl" src={record.banned_user.user_avatar}>
                        {record.banned_user.user_first_name[0].toUpperCase()}
                        {record.banned_user.user_last_name[0].toUpperCase()}
                      </Avatar>
                      <Box>
                        <Text size="sm" fw={600}>
                          {[
                            record.banned_user.user_first_name,
                            record.banned_user.user_last_name,
                          ].join(" ")}
                        </Text>
                        <Text size="xs" c="dimmed">
                          {record.banned_user.user_email ?? "—"}
                        </Text>
                      </Box>
                    </Group>
                  ),
                },
                {
                  accessor: "banned_user_reason",
                  title: "Reason",
                  render: (record) => (
                    <Text size="sm" lineClamp={2}>
                      {record.banned_user_reason}
                    </Text>
                  ),
                },
                {
                  accessor: "banned_user_is_active",
                  title: "Status",
                  textAlign: "center",
                  render: (record) => (
                    <Group justify="center">
                      <Badge color={record.banned_user_is_active ? "red" : "green"} variant="light">
                        {record.banned_user_is_active ? "Banned" : "Unbanned"}
                      </Badge>
                    </Group>
                  ),
                },
                {
                  accessor: "banned_user_date_created",
                  title: "Banned On",
                  sortable: true,
                  render: (record) => (
                    <Text size="sm" c="dimmed">
                      {new Date(record.banned_user_date_created).toLocaleDateString()}
                    </Text>
                  ),
                },
                {
                  accessor: "banned_user_unbanned_at",
                  title: "Unbanned On",
                  sortable: true,
                  render: (record) => (
                    <Text size="sm" c="dimmed">
                      {record.banned_user_unbanned_at
                        ? new Date(record.banned_user_unbanned_at).toLocaleDateString()
                        : "—"}
                    </Text>
                  ),
                },
                {
                  accessor: "actions",
                  title: "Actions",
                  textAlign: "center",
                  render: (record) => (
                    <Group gap="xs" justify="center">
                      {record.banned_user_is_active && (
                        <Tooltip label="Unban User">
                          <ActionIcon
                            color="green"
                            variant="light"
                            disabled={isLoading}
                            onClick={() =>
                              unbanModal(
                                record.banned_user_id,
                                [
                                  record.banned_user.user_first_name,
                                  record.banned_user.user_last_name,
                                ].join(" "),
                              )
                            }
                          >
                            <IconShieldOff size={14} />
                          </ActionIcon>
                        </Tooltip>
                      )}
                    </Group>
                  ),
                },
              ]}
              records={bannedUsers}
              idAccessor="banned_user_id"
              minHeight={200}
              highlightOnHover
              sortStatus={sortStatus}
              onSortStatusChange={(s) => {
                setSortStatus(s);
                setPage(1);
              }}
              totalRecords={totalRecords}
              recordsPerPage={ROW_PER_PAGE}
              page={page}
              onPageChange={setPage}
              styles={{
                header: {
                  background: theme.colors.dark[isDark ? 9 : 0],
                  fontWeight: 600,
                  color: theme.colors.dark[isDark ? 0 : 7],
                },
              }}
              fetching={isFetching}
            />
          </Paper>
        </Paper>
      </Stack>
    </Container>
  );
};

export default BannedUsersPage;
