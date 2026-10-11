// expo/src/services/branchService.ts
// Servicio y Estado Reactivo Multi-Sede / Multi-Sucursal Territorial - AGRONEX OS
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes - Persistencia en AsyncStorage

import { useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearWeatherCache } from './weatherService';

export const BRANCHES_STORAGE_KEY = '@agronex_branches_v1';
export const ACTIVE_BRANCH_STORAGE_KEY = '@agronex_active_branch_v1';

export interface AgronexBranch {
  id: string;
  /** Código de 3 a 4 letras para prefijos de lote (ej. AND -> LOTE-AND-001) */
  code: string;
  /** Nombre oficial de la sede o sucursal (ej. Andarapa, Pacucha, Limatambo) */
  name: string;
  /** Provincia / Región administrativa (ej. Andahuaylas, Apurímac) */
  region: string;
  /** Altitud referencial de la sede en m s.n.m. (ej. 2850) */
  altitudeMsnm: number;
  /** Rango altitudinal mínimo permitido (RN-04, por defecto 2000) */
  minAltitudeMsnm: number;
  /** Rango altitudinal máximo permitido (RN-04, por defecto 3800) */
  maxAltitudeMsnm: number;
  /** Coordenada GPS Latitud para clima Open-Meteo y mapa */
  latitude: number;
  /** Coordenada GPS Longitud para clima Open-Meteo y mapa */
  longitude: number;
  /** Comunidades, anexos o sectores productivos de la sede */
  communities: string[];
  /** Estado operativo de la sede */
  isActive: boolean;
  /** Sede matriz por defecto */
  isPrimary?: boolean;
  createdAt: string;
}

export const DEFAULT_BRANCHES: AgronexBranch[] = [
  {
    id: 'sede-andarapa',
    code: 'AND',
    name: 'Andarapa',
    region: 'Andahuaylas, Apurímac',
    altitudeMsnm: 2850,
    minAltitudeMsnm: 2000,
    maxAltitudeMsnm: 3800,
    latitude: -13.5823,
    longitude: -73.3541,
    communities: ['Huancas', 'Chuspi', 'Andarapa Centro', 'Tullpay', 'Illanya'],
    isActive: true,
    isPrimary: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'sede-pacucha',
    code: 'PAC',
    name: 'Pacucha',
    region: 'Andahuaylas, Apurímac',
    altitudeMsnm: 3120,
    minAltitudeMsnm: 2000,
    maxAltitudeMsnm: 3800,
    latitude: -13.6085,
    longitude: -73.3439,
    communities: ['Pacucha Centro', 'Argama', 'Santa Elena', 'Manchaybamba', 'Cotahuacho'],
    isActive: true,
    isPrimary: false,
    createdAt: '2026-01-02T00:00:00.000Z',
  },
  {
    id: 'sede-ocobamba',
    code: 'OCO',
    name: 'Ocobamba',
    region: 'Chincheros, Apurímac',
    altitudeMsnm: 3016,
    minAltitudeMsnm: 2000,
    maxAltitudeMsnm: 3800,
    latitude: -13.4831,
    longitude: -73.5492,
    communities: ['Ocobamba Centro', 'Piscobamba', 'Umaca', 'Chaccamarca'],
    isActive: true,
    isPrimary: false,
    createdAt: '2026-01-03T00:00:00.000Z',
  },
  {
    id: 'sede-limatambo',
    code: 'LIM',
    name: 'Limatambo',
    region: 'Anta, Cusco',
    altitudeMsnm: 2554,
    minAltitudeMsnm: 1900,
    maxAltitudeMsnm: 3600,
    latitude: -13.4806,
    longitude: -72.4436,
    communities: ['Limatambo Centro', 'Mollepata', 'Sauceda', 'Pampaconga'],
    isActive: true,
    isPrimary: false,
    createdAt: '2026-01-04T00:00:00.000Z',
  },
];

