import React, { useMemo, useState } from 'react';
import { Card } from './ui/Card';
import { getRemainingBalance, getTotalPaymentUpToYears } from '../utils/mortgage';
import type { SimulationResult } from '../utils/mortgage';
import { TrendingUp, Home, Calculator } from 'lucide-react';

interface ExitSimulationCardProps {
    result: SimulationResult;
    yearsToSell: number;
    onYearsChange: (years: number) => void;
    maxYears: number;
}

export const ExitSimulationCard: React.FC<ExitSimulationCardProps> = ({
    result, yearsToSell, onYearsChange, maxYears
}) => {
    const [salePrice, setSalePrice] = useState<number | ''>('');

    const remainingBalance = useMemo(() =>
        getRemainingBalance(result, yearsToSell),
        [result, yearsToSell]
    );

    const totalPaymentUpToYears = useMemo(() =>
        getTotalPaymentUpToYears(result, yearsToSell),
        [result, yearsToSell]
    );

    const netProceeds = useMemo(() => {
        if (salePrice === '' || salePrice === 0) return null;
        return salePrice - remainingBalance;
    }, [salePrice, remainingBalance]);

    const effectiveRent = useMemo(() => {
        if (netProceeds === null) return null;
        // 実質家賃を計算（手残りがプラスの場合は手残り分を差し引く）
        const totalMonths = yearsToSell * 12;
        // 損失分（マイナスの場合は損失、プラスの場合は手残りを差し引く）
        const adjustment = netProceeds < 0 ? Math.abs(netProceeds) : -netProceeds;
        return totalPaymentUpToYears + adjustment;
    }, [netProceeds, totalPaymentUpToYears, yearsToSell]);

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY', maximumFractionDigits: 0 }).format(val);
    };

    const formatCurrencyShort = (val: number) => {
        if (val >= 100000000) {
            return `${(val / 100000000).toFixed(1)}億円`;
        } else if (val >= 10000) {
            return `${(val / 10000).toFixed(0)}万円`;
        }
        return formatCurrency(val);
    };

    return (
        <Card title="売却シミュレーション (n年後の残債)" className="bg-gradient-to-br from-white to-orange-50 border-orange-100" delay={0.3}>
            <div className="space-y-6">
                <div className="space-y-2">
                    <div className="flex justify-between items-center text-sm font-medium text-gray-700">
                        <span className="flex items-center gap-2"><Home size={16} /> 売却時期: {yearsToSell}年後</span>
                    </div>
                    <input
                        type="range"
                        min="1"
                        max={maxYears}
                        value={yearsToSell}
                        onChange={(e) => onYearsChange(Number(e.target.value))}
                        className="w-full h-2 bg-orange-100 rounded-lg appearance-none cursor-pointer accent-orange-500"
                    />
                    <div className="flex justify-between text-xs text-gray-400">
                        <span>1年後</span>
                        <span>{Math.floor(maxYears / 2)}年後</span>
                        <span>{maxYears}年後</span>
                    </div>
                </div>

                <div className="p-4 bg-white/80 rounded-xl border border-orange-200 shadow-sm">
                    <p className="text-gray-500 text-sm mb-1">損益分岐点 (残債額)</p>
                    <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-bold text-orange-600">{formatCurrency(remainingBalance)}</span>
                        <span className="text-sm text-gray-600">以下に減っています</span>
                    </div>
                    <p className="text-xs text-orange-700 mt-2 flex items-start gap-1">
                        <TrendingUp size={14} className="mt-0.5" />
                        <span>この金額以上で売却できれば、手元に現金が残ります (諸経費除く)</span>
                    </p>
                </div>

                <div className="space-y-3">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                            <Calculator size={16} />
                            仮想売却金額 (万円)
                        </label>
                        <div className="relative">
                            <input
                                type="number"
                                value={salePrice === '' || salePrice === 0 ? '' : salePrice / 10000}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    if (value === '') {
                                        setSalePrice(0);
                                    } else {
                                        setSalePrice(Number(value) * 10000);
                                    }
                                }}
                                onFocus={(e) => {
                                    if (salePrice === 0) {
                                        e.target.value = '';
                                    }
                                }}
                                className="input-field pr-8 text-lg font-semibold"
                                placeholder="0"
                                style={{ color: (salePrice === '' || salePrice === 0) ? '#9ca3af' : undefined }}
                            />
                            <span className="absolute right-3 top-2.5 text-gray-400 text-sm">万円</span>
                        </div>
                    </div>

                    {salePrice !== '' && salePrice > 0 && (
                        <div className="space-y-3">
                            <div className={`p-4 rounded-xl border shadow-sm ${
                                netProceeds && netProceeds > 0 
                                    ? 'bg-green-50 border-green-200' 
                                    : netProceeds && netProceeds < 0
                                    ? 'bg-red-50 border-red-200'
                                    : 'bg-yellow-50 border-yellow-200'
                            }`}>
                                <p className="text-sm font-medium text-gray-700 mb-2">売却後の手残り</p>
                                <div className="flex items-baseline gap-2">
                                    <span className={`text-2xl font-bold ${
                                        netProceeds && netProceeds > 0 
                                            ? 'text-green-600' 
                                            : netProceeds && netProceeds < 0
                                            ? 'text-red-600'
                                            : 'text-yellow-600'
                                    }`}>
                                        {netProceeds !== null ? formatCurrency(netProceeds) : '-'}
                                    </span>
                                </div>
                                {netProceeds !== null && netProceeds < 0 && (
                                    <p className="text-xs text-red-700 mt-2">
                                        売却金額が残債を下回っています
                                    </p>
                                )}
                                {netProceeds !== null && netProceeds === 0 && (
                                    <p className="text-xs text-yellow-700 mt-2">
                                        売却金額と残債が同額です
                                    </p>
                                )}
                            </div>

                            {effectiveRent !== null && (
                                <div className="p-4 bg-blue-50 rounded-xl border border-blue-200 shadow-sm">
                                    <p className="text-sm font-medium text-gray-700 mb-2">実質的な家賃換算</p>
                                    <div className="space-y-1">
                                        <div className="flex items-baseline gap-2">
                                            <span className="text-xl font-bold text-blue-600">
                                                {formatCurrency(Math.floor(effectiveRent / (yearsToSell * 12)))}
                                            </span>
                                            <span className="text-sm text-gray-600">/月</span>
                                        </div>
                                        <p className="text-xs text-blue-700 mt-2">
                                            {yearsToSell}年間の総支払額{formatCurrencyShort(totalPaymentUpToYears)}
                                            {netProceeds !== null && netProceeds < 0 && (
                                                <>と売却時の損失{formatCurrencyShort(Math.abs(netProceeds))}を合わせると、</>
                                            )}
                                            {netProceeds !== null && netProceeds > 0 && (
                                                <>から売却時の手残り{formatCurrencyShort(netProceeds)}を差し引くと、</>
                                            )}
                                            実質的に月額{formatCurrencyShort(Math.floor(effectiveRent / (yearsToSell * 12)))}で住んだことになります
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </Card>
    );
};
