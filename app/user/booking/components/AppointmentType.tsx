import { BookingFormValues, SelectDataType } from "@/utils/types";
import { Alert, Anchor, Paper, Radio, Select, Stack, Text, Title } from "@mantine/core";
import { IconInfoCircle } from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Controller, useFormContext } from "react-hook-form";

type Props = {
  serviceTypeOptions: (SelectDataType & { disabled: boolean })[];
};

const AppointmentType = ({ serviceTypeOptions }: Props) => {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (ref.current) {
      ref.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
        inline: "nearest",
      });
      ref.current.focus();
    }
  }, []);

  const {
    formState: { errors },
    control,
    watch,
  } = useFormContext<BookingFormValues>();

  const removal = watch("removal");

  return (
    <Paper p={{ base: "lg", xs: "xl" }} shadow="xl" withBorder ref={ref}>
      <Stack gap="md">
        <Title c="dimmed" order={3} mb="xs">
          Appointment Details
        </Title>

        <Stack gap={2}>
          <Alert
            icon={<IconInfoCircle size={18} />}
            title="Lash Lift Booking Notice"
            color="blue"
            radius="md"
            mb="xs"
          >
            Lash Lift bookings are currently accepted via direct message only. This service is not
            yet available for online booking on the website.
          </Alert>
          <Controller
            name="type"
            control={control}
            rules={{ required: "Type of Service is required" }}
            render={({ field }) => (
              <Select
                label="Type of Service"
                data={serviceTypeOptions}
                placeholder="Choose type"
                {...field}
                error={errors.type?.message}
                required
                searchable
              />
            )}
          />
          <Text size="sm" c="dimmed" fs="italic">
            If you want to learn more about the types{" "}
            <Anchor component={Link} href="/services" target="_blank" rel="noopener noreferrer">
              click here
            </Anchor>
            .
          </Text>
        </Stack>
        <Controller
          name="removal"
          control={control}
          rules={{ required: "Removal is required" }}
          render={({ field }) => (
            <Radio.Group
              label="Removal"
              {...field}
              required
              error={errors.removal?.message}
              styles={{
                error: {
                  marginTop: 8,
                },
              }}
            >
              <Stack mt="sm">
                <Radio value="with" label="With Removal" />
                <Radio value="without" label="Without Removal" />
              </Stack>
            </Radio.Group>
          )}
        />
        {removal === "with" && (
          <Controller
            name="removalType"
            control={control}
            rules={{ required: "Removal Type is required" }}
            render={({ field }) => (
              <Radio.Group
                label="Was it done by Fad Cri?"
                {...field}
                required
                error={errors.removalType?.message}
                styles={{
                  error: {
                    marginTop: 8,
                  },
                }}
              >
                <Stack mt="sm">
                  <Radio value="fad" label="Fad Cri's Work" />
                  <Radio value="not_fad" label="Not Fad Cri's Work" />
                </Stack>
              </Radio.Group>
            )}
          />
        )}
        <Controller
          name="reconstruction"
          control={control}
          rules={{ required: "Reconstruction is required." }}
          render={({ field }) => (
            <Radio.Group
              label="Reconstruction"
              {...field}
              required
              error={errors.reconstruction?.message}
              styles={{
                error: {
                  marginTop: 8,
                },
              }}
            >
              <Stack mt="sm">
                <Radio value="with" label="With Reconstruction" />
                <Radio value="without" label="Without Reconstruction" />
              </Stack>
            </Radio.Group>
          )}
        />
      </Stack>
    </Paper>
  );
};

export default AppointmentType;
