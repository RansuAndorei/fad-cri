"use client";

import ColorSchemeToggle from "@/app/components/Header/ColorSchemeToggle";
import ProfileDropdown from "@/app/components/ProfileDropdown/ProfileDropdown";
import { AppShell, Burger, Drawer, Group, ScrollArea, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import Link from "next/link";
import { ReactNode } from "react";
import AdminNavbar from "./components/AdminNavbar";
import classes from "./admin.module.css";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const [opened, { open, close }] = useDisclosure(false);

  return (
    <AppShell
      header={{ height: 64 }}
      navbar={{ width: 220, breakpoint: "md", collapsed: { mobile: true } }}
      padding={{ base: "sm", sm: "lg", xl: "xl" }}
    >
      <AppShell.Header px={{ base: "sm", sm: "lg" }}>
        <Group h="100%" justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <Burger
              opened={opened}
              onClick={open}
              hiddenFrom="md"
              size="sm"
              aria-label="Open admin navigation"
              aria-expanded={opened}
            />
            <Text component={Link} href="/admin/dashboard" fw={700} size="lg" c="inherit">
              Fad Cri Admin
            </Text>
          </Group>
          <Group gap="sm" wrap="nowrap">
            <Text component={Link} href="/" size="sm" visibleFrom="sm" c="dimmed">
              View site
            </Text>
            <ColorSchemeToggle />
            <ProfileDropdown />
          </Group>
        </Group>
      </AppShell.Header>
      <AppShell.Navbar p="sm">
        <AppShell.Section grow component={ScrollArea}>
          <AdminNavbar />
        </AppShell.Section>
      </AppShell.Navbar>
      <Drawer opened={opened} onClose={close} title="Admin navigation" size={300} hiddenFrom="md">
        <AdminNavbar onNavigate={close} />
        <Text component={Link} href="/" size="sm" c="dimmed" ml="sm" onClick={close}>
          View site
        </Text>
      </Drawer>
      <AppShell.Main className={classes.main}>{children}</AppShell.Main>
    </AppShell>
  );
}
