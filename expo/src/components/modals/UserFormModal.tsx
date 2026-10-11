// expo/src/components/modals/UserFormModal.tsx
// Modal Profesional de Creación y Edición de Usuarios del Sistema AGRONEX
// Refactorizado con primitivas FormModal, Form, FormRow, FormSection, SegmentedControl y validación onBlur/onSubmit
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes - Lucide Icons

import React, { useState, useEffect, useMemo } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Fonts } from '../../theme/tokens';
import { Icon } from '../../theme/icons';
import {
  FormModal,
  Form,
  FormRow,
  FormField,
  FormSection,
  SegmentedControl,
  Input,
  NumberInput,
  PasswordInput,
  CalligraphRNText as Text,
} from '../ui';
import { useApp } from '../../context/AppProvider';
import { useToast } from '../../context/ToastContext';
import { errorMessage, type ClientAction, type User } from '../../../../packages/contracts/src';
import {
  isValidDni,
  isValidPassword,
  isValidPhone,
  validateDniField,
  validatePhoneField,
  validatePasswordField,
  validateRequiredField,
  formatDniInput,
  formatPhoneInput,
  generateSecurePassword,
} from '../../utils/formValidation';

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
  const { colors } = useTheme();
  const { snapshot, dispatch } = useApp();
  const toast = useToast();

  const [dni, setDni] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'admin' | 'productor'>('productor');
  const [community, setCommunity] = useState<string>('Huancas');
  const [sector, setSector] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [password, setPassword] = useState('');

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setTouched({});
      setGlobalError(null);
      if (userToEdit) {
        setDni(userToEdit.dni);
        setName(userToEdit.name);
        setPhone(userToEdit.phone || '');
        setRole(userToEdit.role);
        setIsActive(userToEdit.isActive);
        setPassword('');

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
      }
    }
  }, [userToEdit, visible, snapshot?.producers]);

  const isDirty = useMemo(() => {
    if (!visible) return false;
    if (userToEdit) {
      return (
        name.trim() !== userToEdit.name ||
        phone.trim() !== (userToEdit.phone || '') ||
        role !== userToEdit.role ||
        isActive !== userToEdit.isActive ||
        password.trim().length > 0
      );
    }
    return (
      dni.trim().length > 0 ||
      name.trim().length > 0 ||
      phone.trim().length > 0 ||
      sector.trim().length > 0 ||
      password.trim().length > 0
    );
  }, [visible, userToEdit, dni, name, phone, role, isActive, sector, password]);

  const markTouched = (field: string) =>
    setTouched((prev) => ({ ...prev, [field]: true }));

  const dniError = touched.dni ? validateDniField(dni) : undefined;
  const nameError = touched.name
    ? name.trim().length < 2
      ? 'El nombre es obligatorio. Ingrese al menos 2 caracteres.'
      : undefined
    : undefined;
  const phoneError = touched.phone ? validatePhoneField(phone, false) : undefined;
  const sectorError =
    role === 'productor' && touched.sector
      ? validateRequiredField(sector, 'sector o paraje')
      : undefined;
  const passwordError = touched.password
    ? validatePasswordField(password, !userToEdit)
    : undefined;

  const generateRandomPassword = () => {
    setPassword(generateSecurePassword('Andarapa'));
    markTouched('password');
  };

  const handleSave = async () => {
    setGlobalError(null);
    setTouched({
      dni: true,
      name: true,
      phone: true,
      sector: true,
      password: true,
    });

    const cleanDni = dni.trim();
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanSector = sector.trim();
    const cleanPassword = password.trim();

    if (!isValidDni(cleanDni)) {
      const msg = validateDniField(cleanDni) || 'El DNI debe tener exactamente 8 dígitos numéricos.';
      setGlobalError(msg);
      toast.warning('DNI Inválido', msg);
      return;
    }

    if (!cleanName || cleanName.length < 2) {
      const msg = 'El nombre completo debe tener al menos 2 caracteres.';
      setGlobalError(msg);
      toast.warning('Nombre Inválido', msg);
      return;
    }

    if (cleanPhone && !isValidPhone(cleanPhone)) {
      const msg = validatePhoneField(cleanPhone, false) || 'Ingrese un número de teléfono válido.';
      setGlobalError(msg);
      toast.warning('Teléfono Inválido', msg);
      return;
    }

    if (!userToEdit && !cleanPassword) {
      const msg = 'La contraseña es obligatoria para nuevos usuarios (mínimo 8 caracteres).';
      setGlobalError(msg);
      toast.warning('Contraseña Requerida', msg);
      return;
    }

    if (cleanPassword && !isValidPassword(cleanPassword)) {
      const msg = 'La contraseña debe tener al menos 8 caracteres.';
      setGlobalError(msg);
      toast.warning('Contraseña Débil', msg);
      return;
    }

    if (role === 'productor' && !cleanSector) {
      const msg = 'Debe especificar el sector de cultivo para el productor.';
      setGlobalError(msg);
      toast.warning('Sector Requerido', msg);
      return;
    }

    if (!userToEdit) {
      const existingUsers = snapshot?.users || [];
      if (existingUsers.some((u) => u.dni === cleanDni)) {
        const msg = `Ya existe un usuario con el DNI ${cleanDni}.`;
        setGlobalError(msg);
        toast.error('DNI Duplicado', msg);
        return;
      }
      const existingProducers = snapshot?.producers || [];
      if (existingProducers.some((p) => p.dni === cleanDni)) {
        const msg = `Ya existe un productor registrado con el DNI ${cleanDni}.`;
        setGlobalError(msg);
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

        toast.success('Usuario Actualizado', `Datos de ${cleanName} actualizados.`);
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
          `${cleanName} (${role === 'admin' ? 'ADMINISTRADOR' : 'PRODUCTOR'}) registrado.`
        );
      }
      onClose();
    } catch (err) {
      const msg = errorMessage(err) || 'Error al guardar el usuario';
      setGlobalError(msg);
      toast.error('Error al Guardar', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <FormModal
      visible={visible}
      onClose={onClose}
      title={userToEdit ? 'Editar Usuario' : 'Nuevo Usuario'}
      subtitle="Control de Acceso Basado en Roles (RBAC Andarapa)"
      iconName={userToEdit ? 'pencil' : 'user'}
      size="md"
      isDirty={isDirty}
      loading={isSubmitting}
      submitLabel={userToEdit ? 'Guardar Cambios' : 'Crear Usuario'}
      onSubmit={handleSave}
    >
      <Form errors={[globalError]}>
        {/* Fila responsiva: DNI + Teléfono */}
        <FormRow>
          <NumberInput
            label="DNI (8 DÍGITOS)"
            placeholder="Ej: 20000020"
            maxLength={8}
            value={dni}
            onChangeText={(val) => setDni(formatDniInput(val))}
            onBlur={() => markTouched('dni')}
            editable={!userToEdit}
            required
            error={dniError}
          />
          <Input
            label="TELÉFONO (OPCIONAL)"
            placeholder="Ej: 984112233"
            keyboardType="phone-pad"
            maxLength={12}
            mono
            value={phone}
            onChangeText={(val) => setPhone(formatPhoneInput(val))}
            onBlur={() => markTouched('phone')}
            error={phoneError}
          />
        </FormRow>

        {/* Nombre Completo */}
        <Input
          label="NOMBRE COMPLETO"
          placeholder="Nombres y apellidos"
          autoCapitalize="words"
          value={name}
          onChangeText={setName}
          onBlur={() => markTouched('name')}
          required
          error={nameError}
        />

        {/* Rol en el Sistema */}
        <SegmentedControl
          label="ROL EN EL SISTEMA *"
          required
          value={role}
          onChange={setRole}
          options={[
            { value: 'productor', label: 'PRODUCTOR HASS', iconName: 'sprout' },
            { value: 'admin', label: 'ADMINISTRADOR', iconName: 'shield' },
          ]}
        />

        {/* Datos Agronómicos si es Productor */}
        {role === 'productor' ? (
          <FormSection
            title="UBICACIÓN EN PADRÓN AGRÍCOLA"
            iconName="map_pin"
            bordered
          >
            <FormField label="COMUNIDAD AGRÍCOLA *">
              <View style={styles.chipsRow}>
                {COMMUNITIES.map((c) => {
                  const isSelected = community === c;
                  return (
                    <Pressable
                      key={c}
                      hitSlop={6}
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
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`Seleccionar comunidad ${c}`}
                    >
                      <Text
                        style={[
                          styles.chipBtnText,
                          {
                            color: isSelected ? colors.onPrimary : colors.text,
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
            </FormField>

            <Input
              label="SECTOR / PARAJE *"
              placeholder="Ej: Chuspi Alto, Pampa, San Martín"
              value={sector}
              onChangeText={setSector}
              onBlur={() => markTouched('sector')}
              required
              error={sectorError}
            />
          </FormSection>
        ) : null}

        {/* Credenciales */}
        <FormSection
          title="CREDENCIALES"
          iconName="lock"
          bordered
          rightAccessory={
            <Pressable
              hitSlop={6}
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
              <Icon name="sparkles" size={12} color={colors.primary} />
              <Text style={[styles.genPassBtnText, { color: colors.primary }]}>
                Generar Segura
              </Text>
            </Pressable>
          }
        >
          <PasswordInput
            label={userToEdit ? 'NUEVA CONTRASEÑA (OPCIONAL)' : 'CONTRASEÑA DE ACCESO *'}
            placeholder={
              userToEdit ? 'Dejar vacío para mantener' : 'Mínimo 8 caracteres'
            }
            value={password}
            onChangeText={setPassword}
            onBlur={() => markTouched('password')}
            required={!userToEdit}
            error={passwordError}
          />
        </FormSection>

        {/* Estado de Cuenta */}
        <SegmentedControl
          label="ESTADO DE CUENTA"
          value={isActive ? 'ACTIVO' : 'INACTIVO'}
          onChange={(val) => setIsActive(val === 'ACTIVO')}
          options={[
            { value: 'ACTIVO', label: 'ACTIVO', iconName: 'check_circle' },
            { value: 'INACTIVO', label: 'INACTIVO', iconName: 'person_off' },
          ]}
        />
      </Form>
    </FormModal>
  );
}

const styles = StyleSheet.create({
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipBtnText: {
    fontSize: 12,
    fontFamily: Fonts.body,
  },
  genPassBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.xs,
    borderWidth: 1,
    minHeight: 34,
  },
  genPassBtnText: {
    fontSize: 10,
    fontFamily: Fonts.mono,
    fontWeight: '800',
  },
});