// Estado reactivo en memoria para sincronización instantánea (0 ms) entre pantallas y componentes
let memoryBranches: AgronexBranch[] = [...DEFAULT_BRANCHES];
let memoryActiveBranchId: string = DEFAULT_BRANCHES[0].id;
let isHydrated = false;

type BranchListener = (branches: AgronexBranch[], activeBranchId: string) => void;
const listeners = new Set<BranchListener>();

function notifyListeners() {
  for (const listener of listeners) {
    listener(memoryBranches, memoryActiveBranchId);
  }
}

export function formatBranchBadge(branch?: AgronexBranch | null): string {
  const target = branch || getActiveBranchSync();
  const formattedAlt = target.altitudeMsnm.toLocaleString('en-US');
  return `${target.name} · ${formattedAlt} m`;
}

export function getBranchesSync(): AgronexBranch[] {
  return memoryBranches;
}

export function getActiveBranchSync(): AgronexBranch {
  return (
    memoryBranches.find((b) => b.id === memoryActiveBranchId) ||
    memoryBranches[0] ||
    DEFAULT_BRANCHES[0]
  );
}

async function persistBranches(branches: AgronexBranch[], activeId: string): Promise<void> {
  memoryBranches = branches;
  memoryActiveBranchId = activeId;
  notifyListeners();

  try {
    await Promise.all([
      AsyncStorage.setItem(BRANCHES_STORAGE_KEY, JSON.stringify(branches)),
      AsyncStorage.setItem(ACTIVE_BRANCH_STORAGE_KEY, activeId),
    ]);
  } catch {
    // Fallback en memoria garantizado para entornos sin bridge nativo
  }
}

export async function hydrateBranches(): Promise<{
  branches: AgronexBranch[];
  activeBranchId: string;
}> {
  if (isHydrated) {
    return { branches: memoryBranches, activeBranchId: memoryActiveBranchId };
  }

  try {
    const [rawBranches, rawActiveId] = await Promise.all([
      AsyncStorage.getItem(BRANCHES_STORAGE_KEY),
      AsyncStorage.getItem(ACTIVE_BRANCH_STORAGE_KEY),
    ]);

    if (rawBranches) {
      const parsed = JSON.parse(rawBranches);
      if (Array.isArray(parsed) && parsed.length > 0) {
        memoryBranches = parsed;
      }
    }

    if (rawActiveId && memoryBranches.some((b) => b.id === rawActiveId)) {
      memoryActiveBranchId = rawActiveId;
    } else if (memoryBranches.length > 0) {
      memoryActiveBranchId = memoryBranches[0].id;
    }

    isHydrated = true;
    notifyListeners();
  } catch {
    isHydrated = true;
  }

  return { branches: memoryBranches, activeBranchId: memoryActiveBranchId };
}

export async function selectActiveBranch(branchId: string): Promise<AgronexBranch> {
  const target = memoryBranches.find((b) => b.id === branchId);
  if (!target) {
    return getActiveBranchSync();
  }

  const changedCoords =
    target.id !== memoryActiveBranchId ||
    target.latitude !== getActiveBranchSync().latitude ||
    target.longitude !== getActiveBranchSync().longitude;

  await persistBranches(memoryBranches, target.id);

  if (changedCoords) {
    await clearWeatherCache();
  }

  return target;
}

export interface UpsertBranchInput {
  id?: string;
  code: string;
  name: string;
  region: string;
  altitudeMsnm: number;
  minAltitudeMsnm?: number;
  maxAltitudeMsnm?: number;
  latitude: number;
  longitude: number;
  communities: string[];
  isActive?: boolean;
  setAsActive?: boolean;
}

