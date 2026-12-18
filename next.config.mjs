import path from 'path';

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['sharp', 'onnxruntime-node'],
  },
  webpack: (config, { isServer, webpack }) => {
    const transformersWebPath = path.resolve(
      process.cwd(),
      'node_modules/@huggingface/transformers/dist/transformers.web.js'
    );

    config.resolve.alias = {
      ...(config.resolve.alias ?? {}),
      'sharp$': false,
      'onnxruntime-node$': false,
      // Local AI runs exclusively inside a browser Web Worker — never bundle transformers.node.mjs
      '@huggingface/transformers$': isServer ? false : transformersWebPath,
    };

    // Pre-minified ONNX Runtime ESM assets emitted into static/media use import.meta;
    // mark them already minimized so Next.js 14's Terser/SWC script minifier skips them.
    if (!isServer) {
      config.plugins.push({
        apply(compiler) {
          compiler.hooks.thisCompilation.tap('SkipPreminifiedOrtMjsPlugin', (compilation) => {
            compilation.hooks.processAssets.tap(
              {
                name: 'SkipPreminifiedOrtMjsPlugin',
                stage: webpack.Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE - 1,
              },
              (assets) => {
                for (const assetName of Object.keys(assets)) {
                  if (/static\/media\/.*\.mjs$/i.test(assetName) || /ort[^/]*\.mjs$/i.test(assetName)) {
                    compilation.updateAsset(assetName, assets[assetName], (info) => ({
                      ...(info ?? {}),
                      minimized: true,
                    }));
                  }
                }
              }
            );
          });
        },
      });
    }

    return config;
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
    ],
  },
};

export default nextConfig;
