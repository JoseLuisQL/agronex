// expo/tests/photoEvidence.test.ts
// Pruebas del mapeo puro de assets del selector de imagenes a LocalEvidenceInput

import { describe, expect, it } from 'bun:test';
import {
  deriveSupportedMimeType,
  mapPickerAssetToEvidence,
  mapPickerAssetsToEvidences,
  MAX_EVIDENCE_PHOTOS,
  resizeWebDataUri,
  type PickerAssetLike,
} from '../src/utils/photoEvidence';

describe('Mapeo de Assets de Camara/Galeria a Evidencias Locales (expo-image-picker)', () => {
  it('deriva image/png cuando el MIME o la extension lo indican y JPEG por defecto', () => {
    expect(deriveSupportedMimeType({ uri: 'file:///cache/foto.jpg', mimeType: 'image/jpeg' })).toBe('image/jpeg');
    expect(deriveSupportedMimeType({ uri: 'file:///cache/captura' })).toBe('image/jpeg');
    expect(deriveSupportedMimeType({ uri: 'file:///cache/captura', mimeType: 'image/png' })).toBe('image/png');
    expect(deriveSupportedMimeType({ uri: 'file:///cache/captura.PNG' })).toBe('image/png');
  });

  it('mapea un asset valido con id, uri, mime y tamano', () => {
    const asset: PickerAssetLike = {
      uri: 'file:///cache/campo_001.jpg',
      mimeType: 'image/jpeg',
      fileSize: 245760,
    };
    const evidence = mapPickerAssetToEvidence(asset, { caption: 'Captura de campo' });

    expect(evidence).not.toBeNull();
    expect(evidence?.localUri).toBe(asset.uri);
    expect(evidence?.mimeType).toBe('image/jpeg');
    expect(evidence?.sizeBytes).toBe(245760);
    expect(evidence?.caption).toBe('Captura de campo');
    expect(evidence?.id).toBeDefined();
    expect(evidence?.capturedAt).toBeDefined();
  });

  it('descarta assets invalidos (sin uri) y respeta el limite maximo de fotos por labor', () => {
    const assets: PickerAssetLike[] = [
      { uri: 'file:///cache/a.jpg', fileSize: 1 },
      { uri: '', fileSize: 2 },
      { uri: 'file:///cache/b.jpg', fileSize: 3 },
    ];
    const mapped = mapPickerAssetsToEvidences(assets);
    expect(mapped.length).toBe(2);
    expect(mapped[0].localUri).toBe('file:///cache/a.jpg');
    expect(mapped[1].localUri).toBe('file:///cache/b.jpg');

    const excess = Array.from({ length: MAX_EVIDENCE_PHOTOS + 3 }, (_, i) => ({
      uri: `file:///cache/excess_${i}.jpg`,
    }));
    expect(mapPickerAssetsToEvidences(excess).length).toBe(MAX_EVIDENCE_PHOTOS);
  });

  it('acepta capturas web en data URI conservando el mime derivado', () => {
    const evidence = mapPickerAssetToEvidence({
      uri: 'data:image/png;base64,iVBORw0KGgo=',
      mimeType: 'image/png',
      fileSize: 1024,
    });
    expect(evidence?.localUri?.startsWith('data:image/png')).toBe(true);
    expect(evidence?.mimeType).toBe('image/png');
  });

  it('resuelve resizeWebDataUri de forma segura sin arrojar excepciones en entornos no navegables', async () => {
    const input = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/';
    const result = await resizeWebDataUri(input, 1200, 0.8);
    expect(result).toBeDefined();
    expect(typeof result).toBe('string');
  });
});

