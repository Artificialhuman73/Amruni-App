import type { Policy } from '@/services/endpoints';

export function cleanPolicy(p: Policy): Policy {
  if (p.payerType === 'self') return { country: p.country, payerType: 'self' };
  if (p.relationship === 'Myself') return { ...p, policyHolder: undefined };
  return p;
}
