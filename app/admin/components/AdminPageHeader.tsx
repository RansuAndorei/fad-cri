import { Group, Stack, Title } from "@mantine/core";
import { ReactNode } from "react";
import classes from "../admin.module.css";

export default function AdminPageHeader({
  title,
  context,
  actions,
}: {
  title: string;
  context?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <Group className={classes.pageHeader} justify="space-between" align="flex-end" gap="sm">
      <Stack gap={4}>
        {context}
        <Title order={1} size="h2">
          {title}
        </Title>
      </Stack>
      {actions}
    </Group>
  );
}
