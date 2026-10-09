// expo/src/components/modals/ProducerFormModal.tsx
// Modal de Alta y Edición de Productores en el Padrón Oficial de Andarapa
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes • Lucide Icons
// Patrón: Offline-First Radical • 0 ms de latencia • WCAG AA/AAA

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  Pressable,
  ScrollView,
  TouchableWithoutFeedback,
  useWindowDimensions,
} from 'react-native';
import {
  User,
  UserPlus,
  Pencil,
  BadgeCheck,
  Phone,
  MapPin,
  Lock,
  Sparkles,
  AlertCircle,
  X,
  Save,
  CheckCircle2,
  Ban,
  ShieldCheck,
} from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../theme/tokens';
import { Button, Input, Badge } from '../ui';
import { useApp } from '../../context/AppProvider';
import { useToast } from '../../context/ToastContext';
import { errorMessage, type ClientAction, type Producer } from '../../../../packages/contracts/src';
import { isValidDni, isValidPassword, isValidPhone } from '../../utils/formValidation';

const COMMUNITIES = [
  'Huancas',
  'Chuspi',
  'Andarapa Centro',
  'Tullpay',
  'Illanya',
] as const;

export interface ProducerFormModalProps {
  visible: boolean;
  onClose: () => void;
  producerToEdit?: Producer;
}

