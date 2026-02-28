import React, { useState, useMemo } from 'react';
import { Card } from './ui/Card';
import type { LoanParams, SimulationResult } from '../utils/mortgage';
import { getRemainingBalance, getTotalPaymentUpToYears } from '../utils/mortgage';
import { motion } from 'framer-motion';
import { TrendingUp, Home, Calculator } from 'lucide-react';

interface RentalYieldCardProps {
    params: LoanParams;
    result: SimulationResult;
}

export const RentalYieldCard: React.FC<RentalYieldCardProps> = ({ params, result }) => {
    const [monthlyRent, setMonthlyRent] = useState<number>(0);
    const [yearsToSell, setYearsToSell] = useState<number>(10);
    const [salePrice, setSalePrice] = useState<number>(0);
    const [saleCost, setSaleCost] = useState<number>(0);

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(val);
    };

    // 投資総額 = 借入金額（物件購入に必要な初期投資額）
    const totalInvestment = useMemo(() => {
        return params.principal;
    }, [params.principal]);

    // 年間家賃収入
    const annualRent = useMemo(() => {
        return monthlyRent * 12;
    }, [monthlyRent]);

    // 利回り計算（表面利回り）- 物件価格（借入金額）ベースで計算
    const yieldRate = useMemo(() => {
        if (params.principal === 0) return 0;
        return (annualRent / params.principal) * 100;
    }, [annualRent, params.principal]);

    // 月々の返済額との比較
    const monthlyPayment = result.monthlyPayment;
    const cashFlow = monthlyRent - monthlyPayment;

    // 売却関連の計算
    const remainingBalance = useMemo(() =>
        getRemainingBalance(result, yearsToSell),
        [result, yearsToSell]
    );

    // n年間の返済額累積
    const totalPaymentUpToYears = useMemo(() =>
        getTotalPaymentUpToYears(result, yearsToSell),
        [result, yearsToSell]
    );

    // n年間のキャッシュフロー累計（CF累計）
    const totalCashFlow = useMemo(() => {
        return cashFlow * 12 * yearsToSell;
    }, [cashFlow, yearsToSell]);

    // 売却手取り（売却価格 − 残債 − 売却費用）
    const saleNetProceeds = useMemo(() => {
        if (salePrice === 0) return 0;
        return salePrice - remainingBalance - saleCost;
    }, [salePrice, remainingBalance, saleCost]);

    // 総合収益 = CF累計 + 売却手取り（売却手取りが+の場合は足し、-の場合は引く）
    const totalReturn = useMemo(() => {
        if (saleNetProceeds >= 0) {
            return totalCashFlow + saleNetProceeds;
        } else {
            return totalCashFlow - Math.abs(saleNetProceeds);
        }
    }, [totalCashFlow, saleNetProceeds]);

    // 総合利回り（CF累計 + 売却手取り）÷ 投資総額（借入金額）
    const totalYieldRate = useMemo(() => {
        if (totalInvestment === 0) return 0;
        const totalIncome = totalCashFlow + saleNetProceeds;
        return (totalIncome / totalInvestment) * 100;
    }, [totalCashFlow, saleNetProceeds, totalInvestment]);

    // 年率換算の総合利回り
    const annualizedYieldRate = useMemo(() => {
        if (yearsToSell === 0 || totalInvestment === 0) return 0;
        const totalIncome = totalCashFlow + saleNetProceeds;
        const totalReturnRate = totalIncome / totalInvestment;
        // 年率換算: (1 + 総利回り)^(1/年数) - 1
        return (Math.pow(1 + totalReturnRate, 1 / yearsToSell) - 1) * 100;
    }, [totalCashFlow, saleNetProceeds, totalInvestment, yearsToSell]);

    return (
        <Card 
            title="利回り・売却シミュレーション" 
            className="bg-gradient-to-br from-white/80 to-purple-50/80 border-purple-200"
        >
            <div className="space-y-6">
                {/* 月額家賃入力 */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        月額家賃
                    </label>
                    <div className="relative">
                        <input
                            type="number"
                            value={monthlyRent === 0 ? '' : monthlyRent}
                            onChange={(e) => {
                                const value = e.target.value === '' ? 0 : Number(e.target.value) || 0;
                                setMonthlyRent(value);
                            }}
                            onFocus={(e) => {
                                if (monthlyRent === 0) {
                                    e.target.value = '';
                                }
                            }}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-lg font-semibold"
                            min="0"
                            step="1000"
                            placeholder="0"
                            style={{ color: monthlyRent === 0 ? '#9ca3af' : undefined }}
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">円/月</span>
                    </div>
                </div>

                {/* 売却時期の選択 */}
                <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 flex items-center gap-2">
                        <Home size={16} />
                        売却時期: {yearsToSell}年後
                    </label>
                    <input
                        type="range"
                        min="1"
                        max={params.years}
                        value={yearsToSell}
                        onChange={(e) => setYearsToSell(Number(e.target.value))}
                        className="w-full h-2 bg-purple-100 rounded-lg appearance-none cursor-pointer accent-purple-500"
                    />
                    <div className="flex justify-between text-xs text-gray-400">
                        <span>1年後</span>
                        <span>{Math.floor(params.years / 2)}年後</span>
                        <span>{params.years}年後</span>
                    </div>
                </div>

                {/* 売却価格入力 */}
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                            <Calculator size={16} />
                            売却価格 (万円)
                        </label>
                        <div className="relative">
                            <input
                                type="number"
                                value={salePrice === 0 ? '' : salePrice / 10000}
                                onChange={(e) => {
                                    const value = e.target.value === '' ? 0 : Number(e.target.value) * 10000;
                                    setSalePrice(value);
                                }}
                                onFocus={(e) => {
                                    if (salePrice === 0) {
                                        e.target.value = '';
                                    }
                                }}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-lg font-semibold"
                                placeholder="0"
                                style={{ color: salePrice === 0 ? '#9ca3af' : undefined }}
                            />
                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">万円</span>
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            売却費用 (万円)
                        </label>
                        <div className="relative">
                            <input
                                type="number"
                                value={saleCost === 0 ? '' : saleCost / 10000}
                                onChange={(e) => {
                                    const value = e.target.value === '' ? 0 : Number(e.target.value) * 10000;
                                    setSaleCost(value);
                                }}
                                onFocus={(e) => {
                                    if (saleCost === 0) {
                                        e.target.value = '';
                                    }
                                }}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-lg font-semibold"
                                placeholder="0"
                                style={{ color: saleCost === 0 ? '#9ca3af' : undefined }}
                            />
                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">万円</span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                            仲介手数料、登記費用など
                        </p>
                    </div>
                    {salePrice > 0 && (
                        <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                            <p className="text-xs text-gray-600 mb-1">売却計算</p>
                            <div className="space-y-1 text-xs">
                                <div className="flex justify-between">
                                    <span className="text-gray-600">売却価格</span>
                                    <span className="font-medium">{formatCurrency(salePrice)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">残債</span>
                                    <span className="font-medium">-{formatCurrency(remainingBalance)}</span>
                                </div>
                                {saleCost > 0 && (
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">売却費用</span>
                                        <span className="font-medium">-{formatCurrency(saleCost)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between pt-1 border-t border-gray-300">
                                    <span className="font-medium text-gray-700">売却手取り</span>
                                    <span className={`font-bold ${saleNetProceeds >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        {saleNetProceeds >= 0 ? '+' : ''}{formatCurrency(saleNetProceeds)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* 利回り表示 */}
                <div className="bg-white/60 rounded-xl p-6 border border-white/40">
                    <div className="space-y-4">
                        {/* 表面利回り */}
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <TrendingUp className="w-5 h-5 text-purple-600" />
                                <span className="text-sm text-gray-600">表面利回り（年率）</span>
                            </div>
                            <motion.div
                                key={yieldRate}
                                initial={{ scale: 0.9, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                className="text-3xl font-bold text-purple-700"
                            >
                                {yieldRate.toFixed(2)}%
                            </motion.div>
                        </div>

                        {/* 総合利回り（売却含む） */}
                        {(salePrice > 0 || monthlyRent > 0) && (
                            <div className="pt-4 border-t border-gray-200/50">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-sm font-medium text-gray-700">総合利回り（{yearsToSell}年間）</span>
                                    <motion.div
                                        key={totalYieldRate}
                                        initial={{ scale: 0.9, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        className="text-2xl font-bold text-purple-800"
                                    >
                                        {totalYieldRate.toFixed(2)}%
                                    </motion.div>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-xs text-gray-500">年率換算</span>
                                    <span className="text-lg font-semibold text-purple-700">
                                        {annualizedYieldRate.toFixed(2)}%
                                    </span>
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-200/50">
                            <div>
                                <p className="text-xs text-gray-500 mb-1">年間家賃収入</p>
                                <p className="font-semibold text-gray-800">{formatCurrency(annualRent)}</p>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 mb-1">投資総額</p>
                                <p className="font-semibold text-gray-800">{formatCurrency(totalInvestment)}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 総合収益サマリー */}
                {(salePrice > 0 || monthlyRent > 0) && (
                    <div className="bg-white/60 rounded-xl p-6 border border-white/40">
                        <p className="text-sm font-medium text-gray-700 mb-4">{yearsToSell}年間の総合収益</p>
                        <div className="space-y-3">
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-600">CF累計（{yearsToSell}年間）</span>
                                <span className={`font-semibold ${totalCashFlow >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                    {totalCashFlow >= 0 ? '+' : ''}{formatCurrency(totalCashFlow)}
                                </span>
                            </div>
                            {salePrice > 0 && (
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600">売却手取り</span>
                                    <span className={`font-semibold ${saleNetProceeds >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        {saleNetProceeds >= 0 ? '+' : ''}{formatCurrency(saleNetProceeds)}
                                    </span>
                                </div>
                            )}
                            <div className="pt-3 border-t-2 border-gray-300">
                                <div className="flex justify-between">
                                    <span className="text-sm font-medium text-gray-700">総合収益</span>
                                    <motion.div
                                        key={totalReturn}
                                        initial={{ scale: 0.9, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        className={`text-xl font-bold ${totalReturn >= 0 ? 'text-green-600' : 'text-red-600'}`}
                                    >
                                        {totalReturn >= 0 ? '+' : ''}{formatCurrency(totalReturn)}
                                    </motion.div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* キャッシュフロー */}
                <div className="bg-white/60 rounded-xl p-4 border border-white/40">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-xs text-gray-500 mb-1">月々のキャッシュフロー</p>
                            <p className="text-sm text-gray-600">
                                家賃収入: {formatCurrency(monthlyRent)} - 返済額: {formatCurrency(monthlyPayment)}
                            </p>
                        </div>
                        <motion.div
                            key={cashFlow}
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className={`text-2xl font-bold ${cashFlow >= 0 ? 'text-green-600' : 'text-red-600'}`}
                        >
                            {cashFlow >= 0 ? '+' : ''}{formatCurrency(cashFlow)}
                        </motion.div>
                    </div>
                </div>

                {/* 投資総額の内訳 */}
                <div className="pt-4 border-t border-gray-200/50">
                    <p className="text-xs text-gray-500 mb-2">投資総額の内訳</p>
                    <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-600">借入金額</span>
                            <span className="font-medium text-gray-800">{formatCurrency(params.principal)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-600">諸経費</span>
                            <span className="font-medium text-gray-800">
                                {formatCurrency((params.closingCostItems || []).reduce((sum, item) => sum + item.amount, 0))}
                            </span>
                        </div>
                        {(params.constructionCostItems || []).length > 0 && (
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-600">建築費</span>
                                <span className="font-medium text-gray-800">
                                    {formatCurrency((params.constructionCostItems || []).reduce((sum, item) => sum + item.amount, 0))}
                                </span>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </Card>
    );
};
