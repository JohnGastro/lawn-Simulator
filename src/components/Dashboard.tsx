import React from 'react';
import { Card } from './ui/Card';
import type { SimulationResult, LoanParams } from '../utils/mortgage';
import { motion } from 'framer-motion';

interface DashboardProps {
    result: SimulationResult;
    params: LoanParams;
}

export const Dashboard: React.FC<DashboardProps> = ({ result, params }) => {
    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(val);
    };

    return (
        <div className="space-y-6">
            <Card title="返済プラン概要" className="bg-gradient-to-br from-white/80 to-blue-50/80 border-blue-200">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                    <div className="space-y-2">
                        <p className="text-gray-500 text-sm">毎月のお支払い</p>
                        <motion.div
                            key={result.monthlyPayment}
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="text-4xl sm:text-5xl font-bold text-primary-700 tracking-tight"
                        >
                            {formatCurrency(result.monthlyPayment)}
                            <span className="text-lg text-gray-400 font-normal ml-2">/月</span>
                        </motion.div>
                    </div>

                    {result.bonusPayment > 0 && (
                        <div className="space-y-2 p-4 bg-white/60 rounded-xl border border-white/40">
                            <p className="text-gray-500 text-sm">ボーナス月加算 (年2回)</p>
                            <div className="text-2xl font-bold text-gray-800">
                                + {formatCurrency(result.bonusPayment)}
                                <span className="text-sm font-normal text-gray-400 ml-1">/回</span>
                            </div>
                        </div>
                    )}
                </div>

                <div className="mt-8 pt-6 border-t border-gray-200/50 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                    <div>
                        <p className="text-xs text-gray-500 mb-1">総支払額</p>
                        <p className="font-semibold text-gray-800">{formatCurrency(result.totalPayment)}</p>
                    </div>
                    <div>
                        <p className="text-xs text-gray-500 mb-1">利息総額</p>
                        <p className="font-semibold text-gray-800">{formatCurrency(result.totalInterest)}</p>
                    </div>
                    <div>
                        <p className="text-xs text-gray-500 mb-1">諸経費</p>
                        <p className="font-semibold text-gray-800">{formatCurrency(result.closingCosts)}</p>
                    </div>
                    <div>
                        <p className="text-xs text-gray-500 mb-1">総費用</p>
                        <p className="font-bold text-primary-700">{formatCurrency(result.totalCost)}</p>
                    </div>
                    <div>
                        <p className="text-xs text-gray-500 mb-1">月々払い元本</p>
                        <p className="font-medium text-gray-600">{formatCurrency(result.monthlyPrincipal)}</p>
                    </div>
                    <div>
                        <p className="text-xs text-gray-500 mb-1">ボーナス払い元本</p>
                        <p className="font-medium text-gray-600">{formatCurrency(result.bonusPrincipal)}</p>
                    </div>
                </div>
            </Card>

            {/* 諸経費詳細 */}
            {params.closingCostItems && params.closingCostItems.length > 0 && (
                <Card title="諸経費内訳" className="bg-gradient-to-br from-white/80 to-green-50/80 border-green-200">
                    <div className="space-y-2">
                        {params.closingCostItems.map((item) => (
                            <div key={item.id} className="flex justify-between items-center p-3 bg-white/60 rounded-lg border border-white/40">
                                <span className="text-sm text-gray-700">{item.name || '(項目名未入力)'}</span>
                                <span className="font-semibold text-gray-800">{formatCurrency(item.amount)}</span>
                            </div>
                        ))}
                        <div className="flex justify-between items-center pt-2 mt-2 border-t border-gray-200/50">
                            <span className="font-bold text-gray-800">合計</span>
                            <span className="font-bold text-lg text-primary-700">{formatCurrency(result.closingCosts)}</span>
                        </div>
                    </div>
                </Card>
            )}
        </div>
    );
};
