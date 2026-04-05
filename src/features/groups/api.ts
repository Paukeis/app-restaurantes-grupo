import { assertSupabaseConfigured, supabase } from "@/src/lib/supabase/client";
import { getCurrentPeriod } from "@/src/lib/date";
import type {
  GroupMember,
  GroupOverview,
  MemberMonthlyAvailability,
  MonthlySelection,
  Profile,
  RestaurantVisit,
  Review,
  YearlyRestaurantRanking,
} from "@/src/types/domain";

const USE_DEMO_GROUPS = true;
const fakeSelections = new Map<string, MonthlySelection>();
const fakeAvailabilities = new Map<string, MemberMonthlyAvailability>();
const fakeReviews = new Map<string, Review[]>();
const fakeExtraGroups: GroupOverview[] = [];
const fakeExtraMembersByGroup = new Map<string, GroupMember[]>();

function buildPeriodKey(groupId: string, year: number, month: number) {
  return `${groupId}:${year}:${month}`;
}

function getFallbackProfile(userId: string, displayName: string): Profile {
  return {
    id: userId,
    display_name: displayName,
    avatar_url: null,
    created_at: "2026-01-01T00:00:00.000Z",
  };
}

async function getCurrentUserSnapshot() {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return {
    id: user?.id ?? "demo-admin-user",
    displayName:
      user?.user_metadata?.display_name ??
      user?.email?.split("@")[0] ??
      "Admin Demo",
  };
}

async function getFakeGroupsState() {
  const currentUser = await getCurrentUserSnapshot();

  const fakeProfiles: Record<string, Profile> = {
    [currentUser.id]: getFallbackProfile(currentUser.id, currentUser.displayName),
    "fake-user-ana": getFallbackProfile("fake-user-ana", "Ana"),
    "fake-user-carlos": getFallbackProfile("fake-user-carlos", "Carlos"),
    "fake-user-luisa": getFallbackProfile("fake-user-luisa", "Luisa"),
    "fake-user-diego": getFallbackProfile("fake-user-diego", "Diego"),
    "fake-user-maria": getFallbackProfile("fake-user-maria", "Maria"),
  };

  const baseGroups: GroupOverview[] = [
    {
      id: "fake-group-1",
      name: "Grupo 1",
      created_by: currentUser.id,
      invite_code: "GRPUNO01",
      created_at: "2026-01-01T00:00:00.000Z",
    },
    {
      id: "fake-group-2",
      name: "Grupo 2",
      created_by: currentUser.id,
      invite_code: "GRPDOS02",
      created_at: "2026-01-02T00:00:00.000Z",
    },
  ];

  const baseMembersByGroup: Record<string, GroupMember[]> = {
    "fake-group-1": [
      {
        group_id: "fake-group-1",
        user_id: currentUser.id,
        role: "owner",
        is_active: true,
        joined_at: "2026-01-01T00:00:00.000Z",
        profile: fakeProfiles[currentUser.id],
      },
      {
        group_id: "fake-group-1",
        user_id: "fake-user-ana",
        role: "member",
        is_active: true,
        joined_at: "2026-01-02T00:00:00.000Z",
        profile: fakeProfiles["fake-user-ana"],
      },
      {
        group_id: "fake-group-1",
        user_id: "fake-user-carlos",
        role: "member",
        is_active: true,
        joined_at: "2026-01-03T00:00:00.000Z",
        profile: fakeProfiles["fake-user-carlos"],
      },
    ],
    "fake-group-2": [
      {
        group_id: "fake-group-2",
        user_id: currentUser.id,
        role: "owner",
        is_active: true,
        joined_at: "2026-01-02T00:00:00.000Z",
        profile: fakeProfiles[currentUser.id],
      },
      {
        group_id: "fake-group-2",
        user_id: "fake-user-luisa",
        role: "member",
        is_active: true,
        joined_at: "2026-01-03T00:00:00.000Z",
        profile: fakeProfiles["fake-user-luisa"],
      },
      {
        group_id: "fake-group-2",
        user_id: "fake-user-diego",
        role: "member",
        is_active: true,
        joined_at: "2026-01-04T00:00:00.000Z",
        profile: fakeProfiles["fake-user-diego"],
      },
      {
        group_id: "fake-group-2",
        user_id: "fake-user-maria",
        role: "member",
        is_active: true,
        joined_at: "2026-01-05T00:00:00.000Z",
        profile: fakeProfiles["fake-user-maria"],
      },
    ],
  };

  const groups = [...baseGroups, ...fakeExtraGroups];
  const membersByGroup: Record<string, GroupMember[]> = {
    ...baseMembersByGroup,
  };

  for (const [groupId, members] of fakeExtraMembersByGroup.entries()) {
    membersByGroup[groupId] = members;
  }

  return { currentUser, groups, membersByGroup };
}

