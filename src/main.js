import './style.css';
import {
  fetchDexOverview,
  fetchDexHistory,
  fetchMarketGlobal,
  getEtfData,
  extractChainVolumes,
  fetchMultiChainFlows,
} from './api.js';
import {
  renderChainDoughnut,
  renderVolumeHistory,
  renderEtfChart,
  renderChainChangeChart,
  renderFundFlowChart,
  renderNetFlowBar,
} from './charts.js';
import { formatCurrency, formatPercent, CHAIN_COLORS } from './utils.js';

// ── DOM 요소 참조 ──
const $ = (id) => document.getElementById(id);

// ── 앱 초기화 ──
async function initApp() {
  showLoading(true);

  try {
    // 병렬 데이터 로딩
    const [dexOverview, dexHistory, marketGlobal, chainFlows] = await Promise.all([
      fetchDexOverview(),
      fetchDexHistory(),
      fetchMarketGlobal(),
      fetchMultiChainFlows(),
    ]);

    const etfData = getEtfData();
    const chainVolumes = extractChainVolumes(dexOverview);

    // UI 렌더링
    renderMarketCards(marketGlobal, dexOverview);
    renderEtfSection(etfData);
    renderChainSection(chainVolumes, dexOverview);
    renderHistorySection(dexOverview, dexHistory);
    renderFundFlowSection(chainFlows);
    updateTimestamp();
  } catch (error) {
    console.error('데이터 로딩 실패:', error);
    showError(error.message);
  } finally {
    showLoading(false);
  }
}

// ── 시장 개요 카드 ──
function renderMarketCards(market, dex) {
  $('totalMarketCap').textContent = formatCurrency(market.totalMarketCap);

  const changeEl = $('marketCapChange');
  const change = market.marketCapChange24h;
  changeEl.textContent = `24h: ${formatPercent(change)}`;
  changeEl.className = `card-sub ${change >= 0 ? 'positive' : 'negative'}`;

  $('totalVolume').textContent = formatCurrency(market.totalVolume);
  $('btcDominance').textContent = `${market.btcDominance?.toFixed(1) ?? '—'}%`;
  $('ethDominance').textContent = `ETH: ${market.ethDominance?.toFixed(1) ?? '—'}%`;
  $('dexTotal24h').textContent = formatCurrency(dex.total24h);

  const dexChangeEl = $('dexChange1d');
  const dexChange = dex.change_1d;
  if (dexChange != null) {
    dexChangeEl.textContent = `24h: ${formatPercent(dexChange)}`;
    dexChangeEl.className = `card-sub ${dexChange >= 0 ? 'positive' : 'negative'}`;
  }
}

// ── ETF 유출입 섹션 ──
function renderEtfSection(etfData) {
  // 바 차트
  renderEtfChart('etfChart', etfData);

  // 주간 총합 배지
  const btcWeekly = etfData.btc.weeklyTotal;
  const ethWeekly = etfData.eth.weeklyTotal;
  $('btcEtfWeekly').textContent = `BTC 주간: ${btcWeekly >= 0 ? '+' : ''}${btcWeekly.toFixed(1)}M`;
  $('ethEtfWeekly').textContent = `ETH 주간: ${ethWeekly >= 0 ? '+' : ''}${ethWeekly.toFixed(1)}M`;

  // 요약 리스트
  $('etfSummaryList').innerHTML = `
    <div class="etf-item" style="background: rgba(153,69,255,0.06);">
      <span class="etf-item-label" style="font-weight: 700;">📊 BTC ETF 주간</span>
      <span class="etf-item-value ${btcWeekly >= 0 ? 'positive' : 'negative'}">${btcWeekly >= 0 ? '+' : ''}${btcWeekly.toFixed(1)}M</span>
    </div>
    <div class="etf-item" style="background: rgba(98,126,234,0.06);">
      <span class="etf-item-label" style="font-weight: 700;">📊 ETH ETF 주간</span>
      <span class="etf-item-value ${ethWeekly >= 0 ? 'positive' : 'negative'}">${ethWeekly >= 0 ? '+' : ''}${ethWeekly.toFixed(1)}M</span>
    </div>
    ${etfData.btc.dailyData.slice(-3).reverse().map(d => createEtfItemHtml('BTC', d.label, d.flow)).join('')}
    ${etfData.eth.dailyData.slice(-3).reverse().map(d => createEtfItemHtml('ETH', d.label, d.flow)).join('')}
  `;
}

function createEtfItemHtml(type, label, flow) {
  const sign = flow >= 0 ? '+' : '';
  const cls = flow >= 0 ? 'positive' : 'negative';
  return `
    <div class="etf-item">
      <span class="etf-item-label">${type} · ${label}</span>
      <span class="etf-item-value ${cls}">${sign}$${Math.abs(flow).toFixed(1)}M</span>
    </div>
  `;
}

