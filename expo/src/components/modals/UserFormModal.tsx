// expo/src/components/modals/UserFormModal.tsx
// Modal de Creación y Edición de Usuarios del Sistema AGRONEX
// Andean Botanical Precision • Cero Emojis • Cero Em-Dashes • Lucide Icons
// Patrón: Offline-First Radical • 0 ms de latencia • Control RBAC Andarapa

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
  User as UserIcon,
  UserPlus,
  Pencil,
  BadgeCheck,
  Phone,
  Shield,
  ShieldAlert,
  Sprout,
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
import { errorMessage, type ClientAction, type User } from '../../../../packages/contracts/src';
import { isValidDni, isValidPassword, isValidPhone } from '../../utils/formValidation';

const COMMUNITIES = [
  'Huancas',
  'Chuspi',
  'Andarapa Centro',
  'Tullpay',
  'Illanya',
] as const;

export interface UserFormModalProps {
  visible: boolean;
  onClose: () => void;
  userToEdit?: User;
}

export function UserFormModal({
  visible,
  onClose,
  userToEdit,
}: UserFormModalProps) {
  const { colors, isDark } = useTheme();
  const { snapshot, dispatch } = useApp();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const [dni, setDni] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'admin' | 'productor'>('productor');
  const [community, setCommunity] = useState<string>('Huancas');
  const [sector, setSector] = useState('');
  const [isActive, setIsActive] = useState(true);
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
      if (userToEdit) {
        setDni(userToEdit.dni);
        setName(userToEdit.name);
        setPhone(userToEdit.phone || '');
        setRole(userToEdit.role);
        setIsActive(userToEdit.isActive);
        setPassword('');
        setErrorMsg(null);

        const prod = snapshot?.producers.find(
          (p) => p.userId === userToEdit.id || p.dni === userToEdit.dni
        );
        if (prod) {
          setCommunity(prod.community || 'Huancas');
          setSector(prod.sector || '');
        } else {
          setCommunity('Huancas');
          setSector('');
        }
      } else {
        setDni('');
        setName('');
        setPhone('');
        setRole('productor');
        setCommunity('Huancas');
        setSector('');
        setIsActive(true);
        setPassword('');
        setErrorMsg(null);
      }
    }
  }, [userToEdit, visible, snapshot?.producers]);

  const handleSave = async () => {
    setErrorMsg(null);

    const cleanDni = dni.trim();
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanSector = sector.trim();
    const cleanPassword = password.trim();

    if (!isValidDni(cleanDni)) {
      const msg = 'El DNI debe tener exactamente 8 dígitos numéricos.';
      setErrorMsg(msg);
      toast.warning('DNI Inválido', msg);
      return;
    }

    if (!cleanName || cleanName.length < 2) {
      const msg = 'El nombre completo debe tener al menos 2 caracteres.';
      setErrorMsg(msg);
      toast.warning('Nombre Inválido', msg);
      return;
    }

    if (cleanPhone && !isValidPhone(cleanPhone)) {
      const msg = 'Ingrese un número de teléfono de contacto válido.';
      setErrorMsg(msg);
      toast.warning('Teléfono Inválido', msg);
      return;
    }

    if (!userToEdit && !cleanPassword) {
      const msg = 'La contraseña es obligatoria para nuevos usuarios (mínimo 8 caracteres).';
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

    if (role === 'productor' && !cleanSector) {
      const msg = 'Debe especificar el sector de cultivo para el productor.';
      setErrorMsg(msg);
      toast.warning('Sector Requerido', msg);
      return;
    }

    if (!userToEdit) {
      const existingUsers = snapshot?.users || [];
      if (existingUsers.some((u) => u.dni === cleanDni)) {
        const msg = `Ya existe un usuario con el DNI ${cleanDni}.`;
        setErrorMsg(msg);
        toast.error('DNI Duplicado', msg);
        return;
      }
      const existingProducers = snapshot?.producers || [];
      if (existingProducers.some((p) => p.dni === cleanDni)) {
        const msg = `Ya existe un productor registrado con el DNI ${cleanDni}.`;
        setErrorMsg(msg);
        toast.error('DNI Duplicado', msg);
        return;
      }
    }

    try {
      setIsSubmitting(true);
      if (userToEdit) {
        const action: ClientAction = {
          id: crypto.randomUUID(),
          type: 'USER_UPDATE',
          payload: {
            id: userToEdit.id,
            changes: {
              name: cleanName,
              phone: cleanPhone || undefined,
              role,
              isActive,
              ...(cleanPassword ? { password: cleanPassword } : {}),
            },
          },
        };
        await dispatch(action);

        if (userToEdit.role === 'productor' || role === 'productor') {
          const prod = snapshot?.producers.find(
            (p) => p.userId === userToEdit.id || p.dni === userToEdit.dni
          );
          if (prod) {
            const prodAction: ClientAction = {
              id: crypto.randomUUID(),
              type: 'PRODUCER_UPDATE',
              payload: {
                id: prod.id,
                changes: {
                  fullName: cleanName,
                  phone: cleanPhone,
                  community,
                  sector: cleanSector,
                  status: isActive ? 'ACTIVO' : 'INACTIVO',
                  ...(cleanPassword ? { password: cleanPassword } : {}),
                },
              },
            };
            await dispatch(prodAction);
          }
        }

        toast.success(
          'Usuario Actualizado',
          `Datos de ${cleanName} actualizados correctamente.`
        );
      } else {
        const newUserId = crypto.randomUUID();
        const action: ClientAction = {
          id: newUserId,
          type: 'USER_CREATE',
          payload: {
            dni: cleanDni,
            name: cleanName,
            phone: cleanPhone || undefined,
            role,
            password: cleanPassword || undefined,
            isActive,
            community: role === 'productor' ? community : undefined,
            sector: role === 'productor' ? cleanSector : undefined,
            producerId: role === 'productor' ? crypto.randomUUID() : undefined,
          },
        };
        await dispatch(action);

        toast.success(
          'Usuario Creado',
          `Usuario ${cleanName} (${role === 'admin' ? 'ADMINISTRADOR' : 'PRODUCTOR'}) registrado con éxito.`
        );
      }
      onClose();
    } catch (err) {
      const msg = errorMessage(err) || 'Error al guardar el usuario';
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
                    {userToEdit ? (
                      <Pencil size={18} color={colors.primary} strokeWidth={1.5} />
                    ) : (
                      <UserPlus size={18} color={colors.primary} strokeWidth={1.5} />
                    )}
                  </View>
                  <View>
                    <Text style={[styles.headerTitle, { color: colors.text }]}>
                      {userToEdit
                        ? 'Editar Usuario y Credenciales'
                        : 'Nuevo Usuario del Sistema'}
                    </Text>
                    <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                      Control de Acceso Basado en Roles (RBAC Andarapa)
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
                  AUTENTICACIÓN CRIPTOGRÁFICA : SEGURIDAD RBAC AGRONEX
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
                  placeholder="8 dígitos (ej: 20000020)"
                  keyboardType="numeric"
                  maxLength={8}
                  value={dni}
                  onChangeText={setDni}
                  editable={!userToEdit}
                  required
                  helperText={
                    userToEdit
                      ? 'El DNI es la identidad canónica del usuario en el sistema.'
                      : 'Debe contener exactamente 8 dígitos numéricos para inicio de sesión.'
                  }
                  leftIcon={<BadgeCheck size={16} color={colors.textMuted} strokeWidth={1.5} />}
                />

                {/* Name */}
                <Input
                  label="NOMBRE COMPLETO"
                  placeholder="Nombres y Apellidos (ej: Lic. Carlos Quispe Rojas)"
                  value={name}
                  onChangeText={setName}
                  required
                  helperText="Nombre oficial de la cuenta y titular de acceso."
                  leftIcon={<UserIcon size={16} color={colors.textMuted} strokeWidth={1.5} />}
                />

                {/* Phone */}
                <Input
                  label="TELÉFONO CELULAR (OPCIONAL)"
                  placeholder="9 dígitos (ej: 984112233)"
                  keyboardType="phone-pad"
                  maxLength={12}
                  value={phone}
                  onChangeText={setPhone}
                  helperText="Teléfono para recuperación y alertas de sistema."
                  leftIcon={<Phone size={16} color={colors.textMuted} strokeWidth={1.5} />}
                />

                {/* Role Selection */}
                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                    ROL Y NIVEL DE ACCESO EN EL SISTEMA *
                  </Text>
                  <View style={styles.roleGrid}>
                    <Pressable
                      style={({ pressed }) => [
                        styles.roleCard,
                        {
                          backgroundColor:
                            role === 'productor'
                              ? colors.primarySoft
                              : pressed
                              ? colors.border
                              : colors.surfaceSubtle,
                          borderColor: role === 'productor' ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => setRole('productor')}
                      accessibilityRole="button"
                      accessibilityLabel="Asignar rol de productor"
                    >
                      <View style={styles.roleCardHeader}>
                        <Sprout
                          size={18}
                          color={role === 'productor' ? colors.primary : colors.textMuted}
                          strokeWidth={1.5}
                        />
                        <View
                          style={[
                            styles.roleBadge,
                            {
                              backgroundColor:
                                role === 'productor' ? colors.primary : colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.roleBadgeText,
                              {
                                color: role === 'productor' ? '#FFFFFF' : colors.textMuted,
                              },
                            ]}
                          >
                            PRODUCTOR HASS
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.roleDesc, { color: colors.textSecondary }]}>
                        Acceso a cuaderno de campo, parcelas, lotes y sincronización offline.
                      </Text>
                    </Pressable>

                    <Pressable
                      style={({ pressed }) => [
                        styles.roleCard,
                        {
                          backgroundColor:
                            role === 'admin'
                              ? isDark
                                ? 'rgba(56, 189, 248, 0.15)'
                                : '#E0F2FE'
                              : pressed
                              ? colors.border
                              : colors.surfaceSubtle,
                          borderColor: role === 'admin' ? '#0284C7' : colors.border,
                        },
                      ]}
                      onPress={() => setRole('admin')}
                      accessibilityRole="button"
                      accessibilityLabel="Asignar rol de administrador"
                    >
                      <View style={styles.roleCardHeader}>
                        <Shield
                          size={18}
                          color={role === 'admin' ? '#0284C7' : colors.textMuted}
                          strokeWidth={1.5}
                        />
                        <View
                          style={[
                            styles.roleBadge,
                            {
                              backgroundColor:
                                role === 'admin' ? '#0284C7' : colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.roleBadgeText,
                              {
                                color: role === 'admin' ? '#FFFFFF' : colors.textMuted,
                              },
                            ]}
                          >
                            ADMINISTRADOR
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.roleDesc, { color: colors.textSecondary }]}>
                        Control total: padrón, usuarios, parcelas, QR, auditoría y tesis SPSS.
                      </Text>
                    </Pressable>
                  </View>
                </View>

                {/* Agronomic Data if Productor */}
                {role === 'productor' && (
                  <View
                    style={[
                      styles.producerDataBox,
                      {
                        backgroundColor: colors.surfaceSubtle,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.producerDataHeader}>
                      <Sprout size={15} color={colors.primary} strokeWidth={1.5} />
                      <Text style={[styles.producerDataTitle, { color: colors.primary }]}>
                        DATOS AGRONÓMICOS DE ANDARAPA (PADRÓN OFICIAL)
                      </Text>
                    </View>

                    {/* Community Selector */}
                    <View style={styles.inputGroup}>
                      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                        COMUNIDAD AGRÍCOLA *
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
                                    : colors.surface,
                                  borderColor: isSelected ? colors.primary : colors.border,
                                },
                              ]}
                              onPress={() => setCommunity(c)}
                              accessibilityRole="button"
                              accessibilityLabel={`Seleccionar comunidad ${c}`}
                            >
                              <MapPin
                                size={12}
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

                    {/* Sector */}
                    <Input
                      label="SECTOR / PARAJE *"
                      placeholder="Ej: Chuspi Alto, Pampa, San Martín"
                      value={sector}
                      onChangeText={setSector}
                      required
                      helperText="Sector de cultivo asignado al productor."
                      leftIcon={<MapPin size={16} color={colors.textMuted} strokeWidth={1.5} />}
                    />
                  </View>
                )}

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
                        CREDENCIALES DE AUTENTICACIÓN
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
                      userToEdit
                        ? 'NUEVA CONTRASEÑA (OPCIONAL)'
                        : 'CONTRASEÑA DE ACCESO *'
                    }
                    placeholder={
                      userToEdit
                        ? 'Dejar en blanco para mantener la actual'
                        : 'Mínimo 8 caracteres (ej: Andarapa2026!)'
                    }
                    secureTextEntry
                    showPasswordToggle
                    value={password}
                    onChangeText={setPassword}
                    helperText={
                      userToEdit
                        ? 'Permite actualizar la clave del usuario para que retome el acceso.'
                        : `El usuario usará su DNI (${dni || '8 dígitos'}) y esta clave para ingresar.`
                    }
                    leftIcon={<Lock size={16} color={colors.textMuted} strokeWidth={1.5} />}
                  />
                </View>

                {/* Status Option */}
                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                    ESTADO DE HABILITACIÓN DE CUENTA
                  </Text>
                  <View style={styles.statusOptionsRow}>
                    <Pressable
                      style={({ pressed }) => [
                        styles.statusOptionCard,
                        {
                          backgroundColor:
                            isActive
                              ? colors.primarySoft
                              : pressed
                              ? colors.border
                              : colors.surfaceSubtle,
                          borderColor: isActive ? colors.primary : colors.border,
                        },
                      ]}
                      onPress={() => setIsActive(true)}
                      accessibilityRole="button"
                      accessibilityLabel="Cuenta activa"
                    >
                      <View style={styles.statusOptionHeader}>
                        <CheckCircle2
                          size={16}
                          color={isActive ? colors.primary : colors.textMuted}
                          strokeWidth={1.5}
                        />
                        <Text
                          style={[
                            styles.statusOptionTitle,
                            {
                              color: isActive ? colors.primary : colors.textMuted,
                            },
                          ]}
                        >
                          ACTIVO
                        </Text>
                      </View>
                      <Text style={[styles.statusOptionDesc, { color: colors.textSecondary }]}>
                        Usuario habilitado para iniciar sesión y operar el sistema.
                      </Text>
                    </Pressable>

                    <Pressable
                      style={({ pressed }) => [
                        styles.statusOptionCard,
                        {
                          backgroundColor:
                            !isActive
                              ? isDark
                                ? 'rgba(239, 68, 68, 0.15)'
                                : '#FEE2E2'
                              : pressed
                              ? colors.border
                              : colors.surfaceSubtle,
                          borderColor: !isActive ? colors.danger : colors.border,
                        },
                      ]}
                      onPress={() => setIsActive(false)}
                      accessibilityRole="button"
                      accessibilityLabel="Cuenta inactiva"
                    >
                      <View style={styles.statusOptionHeader}>
                        <Ban
                          size={16}
                          color={!isActive ? colors.danger : colors.textMuted}
                          strokeWidth={1.5}
                        />
                        <Text
                          style={[
                            styles.statusOptionTitle,
                            {
                              color: !isActive ? colors.danger : colors.textMuted,
                            },
                          ]}
                        >
                          INACTIVO
                        </Text>
                      </View>
                      <Text style={[styles.statusOptionDesc, { color: colors.textSecondary }]}>
                        Acceso suspendido. El usuario no podrá autenticarse.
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
                  title={userToEdit ? 'Guardar Cambios' : 'Crear Usuario'}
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
    maxHeight: '92%',
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    ...Shadows.tactile2,
  },
  modalCardDesktop: {
    maxWidth: 620,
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
  roleGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  roleCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 12,
    gap: 6,
    minHeight: 88,
  },
  roleCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  roleBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  roleBadgeText: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
  roleDesc: {
    fontSize: 10,
    fontFamily: Fonts.body,
    lineHeight: 14,
  },
  producerDataBox: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm + 2,
    gap: Spacing.sm,
  },
  producerDataHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  producerDataTitle: {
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
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    borderWidth: 1,
    minHeight: 36,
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
