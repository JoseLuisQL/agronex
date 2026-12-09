// expo/src/components/CertificationEvaluationModule.tsx
// Modulo inteligente de evaluacion de requisitos para certificaciones agricolas.
// Catalogo versionado por institucion y producto, casillas de cumplimiento,
// evidencias documentales/fotograficas y calculo automatico de preparacion.
// No otorga certificaciones oficiales: solo muestra nivel de preparacion interno.

import React, { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import { useApp } from '../context/AppProvider';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../theme/ThemeProvider';
import { resolveMediaUrl } from '../utils/mediaUrl';
import { Radius, Spacing } from '../theme/tokens';
import { Icon } from '../theme/icons';
import {
  Badge,
  Button,
  CalendarDatePicker,
  Card,
  Input,
} from './ui';
import { CalligraphRNText as Text } from './ui';
import {
  CERTIFICATION_PRODUCT_OPTIONS,
  certificationAttachmentHasVerifiableFile,
  computeCertificationCompliance,
  getCertificationCatalog,
  type CertificationEvidenceAttachment,
  type CertificationEvidenceKind,
  type CertificationProduct,
  type CertificationRequirement,
  type CertificationRequirementStatus,
  type CertificationType,
  type ClientAction,
} from '../../../packages/contracts/src';

const CERT_TYPE_OPTIONS: Array<{ key: CertificationType; label: string }> = [
  { key: 'GLOBALGAP', label: 'GlobalG.A.P.' },
  { key: 'SENASA_BPA', label: 'SENASA BPA' },
  { key: 'ORGANICO', label: 'Organico' },
  { key: 'FAIRTRADE', label: 'Fairtrade' },
  { key: 'OTRO', label: 'Otro' },
];

const STATUS_META: Record<CertificationRequirementStatus, { label: string; variant: 'success' | 'warning' | 'danger' | 'neutral' | 'info' }> = {
  PENDIENTE: { label: 'Pendiente', variant: 'neutral' },
  EN_PROCESO: { label: 'En proceso', variant: 'info' },
  CUMPLIDO: { label: 'Cumplido', variant: 'success' },
  NO_APLICA: { label: 'No aplica', variant: 'neutral' },
};

const EVIDENCE_KIND_OPTIONS: Array<{ key: CertificationEvidenceKind; label: string }> = [
  { key: 'DOCUMENTO', label: 'Documento' },
  { key: 'FOTO', label: 'Foto' },
  { key: 'REGISTRO', label: 'Registro' },
  { key: 'ENLACE', label: 'Enlace' },
  { key: 'OTRO', label: 'Otro' },
];

const ALLOWED_EVIDENCE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'application/pdf',
  'text/plain',
]);

function inferEvidenceMimeType(mimeType: string | undefined, fileName: string | undefined): string | null {
  const normalized = (mimeType || '').split(';')[0].trim().toLowerCase();
  if (ALLOWED_EVIDENCE_MIME_TYPES.has(normalized)) {
    return normalized === 'image/jpg' || normalized === 'image/pjpeg' ? 'image/jpeg' : normalized;
  }
  const extension = fileName?.split('.').pop()?.toLowerCase();
  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg';
  if (extension === 'png') return 'image/png';
  if (extension === 'pdf') return 'application/pdf';
  if (extension === 'txt') return 'text/plain';
  return null;
}

function evidenceFileExtension(mimeType: string): string {
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType === 'text/plain') return 'txt';
  return 'jpg';
}

async function persistNativeEvidenceCopy(localUri: string, mimeType: string): Promise<string> {
  if (Platform.OS === 'web' || !FileSystem.documentDirectory) return localUri;
  const directory = `${FileSystem.documentDirectory}certification-evidence/`;
  await FileSystem.makeDirectoryAsync(directory, { intermediates: true }).catch(() => {});
  const destination = `${directory}${crypto.randomUUID()}.${evidenceFileExtension(mimeType)}`;
  await FileSystem.copyAsync({ from: localUri, to: destination });
  return destination;
}

function createVirtualRequirement(
  producerId: string,
  catalog: NonNullable<ReturnType<typeof getCertificationCatalog>>,
  item: NonNullable<ReturnType<typeof getCertificationCatalog>>['items'][number],
  selectedProduct: CertificationProduct
): CertificationRequirement {
  return {
    id: `catalog-${item.itemId}`,
    producerId,
    certificationType: catalog.certificationType,
    certificationProduct: selectedProduct,
    institution: catalog.institution,
    catalogItemId: item.itemId,
    catalogVersion: catalog.version,
    requirementCode: item.code,
    requirement: item.requirement,
    isMandatory: item.mandatory,
    evidenceRequired: item.evidenceRequired,
    evidenceAttachments: [],
    status: 'PENDIENTE',
    createdAt: new Date().toISOString(),
  };
}

function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim()) || value.trim().startsWith('/');
}

