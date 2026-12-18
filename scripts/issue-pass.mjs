// Run privately after payment confirmation. Never log a pass to a CI system.
import { issuePass } from '../lib/pro-pass.ts';
const { id, pass } = issuePass(process.env.PRO_PASS_SECRET || '', Number(process.argv[2] || '30'));
console.log('Revocation ID', id);
console.log('Private access pass', pass);
