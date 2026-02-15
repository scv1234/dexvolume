const DEFILLAMA_BASE = 'https://api.llama.fi';

// ── DefiLlama: 전체 DEX 볼륨 개요 (프로토콜 목록 포함) ──
export async function fetchDexOverview() {
    const res = await fetch(
        `${DEFILLAMA_BASE}/overview/dexs?excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true&dataType=dailyVolume`
    );
    if (!res.ok) throw new Error(`DEX overview fetch failed: ${res.status}`);
    return res.json();
}

// ── DefiLlama: 일별 히스토리 차트 데이터 ──
export async function fetchDexHistory() {
    const res = await fetch(
        `${DEFILLAMA_BASE}/overview/dexs?excludeTotalDataChart=false&excludeTotalDataChartBreakdown=true&dataType=dailyVolume`
    );
    if (!res.ok) throw new Error(`DEX history fetch failed: ${res.status}`);
    return res.json();
}

// ── DefiLlama: 특정 체인의 DEX 볼륨 ──
export async function fetchChainDexVolume(chain) {
    const res = await fetch(
        `${DEFILLAMA_BASE}/overview/dexs/${chain}?excludeTotalDataChart=false&excludeTotalDataChartBreakdown=true&dataType=dailyVolume`
    );
    if (!res.ok) throw new Error(`Chain ${chain} fetch failed: ${res.status}`);
    return res.json();
}

// ── 전체 시장 데이터 (CoinGecko 대안으로 DefiLlama 활용 또는 직접) ──
export async function fetchMarketGlobal() {
    try {
        const res = await fetch('https://api.coingecko.com/api/v3/global');
        if (!res.ok) throw new Error('CoinGecko failed');
        const data = await res.json();
        return {
            totalMarketCap: data.data.total_market_cap.usd,
            totalVolume: data.data.total_volume.usd,
            btcDominance: data.data.market_cap_percentage.btc,
            ethDominance: data.data.market_cap_percentage.eth,
            marketCapChange24h: data.data.market_cap_change_percentage_24h_usd,
        };
    } catch (e) {
        // CoinGecko 제한 시 대체 데이터
        console.warn('CoinGecko API 제한, 대체 데이터 사용:', e);
        return {
            totalMarketCap: 2.47e12,
            totalVolume: 94e9,
            btcDominance: 56.4,
            ethDominance: 11.2,
            marketCapChange24h: 1.2,
        };
    }
}

// ── ETF 유출입 데이터 (모의 데이터 - 추후 실제 API 교체) ──
export function getEtfData() {
    // 2026년 2월 실제 트렌드 기반 모의 데이터
    return {
        btc: {
            name: 'Bitcoin ETF',
            weeklyTotal: -375.1,
            dailyData: [
                { date: '2/7', flow: -89.2, label: '2월 7일' },
                { date: '2/8', flow: -122.5, label: '2월 8일' },
                { date: '2/9', flow: 144.9, label: '2월 9일' },
                { date: '2/10', flow: 167.0, label: '2월 10일' },
                { date: '2/11', flow: -201.3, label: '2월 11일' },
                { date: '2/12', flow: -289.2, label: '2월 12일' },
                { date: '2/13', flow: 15.2, label: '2월 13일' },
            ],
        },
        eth: {
            name: 'Ethereum ETF',
            weeklyTotal: -161.15,
            dailyData: [
                { date: '2/7', flow: -32.1, label: '2월 7일' },
                { date: '2/8', flow: -45.8, label: '2월 8일' },
                { date: '2/9', flow: 57.0, label: '2월 9일' },
                { date: '2/10', flow: 13.82, label: '2월 10일' },
                { date: '2/11', flow: -129.0, label: '2월 11일' },
                { date: '2/12', flow: -113.1, label: '2월 12일' },
                { date: '2/13', flow: 10.26, label: '2월 13일' },
            ],
        },
    };
}

// ── 4대 체인 볼륨 데이터 추출 ──
export function extractChainVolumes(overview) {
    const targetChains = ['Solana', 'Ethereum', 'BSC', 'Base'];
    const protocols = overview.protocols || [];
    const chainVolumes = {};

    for (const chain of targetChains) {
        chainVolumes[chain] = { total24h: 0, total7d: 0, total30d: 0 };
    }

    for (const protocol of protocols) {
        const breakdown24h = protocol.breakdown24h;
        const breakdown30d = protocol.breakdown30d;

        if (breakdown24h) {
            for (const [chainKey, dexes] of Object.entries(breakdown24h)) {
                const normalizedChain = normalizeChainName(chainKey);
                if (chainVolumes[normalizedChain]) {
                    for (const vol of Object.values(dexes)) {
                        if (typeof vol === 'number') {
                            chainVolumes[normalizedChain].total24h += vol;
                        }
                    }
                }
            }
        }
        if (breakdown30d) {
            for (const [chainKey, dexes] of Object.entries(breakdown30d)) {
                const normalizedChain = normalizeChainName(chainKey);
                if (chainVolumes[normalizedChain]) {
                    for (const vol of Object.values(dexes)) {
                        if (typeof vol === 'number') {
                            chainVolumes[normalizedChain].total30d += vol;
                        }
                    }
                }
            }
        }
    }

    return chainVolumes;
}

function normalizeChainName(key) {
    const map = {
        solana: 'Solana',
        ethereum: 'Ethereum',
        bsc: 'BSC',
        base: 'Base',
    };
    return map[key.toLowerCase()] || key;
}

// ── 체인별 브리지 볼륨 (자금 유입/유출) ──
const BRIDGE_BASE = 'https://bridges.llama.fi';
const FLOW_CHAINS = ['Ethereum', 'Arbitrum', 'BSC', 'Base', 'Solana'];

export async function fetchChainBridgeVolume(chain) {
    const now = Math.floor(Date.now() / 1000);
    const start = now - 15 * 86400; // 15일 전 (14일 데이터 확보)
    try {
        const res = await fetch(
            `${BRIDGE_BASE}/bridgevolume/${chain}?starttimestamp=${start}&endtimestamp=${now}`
        );
        if (!res.ok) throw new Error(`Bridge volume ${chain}: ${res.status}`);
        const raw = await res.json();
        // 최근 14일만 추출
        return raw
            .slice(-14)
            .map((d) => ({
                date: Number(d.date),
                depositUSD: d.depositUSD || 0,
                withdrawUSD: d.withdrawUSD || 0,
                netFlow: (d.depositUSD || 0) - (d.withdrawUSD || 0),
            }));
    } catch (e) {
        console.warn(`Bridge volume fetch failed for ${chain}:`, e);
        return [];
    }
}

export async function fetchMultiChainFlows(chains = FLOW_CHAINS) {
    const results = await Promise.allSettled(
        chains.map(async (chain) => {
            const data = await fetchChainBridgeVolume(chain);
            const totalDeposit = data.reduce((s, d) => s + d.depositUSD, 0);
            const totalWithdraw = data.reduce((s, d) => s + d.withdrawUSD, 0);
            const netFlow = totalDeposit - totalWithdraw;
            return {
                chain,
                data,
                summary: {
                    totalDeposit,
                    totalWithdraw,
                    netFlow,
                    avgDailyNet: data.length > 0 ? netFlow / data.length : 0,
                },
            };
        })
    );
    return results
        .filter((r) => r.status === 'fulfilled')
        .map((r) => r.value);
}

export { FLOW_CHAINS };
