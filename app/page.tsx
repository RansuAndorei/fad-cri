import { isAppError } from "@/utils/functions";
import { createSupabasePublicClient } from "@/utils/supabase/server";
import { Skeleton } from "@mantine/core";
import { after, connection } from "next/server";
import { Suspense } from "react";
import { fetchServiceLabelList, insertError } from "./actions";
import HomePage from "./components/HomePage/HomePage";
import { SkeletonStatus } from "./components/Skeletons/Skeletons";

async function ServiceLabels() {
  await connection();
  const supabaseClient = createSupabasePublicClient();

  try {
    const serviceList = await fetchServiceLabelList(supabaseClient);
    return serviceList.map((service, index) => (
      <span key={service} style={{ minWidth: 0, overflowWrap: "anywhere" }}>
        {service}
        {index < serviceList.length - 1 && " |"}
      </span>
    ));
  } catch (e) {
    if (isAppError(e)) {
      after(() =>
        insertError(supabaseClient, {
          errorTableInsert: {
            error_message: e.message,
            error_url: "/",
            error_function: "fetchHomeInitialData",
          },
        }),
      );
    }
    return null;
  }
}

export default function Page() {
  return (
    <HomePage
      serviceLabels={
        <Suspense
          fallback={
            <SkeletonStatus label="Loading services">
              <Skeleton height={20} width="min(70vw, 340px)" />
            </SkeletonStatus>
          }
        >
          <ServiceLabels />
        </Suspense>
      }
    />
  );
}