function isFakeGroup(groupId: string) {
  return groupId.startsWith("fake-group-");
}

export async function listMyGroups(): Promise<GroupOverview[]> {
  const fakeState = await getFakeGroupsState();
  const { year, month } = getCurrentPeriod();

  const fakeGroups = fakeState.groups.map((group) => ({
    ...group,
    monthly_selection: fakeSelections.get(buildPeriodKey(group.id, year, month)) ?? null,
    monthly_visit: null,
  }));

  if (USE_DEMO_GROUPS) {
    return fakeGroups;
  }

  try {
    assertSupabaseConfigured();
  } catch {
    return fakeGroups;
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) throw userError;
  if (!user) throw new Error("No authenticated user");

  const { data, error } = await supabase
    .from("group_members")
    .select(
      `
      group:groups (
        id,
        name,
        created_by,
        invite_code,
        created_at
      )
    `,
    )
    .eq("user_id", user.id)
    .eq("is_active", true);

  if (error) throw error;

  const groups = ((data ?? []) as any[])
    .map((row) => (Array.isArray(row.group) ? row.group[0] : row.group))
    .filter(Boolean) as unknown as GroupOverview[];

  const enriched = await Promise.all(
    groups.map(async (group) => {
      const [selectionResult, visitResult] = await Promise.all([
        supabase
          .from("monthly_selections")
          .select("*")
          .eq("group_id", group.id)
          .eq("year", year)
          .eq("month", month)
          .maybeSingle(),
        supabase
          .from("restaurant_visits")
          .select("*, restaurant:restaurants(*)")
          .eq("group_id", group.id)
          .eq("year", year)
          .eq("month", month)
          .maybeSingle(),
      ]);

      return {
        ...group,
        monthly_selection: (selectionResult.data as MonthlySelection | null) ?? null,
        monthly_visit: (visitResult.data as RestaurantVisit | null) ?? null,
      };
    }),
  );

  return [...fakeGroups, ...enriched];
}

export async function createGroup(name: string) {
  if (USE_DEMO_GROUPS) {
    const fakeState = await getFakeGroupsState();
    const trimmedName = name.trim();

    if (!trimmedName) {
      throw new Error("El nombre del grupo es obligatorio");
    }

    const groupId = `fake-group-${Date.now()}`;
    const inviteCode = `DEMO${String(fakeExtraGroups.length + 3).padStart(4, "0")}`;
    const newGroup: GroupOverview = {
      id: groupId,
      name: trimmedName,
      created_by: fakeState.currentUser.id,
      invite_code: inviteCode,
      created_at: new Date().toISOString(),
      monthly_selection: null,
      monthly_visit: null,
    };

    fakeExtraGroups.unshift(newGroup);
    fakeExtraMembersByGroup.set(groupId, [
      {
        group_id: groupId,
        user_id: fakeState.currentUser.id,
        role: "owner",
        is_active: true,
        joined_at: new Date().toISOString(),
        profile: getFallbackProfile(fakeState.currentUser.id, fakeState.currentUser.displayName),
      },
      {
        group_id: groupId,
        user_id: `fake-member-${groupId}-1`,
        role: "member",
        is_active: true,
        joined_at: new Date().toISOString(),
        profile: getFallbackProfile(`fake-member-${groupId}-1`, "Invitado 1"),
      },
      {
        group_id: groupId,
        user_id: `fake-member-${groupId}-2`,
        role: "member",
        is_active: true,
        joined_at: new Date().toISOString(),
        profile: getFallbackProfile(`fake-member-${groupId}-2`, "Invitado 2"),
      },
    ]);

    return groupId;
  }

  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc("create_group_with_owner", {
    p_name: name,
  });
  if (error) throw error;
  return data;
}

