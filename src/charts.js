import {
    Chart,
    ArcElement,
    DoughnutController,
    LineController,
    BarController,
    LineElement,
    BarElement,
    PointElement,
    CategoryScale,
    LinearScale,
    Tooltip,
    Legend,
    Filler,
} from 'chart.js';
import { CHAIN_COLORS, CHART_COLORS, formatCurrency, compactNumber, formatDateShort } from './utils.js';

// Chart.js 등록
Chart.register(
    ArcElement, DoughnutController, LineController, BarController,
    LineElement, BarElement, PointElement,
    CategoryScale, LinearScale, Tooltip, Legend, Filler
);

// 글로벌 기본 설정
Chart.defaults.color = '#b0b8c8';
Chart.defaults.font.family = "'Inter', 'Pretendard', sans-serif";
Chart.defaults.plugins.legend.labels.usePointStyle = true;
Chart.defaults.plugins.legend.labels.padding = 16;

const chartInstances = {};

function destroyChart(id) {
    if (chartInstances[id]) {
        chartInstances[id].destroy();
        delete chartInstances[id];
    }
}

// ── 체인별 DEX 볼륨 도넛 차트 ──
export function renderChainDoughnut(canvasId, chainVolumes) {
    destroyChart(canvasId);
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const chains = Object.keys(chainVolumes);
    const values = chains.map(c => chainVolumes[c].total24h);
    const colors = chains.map(c => CHAIN_COLORS[c]?.bg || 'rgba(150,150,150,0.8)');
    const borderColors = chains.map(c => CHAIN_COLORS[c]?.border || '#999');

    chartInstances[canvasId] = new Chart(canvas, {
        type: 'doughnut',
        data: {
            labels: chains,
            datasets: [{
                data: values,
                backgroundColor: colors,
                borderColor: borderColors,
                borderWidth: 2,
                hoverBorderWidth: 3,
                hoverOffset: 8,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { font: { size: 13 }, padding: 20 }
                },
                tooltip: {
                    callbacks: {
                        label: (ctx) => {
                            const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                            const pct = ((ctx.parsed / total) * 100).toFixed(1);
                            return `${ctx.label}: ${formatCurrency(ctx.parsed)} (${pct}%)`;
                        }
                    }
                }
            }
        }
    });
}

// ── DEX 볼륨 추이 라인 차트 (30일) ──
export function renderVolumeHistory(canvasId, historyData) {
    destroyChart(canvasId);
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    // historyData = totalDataChart: [[timestamp, volume], ...]
    const chartData = historyData.slice(-30);
    const labels = chartData.map(d => formatDateShort(d[0]));
    const values = chartData.map(d => d[1]);

    chartInstances[canvasId] = new Chart(canvas, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'DEX 일일 거래량',
                data: values,
                borderColor: '#9945FF',
                backgroundColor: 'rgba(153, 69, 255, 0.1)',
                fill: true,
                tension: 0.4,
                pointRadius: 2,
                pointHoverRadius: 6,
                pointBackgroundColor: '#9945FF',
                borderWidth: 2.5,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (ctx) => `거래량: ${formatCurrency(ctx.parsed.y)}`
                    }
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { maxTicksLimit: 10, font: { size: 11 } }
                },
                y: {
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: {
                        callback: (v) => compactNumber(v),
                        font: { size: 11 }
                    }
                }
            }
        }
    });
}

