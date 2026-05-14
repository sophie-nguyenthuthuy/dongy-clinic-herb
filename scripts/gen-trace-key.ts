/**
 * Generate a fresh Ed25519 keypair for the trace signing system.
 * Run: pnpm exec tsx scripts/gen-trace-key.ts [keyId]
 */
import { generateKeyPair } from '@dongy/trace';

async function main() {
  const keyId = process.argv[2] ?? `k${Date.now().toString(36)}`;
  const { privateKey, publicKey } = await generateKeyPair();
  console.info(`# Generated trace signing key id=${keyId}`);
  console.info('# Paste these into your .env / secret manager:\n');
  console.info(`TRACE_SIGNING_KEY="${privateKey}"`);
  console.info(`TRACE_SIGNING_KEY_ID="${keyId}"`);
  console.info(`TRACE_VERIFYING_KEYS='{"${keyId}":"${publicKey}"}'`);
  console.info('\n# To rotate without invalidating old QRs, ADD the new key to');
  console.info('# TRACE_VERIFYING_KEYS rather than replacing it.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
