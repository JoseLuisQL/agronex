// scripts/patch-react-native-flow.cjs
// Elimina la anotacion Flow `import typeof` de react-native/index.js en node_modules.
// Bun no transpila tipos Flow en archivos .js y sin este parche `bun test` no puede
// cargar la cadena de modulos de React Native. La linea es solo de tipos: no tiene
// efecto en runtime en ningun entorno (Metro tambien la elimina al transpilar).
const fs = require('fs');
const path = require('path');

function patchFile(file) {
  try {
    const src = fs.readFileSync(file, 'utf8');
    if (src.includes('import typeof')) {
      const out = src.replace(/^import typeof[^\n]*\n/gm, '');
      fs.writeFileSync(file, out);
      console.log('[patch-react-native-flow] parcheado:', file);
    }
  } catch {
    // archivo inaccesible: ignorar silenciosamente
  }
}

function scan(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === 'react-native') {
        patchFile(path.join(full, 'index.js'));
      } else if (!e.name.startsWith('.') || e.name === '.bun') {
        scan(full);
      }
    }
  }
}

scan(path.join(__dirname, '..', 'node_modules'));