// ── ETF 유출입 바 차트 ──
export function renderEtfChart(canvasId, etfData) {
    destroyChart(canvasId);
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const labels = etfData.btc.dailyData.map(d => d.date);
    const btcFlows = etfData.btc.dailyData.map(d => d.flow);
    const ethFlows = etfData.eth.dailyData.map(d => d.flow);

    chartInstances[canvasId] = new Chart(canvas, {
        type: 'bar',
        data: {
            labels,
            datasets: [
                {
                    label: 'BTC ETF ($M)',
                    data: btcFlows,
                    backgroundColor: btcFlows.map(v => v >= 0 ? 'rgba(0, 212, 170, 0.75)' : 'rgba(255, 107, 107, 0.75)'),
                    borderColor: btcFlows.map(v => v >= 0 ? '#00D4AA' : '#FF6B6B'),
                    borderWidth: 1,
                    borderRadius: 4,
                },
                {
                    label: 'ETH ETF ($M)',
                    data: ethFlows,
                    backgroundColor: ethFlows.map(v => v >= 0 ? 'rgba(98, 126, 234, 0.75)' : 'rgba(255, 159, 67, 0.75)'),
                    borderColor: ethFlows.map(v => v >= 0 ? '#627EEA' : '#FF9F43'),
                    borderWidth: 1,
                    borderRadius: 4,
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: { font: { size: 12 } }
                },
                tooltip: {
                    callbacks: {
                        label: (ctx) => {
                            const sign = ctx.parsed.y >= 0 ? '+' : '';
                            return `${ctx.dataset.label}: ${sign}${ctx.parsed.y.toFixed(1)}M`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { font: { size: 11 } }
                },
                y: {
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: {
                        callback: (v) => `${v >= 0 ? '+' : ''}${v}M`,
                        font: { size: 11 }
                    }
                }
            }
        }
    });
}

// ── 체인별 볼륨 변화율 바 차트 ──
export function renderChainChangeChart(canvasId, chainVolumes, overview) {
    destroyChart(canvasId);
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const chains = Object.keys(chainVolumes);
    const labels = chains;
    const vol24h = chains.map(c => chainVolumes[c].total24h);
    const vol30d = chains.map(c => chainVolumes[c].total30d);

    chartInstances[canvasId] = new Chart(canvas, {
        type: 'bar',
        data: {
            labels,
            datasets: [
                {
                    label: '24h 볼륨',
                    data: vol24h,
                    backgroundColor: chains.map(c => CHAIN_COLORS[c]?.bg || 'rgba(150,150,150,0.6)'),
                    borderColor: chains.map(c => CHAIN_COLORS[c]?.border || '#999'),
                    borderWidth: 1,
                    borderRadius: 6,
                },
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (ctx) => `${ctx.label}: ${formatCurrency(ctx.parsed.y)}`
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { font: { size: 13, weight: 'bold' } }
                },
                y: {
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: {
                        callback: (v) => compactNumber(v),
                        font: { size: 11 }
                    }
                }
            }
        }
    });
}

// ── 체인별 자금 흐름 스택 바 차트 (유입/유출) ──
export function renderFundFlowChart(canvasId, chainFlow) {
    destroyChart(canvasId);
    const canvas = document.getElementById(canvasId);
    if (!canvas || !chainFlow || !chainFlow.data || chainFlow.data.length === 0) return;

    const data = chainFlow.data;
    const labels = data.map(d => formatDateShort(d.date));
    const deposits = data.map(d => d.depositUSD);
    const withdrawals = data.map(d => -d.withdrawUSD); // 음수로 표시

    chartInstances[canvasId] = new Chart(canvas, {
        type: 'bar',
        data: {
            labels,
            datasets: [
                {
                    label: '유입 (Deposit)',
                    data: deposits,
                    backgroundColor: 'rgba(0, 212, 170, 0.75)',
                    borderColor: '#00D4AA',
                    borderWidth: 1,
                    borderRadius: 4,
                },
                {
                    label: '유출 (Withdraw)',
                    data: withdrawals,
                    backgroundColor: 'rgba(255, 107, 107, 0.75)',
                    borderColor: '#FF6B6B',
                    borderWidth: 1,
                    borderRadius: 4,
                },
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: {
                    position: 'top',
                    labels: { font: { size: 12 } }
                },
                tooltip: {
                    callbacks: {
                        title: (items) => `${chainFlow.chain} · ${items[0].label}`,
                        label: (ctx) => {
                            const val = Math.abs(ctx.parsed.y);
                            const label = ctx.dataset.label;
                            return `${label}: ${formatCurrency(val)}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { maxTicksLimit: 14, font: { size: 11 } },
                    stacked: false,
                },
                y: {
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: {
                        callback: (v) => {
                            const abs = Math.abs(v);
                            if (abs >= 1e9) return `${(v / 1e9).toFixed(1)}B`;
                            if (abs >= 1e6) return `${(v / 1e6).toFixed(0)}M`;
                            return compactNumber(v);
                        },
                        font: { size: 11 }
                    },
                    stacked: false,
                }
            }
        }
    });
}

// ── 체인별 넷플로우 수평 바 차트 ──
export function renderNetFlowBar(canvasId, chainFlows) {
    destroyChart(canvasId);
    const canvas = document.getElementById(canvasId);
    if (!canvas || !chainFlows || chainFlows.length === 0) return;

    const sorted = [...chainFlows].sort((a, b) => b.summary.netFlow - a.summary.netFlow);
    const labels = sorted.map(cf => cf.chain);
    const values = sorted.map(cf => cf.summary.netFlow);
    const bgColors = values.map(v =>
        v >= 0 ? 'rgba(0, 212, 170, 0.75)' : 'rgba(255, 107, 107, 0.75)'
    );
    const borderColors = values.map(v =>
        v >= 0 ? '#00D4AA' : '#FF6B6B'
    );

    chartInstances[canvasId] = new Chart(canvas, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: '14일 순유입',
                data: values,
                backgroundColor: bgColors,
                borderColor: borderColors,
                borderWidth: 1,
                borderRadius: 6,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            indexAxis: 'y',
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (ctx) => {
                            const val = ctx.parsed.x;
                            const sign = val >= 0 ? '유입 ' : '유출 ';
                            return `${sign}${formatCurrency(Math.abs(val))}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: {
                        callback: (v) => {
                            const abs = Math.abs(v);
                            if (abs >= 1e9) return `${(v / 1e9).toFixed(1)}B`;
                            if (abs >= 1e6) return `${(v / 1e6).toFixed(0)}M`;
                            return compactNumber(v);
                        },
                        font: { size: 11 }
                    }
                },
                y: {
                    grid: { display: false },
                    ticks: { font: { size: 13, weight: 'bold' } }
                }
            }
        }
    });
}
