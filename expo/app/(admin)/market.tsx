// expo/app/(admin)/market.tsx
// Módulo de Acceso a Mercados: Requisitos de Certificación, Compradores Contactados
// y Oportunidades Atribuibles al Código QR Público de Trazabilidad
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
  getTodayLimaKey,
  type BuyerContactOrigin,
  type BuyerContactStatus,
  type CertificationType,
  type CertificationRequirementStatus,
  type ClientAction,
} from '../../../packages/contracts/src';

const CERT_TYPES: Array<{ key: CertificationType; label: string }> = [
  { key: 'GLOBALGAP', label: 'GlobalG.A.P.' },
  { key: 'SENASA_BPA', label: 'SENASA BPA' },
  { key: 'ORGANICO', label: 'Orgánico' },
  { key: 'FAIRTRADE', label: 'Fairtrade' },
  { key: 'OTRO', label: 'Otro' },
];

const CERT_STATUS_META: Record<CertificationRequirementStatus, { label: string; variant: 'success' | 'warning' | 'danger' | 'neutral' | 'info' }> = {
  PENDIENTE: { label: 'Pendiente', variant: 'neutral' },
  EN_PROCESO: { label: 'En proceso', variant: 'info' },
  CUMPLIDO: { label: 'Cumplido', variant: 'success' },
  NO_APLICA: { label: 'No aplica', variant: 'neutral' },
};

const BUYER_ORIGINS: Array<{ key: BuyerContactOrigin; label: string }> = [
  { key: 'QR_PUBLICO', label: 'QR Público' },
  { key: 'REFERENCIA', label: 'Referencia' },
  { key: 'FERIA', label: 'Feria' },
  { key: 'PROSPECCION', label: 'Prospección' },
  { key: 'OTRO', label: 'Otro' },
];

const BUYER_STATUSES: Array<{ key: BuyerContactStatus; label: string }> = [
  { key: 'CONTACTADO', label: 'Contactado' },
  { key: 'INTERESADO', label: 'Interesado' },
  { key: 'NEGOCIACION', label: 'Negociación' },
  { key: 'OPORTUNIDAD', label: 'Oportunidad' },
  { key: 'CERRADO', label: 'Venta cerrada' },
  { key: 'DESCARTADO', label: 'Descartado' },
];

const BUYER_STATUS_META: Record<BuyerContactStatus, { variant: 'success' | 'warning' | 'danger' | 'neutral' | 'info' }> = {
  CONTACTADO: { variant: 'neutral' },
  INTERESADO: { variant: 'info' },
  NEGOCIACION: { variant: 'warning' },
  OPORTUNIDAD: { variant: 'warning' },
  CERRADO: { variant: 'success' },
  DESCARTADO: { variant: 'danger' },
};

const NEXT_STATUS: Partial<Record<CertificationRequirementStatus, CertificationRequirementStatus>> = {
  PENDIENTE: 'EN_PROCESO',
  EN_PROCESO: 'CUMPLIDO',
  CUMPLIDO: 'PENDIENTE',
};

