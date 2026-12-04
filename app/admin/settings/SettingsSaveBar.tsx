"use client";

import { Button, Group, Paper, Text } from "@mantine/core";
import { IconDeviceFloppy } from "@tabler/icons-react";
import { ReactNode } from "react";
import classes from "../admin.module.css";

export default function SettingsSaveBar({
  dirty,
  loading,
  disabled,
  onSave,
  actions,
}: {
  dirty: boolean;
  loading: boolean;
  disabled?: boolean;
  onSave?: () => void;
  actions?: ReactNode;
}) {
  return (
    <Paper className={classes.saveBar} withBorder p="sm" radius="md">
      <Group justify="space-between" gap="xs">
        <Text size="sm" fw={dirty ? 600 : 400} c={dirty ? undefined : "dimmed"} role="status">
          {loading ? "Saving changes…" : dirty ? "Unsaved changes" : "No unsaved changes"}
        </Text>
        <Group gap="xs">
          {actions}
          <Button
            size="sm"
            type={onSave ? "button" : "submit"}
            onClick={onSave}
            disabled={!dirty || disabled}
            loading={loading}
            leftSection={<IconDeviceFloppy size={16} />}
          >
            Save changes
          </Button>
        </Group>
      </Group>
    </Paper>
  );
}
