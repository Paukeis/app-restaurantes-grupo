import { Link, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { Button, Card, InlineMessage, LoadingBlock, Screen, SectionTitle } from "@/src/components/ui";
import { useAuth } from "@/src/features/auth/auth-context";
import {
  getGroupMembers,
  getGroupSelection,
  getMonthlyVisit,
  spinMonthlySelector,
  upsertAvailability,
} from "@/src/features/groups/api";
import { getCurrentPeriod, getMonthLabel } from "@/src/lib/date";
import type { GroupMember, MonthlySelection, RestaurantVisit } from "@/src/types/domain";

const WHEEL_SIZE = 300;
const ITEM_SIZE = 60;
const ITEM_RADIUS = 108;
const SPIN_DURATION = 3600;
const WHEEL_COLORS = ["#9f3a1d", "#d46a3e", "#efb366", "#8f5134", "#f4d4a3", "#d88d5b"];

function getDisplayName(member: GroupMember) {
  return member.profile?.display_name ?? member.user_id;
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
}

function getMemberColor(index: number) {
  return WHEEL_COLORS[index % WHEEL_COLORS.length];
}

function polarToCartesian(radius: number, angleInDegrees: number) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180;
  return {
    x: WHEEL_SIZE / 2 + radius * Math.cos(angleInRadians),
    y: WHEEL_SIZE / 2 + radius * Math.sin(angleInRadians),
  };
}