export default function MarketScreen() {
  const { snapshot, dispatch } = useApp();
  const { colors } = useTheme();
  const { isDesktop } = useResponsive();
  const toast = useToast();

  const todayKey = snapshot?.todayKey || getTodayLimaKey();
  const producers = useMemo(() => snapshot?.producers || [], [snapshot?.producers]);
  const requirements = useMemo(
    () => snapshot?.certificationRequirements || [],
    [snapshot?.certificationRequirements]
  );
  const buyerContacts = useMemo(() => snapshot?.buyerContacts || [], [snapshot?.buyerContacts]);
  const lots = useMemo(() => snapshot?.lots || [], [snapshot?.lots]);

  const [selectedProducerId, setSelectedProducerId] = useState<string>('TODOS');

  // Formulario de nuevo requisito de certificación
  const [showCertForm, setShowCertForm] = useState(false);
  const [certProducerId, setCertProducerId] = useState('');
  const [certType, setCertType] = useState<CertificationType>('GLOBALGAP');
  const [certRequirement, setCertRequirement] = useState('');
  const [certDueDate, setCertDueDate] = useState('');

  // Formulario de nuevo comprador contactado
  const [showBuyerForm, setShowBuyerForm] = useState(false);
  const [buyerProducerId, setBuyerProducerId] = useState('');
  const [buyerCompany, setBuyerCompany] = useState('');
  const [buyerContactName, setBuyerContactName] = useState('');
  const [buyerCountry, setBuyerCountry] = useState('');
  const [buyerChannel, setBuyerChannel] = useState('');
  const [buyerOrigin, setBuyerOrigin] = useState<BuyerContactOrigin>('QR_PUBLICO');
  const [buyerStatus, setBuyerStatus] = useState<BuyerContactStatus>('CONTACTADO');
  const [buyerDate, setBuyerDate] = useState(todayKey);
  const [buyerNotes, setBuyerNotes] = useState('');

  const stats = useMemo(() => {
    const qrOpportunities = buyerContacts.filter(
      (b) => b.origin === 'QR_PUBLICO' && ['OPORTUNIDAD', 'NEGOCIACION', 'CERRADO'].includes(b.status)
    ).length;
    const closed = buyerContacts.filter((b) => b.status === 'CERRADO').length;
    const completed = requirements.filter((r) => r.status === 'CUMPLIDO').length;
    return {
      totalBuyers: buyerContacts.length,
      qrOpportunities,
      closed,
      certProgress: requirements.length > 0 ? Math.round((completed / requirements.length) * 100) : 0,
    };
  }, [buyerContacts, requirements]);

  const filteredRequirements = useMemo(() => {
    if (selectedProducerId === 'TODOS') return requirements;
    return requirements.filter((r) => r.producerId === selectedProducerId);
  }, [requirements, selectedProducerId]);

  // Progreso por tipo de certificacion para la visualizacion guiada
  const certProgressByType = useMemo(() => {
    const grouped = new Map<string, { total: number; completed: number }>();
    for (const req of filteredRequirements) {
      const entry = grouped.get(req.certificationType) || { total: 0, completed: 0 };
      entry.total += 1;
      if (req.status === 'CUMPLIDO') entry.completed += 1;
      grouped.set(req.certificationType, entry);
    }
    return Array.from(grouped.entries()).map(([type, data]) => ({
      type: type as CertificationType,
      total: data.total,
      completed: data.completed,
      percent: Math.round((data.completed / data.total) * 100),
    }));
  }, [filteredRequirements]);


  const filteredBuyers = useMemo(() => {
    if (selectedProducerId === 'TODOS') return buyerContacts;
    return buyerContacts.filter((b) => b.producerId === selectedProducerId);
  }, [buyerContacts, selectedProducerId]);

  const resolveProducerName = (producerId: string) =>
    producers.find((p) => p.id === producerId)?.fullName || 'Productor';

  const handleCreateRequirement = () => {
    if (!certProducerId) {
      toast.warning('Productor requerido', 'Seleccione el productor para el requisito.');
      return;
    }
    if (certRequirement.trim().length < 3) {
      toast.warning('Requisito inválido', 'Describa el requisito de certificación.');
      return;
    }
    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'CERT_REQUIREMENT_CREATE',
      payload: {
        producerId: certProducerId,
        certificationType: certType,
        requirement: certRequirement.trim(),
        dueDate: /^\d{4}-\d{2}-\d{2}$/.test(certDueDate) ? certDueDate : undefined,
      },
    };
    dispatch(action);
    toast.success('Requisito Registrado', 'El requisito de certificación fue agregado al plan.');
    setCertRequirement('');
    setCertDueDate('');
    setShowCertForm(false);
  };

  const handleCycleRequirementStatus = (id: string, current: CertificationRequirementStatus) => {
    const next = NEXT_STATUS[current];
    if (!next) return;
    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'CERT_REQUIREMENT_UPDATE',
      payload: { id, changes: { status: next } },
    };
    dispatch(action);
    toast.success(
      'Estado Actualizado',
      next === 'CUMPLIDO' ? 'Requisito marcado como cumplido.' : `Requisito en estado ${CERT_STATUS_META[next].label}.`
    );
  };

  const handleDeleteRequirement = (id: string) => {
    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'CERT_REQUIREMENT_DELETE',
      payload: { id },
    };
    dispatch(action);
    toast.success('Requisito Eliminado', 'El requisito fue retirado del plan de certificación.');
  };

  const handleCreateBuyer = () => {
    if (!buyerProducerId) {
      toast.warning('Productor requerido', 'Seleccione el productor asociado al contacto.');
      return;
    }
    if (buyerCompany.trim().length < 2) {
      toast.warning('Empresa requerida', 'Ingrese el nombre de la empresa compradora.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(buyerDate)) {
      toast.warning('Fecha inválida', 'Ingrese la fecha de contacto en formato AAAA-MM-DD.');
      return;
    }
    const producerLots = lots.filter((l) => l.producerId === buyerProducerId);
    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'BUYER_CONTACT_CREATE',
      payload: {
        producerId: buyerProducerId,
        lotId: producerLots[0]?.id,
        companyName: buyerCompany.trim(),
        contactName: buyerContactName.trim() || undefined,
        country: buyerCountry.trim() || undefined,
        channel: buyerChannel.trim() || undefined,
        origin: buyerOrigin,
        status: buyerStatus,
        contactDate: buyerDate,
        notes: buyerNotes.trim() || undefined,
      },
    };
    dispatch(action);
    toast.success('Comprador Registrado', 'El contacto comercial fue agregado al pipeline.');
    setBuyerCompany('');
    setBuyerContactName('');
    setBuyerCountry('');
    setBuyerChannel('');
    setBuyerNotes('');
    setShowBuyerForm(false);
  };

  const handleAdvanceBuyerStatus = (id: string, current: BuyerContactStatus) => {
    const order: BuyerContactStatus[] = ['CONTACTADO', 'INTERESADO', 'NEGOCIACION', 'OPORTUNIDAD', 'CERRADO'];
    const idx = order.indexOf(current);
    if (idx === -1 || idx >= order.length - 1) return;
    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'BUYER_CONTACT_UPDATE',
      payload: { id, changes: { status: order[idx + 1] } },
    };
    dispatch(action);
    toast.success('Pipeline Actualizado', `Contacto avanzado a ${BUYER_STATUSES.find((s) => s.key === order[idx + 1])?.label}.`);
  };

  const handleDiscardBuyer = (id: string) => {
    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'BUYER_CONTACT_UPDATE',
      payload: { id, changes: { status: 'DESCARTADO' } },
    };
    dispatch(action);
    toast.success('Contacto Descartado', 'El contacto fue marcado como descartado.');
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header
        title="Acceso a Mercados"
        subtitle="Certificaciones y compradores - Andarapa"
        showBack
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
                icon: 'shield-check',
                title: 'Requisitos de certificación',
                description: 'Registre lo que falta por cumplir y marque el avance hasta completarlo.',
              },
              {
                icon: 'users',
                title: 'Registre compradores',
                description: 'Anote cada empresa contactada y de dónde vino la oportunidad.',
              },
              {
                icon: 'qr-code',
                title: 'Mida el efecto del QR',
                description: 'El sistema cuenta las oportunidades que llegaron gracias al escaneo del código.',
              },
            ]}
          />

          {/* KPIs comerciales */}
          <View style={isDesktop ? styles.statsGridDesktop : styles.statsGrid}>
            <StatCard
              label="Compradores Contactados"
              value={String(stats.totalBuyers)}
              subtext="Pipeline comercial"
              icon={<Icon name="users" size={16} color={colors.primary} />}
              style={isDesktop ? styles.statCardDesktop : styles.statCardMobile}
            />
            <StatCard
              label="Oportunidades vía QR"
              value={String(stats.qrOpportunities)}
              subtext="Atribuibles al escaneo"
              icon={<Icon name="qr-code" size={16} color={colors.primary} />}
              style={isDesktop ? styles.statCardDesktop : styles.statCardMobile}
            />
            <StatCard
              label="Ventas Cerradas"
              value={String(stats.closed)}
              subtext="Negocios concretados"
              icon={<Icon name="check-circle" size={16} color={colors.primary} />}
              style={isDesktop ? styles.statCardDesktop : styles.statCardMobile}
            />
            <StatCard
              label="Avance Certificación"
              value={`${stats.certProgress}%`}
              subtext="Requisitos cumplidos"
              icon={<Icon name="shield-check" size={16} color={colors.harvest} />}
              style={isDesktop ? styles.statCardDesktop : styles.statCardMobile}
            />
          </View>

          {/* Filtro por productor */}
          <View style={styles.chipsRow}>
            <Pressable
              onPress={() => setSelectedProducerId('TODOS')}
              style={[
                styles.chip,
                {
                  backgroundColor: selectedProducerId === 'TODOS' ? colors.primarySoft : colors.surface,
                  borderColor: selectedProducerId === 'TODOS' ? colors.primary : colors.border,
                },
              ]}
              accessibilityRole="radio"
              accessibilityState={{ selected: selectedProducerId === 'TODOS' }}
              accessibilityLabel="Todos los productores"
            >
              <Text style={[styles.chipText, { color: selectedProducerId === 'TODOS' ? colors.primary : colors.text }]}>
                Todos
              </Text>
            </Pressable>
            {producers.slice(0, 6).map((prod) => {
              const isSel = selectedProducerId === prod.id;
              return (
                <Pressable
                  key={prod.id}
                  onPress={() => setSelectedProducerId(prod.id)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: isSel ? colors.primarySoft : colors.surface,
                      borderColor: isSel ? colors.primary : colors.border,
                    },
                  ]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSel }}
                  accessibilityLabel={prod.fullName}
                >
                  <Text style={[styles.chipText, { color: isSel ? colors.primary : colors.text }]} numberOfLines={1}>
                    {prod.fullName.split(' ')[0]}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* SECCIÓN 1: REQUISITOS DE CERTIFICACIÓN */}
          <Card style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionTitleRow}>
                <Icon name="shield-check" size={16} color={colors.primary} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Requisitos de Certificación
                </Text>
              </View>
              <Button
                title="Agregar"
                variant="secondary"
                size="sm"
                icon={<Icon name="add" size={13} color={colors.primary} />}
                onPress={() => setShowCertForm((v) => !v)}
              />
            </View>

            {showCertForm && (
              <View style={[styles.inlineForm, { borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Productor:</Text>
                <View style={styles.chipsRow}>
                  {producers.slice(0, 6).map((prod) => {
                    const isSel = certProducerId === prod.id;
                    return (
                      <Pressable
                        key={prod.id}
                        onPress={() => setCertProducerId(prod.id)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: isSel ? colors.primarySoft : colors.surface,
                            borderColor: isSel ? colors.primary : colors.border,
                          },
                        ]}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: isSel }}
                        accessibilityLabel={prod.fullName}
                      >
                        <Text style={[styles.chipText, { color: isSel ? colors.primary : colors.text }]} numberOfLines={1}>
                          {prod.fullName.split(' ')[0]}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Certificación:</Text>
                <View style={styles.chipsRow}>
                  {CERT_TYPES.map((t) => {
                    const isSel = certType === t.key;
                    return (
                      <Pressable
                        key={t.key}
                        onPress={() => setCertType(t.key)}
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

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Requisito:</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                  value={certRequirement}
                  onChangeText={setCertRequirement}
                  placeholder="Ej: Registro de aplicaciones con periodo de carencia LMR"
                  placeholderTextColor={colors.textMuted}
                  maxLength={200}
                  accessibilityLabel="Descripción del requisito"
                />

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Fecha límite (opcional):</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                  value={certDueDate}
                  onChangeText={setCertDueDate}
                  placeholder="AAAA-MM-DD"
                  placeholderTextColor={colors.textMuted}
                  maxLength={10}
                  accessibilityLabel="Fecha límite del requisito"
                />

                <View style={styles.formActionsRow}>
                  <Button title="Guardar Requisito" variant="primary" size="sm" iconName="check" onPress={handleCreateRequirement} />
                  <Button title="Cerrar" variant="ghost" size="sm" onPress={() => setShowCertForm(false)} />
                </View>
              </View>
            )}

            {certProgressByType.length > 0 && (
              <View style={styles.certProgressList}>
                {certProgressByType.map((cp) => (
                  <View key={cp.type} style={styles.certProgressItem}>
                    <View style={styles.certProgressHeader}>
                      <Text style={[styles.certProgressLabel, { color: colors.text }]}>
                        {CERT_TYPES.find((t) => t.key === cp.type)?.label || cp.type}
                      </Text>
                      <Text style={[styles.certProgressCount, { color: colors.textSecondary }]}>
                        {cp.completed} de {cp.total} cumplidos
                      </Text>
                    </View>
                    <View style={[styles.certProgressTrack, { backgroundColor: colors.border }]}>
                      <View
                        style={[
                          styles.certProgressFill,
                          {
                            backgroundColor: cp.percent === 100 ? colors.primary : colors.harvest,
                            width: `${cp.percent}%`,
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>
            )}

            {filteredRequirements.length === 0 ? (
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                Sin requisitos registrados. Agregue los requisitos de certificación para acceder a mercados de exportación.
              </Text>
            ) : (
              filteredRequirements.map((req) => {
                const meta = CERT_STATUS_META[req.status];
                return (
                  <View key={req.id} style={[styles.listRow, { borderColor: colors.border }]}>
                    <View style={styles.listRowMain}>
                      <View style={styles.listRowTitleRow}>
                        <Badge variant="info" size="sm" label={CERT_TYPES.find((t) => t.key === req.certificationType)?.label || req.certificationType} />
                        <Badge variant={meta.variant} size="sm" label={meta.label} />
                      </View>
                      <Text style={[styles.listRowTitle, { color: colors.text }]} numberOfLines={2}>
                        {req.requirement}
                      </Text>
                      <Text style={[styles.listRowMeta, { color: colors.textSecondary }]}>
                        {resolveProducerName(req.producerId)}
                        {req.dueDate ? ` - Límite: ${req.dueDate}` : ''}
                      </Text>
                    </View>
                    <View style={styles.listRowActions}>
                      {req.status !== 'NO_APLICA' && (
                        <Pressable
                          onPress={() => handleCycleRequirementStatus(req.id, req.status)}
                          style={[styles.actionBtn, { borderColor: colors.border, backgroundColor: colors.surface }]}
                          accessibilityRole="button"
                          accessibilityLabel="Avanzar estado del requisito"
                        >
                          <Icon name="check" size={13} color={colors.primary} />
                          <Text style={[styles.actionBtnText, { color: colors.primary }]}>Avanzar</Text>
                        </Pressable>
                      )}
                      <Pressable
                        onPress={() => handleDeleteRequirement(req.id)}
                        style={[styles.actionBtn, { borderColor: colors.border, backgroundColor: colors.surface }]}
                        accessibilityRole="button"
                        accessibilityLabel="Eliminar requisito"
                      >
                        <Icon name="trash" size={13} color={colors.danger} />
                      </Pressable>
                    </View>
                  </View>
                );
              })
            )}
          </Card>

          {/* SECCIÓN 2: COMPRADORES CONTACTADOS */}
          <Card style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionTitleRow}>
                <Icon name="users" size={16} color={colors.primary} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Compradores Contactados
                </Text>
              </View>
              <Button
                title="Agregar"
                variant="secondary"
                size="sm"
                icon={<Icon name="add" size={13} color={colors.primary} />}
                onPress={() => setShowBuyerForm((v) => !v)}
              />
            </View>

            {showBuyerForm && (
              <View style={[styles.inlineForm, { borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Productor:</Text>
                <View style={styles.chipsRow}>
                  {producers.slice(0, 6).map((prod) => {
                    const isSel = buyerProducerId === prod.id;
                    return (
                      <Pressable
                        key={prod.id}
                        onPress={() => setBuyerProducerId(prod.id)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: isSel ? colors.primarySoft : colors.surface,
                            borderColor: isSel ? colors.primary : colors.border,
                          },
                        ]}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: isSel }}
                        accessibilityLabel={prod.fullName}
                      >
                        <Text style={[styles.chipText, { color: isSel ? colors.primary : colors.text }]} numberOfLines={1}>
                          {prod.fullName.split(' ')[0]}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Empresa compradora:</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                  value={buyerCompany}
                  onChangeText={setBuyerCompany}
                  placeholder="Ej: Exportadora Andina S.A.C."
                  placeholderTextColor={colors.textMuted}
                  maxLength={120}
                  accessibilityLabel="Empresa compradora"
                />

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Contacto (opcional):</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                  value={buyerContactName}
                  onChangeText={setBuyerContactName}
                  placeholder="Nombre del comprador o agente"
                  placeholderTextColor={colors.textMuted}
                  maxLength={80}
                  accessibilityLabel="Nombre del contacto"
                />

                <View style={styles.dualRow}>
                  <View style={styles.dualCol}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>País:</Text>
                    <TextInput
                      style={[styles.textInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                      value={buyerCountry}
                      onChangeText={setBuyerCountry}
                      placeholder="Ej: Chile"
                      placeholderTextColor={colors.textMuted}
                      maxLength={60}
                      accessibilityLabel="País del comprador"
                    />
                  </View>
                  <View style={styles.dualCol}>
                    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Canal:</Text>
                    <TextInput
                      style={[styles.textInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                      value={buyerChannel}
                      onChangeText={setBuyerChannel}
                      placeholder="Ej: WhatsApp"
                      placeholderTextColor={colors.textMuted}
                      maxLength={60}
                      accessibilityLabel="Canal de contacto"
                    />
                  </View>
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                  Origen de la oportunidad (atribución):
                </Text>
                <View style={styles.chipsRow}>
                  {BUYER_ORIGINS.map((o) => {
                    const isSel = buyerOrigin === o.key;
                    return (
                      <Pressable
                        key={o.key}
                        onPress={() => setBuyerOrigin(o.key)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: isSel ? colors.primarySoft : colors.surface,
                            borderColor: isSel ? colors.primary : colors.border,
                          },
                        ]}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: isSel }}
                        accessibilityLabel={`Origen ${o.label}`}
                      >
                        {o.key === 'QR_PUBLICO' ? (
                          <Icon name="qr-code" size={12} color={isSel ? colors.primary : colors.textSecondary} />
                        ) : null}
                        <Text style={[styles.chipText, { color: isSel ? colors.primary : colors.text }]}>
                          {o.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Estado inicial:</Text>
                <View style={styles.chipsRow}>
                  {BUYER_STATUSES.map((s) => {
                    const isSel = buyerStatus === s.key;
                    return (
                      <Pressable
                        key={s.key}
                        onPress={() => setBuyerStatus(s.key)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: isSel ? colors.primarySoft : colors.surface,
                            borderColor: isSel ? colors.primary : colors.border,
                          },
                        ]}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: isSel }}
                        accessibilityLabel={`Estado ${s.label}`}
                      >
                        <Text style={[styles.chipText, { color: isSel ? colors.primary : colors.text }]}>
                          {s.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Fecha de contacto:</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                  value={buyerDate}
                  onChangeText={setBuyerDate}
                  placeholder="AAAA-MM-DD"
                  placeholderTextColor={colors.textMuted}
                  maxLength={10}
                  accessibilityLabel="Fecha de contacto"
                />

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Notas:</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                  value={buyerNotes}
                  onChangeText={setBuyerNotes}
                  placeholder="Ej: interesado en 2 toneladas semanales calibre 14-16"
                  placeholderTextColor={colors.textMuted}
                  maxLength={200}
                  accessibilityLabel="Notas del contacto"
                />

                <View style={styles.formActionsRow}>
                  <Button title="Guardar Contacto" variant="primary" size="sm" iconName="check" onPress={handleCreateBuyer} />
                  <Button title="Cerrar" variant="ghost" size="sm" onPress={() => setShowBuyerForm(false)} />
                </View>
              </View>
            )}

            {filteredBuyers.length === 0 ? (
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                Sin compradores registrados. Registre los contactos comerciales y su origen para medir la atribución del QR.
              </Text>
            ) : (
              filteredBuyers.map((buyer) => {
                const statusMeta = BUYER_STATUS_META[buyer.status];
                const isQr = buyer.origin === 'QR_PUBLICO';
                return (
                  <View key={buyer.id} style={[styles.listRow, { borderColor: colors.border }]}>
                    <View style={styles.listRowMain}>
                      <View style={styles.listRowTitleRow}>
                        <Badge variant={statusMeta.variant} size="sm" label={BUYER_STATUSES.find((s) => s.key === buyer.status)?.label || buyer.status} />
                        {isQr ? (
                          <Badge variant="success" size="sm" label="Vía QR" />
                        ) : (
                          <Badge variant="neutral" size="sm" label={BUYER_ORIGINS.find((o) => o.key === buyer.origin)?.label || buyer.origin} />
                        )}
                      </View>
                      <Text style={[styles.listRowTitle, { color: colors.text }]} numberOfLines={1}>
                        {buyer.companyName}
                        {buyer.country ? ` (${buyer.country})` : ''}
                      </Text>
                      <Text style={[styles.listRowMeta, { color: colors.textSecondary }]}>
                        {resolveProducerName(buyer.producerId)} - {buyer.contactDate}
                        {buyer.channel ? ` - ${buyer.channel}` : ''}
                        {buyer.contactName ? ` - ${buyer.contactName}` : ''}
                      </Text>
                      {buyer.notes ? (
                        <Text style={[styles.notesText, { color: colors.textMuted }]} numberOfLines={2}>
                          {buyer.notes}
                        </Text>
                      ) : null}
                    </View>
                    <View style={styles.listRowActions}>
                      {!['CERRADO', 'DESCARTADO'].includes(buyer.status) && (
                        <Pressable
                          onPress={() => handleAdvanceBuyerStatus(buyer.id, buyer.status)}
                          style={[styles.actionBtn, { borderColor: colors.border, backgroundColor: colors.surface }]}
                          accessibilityRole="button"
                          accessibilityLabel="Avanzar estado del contacto"
                        >
                          <Icon name="arrow_right" size={13} color={colors.primary} />
                          <Text style={[styles.actionBtnText, { color: colors.primary }]}>Avanzar</Text>
                        </Pressable>
                      )}
                      {!['CERRADO', 'DESCARTADO'].includes(buyer.status) && (
                        <Pressable
                          onPress={() => handleDiscardBuyer(buyer.id)}
                          style={[styles.actionBtn, { borderColor: colors.border, backgroundColor: colors.surface }]}
                          accessibilityRole="button"
                          accessibilityLabel="Descartar contacto"
                        >
                          <Icon name="close" size={13} color={colors.danger} />
                        </Pressable>
                      )}
                    </View>
                  </View>
                );
              })
            )}
          </Card>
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
    flexDirection: 'row',
    gap: 4,
  },
  chipText: {
    fontFamily: Fonts.heading,
    fontSize: 12,
    fontWeight: '600',
  },
  sectionCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  certProgressList: {
    gap: 10,
    marginBottom: 4,
  },
  certProgressItem: {
    gap: 4,
  },
  certProgressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  certProgressLabel: {
    fontFamily: Fonts.heading,
    fontSize: 12,
    fontWeight: '600',
  },
  certProgressCount: {
    fontFamily: Fonts.body,
    fontSize: 11,
  },
  certProgressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  certProgressFill: {
    height: 8,
    borderRadius: 4,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontFamily: Fonts.heading,
    fontSize: 15,
    fontWeight: '700',
  },
  inlineForm: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    gap: 6,
  },
  fieldLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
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
  dualRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dualCol: { flex: 1 },
  formActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 8,
  },
  listRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingVertical: 8,
    gap: 8,
    alignItems: 'flex-start',
  },
  listRowMain: { flex: 1, gap: 3 },
  listRowTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  listRowTitle: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '700',
  },
  listRowMeta: {
    fontFamily: Fonts.body,
    fontSize: 11,
  },
  notesText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    fontStyle: 'italic',
  },
  listRowActions: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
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
});
