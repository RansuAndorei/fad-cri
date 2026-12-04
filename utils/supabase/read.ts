import { PostgrestSingleResponse } from "@supabase/supabase-js";

const READ_TIMEOUT_MS = 5_000;

export const readWithRetry = async <T>(
  query: (signal: AbortSignal) => PromiseLike<PostgrestSingleResponse<T>>,
  cancellation?: AbortSignal,
) => {
  for (let attempt = 0; ; attempt++) {
    cancellation?.throwIfAborted();
    const timeout = AbortSignal.timeout(READ_TIMEOUT_MS);
    const signal = cancellation ? AbortSignal.any([timeout, cancellation]) : timeout;
    const { data, error, status } = await query(signal);
    cancellation?.throwIfAborted();
    if (!error) return data;

    const transient = status === 0 || [502, 503, 504, 520, 521, 522, 523, 524].includes(status);
    if (attempt === 0 && (timeout.aborted || transient)) {
      await new Promise<void>((resolve) => setTimeout(resolve, 350));
      continue;
    }

    if (timeout.aborted) throw new Error(`Supabase request timed out after ${READ_TIMEOUT_MS} ms.`);
    if (transient && status !== 0) throw new Error(`Supabase returned HTTP ${status}.`);
    throw error;
  }
};
