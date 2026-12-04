import { FormPageSkeleton } from "@/app/components/Skeletons/Skeletons";

export default function Loading() {
  return <FormPageSkeleton label="Loading email confirmation" variant="details" sections={1} />;
}
