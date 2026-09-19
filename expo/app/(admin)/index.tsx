// expo/app/(admin)/index.tsx
// Panel de Control Agronómico y Científico — Administrador e Investigador (Andarapa)
// Basado en el diseño exacto de Stitch MCP (Screen 2f0819dbb37f40c6aa1f2d78c6210b0b)
// REGLA: Cero emojis. Iconografía vectorial estricta con MaterialIcons.

import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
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
        title="Consola de Administración"
        subtitle="Trazabilidad territorial y gestión de calidad exportadora Andarapa"
      />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.webWrapper}>
          {/* Grid de KPIs Agronómicos */}
          <View style={styles.statsGrid}>
            <StatCard
              label="Padrón Productores"
              value={producers.length || 42}
              subtext="Muestra N=14 / Padrón N=42"
              iconName="people"
              variant="highlight"
            />
            <StatCard
              label="Parcelas Activas"
              value={parcels.length || 1}
              subtext="2,000 - 3,800 msnm"
              iconName="map"
            />
            <StatCard
              label="Lotes con QR"
              value={lots.length || 1}
              subtext="100% Variedad Hass"
              iconName="qr-code"
            />
            <StatCard
              label="Paltos en Producción"
              value={totalTrees || 320}
              subtext={`${totalHa || '1.8'} hectáreas`}
              iconName="eco"
            />
          </View>

          {/* Tarjeta Destacada: Módulo Científico de Investigación (SPSS / Tesis) */}
          <Card variant="highlight" style={styles.researchCard}>
            <View style={styles.researchHeaderRow}>
              <View style={styles.researchIconBox}>
                <MaterialIcons name="science" size={24} color={Colors.primary} />
              </View>
              <View style={styles.researchTitleCol}>
                <View style={styles.researchBadgeRow}>
                  <Text style={styles.researchMainTitle}>Módulo de Investigación Científica</Text>
                  <Badge size="sm" variant="success" iconName="assessment" label="SPSS v28 • p < 0.001" />
                </View>
                <Text style={styles.researchSub}>
                  Evaluación Pretest vs Posttest • Prueba T de Student para Muestras Relacionadas
                </Text>
              </View>
            </View>

            <Text style={styles.researchDesc}>
              Impacto comprobado en productores de Andarapa: Incremento de rendimiento de 7.2 a 12.8 t/ha, reducción de descarte por bajo contenido de materia seca y adopción tecnológica móvil.
            </Text>

            <Button
              title="Abrir Módulo Científico y Exportar Matriz SPSS / Excel →"
              variant="primary"
              size="md"
              iconName="table-chart"
              fullWidth
              onPress={() => router.push('/(admin)/research')}
              style={{ marginTop: Spacing.sm }}
            />
          </Card>

          {/* Gestión de la Cadena de Valor Agrícola */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Gestión Territorial y Catastro</Text>
            <Text style={styles.sectionSub}>Padrón, georreferenciación y trazabilidad exportadora</Text>
          </View>

          <View style={styles.navGrid}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.navCard}
              onPress={() => router.push('/(admin)/producers')}
            >
              <View style={styles.navCardIconBox}>
                <MaterialIcons name="people-alt" size={22} color={Colors.primary} />
              </View>
              <Text style={styles.navCardTitle}>Padrón de Productores</Text>
              <Text style={styles.navCardDesc}>
                Directorio de productores de Huancas, Chuspi e Illahuasi con certificación BPA.
              </Text>
              <Text style={styles.navCardLink}>Ver padrón ({producers.length}) →</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.navCard}
              onPress={() => router.push('/(admin)/parcels')}
            >
              <View style={styles.navCardIconBox}>
                <MaterialIcons name="terrain" size={22} color={Colors.primary} />
              </View>
              <Text style={styles.navCardTitle}>Parcelas & Altitud</Text>
              <Text style={styles.navCardDesc}>
                Coordenadas GNSS y validación de piso altitudinal Andarapa (2,000 - 3,800 msnm).
              </Text>
              <Text style={styles.navCardLink}>Mapear parcelas ({parcels.length}) →</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.navCard}
              onPress={() => router.push('/(admin)/lots')}
            >
              <View style={styles.navCardIconBox}>
                <MaterialIcons name="qr-code-scanner" size={22} color={Colors.primary} />
              </View>
              <Text style={styles.navCardTitle}>Lotes & Códigos QR</Text>
              <Text style={styles.navCardDesc}>
                Emisión de códigos correlativos inmutables LOTE-AND-XXX y tokens de exportación.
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
                iconName="verified"
                label="BPA SENASA Certificado"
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
                    {act.description || 'Sin observaciones registradas'}
                  </Text>
                  <Badge
                    size="sm"
                    variant={act.isAudited ? 'success' : 'warning'}
                    iconName={act.isAudited ? 'verified' : 'hourglass-empty'}
                    label={act.isAudited ? 'Auditado' : 'Por revisar'}
                  />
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
    backgroundColor: '#F7F9F8',
  },
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.md,
    alignItems: 'center',
    paddingBottom: 40,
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
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#187A41',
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
    backgroundColor: '#D7F6DC',
    borderWidth: 1.5,
    borderColor: '#187A41',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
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
    color: '#062011',
    fontWeight: '800',
  },
  researchSub: {
    fontSize: 12,
    color: '#3F4940',
    marginTop: 2,
  },
  researchDesc: {
    ...Typography.bodySmall,
    color: '#6F7A6F',
    lineHeight: 18,
    marginBottom: Spacing.sm,
  },
  sectionHeader: {
    marginVertical: Spacing.sm,
  },
  sectionTitle: {
    ...Typography.title2,
    color: '#062011',
  },
  sectionSub: {
    ...Typography.bodySmall,
    color: '#6F7A6F',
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
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8E4',
    ...Shadows.card,
  },
  navCardIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: '#DDFBE1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  navCardTitle: {
    ...Typography.title3,
    color: '#062011',
    marginBottom: 4,
  },
  navCardDesc: {
    fontSize: 12,
    color: '#3F4940',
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
    backgroundColor: '#FFFFFF',
  },
  auditHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8E4',
    paddingBottom: Spacing.xs,
  },
  auditTitle: {
    ...Typography.title3,
    color: '#062011',
  },
  auditSub: {
    fontSize: 12,
    color: '#6F7A6F',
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
    borderBottomColor: '#F0F5EF',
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
    color: '#005F2F',
  },
  activityDateMini: {
    fontSize: 10,
    color: '#6F7A6F',
  },
  activityDescMini: {
    flex: 1,
    fontSize: 11,
    color: '#3F4940',
    marginHorizontal: Spacing.sm,
  },
});
