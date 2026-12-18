const fs = require('node:fs/promises');
const path = require('node:path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

module.exports = ({ config }) => {
  if (process.env.STRICTFIT_ANDROID_LOCAL_HTTP !== '1') return config;

  const url = new URL(process.env.EXPO_PUBLIC_API_URL);
  if (url.protocol !== 'http:' || !/^[a-z0-9.-]+$/i.test(url.hostname)) {
    throw new Error('Bản demo HTTP Android cần địa chỉ máy chủ IPv4 hoặc tên miền hợp lệ.');
  }

  config = withAndroidManifest(config, (mod) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    application.$['android:networkSecurityConfig'] = '@xml/strictfit_network_security';
    return mod;
  });

  return withDangerousMod(config, ['android', async (mod) => {
    const directory = path.join(mod.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res', 'xml');
    const xml = [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<network-security-config>',
      '    <base-config cleartextTrafficPermitted="false" />',
      '    <domain-config cleartextTrafficPermitted="true">',
      '        <domain includeSubdomains="false">' + url.hostname + '</domain>',
      '    </domain-config>',
      '</network-security-config>',
      '',
    ].join('\n');
    await fs.mkdir(directory, { recursive: true });
    await fs.writeFile(path.join(directory, 'strictfit_network_security.xml'), xml, 'utf8');
    return mod;
  }]);
};
