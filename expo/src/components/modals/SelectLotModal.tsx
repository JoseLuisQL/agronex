// expo/src/components/modals/SelectLotModal.tsx
// Modal Profesional de Selección de Lote Activo para el Cuaderno de Campo
// Refactorizado con Modal, ModalHeader, ModalBody, ModalFooter y Button
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes - Iconografía Vectorial Unificada (Lucide)

import React from 'react';
import { View, StyleSheet, Pressable, Platform } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Fonts } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  CalligraphRNText as Text,
} from '../ui';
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
  const { colors } = useTheme();

  return (
    <Modal visible={visible} onClose={onClose} size="sm">
      <ModalHeader
        title="Seleccionar Lote de Palto"
        subtitle="Cuaderno de Campo - Andarapa OS"
        iconName="lote_qr"
        onClose={onClose}
      />

      <ModalBody contentContainerStyle={styles.listContent}>
        {lots.length === 0 ? (
          <View style={styles.emptyState}>
            <Icon name="package" size={28} color={colors.textMuted} />
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              No hay lotes registrados para este productor
            </Text>
          </View>
        ) : (
          lots.map((lot) => {
            const isSelected = lot.id === selectedLotId;
            const areaHa = (lot.areaM2 / 10000).toFixed(2);
            const traceLabel = lot.isPublicTraceActive
              ? 'Trazabilidad activa'
              : 'Trazabilidad inactiva';

            return (
              <Pressable
                key={lot.id}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`Lote ${lot.code}, Variedad ${lot.variety}`}
                onPress={() => {
                  onSelectLot(lot.id);
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.lotItemCard,
                  {
                    backgroundColor: isSelected ? colors.primarySoft : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                  pressed && { opacity: 0.85 },
                ]}
              >
                <View style={styles.lotRowMain}>
                  <View style={styles.lotLeft}>
                    <View style={styles.lotTitleRow}>
                      <View
                        style={[
                          styles.codeBadge,
                          {
                            backgroundColor: isSelected
                              ? colors.primary
                              : colors.surfaceSubtle,
                            borderColor: isSelected ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <Icon
                          name="lote_qr"
                          size={13}
                          color={isSelected ? colors.onPrimary : colors.primary}
                        />
                        <Text
                          style={[
                            styles.codeText,
                            {
                              color: isSelected ? colors.onPrimary : colors.primary,
                            },
                          ]}
                        >
                          {lot.code}
                        </Text>
                      </View>

                      <Text
                        style={[styles.lotVarietyText, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {lot.variety} ({lot.rootstock})
                      </Text>
                    </View>

                    <Text
                      style={[styles.lotMetadataLine, { color: colors.textSecondary }]}
                      numberOfLines={1}
                    >
                      {lot.treeCount} plantas - {areaHa} ha - Plantado {lot.yearPlanted} -{' '}
                      {traceLabel}
                    </Text>
                  </View>

                  {isSelected ? (
                    <View style={styles.selectedCheckBadge}>
                      <Icon name="check_circle" size={18} color={colors.primary} />
                    </View>
                  ) : (
                    <Icon name="chevron_right" size={16} color={colors.textMuted} />
                  )}
                </View>
              </Pressable>
            );
          })
        )}
      </ModalBody>

      <ModalFooter align="right">
        <Button
          variant="outline"
          size="sm"
          title="Cerrar"
          onPress={onClose}
          accessibilityLabel="Cerrar"
        />
      </ModalFooter>
    </Modal>
  );
}

const styles = StyleSheet.create({
  listContent: {
    gap: Spacing.xs + 2,
  },
  emptyState: {
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  emptyText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    textAlign: 'center',
  },
  lotItemCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 4,
    minHeight: 56,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  lotRowMain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  lotLeft: {
    flex: 1,
    gap: 5,
  },
  lotTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    flexWrap: 'wrap',
  },
  codeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  codeText: {
    fontFamily: Fonts.mono,
    fontWeight: '700',
    fontSize: 12,
  },
  lotVarietyText: {
    fontFamily: Fonts.heading,
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
  },
  lotMetadataLine: {
    fontFamily: Fonts.body,
    fontSize: 11,
  },
  selectedCheckBadge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
