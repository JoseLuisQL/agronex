// expo/app/(admin)/schedules.tsx
// Módulo de Programación y Control de Labores Agrícolas (Retrasos, Repeticiones y Correcciones)
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes - Lucide Icons

import React, { useMemo, useState } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  TextInput,
  StyleSheet,
} from 'react-native';
import { useApp } from '../../src/context/AppProvider';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Icon } from '../../src/theme/icons';
import { Radius, Spacing, Fonts } from '../../src/theme/tokens';
import {
  Card,
  Badge,
  Button,
  Header,
  StatCard,
  GuideStrip,
  useToast,
} from '../../src/components';
import { CalligraphRNText as Text } from '../../src/components/ui';
import {
  computeScheduleDelayDays,
  getScheduleControlState,
  getTodayLimaKey,
  type ActivityType,
  type ClientAction,
  type LaborSchedule,
} from '../../../packages/contracts/src';

const ACTIVITY_TYPES: Array<{ key: ActivityType; label: string }> = [
  { key: 'RIEGO', label: 'Riego' },
  { key: 'FERTILIZACION', label: 'Fertilización' },
  { key: 'PODA', label: 'Poda' },
  { key: 'SANIDAD', label: 'Sanidad' },
  { key: 'COSECHA', label: 'Cosecha' },
  { key: 'POSTCOSECHA', label: 'Postcosecha' },
  { key: 'APLICACION_INSUMOS', label: 'Insumos' },
];

const CONTROL_STATE_META: Record<
  string,
  { label: string; variant: 'success' | 'warning' | 'danger' | 'neutral' | 'info' }
> = {
  AL_DIA: { label: 'Al día', variant: 'info' },
  RETRASADA: { label: 'Retrasada', variant: 'danger' },
  EJECUTADA_A_TIEMPO: { label: 'Ejecutada a tiempo', variant: 'success' },
  EJECUTADA_CON_RETRASO: { label: 'Ejecutada con retraso', variant: 'warning' },
  CANCELADA: { label: 'Cancelada', variant: 'neutral' },
};