export async function upsertBranch(input: UpsertBranchInput): Promise<AgronexBranch> {
  const cleanCode =
    input.code
      .trim()
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .slice(0, 4) || 'SED';
  const cleanCommunities = Array.from(
    new Set(
      input.communities
        .map((c) => c.trim())
        .filter((c) => c.length > 0)
    )
  );

  const existingIndex = input.id
    ? memoryBranches.findIndex((b) => b.id === input.id)
    : -1;

  const branchRecord: AgronexBranch = {
    id:
      existingIndex >= 0
        ? memoryBranches[existingIndex].id
        : `sede-${cleanCode.toLowerCase()}-${Date.now().toString(36)}`,
    code: cleanCode.length >= 3 ? cleanCode : cleanCode.padEnd(3, 'X'),
    name: input.name.trim(),
    region: input.region.trim() || 'Apurímac, Perú',
    altitudeMsnm: Math.round(Number(input.altitudeMsnm) || 2850),
    minAltitudeMsnm: Math.round(Number(input.minAltitudeMsnm) || 2000),
    maxAltitudeMsnm: Math.round(Number(input.maxAltitudeMsnm) || 3800),
    latitude: Number(input.latitude) || -13.5823,
    longitude: Number(input.longitude) || -73.3541,
    communities: cleanCommunities.length > 0 ? cleanCommunities : ['Sector Central'],
    isActive: input.isActive ?? true,
    isPrimary: existingIndex >= 0 ? memoryBranches[existingIndex].isPrimary : false,
    createdAt:
      existingIndex >= 0
        ? memoryBranches[existingIndex].createdAt
        : new Date().toISOString(),
  };

  let nextBranches: AgronexBranch[];
  if (existingIndex >= 0) {
    nextBranches = memoryBranches.map((b, idx) => (idx === existingIndex ? branchRecord : b));
  } else {
    nextBranches = [...memoryBranches, branchRecord];
  }

  const nextActiveId = input.setAsActive ? branchRecord.id : memoryActiveBranchId;
  await persistBranches(nextBranches, nextActiveId);
  await clearWeatherCache();

  return branchRecord;
}

export async function deleteBranchById(branchId: string): Promise<boolean> {
  if (memoryBranches.length <= 1) {
    return false;
  }
  const nextBranches = memoryBranches.filter((b) => b.id !== branchId);
  if (nextBranches.length === memoryBranches.length) {
    return false;
  }
  const nextActiveId =
    memoryActiveBranchId === branchId ? nextBranches[0].id : memoryActiveBranchId;

  await persistBranches(nextBranches, nextActiveId);
  return true;
}

export async function resetBranchesToDefault(): Promise<void> {
  await persistBranches([...DEFAULT_BRANCHES], DEFAULT_BRANCHES[0].id);
  await clearWeatherCache();
}

export function subscribeBranches(listener: BranchListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useBranches() {
  const [state, setState] = useState<{
    branches: AgronexBranch[];
    activeBranchId: string;
  }>(() => ({
    branches: memoryBranches,
    activeBranchId: memoryActiveBranchId,
  }));

  useEffect(() => {
    void hydrateBranches();
    const unsubscribe = subscribeBranches((nextBranches, nextActiveId) => {
      setState({
        branches: nextBranches,
        activeBranchId: nextActiveId,
      });
    });
    return unsubscribe;
  }, []);

  const activeBranch = useMemo(() => {
    return (
      state.branches.find((b) => b.id === state.activeBranchId) ||
      state.branches[0] ||
      DEFAULT_BRANCHES[0]
    );
  }, [state.branches, state.activeBranchId]);

  const activeBranchBadge = useMemo(() => formatBranchBadge(activeBranch), [activeBranch]);

  const handleSelectBranch = useCallback(async (branchId: string) => {
    return selectActiveBranch(branchId);
  }, []);

  const handleUpsertBranch = useCallback(async (input: UpsertBranchInput) => {
    return upsertBranch(input);
  }, []);

  const handleDeleteBranch = useCallback(async (branchId: string) => {
    return deleteBranchById(branchId);
  }, []);

  return {
    branches: state.branches,
    activeBranch,
    activeBranchBadge,
    selectBranch: handleSelectBranch,
    upsertBranch: handleUpsertBranch,
    deleteBranch: handleDeleteBranch,
    resetBranchesToDefault,
  };
}
