import { Database } from "@/utils/database";
import { BannedUserWithUserType, UserTableRow } from "@/utils/types";
import { SupabaseClient } from "@supabase/supabase-js";

export const getBannedUsers = async (
  supabaseClient: SupabaseClient<Database>,
  params: {
    page: number;
    pageSize: number;
    searchName?: string;
    searchReason?: string;
    status?: string | null;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
  },
) => {
  const { data, error } = await supabaseClient.rpc("get_banned_users", {
    input_data: params,
  });
  if (error) throw error;
  return data as unknown as {
    data: BannedUserWithUserType[];
    count: number;
    activeCount: number;
    inactiveCount: number;
  };
};

export const banUser = async (
  supabaseClient: SupabaseClient<Database>,
  params: {
    userId: string;
    bannedByUserId: string;
    reason: string;
  },
) => {
  const { error } = await supabaseClient.from("banned_user_table").insert({
    banned_user_user_id: params.userId,
    banned_user_banned_by_user_id: params.bannedByUserId,
    banned_user_reason: params.reason,
  });

  if (error) throw error;
};

export const unbanUser = async (
  supabaseClient: SupabaseClient<Database>,
  params: {
    bannedUserId: string;
    unbannedByUserId: string;
  },
) => {
  const { error } = await supabaseClient
    .from("banned_user_table")
    .update({
      banned_user_is_active: false,
      banned_user_unbanned_at: new Date().toISOString(),
      banned_user_unbanned_by_user_id: params.unbannedByUserId,
    })
    .eq("banned_user_id", params.bannedUserId);

  if (error) throw error;
};

export const getUsers = async (supabaseClient: SupabaseClient<Database>) => {
  const { data, error } = await supabaseClient.rpc("get_unbanned_users");
  if (error) throw error;
  return data as unknown as UserTableRow[];
};