// ── 체인별 DEX 볼륨 섹션 ──
function renderChainSection(chainVolumes, dexOverview) {
  // 도넛 차트
  renderChainDoughnut('chainDoughnut', chainVolumes);
  // 바 차트
  renderChainChangeChart('chainBarChart', chainVolumes, dexOverview);

  // 테이블
  const total24h = Object.values(chainVolumes).reduce((a, c) => a + c.total24h, 0);
  const tbody = $('chainTableBody');
  tbody.innerHTML = Object.entries(chainVolumes)
    .sort((a, b) => b[1].total24h - a[1].total24h)
    .map(([chain, vol]) => {
      const share = total24h > 0 ? ((vol.total24h / total24h) * 100).toFixed(1) : '0';
      const color = CHAIN_COLORS[chain]?.border || '#999';
      return `
        <tr>
          <td>
            <span class="chain-dot" style="background: ${color};"></span>
            <strong>${chain}</strong>
          </td>
          <td>${formatCurrency(vol.total24h)}</td>
          <td>${formatCurrency(vol.total30d)}</td>
          <td><strong>${share}%</strong></td>
        </tr>
      `;
    })
    .join('');
}

// ── 히스토리 섹션 ──
function renderHistorySection(dexOverview, dexHistory) {
  // 스탯
  $('vol7d').textContent = `7일: ${formatCurrency(dexOverview.total7d)}`;
  $('vol30d').textContent = `30일: ${formatCurrency(dexOverview.total30d)}`;

  const change7d = dexOverview.change_7d;
  const change7dEl = $('volChange7d');
  if (change7d != null) {
    change7dEl.textContent = `7일 변화: ${formatPercent(change7d)}`;
    change7dEl.style.color = change7d >= 0 ? 'var(--accent-green)' : 'var(--accent-red)';
  }

  // 라인 차트
  if (dexHistory.totalDataChart && dexHistory.totalDataChart.length > 0) {
    renderVolumeHistory('volumeHistory', dexHistory.totalDataChart);
  }
}

// ── 체인별 자금 흐름 섹션 ──
let _chainFlowsCache = null;
let _selectedFlowChain = 0;

function renderFundFlowSection(chainFlows) {
  if (!chainFlows || chainFlows.length === 0) return;
  _chainFlowsCache = chainFlows;

  // 체인 선택 버튼 생성
  const selector = $('flowChainSelector');
  if (selector) {
    selector.innerHTML = chainFlows
      .map((cf, i) => {
        const color = CHAIN_COLORS[cf.chain]?.border || '#999';
        return `<button class="flow-chain-btn${i === _selectedFlowChain ? ' active' : ''}" 
                  data-idx="${i}" style="--chain-color: ${color};">
                  ${cf.chain}
                </button>`;
      })
      .join('');

    selector.addEventListener('click', (e) => {
      const btn = e.target.closest('.flow-chain-btn');
      if (!btn) return;
      _selectedFlowChain = Number(btn.dataset.idx);
      selector.querySelectorAll('.flow-chain-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderFundFlowChart('fundFlowChart', _chainFlowsCache[_selectedFlowChain]);
    });
  }

  // 일별 유입/유출 차트 (첫 번째 체인)
  renderFundFlowChart('fundFlowChart', chainFlows[_selectedFlowChain]);

  // 체인별 순유입 바 차트
  renderNetFlowBar('netFlowChart', chainFlows);

  // 요약 테이블
  const tbody = $('flowTableBody');
  if (tbody) {
    tbody.innerHTML = chainFlows
      .sort((a, b) => b.summary.netFlow - a.summary.netFlow)
      .map((cf) => {
        const s = cf.summary;
        const isInflow = s.netFlow >= 0;
        const arrow = isInflow ? '🟢 유입' : '🔴 유출';
        const cls = isInflow ? 'positive' : 'negative';
        const color = CHAIN_COLORS[cf.chain]?.border || '#999';
        return `
          <tr>
            <td>
              <span class="chain-dot" style="background: ${color};"></span>
              <strong>${cf.chain}</strong>
            </td>
            <td>${formatCurrency(s.totalDeposit)}</td>
            <td>${formatCurrency(s.totalWithdraw)}</td>
            <td class="${cls}"><strong>${formatCurrency(Math.abs(s.netFlow))}</strong></td>
            <td><span class="flow-direction ${cls}">${arrow}</span></td>
          </tr>
        `;
      })
      .join('');
  }
}

// ── 유틸리티 ──
function showLoading(show) {
  const overlay = $('loadingOverlay');
  if (show) {
    overlay.classList.remove('hidden');
  } else {
    overlay.classList.add('hidden');
  }
}

function showError(message) {
  const overlay = $('loadingOverlay');
  overlay.innerHTML = `
    <div style="text-align: center;">
      <p style="font-size: 48px; margin-bottom: 16px;">⚠️</p>
      <p style="color: var(--accent-red); font-weight: 600; margin-bottom: 8px;">데이터 로딩 실패</p>
      <p style="color: var(--text-muted); font-size: 13px; margin-bottom: 20px;">${message}</p>
      <button onclick="location.reload()" style="
        background: var(--accent-purple); color: white; border: none;
        padding: 10px 24px; border-radius: 8px; cursor: pointer; font-weight: 600;
      ">다시 시도</button>
    </div>
  `;
}

function updateTimestamp() {
  const now = new Date();
  const formatted = now.toLocaleString('ko-KR', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  $('lastUpdate').textContent = `업데이트: ${formatted}`;
}

// ── 새로고침 버튼 ──
$('refreshBtn').addEventListener('click', async () => {
  const btn = $('refreshBtn');
  btn.classList.add('spinning');
  await initApp();
  btn.classList.remove('spinning');
});

// ── 앱 시작 ──
initApp();
