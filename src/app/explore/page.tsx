import fs from 'node:fs';
import path from 'node:path';
import { ExploreHubClient } from '@/presentation/components/hub/ExploreHubClient';

export default function ExploreHubPage() {
  const extensionDir = path.join(
    process.cwd(),
    'extensions',
    'linguacore-xray'
  );
  const hasXrayExtension = fs.existsSync(extensionDir);

  return <ExploreHubClient hasXrayExtension={hasXrayExtension} />;
}
