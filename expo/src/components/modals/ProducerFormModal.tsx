// expo/src/components/modals/ProducerFormModal.tsx
// Modal de Alta y Edición de Productores en el Padrón Oficial de Andarapa
// Patrón: Offline-First Radical • 0 ms de latencia • REGLA: Cero Emojis (MaterialIcons)

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  TouchableWithoutFeedback,
  useWindowDimensions,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Colors } from '../../theme/colors';
import { Radius, Spacing, Typography, Shadows, Fonts } from '../../theme/tokens';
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

interface ProducerFormModalProps {
  visible: boolean;
  onClose: () => void;
  producerToEdit?: Producer;
}

export function ProducerFormModal({
  visible,
  onClose,
  producerToEdit,
}: ProducerFormModalProps) {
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
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const generateRandomPassword = () => {
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const suggested = `Andarapa${randomDigits}!`;
    setPassword(suggested);
    setShowPassword(true);
  };

  // Inicializar campos al abrir el modal o cambiar el productor
  useEffect(() => {
    if (producerToEdit) {
      setDni(producerToEdit.dni);
      setFullName(producerToEdit.fullName);
      setPhone(producerToEdit.phone);
      setCommunity(producerToEdit.community || 'Huancas');
      setSector(producerToEdit.sector || '');
      setStatus(producerToEdit.status || 'ACTIVO');
      setPassword('');
      setShowPassword(false);
      setErrorMsg(null);
    } else {
      setDni('');
      setFullName('');
      setPhone('');
      setCommunity('Huancas');
      setSector('');
      setStatus('ACTIVO');
      setPassword('');
      setShowPassword(false);
      setErrorMsg(null);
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

    // Si es creación, verificar que el DNI no esté duplicado en el padrón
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
      if (producerToEdit) {
        // EDICIÓN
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
          `Cambios para ${cleanName} guardados con 0 ms de latencia en outbox.`
        );
      } else {
        // CREACIÓN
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
          `Productor ${cleanName} agregado al padrón y encolado en outbox.`
        );
      }
      onClose();
    } catch (err) {
      const msg = errorMessage(err) || 'Error al guardar el productor';
      setErrorMsg(msg);
      toast.error('Error al Guardar', msg);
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
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.modalCard, isDesktop && styles.modalCardDesktop]}>
              {/* Header */}
              <View style={styles.header}>
                <View style={styles.headerLeft}>
                  <View style={styles.headerIconBox}>
                    <MaterialIcons
                      name={producerToEdit ? 'edit' : 'person-add'}
                      size={22}
                      color={Colors.primary}
                    />
                  </View>
                  <View>
                    <Text style={styles.headerTitle}>
                      {producerToEdit
                        ? 'Editar Productor del Padrón'
                        : 'Registrar Nuevo Productor'}
                    </Text>
                    <Text style={styles.headerSubtitle}>
                      Padrón oficial de Palto Hass • Andarapa, Apurímac
                    </Text>
                  </View>
                </View>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                  <MaterialIcons name="close" size={20} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>

              {/* Barra Técnica */}
              <View style={styles.technicalBand}>
                <MaterialIcons name="verified" size={14} color="#7FDA96" />
                <Text style={styles.technicalBandText}>
                  REGISTRO FITOSANITARIO SENASA • VALLE DE ANDARAPA (2,850 MSNM)
                </Text>
              </View>

              {/* Mensaje de Error */}
              {errorMsg && (
                <View style={styles.errorBanner}>
                  <MaterialIcons name="error-outline" size={18} color="#BA1A1A" />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              )}

              <ScrollView
                style={styles.formScroll}
                contentContainerStyle={styles.formContent}
                showsVerticalScrollIndicator={false}
              >
                {/* DNI */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>
                    DOCUMENTO NACIONAL DE IDENTIDAD (DNI) *
                  </Text>
                  <View style={styles.inputWrapper}>
                    <MaterialIcons
                      name="badge"
                      size={18}
                      color={Colors.textMuted}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={[
                        styles.textInput,
                        !!producerToEdit && styles.textInputDisabled,
                      ]}
                      placeholder="8 dígitos (ej: 20000015)"
                      placeholderTextColor={Colors.textMuted}
                      keyboardType="numeric"
                      maxLength={8}
                      value={dni}
                      onChangeText={setDni}
                      editable={!producerToEdit}
                    />
                  </View>
                  {!!producerToEdit && (
                    <Text style={styles.helperText}>
                      El DNI es el identificador criptográfico del usuario y no se puede modificar.
                    </Text>
                  )}
                </View>

                {/* Nombre Completo */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>NOMBRE COMPLETO DEL PRODUCTOR *</Text>
                  <View style={styles.inputWrapper}>
                    <MaterialIcons
                      name="person"
                      size={18}
                      color={Colors.textMuted}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.textInput}
                      placeholder="Nombres y Apellidos (ej: Don Fortunato Quispe)"
                      placeholderTextColor={Colors.textMuted}
                      value={fullName}
                      onChangeText={setFullName}
                    />
                  </View>
                </View>

                {/* Teléfono */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>TELÉFONO DE CONTACTO *</Text>
                  <View style={styles.inputWrapper}>
                    <MaterialIcons
                      name="phone"
                      size={18}
                      color={Colors.textMuted}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.textInput}
                      placeholder="9 dígitos (ej: 984112233)"
                      placeholderTextColor={Colors.textMuted}
                      keyboardType="phone-pad"
                      maxLength={12}
                      value={phone}
                      onChangeText={setPhone}
                    />
                  </View>
                </View>

                {/* Selector de Comunidad */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>COMUNIDAD / SECTOR PRINCIPAL *</Text>
                  <View style={styles.chipsRow}>
                    {COMMUNITIES.map((c) => (
                      <TouchableOpacity
                        key={c}
                        style={[
                          styles.chipBtn,
                          community === c && styles.chipBtnActive,
                        ]}
                        onPress={() => setCommunity(c)}
                      >
                        <MaterialIcons
                          name="location-on"
                          size={14}
                          color={community === c ? '#FFFFFF' : Colors.primary}
                        />
                        <Text
                          style={[
                            styles.chipBtnText,
                            community === c && styles.chipBtnTextActive,
                          ]}
                        >
                          {c}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Sector específico */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>SECTOR / PARAJE ESPECÍFICO *</Text>
                  <View style={styles.inputWrapper}>
                    <MaterialIcons
                      name="place"
                      size={18}
                      color={Colors.textMuted}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.textInput}
                      placeholder="Ej: Chuspi Alto, Pampa, San Martín, Valle"
                      placeholderTextColor={Colors.textMuted}
                      value={sector}
                      onChangeText={setSector}
                    />
                  </View>
                </View>

                {/* Credenciales de Acceso */}
                <View style={styles.credentialsBox}>
                  <View style={styles.credentialsHeader}>
                    <View style={styles.credentialsTitleRow}>
                      <MaterialIcons name="vpn-key" size={16} color={Colors.primary} />
                      <Text style={styles.credentialsTitle}>
                        CREDENCIALES DE ACCESO AL SISTEMA
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.genPassBtn}
                      onPress={generateRandomPassword}
                      activeOpacity={0.7}
                    >
                      <MaterialIcons name="auto-fix-high" size={14} color={Colors.primary} />
                      <Text style={styles.genPassBtnText}>Generar Segura</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>
                      {producerToEdit
                        ? 'ACTUALIZAR CONTRASEÑA (OPCIONAL)'
                        : 'CONTRASEÑA DE ACCESO *'}
                    </Text>
                    <View style={styles.inputWrapper}>
                      <MaterialIcons
                        name="lock"
                        size={18}
                        color={Colors.textMuted}
                        style={styles.inputIcon}
                      />
                      <TextInput
                        style={[styles.textInput, { paddingRight: 42 }]}
                        placeholder={
                          producerToEdit
                            ? 'Dejar en blanco para mantener la actual'
                            : 'Opcional (se generará temporal si se omite)'
                        }
                        placeholderTextColor={Colors.textMuted}
                        secureTextEntry={!showPassword}
                        value={password}
                        onChangeText={setPassword}
                      />
                      <TouchableOpacity
                        style={styles.inputActionIcon}
                        onPress={() => setShowPassword(!showPassword)}
                      >
                        <MaterialIcons
                          name={showPassword ? 'visibility-off' : 'visibility'}
                          size={18}
                          color={Colors.textMuted}
                        />
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.helperText}>
                      {producerToEdit
                        ? 'Ingrese una nueva clave si el productor la olvidó o requiere restablecimiento.'
                        : 'El productor usará su DNI (' + (dni || '8 dígitos') + ') y esta contraseña para ingresar.'}
                    </Text>
                  </View>
                </View>

                {/* Estado de Acceso (Habilitar / Deshabilitar) */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>
                    ESTADO DE ACCESO DEL USUARIO (HABILITACIÓN)
                  </Text>
                  <View style={styles.statusOptionsRow}>
                    <TouchableOpacity
                      style={[
                        styles.statusOptionCard,
                        status === 'ACTIVO' && styles.statusOptionCardActive,
                      ]}
                      onPress={() => setStatus('ACTIVO')}
                    >
                      <View style={styles.statusOptionHeader}>
                        <MaterialIcons
                          name="check-circle"
                          size={18}
                          color={status === 'ACTIVO' ? '#187A41' : Colors.textMuted}
                        />
                        <Text
                          style={[
                            styles.statusOptionTitle,
                            status === 'ACTIVO' && styles.statusOptionTitleActive,
                          ]}
                        >
                          ACTIVO
                        </Text>
                      </View>
                      <Text style={styles.statusOptionDesc}>
                        Acceso habilitado al sistema de campo y captura de labores offline.
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.statusOptionCard,
                        status === 'INACTIVO' && styles.statusOptionCardInactive,
                      ]}
                      onPress={() => setStatus('INACTIVO')}
                    >
                      <View style={styles.statusOptionHeader}>
                        <MaterialIcons
                          name="block"
                          size={18}
                          color={status === 'INACTIVO' ? '#BA1A1A' : Colors.textMuted}
                        />
                        <Text
                          style={[
                            styles.statusOptionTitle,
                            status === 'INACTIVO' && styles.statusOptionTitleInactive,
                          ]}
                        >
                          INACTIVO
                        </Text>
                      </View>
                      <Text style={styles.statusOptionDesc}>
                        Acceso bloqueado. El productor no podrá iniciar sesión en la app.
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </ScrollView>

              {/* Footer Actions */}
              <View style={styles.footer}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={onClose}
                  activeOpacity={0.8}
                >
                  <Text style={styles.cancelBtnText}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.submitBtn}
                  onPress={handleSave}
                  activeOpacity={0.85}
                >
                  <MaterialIcons name="save" size={18} color="#FFFFFF" />
                  <Text style={styles.submitBtnText}>
                    {producerToEdit ? 'Guardar Cambios' : 'Registrar Productor'}
                  </Text>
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 36, 20, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.md,
  },
  modalCard: {
    width: '100%',
    maxHeight: '90%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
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
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.ink,
  },
  headerSubtitle: {
    fontSize: 11,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceContainerLow,
  },
  technicalBand: {
    backgroundColor: Colors.primaryDark,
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
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: Colors.danger,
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
    color: Colors.danger,
    flex: 1,
  },
  formScroll: {
    maxHeight: 480,
  },
  formContent: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    color: Colors.textSecondary,
    letterSpacing: 0.5,
  },
  inputWrapper: {
    position: 'relative',
    width: '100%',
  },
  inputIcon: {
    position: 'absolute',
    left: 12,
    top: 13,
    zIndex: 1,
  },
  textInput: {
    width: '100%',
    height: 44,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingLeft: 38,
    paddingRight: 12,
    fontSize: 13,
    fontFamily: Fonts.body,
    color: Colors.ink,
    fontWeight: '600',
  },
  textInputDisabled: {
    backgroundColor: Colors.surfaceContainerLow,
    borderColor: Colors.border,
    color: Colors.textMuted,
  },
  helperText: {
    fontSize: 10,
    fontFamily: Fonts.body,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  inputActionIcon: {
    position: 'absolute',
    right: 10,
    top: 10,
    zIndex: 2,
    padding: 4,
  },
  credentialsBox: {
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.sm + 4,
    gap: 10,
    ...Shadows.tactile1,
  },
  credentialsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  genPassBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  genPassBtnText: {
    fontSize: 10,
    fontFamily: Fonts.body,
    fontWeight: '800',
    color: Colors.primaryDark,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceContainerLow,
  },
  chipBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipBtnText: {
    fontSize: 11,
    fontFamily: Fonts.body,
    fontWeight: '600',
    color: Colors.ink,
  },
  chipBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  statusOptionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statusOptionCard: {
    flex: 1,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 10,
    gap: 4,
  },
  statusOptionCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  statusOptionCardInactive: {
    borderColor: Colors.danger,
    backgroundColor: Colors.dangerSoft,
  },
  statusOptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusOptionTitle: {
    fontSize: 12,
    fontFamily: Fonts.heading,
    fontWeight: '800',
    color: Colors.textMuted,
  },
  statusOptionTitleActive: {
    color: Colors.primaryDark,
  },
  statusOptionTitleInactive: {
    color: Colors.danger,
  },
  statusOptionDesc: {
    fontSize: 10,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    lineHeight: 14,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 12,
    padding: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceContainerLow,
  },
  cancelBtnText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primary,
    ...Shadows.tactile1,
  },
  submitBtnText: {
    fontSize: 12,
    fontFamily: Fonts.body,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
