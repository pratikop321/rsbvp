function toAscii(str) {
  return String(str || '')
    .replace(/[^\x20-\x7e]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pdfEscape(str) {
  return str.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapLine(text, maxChars = 84) {
  const words = toAscii(text).split(' ').filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (!cur) cur = w.slice(0, maxChars);
    else if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
    else { lines.push(cur); cur = w.slice(0, maxChars); }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}

export function generateScanPdf(data) {
  const d = data && typeof data === 'object' ? data : {};
  const v = d.verdict || {};
  const rawLines = [
    'AgnyRon Digital Forensic Report',
    '====================================================================',
    `Scan ID: ${toAscii(d.scan_id || 'N/A')}   |   Type: ${toAscii(d.kind || 'scan').toUpperCase()}`,
    `Timestamp: ${toAscii(d.timestamp || new Date().toISOString())}`,
    `SHA-256: ${toAscii(d.sha256 || 'N/A')}`,
    `Verdict: ${toAscii(v.label || 'N/A')}   |   Score: ${v.score != null ? Math.round(v.score * 100) + '%' : 'N/A'}`,
    '',
  ];

  if (v.reason) {
    rawLines.push('Summary:');
    rawLines.push(...wrapLine(v.reason));
    rawLines.push('');
  }

  const scamFound = (d.scam && Array.isArray(d.scam.found)) ? d.scam.found : [];
  if (scamFound.length) {
    rawLines.push('Scam Warning:');
    for (const s of scamFound.slice(0, 8)) {
      rawLines.push(...wrapLine(`- ${s.category}: ${s.term} (x${s.count || 1})`));
    }
    rawLines.push('');
  }

  const layers = Array.isArray(d.layers) ? d.layers : [];
  layers.forEach((l, idx) => {
    rawLines.push(`Layer ${idx + 1}: ${toAscii(l.name || l.id || 'Check')}`);
    if (l.values && typeof l.values === 'object') {
      const pairs = Object.entries(l.values).map(([k, val]) => `${k}: ${Array.isArray(val) ? val.join(', ') : String(val)}`);
      rawLines.push(...wrapLine(`  ${pairs.join(' | ')}`));
    }
  });

  rawLines.push('');
  rawLines.push('--------------------------------------------------------------------');
  rawLines.push(...wrapLine('AgnyRon provides AI-assisted digital forensic analysis for awareness and preliminary verification. For cyber fraud reporting, contact National Cyber Crime Helpline: 1930.'));

  const lines = rawLines.slice(0, 48);
  const contentOps = ['BT', '/F1 10 Tf', '48 762 Td', '14.5 TL'];
  lines.forEach((line, idx) => {
    const escaped = pdfEscape(toAscii(line));
    contentOps.push(idx === 0 ? `(${escaped}) Tj` : `T* (${escaped}) Tj`);
  });
  contentOps.push('ET');
  const stream = contentOps.join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    `5 0 obj\n<< /Length ${Buffer.byteLength(stream, 'ascii')} >>\nstream\n${stream}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'ascii'));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'ascii');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'ascii');
}
