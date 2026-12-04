import {
  Box,
  Container,
  Group,
  Paper,
  SimpleGrid,
  Skeleton,
  Stack,
  VisuallyHidden,
} from "@mantine/core";
import type { ReactNode } from "react";

export function SkeletonStatus({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="status">
      <VisuallyHidden>{label}</VisuallyHidden>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

export function TimeSelectSkeleton() {
  return (
    <SkeletonStatus label="Checking available times">
      <Stack gap={5}>
        <Skeleton height={16} width={42} />
        <Skeleton height={36} />
      </Stack>
    </SkeletonStatus>
  );
}

export function TableSkeleton({
  label,
  columns,
  rows = 5,
  minHeight,
}: {
  label: string;
  columns: number;
  rows?: number;
  minHeight?: number;
}) {
  return (
    <SkeletonStatus label={label}>
      <Paper withBorder p="sm" mih={minHeight}>
        <Stack gap="md">
          <Skeleton height={28} />
          {Array.from({ length: rows }, (_, row) => (
            <SimpleGrid key={row} cols={columns} spacing="xs" py={5}>
              {Array.from({ length: columns }, (_, column) => (
                <Skeleton key={column} width={column === 0 ? "90%" : "65%"} height={16} />
              ))}
            </SimpleGrid>
          ))}
        </Stack>
      </Paper>
    </SkeletonStatus>
  );
}

export function AppointmentCardsSkeleton() {
  return (
    <SkeletonStatus label="Loading appointments">
      <Stack gap="sm">
        {[0, 1, 2].map((card) => (
          <Paper key={card} withBorder radius="md" p="md">
            <Stack gap="xs">
              <Group justify="space-between" wrap="nowrap">
                <Skeleton height={18} width="45%" />
                <Skeleton height={18} width={70} radius="xl" />
              </Group>
              <Skeleton height={16} width="64%" />
              <Skeleton height={36} width={140} />
            </Stack>
          </Paper>
        ))}
      </Stack>
    </SkeletonStatus>
  );
}

export function AppointmentListSkeleton({ admin = false }: { admin?: boolean }) {
  return (
    <Container py="xl">
      <Stack gap="md">
        <Skeleton height={32} width={220} />
        {!admin && <Skeleton height={36} width={270} maw="100%" />}
        <Paper withBorder p={{ base: "xs", xs: "xl" }}>
          <Stack gap="sm">
            <SimpleGrid cols={{ base: 2, sm: admin ? 4 : 3 }}>
              {Array.from({ length: admin ? 4 : 3 }, (_, index) => (
                <Skeleton key={index} height={36} />
              ))}
            </SimpleGrid>
            {!admin && (
              <Box hiddenFrom="md">
                <AppointmentCardsSkeleton />
              </Box>
            )}
            <Box visibleFrom={admin ? undefined : "md"}>
              <TableSkeleton label="Loading appointments" columns={admin ? 6 : 5} minHeight={400} />
            </Box>
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
}

export function CalendarSkeleton({ admin = false }: { admin?: boolean }) {
  return (
    <SimpleGrid cols={admin ? { base: 1, sm: 7 } : 7} spacing={{ base: 4, sm: "xs" }}>
      {Array.from({ length: 14 }, (_, index) => (
        <Skeleton key={index} height={admin ? 160 : 80} />
      ))}
    </SimpleGrid>
  );
}

export function AdminCalendarSkeleton() {
  return (
    <SkeletonStatus label="Loading schedule calendar">
      <Stack>
        <Skeleton height={54} />
        <Skeleton height={72} />
        <Skeleton height={54} />
        <CalendarSkeleton admin />
      </Stack>
    </SkeletonStatus>
  );
}

export function ServiceTypesSkeleton() {
  return (
    <Container p={0} maw={1024}>
      <Stack gap="lg">
        <Skeleton height={32} width={180} />
        <Paper p={{ base: "xs", xs: "xl" }}>
          <Stack gap="lg">
            <SimpleGrid cols={{ base: 1, xs: 3 }}>
              {[0, 1, 2].map((card) => (
                <Skeleton key={card} height={85} />
              ))}
            </SimpleGrid>
            <TableSkeleton label="Loading service types" columns={5} minHeight={200} />
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
}

export function PublicPageSkeleton({
  variant,
}: {
  variant: "about" | "services" | "faqs" | "guidelines" | "reservation";
}) {
  const columns = {
    about: { base: 2, sm: 4 },
    services: { base: 1, md: 2, lg: 3 },
    faqs: { base: 1, sm: 2, md: 4 },
    guidelines: { base: 1, md: 2 },
    reservation: 1,
  };

  return (
    <Container
      size={variant === "services" || variant === "reservation" ? "xl" : "lg"}
      py={{ base: "xl", md: 80 }}
    >
      <SkeletonStatus label={`Loading ${variant === "faqs" ? "FAQs" : variant}`}>
        <Stack gap="xl">
          <Stack align="center">
            <Skeleton height={28} width={150} radius="xl" />
            <Skeleton height={52} width="65%" maw={480} />
            <Skeleton height={20} width="85%" maw={650} />
            <Skeleton height={20} width="60%" maw={450} />
          </Stack>
          {variant === "reservation" ? (
            <Paper p={{ base: "xs", md: 60 }} shadow="lg" radius="md">
              <Stack gap="lg">
                <Skeleton height={32} width={200} />
                <Skeleton height={36} width={160} mx="auto" />
                <CalendarSkeleton />
              </Stack>
            </Paper>
          ) : (
            <SimpleGrid cols={columns[variant]} spacing="lg">
              {Array.from({ length: variant === "services" ? 3 : 4 }, (_, index) => (
                <Paper key={index} p="lg" radius="lg" withBorder>
                  <Stack>
                    <Skeleton
                      height={variant === "services" ? 160 : 40}
                      width={variant === "services" ? "100%" : 40}
                    />
                    <Skeleton height={24} width="70%" />
                    <Skeleton height={16} />
                    <Skeleton height={16} width="80%" />
                  </Stack>
                </Paper>
              ))}
            </SimpleGrid>
          )}
        </Stack>
      </SkeletonStatus>
    </Container>
  );
}

export function FormPageSkeleton({
  label,
  sections = 2,
  variant = "form",
  steps = 6,
}: {
  label: string;
  sections?: number;
  variant?: "form" | "booking" | "details";
  steps?: number;
}) {
  return (
    <Container size="md" py="xl">
      <SkeletonStatus label={label}>
        <Stack gap="lg">
          <Skeleton height={34} width="55%" />
          {variant === "booking" && (
            <SimpleGrid cols={{ base: 3, md: steps }} spacing="xs">
              {Array.from({ length: steps }, (_, step) => (
                <Skeleton key={step} height={40} />
              ))}
            </SimpleGrid>
          )}
          {Array.from({ length: sections }, (_, index) => (
            <Paper key={index} withBorder p={{ base: "md", sm: "xl" }}>
              <Stack gap="md">
                <Skeleton height={24} width="45%" />
                <Skeleton height={variant === "form" ? 36 : 18} />
                <Skeleton height={variant === "form" ? 36 : 18} width="78%" />
              </Stack>
            </Paper>
          ))}
        </Stack>
      </SkeletonStatus>
    </Container>
  );
}
