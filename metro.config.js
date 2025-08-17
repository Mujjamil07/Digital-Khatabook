const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Disable TurboModules to prevent registry errors
config.resolver.unstable_enableSymlinks = false;
config.resolver.unstable_enablePackageExports = false;

// Add resolver configuration to handle module resolution issues
config.resolver.resolverMainFields = ['react-native', 'browser', 'main'];
config.resolver.alias = {
  'react-native$': 'react-native-web',
};

// Handle ES modules properly
config.resolver.sourceExts = [...config.resolver.sourceExts, 'mjs', 'cjs'];
config.resolver.platforms = ['ios', 'android', 'native', 'web'];

// Transformer configuration to handle module issues
config.transformer = {
  ...config.transformer,
  unstable_allowRequireContext: true,
  // Disable experimental features that might cause conflicts
  experimentalImportSupport: false,
  inlineRequires: false,
};

// Web-specific configuration
config.resolver.alias = {
  ...config.resolver.alias,
  'react-native$': 'react-native-web',
  '@react-native-async-storage/async-storage': '@react-native-async-storage/async-storage/lib/commonjs/index.web.js',
};

module.exports = config;