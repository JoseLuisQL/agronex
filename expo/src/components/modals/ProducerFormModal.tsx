// expo/src/components/modals/ProducerFormModal.tsx
// Modal Profesional de Alta y Edición de Productores en el Padrón Oficial de Andarapa
// Refactorizado con primitivas FormModal, Form, FormRow, FormSection, SegmentedControl y validación onBlur/onSubmit
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes - Lucide Icons

import React, { useState, useEffect, useMemo } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { Radius, Spacing, Fonts } from '../../theme/tokens';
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
import { useBranches } from '../../services/branchService';
import { errorMessage, type ClientAction, type Producer } from '../../../../packages/contracts/src';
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
  const { colors } = useTheme();
  const { snapshot, dispatch } = useApp();
  const { activeBranch } = useBranches();
  const toast = useToast();

  const branchCommunities = useMemo(() => {
    const base: readonly string[] =
      activeBranch.communities.length > 0 ? activeBranch.communities : COMMUNITIES;
    if (producerToEdit?.community && !base.includes(producerToEdit.community)) {
      return [...base, producerToEdit.community];
    }
    return base;
  }, [activeBranch.communities, producerToEdit?.community]);

  const defaultCommunity = branchCommunities[0] || 'Huancas';

  const [dni, setDni] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [community, setCommunity] = useState<string>(defaultCommunity);
  const [sector, setSector] = useState('');
  const [status, setStatus] = useState<'ACTIVO' | 'INACTIVO'>('ACTIVO');
  const [password, setPassword] = useState('');

  // Estado de validación por campo (onBlur + onSubmit)
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setTouched({});
      setGlobalError(null);
      if (producerToEdit) {
        setDni(producerToEdit.dni);
        setFullName(producerToEdit.fullName);
        setPhone(producerToEdit.phone || '');
        setCommunity(producerToEdit.community || defaultCommunity);
        setSector(producerToEdit.sector || '');
        setStatus(producerToEdit.status || 'ACTIVO');
        setPassword('');
      } else {
        setDni('');
        setFullName('');
        setPhone('');
        setCommunity(defaultCommunity);
        setSector('');
        setStatus('ACTIVO');
        setPassword('');
      }
    }
  }, [producerToEdit, visible, defaultCommunity]);

  // Detección de cambios sin guardar (isDirty)
  const isDirty = useMemo(() => {
    if (!visible) return false;
    if (producerToEdit) {
      return (
        fullName.trim() !== producerToEdit.fullName ||
        phone.trim() !== (producerToEdit.phone || '') ||
        community !== (producerToEdit.community || 'Huancas') ||
        sector.trim() !== (producerToEdit.sector || '') ||
        status !== (producerToEdit.status || 'ACTIVO') ||
        password.trim().length > 0
      );
    }
    return (
      dni.trim().length > 0 ||
      fullName.trim().length > 0 ||
      phone.trim().length > 0 ||
      sector.trim().length > 0 ||
      password.trim().length > 0
    );
  }, [visible, producerToEdit, dni, fullName, phone, community, sector, status, password]);

  // Validaciones individuales con causa + solución
  const dniError = touched.dni ? validateDniField(dni) : undefined;
  const fullNameError = touched.fullName
    ? fullName.trim().length < 3
      ? 'El nombre ingresado es muy corto. Ingrese nombres y apellidos completos (mínimo 3 caracteres).'
      : undefined
    : undefined;
  const phoneError = touched.phone ? validatePhoneField(phone, true) : undefined;
  const sectorError = touched.sector
    ? validateRequiredField(sector, 'sector o paraje')
    : undefined;
  const passwordError = touched.password
    ? validatePasswordField(password, !producerToEdit)
    : undefined;

  const markTouched = (field: string) =>
    setTouched((prev) => ({ ...prev, [field]: true }));

  const generateRandomPassword = () => {
    setPassword(generateSecurePassword('Andarapa'));
    markTouched('password');
  };

  const handleSave = async () => {
    setGlobalError(null);
    setTouched({
      dni: true,
      fullName: true,
      phone: true,
      sector: true,
      password: true,
    });

    const cleanDni = dni.trim();
    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();
    const cleanSector = sector.trim();
    const cleanPassword = password.trim();

    if (!isValidDni(cleanDni)) {
      const msg = validateDniField(cleanDni) || 'El DNI debe tener exactamente 8 dígitos numéricos.';
      setGlobalError(msg);
      toast.warning('DNI Inválido', msg);
      return;
    }

    if (!cleanName || cleanName.length < 3) {
      const msg = 'El nombre completo debe tener al menos 3 caracteres.';
      setGlobalError(msg);
      toast.warning('Nombre Requerido', msg);
      return;
    }

    if (!isValidPhone(cleanPhone)) {
      const msg = validatePhoneField(cleanPhone, true) || 'Ingrese un número de teléfono válido (ej: 984112233).';
      setGlobalError(msg);
      toast.warning('Teléfono Inválido', msg);
      return;
    }

    if (!cleanSector) {
      const msg = 'Ingrese el sector o paraje del productor.';
      setGlobalError(msg);
      toast.warning('Sector Requerido', msg);
      return;
    }

    if (!producerToEdit && !cleanPassword) {
      const msg = 'La contraseña es obligatoria para nuevos productores (mínimo 8 caracteres).';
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

    if (!producerToEdit) {
      const existingProducers = snapshot?.producers || [];
      if (existingProducers.some((p) => p.dni === cleanDni)) {
        const msg = `Ya existe un productor registrado con el DNI ${cleanDni}. Verifique el padrón antes de duplicar.`;
        setGlobalError(msg);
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
        toast.success('Productor Actualizado', `Cambios para ${cleanName} guardados.`);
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
        toast.success('Productor Registrado', `${cleanName} registrado en el padrón.`);
      }
      onClose();
    } catch (err) {
      const msg = errorMessage(err) || 'Error al guardar el productor';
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
      title={producerToEdit ? 'Editar Productor' : 'Nuevo Productor'}
      subtitle={`Padrón Oficial de Palto Hass (${activeBranch.name})`}
      iconName={producerToEdit ? 'pencil' : 'user'}
      size="md"
      isDirty={isDirty}
      loading={isSubmitting}
      submitLabel={producerToEdit ? 'Guardar Cambios' : 'Registrar Productor'}
      onSubmit={handleSave}
    >
      <Form errors={[globalError]}>
        {/* Fila responsiva: DNI + Teléfono */}
        <FormRow>
          <NumberInput
            label="DNI (8 DÍGITOS)"
            placeholder="Ej: 45892310"
            maxLength={8}
            value={dni}
            onChangeText={(val) => setDni(formatDniInput(val))}
            onBlur={() => markTouched('dni')}
            editable={!producerToEdit}
            required
            error={dniError}
            helperText={producerToEdit ? 'Identificador único inmutable' : '8 dígitos RENIEC'}
          />
          <Input
            label="TELÉFONO"
            placeholder="Ej: 984112233"
            keyboardType="phone-pad"
            maxLength={12}
            mono
            value={phone}
            onChangeText={(val) => setPhone(formatPhoneInput(val))}
            onBlur={() => markTouched('phone')}
            required
            error={phoneError}
            helperText="Celular de contacto (9 dígitos)"
          />
        </FormRow>

        {/* Nombre Completo */}
        <Input
          label="NOMBRE COMPLETO DEL PRODUCTOR"
          placeholder="Nombres y apellidos completos"
          autoCapitalize="words"
          value={fullName}
          onChangeText={setFullName}
          onBlur={() => markTouched('fullName')}
          required
          error={fullNameError}
        />

        {/* Comunidad Agrícola */}
        <FormField label="COMUNIDAD AGRÍCOLA" required>
          <View style={styles.chipsRow}>
            {branchCommunities.map((c) => {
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
                        : colors.surfaceSubtle,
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

        {/* Sector / Paraje */}
        <Input
          label="SECTOR / PARAJE"
          placeholder="Ej: Chuspi Alto, Pampa, San Martín"
          value={sector}
          onChangeText={setSector}
          onBlur={() => markTouched('sector')}
          required
          error={sectorError}
        />

        {/* Credenciales */}
        <FormSection
          title="CLAVE DE ACCESO"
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
            label={producerToEdit ? 'NUEVA CLAVE (OPCIONAL)' : 'CONTRASEÑA *'}
            placeholder={
              producerToEdit ? 'Dejar vacío para mantener la actual' : 'Mínimo 8 caracteres'
            }
            value={password}
            onChangeText={setPassword}
            onBlur={() => markTouched('password')}
            required={!producerToEdit}
            error={passwordError}
          />
        </FormSection>

        {/* Estado de Acceso */}
        <SegmentedControl
          label="ESTADO DE ACCESO"
          value={status}
          onChange={setStatus}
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
