// expo/src/components/modals/BranchManagementModal.tsx
// Gestor Minimalista Multi-Sede / Sucursales - AGRONEX OS
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes - Cero Colores Hardcodeados

import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Fonts } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  FormField,
  FormErrorSummary,
  Input,
  Button,
  Badge,
  Text,
} from '../ui';
import { LocationPickerModal } from './LocationPickerModal';
import {
  useBranches,
  formatBranchBadge,
  type AgronexBranch,
} from '../../services/branchService';
import { useToast } from '../../context/ToastContext';

export interface BranchManagementModalProps {
  visible: boolean;
  onClose: () => void;
  canEdit?: boolean;
}

export function BranchManagementModal({
  visible,
  onClose,
  canEdit = true,
}: BranchManagementModalProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const isWide = width >= 520;
  const toast = useToast();

  const {
    branches,
    activeBranch,
    selectBranch,
    upsertBranch,
    deleteBranch,
  } = useBranches();

  const [viewMode, setViewMode] = useState<'list' | 'form'>('list');
  const [editingId, setEditingId] = useState<string | undefined>(undefined);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [region, setRegion] = useState('');
  const [altitudeInput, setAltitudeInput] = useState('2850');
  const [latitude, setLatitude] = useState('-13.5823');
  const [longitude, setLongitude] = useState('-73.3541');
  const [communitiesInput, setCommunitiesInput] = useState('');
  const [newCommunityText, setNewCommunityText] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mapPickerVisible, setMapPickerVisible] = useState(false);

  const openCreateForm = () => {
    setEditingId(undefined);
    setName('');
    setCode('');
    setRegion('Andahuaylas, Apurímac');
    setAltitudeInput('2850');
    setLatitude('-13.5823');
    setLongitude('-73.3541');
    setCommunitiesInput('Sector Central');
    setNewCommunityText('');
    setErrorMessage(null);
    setViewMode('form');
  };

  const openEditForm = (branch: AgronexBranch) => {
    setEditingId(branch.id);
    setName(branch.name);
    setCode(branch.code);
    setRegion(branch.region);
    setAltitudeInput(String(branch.altitudeMsnm));
    setLatitude(String(branch.latitude));
    setLongitude(String(branch.longitude));
    setCommunitiesInput(branch.communities.join(', '));
    setNewCommunityText('');
    setErrorMessage(null);
    setViewMode('form');
  };

  const handleSelectActive = async (branch: AgronexBranch) => {
    await selectBranch(branch.id);
    toast.success('Sede Activa', formatBranchBadge(branch));
  };

  const handleAddCommunityChip = () => {
    const trimmed = newCommunityText.trim();
    if (!trimmed) return;
    const currentList = communitiesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!currentList.includes(trimmed)) {
      setCommunitiesInput([...currentList, trimmed].join(', '));
    }
    setNewCommunityText('');
  };

  const handleRemoveCommunityChip = (target: string) => {
    const currentList = communitiesInput
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && s !== target);
    setCommunitiesInput(currentList.join(', '));
  };

  const handleSaveBranch = async () => {
    setErrorMessage(null);

    if (name.trim().length < 3) {
      setErrorMessage('Ingresa el nombre de la sede (mín. 3 letras).');
      return;
    }

    const derivedCode =
      code.trim().length >= 2
        ? code.trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4)
        : name
            .trim()
            .toUpperCase()
            .replace(/[^A-Z]/g, '')
            .slice(0, 3);

    const parsedAlt = Math.round(Number(altitudeInput) || 2850);
    const parsedLat = Number(latitude);
    const parsedLon = Number(longitude);
    if (Number.isNaN(parsedLat) || Number.isNaN(parsedLon)) {
      setErrorMessage('Coordenadas GPS inválidas.');
      return;
    }

    const communities = communitiesInput
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    const saved = await upsertBranch({
      id: editingId,
      name: name.trim(),
      code: derivedCode || 'SED',
      region: region.trim() || 'Apurímac, Perú',
      altitudeMsnm: parsedAlt,
      latitude: parsedLat,
      longitude: parsedLon,
      communities: communities.length > 0 ? communities : [`${name.trim()} Centro`],
      setAsActive: true,
    });

    toast.success(
      editingId ? 'Sede Actualizada' : 'Sede Registrada',
      formatBranchBadge(saved)
    );
    setViewMode('list');
  };

  const handleDeleteBranch = async (branch: AgronexBranch) => {
    if (branches.length <= 1) {
      toast.warning('Acción no permitida', 'Debe existir al menos una sede.');
      return;
    }
    const deleted = await deleteBranch(branch.id);
    if (deleted) {
      toast.info('Sede Eliminada', branch.name);
    }
  };

  const parsedCommunities = communitiesInput
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const handleCloseModal = () => {
    setViewMode('list');
    onClose();
  };

  return (
    <>
      <Modal visible={visible} onClose={handleCloseModal} size="md">
        <ModalHeader
          title={
            viewMode === 'list'
              ? 'Sedes y Sucursales'
              : editingId
                ? 'Editar Sede'
                : 'Nueva Sede'
          }
          subtitle={
            viewMode === 'list'
              ? `Activa: ${formatBranchBadge(activeBranch)}`
              : 'Datos territoriales y ubicación climática'
          }
          iconName="sede"
          tone="primary"
          onClose={handleCloseModal}
        />

        <ModalBody>
          {errorMessage ? <FormErrorSummary errors={[errorMessage]} /> : null}

          {viewMode === 'list' ? (
            <View style={styles.listStack}>
              {branches.map((branch) => {
                const isSelected = branch.id === activeBranch.id;
                return (
                  <Pressable
                    key={branch.id}
                    onPress={() => handleSelectActive(branch)}
                    accessibilityRole="button"
                    accessibilityLabel={`Seleccionar sede ${branch.name}`}
                    style={({ pressed }) => [
                      styles.branchRow,
                      {
                        backgroundColor: isSelected
                          ? colors.primarySoft
                          : colors.surface,
                        borderColor: isSelected
                          ? colors.primary
                          : colors.border,
                        opacity: pressed ? 0.92 : 1,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.codeBox,
                        {
                          backgroundColor: isSelected
                            ? colors.primary
                            : colors.surfaceSubtle,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.codeText,
                          {
                            color: isSelected
                              ? colors.onPrimary
                              : colors.textSecondary,
                          },
                        ]}
                      >
                        {branch.code}
                      </Text>
                    </View>

                    <View style={styles.branchInfo}>
                      <View style={styles.branchTitleRow}>
                        <Text style={[styles.branchName, { color: colors.text }]}>
                          {branch.name}
                        </Text>
                        <Text
                          style={[
                            styles.branchAltitude,
                            { color: colors.primary },
                          ]}
                        >
                          {branch.altitudeMsnm.toLocaleString('en-US')} m
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.branchMeta,
                          { color: colors.textSecondary },
                        ]}
                        numberOfLines={1}
                      >
                        {branch.region} · {branch.communities.length}{' '}
                        {branch.communities.length === 1 ? 'sector' : 'sectores'}
                      </Text>
                    </View>

                    <View style={styles.branchActions}>
                      {isSelected ? (
                        <Badge
                          variant="success"
                          size="sm"
                          iconName="check"
                          label="Activa"
                        />
                      ) : null}

                      {canEdit && (
                        <>
                          <Pressable
                            onPress={() => openEditForm(branch)}
                            hitSlop={8}
                            accessibilityRole="button"
                            accessibilityLabel={`Editar sede ${branch.name}`}
                            style={({ pressed }) => [
                              styles.iconBtn,
                              {
                                backgroundColor: colors.surfaceSubtle,
                                borderColor: colors.border,
                                opacity: pressed ? 0.75 : 1,
                              },
                            ]}
                          >
                            <Icon name="edit" size={14} color={colors.textSecondary} />
                          </Pressable>

                          {branches.length > 1 && !branch.isPrimary && (
                            <Pressable
                              onPress={() => handleDeleteBranch(branch)}
                              hitSlop={8}
                              accessibilityRole="button"
                              accessibilityLabel={`Eliminar sede ${branch.name}`}
                              style={({ pressed }) => [
                                styles.iconBtn,
                                {
                                  backgroundColor: colors.dangerSoft,
                                  borderColor: colors.dangerBorder,
                                  opacity: pressed ? 0.75 : 1,
                                },
                              ]}
                            >
                              <Icon name="trash" size={14} color={colors.danger} />
                            </Pressable>
                          )}
                        </>
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <View style={styles.formStack}>
              <View style={[styles.row, !isWide && styles.rowStacked]}>
                <View style={{ flex: 2 }}>
                  <FormField label="Nombre de Sede" required>
                    <Input
                      value={name}
                      onChangeText={(txt) => {
                        setName(txt);
                        if (!editingId && code.trim().length === 0) {
                          setCode(
                            txt
                              .trim()
                              .toUpperCase()
                              .replace(/[^A-Z]/g, '')
                              .slice(0, 3)
                          );
                        }
                      }}
                      placeholder="Ej. Talavera"
                    />
                  </FormField>
                </View>

                <View style={{ flex: 1 }}>
                  <FormField label="Código" required>
                    <Input
                      value={code}
                      onChangeText={(txt) =>
                        setCode(txt.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4))
                      }
                      placeholder="TAL"
                      maxLength={4}
                      autoCapitalize="characters"
                    />
                  </FormField>
                </View>
              </View>

              <View style={[styles.row, !isWide && styles.rowStacked]}>
                <View style={{ flex: 2 }}>
                  <FormField label="Provincia / Región" required>
                    <Input
                      value={region}
                      onChangeText={setRegion}
                      placeholder="Andahuaylas, Apurímac"
                    />
                  </FormField>
                </View>

                <View style={{ flex: 1 }}>
                  <FormField label="Altitud (m s.n.m.)" required>
                    <Input
                      value={altitudeInput}
                      onChangeText={(txt) =>
                        setAltitudeInput(txt.replace(/[^0-9]/g, '').slice(0, 4))
                      }
                      keyboardType="numeric"
                      placeholder="2850"
                    />
                  </FormField>
                </View>
              </View>

              <View
                style={[
                  styles.gpsCompactBar,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.gpsTextGroup}>
                  <Icon name="map_pin" size={15} color={colors.primary} />
                  <View>
                    <Text style={[styles.gpsLabel, { color: colors.text }]}>
                      Coordenadas GPS (Clima)
                    </Text>
                    <Text style={[styles.gpsCoords, { color: colors.textSecondary }]}>
                      {Number(latitude).toFixed(4)}, {Number(longitude).toFixed(4)}
                    </Text>
                  </View>
                </View>

                <Button
                  variant="secondary"
                  size="sm"
                  iconName="map"
                  title="Mapa GPS"
                  onPress={() => setMapPickerVisible(true)}
                />
              </View>

              <FormField label="Comunidades / Sectores">
                <View style={styles.addCommunityRow}>
                  <View style={{ flex: 1 }}>
                    <Input
                      value={newCommunityText}
                      onChangeText={setNewCommunityText}
                      placeholder="Nuevo sector..."
                      onSubmitEditing={handleAddCommunityChip}
                    />
                  </View>
                  <Button
                    variant="secondary"
                    size="sm"
                    iconName="plus"
                    title="Añadir"
                    onPress={handleAddCommunityChip}
                  />
                </View>

                {parsedCommunities.length > 0 && (
                  <View style={styles.communitiesWrap}>
                    {parsedCommunities.map((sector) => (
                      <Pressable
                        key={sector}
                        onPress={() => handleRemoveCommunityChip(sector)}
                        style={[
                          styles.editableChip,
                          {
                            backgroundColor: colors.surfaceSubtle,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.editableChipText,
                            { color: colors.text },
                          ]}
                        >
                          {sector}
                        </Text>
                        <Icon name="close" size={11} color={colors.textMuted} />
                      </Pressable>
                    ))}
                  </View>
                )}
              </FormField>
            </View>
          )}
        </ModalBody>

        <ModalFooter>
          {viewMode === 'list' ? (
            <View style={styles.footerRow}>
              <Button
                variant="ghost"
                title="Cerrar"
                onPress={handleCloseModal}
              />
              {canEdit && (
                <Button
                  variant="primary"
                  iconName="plus"
                  title="Nueva Sede"
                  onPress={openCreateForm}
                  testID="btn-open-create-branch"
                />
              )}
            </View>
          ) : (
            <View style={styles.footerRow}>
              <Button
                variant="ghost"
                title="Cancelar"
                onPress={() => setViewMode('list')}
              />
              <Button
                variant="primary"
                iconName="check"
                title="Guardar"
                onPress={handleSaveBranch}
                testID="btn-save-branch"
              />
            </View>
          )}
        </ModalFooter>
      </Modal>

      <LocationPickerModal
        visible={mapPickerVisible}
        onClose={() => setMapPickerVisible(false)}
        title={`Ubicación de ${name.trim() || 'Sede'}`}
        initialLatitude={Number(latitude) || -13.5823}
        initialLongitude={Number(longitude) || -73.3541}
        initialAltitude={Number(altitudeInput) || 2850}
        onConfirm={(coords) => {
          setLatitude(coords.latitude.toFixed(6));
          setLongitude(coords.longitude.toFixed(6));
          setAltitudeInput(String(Math.round(coords.altitudeMsnm)));
          setMapPickerVisible(false);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  listStack: {
    gap: Spacing.xs,
  },
  branchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  codeBox: {
    width: 42,
    height: 36,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeText: {
    fontFamily: Fonts.mono,
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  branchInfo: {
    flex: 1,
    gap: 2,
  },
  branchTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  branchName: {
    fontFamily: Fonts.heading,
    fontSize: 14,
    fontWeight: '700',
  },
  branchAltitude: {
    fontFamily: Fonts.mono,
    fontSize: 12,
    fontWeight: '700',
  },
  branchMeta: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  branchActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formStack: {
    gap: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  rowStacked: {
    flexDirection: 'column',
  },
  gpsCompactBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  gpsTextGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  gpsLabel: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    fontWeight: '600',
  },
  gpsCoords: {
    fontFamily: Fonts.mono,
    fontSize: 11.5,
  },
  addCommunityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  communitiesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  editableChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  editableChipText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    width: '100%',
  },
});
