// expo/app/(admin)/index.tsx
// Panel de Control Agronómico y Científico — Administrador e Investigador (Andarapa)

import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useApp } from '../../src/context/AppProvider';
import { Colors } from '../../src/theme/colors';
import { Radius, Spacing, Typography, Shadows } from '../../src/theme/tokens';
import { Card, Badge, Button, StatCard, Header } from '../../src/components';

export default function AdminDashboard() {
  const router = useRouter();
  const { snapshot } = useApp();

  const producers = snapshot?.producers || [];
  const parcels = snapshot?.parcels || [];
  const lots = snapshot?.lots || [];
  const activities = snapshot?.activities || [];

  const totalAreaM2 = lots.reduce((acc, l) => acc + (Number(l.areaM2) || 0), 0);
  const totalTrees = lots.reduce((acc, l) => acc + (Number(l.treeCount) || 0), 0);
  const totalHa = (totalAreaM2 / 10000).toFixed(1);

  return (
    <View style={styles.screen}>
      <Header
        title="Panel Agronómico Central"
        subtitle="Monitoreo integral de la cadena de valor de palto Hass"
      />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.webWrapper}>
          {/* Grid de KPIs Agronómicos */}
          <View style={styles.statsGrid}>
            <StatCard
              label="Padrón Productores"
              value={producers.length}
              subtext="Muestra N=14 / Total N=60"
              icon="👨‍🌾"
              variant="highlight"
            />
            <StatCard
              label="Parcelas Activas"
              value={parcels.length}
              subtext="2,000 - 3,800 msnm"
              icon="🗺️"
            />
            <StatCard
              label="Lotes con QR"
              value={lots.length}
              subtext="100% Variedad Hass"
              icon="🥑"
            />
            <StatCard
              label="Paltos Hass"
              value={totalTrees || 320}
              subtext={`${totalHa} hectáreas`}
              icon="🌱"
            />
          </View>

          {/* Tarjeta Destacada: Módulo Científico de Investigación (SPSS / Tesis) */}
          <Card variant="highlight" style={styles.researchCard}>
            <View style={styles.researchHeaderRow}>
              <View style={styles.researchIconBox}>
                <Text style={styles.researchIcon}>🔬</Text>
              </View>
              <View style={styles.researchTitleCol}>
                <View style={styles.researchBadgeRow}>
                  <Text style={styles.researchMainTitle}>Módulo de Investigación Científica</Text>
                  <Badge size="sm" variant="success" label="SPSS v28" />
                </View>
                <Text style={styles.researchSub}>
                  Evaluación Pretest vs Posttest • Prueba T de Student para Muestras Relacionadas
                </Text>
              </View>
            </View>

            <Text style={styles.researchDesc}>
              Monitoreo del impacto de la plataforma de trazabilidad en la productividad, reducción de rechazos por materia seca y adopción tecnológica en productores de Andarapa.
            </Text>

            <Button
              title="Abrir Módulo de Tesis y Descargar Matriz SPSS / Excel →"
              variant="primary"
              size="md"
              fullWidth
              onPress={() => router.push('/(admin)/research')}
              style={{ marginTop: Spacing.sm }}
            />
          </Card>

          {/* Gestión de la Cadena de Valor Agrícola */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Gestión Operativa de Campo</Text>
            <Text style={styles.sectionSub}>Padrón, georreferenciación y trazabilidad</Text>
          </View>

          <View style={styles.navGrid}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.navCard}
              onPress={() => router.push('/(admin)/producers')}
            >
              <View style={styles.navCardIconBox}>
                <Text style={styles.navIcon}>👥</Text>
              </View>
              <Text style={styles.navCardTitle}>Padrón de Productores</Text>
              <Text style={styles.navCardDesc}>
                Gestión de productores de Huancas, Chuspi e Illahuasi con ficha técnica.
              </Text>
              <Text style={styles.navCardLink}>Ver padrón ({producers.length}) →</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.navCard}
              onPress={() => router.push('/(admin)/parcels')}
            >
              <View style={styles.navCardIconBox}>
                <Text style={styles.navIcon}>🗺️</Text>
              </View>
              <Text style={styles.navCardTitle}>Parcelas & Altitud</Text>
              <Text style={styles.navCardDesc}>
                Coordenadas GPS y validación de piso altitudinal (2,000 - 3,800 msnm).
              </Text>
              <Text style={styles.navCardLink}>Mapear parcelas ({parcels.length}) →</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.navCard}
              onPress={() => router.push('/(admin)/lots')}
            >
              <View style={styles.navCardIconBox}>
                <Text style={styles.navIcon}>🏷️</Text>
              </View>
              <Text style={styles.navCardTitle}>Lotes & Códigos QR</Text>
              <Text style={styles.navCardDesc}>
                Emisión de códigos correlativos inmutables LOTE-AND-XXX y tokens públicos.
              </Text>
              <Text style={styles.navCardLink}>Gestionar lotes ({lots.length}) →</Text>
            </TouchableOpacity>
          </View>

          {/* Resumen de Auditoría de Labores */}
          <Card style={styles.auditCard}>
            <View style={styles.auditHeader}>
              <View>
                <Text style={styles.auditTitle}>Auditoría de Cuaderno de Campo</Text>
                <Text style={styles.auditSub}>
                  {activities.length} labores registradas por productores en Andarapa
                </Text>
              </View>
              <Badge
                size="sm"
                variant="altitude"
                label="BPA Certificado"
              />
            </View>

            <View style={styles.activitiesMiniList}>
              {activities.slice(0, 3).map((act) => (
                <View key={act.id} style={styles.activityRow}>
                  <View style={styles.activityTypeCol}>
                    <Text style={styles.activityTypeBadge}>{act.type}</Text>
                    <Text style={styles.activityDateMini}>{act.date}</Text>
                  </View>
                  <Text style={styles.activityDescMini} numberOfLines={1}>
                    {act.description || 'Sin observaciones'}
                  </Text>
                  {act.isAudited ? (
                    <Badge size="sm" variant="success" icon="✓" label="Auditado" />
                  ) : (
                    <Badge size="sm" variant="warning" label="Por revisar" />
                  )}
                </View>
              ))}
            </View>
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.md,
    alignItems: 'center',
  },
  webWrapper: {
    width: '100%',
    maxWidth: 780,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  researchCard: {
    marginBottom: Spacing.md,
    backgroundColor: Colors.surface,
  },
  researchHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  researchIconBox: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  researchIcon: {
    fontSize: 24,
  },
  researchTitleCol: {
    flex: 1,
  },
  researchBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  researchMainTitle: {
    ...Typography.title3,
    color: Colors.text,
    fontWeight: '800',
  },
  researchSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  researchDesc: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
    lineHeight: 18,
    marginBottom: Spacing.sm,
  },
  sectionHeader: {
    marginVertical: Spacing.sm,
  },
  sectionTitle: {
    ...Typography.title2,
    color: Colors.text,
  },
  sectionSub: {
    ...Typography.bodySmall,
    color: Colors.textMuted,
  },
  navGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  navCard: {
    flex: 1,
    minWidth: 220,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  navCardIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  navIcon: {
    fontSize: 20,
  },
  navCardTitle: {
    ...Typography.title3,
    color: Colors.text,
    marginBottom: 4,
  },
  navCardDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginBottom: Spacing.sm,
    flex: 1,
  },
  navCardLink: {
    ...Typography.bodySmall,
    color: Colors.primary,
    fontWeight: '700',
  },
  auditCard: {
    marginBottom: Spacing.xl,
  },
  auditHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: Spacing.xs,
  },
  auditTitle: {
    ...Typography.title3,
    color: Colors.text,
  },
  auditSub: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  activitiesMiniList: {
    gap: Spacing.xs,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceSubtle,
  },
  activityTypeCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minWidth: 130,
  },
  activityTypeBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  activityDateMini: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  activityDescMini: {
    flex: 1,
    fontSize: 11,
    color: Colors.textSecondary,
    marginHorizontal: Spacing.sm,
  },
});
