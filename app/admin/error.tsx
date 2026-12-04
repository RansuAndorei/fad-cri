"use client";

import { Alert, Button, Stack } from "@mantine/core";
import AdminPageHeader from "./components/AdminPageHeader";

export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <Stack align="start">
      <AdminPageHeader title="This page could not load" />
      <Alert>There was a problem loading the admin page. Try again to refresh its data.</Alert>
      <Button onClick={reset}>Try again</Button>
    </Stack>
  );
}