export default function CertificationEvaluationModule() {
  const { snapshot, dispatch } = useApp();
  const { colors } = useTheme();
  const toast = useToast();

  const producers = useMemo(() => snapshot?.producers || [], [snapshot?.producers]);
  const allRequirements = useMemo(
    () => snapshot?.certificationRequirements || [],
    [snapshot?.certificationRequirements]
  );

  const [producerId, setProducerId] = useState('');
  const [producerSearch, setProducerSearch] = useState('');
  const [certificationType, setCertificationType] = useState<CertificationType>('SENASA_BPA');
  const [product, setProduct] = useState<CertificationProduct>('PALTA_HASS');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customRequirement, setCustomRequirement] = useState('');
  const [customDueDate, setCustomDueDate] = useState('');
  const [expandedEvidenceFor, setExpandedEvidenceFor] = useState<string | null>(null);
  const [evidenceKind, setEvidenceKind] = useState<CertificationEvidenceKind>('DOCUMENTO');
  const [evidenceTitle, setEvidenceTitle] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [evidenceNotes, setEvidenceNotes] = useState('');
  const [evidenceLocalUri, setEvidenceLocalUri] = useState<string | undefined>(undefined);
  const [evidenceMimeType, setEvidenceMimeType] = useState<string | undefined>(undefined);
  const [evidenceSizeBytes, setEvidenceSizeBytes] = useState<number | undefined>(undefined);

  const effectiveProducerId = producerId || producers[0]?.id || '';
  const catalog = useMemo(
    () => getCertificationCatalog(certificationType, product),
    [certificationType, product]
  );

  const scopedRequirements = useMemo(() => {
    return allRequirements.filter((req) => {
      if (req.producerId !== effectiveProducerId) return false;
      if (req.certificationType !== certificationType) return false;
      return (req.certificationProduct || 'PALTA_HASS') === product;
    });
  }, [allRequirements, effectiveProducerId, certificationType, product]);

  const requirementsByCatalogItem = useMemo(() => {
    const map = new Map<string, CertificationRequirement>();
    for (const req of scopedRequirements) {
      if (req.catalogItemId) {
        map.set(req.catalogItemId, req);
      }
    }
    return map;
  }, [scopedRequirements]);

  const mergedCatalogRequirements = useMemo(() => {
    if (!catalog || !effectiveProducerId) return [];
    return catalog.items.map(
      (item) =>
        requirementsByCatalogItem.get(item.itemId) ||
        createVirtualRequirement(effectiveProducerId, catalog, item, product)
    );
  }, [catalog, effectiveProducerId, product, requirementsByCatalogItem]);

  const manualRequirements = useMemo(() => {
    return scopedRequirements.filter((req) => !req.catalogItemId);
  }, [scopedRequirements]);

  const evaluationRequirements = useMemo(
    () => [...mergedCatalogRequirements, ...manualRequirements],
    [mergedCatalogRequirements, manualRequirements]
  );

  const compliance = useMemo(
    () => computeCertificationCompliance(evaluationRequirements),
    [evaluationRequirements]
  );

  const missingRequirements = useMemo(() => {
    const missingIds = new Set(compliance.missingRequirementIds);
    return evaluationRequirements.filter((req) => missingIds.has(req.id));
  }, [compliance.missingRequirementIds, evaluationRequirements]);

  const outdatedCatalogRequirements = useMemo(() => {
    if (!catalog) return [];
    return mergedCatalogRequirements.filter(
      (req) =>
        !req.id.startsWith('catalog-') &&
        req.catalogItemId &&
        req.catalogVersion &&
        req.catalogVersion !== catalog.version
    );
  }, [catalog, mergedCatalogRequirements]);

  const producerName = producers.find((p) => p.id === effectiveProducerId)?.fullName || 'Productor';
  const filteredProducers = useMemo(() => {
    const query = producerSearch.trim().toLowerCase();
    if (!query) return producers;
    return producers.filter((producer) =>
      producer.fullName.toLowerCase().includes(query) || producer.dni.includes(query)
    );
  }, [producers, producerSearch]);

  const resetEvidenceDraft = () => {
    setEvidenceKind('DOCUMENTO');
    setEvidenceTitle('');
    setEvidenceUrl('');
    setEvidenceNotes('');
    setEvidenceLocalUri(undefined);
    setEvidenceMimeType(undefined);
    setEvidenceSizeBytes(undefined);
  };

  const buildCatalogPayload = (req: CertificationRequirement, status?: CertificationRequirementStatus) => ({
    producerId: req.producerId,
    certificationType: req.certificationType,
    certificationProduct: req.certificationProduct || product,
    institution: req.institution || catalog?.institution,
    catalogItemId: req.catalogItemId,
    catalogVersion: req.catalogVersion || catalog?.version,
    requirementCode: req.requirementCode,
    requirement: req.requirement,
    isMandatory: req.isMandatory ?? true,
    evidenceRequired: req.evidenceRequired ?? false,
    status,
  });

  const handleToggleRequirement = (req: CertificationRequirement) => {
    const nextStatus: CertificationRequirementStatus = req.status === 'CUMPLIDO' ? 'PENDIENTE' : 'CUMPLIDO';
    const isVirtual = req.id.startsWith('catalog-');

    if (isVirtual) {
      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'CERT_REQUIREMENT_CREATE',
        payload: buildCatalogPayload(req, nextStatus),
      };
      dispatch(action);
      toast.success(
        nextStatus === 'CUMPLIDO' ? 'Requisito cumplido' : 'Requisito pendiente',
        `${req.requirementCode || 'Requisito'} actualizado en la evaluacion.`
      );
      return;
    }

    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'CERT_REQUIREMENT_UPDATE',
      payload: { id: req.id, changes: { status: nextStatus } },
    };
    dispatch(action);
    toast.success(
      nextStatus === 'CUMPLIDO' ? 'Requisito cumplido' : 'Requisito pendiente',
      `${req.requirementCode || 'Requisito'} actualizado en la evaluacion.`
    );
  };

  const handleSetRequirementStatus = (req: CertificationRequirement, status: CertificationRequirementStatus) => {
    if (req.id.startsWith('catalog-')) {
      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'CERT_REQUIREMENT_CREATE',
        payload: buildCatalogPayload(req, status),
      };
      dispatch(action);
      return;
    }
    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'CERT_REQUIREMENT_UPDATE',
      payload: { id: req.id, changes: { status } },
    };
    dispatch(action);
  };

  const handleInitializeCatalog = async () => {
    if (!catalog || !effectiveProducerId) {
      toast.warning('Seleccion incompleta', 'Seleccione productor, certificacion y producto.');
      return;
    }
    const missing = mergedCatalogRequirements.filter((req) => req.id.startsWith('catalog-'));
    if (missing.length === 0) {
      toast.info('Catalogo ya registrado', 'Todos los requisitos ya forman parte del plan del productor.');
      return;
    }
    for (const req of missing) {
      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'CERT_REQUIREMENT_CREATE',
        payload: buildCatalogPayload(req, 'PENDIENTE'),
      };
      await dispatch(action);
    }
    toast.success(
      'Catalogo registrado',
      `${missing.length} requisitos quedaron pendientes para ${producerName}.`
    );
  };

  const handleApplyNormativeUpdate = async () => {
    if (!catalog || outdatedCatalogRequirements.length === 0) return;
    for (const req of outdatedCatalogRequirements) {
      const item = catalog.items.find((catalogItem) => catalogItem.itemId === req.catalogItemId);
      if (!item) continue;
      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'CERT_REQUIREMENT_UPDATE',
        payload: {
          id: req.id,
          changes: {
            institution: catalog.institution,
            catalogVersion: catalog.version,
            requirementCode: item.code,
            requirement: item.requirement,
            isMandatory: item.mandatory,
            evidenceRequired: item.evidenceRequired,
          },
        },
      };
      await dispatch(action);
    }
    toast.success(
      'Catalogo actualizado',
      'Se conservo el estado y las evidencias; solo se actualizo la metadata normativa.'
    );
  };

  const handleCreateCustomRequirement = () => {
    if (!effectiveProducerId) {
      toast.warning('Productor requerido', 'Seleccione el productor para el requisito.');
      return;
    }
    if (customRequirement.trim().length < 3) {
      toast.warning('Requisito invalido', 'Describa el requisito de certificacion.');
      return;
    }
    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'CERT_REQUIREMENT_CREATE',
      payload: {
        producerId: effectiveProducerId,
        certificationType,
        certificationProduct: product,
        institution: catalog?.institution,
        requirement: customRequirement.trim(),
        isMandatory: true,
        evidenceRequired: true,
        dueDate: customDueDate || undefined,
      },
    };
    dispatch(action);
    toast.success('Requisito personalizado registrado', 'Se agrego a la evaluacion interna.');
    setCustomRequirement('');
    setCustomDueDate('');
    setShowCustomForm(false);
  };

  const handleDeleteRequirement = (req: CertificationRequirement) => {
    if (req.id.startsWith('catalog-')) return;
    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'CERT_REQUIREMENT_DELETE',
      payload: { id: req.id },
    };
    dispatch(action);
    toast.success('Requisito eliminado', 'El requisito fue retirado de la evaluacion.');
  };

  const openWebEvidencePicker = () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,application/pdf,text/plain';
    input.onchange = async (event: Event) => {
      const target = event.target as HTMLInputElement;
      const file = target.files?.[0];
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) {
        toast.warning('Archivo grande', 'Use archivos de hasta 2 MB para sincronizacion offline.');
        return;
      }
      const inferredMimeType = inferEvidenceMimeType(file.type, file.name);
      if (!inferredMimeType) {
        toast.warning('Formato no permitido', 'Use archivos JPG, PNG, PDF o TXT como evidencia.');
        return;
      }
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      });
      if (!dataUrl) {
        toast.error('Archivo no leido', 'No se pudo preparar el archivo seleccionado.');
        return;
      }
      if (inferredMimeType.startsWith('image/')) {
        setEvidenceKind('FOTO');
      } else if (inferredMimeType === 'text/plain') {
        setEvidenceKind((current) => (current === 'FOTO' ? 'REGISTRO' : current));
      }
      setEvidenceTitle((current) => current || file.name);
      setEvidenceLocalUri(dataUrl);
      setEvidenceMimeType(inferredMimeType);
      setEvidenceSizeBytes(file.size);
      toast.success('Archivo preparado', 'Se adjuntara y sincronizara cuando haya conexion.');
    };
    input.click();
  };

  const openNativeEvidencePicker = async () => {
    if (evidenceKind === 'FOTO') {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        toast.warning('Permiso requerido', 'Necesitamos acceso a la galeria para adjuntar evidencia fotografica.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.8,
        allowsEditing: false,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      if (asset.fileSize && asset.fileSize > 2 * 1024 * 1024) {
        toast.warning('Archivo grande', 'Use fotos de hasta 2 MB para sincronizacion offline.');
        return;
      }
      const inferredMimeType = inferEvidenceMimeType(asset.mimeType, asset.fileName || undefined) || 'image/jpeg';
      let durableUri = asset.uri;
      try {
        durableUri = await persistNativeEvidenceCopy(asset.uri, inferredMimeType);
      } catch {
        toast.error('Copia local no asegurada', 'No se pudo guardar la foto para sincronizacion offline. Intente seleccionarla nuevamente.');
        return;
      }
      setEvidenceTitle((current) => current || asset.fileName || 'Evidencia fotografica');
      setEvidenceLocalUri(durableUri);
      setEvidenceMimeType(inferredMimeType);
      setEvidenceSizeBytes(asset.fileSize);
      toast.success('Foto preparada', 'Se adjuntara y sincronizara cuando haya conexion.');
      return;
    }

    const result = await DocumentPicker.getDocumentAsync({
      type: ['image/jpeg', 'image/png', 'application/pdf', 'text/plain'],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    if (asset.size && asset.size > 2 * 1024 * 1024) {
      toast.warning('Archivo grande', 'Use archivos de hasta 2 MB para sincronizacion offline.');
      return;
    }
    const inferredMimeType = inferEvidenceMimeType(asset.mimeType, asset.name);
    if (!inferredMimeType) {
      toast.warning('Formato no permitido', 'Use archivos JPG, PNG, PDF o TXT como evidencia.');
      return;
    }
    if (inferredMimeType.startsWith('image/')) {
      setEvidenceKind('FOTO');
    }
    let durableUri = asset.uri;
    try {
      durableUri = await persistNativeEvidenceCopy(asset.uri, inferredMimeType);
    } catch {
      toast.error('Copia local no asegurada', 'No se pudo guardar el documento para sincronizacion offline. Intente seleccionarlo nuevamente.');
      return;
    }
    setEvidenceTitle((current) => current || asset.name || 'Documento de evidencia');
    setEvidenceLocalUri(durableUri);
    setEvidenceMimeType(inferredMimeType);
    setEvidenceSizeBytes(asset.size);
    toast.success('Archivo preparado', 'Se adjuntara y sincronizara cuando haya conexion.');
  };

  const handlePickEvidenceFile = () => {
    if (Platform.OS === 'web') {
      openWebEvidencePicker();
      return;
    }
    void openNativeEvidencePicker();
  };

  const handleAddEvidence = (req: CertificationRequirement) => {
    const title = evidenceTitle.trim();
    if (title.length < 2) {
      toast.warning('Evidencia incompleta', 'Ingrese el nombre o referencia de la evidencia.');
      return;
    }
    const cleanUrl = evidenceUrl.trim();
    if (cleanUrl && !isHttpUrl(cleanUrl)) {
      toast.warning('Enlace invalido', 'Use un enlace HTTP valido o una ruta interna del sistema.');
      return;
    }
    if (!evidenceLocalUri && !cleanUrl) {
      toast.warning(
        'Evidencia sin respaldo',
        'Seleccione un archivo o registre un enlace verificable antes de adjuntar la evidencia.'
      );
      return;
    }
    const attachment: CertificationEvidenceAttachment = {
      id: crypto.randomUUID(),
      kind: evidenceKind,
      fileName: title,
      mimeType: evidenceMimeType,
      sizeBytes: evidenceSizeBytes,
      localUri: evidenceLocalUri,
      remoteUrl: cleanUrl || undefined,
      uploadStatus: evidenceLocalUri ? 'PENDING' : cleanUrl ? 'UPLOADED' : undefined,
      notes: evidenceNotes.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    if (req.id.startsWith('catalog-')) {
      const action: ClientAction = {
        id: crypto.randomUUID(),
        type: 'CERT_REQUIREMENT_CREATE',
        payload: {
          ...buildCatalogPayload(req, req.status),
          evidenceAttachments: [attachment],
        },
      };
      dispatch(action);
      toast.success('Evidencia adjunta', 'El requisito se registro en el plan con su evidencia.');
      resetEvidenceDraft();
      return;
    }

    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'CERT_REQUIREMENT_UPDATE',
      payload: {
        id: req.id,
        changes: {
          evidenceAttachments: [...(req.evidenceAttachments || []), attachment],
        },
      },
    };
    dispatch(action);
    toast.success('Evidencia adjunta', 'La evidencia quedo registrada en la evaluacion.');
    resetEvidenceDraft();
  };

  const handleOpenEvidence = (attachment: CertificationEvidenceAttachment) => {
    const targetUrl = resolveMediaUrl(attachment.remoteUrl || attachment.localUri);
    if (!targetUrl) {
      toast.info('Evidencia sin archivo', 'Esta evidencia es una referencia documental sin enlace descargable.');
      return;
    }
    void Linking.openURL(targetUrl).catch(() => {
      toast.error('No se pudo abrir', 'El archivo o enlace de evidencia no esta disponible.');
    });
  };

  const handleRemoveEvidence = (req: CertificationRequirement, attachmentId: string) => {
    if (req.id.startsWith('catalog-')) return;
    const action: ClientAction = {
      id: crypto.randomUUID(),
      type: 'CERT_REQUIREMENT_UPDATE',
      payload: {
        id: req.id,
        changes: {
          evidenceAttachments: (req.evidenceAttachments || []).filter((item) => item.id !== attachmentId),
        },
      },
    };
    dispatch(action);
    toast.success('Evidencia retirada', 'La evidencia fue eliminada del requisito.');
  };

  const renderSelectorChips = <T extends string>(
    options: Array<{ key?: T; value?: T; label: string }>,
    selected: T,
    onSelect: (value: T) => void,
    accessibilityPrefix: string
  ) => (
    <View style={styles.chipsRow}>
      {options.map((option) => {
        const value = (option.key || option.value) as T;
        const isSelected = selected === value;
        return (
          <Pressable
            key={value}
            onPress={() => onSelect(value)}
            style={[
              styles.chip,
              {
                backgroundColor: isSelected ? colors.primarySoft : colors.surface,
                borderColor: isSelected ? colors.primary : colors.border,
              },
            ]}
            accessibilityRole="radio"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`${accessibilityPrefix} ${option.label}`}
          >
            <Text style={[styles.chipText, { color: isSelected ? colors.primary : colors.text }]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  const renderRequirementRow = (req: CertificationRequirement) => {
    const meta = STATUS_META[req.status];
    const checked = req.status === 'CUMPLIDO';
    const isVirtual = req.id.startsWith('catalog-');
    const evidenceCount = req.evidenceAttachments?.length || 0;
    const evidenceMissing =
      req.evidenceRequired === true &&
      checked &&
      !(req.evidenceAttachments || []).some(certificationAttachmentHasVerifiableFile);
    const isExpanded = expandedEvidenceFor === req.id;

    return (
      <View key={req.id} style={[styles.requirementCard, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        <View style={styles.requirementMainRow}>
          <Pressable
            onPress={() => handleToggleRequirement(req)}
            style={[
              styles.checkbox,
              {
                backgroundColor: checked ? colors.primary : colors.surface,
                borderColor: checked ? colors.primary : colors.borderStrong,
              },
            ]}
            accessibilityRole="checkbox"
            accessibilityState={{ checked }}
            hitSlop={8}
            accessibilityLabel={`${checked ? 'Desmarcar' : 'Marcar'} requisito ${req.requirement}`}
          >
            {checked ? <Icon name="check" size={15} color={colors.onPrimary} /> : null}
          </Pressable>

          <View style={styles.requirementTextCol}>
            <View style={styles.requirementBadgeRow}>
              {req.requirementCode ? <Badge variant="info" size="sm" label={req.requirementCode} /> : null}
              <Badge variant={meta.variant} size="sm" label={meta.label} />
              {req.isMandatory !== false ? <Badge variant="warning" size="sm" label="Obligatorio" /> : null}
              {req.evidenceRequired ? <Badge variant="neutral" size="sm" label="Requiere evidencia" /> : null}
            </View>
            <Text style={[styles.requirementTitle, { color: colors.text }]}>
              {req.requirement}
            </Text>
            <Text style={[styles.requirementMeta, { color: colors.textSecondary }]}>
              {req.institution || catalog?.institution || 'Institucion certificadora'}
              {req.catalogVersion ? ` - Catalogo ${req.catalogVersion}` : ''}
              {req.dueDate ? ` - Limite ${req.dueDate}` : ''}
            </Text>
            {evidenceMissing ? (
              <View style={[styles.inlineWarning, { backgroundColor: colors.warningSoft, borderColor: colors.warningBorder }]}>
                <Icon name="alert" size={13} color={colors.warning} />
                <Text style={[styles.inlineWarningText, { color: colors.text }]}>
                  Marcado como cumplido, pero falta adjuntar evidencia para evaluacion oficial.
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.requirementActionsRow}>
          {(['PENDIENTE', 'EN_PROCESO', 'NO_APLICA'] as CertificationRequirementStatus[]).map((status) => {
            const selected = req.status === status;
            return (
              <Pressable
                key={status}
                onPress={() => handleSetRequirementStatus(req, status)}
                style={[
                  styles.smallStateChip,
                  {
                    backgroundColor: selected ? colors.primarySoft : colors.surfaceSubtle,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Marcar como ${STATUS_META[status].label}`}
              >
                <Text style={[styles.smallStateChipText, { color: selected ? colors.primary : colors.textSecondary }]}>
                  {STATUS_META[status].label}
                </Text>
              </Pressable>
            );
          })}

          <Button
            title={`Evidencias${evidenceCount > 0 ? ` (${evidenceCount})` : ''}`}
            variant="ghost"
            size="sm"
            icon={<Icon name="file" size={13} color={colors.primary} />}
            onPress={() => {
              setExpandedEvidenceFor(isExpanded ? null : req.id);
              resetEvidenceDraft();
            }}
          />

          {!isVirtual && !req.catalogItemId ? (
            <Button
              title="Eliminar"
              variant="ghost"
              size="sm"
              icon={<Icon name="trash" size={13} color={colors.danger} />}
              onPress={() => handleDeleteRequirement(req)}
            />
          ) : null}
        </View>

        {isExpanded ? (
          <View style={[styles.evidencePanel, { borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}>
            <Text style={[styles.evidencePanelTitle, { color: colors.text }]}>Evidencias registradas</Text>
            {(req.evidenceAttachments || []).length === 0 ? (
              <Text style={[styles.emptyEvidenceText, { color: colors.textMuted }]}>
                No hay evidencias adjuntas. Agregue documentos, fotos, registros o enlaces verificables.
              </Text>
            ) : (
              (req.evidenceAttachments || []).map((attachment) => (
                <View key={attachment.id} style={[styles.evidenceRow, { borderColor: colors.border, backgroundColor: colors.surface }]}>
                  <View style={styles.evidenceIconWrap}>
                    <Icon
                      name={attachment.kind === 'FOTO' ? 'camera' : attachment.kind === 'ENLACE' ? 'external-link' : 'file'}
                      size={15}
                      color={colors.primary}
                    />
                  </View>
                  <View style={styles.evidenceTextCol}>
                    <Text style={[styles.evidenceName, { color: colors.text }]} numberOfLines={1}>
                      {attachment.fileName}
                    </Text>
                    <Text style={[styles.evidenceMeta, { color: colors.textSecondary }]} numberOfLines={2}>
                      {attachment.kind}
                      {attachment.uploadStatus === 'PENDING' ? ' - pendiente de subida' : ''}
                      {attachment.uploadStatus === 'UPLOADED' ? ' - disponible' : ''}
                      {attachment.notes ? ` - ${attachment.notes}` : ''}
                    </Text>
                  </View>
                  {attachment.remoteUrl || attachment.localUri ? (
                    <Pressable
                      onPress={() => handleOpenEvidence(attachment)}
                      style={styles.evidenceDeleteBtn}
                      accessibilityRole="button"
                      accessibilityLabel={`Abrir evidencia ${attachment.fileName}`}
                    >
                      <Icon name="eye" size={13} color={colors.primary} />
                    </Pressable>
                  ) : null}
                  <Pressable
                    onPress={() => handleRemoveEvidence(req, attachment.id)}
                    style={styles.evidenceDeleteBtn}
                    accessibilityRole="button"
                    accessibilityLabel={`Eliminar evidencia ${attachment.fileName}`}
                  >
                    <Icon name="trash" size={13} color={colors.danger} />
                  </Pressable>
                </View>
              ))
            )}

            <Text style={[styles.evidencePanelTitle, { color: colors.text }]}>Agregar evidencia</Text>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Tipo de evidencia:</Text>
            {renderSelectorChips(
              EVIDENCE_KIND_OPTIONS.map((item) => ({ key: item.key, label: item.label })),
              evidenceKind,
              (value) => setEvidenceKind(value),
              'Tipo de evidencia'
            )}

            <Input
              label="Nombre o referencia"
              value={evidenceTitle}
              onChangeText={setEvidenceTitle}
              placeholder="Ejemplo: registro de aplicaciones abril 2026"
              maxLength={240}
              required
            />
            <Input
              label="Enlace documental opcional"
              value={evidenceUrl}
              onChangeText={setEvidenceUrl}
              placeholder="https:// o ruta interna"
              maxLength={2048}
              helperText="Puede usar un enlace institucional o una ruta de archivo ya almacenada."
            />
            <Input
              label="Notas de verificacion"
              value={evidenceNotes}
              onChangeText={setEvidenceNotes}
              placeholder="Ejemplo: verificado por responsable tecnico"
              maxLength={500}
              multiline
            />

            <View style={styles.evidenceFileRow}>
              <Button
                title={evidenceLocalUri ? 'Archivo seleccionado' : evidenceKind === 'FOTO' ? 'Seleccionar foto' : 'Seleccionar archivo'}
                variant="secondary"
                size="sm"
                icon={<Icon name={evidenceKind === 'FOTO' ? 'camera' : 'upload'} size={13} color={colors.primary} />}
                onPress={handlePickEvidenceFile}
              />
              {evidenceLocalUri ? (
                <Button title="Quitar archivo" variant="ghost" size="sm" onPress={() => setEvidenceLocalUri(undefined)} />
              ) : null}
            </View>

            <View style={styles.evidenceSubmitRow}>
              <Button
                title="Adjuntar evidencia"
                variant="primary"
                size="sm"
                iconName="check"
                onPress={() => handleAddEvidence(req)}
              />
            </View>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <Card style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.sectionTitleRow}>
          <Icon name="shield-check" size={16} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Evaluacion Inteligente de Certificaciones
          </Text>
        </View>
        <Button
          title="Personalizado"
          variant="secondary"
          size="sm"
          icon={<Icon name="add" size={13} color={colors.primary} />}
          onPress={() => setShowCustomForm((value) => !value)}
        />
      </View>

      <Text style={[styles.introText, { color: colors.textSecondary }]}>
        Seleccione institucion y producto. El sistema muestra automaticamente un catalogo resumido y versionado para autoevaluacion interna. Verifique siempre el documento oficial completo; esta pantalla no otorga certificacion oficial.
      </Text>

      {producers.length > 1 ? (
        <>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Productor evaluado:</Text>
          {producers.length > 4 ? (
            <Input
              label="Buscar productor"
              value={producerSearch}
              onChangeText={setProducerSearch}
              placeholder="Nombre o DNI"
              maxLength={80}
            />
          ) : null}
          {filteredProducers.length === 0 ? (
            <Text style={[styles.emptyEvidenceText, { color: colors.textMuted }]}>
              No hay productores que coincidan con la busqueda.
            </Text>
          ) : (
            renderSelectorChips(
              filteredProducers.map((producer) => ({ key: producer.id, label: producer.fullName })),
              effectiveProducerId,
              setProducerId,
              'Productor'
            )
          )}
        </>
      ) : null}

      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Institucion o certificacion:</Text>
      {renderSelectorChips(
        CERT_TYPE_OPTIONS.map((item: { key: CertificationType; label: string }) => ({ key: item.key, label: item.label })),
        certificationType,
        setCertificationType,
        'Certificacion'
      )}

      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Producto a certificar:</Text>
      {renderSelectorChips(
        CERTIFICATION_PRODUCT_OPTIONS.map((item) => ({ key: item.value, label: item.label })),
        product,
        setProduct,
        'Producto'
      )}

      {catalog ? (
        <View style={[styles.catalogInfoBox, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }]}>
          <View style={styles.catalogInfoTextCol}>
            <Text style={[styles.catalogInfoTitle, { color: colors.text }]}>
              {catalog.institution} - {CERTIFICATION_PRODUCT_OPTIONS.find((item) => item.value === product)?.label}
            </Text>
            <Text style={[styles.catalogInfoMeta, { color: colors.textSecondary }]}>
              Version {catalog.version} vigente desde {catalog.effectiveFrom}. Ultima revision {catalog.lastReviewedAt}. Fuente: {catalog.sourceName}.
              {catalog.product !== product ? ' Catalogo base de palta Hass aplicado como referencia porque no existe uno especifico para este producto.' : ''}
            </Text>
          </View>
          <Button
            title="Registrar checklist"
            variant="secondary"
            size="sm"
            icon={<Icon name="clipboard-check" size={13} color={colors.primary} />}
            onPress={() => void handleInitializeCatalog()}
          />
        </View>
      ) : (
        <View style={[styles.catalogInfoBox, { backgroundColor: colors.warningSoft, borderColor: colors.warningBorder }]}>
          <View style={styles.catalogInfoTextCol}>
            <Text style={[styles.catalogInfoTitle, { color: colors.text }]}>Catalogo personalizado</Text>
            <Text style={[styles.catalogInfoMeta, { color: colors.textSecondary }]}>
              No existe catalogo versionado para esta combinacion. Puede registrar requisitos personalizados basados en la norma oficial de la institucion.
            </Text>
          </View>
        </View>
      )}

      {catalog && outdatedCatalogRequirements.length > 0 ? (
        <View style={[styles.normativeUpdateBox, { backgroundColor: colors.warningSoft, borderColor: colors.warningBorder }]}>
          <View style={styles.normativeUpdateTextCol}>
            <Text style={[styles.catalogInfoTitle, { color: colors.text }]}>
              Actualizacion normativa disponible
            </Text>
            <Text style={[styles.catalogInfoMeta, { color: colors.textSecondary }]}>
              {outdatedCatalogRequirements.length} requisitos registrados usan una version anterior del catalogo. Puede actualizar la metadata a la version {catalog.version} sin perder estados ni evidencias.
            </Text>
          </View>
          <Button
            title="Actualizar catalogo"
            variant="secondary"
            size="sm"
            icon={<Icon name="refresh" size={13} color={colors.primary} />}
            onPress={() => void handleApplyNormativeUpdate()}
          />
        </View>
      ) : null}

      <View style={[styles.progressPanel, { borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}>
        <View style={styles.progressHeaderRow}>
          <View>
            <Text style={[styles.progressTitle, { color: colors.text }]}>Nivel de cumplimiento interno</Text>
            <Text style={[styles.progressSubtitle, { color: colors.textSecondary }]}>
              {compliance.completedRequirements} de {compliance.applicableRequirements} requisitos aplicables cumplidos
            </Text>
          </View>
          <Text style={[styles.progressPercent, { color: compliance.isReadyForOfficialEvaluation ? colors.primary : colors.harvest }]}>
            {compliance.compliancePercent}%
          </Text>
        </View>
        <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: compliance.isReadyForOfficialEvaluation ? colors.primary : colors.harvest,
                width: `${compliance.compliancePercent}%`,
              },
            ]}
          />
        </View>
        <View style={styles.readinessRow}>
          <Icon
            name={compliance.isReadyForOfficialEvaluation ? 'check-circle' : 'info'}
            size={15}
            color={compliance.isReadyForOfficialEvaluation ? colors.primary : colors.warning}
          />
          <Text style={[styles.readinessText, { color: colors.textSecondary }]}>
            {compliance.isReadyForOfficialEvaluation
              ? 'Producto preparado para solicitar evaluacion oficial. Esta pantalla no emite la certificacion.'
              : `Pendientes: ${compliance.pendingRequirements + compliance.inProcessRequirements}. Evidencias faltantes: ${compliance.evidencePendingRequirements}. Complete requisitos antes de solicitar evaluacion oficial.`}
          </Text>
        </View>
        {missingRequirements.length > 0 ? (
          <View style={[styles.missingRequirementsBox, { borderColor: colors.warningBorder, backgroundColor: colors.surface }]}>
            <Text style={[styles.missingRequirementsTitle, { color: colors.text }]}>Faltan por cumplir:</Text>
            {missingRequirements.slice(0, 5).map((req) => (
              <Text key={req.id} style={[styles.missingRequirementLine, { color: colors.textSecondary }]}>
                {`${req.requirementCode || 'REQ'}: ${req.requirement}`}
              </Text>
            ))}
            {missingRequirements.length > 5 ? (
              <Text style={[styles.missingRequirementLine, { color: colors.textMuted }]}>
                {`y ${missingRequirements.length - 5} requisitos adicionales`}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>

      {showCustomForm ? (
        <View style={[styles.customForm, { borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}>
          <Text style={[styles.evidencePanelTitle, { color: colors.text }]}>Requisito personalizado</Text>
          <Input
            label="Requisito"
            value={customRequirement}
            onChangeText={setCustomRequirement}
            placeholder="Ejemplo: acta de capacitacion en inocuidad"
            maxLength={300}
            required
            multiline
          />
          <CalendarDatePicker
            label="Fecha limite opcional"
            value={customDueDate}
            onChange={setCustomDueDate}
            allowClear
            helperText="Seleccione una fecha desde el calendario o deje vacio."
          />
          <View style={styles.evidenceSubmitRow}>
            <Button title="Guardar requisito" variant="primary" size="sm" iconName="check" onPress={handleCreateCustomRequirement} />
            <Button title="Cerrar" variant="ghost" size="sm" onPress={() => setShowCustomForm(false)} />
          </View>
        </View>
      ) : null}

      <View style={styles.requirementsList}>
        {evaluationRequirements.length === 0 ? (
          <Text style={[styles.emptyEvidenceText, { color: colors.textMuted }]}>
            Sin requisitos para esta seleccion. Registre un requisito personalizado.
          </Text>
        ) : (
          evaluationRequirements.map(renderRequirementRow)
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  sectionCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    flex: 1,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  introText: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: Spacing.md,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 7,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  catalogInfoBox: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  catalogInfoTextCol: {
    flex: 1,
  },
  normativeUpdateBox: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: -Spacing.xs,
    marginBottom: Spacing.md,
  },
  normativeUpdateTextCol: {
    flex: 1,
  },
  catalogInfoTitle: {
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 2,
  },
  catalogInfoMeta: {
    fontSize: 10,
    lineHeight: 14,
  },
  progressPanel: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  progressHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  progressTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  progressSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  progressPercent: {
    fontSize: 28,
    fontWeight: '900',
  },
  progressTrack: {
    height: 8,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radius.full,
  },
  readinessRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.xs,
    marginTop: Spacing.sm,
  },
  readinessText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
  },
  missingRequirementsBox: {
    marginTop: Spacing.sm,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    gap: 3,
  },
  missingRequirementsTitle: {
    fontSize: 11,
    fontWeight: '800',
  },
  missingRequirementLine: {
    fontSize: 11,
    lineHeight: 15,
  },
  requirementsList: {
    gap: Spacing.sm,
  },
  requirementCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
  },
  requirementMainRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  checkbox: {
    width: 28,
    height: 28,
    minWidth: 28,
    borderRadius: Radius.sm,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  requirementTextCol: {
    flex: 1,
  },
  requirementBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 4,
  },
  requirementTitle: {
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  requirementMeta: {
    fontSize: 10,
    lineHeight: 14,
    marginTop: 3,
  },
  inlineWarning: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    padding: Spacing.xs,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 4,
    marginTop: Spacing.xs,
  },
  inlineWarningText: {
    flex: 1,
    fontSize: 10,
    lineHeight: 14,
  },
  requirementActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.sm,
  },
  smallStateChip: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallStateChipText: {
    fontSize: 10,
    fontWeight: '700',
  },
  evidencePanel: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    marginTop: Spacing.sm,
    gap: Spacing.xs,
  },
  evidencePanelTitle: {
    fontSize: 12,
    fontWeight: '800',
    marginTop: Spacing.xs,
  },
  emptyEvidenceText: {
    fontSize: 11,
    lineHeight: 16,
    marginVertical: Spacing.xs,
  },
  evidenceRow: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    padding: Spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  evidenceIconWrap: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  evidenceTextCol: {
    flex: 1,
  },
  evidenceName: {
    fontSize: 11,
    fontWeight: '700',
  },
  evidenceMeta: {
    fontSize: 9,
    lineHeight: 13,
    marginTop: 1,
  },
  evidenceDeleteBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  evidenceFileRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  evidenceSubmitRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  customForm: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
    gap: Spacing.xs,
  },
});
