// expo/src/components/modals/UserFormModal.tsx
// Modal de Creación y Edición de Usuarios del Sistema AGRONEX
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
import { errorMessage, type ClientAction, type User } from '../../../../packages/contracts/src';
import { isValidDni, isValidPassword, isValidPhone } from '../../utils/formValidation';

const COMMUNITIES = [
  'Huancas',
  'Chuspi',
  'Andarapa Centro',
  'Tullpay',
  'Illanya',
] as const;

interface UserFormModalProps {
  visible: boolean;
  onClose: () => void;
  userToEdit?: User;
}

export function UserFormModal({
  visible,
  onClose,
  userToEdit,
}: UserFormModalProps) {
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
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const generateRandomPassword = () => {
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const suggested = `Andarapa${randomDigits}!`;
    setPassword(suggested);
    setShowPassword(true);
  };

  useEffect(() => {
    if (userToEdit) {
      setDni(userToEdit.dni);
      setName(userToEdit.name);
      setPhone(userToEdit.phone || '');
      setRole(userToEdit.role);
      setIsActive(userToEdit.isActive);
      setPassword('');
      setShowPassword(false);
      setErrorMsg(null);

      // Si es productor, buscar comunidad y sector
      const prod = snapshot?.producers.find((p) => p.userId === userToEdit.id || p.dni === userToEdit.dni);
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
      setShowPassword(false);
      setErrorMsg(null);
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

    // Validación de unicidad de DNI en creación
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
      if (userToEdit) {
        // ACTUALIZACIÓN DE USUARIO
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

        // Si es productor, actualizar también sus datos de padrón
        const prod = snapshot?.producers.find((p) => p.userId === userToEdit.id || p.dni === userToEdit.dni);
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

        toast.success(
          'Usuario Actualizado',
          `0 ms de latencia: Datos de ${cleanName} guardados y encolados en outbox.`
        );
      } else {
        // CREACIÓN DE USUARIO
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
          `0 ms: Usuario ${cleanName} (${role.toUpperCase()}) registrado con éxito.`
        );
      }
      onClose();
    } catch (err) {
      const msg = errorMessage(err) || 'Error al guardar el usuario';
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
                      name={userToEdit ? 'manage-accounts' : 'person-add-alt-1'}
                      size={22}
                      color={Colors.primary}
                    />
                  </View>
                  <View>
                    <Text style={styles.headerTitle}>
                      {userToEdit
                        ? 'Editar Usuario y Credenciales'
                        : 'Nuevo Usuario del Sistema'}
                    </Text>
                    <Text style={styles.headerSubtitle}>
                      Control de Acceso Basado en Roles (RBAC) • Andarapa
                    </Text>
                  </View>
                </View>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                  <MaterialIcons name="close" size={20} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>

              {/* Barra Técnica */}
              <View style={styles.technicalBand}>
                <MaterialIcons name="security" size={14} color="#7FDA96" />
                <Text style={styles.technicalBandText}>
                  AUTENTICACIÓN CRIPTOGRÁFICA • SEGURIDAD EMPRESARIAL AGRONEX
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
                        !!userToEdit && styles.textInputDisabled,
                      ]}
                      placeholder="8 dígitos (ej: 20000020)"
                      placeholderTextColor={Colors.textMuted}
                      keyboardType="numeric"
                      maxLength={8}
                      value={dni}
                      onChangeText={setDni}
                      editable={!userToEdit}
                    />
                  </View>
                  {!!userToEdit && (
                    <Text style={styles.helperText}>
                      El DNI es la identidad canónica del usuario en el sistema.
                    </Text>
                  )}
                </View>

                {/* Nombre Completo */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>NOMBRE COMPLETO *</Text>
                  <View style={styles.inputWrapper}>
                    <MaterialIcons
                      name="person"
                      size={18}
                      color={Colors.textMuted}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.textInput}
                      placeholder="Nombres y Apellidos (ej: Lic. Carlos Quispe Rojas)"
                      placeholderTextColor={Colors.textMuted}
                      value={name}
                      onChangeText={setName}
                    />
                  </View>
                </View>

                {/* Teléfono */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>TELÉFONO CELULAR (OPCIONAL)</Text>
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

                {/* Selección de Rol RBAC */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>ROL Y NIVEL DE ACCESO EN EL SISTEMA *</Text>
                  <View style={styles.roleGrid}>
                    <TouchableOpacity
                      style={[
                        styles.roleCard,
                        role === 'productor' && styles.roleCardActive,
                      ]}
                      onPress={() => setRole('productor')}
                      activeOpacity={0.8}
                    >
                      <View style={styles.roleCardHeader}>
                        <MaterialIcons
                          name="agriculture"
                          size={20}
                          color={role === 'productor' ? Colors.primary : Colors.textMuted}
                        />
                        <View style={[styles.roleBadge, role === 'productor' && styles.roleBadgeActive]}>
                          <Text style={[styles.roleBadgeText, role === 'productor' && styles.roleBadgeTextActive]}>
                            PRODUCTOR HASS
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.roleDesc}>
                        Acceso a cuaderno de campo, parcelas, lotes y sincronización offline de labores.
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.roleCard,
                        role === 'admin' && styles.roleCardAdminActive,
                      ]}
                      onPress={() => setRole('admin')}
                      activeOpacity={0.8}
                    >
                      <View style={styles.roleCardHeader}>
                        <MaterialIcons
                          name="admin-panel-settings"
                          size={20}
                          color={role === 'admin' ? '#0D47A1' : Colors.textMuted}
                        />
                        <View style={[styles.roleBadge, role === 'admin' && styles.roleBadgeAdminActive]}>
                          <Text style={[styles.roleBadgeText, role === 'admin' && styles.roleBadgeAdminTextActive]}>
                            ADMINISTRADOR
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.roleDesc}>
                        Control total: padrón, usuarios, parcelas, lotes QR, auditoría y módulo científico SPSS.
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Datos Agronómicos Condicionales si es Productor */}
                {role === 'productor' && (
                  <View style={styles.producerDataBox}>
                    <View style={styles.producerDataHeader}>
                      <MaterialIcons name="eco" size={16} color="#187A41" />
                      <Text style={styles.producerDataTitle}>
                        DATOS AGRONÓMICOS DE ANDARAPA (PADRÓN OFICIAL)
                      </Text>
                    </View>

                    {/* Selector de Comunidad */}
                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>COMUNIDAD AGRÍCOLA *</Text>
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

                    {/* Sector Específico */}
                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>SECTOR / PARAJE *</Text>
                      <View style={styles.inputWrapper}>
                        <MaterialIcons
                          name="place"
                          size={18}
                          color={Colors.textMuted}
                          style={styles.inputIcon}
                        />
                        <TextInput
                          style={styles.textInput}
                          placeholder="Ej: Chuspi Alto, Pampa, San Martín"
                          placeholderTextColor={Colors.textMuted}
                          value={sector}
                          onChangeText={setSector}
                        />
                      </View>
                    </View>
                  </View>
                )}

                {/* Credenciales de Acceso */}
                <View style={styles.credentialsBox}>
                  <View style={styles.credentialsHeader}>
                    <View style={styles.credentialsTitleRow}>
                      <MaterialIcons name="vpn-key" size={16} color={Colors.primary} />
                      <Text style={styles.credentialsTitle}>
                        CREDENCIALES DE AUTENTICACIÓN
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
                      {userToEdit
                        ? 'NUEVA CONTRASEÑA (OPCIONAL)'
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
                          userToEdit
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
                      {userToEdit
                        ? 'Permite restablecer la clave del usuario para que retome el acceso.'
                        : 'El usuario usará su DNI (' + (dni || '8 dígitos') + ') y esta contraseña para ingresar.'}
                    </Text>
                  </View>
                </View>

                {/* Estado de Acceso */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>ESTADO DE HABILITACIÓN DE CUENTA</Text>
                  <View style={styles.statusOptionsRow}>
                    <TouchableOpacity
                      style={[
                        styles.statusOptionCard,
                        isActive && styles.statusOptionCardActive,
                      ]}
                      onPress={() => setIsActive(true)}
                    >
                      <View style={styles.statusOptionHeader}>
                        <MaterialIcons
                          name="check-circle"
                          size={18}
                          color={isActive ? '#187A41' : Colors.textMuted}
                        />
                        <Text
                          style={[
                            styles.statusOptionTitle,
                            isActive && styles.statusOptionTitleActive,
                          ]}
                        >
                          ACTIVO
                        </Text>
                      </View>
                      <Text style={styles.statusOptionDesc}>
                        Usuario habilitado para iniciar sesión y operar el sistema.
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.statusOptionCard,
                        !isActive && styles.statusOptionCardInactive,
                      ]}
                      onPress={() => setIsActive(false)}
                    >
                      <View style={styles.statusOptionHeader}>
                        <MaterialIcons
                          name="block"
                          size={18}
                          color={!isActive ? '#BA1A1A' : Colors.textMuted}
                        />
                        <Text
                          style={[
                            styles.statusOptionTitle,
                            !isActive && styles.statusOptionTitleInactive,
                          ]}
                        >
                          INACTIVO
                        </Text>
                      </View>
                      <Text style={styles.statusOptionDesc}>
                        Acceso suspendido. El usuario no podrá autenticarse.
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
                    {userToEdit ? 'Guardar Cambios' : 'Crear Usuario'}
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
    maxHeight: '92%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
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
    maxHeight: 520,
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
  inputActionIcon: {
    position: 'absolute',
    right: 10,
    top: 10,
    zIndex: 2,
    padding: 4,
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
  roleGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  roleCard: {
    flex: 1,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: 12,
    gap: 6,
  },
  roleCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  roleCardAdminActive: {
    borderColor: Colors.primaryDark,
    backgroundColor: Colors.surfaceContainerLow,
  },
  roleCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  roleBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
    backgroundColor: Colors.surfaceContainerLow,
  },
  roleBadgeActive: {
    backgroundColor: Colors.primary,
  },
  roleBadgeAdminActive: {
    backgroundColor: Colors.primaryDark,
  },
  roleBadgeText: {
    fontSize: 9,
    fontFamily: Fonts.mono,
    fontWeight: '800',
    color: Colors.textMuted,
  },
  roleBadgeTextActive: {
    color: '#FFFFFF',
  },
  roleBadgeAdminTextActive: {
    color: '#FFFFFF',
  },
  roleDesc: {
    fontSize: 10,
    fontFamily: Fonts.body,
    color: Colors.textSecondary,
    lineHeight: 14,
  },
  producerDataBox: {
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.sm + 4,
    gap: 10,
    ...Shadows.tactile1,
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
    color: Colors.primary,
    letterSpacing: 0.5,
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
    paddingHorizontal: 10,
    paddingVertical: 6,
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
