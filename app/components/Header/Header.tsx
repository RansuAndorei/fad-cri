"use client";

import { insertError } from "@/app/actions";

import { useLoadingActions } from "@/stores/useLoadingStore";
import { useUserData, useUserIsLoading, useUserProfile } from "@/stores/useUserStore";
import { HELP_TAB_LIST, LOGO_DARK, LOGO_LIGHT, TAB_LIST } from "@/utils/constants";
import { isAppError } from "@/utils/functions";
import { supabaseClient } from "@/utils/supabase/client";
import {
  Box,
  Burger,
  Button,
  Center,
  Collapse,
  Divider,
  Drawer,
  Flex,
  Group,
  Menu,
  NavLink,
  ScrollArea,
  Skeleton,
  Stack,
  Text,
  UnstyledButton,
  useComputedColorScheme,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import {
  IconCalendar,
  IconChevronDown,
  IconHelp,
  IconLogout,
  IconSettings,
} from "@tabler/icons-react";
import { startCase, toLower } from "lodash";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ProfileDropdown from "../ProfileDropdown/ProfileDropdown";
import { SkeletonStatus } from "../Skeletons/Skeletons";
import ColorSchemeToggle from "./ColorSchemeToggle";
import classes from "./Header.module.css";

const primaryTabs = TAB_LIST.map((tab) => ({
  ...tab,
  path: toLower(tab.label) === "home" ? "/" : `/${tab.label.split(" ").join("-")}`,
}));

const Header = () => {
  const router = useRouter();
  const pathname = usePathname();
  const userData = useUserData();
  const userProfile = useUserProfile();
  const isAccountLoading = useUserIsLoading();
  const { setIsLoading } = useLoadingActions();
  const computedColorScheme = useComputedColorScheme();

  const [drawerOpened, { toggle: toggleDrawer, close: closeDrawer }] = useDisclosure(false);
  const [opened, setOpened] = useState(false);

  const isDark = computedColorScheme === "dark";
  const isAdmin = userProfile?.user_role === "ADMIN";
  const isOnboarding = pathname === "/user/onboarding";

  useEffect(() => {
    closeDrawer();
  }, [pathname, closeDrawer]);

  const handleLogout = async () => {
    if (!userData) return;
    try {
      setIsLoading(true);
      await supabaseClient.auth.signOut();
      router.push("/");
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
            error_function: "handleLogout",
            error_user_email: userData.email,
            error_user_id: userData.id,
          },
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const helpTabLabelList = HELP_TAB_LIST.map((tab) => `/${tab.label}`);
  const isHomePage =
    primaryTabs.some(({ path }) => path === pathname) || helpTabLabelList.includes(pathname);

  return (
    <Box>
      <header className={classes.header} data-with-divider={isHomePage ? undefined : true}>
        <Group justify="space-between" h="100%">
          <Flex align="center" justify="center" gap="xs">
            <UnstyledButton component={Link} href="/" className={classes.logo}>
              <Image
                alt="logo"
                width={100}
                height={21}
                src={isDark ? LOGO_DARK : LOGO_LIGHT}
                priority
              />
            </UnstyledButton>
            <ColorSchemeToggle />
          </Flex>

          <Group h="100%" gap={0} visibleFrom="sm">
            {primaryTabs.map(({ label, path }) => {
              return (
                <NavLink
                  key={label}
                  component={Link}
                  href={path}
                  label={startCase(label)}
                  active={pathname === path}
                  w="auto"
                  className={classes.link}
                />
              );
            })}
            <Menu trigger="hover" withinPortal>
              <Menu.Target>
                <NavLink
                  label={
                    <Group gap="xs">
                      Help
                      <IconChevronDown size={14} />
                    </Group>
                  }
                  w="auto"
                  className={classes.link}
                  active={helpTabLabelList.includes(pathname)}
                />
              </Menu.Target>

              <Menu.Dropdown>
                {HELP_TAB_LIST.map(({ label, icon }) => {
                  const path = `/${label}`;
                  return (
                    <Menu.Item key={label} component={Link} href={path} leftSection={icon}>
                      {startCase(label)}
                    </Menu.Item>
                  );
                })}
              </Menu.Dropdown>
            </Menu>
          </Group>

          {isAccountLoading ? (
            <Box visibleFrom="sm">
              <SkeletonStatus label="Loading account">
                <Group gap="xs" wrap="nowrap">
                  <Skeleton height={36} width={155} />
                  <Skeleton height={36} width={36} circle />
                </Group>
              </SkeletonStatus>
            </Box>
          ) : (
            <Group visibleFrom="sm" gap="xs">
              {!isOnboarding && isAdmin ? (
                <Button component={Link} href="/admin/dashboard" color={isDark ? "gray" : "dark"}>
                  Admin Dashboard
                </Button>
              ) : null}
              {!isOnboarding && !isAdmin ? (
                <Button component={Link} href="/user/booking-info" color={isDark ? "gray" : "dark"}>
                  Book an Appointment
                </Button>
              ) : null}

              <ProfileDropdown />
            </Group>
          )}

          <Burger
            opened={drawerOpened}
            onClick={toggleDrawer}
            hiddenFrom="sm"
            size={16}
            aria-label={drawerOpened ? "Close account navigation" : "Open account navigation"}
            aria-expanded={drawerOpened}
          />
        </Group>
      </header>

      <Drawer
        opened={drawerOpened}
        onClose={closeDrawer}
        size="100%"
        padding="md"
        hiddenFrom="sm"
        zIndex={9999}
        position="right"
      >
        <ScrollArea h="calc(100vh - 80px)" mx="-md">
          <Center>
            <Flex align="center" justify="center">
              <UnstyledButton component={Link} href="/">
                <Image
                  alt="logo"
                  width={100}
                  height={21}
                  src={isDark ? LOGO_DARK : LOGO_LIGHT}
                  priority
                />
              </UnstyledButton>
            </Flex>
          </Center>
          <Divider my="sm" />

          <Stack gap="xs" px="xs">
            {primaryTabs.map(({ label, icon, path }) => {
              return (
                <NavLink
                  key={label}
                  component={Link}
                  href={path}
                  label={startCase(label)}
                  leftSection={icon}
                  active={pathname === path}
                />
              );
            })}

            <Box>
              <UnstyledButton
                onClick={() => setOpened((o) => !o)}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "8px 12px",
                }}
              >
                <Box style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <IconHelp size={16} />
                  <Text>Help</Text>
                </Box>

                <IconChevronDown
                  size={14}
                  style={{
                    transform: opened ? "rotate(180deg)" : "rotate(0deg)",
                    transition: "transform 150ms ease",
                  }}
                />
              </UnstyledButton>

              <Collapse in={opened}>
                <Box mt="xs" ml="md">
                  {HELP_TAB_LIST.map(({ label, icon }) => {
                    const path = `/${label}`;
                    return (
                      <NavLink
                        key={label}
                        component={Link}
                        href={path}
                        label={startCase(label)}
                        leftSection={icon}
                        active={pathname === path}
                      />
                    );
                  })}
                </Box>
              </Collapse>
            </Box>
          </Stack>
          <Divider my="sm" />

          {isAccountLoading ? (
            <Box px="md">
              <SkeletonStatus label="Loading account">
                <Skeleton height={36} />
              </SkeletonStatus>
            </Box>
          ) : (
            <>
              {!isOnboarding && !isAdmin ? (
                <Group justify="center" grow pb="xl" px="md">
                  <Button component={Link} href="/user/booking-info">
                    Book an Appointment
                  </Button>
                </Group>
              ) : null}

              {!isOnboarding && pathname.includes("user") ? (
                <Stack px="md" gap="xs">
                  <Divider label="Profile" />
                  <Button
                    leftSection={<IconSettings size={14} />}
                    variant="light"
                    component={Link}
                    href="/user/settings"
                  >
                    Profile
                  </Button>
                  <Button
                    leftSection={<IconCalendar size={14} />}
                    component={Link}
                    href="/user/appointment"
                    variant="light"
                  >
                    Appointments
                  </Button>

                  <Button color="red" leftSection={<IconLogout size={14} />} onClick={handleLogout}>
                    Logout
                  </Button>
                </Stack>
              ) : null}

              {isOnboarding && pathname.includes("user") ? (
                <Stack px="md" gap="xs">
                  <Button color="red" leftSection={<IconLogout size={14} />} onClick={handleLogout}>
                    Logout
                  </Button>
                </Stack>
              ) : null}

              {pathname.includes("admin") ? (
                <Stack px="md" gap="xs">
                  <Button color="red" leftSection={<IconLogout size={14} />} onClick={handleLogout}>
                    Logout
                  </Button>
                </Stack>
              ) : null}
            </>
          )}
        </ScrollArea>
      </Drawer>
    </Box>
  );
};

export default Header;