export function ProducerFormModal({
  visible,
  onClose,
  producerToEdit,
}: ProducerFormModalProps) {
  const { colors, isDark } = useTheme();
  const { snapshot, dispatch } = useApp();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const [dni, setDni] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [community, setCommunity] = useState<string>('Huancas');
  const [sector, setSector] = useState('');
  const [status, setStatus] = useState<'ACTIVO' | 'INACTIVO'>('ACTIVO');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const generateRandomPassword = () => {
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const suggested = `Andarapa${randomDigits}!`;
    setPassword(suggested);
  };

  useEffect(() => {
    if (visible) {
      if (producerToEdit) {
        setDni(producerToEdit.dni);
        setFullName(producerToEdit.fullName);
        setPhone(producerToEdit.phone || '');
        setCommunity(producerToEdit.community || 'Huancas');
        setSector(producerToEdit.sector || '');
        setStatus(producerToEdit.status || 'ACTIVO');
        setPassword('');
        setErrorMsg(null);
      } else {
        setDni('');
        setFullName('');
        setPhone('');
        setCommunity('Huancas');
        setSector('');
        setStatus('ACTIVO');
        setPassword('');
        setErrorMsg(null);
      }
    }
  }, [producerToEdit, visible]);

  const handleSave = async () => {
    setErrorMsg(null);

    const cleanDni = dni.trim();
    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();
    const cleanSector = sector.trim();

    if (!isValidDni(cleanDni)) {
      const msg = 'El DNI debe tener exactamente 8 dígitos numéricos.';
      setErrorMsg(msg);
      toast.warning('DNI Inválido', msg);
      return;
    }

    if (!cleanName || cleanName.length < 3) {
      const msg = 'El nombre completo debe tener al menos 3 caracteres.';
      setErrorMsg(msg);
      toast.warning('Nombre Requerido', msg);
      return;
    }

    if (!isValidPhone(cleanPhone)) {
      const msg = 'Ingrese un número de teléfono de contacto válido (ej: 984112233).';
      setErrorMsg(msg);
      toast.warning('Teléfono Inválido', msg);
      return;
    }

    if (!cleanSector) {
      const msg = 'Ingrese el sector o anexo de residencia en Andarapa.';
      setErrorMsg(msg);
      toast.warning('Sector Requerido', msg);
      return;
    }

    const cleanPassword = password.trim();
    if (!producerToEdit && !cleanPassword) {
      const msg = 'La contraseña es obligatoria para nuevos productores (mínimo 8 caracteres).';
      setErrorMsg(msg);
      toast.warning('Contraseña Requerida', msg);
      return;
    }

    if (cleanPassword && !isValidPassword(cleanPassword)) {
      const msg = 'La contraseña debe tener al menos 8 caracteres.';
      setErrorMsg(msg);
      toast.warning('Contraseña Débil', msg);
      return;
    }

    if (!producerToEdit) {
      const existingProducers = snapshot?.producers || [];
      const alreadyExists = existingProducers.some((p) => p.dni === cleanDni);
      if (alreadyExists) {
        const msg = `Ya existe un productor registrado con el DNI ${cleanDni} en el padrón.`;
        setErrorMsg(msg);
        toast.error('DNI Duplicado', msg);
        return;
      }
    }

    try {
      setIsSubmitting(true);
      if (producerToEdit) {
        const action: ClientAction = {
          id: crypto.randomUUID(),
          type: 'PRODUCER_UPDATE',
          payload: {
            id: producerToEdit.id,
            changes: {
              fullName: cleanName,
              phone: cleanPhone,
              community,
              sector: cleanSector,
              status,
              ...(cleanPassword ? { password: cleanPassword } : {}),
            },
          },
        };
        await dispatch(action);
        toast.success(
          'Productor Actualizado',
          `Cambios para ${cleanName} guardados correctamente.`
        );
      } else {
        const newProducerId = crypto.randomUUID();
        const newUserId = crypto.randomUUID();
        const action: ClientAction = {
          id: newProducerId,
          type: 'PRODUCER_CREATE',
          payload: {
            userId: newUserId,
            dni: cleanDni,
            fullName: cleanName,
            phone: cleanPhone,
            community,
            sector: cleanSector,
            totalParcels: 0,
            status,
            password: cleanPassword || undefined,
          },
        };
        await dispatch(action);
        toast.success(
          'Productor Registrado',
          `Productor ${cleanName} registrado correctamente en el padrón.`
        );
      }
      onClose();
    } catch (err) {
      const msg = errorMessage(err) || 'Error al guardar el productor';
      setErrorMsg(msg);
      toast.error('Error al Guardar', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={[styles.modalOverlay, { backgroundColor: isDark ? 'rgba(0,0,0,0.75)' : 'rgba(10,36,20,0.6)' }]}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.modalCard,
                isDesktop && styles.modalCardDesktop,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              {/* Header */}
              <View
                style={[
                  styles.header,
                  {
                    backgroundColor: colors.surface,
                    borderBottomColor: colors.border,
                  },
                ]}
              >
                <View style={styles.headerLeft}>
                  <View
                    style={[
                      styles.headerIconBox,
                      {
                        backgroundColor: colors.primarySoft,
                        borderColor: colors.primaryBorder,
                      },
                    ]}
                  >
                    {producerToEdit ? (
                      <Pencil size={18} color={colors.primary} strokeWidth={1.5} />
                    ) : (
                      <UserPlus size={18} color={colors.primary} strokeWidth={1.5} />
                    )}
                  </View>
                  <View>
                    <Text style={[styles.headerTitle, { color: colors.text }]}>
                      {producerToEdit
                        ? 'Editar Productor del Padrón'
                        : 'Registrar Nuevo Productor'}
                    </Text>
                    <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                      Padrón oficial de Palto Hass (Andarapa, Apurímac)
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={onClose}
                  style={({ pressed }) => [
                    styles.closeBtn,
                    {
                      backgroundColor: pressed ? colors.border : colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Cerrar ventana"
                >
                  <X size={16} color={colors.textSecondary} strokeWidth={1.5} />
                </Pressable>
              </View>

              {/* Technical Banner */}
              <View
                style={[
                  styles.technicalBand,
                  {
                    backgroundColor: colors.primaryDark,
                  },
                ]}
              >
                <ShieldCheck size={14} color="#7FDA96" strokeWidth={1.5} />
                <Text style={styles.technicalBandText}>
                  REGISTRO FITOSANITARIO SENASA : VALLE DE ANDARAPA (2,850 M S.N.M.)
                </Text>
              </View>

              {/* Error Banner */}
              {errorMsg && (
                <View
                  style={[
                    styles.errorBanner,
                    {
                      backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#FEE2E2',
                      borderColor: colors.danger,
                    },
                  ]}
                >
                  <AlertCircle size={16} color={colors.danger} strokeWidth={1.5} />
                  <Text style={[styles.errorText, { color: colors.danger }]}>{errorMsg}</Text>
                </View>
              )}

              {/* Form Body */}
              <ScrollView
                style={styles.formScroll}
                contentContainerStyle={styles.formContent}
                showsVerticalScrollIndicator={false}
              >
                {/* DNI */}
                <Input
                  label="DOCUMENTO NACIONAL DE IDENTIDAD (DNI)"
                  placeholder="8 dígitos (ej: 20000015)"
                  keyboardType="numeric"
                  maxLength={8}
                  value={dni}
                  onChangeText={setDni}
                  editable={!producerToEdit}
                  required
                  helperText={
                    producerToEdit
                      ? 'El DNI es el identificador canónico inmutable del productor.'
                      : 'Debe contener exactamente 8 dígitos numéricos.'
                  }
                  leftIcon={<BadgeCheck size={16} color={colors.textMuted} strokeWidth={1.5} />}
                />

                {/* Full Name */}
                <Input
                  label="NOMBRE COMPLETO DEL PRODUCTOR"
                  placeholder="Nombres y Apellidos (ej: Don Fortunato Quispe Condori)"
                  value={fullName}
                  onChangeText={setFullName}
                  required
                  helperText="Titular registrado en el padrón comunal de Andarapa."
                  leftIcon={<User size={16} color={colors.textMuted} strokeWidth={1.5} />}
                />

                {/* Phone */}
                <Input
                  label="TELÉFONO DE CONTACTO"
                  placeholder="9 dígitos (ej: 984112233)"
                  keyboardType="phone-pad"
                  maxLength={12}
                  value={phone}
                  onChangeText={setPhone}
                  required
                  helperText="Para avisos de cosecha y auditoría de cuaderno de campo."
                  leftIcon={<Phone size={16} color={colors.textMuted} strokeWidth={1.5} />}
                />

                {/* Community Selector */}
                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                    COMUNIDAD / SECTOR PRINCIPAL *
                  </Text>
                  <View style={styles.chipsRow}>
                    {COMMUNITIES.map((c) => {
                      const isSelected = community === c;
                      return (
                        <Pressable
                          key={c}
                          style={({ pressed }) => [
                            styles.chipBtn,
                            {
                              backgroundColor: isSelected
                                ? colors.primary
                                : pressed
                                ? colors.border
                                : colors.surfaceSubtle,
                              borderColor: isSelected ? colors.primary : colors.border,
                            },
                          ]}
                          onPress={() => setCommunity(c)}
                          accessibilityRole="button"
                          accessibilityLabel={`Seleccionar comunidad ${c}`}
                        >
                          <MapPin
                            size={13}
                            color={isSelected ? '#FFFFFF' : colors.primary}
                            strokeWidth={1.5}
                          />
                          <Text
                            style={[
                              styles.chipBtnText,
                              {
                                color: isSelected ? '#FFFFFF' : colors.text,
                                fontWeight: isSelected ? '700' : '600',
                              },
                            ]}
                          >
                            {c}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* Sector / Paraje */}
                <Input
                  label="SECTOR / PARAJE ESPECÍFICO"
                  placeholder="Ej: Chuspi Alto, Pampa, San Martín, Valle"
                  value={sector}
                  onChangeText={setSector}
                  required
                  helperText="Zona geográfica específica del predio dentro de la comunidad."
                  leftIcon={<MapPin size={16} color={colors.textMuted} strokeWidth={1.5} />}
                />

                {/* Credentials Box */}
                <View
                  style={[
                    styles.credentialsBox,
                    {
                      backgroundColor: colors.surfaceSubtle,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.credentialsHeader}>
                    <View style={styles.credentialsTitleRow}>
                      <Lock size={15} color={colors.primary} strokeWidth={1.5} />
                      <Text style={[styles.credentialsTitle, { color: colors.primary }]}>
                        CREDENCIALES DE ACCESO AL SISTEMA
                      </Text>
                    </View>
                    <Pressable
                      style={({ pressed }) => [
                        styles.genPassBtn,
                        {
                          backgroundColor: pressed ? colors.border : colors.primarySoft,
                          borderColor: colors.primaryBorder,
                        },
                      ]}
                      onPress={generateRandomPassword}
                      accessibilityRole="button"
                      accessibilityLabel="Generar contraseña segura aleatoria"
                    >
                      <Sparkles size={12} color={colors.primary} strokeWidth={1.5} />
                      <Text style={[styles.genPassBtnText, { color: colors.primary }]}>
                        Generar Segura
                      </Text>
                    </Pressable>
                  </View>

                  <Input
                    label={
                      producerToEdit
                        ? 'ACTUALIZAR CONTRASEÑA (OPCIONAL)'
                        : 'CONTRASEÑA DE ACCESO *'
                    }
                    placeholder={
                      producerToEdit
                        ? 'Dejar en blanco para mantener la actual'
                        : 'Mínimo 8 caracteres (ej: Andarapa2026!)'
                    }
                    secureTextEntry
                    showPasswordToggle
                    value={password}
                    onChangeText={setPassword}
                    helperText={
                      producerToEdit
                        ? 'Ingrese una nueva clave si el productor la olvidó o requiere restablecimiento.'
                        : `El productor usará su DNI (${dni || '8 dígitos'}) y esta clave para iniciar sesión.`
                    }
                    leftIcon={<Lock size={16} color={colors.textMuted} strokeWidth={1.5} />}
                  />
                </View>

                {/* Status Option */}
                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                    ESTADO DE ACCESO DEL PRODUCTOR (HABILITACIÓN)
                  </Text>
                  <View style={styles.statusOptionsRow}>
                    <Pressable
                      style={({ pressed }) => [
                        styles.statusOptionCard,
                        {
                          backgroundColor:
                            status === 'ACTIVO'
                              ? colors.primarySoft
                              : pressed
                              ? colors.border
                              : colors.surfaceSubtle,
                          borderColor: status === 'ACTIVO' ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => setStatus('ACTIVO')}
                      accessibilityRole="button"
                      accessibilityLabel="Habilitar acceso"
                    >
                      <View style={styles.statusOptionHeader}>
                        <CheckCircle2
                          size={16}
                          color={status === 'ACTIVO' ? colors.primary : colors.textMuted}
                          strokeWidth={1.5}
                        />
                        <Text
                          style={[
                            styles.statusOptionTitle,
                            {
                              color: status === 'ACTIVO' ? colors.primary : colors.textMuted,
                            },
                          ]}
                        >
                          ACTIVO
                        </Text>
                      </View>
                      <Text style={[styles.statusOptionDesc, { color: colors.textSecondary }]}>
                        Acceso habilitado al cuaderno de campo y sincronización offline.
                      </Text>
                    </Pressable>

                    <Pressable
                      style={({ pressed }) => [
                        styles.statusOptionCard,
                        {
                          backgroundColor:
                            status === 'INACTIVO'
                              ? isDark
                                ? 'rgba(239, 68, 68, 0.15)'
                                : '#FEE2E2'
                              : pressed
                              ? colors.border
                              : colors.surfaceSubtle,
                          borderColor: status === 'INACTIVO' ? colors.danger : colors.border,
                        },
                      ]}
                      onPress={() => setStatus('INACTIVO')}
                      accessibilityRole="button"
                      accessibilityLabel="Deshabilitar acceso"
                    >
                      <View style={styles.statusOptionHeader}>
                        <Ban
                          size={16}
                          color={status === 'INACTIVO' ? colors.danger : colors.textMuted}
                          strokeWidth={1.5}
                        />
                        <Text
                          style={[
                            styles.statusOptionTitle,
                            {
                              color: status === 'INACTIVO' ? colors.danger : colors.textMuted,
                            },
                          ]}
                        >
                          INACTIVO
                        </Text>
                      </View>
                      <Text style={[styles.statusOptionDesc, { color: colors.textSecondary }]}>
                        Acceso bloqueado. El productor no podrá iniciar sesión en la app.
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </ScrollView>

              {/* Footer */}
              <View
                style={[
                  styles.footer,
                  {
                    backgroundColor: colors.surface,
                    borderTopColor: colors.border,
                  },
                ]}
              >
                <Button
                  title="Cancelar"
                  variant="outline"
                  size="md"
                  onPress={onClose}
                  disabled={isSubmitting}
                />
                <Button
                  title={producerToEdit ? 'Guardar Cambios' : 'Registrar Productor'}
                  variant="primary"
                  size="md"
                  leftIcon={<Save size={16} color="#FFFFFF" strokeWidth={1.5} />}
                  onPress={handleSave}
                  loading={isSubmitting}
                />
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    width: '100%',
    maxHeight: '90%',
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    ...Shadows.tactile2,
  },
  modalCardDesktop: {
    maxWidth: 580,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 4,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontFamily: Fonts.heading,
    fontWeight: '800',
  },
  headerSubtitle: {
    fontSize: 11,
    fontFamily: Fonts.body,
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  technicalBand: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  technicalBandText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  errorBanner: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    padding: 10,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    flex: 1,
  },
  formScroll: {
    maxHeight: 520,
  },
  formContent: {
    padding: Spacing.md,
    gap: Spacing.sm + 4,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.sm,
    borderWidth: 1,
    minHeight: 38,
  },
  chipBtnText: {
    fontSize: 11,
    fontFamily: Fonts.body,
  },
  credentialsBox: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm + 2,
    gap: Spacing.xs + 2,
  },
  credentialsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  credentialsTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  credentialsTitle: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  genPassBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.xs,
    borderWidth: 1,
    minHeight: 30,
  },
  genPassBtnText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  statusOptionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statusOptionCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 10,
    gap: 4,
    minHeight: 70,
  },
  statusOptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusOptionTitle: {
    fontSize: 11,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  statusOptionDesc: {
    fontSize: 10,
    fontFamily: Fonts.body,
    lineHeight: 14,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 4,
    borderTopWidth: 1,
  },
});
