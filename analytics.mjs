export const MONTHS = ['2026-01','2026-02','2026-03','2026-04','2026-05','2026-06'];
export const PAYERS = ['Commercial A','Commercial B','Public Plan A','Public Plan B'];
export const SERVICES = ['Imaging','Outpatient','Laboratory','Emergency'];
const REASONS = ['Prior authorization','Eligibility','Coding or modifier','Timely filing','Duplicate claim'];

export function generateClaims(seed = 20260614) {
  let state = seed >>> 0;
  const rng = () => { state = (Math.imul(1664525,state) + 1013904223) >>> 0; return state / 4294967296; };
  const claims = [];
  for (const [monthIndex, month] of MONTHS.entries()) {
    for (let i = 0; i < 146 + monthIndex * 7; i++) {
      const payerIndex = Math.floor(rng() * PAYERS.length);
      const serviceIndex = Math.floor(rng() * SERVICES.length);
      const day = String(1 + Math.floor(rng() * 28)).padStart(2,'0');
      const pending = rng() < (monthIndex === 5 ? .19 : .052);
      const denialProbability = [0.103,.154,.114,.086][payerIndex] +
        [.08,.022,-.025,.011][serviceIndex] + (monthIndex === 2 ? .06 : 0);
      const denied = rng() < denialProbability;
      const weights = serviceIndex === 0 ? [.62,.15,.12,.07,.04] : [.20,.31,.24,.14,.11];
      const reasonDraw = rng();
      let cumulative = 0;
      const reasonIndex = weights.findIndex(weight => (cumulative += weight) > reasonDraw);
      const billed = [65000,28000,9500,110000][serviceIndex] + Math.floor(rng() * 100500);
      const status = pending ? 'Pending' : denied ? 'Denied' : 'Paid';
      claims.push({id:'CLM-' + String(claims.length + 1).padStart(5,'0'), date:month+'-'+day,
        payer:PAYERS[payerIndex], service:SERVICES[serviceIndex], status, billedCents:billed,
        reason:status === 'Denied' ? REASONS[reasonIndex] : ''});
    }
  }
  return claims;
}

export function filterClaims(rows,{month='',payer='',service=''} = {}) {
  return rows.filter(r => (!month || r.date.slice(0,7) === month) &&
    (!payer || r.payer === payer) && (!service || r.service === service));
}

export function summarize(rows) {
  const denied = rows.filter(r => r.status === 'Denied');
  const adjudicated = rows.filter(r => r.status === 'Paid' || r.status === 'Denied').length;
  return {submitted:rows.length, adjudicated, denied:denied.length,
    rate: adjudicated ? denied.length / adjudicated : null,
    billedCents:denied.reduce((sum,r) => sum + r.billedCents, 0)};
}

export function reasons(rows) {
  const denied = rows.filter(r => r.status === 'Denied');
  return REASONS.map(name => {
    const count = denied.filter(r => r.reason === name).length;
    return {name,count,share:denied.length ? count / denied.length : 0};
  }).filter(r => r.count).sort((a,b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function byPayer(rows) {
  return PAYERS.map(payer => ({payer,...summarize(rows.filter(r => r.payer === payer))}))
    .filter(r => r.submitted)
    .sort((a,b) => (b.rate ?? -1) - (a.rate ?? -1) || a.payer.localeCompare(b.payer));
}

const csvField = input => '"' + String(input).replaceAll('"','""') + '"';
export function csv(rows) {
  return ['claim_id,submitted_date,payer,service_line,initial_status,billed_amount_usd,primary_denial_reason',
    ...rows.map(r => [r.id,r.date,r.payer,r.service,r.status,(r.billedCents / 100).toFixed(2),r.reason].map(csvField).join(','))].join('\r\n') + '\r\n';
}
