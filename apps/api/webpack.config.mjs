import { NxAppWebpackPlugin } from '@nx/webpack/app-plugin';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDirectory = dirname(fileURLToPath(import.meta.url));
const { dependencies } = JSON.parse(
  readFileSync(join(currentDirectory, 'package.json'), 'utf8'),
);

const webpackConfig = {
  output: {
    path: join(currentDirectory, 'dist'),
    clean: true,
    ...(process.env.NODE_ENV !== 'production' && {
      devtoolModuleFilenameTemplate: '[absolute-resource-path]',
    }),
  },
  plugins: [
    new NxAppWebpackPlugin({
      target: 'node',
      compiler: 'tsc',
      main: './src/main.ts',
      tsConfig: './tsconfig.app.json',
      assets: [],
      optimization: false,
      outputHashing: 'none',
      // npm packages the API declares are loaded from node_modules at runtime.
      // Workspace libraries are TypeScript source, so they go into the bundle.
      externalDependencies: [
        ...Object.keys(dependencies).filter(
          (name) => !name.startsWith('@madeup-video/'),
        ),
        'pg-native', // An optional PostgreSQL driver that isn't installed.
      ],
      generatePackageJson: true,
      sourceMap: true,
    }),
  ],
};

export default webpackConfig;
