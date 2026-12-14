export const SYSTEM_PICTOGRAMS = {
  arbol_palto: require('../../assets/icons/arbol_palto.png'),
  cosecha: require('../../assets/icons/cosecha.png'),
  fertilizacion: require('../../assets/icons/fertilizacion.png'),
  insumos: require('../../assets/icons/insumos.png'),
  investigacion: require('../../assets/icons/investigacion.png'),
  lote_qr: require('../../assets/icons/lote_qr.png'),
  offline_sync: require('../../assets/icons/offline_sync.png'),
  palta_fruto: require('../../assets/icons/palta_fruto.png'),
  parcela: require('../../assets/icons/parcela.png'),
  poda: require('../../assets/icons/poda.png'),
  postcosecha: require('../../assets/icons/postcosecha.png'),
  productor: require('../../assets/icons/productor.png'),
  riego: require('../../assets/icons/riego.png'),
  sanidad: require('../../assets/icons/sanidad.png'),
} as const;

export type SystemPictogramName = keyof typeof SYSTEM_PICTOGRAMS;

export const SYSTEM_ILLUSTRATIONS = {
  adminAudit: {
    light: require('../../assets/illustrations/light/admin-audit.webp'),
    dark: require('../../assets/illustrations/dark/admin-audit.webp'),
  },
  registrationSuccess: {
    light: require('../../assets/illustrations/light/registration-success.webp'),
    dark: require('../../assets/illustrations/dark/registration-success.webp'),
  },
  loginAndeanLandscape: {
    light: require('../../assets/illustrations/light/login-andean-landscape.webp'),
    dark: require('../../assets/illustrations/dark/login-andean-landscape.webp'),
  },
  offlineSync: {
    light: require('../../assets/illustrations/light/offline-sync.webp'),
    dark: require('../../assets/illustrations/dark/offline-sync.webp'),
  },
  emptyFieldNotebook: {
    light: require('../../assets/illustrations/light/empty-field-notebook.webp'),
    dark: require('../../assets/illustrations/dark/empty-field-notebook.webp'),
  },
  emptyPublicEvidence: {
    light: require('../../assets/illustrations/light/empty-public-evidence.webp'),
    dark: require('../../assets/illustrations/dark/empty-public-evidence.webp'),
  },
  publicTracePassport: {
    light: require('../../assets/illustrations/light/public-trace-passport.webp'),
    dark: require('../../assets/illustrations/dark/public-trace-passport.webp'),
  },
  gpsParcel: {
    light: require('../../assets/illustrations/light/gps-parcel.webp'),
    dark: require('../../assets/illustrations/dark/gps-parcel.webp'),
  },
} as const;

export type SystemIllustrationName = keyof typeof SYSTEM_ILLUSTRATIONS;
