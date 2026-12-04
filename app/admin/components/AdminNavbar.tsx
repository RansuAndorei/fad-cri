"use client";

import { ADMIN_NAVIGATION_ITEMS } from "@/utils/constants";
import { Box, NavLink, Stack, Text } from "@mantine/core";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function AdminNavbar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <Stack component="nav" aria-label="Admin" gap="md">
      {ADMIN_NAVIGATION_ITEMS.map((section) => {
        if (!section.submenu) {
          const Icon = section.icon;
          return (
            <NavLink
              key={section.id}
              component={Link}
              href={section.path}
              label={section.label}
              active={pathname === section.path}
              aria-current={pathname === section.path ? "page" : undefined}
              leftSection={<Icon size={17} />}
              onClick={onNavigate}
            />
          );
        }

        const links =
          section.id === "settings"
            ? [
                {
                  id: "settings-home",
                  label: "Overview",
                  path: "/admin/settings",
                  icon: section.icon,
                },
                ...section.submenu,
              ]
            : section.submenu;

        return (
          <Box key={section.id}>
            <Text size="xs" fw={700} c="dimmed" mb={4} px="sm">
              {section.label}
            </Text>
            {links.map(({ id, path, label, icon: Icon }) => (
              <NavLink
                key={id}
                component={Link}
                href={path}
                label={id === "schedule-list" ? "Appointments" : label}
                active={
                  pathname === path || (id !== "settings-home" && pathname.startsWith(path + "/"))
                }
                aria-current={pathname === path ? "page" : undefined}
                leftSection={<Icon size={17} />}
                onClick={onNavigate}
              />
            ))}
          </Box>
        );
      })}
    </Stack>
  );
}
