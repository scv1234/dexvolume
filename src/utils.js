// 숫자 포맷팅 유틸리티
export function formatCurrency(value, decimals = 2) {
  if (value == null || isNaN(value)) return '—';
  const abs = Math.abs(value);
  if (abs >= 1e12) return `$${(value / 1e12).toFixed(decimals)}T`;
  if (abs >= 1e9) return `$${(value / 1e9).toFixed(decimals)}B`;
  if (abs >= 1e6) return `$${(value / 1e6).toFixed(decimals)}M`;
  if (abs >= 1e3) return `$${(value / 1e3).toFixed(decimals)}K`;
  return `$${value.toFixed(decimals)}`;
}

export function formatPercent(value) {
  if (value == null || isNaN(value)) return '—';
  const sign = value >= 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

export function formatDate(timestamp) {
  const date = new Date(timestamp * 1000);
  return date.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' });
}

export function formatDateShort(timestamp) {
  const date = new Date(timestamp * 1000);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

// 체인별 색상 팔레트
export const CHAIN_COLORS = {
  Solana: { bg: 'rgba(153, 69, 255, 0.8)', border: '#9945FF' },
  Ethereum: { bg: 'rgba(98, 126, 234, 0.8)', border: '#627EEA' },
  BSC: { bg: 'rgba(243, 186, 47, 0.8)', border: '#F3BA2F' },
  Base: { bg: 'rgba(0, 82, 255, 0.8)', border: '#0052FF' },
  Arbitrum: { bg: 'rgba(40, 160, 240, 0.8)', border: '#28A0F0' },
};

export const CHART_COLORS = [
  '#9945FF', '#627EEA', '#F3BA2F', '#0052FF',
  '#00D4AA', '#FF6B6B', '#4ECDC4', '#FFE66D',
  '#95E1D3', '#F38181', '#AA96DA', '#FFC5A1',
  '#D4A5A5', '#A8E6CF', '#DCEDC1'
];

// 숫자를 간결하게 포맷 (차트 축 등)
export function compactNumber(value) {
  if (value >= 1e9) return `${(value / 1e9).toFixed(1)}B`;
  if (value >= 1e6) return `${(value / 1e6).toFixed(1)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(0)}K`;
  return value.toString();
}
