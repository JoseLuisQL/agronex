// expo/tests/productionDeployment.test.ts
// Verificación estructural de la configuración de producción VPS + HTTPS + APK EAS.

import { describe, expect, it } from 'bun:test';
import fs from 'fs';
import path from 'path';

const repoRoot = path.resolve(__dirname, '..', '..');

function readRepoFile(relativePath: string): string {
  return fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');
}

describe('Configuración estructural de despliegue de producción AGRONEX', () => {
  it('usa un único dominio HTTPS canónico para SPA, API, uploads y APK', () => {
    const prodCompose = readRepoFile('docker-compose.prod.yml');
    const easJson = JSON.parse(readRepoFile('expo/eas.json'));
    const productionEnv = readRepoFile('.env.production.example');

    expect(prodCompose).toContain('https://agronex.luisdkb.tech');
    expect(productionEnv).toContain('DOMAIN=agronex.luisdkb.tech');
    expect(productionEnv).toContain('EXPO_PUBLIC_API_URL=https://agronex.luisdkb.tech');
    expect(productionEnv).toContain('EXPO_PUBLIC_APP_URL=https://agronex.luisdkb.tech');
    expect(easJson.build['production-base'].env.EXPO_PUBLIC_API_URL).toBe('https://agronex.luisdkb.tech');
    expect(easJson.build['production-base'].env.EXPO_PUBLIC_APP_URL).toBe('https://agronex.luisdkb.tech');
    expect(easJson.build['production-base'].env.EXPO_PUBLIC_ENABLE_DEMO_ACCESS).toBe('0');
  });

  it('mantiene la base de producción sin puertos públicos directos y con secretos obligatorios', () => {
    const prodCompose = readRepoFile('docker-compose.prod.yml');

    expect(prodCompose).not.toContain('ports:');
    expect(prodCompose).toContain('POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?');
    expect(prodCompose).toContain('MEDIA_SIGNING_SECRET: ${MEDIA_SIGNING_SECRET:?');
    expect(prodCompose).toContain('UPLOADS_DIR: /app/uploads');
    expect(prodCompose).toContain('uploads_prod:/app/uploads');
    expect(prodCompose).toContain('pgdata_prod:/var/lib/postgresql/data');
    expect(prodCompose).toContain('internal: true');
  });

  it('enruta /api y /uploads al backend tanto en Caddy como en Traefik', () => {
    const caddyfile = readRepoFile('deploy/Caddyfile');
    const traefik = readRepoFile('docker-compose.traefik.yml');

    expect(caddyfile).toContain('@api path /api /api/*');
    expect(caddyfile).toContain('@uploads path /uploads /uploads/*');
    expect(caddyfile).toContain('reverse_proxy agronex-api:3000');
    expect(caddyfile).toContain('reverse_proxy agronex-web:80');
    expect(traefik).toContain('PathPrefix(`/api/`)');
    expect(traefik).toContain('PathPrefix(`/uploads/`)');
    expect(traefik).toContain('agronex-api.loadbalancer.server.port=3000');
    expect(traefik).toContain('agronex-web.loadbalancer.server.port=80');
  });

  it('endurece la compilación web Docker con lockfile, dominio público y fallo explícito', () => {
    const webDockerfile = readRepoFile('expo/Dockerfile.web');

    expect(webDockerfile).toContain('--frozen-lockfile');
    expect(webDockerfile).toContain('ARG EXPO_PUBLIC_API_URL=https://agronex.luisdkb.tech');
    expect(webDockerfile).toContain('ARG EXPO_PUBLIC_APP_URL=https://agronex.luisdkb.tech');
    expect(webDockerfile).toContain('RUN bun x expo export --platform web');
    expect(webDockerfile).not.toContain('echo "export failed"');
    expect(webDockerfile).not.toContain('placeholder');
  });

  it('configura EAS Build para producir APK instalable apuntando a producción', () => {
    const easJson = JSON.parse(readRepoFile('expo/eas.json'));
    const apkProfile = easJson.build['production-apk'];

    expect(apkProfile.extends).toBe('production-base');
    expect(apkProfile.distribution).toBe('internal');
    expect(apkProfile.android.buildType).toBe('apk');
    expect(apkProfile.autoIncrement).toBe(true);
    expect(easJson.cli.appVersionSource).toBe('remote');
    expect(easJson.build['production-base'].bun).toBe('1.3.6');
  });

  it('excluye secretos, node_modules, uploads y ZIPs grandes de Docker y EAS', () => {
    const dockerignore = readRepoFile('.dockerignore');
    const easignore = readRepoFile('.easignore');

    for (const content of [dockerignore, easignore]) {
      expect(content).toContain('node_modules');
      expect(content).toContain('.env');
      expect(content).toContain('uploads');
      expect(content).toContain('descarga.zip');
      expect(content).toContain('descarga_ilustracionesmodooscuri.zip');
    }
  });
});
