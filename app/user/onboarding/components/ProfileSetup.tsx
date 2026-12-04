"use client";

import { OnboardingFormValues } from "@/utils/types";
import { UPLOAD_IMAGE_TYPES } from "@/utils/imageTypes";
import { Box, Center, Paper, rem, Stack, Text, Title } from "@mantine/core";
import { IconUpload } from "@tabler/icons-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";

const ProfileSetup = () => {
  const {
    control,
    setValue,
    formState: { errors },
  } = useFormContext<OnboardingFormValues>();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null);
  const file = useWatch({ control, name: "user_avatar" });

  useEffect(() => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setPreview({ file, url: reader.result });
    };
    reader.readAsDataURL(file);
    return () => reader.abort();
  }, [file]);

  const handleImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setValue("user_avatar", file);
    }
  };

  return (
    <Paper p="xl" shadow="xl" withBorder>
      <Title c="dimmed" order={3} mb="xs">
        Profile Setup
      </Title>

      <Stack gap="md" align="center">
        <input
          ref={fileInputRef}
          type="file"
          accept={UPLOAD_IMAGE_TYPES.join(",")}
          onChange={handleFileChange}
          style={{ display: "none" }}
        />

        <Controller
          name="user_avatar"
          control={control}
          render={() => (
            <Box
              component="button"
              type="button"
              aria-label="Choose profile photo"
              onClick={handleImageClick}
              style={{
                cursor: "pointer",
                borderRadius: "50%",
                width: rem(120),
                height: rem(120),
                overflow: "hidden",
                border: "2px solid #ccc",
                position: "relative",
              }}
            >
              {preview?.file === file && preview ? (
                <Image
                  src={preview.url}
                  alt="Avatar"
                  width={120}
                  height={120}
                  style={{ objectFit: "cover" }}
                />
              ) : (
                <Center
                  style={{
                    width: "100%",
                    height: "100%",
                    fontSize: rem(12),
                    textAlign: "center",
                  }}
                  bg="var(--mantine-color-gray-light)"
                >
                  <IconUpload color="gray" />
                </Center>
              )}
            </Box>
          )}
        />

        {errors.user_avatar && (
          <Text c="red" size="sm">
            {errors.user_avatar.message}
          </Text>
        )}
      </Stack>
    </Paper>
  );
};

export default ProfileSetup;
