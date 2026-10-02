// expo/src/components/modals/SelectLotModal.tsx
// Modal de Selección de Lote Activo para el Cuaderno de Campo
// Basado en el Sistema de Diseño Stitch MCP • Cero Emojis

import React from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TouchableWithoutFeedback,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors } from '../../theme/colors';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../theme/tokens';
import type { Lot } from '../../../../packages/contracts/src';

interface SelectLotModalProps {
  visible: boolean;
  onClose: () => void;
  lots: Lot[];
  selectedLotId: string;
  onSelectLot: (lotId: string) => void;
}

export function SelectLotModal({
  visible,
  onClose,
  lots,
  selectedLotId,
  onSelectLot,
}: SelectLotModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.modalCard}>
              {/* Encabezado */}
              <View style={styles.modalHeader}>
                <View style={styles.headerTitleRow}>
                  <MaterialIcons name="grid-view" size={22} color={Colors.primary} style={{ marginRight: 8 }} />
                  <View>
                    <Text style={styles.headerTitle}>Seleccionar Lote de Palto</Text>
                    <Text style={styles.headerSubtitle}>Cuaderno de Campo • Andarapa OS</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
                  <MaterialIcons name="close" size={20} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Lista de Lotes */}
              <ScrollView style={styles.listContainer} showsVerticalScrollIndicator={false}>
                {lots.length === 0 ? (
                  <View style={styles.emptyState}>
                    <MaterialIcons name="inventory-2" size={32} color={Colors.textMuted} />
                    <Text style={styles.emptyText}>No hay lotes registrados para este productor</Text>
                  </View>
                ) : (
                  lots.map((lot) => {
                    const isSelected = lot.id === selectedLotId;
                    return (
                      <TouchableOpacity
                        key={lot.id}
                        style={[styles.lotItemCard, isSelected && styles.lotItemCardSelected]}
                        activeOpacity={0.8}
                        onPress={() => {
                          onSelectLot(lot.id);
                          onClose();
                        }}
                      >
                        <View style={styles.lotItemTop}>
                          <View style={styles.lotItemLeft}>
                            <View style={[styles.codeBadge, isSelected && styles.codeBadgeSelected]}>
                              <MaterialIcons
                                name="qr-code-2"
                                size={16}
                                color={isSelected ? '#FFFFFF' : Colors.primary}
                                style={{ marginRight: 4 }}
                              />
                              <Text style={[styles.codeText, isSelected && styles.codeTextSelected]}>
                                {lot.code}
                              </Text>
                            </View>
                            <Text style={styles.lotVarietyText}>
                              Variedad {lot.variety} • Portainjerto {lot.rootstock}
                            </Text>
                          </View>
                          {isSelected && (
                            <View style={styles.selectedCheckBadge}>
                              <MaterialIcons name="check-circle" size={18} color={Colors.primary} />
                              <Text style={styles.selectedCheckText}>ACTIVO</Text>
                            </View>
                          )}
                        </View>

                        <View style={styles.specsRow}>
                          <View style={styles.specItem}>
                            <Text style={styles.specLabel}>ÁRBOLES</Text>
                            <Text style={styles.specValue}>{lot.treeCount} plantas</Text>
                          </View>
                          <View style={styles.specItem}>
                            <Text style={styles.specLabel}>SUPERFICIE</Text>
                            <Text style={styles.specValue}>{(lot.areaM2 / 10000).toFixed(2)} ha</Text>
                          </View>
                          <View style={styles.specItem}>
                            <Text style={styles.specLabel}>AÑO</Text>
                            <Text style={styles.specValue}>{lot.yearPlanted}</Text>
                          </View>
                          <View style={styles.specItem}>
                            <Text style={styles.specLabel}>TRAZABILIDAD</Text>
                            <Text style={[styles.specValue, { color: Colors.primary }]}>
                              {lot.isPublicTraceActive ? 'Válida' : 'Inactiva'}
                            </Text>
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })
                )}
              </ScrollView>

              {/* Botón de Cierre */}
              <View style={styles.footerRow}>
                <TouchableOpacity style={styles.cancelBtn} activeOpacity={0.8} onPress={onClose}>
                  <Text style={styles.cancelBtnText}>Cerrar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 36, 20, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    maxHeight: '85%',
    ...Shadows.tactile2,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    marginBottom: Spacing.md,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: Fonts.heading,
    fontSize: 18,
    color: Colors.ink,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow,
  },
  listContainer: {
    maxHeight: 380,
  },
  emptyState: {
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  emptyText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  lotItemCard: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  lotItemCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  lotItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.xs,
  },
  lotItemLeft: {
    flex: 1,
  },
  codeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  codeBadgeSelected: {
    backgroundColor: Colors.primary,
  },
  codeText: {
    fontFamily: Fonts.mono,
    color: Colors.primary,
    fontWeight: '800',
    fontSize: 13,
  },
  codeTextSelected: {
    color: '#FFFFFF',
  },
  lotVarietyText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.ink,
    fontWeight: '600',
  },
  selectedCheckBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  selectedCheckText: {
    fontFamily: Fonts.mono,
    fontSize: 10,
    color: Colors.primary,
    fontWeight: '800',
  },
  specsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.xs,
    marginTop: Spacing.xs,
  },
  specItem: {
    alignItems: 'center',
  },
  specLabel: {
    fontFamily: Fonts.mono,
    color: Colors.textMuted,
    fontSize: 9,
    fontWeight: '700',
  },
  specValue: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.ink,
    fontWeight: '700',
    marginTop: 1,
  },
  footerRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.md,
    marginTop: Spacing.sm,
    alignItems: 'flex-end',
  },
  cancelBtn: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceContainerLow,
  },
  cancelBtnText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '700',
  },
});
