import React from 'react';
import { View } from 'react-native';
import { CivicCardData } from '../../components/CivicImpactCard';

export async function shareCivicCard(
  _cardRef: React.RefObject<View | null>,
  data: CivicCardData
): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.width = 760;
  canvas.height = 400;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 760, 400);

  ctx.fillStyle = '#0F766E';
  ctx.fillRect(0, 0, 760, 48);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('JALPROOF INDORE • AI-VERIFIED WATER CONSERVATION RECEIPT', 24, 29);

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(data.citizenName, 24, 96);

  ctx.fillStyle = '#475569';
  ctx.font = '15px monospace';
  ctx.fillText(data.indoreWard, 24, 122);

  const rupeeSavings = (data.totalLitres * 0.9).toFixed(2);
  const metrics = [
    { label: 'Total Litres Saved', value: `${data.totalLitres} L` },
    { label: 'Est. Tanker Savings', value: `₹${rupeeSavings}` },
    { label: 'Current Streak', value: `${data.streakDays} days` },
    { label: 'Indore Rank', value: data.indoreRank ? `#${data.indoreRank}` : '—' },
  ];

  metrics.forEach((m, i) => {
    const x = 24 + (i % 2) * 360;
    const y = 152 + Math.floor(i / 2) * 90;
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(x, y, 340, 74);
    ctx.strokeStyle = '#E2E8F0';
    ctx.strokeRect(x, y, 340, 74);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(m.value, x + 16, y + 36);

    ctx.fillStyle = '#475569';
    ctx.font = '13px sans-serif';
    ctx.fillText(m.label, x + 16, y + 58);
  });

  ctx.fillStyle = '#94A3B8';
  ctx.font = '12px monospace';
  ctx.fillText(
    `SHA-256: ${data.sha256Hash ? data.sha256Hash.slice(0, 24) + '...' : 'CIVIC-LEDGER'}  |  ${data.verifiedDate}`,
    24,
    370
  );

  const link = document.createElement('a');
  link.download = `jalproof-civic-card-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