export async function joinGroupByCode(inviteCode: string) {
  if (USE_DEMO_GROUPS) {
    const fakeState = await getFakeGroupsState();
    const normalizedCode = inviteCode.trim().toUpperCase();
    const group = fakeState.groups.find((item) => item.invite_code === normalizedCode);

    if (!group) {
      throw new Error("Codigo demo no encontrado");
    }

    const members = fakeState.membersByGroup[group.id] ?? [];
    const alreadyMember = members.some((member) => member.user_id === fakeState.currentUser.id);

    if (!alreadyMember) {
      const nextMembers = [
        ...members,
        {
          group_id: group.id,
          user_id: fakeState.currentUser.id,
          role: "member" as const,
          is_active: true,
          joined_at: new Date().toISOString(),
          profile: getFallbackProfile(fakeState.currentUser.id, fakeState.currentUser.displayName),
        },
      ];

      if (!group.id.startsWith("fake-group-1") && !group.id.startsWith("fake-group-2")) {
        fakeExtraMembersByGroup.set(group.id, nextMembers);
      }
    }

    return group.id;
  }

  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc("join_group_by_invite_code", {
    p_invite_code: inviteCode.trim().toUpperCase(),
  });
  if (error) throw error;
  return data;
}

export async function getGroupMembers(groupId: string): Promise<GroupMember[]> {
  if (isFakeGroup(groupId)) {
    const fakeState = await getFakeGroupsState();
    return fakeState.membersByGroup[groupId] ?? [];
  }

  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from("group_members")
    .select(
      `
      group_id,
      user_id,
      role,
      is_active,
      joined_at,
      profile:profiles (
        id,
        display_name,
        avatar_url,
        created_at
      )
    `,
    )
    .eq("group_id", groupId)
    .eq("is_active", true)
    .order("joined_at", { ascending: true });

  if (error) throw error;
  return ((data ?? []) as any[]).map((row) => ({
    ...row,
    profile: Array.isArray(row.profile) ? (row.profile[0] ?? null) : row.profile,
  })) as GroupMember[];
}

export async function getGroupSelection(groupId: string, year: number, month: number) {
  if (isFakeGroup(groupId)) {
    return fakeSelections.get(buildPeriodKey(groupId, year, month)) ?? null;
  }

  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from("monthly_selections")
    .select("*")
    .eq("group_id", groupId)
    .eq("year", year)
    .eq("month", month)
    .maybeSingle();

  if (error) throw error;
  return data as MonthlySelection | null;
}

export async function spinMonthlySelector(groupId: string, year: number, month: number) {
  if (isFakeGroup(groupId)) {
    const fakeState = await getFakeGroupsState();
    const members = fakeState.membersByGroup[groupId] ?? [];
    const currentUserId = fakeState.currentUser.id;
    const owner = members.find((member) => member.role === "owner");

    if (!owner || owner.user_id !== currentUserId) {
      throw new Error("Solo el admin puede girar la ruleta por ahora");
    }

    const existing = fakeSelections.get(buildPeriodKey(groupId, year, month));
    if (existing) {
      return existing;
    }

    const availableMembers = members.filter((member) => {
      const availability = fakeAvailabilities.get(buildPeriodKey(groupId, year, month) + `:${member.user_id}`);
      return member.is_active && availability?.status !== "unavailable";
    });

    if (availableMembers.length === 0) {
      throw new Error("No hay miembros disponibles para este mes");
    }

    const selectedMember =
      availableMembers[Math.floor(Math.random() * availableMembers.length)];

    const selection: MonthlySelection = {
      id: `fake-selection-${groupId}-${year}-${month}`,
      group_id: groupId,
      year,
      month,
      selected_user_id: selectedMember.user_id,
      selected_at: new Date().toISOString(),
      selection_source: "initial",
      replaced_user_id: null,
      selected_profile: selectedMember.profile ?? null,
    };

    fakeSelections.set(buildPeriodKey(groupId, year, month), selection);
    return selection;
  }

  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc("spin_monthly_selector", {
    p_group_id: groupId,
    p_year: year,
    p_month: month,
  });

  if (error) throw error;
  return data as MonthlySelection;
}