function describeSegment(startAngle: number, endAngle: number) {
  const start = polarToCartesian(WHEEL_SIZE / 2 - 8, endAngle);
  const end = polarToCartesian(WHEEL_SIZE / 2 - 8, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";

  return [
    `M ${WHEEL_SIZE / 2} ${WHEEL_SIZE / 2}`,
    `L ${start.x} ${start.y}`,
    `A ${WHEEL_SIZE / 2 - 8} ${WHEEL_SIZE / 2 - 8} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`,
    "Z",
  ].join(" ");
}

function RouletteWheel({
  members,
  isAdmin,
  isSpinning,
  onSpin,
}: {
  members: GroupMember[];
  isAdmin: boolean;
  isSpinning: boolean;
  onSpin: () => Promise<MonthlySelection | null>;
}) {
  const rotation = useRef(new Animated.Value(0)).current;
  const currentRotation = useRef(0);

  useEffect(() => {
    const listenerId = rotation.addListener(({ value }) => {
      currentRotation.current = value;
    });
    return () => rotation.removeListener(listenerId);
  }, [rotation]);

  async function handleSpinPress() {
    if (!isAdmin || isSpinning || members.length === 0) return;

    const result = await onSpin();
    const selectedIndex = members.findIndex((member) => member.user_id === result?.selected_user_id);

    if (selectedIndex < 0) {
      return;
    }

    const step = 360 / members.length;
    const desiredModulo = (360 - step * selectedIndex) % 360;
    const currentModulo = ((currentRotation.current % 360) + 360) % 360;
    const delta = 360 * 5 + ((desiredModulo - currentModulo + 360) % 360);

    Animated.timing(rotation, {
      toValue: currentRotation.current + delta,
      duration: SPIN_DURATION,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }

  const wheelStyle = {
    transform: [
      {
        rotate: rotation.interpolate({
          inputRange: [0, 360000],
          outputRange: ["0deg", "360000deg"],
        }),
      },
    ],
  };

  return (
    <View style={rouletteStyles.wrap}>
      <View style={rouletteStyles.pointer} />
      <Animated.View style={[rouletteStyles.wheel, wheelStyle]}>
        <Svg width={WHEEL_SIZE} height={WHEEL_SIZE} style={rouletteStyles.svg}>
          {members.map((member, index) => {
            const sliceAngle = 360 / members.length;
            const startAngle = index * sliceAngle;
            const endAngle = startAngle + sliceAngle;

            return (
              <Path
                key={`slice-${member.user_id}`}
                d={describeSegment(startAngle, endAngle)}
                fill={getMemberColor(index)}
                stroke="#fff4e8"
                strokeWidth={3}
              />
            );
          })}
          <Circle
            cx={WHEEL_SIZE / 2}
            cy={WHEEL_SIZE / 2}
            r={WHEEL_SIZE / 2 - 6}
            fill="transparent"
            stroke="#2d1f14"
            strokeWidth={10}
          />
        </Svg>
        {members.map((member, index) => {
          const angle = (Math.PI * 2 * index) / members.length - Math.PI / 2;
          const translateX = Math.cos(angle) * ITEM_RADIUS;
          const translateY = Math.sin(angle) * ITEM_RADIUS;

          return (
            <View
              key={member.user_id}
              style={[
                rouletteStyles.wheelItem,
                {
                  transform: [{ translateX }, { translateY }],
                },
              ]}
            >
              <Text style={rouletteStyles.wheelInitials}>{getInitials(getDisplayName(member))}</Text>
            </View>
          );
        })}
        <View style={rouletteStyles.centerBadge}>
          <Text style={rouletteStyles.centerTitle}>Ruleta</Text>
          <Text style={rouletteStyles.centerSubtitle}>del mes</Text>
        </View>
      </Animated.View>
      <Button
        label={
          isSpinning ? "Girando..." : isAdmin ? "Girar ruleta del mes" : "Solo el admin puede girar"
        }
        onPress={() => {
          void handleSpinPress();
        }}
        disabled={!isAdmin || isSpinning}
      />
    </View>
  );
}

export default function GroupDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [selection, setSelection] = useState<MonthlySelection | null>(null);
  const [visit, setVisit] = useState<RestaurantVisit | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSpinning, setIsSpinning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const { year, month } = getCurrentPeriod();

  const loadGroup = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const [nextMembers, nextSelection, nextVisit] = await Promise.all([
        getGroupMembers(params.id),
        getGroupSelection(params.id, year, month),
        getMonthlyVisit(params.id, year, month),
      ]);
      setMembers(nextMembers);
      setSelection(nextSelection);
      setVisit(nextVisit);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "No fue posible cargar el grupo");
    } finally {
      setIsLoading(false);
    }
  }, [month, params.id, year]);

  useFocusEffect(
    useCallback(() => {
      loadGroup();
    }, [loadGroup]),
  );

  const selectedMember = useMemo(
    () => members.find((member) => member.user_id === selection?.selected_user_id),
    [members, selection],
  );
  const selectedDisplayName = selectedMember
    ? getDisplayName(selectedMember)
    : members[0]
      ? getDisplayName(members[0])
      : "Sin nombre";
  const isAdmin = members.some(
    (member) => member.user_id === session?.user?.id && member.role === "owner",
  );

  async function handleSpin() {
    try {
      setIsSpinning(true);
      setError(null);
      setActionMessage(null);
      const nextSelection = await spinMonthlySelector(params.id, year, month);
      setActionMessage("La ruleta esta girando.");
      setTimeout(() => {
        setSelection(nextSelection);
        setActionMessage("La ruleta eligio a la persona del mes.");
      }, SPIN_DURATION - 120);
      return nextSelection;
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "No fue posible girar la ruleta");
      return null;
    } finally {
      setTimeout(() => {
        setIsSpinning(false);
      }, SPIN_DURATION);
    }
  }

  async function handleAvailability(status: "available" | "unavailable") {
    if (!session?.user) return;

    try {
      setError(null);
      setActionMessage(null);
      await upsertAvailability({
        group_id: params.id,
        user_id: session.user.id,
        year,
        month,
        status,
      });
      setActionMessage(`Disponibilidad actualizada a ${status}.`);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "No fue posible actualizar disponibilidad");
    }
  }

  function handleInviteMembers() {
    const inviteCode =
      params.id === "fake-group-1" ? "GRPUNO01" : params.id === "fake-group-2" ? "GRPDOS02" : "Codigo demo";
    setActionMessage(`Comparte este codigo para invitar: ${inviteCode}`);
  }

  return (
    <Screen>
      <SectionTitle>{`Grupo · ${getMonthLabel(month)}`}</SectionTitle>
      {error ? <InlineMessage text={error} tone="error" /> : null}
      {actionMessage ? <InlineMessage text={actionMessage} tone="success" /> : null}
      {isLoading ? <LoadingBlock /> : null}
      {!isLoading ? (
        <>
          {!selection ? (
            <Card>
              <Text style={groupStyles.kicker}>Seleccion mensual</Text>
              <Text style={groupStyles.heroTitle}>Gira la ruleta para elegir al anfitrion del mes</Text>
              <Text style={groupStyles.heroBody}>
                Cada invitado entra con sus iniciales. Por ahora solo el admin puede hacer el giro.
              </Text>
              <RouletteWheel
                isAdmin={isAdmin}
                isSpinning={isSpinning}
                members={members}
                onSpin={handleSpin}
              />
            </Card>
          ) : (
            <Card>
              <Text style={groupStyles.kicker}>Persona seleccionada</Text>
              <View style={groupStyles.selectedWrap}>
                <View style={groupStyles.selectedBadge}>
                  <Text style={groupStyles.selectedInitials}>{getInitials(selectedDisplayName)}</Text>
                </View>
                <View style={groupStyles.selectedTextWrap}>
                  <Text style={groupStyles.selectedName}>{selectedDisplayName}</Text>
                  <Text style={groupStyles.selectedMeta}>
                    Responsable de escoger el restaurante de {getMonthLabel(month)}
                  </Text>
                </View>
              </View>
              <Text style={groupStyles.heroBody}>
                Restaurante: {visit?.restaurant?.name ?? "Aun no registrado"}
              </Text>
              <Link href={`/group/${params.id}/restaurant`}>Registrar restaurante del mes</Link>
            </Card>
          )}

          <Card>
            <Text style={groupStyles.sectionHeading}>Miembros</Text>
            <View style={groupStyles.membersList}>
              {members.map((member, index) => (
                <View key={member.user_id} style={groupStyles.memberRow}>
                  <View style={[groupStyles.memberAvatar, { backgroundColor: getMemberColor(index) }]}>
                    <Text style={groupStyles.memberInitials}>{getInitials(getDisplayName(member))}</Text>
                  </View>
                  <View style={groupStyles.memberCopy}>
                    <Text style={groupStyles.memberName}>{getDisplayName(member)}</Text>
                    <Text style={groupStyles.memberMeta}>
                      {member.role === "owner" ? "admin" : "miembro"}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
            <Button label="Invitar mas miembros" onPress={handleInviteMembers} variant="secondary" />
          </Card>

          <Card>
            <Text style={groupStyles.sectionHeading}>Tu estado</Text>
            <Text style={groupStyles.heroBody}>Marca si este mes entras o no en la ruleta.</Text>
            <Button
              label="Estoy disponible"
              onPress={() => handleAvailability("available")}
              variant="secondary"
            />
            <Button
              label="No podre asistir"
              onPress={() => handleAvailability("unavailable")}
              variant="secondary"
            />
          </Card>

          <Card>
            <Text style={groupStyles.sectionHeading}>Siguiente paso</Text>
            <Link href={`/group/${params.id}/ranking`}>Ver ranking anual</Link>
            {visit ? (
              <Link href={`/group/${params.id}/visit?visitId=${visit.id}`}>Ver y dejar reseñas</Link>
            ) : null}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

const groupStyles = StyleSheet.create({
  kicker: {
    color: "#9f3a1d",
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1.2,
    fontSize: 12,
  },
  heroTitle: {
    color: "#2d1f14",
    fontSize: 30,
    lineHeight: 34,
    fontWeight: "800",
  },
  heroBody: {
    color: "#6c5b4a",
    fontSize: 15,
    lineHeight: 22,
  },
  selectedWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  selectedBadge: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: "#9f3a1d",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: "#f3cf9f",
  },
  selectedInitials: {
    color: "#fff9f0",
    fontSize: 34,
    fontWeight: "900",
  },
  selectedTextWrap: {
    flex: 1,
    gap: 6,
  },
  selectedName: {
    fontSize: 28,
    lineHeight: 30,
    fontWeight: "800",
    color: "#2d1f14",
  },
  selectedMeta: {
    color: "#6c5b4a",
    fontSize: 15,
    lineHeight: 22,
  },
  sectionHeading: {
    fontWeight: "800",
    fontSize: 20,
    color: "#2d1f14",
  },
  membersList: {
    gap: 10,
  },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 4,
  },
  memberAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  memberInitials: {
    color: "#fff9f0",
    fontWeight: "800",
    fontSize: 16,
  },
  memberCopy: {
    gap: 2,
  },
  memberName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#2d1f14",
  },
  memberMeta: {
    fontSize: 13,
    color: "#8b7967",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
});

const rouletteStyles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    gap: 18,
    paddingTop: 10,
  },
  pointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 14,
    borderRightWidth: 14,
    borderBottomWidth: 24,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: "#2d1f14",
    marginBottom: -14,
    zIndex: 2,
  },
  wheel: {
    width: WHEEL_SIZE,
    height: WHEEL_SIZE,
    borderRadius: WHEEL_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f8ead6",
    borderWidth: 10,
    borderColor: "#2d1f14",
    shadowColor: "#2d1f14",
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: {
      width: 0,
      height: 12,
    },
    elevation: 8,
    overflow: "hidden",
  },
  svg: {
    position: "absolute",
    top: 0,
    left: 0,
  },
  wheelItem: {
    position: "absolute",
    top: WHEEL_SIZE / 2 - ITEM_SIZE / 2,
    left: WHEEL_SIZE / 2 - ITEM_SIZE / 2,
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    borderRadius: ITEM_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff4e8",
    backgroundColor: "#2d1f14",
  },
  wheelInitials: {
    color: "#fff9f0",
    fontWeight: "900",
    fontSize: 18,
  },
  centerBadge: {
    width: 114,
    height: 114,
    borderRadius: 57,
    backgroundColor: "#2d1f14",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 6,
    borderColor: "#f2b56b",
  },
  centerTitle: {
    color: "#fff8ef",
    fontSize: 20,
    fontWeight: "900",
  },
  centerSubtitle: {
    color: "#f2b56b",
    fontSize: 16,
    fontWeight: "700",
  },
});
