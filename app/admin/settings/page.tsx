import AdminPageHeader from "@/app/admin/components/AdminPageHeader";
import ClientLink from "@/app/components/ClientLink";
import { ADMIN_NAVIGATION_ITEMS } from "@/utils/constants";
import { Anchor, Group, Paper, SimpleGrid, Stack, Text } from "@mantine/core";
import { IconArrowUpRight } from "@tabler/icons-react";
import classes from "../admin.module.css";

const descriptions: Record<string, string> = {
  "service-settings": "Manage the service menu, durations, and price ranges.",
  "financial-settings": "Update booking fees, late fees, and how far ahead clients can book.",
  scheduling: "Set the weekly appointment slots clients can choose from.",
  "location-and-contact": "Update the studio address, map link, and contact details.",
  reminders: "Edit the reminders clients see before booking.",
  faqs: "Edit questions and answers on the public FAQ page.",
};

export default function Page() {
  const sections = ADMIN_NAVIGATION_ITEMS.find(({ id }) => id === "settings")?.submenu ?? [];
  return (
    <Stack>
      <AdminPageHeader title="Settings" />
      <SimpleGrid cols={{ base: 1, sm: 2, xl: 3 }}>
        {sections.map(({ id, path, icon: Icon, label }) => (
          <Paper key={id} withBorder p="md" radius="md" className={classes.shortcut}>
            <Anchor component={ClientLink} href={path} c="inherit" underline="never">
              <Stack gap="xs">
                <Group justify="space-between">
                  <Icon size={21} aria-hidden />
                  <IconArrowUpRight size={16} aria-hidden />
                </Group>
                <Text fw={700}>{label}</Text>
                <Text size="sm" c="dimmed">
                  {descriptions[id]}
                </Text>
              </Stack>
            </Anchor>
          </Paper>
        ))}
      </SimpleGrid>
    </Stack>
  );
}
