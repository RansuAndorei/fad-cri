import { SupabaseClient } from "@supabase/supabase-js";
import { Database } from "../database";
import { AppointmentType, AttachmentTableRow } from "../types";

const getStoragePath = (attachment: AttachmentTableRow) => {
  const { attachment_path: path, attachment_bucket: bucket } = attachment;
  if (!path.includes("://")) return path;

  // Older records contain public URLs from when these buckets were public.
  try {
    const url = new URL(path);
    const prefix = `/storage/v1/object/public/${bucket}/`;
    if (
      url.origin === new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin &&
      url.pathname.startsWith(prefix)
    ) {
      return decodeURIComponent(url.pathname.slice(prefix.length));
    }
  } catch {
    return null;
  }
  return null;
};

async function signImage(client: SupabaseClient<Database>, attachment: AttachmentTableRow | null) {
  if (!attachment) return null;
  const bucket = attachment.attachment_bucket;
  if (bucket !== "NAIL_INSPO" && bucket !== "COMPLETED_NAILS") return null;
  const path = getStoragePath(attachment);
  if (!path || path.split("/").some((segment) => !segment || segment === "." || segment === ".."))
    return null;
  const { data, error } = await client.storage.from(bucket).createSignedUrl(path, 900);
  if (error) {
    console.error("Could not sign appointment image", error.message);
    return null;
  }
  return { ...attachment, attachment_path: data.signedUrl };
}

export async function signAppointmentImages<T extends AppointmentType>(
  client: SupabaseClient<Database>,
  appointment: T,
): Promise<T> {
  const { appointment_detail: detail, appointment_completion: completion } = appointment;
  const [design, completedImage] = await Promise.all([
    signImage(client, detail.appointment_nail_design),
    signImage(client, completion?.appointment_completion_image ?? null),
  ]);
  return {
    ...appointment,
    appointment_detail: { ...detail, appointment_nail_design: design },
    appointment_completion: completion && {
      ...completion,
      appointment_completion_image: completedImage,
    },
  };
}
