import AdminPageHeader from "@/app/admin/components/AdminPageHeader";
import ClientLink from "@/app/components/ClientLink";
import { Anchor, Stack, Text } from "@mantine/core";
import { ReactNode } from "react";

export default function SettingsHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <Stack gap={0}>
      <AdminPageHeader
        title={title}
        actions={actions}
        context={
          <Anchor component={ClientLink} href="/admin/settings" size="sm" c="dimmed">
            Settings overview
          </Anchor>
        }
      />
      {description && (
        <Text size="sm" c="dimmed" mb="xs">
          {description}
        </Text>
      )}
    </Stack>
  );
}