export async function upsertAvailability(
  payload: Omit<MemberMonthlyAvailability, "updated_at">,
) {
  if (isFakeGroup(payload.group_id)) {
    fakeAvailabilities.set(`${buildPeriodKey(payload.group_id, payload.year, payload.month)}:${payload.user_id}`, {
      ...payload,
      updated_at: new Date().toISOString(),
    });
    return;
  }

  assertSupabaseConfigured();
  const { error } = await supabase.from("member_monthly_availability").upsert(payload);
  if (error) throw error;
}

export async function getMonthlyVisit(groupId: string, year: number, month: number) {
  if (isFakeGroup(groupId)) {
    return null;
  }

  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from("restaurant_visits")
    .select("*, restaurant:restaurants(*)")
    .eq("group_id", groupId)
    .eq("year", year)
    .eq("month", month)
    .maybeSingle();

  if (error) throw error;
  return data as RestaurantVisit | null;
}

export async function createRestaurantVisit(input: {
  groupId: string;
  chosenByUserId: string;
  year: number;
  month: number;
  name: string;
  instagramUrl?: string;
  menuUrl?: string;
  locationName?: string;
  address?: string;
  notes?: string;
  visitDate?: string;
}) {
  if (isFakeGroup(input.groupId)) {
    throw new Error("El registro de restaurante fake todavia no esta habilitado");
  }

  assertSupabaseConfigured();
  const { data: restaurant, error: restaurantError } = await supabase
    .from("restaurants")
    .insert({
      name: input.name,
      instagram_url: input.instagramUrl || null,
      menu_url: input.menuUrl || null,
      location_name: input.locationName || null,
      address: input.address || null,
    })
    .select("*")
    .single();

  if (restaurantError) throw restaurantError;

  const { data: visit, error: visitError } = await supabase
    .from("restaurant_visits")
    .insert({
      group_id: input.groupId,
      restaurant_id: restaurant.id,
      chosen_by_user_id: input.chosenByUserId,
      year: input.year,
      month: input.month,
      visit_date: input.visitDate || null,
      notes: input.notes || null,
    })
    .select("*, restaurant:restaurants(*)")
    .single();

  if (visitError) throw visitError;
  return visit as RestaurantVisit;
}

export async function listReviews(visitId: string): Promise<Review[]> {
  if (visitId.startsWith("fake-visit-")) {
    return fakeReviews.get(visitId) ?? [];
  }

  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from("reviews")
    .select(
      `
      id,
      visit_id,
      user_id,
      rating,
      comment,
      created_at,
      profile:profiles (
        id,
        display_name,
        avatar_url,
        created_at
      )
    `,
    )
    .eq("visit_id", visitId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return ((data ?? []) as any[]).map((row) => ({
    ...row,
    profile: Array.isArray(row.profile) ? (row.profile[0] ?? null) : row.profile,
  })) as Review[];
}

export async function upsertReview(visitId: string, rating: number, comment: string) {
  if (visitId.startsWith("fake-visit-")) {
    const currentUser = await getCurrentUserSnapshot();
    const nextReview: Review = {
      id: `fake-review-${visitId}-${currentUser.id}`,
      visit_id: visitId,
      user_id: currentUser.id,
      rating,
      comment: comment || null,
      created_at: new Date().toISOString(),
      profile: getFallbackProfile(currentUser.id, currentUser.displayName),
    };

    const existingReviews = fakeReviews.get(visitId) ?? [];
    fakeReviews.set(
      visitId,
      [...existingReviews.filter((review) => review.user_id !== currentUser.id), nextReview],
    );
    return;
  }

  assertSupabaseConfigured();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) throw userError;
  if (!user) throw new Error("No authenticated user");

  const { error } = await supabase.from("reviews").upsert({
    visit_id: visitId,
    user_id: user.id,
    rating,
    comment: comment || null,
  });

  if (error) throw error;
}

export async function getYearlyRanking(groupId: string, year: number) {
  if (isFakeGroup(groupId)) {
    return [];
  }

  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from("yearly_restaurant_rankings")
    .select("*")
    .eq("group_id", groupId)
    .eq("year", year)
    .order("avg_rating", { ascending: false, nullsFirst: false })
    .order("reviews_count", { ascending: false })
    .order("visits_count", { ascending: false })
    .order("restaurant_name", { ascending: true });

  if (error) throw error;
  return (data as YearlyRestaurantRanking[]) ?? [];
}