export default function SchedulesScreen() {
  const { snapshot, dispatch, user } = useApp();
  const { colors } = useTheme();
  const { isDesktop } = useResponsive();
  const toast = useToast();

  const todayKey = snapshot?.todayKey || getTodayLimaKey();
  const lots = useMemo(() => snapshot?.lots || [], [snapshot?.lots]);
  const producers = useMemo(() => snapshot?.producers || [], [snapshot?.producers]);
  const schedules = useMemo(() => snapshot?.schedules || [], [snapshot?.schedules]);

  // Formulario de nueva programación
  const [formLotId, setFormLotId] = useState<string>('');
  const [formType, setFormType] = useState<ActivityType>('RIEGO');
  const [formDate, setFormDate] = useState(todayKey);
  const [formResponsible, setFormResponsible] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [showForm, setShowForm] = useState(false);

  // Reprogramación inline
  const [reprogrammingId, setReprogrammingId] = useState<string | null>(null);
  const [reprogramDate, setReprogramDate] = useState(todayKey);
  const [cancelingId, setCancelingId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const [statusFilter, setStatusFilter] = useState<'TODAS' | 'PENDIENTE' | 'RETRASADA' | 'EJECUTADA' | 'CANCELADA'>('TODAS');

  const stats = useMemo(() => {
    let pending = 0;
    let delayed = 0;
    let executed = 0;
    let executedLate = 0;
    for (const s of schedules) {
      const state = getScheduleControlState(s, todayKey);
      if (state === 'AL_DIA') pending += 1;
      if (state === 'RETRASADA') delayed += 1;
      if (state === 'EJECUTADA_A_TIEMPO') executed += 1;
      if (state === 'EJECUTADA_CON_RETRASO') {
        executed += 1;
        executedLate += 1;
      }
    }
    return { pending, delayed, executed, executedLate };
  }, [schedules, todayKey]);

  const filteredSchedules = useMemo(() => {
    return schedules.filter((s) => {
      if (statusFilter === 'TODAS') return true;
      if (statusFilter === 'RETRASADA') {
        return getScheduleControlState(s, todayKey) === 'RETRASADA';
      }
      return s.status === statusFilter;
    });
  }, [schedules, statusFilter, todayKey]);

  const resolveLot = (lotId: string) => lots.find((l) => l.id === lotId);
  const resolveProducerName = (producerId: string) =>
    producers.find((p) => p.id === producerId)?.fullName || 'Productor';

  const handleCreate = () => {
    if (!formLotId) {
      toast.warning('Lote requerido', 'Seleccione el lote para programar la labor.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(formDate)) {
      toast.warning('Fecha inválida', 'Ingrese la fecha programada en formato AAAA-MM-DD.');
      return;
    }
    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'SCHEDULE_CREATE',
      payload: {
        lotId: formLotId,
        activityType: formType,
        plannedDate: formDate,
        responsibleName: formResponsible.trim() || undefined,
        notes: formNotes.trim() || undefined,
      },
    };
    dispatch(action);
    toast.success('Labor Programada', 'La labor quedó registrada en el plan de campo.');
    setFormNotes('');
    setFormResponsible('');
    setShowForm(false);
  };

  const handleReprogram = (schedule: LaborSchedule) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(reprogramDate)) {
      toast.warning('Fecha inválida', 'Ingrese la nueva fecha en formato AAAA-MM-DD.');
      return;
    }
    // La reprogramación crea una nueva programación vinculada y cancela la original
    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'SCHEDULE_CREATE',
      payload: {
        lotId: schedule.lotId,
        activityType: schedule.activityType,
        plannedDate: reprogramDate,
        responsibleName: schedule.responsibleName,
        notes: schedule.notes,
        reprogrammedFromId: schedule.id,
      },
    };
    dispatch(action);
    toast.success('Labor Reprogramada', `Nueva fecha: ${reprogramDate}`);
    setReprogrammingId(null);
  };

  const handleCancel = (scheduleId: string) => {
    if (cancelReason.trim().length < 5) {
      toast.warning('Motivo requerido', 'Ingrese un motivo de cancelación de al menos 5 caracteres.');
      return;
    }
    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'SCHEDULE_UPDATE',
      payload: {
        id: scheduleId,
        changes: { status: 'CANCELADA', cancelReason: cancelReason.trim() },
      },
    };
    dispatch(action);
    toast.success('Programación Cancelada', 'La labor programada fue cancelada.');
    setCancelingId(null);
    setCancelReason('');
  };

  const handleDelete = (scheduleId: string) => {
    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'SCHEDULE_DELETE',
      payload: { id: scheduleId },
    };
    dispatch(action);
    toast.success('Programación Eliminada', 'El registro fue retirado del plan.');
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header
        title="Programación de Labores"
        subtitle="Planificación y control de campo - Andarapa"
        showBack
        rightAction={
          <Button
            title="Programar"
            variant="primary"
            size="sm"
            icon={<Icon name="add" size={14} color={colors.onPrimary} />}
            onPress={() => setShowForm((v) => !v)}
          />
        }
      />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.webWrapper, isDesktop && styles.webWrapperDesktop]}>
          <GuideStrip
            steps={[
              {
                icon: 'calendar',
                title: 'Programe la labor',
                description: 'Defina qué se hará, en qué lote, cuándo y quién es responsable.',
              },
              {
                icon: 'user',
                title: 'El productor ejecuta',
                description: 'En campo registra la labor real desde su aplicación.',
              },
              {
                icon: 'clock',
                title: 'Controle el cumplimiento',
                description: 'El sistema compara fechas y muestra retrasos, repeticiones y correcciones.',
              },
            ]}
          />

          {/* KPIs de control operativo */}
          <View style={isDesktop ? styles.statsGridDesktop : styles.statsGrid}>
            <StatCard
              label="Pendientes al día"
              value={String(stats.pending)}
              subtext="Dentro de plazo"
              icon={<Icon name="calendar" size={16} color={colors.primary} />}
              style={isDesktop ? styles.statCardDesktop : styles.statCardMobile}
            />
            <StatCard
              label="Retrasadas"
              value={String(stats.delayed)}
              subtext="Fuera de plazo"
              icon={<Icon name="clock" size={16} color={colors.danger} />}
              style={isDesktop ? styles.statCardDesktop : styles.statCardMobile}
            />
            <StatCard
              label="Ejecutadas"
              value={String(stats.executed)}
              subtext={`${stats.executedLate} con retraso`}
              icon={<Icon name="check-circle" size={16} color={colors.primary} />}
              style={isDesktop ? styles.statCardDesktop : styles.statCardMobile}
            />
            <StatCard
              label="Total Programadas"
              value={String(schedules.length)}
              subtext="Plan de campo"
              icon={<Icon name="clipboard_check" size={16} color={colors.harvest} />}
              style={isDesktop ? styles.statCardDesktop : styles.statCardMobile}
            />
          </View>

          {/* Formulario de nueva programación */}
          {showForm && (
            <Card style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.cardHeaderRow}>
                <Icon name="calendar" size={16} color={colors.primary} />
                <Text style={[styles.cardHeaderTitle, { color: colors.text }]}>
                  Nueva Labor Programada
                </Text>
              </View>
              <Text style={[styles.formGuideText, { color: colors.textSecondary }]}>
                Complete los 4 campos en orden: primero el lote, luego el tipo de labor, la fecha en que
                debería ejecutarse y el responsable. Al guardar, el productor verá la programación en su
                aplicación de inmediato.
              </Text>

              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>1. ¿En qué lote se hará la labor?</Text>
              <View style={styles.chipsRow}>
                {lots.slice(0, 8).map((lot) => {
                  const isSel = formLotId === lot.id;
                  return (
                    <Pressable
                      key={lot.id}
                      onPress={() => setFormLotId(lot.id)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: isSel ? colors.primarySoft : colors.surface,
                          borderColor: isSel ? colors.primary : colors.border,
                        },
                      ]}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isSel }}
                      accessibilityLabel={`Lote ${lot.code}`}
                    >
                      <Text style={[styles.chipText, { color: isSel ? colors.primary : colors.text }]}>
                        {lot.code}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>2. ¿Qué tipo de labor se programará?</Text>
              <View style={styles.chipsRow}>
                {ACTIVITY_TYPES.map((t) => {
                  const isSel = formType === t.key;
                  return (
                    <Pressable
                      key={t.key}
                      onPress={() => setFormType(t.key)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: isSel ? colors.primarySoft : colors.surface,
                          borderColor: isSel ? colors.primary : colors.border,
                        },
                      ]}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isSel }}
                      accessibilityLabel={t.label}
                    >
                      <Text style={[styles.chipText, { color: isSel ? colors.primary : colors.text }]}>
                        {t.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                3. ¿Para qué día se programa? (AAAA-MM-DD)
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
                ]}
                value={formDate}
                onChangeText={setFormDate}
                placeholder="2025-06-15"
                placeholderTextColor={colors.textMuted}
                maxLength={10}
                accessibilityLabel="Fecha programada"
              />

              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>4. ¿Quién será el responsable de ejecutarla?</Text>
              <TextInput
                style={[
                  styles.textInput,
                  { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
                ]}
                value={formResponsible}
                onChangeText={setFormResponsible}
                placeholder="Nombre del responsable de campo"
                placeholderTextColor={colors.textMuted}
                maxLength={60}
                accessibilityLabel="Responsable designado"
              />

              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Notas:</Text>
              <TextInput
                style={[
                  styles.textInput,
                  { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
                ]}
                value={formNotes}
                onChangeText={setFormNotes}
                placeholder="Instrucciones técnicas opcionales"
                placeholderTextColor={colors.textMuted}
                maxLength={200}
                accessibilityLabel="Notas de la programación"
              />

              <View style={styles.formActionsRow}>
                <Button
                  title="Guardar Programación"
                  variant="primary"
                  size="md"
                  iconName="check"
                  onPress={handleCreate}
                />
                <Button
                  title="Cerrar"
                  variant="ghost"
                  size="md"
                  onPress={() => setShowForm(false)}
                />
              </View>
            </Card>
          )}

          {/* Filtros de estado */}
          <View style={styles.chipsRow}>
            {(
              [
                { key: 'TODAS', label: 'Todas' },
                { key: 'PENDIENTE', label: 'Pendientes' },
                { key: 'RETRASADA', label: 'Retrasadas' },
                { key: 'EJECUTADA', label: 'Ejecutadas' },
                { key: 'CANCELADA', label: 'Canceladas' },
              ] as const
            ).map((f) => {
              const isSel = statusFilter === f.key;
              return (
                <Pressable
                  key={f.key}
                  onPress={() => setStatusFilter(f.key)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: isSel ? colors.primarySoft : colors.surface,
                      borderColor: isSel ? colors.primary : colors.border,
                    },
                  ]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSel }}
                  accessibilityLabel={`Filtro ${f.label}`}
                >
                  <Text style={[styles.chipText, { color: isSel ? colors.primary : colors.text }]}>
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Lista de programaciones */}
          {filteredSchedules.length === 0 && (
            <Card style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Icon name="calendar" size={28} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {statusFilter === 'TODAS' ? 'Aún no hay labores programadas' : 'Nada en este estado'}
              </Text>
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {statusFilter === 'TODAS'
                  ? 'Empiece programando la primera labor: elija el lote, la fecha y el responsable. El productor la verá en su aplicación al instante.'
                  : 'No hay programaciones en este estado. Pruebe con otro filtro o programe una nueva labor.'}
              </Text>
              <Button
                title="Programar la primera labor"
                variant="primary"
                size="sm"
                icon={<Icon name="add" size={14} color={colors.onPrimary} />}
                onPress={() => setShowForm(true)}
              />
            </Card>
          )}

          {filteredSchedules.map((schedule) => {
            const lot = resolveLot(schedule.lotId);
            const state = getScheduleControlState(schedule, todayKey);
            const meta = CONTROL_STATE_META[state];
            const delayDays = computeScheduleDelayDays(schedule, todayKey);
            const isReprogramming = reprogrammingId === schedule.id;
            const isCanceling = cancelingId === schedule.id;

            return (
              <Card
                key={schedule.id}
                style={[styles.scheduleCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={styles.scheduleHeaderRow}>
                  <View style={styles.scheduleTitleCol}>
                    <View style={styles.scheduleTitleRow}>
                      <Text style={[styles.scheduleType, { color: colors.text }]}>
                        {ACTIVITY_TYPES.find((t) => t.key === schedule.activityType)?.label || schedule.activityType}
                      </Text>
                      <Badge variant={meta.variant} size="sm" label={meta.label} />
                      {schedule.reprogrammedFromId ? (
                        <Badge variant="info" size="sm" label="Reprogramada" />
                      ) : null}
                      {schedule.repetitionOfScheduleId ? (
                        <Badge variant="warning" size="sm" label="Repetición" />
                      ) : null}
                    </View>
                    <Text style={[styles.scheduleMeta, { color: colors.textSecondary }]}>
                      {lot?.code || 'Lote'} - {resolveProducerName(schedule.producerId)}
                    </Text>
                  </View>
                </View>

                <View style={styles.scheduleFactsRow}>
                  <View style={styles.factItem}>
                    <Icon name="calendar" size={13} color={colors.textMuted} />
                    <Text style={[styles.factText, { color: colors.textSecondary }]}>
                      Programada: {schedule.plannedDate}
                    </Text>
                  </View>
                  {schedule.executedDate ? (
                    <View style={styles.factItem}>
                      <Icon name="check" size={13} color={colors.primary} />
                      <Text style={[styles.factText, { color: colors.textSecondary }]}>
                        Ejecutada: {schedule.executedDate}
                      </Text>
                    </View>
                  ) : null}
                  {delayDays > 0 ? (
                    <View style={styles.factItem}>
                      <Icon name="clock" size={13} color={colors.danger} />
                      <Text style={[styles.factText, { color: colors.danger }]}>
                        {delayDays} {delayDays === 1 ? 'día' : 'días'} de retraso
                      </Text>
                    </View>
                  ) : null}
                </View>

                {schedule.responsibleName ? (
                  <View style={styles.factItem}>
                    <Icon name="user" size={13} color={colors.textMuted} />
                    <Text style={[styles.factText, { color: colors.textSecondary }]}>
                      Responsable: {schedule.responsibleName}
                    </Text>
                  </View>
                ) : null}
                {schedule.notes ? (
                  <Text style={[styles.notesText, { color: colors.textMuted }]} numberOfLines={2}>
                    {schedule.notes}
                  </Text>
                ) : null}
                {schedule.cancelReason ? (
                  <Text style={[styles.notesText, { color: colors.danger }]} numberOfLines={2}>
                    Motivo de cancelación: {schedule.cancelReason}
                  </Text>
                ) : null}

                {/* Acciones operativas para programaciones pendientes */}
                {schedule.status === 'PENDIENTE' && (
                  <View style={styles.actionsRow}>
                    <Pressable
                      onPress={() => {
                        setReprogrammingId(isReprogramming ? null : schedule.id);
                        setReprogramDate(todayKey);
                        setCancelingId(null);
                      }}
                      style={[styles.actionBtn, { borderColor: colors.border, backgroundColor: colors.surface }]}
                      accessibilityRole="button"
                      accessibilityLabel="Reprogramar labor"
                    >
                      <Icon name="calendar" size={13} color={colors.primary} />
                      <Text style={[styles.actionBtnText, { color: colors.primary }]}>Reprogramar</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        setCancelingId(isCanceling ? null : schedule.id);
                        setReprogrammingId(null);
                      }}
                      style={[styles.actionBtn, { borderColor: colors.border, backgroundColor: colors.surface }]}
                      accessibilityRole="button"
                      accessibilityLabel="Cancelar programación"
                    >
                      <Icon name="close" size={13} color={colors.harvest} />
                      <Text style={[styles.actionBtnText, { color: colors.harvest }]}>Cancelar</Text>
                    </Pressable>
                    {user?.role === 'admin' && (
                      <Pressable
                        onPress={() => handleDelete(schedule.id)}
                        style={[styles.actionBtn, { borderColor: colors.border, backgroundColor: colors.surface }]}
                        accessibilityRole="button"
                        accessibilityLabel="Eliminar programación"
                      >
                        <Icon name="trash" size={13} color={colors.danger} />
                        <Text style={[styles.actionBtnText, { color: colors.danger }]}>Eliminar</Text>
                      </Pressable>
                    )}
                  </View>
                )}

                {/* Panel inline de reprogramación */}
                {isReprogramming && (
                  <View style={[styles.inlinePanel, { borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                      Nueva fecha (AAAA-MM-DD):
                    </Text>
                    <View style={styles.inlinePanelRow}>
                      <TextInput
                        style={[
                          styles.textInput,
                          styles.inlineInput,
                          { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
                        ]}
                        value={reprogramDate}
                        onChangeText={setReprogramDate}
                        placeholder="2025-06-20"
                        placeholderTextColor={colors.textMuted}
                        maxLength={10}
                        accessibilityLabel="Nueva fecha programada"
                      />
                      <Button
                        title="Aplicar"
                        variant="primary"
                        size="sm"
                        onPress={() => handleReprogram(schedule)}
                      />
                    </View>
                  </View>
                )}

                {/* Panel inline de cancelación */}
                {isCanceling && (
                  <View style={[styles.inlinePanel, { borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                      Motivo de cancelación:
                    </Text>
                    <View style={styles.inlinePanelRow}>
                      <TextInput
                        style={[
                          styles.textInput,
                          styles.inlineInput,
                          { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
                        ]}
                        value={cancelReason}
                        onChangeText={setCancelReason}
                        placeholder="Ej: lluvias intensas en el sector"
                        placeholderTextColor={colors.textMuted}
                        maxLength={120}
                        accessibilityLabel="Motivo de cancelación"
                      />
                      <Button
                        title="Confirmar"
                        variant="danger"
                        size="sm"
                        onPress={() => handleCancel(schedule.id)}
                      />
                    </View>
                  </View>
                )}
              </Card>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { flex: 1 },
  content: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: 64,
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
  },
  webWrapper: { width: '100%', gap: Spacing.sm },
  webWrapperDesktop: { maxWidth: 1280, alignSelf: 'center' },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statsGridDesktop: {
    flexDirection: 'row',
    gap: 12,
  },
  statCardMobile: { width: '47%', flexGrow: 1 },
  statCardDesktop: { flex: 1 },
  formCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 8,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  cardHeaderTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '700',
  },
  fieldLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    minHeight: 34,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontFamily: Fonts.heading,
    fontSize: 12,
    fontWeight: '600',
  },
  textInput: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontFamily: Fonts.body,
    fontSize: 13,
    minHeight: 40,
  },
  formActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    alignItems: 'center',
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  formGuideText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  emptyText: {
    fontFamily: Fonts.body,
    fontSize: 13,
    textAlign: 'center',
  },
  scheduleCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 6,
  },
  scheduleHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  scheduleTitleCol: { flex: 1, gap: 2 },
  scheduleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  scheduleType: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '700',
  },
  scheduleMeta: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  scheduleFactsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  factItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  factText: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  notesText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontStyle: 'italic',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
    minHeight: 32,
  },
  actionBtnText: {
    fontFamily: Fonts.heading,
    fontSize: 12,
    fontWeight: '600',
  },
  inlinePanel: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    marginTop: 6,
    gap: 4,
  },
  inlinePanelRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  inlineInput: { flex: 1 },
});
