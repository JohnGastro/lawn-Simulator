import React, { useState, useMemo } from 'react';
import { Card } from './ui/Card';
import type { SimulationResult } from '../utils/mortgage';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface RepaymentScheduleProps {
    result: SimulationResult;
}

export const RepaymentSchedule: React.FC<RepaymentScheduleProps> = ({ result }) => {
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 12; // 1年分（12ヶ月）ずつ表示

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY', maximumFractionDigits: 0 }).format(val);
    };

    const formatMonth = (month: number) => {
        return month % 12 === 0 ? 12 : month % 12;
    };

    // ページネーション計算
    const totalPages = Math.ceil(result.schedule.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentSchedule = result.schedule.slice(startIndex, endIndex);

    // 年ごとにグループ化して表示用データを作成
    const groupedSchedule = useMemo(() => {
        const groups: { year: number; items: typeof result.schedule }[] = [];
        let currentYear = 0;
        let currentGroup: typeof result.schedule = [];

        result.schedule.forEach((item) => {
            if (item.year !== currentYear) {
                if (currentGroup.length > 0) {
                    groups.push({ year: currentYear, items: currentGroup });
                }
                currentYear = item.year;
                currentGroup = [item];
            } else {
                currentGroup.push(item);
            }
        });
        if (currentGroup.length > 0) {
            groups.push({ year: currentYear, items: currentGroup });
        }
        return groups;
    }, [result.schedule]);

    return (
        <Card title="返済予定表" className="bg-gradient-to-br from-white/80 to-purple-50/80 border-purple-200">
            <div className="space-y-4">
                {/* ページネーションコントロール */}
                <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-600">
                        {startIndex + 1}〜{Math.min(endIndex, result.schedule.length)}件 / 全{result.schedule.length}件
                        <span className="ml-2 text-gray-400">
                            ({currentPage} / {totalPages}ページ)
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                            disabled={currentPage === 1}
                            className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronLeft size={20} />
                        </button>
                        <span className="text-sm text-gray-600 min-w-[80px] text-center">
                            {currentPage} / {totalPages}
                        </span>
                        <button
                            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                            disabled={currentPage === totalPages}
                            className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronRight size={20} />
                        </button>
                    </div>
                </div>

                {/* 返済予定表 */}
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-100 text-gray-700 font-semibold sticky top-0">
                            <tr>
                                <th className="p-3 text-left rounded-l-lg">年/月</th>
                                <th className="p-3 text-right">支払額</th>
                                <th className="p-3 text-right">元本</th>
                                <th className="p-3 text-right">利息</th>
                                <th className="p-3 text-right rounded-r-lg">残高</th>
                            </tr>
                        </thead>
                        <tbody>
                            {currentSchedule.map((item) => (
                                <tr
                                    key={item.month}
                                    className={`border-b border-gray-100 hover:bg-gray-50/50 transition-colors ${
                                        item.isBonusMonth ? 'bg-orange-50/50' : ''
                                    }`}
                                >
                                    <td className="p-3">
                                        <div className="flex items-center gap-2">
                                            <span>{item.year}年 {formatMonth(item.month)}月</span>
                                            {item.isBonusMonth && (
                                                <span className="px-2 py-0.5 text-xs bg-orange-100 text-orange-700 rounded">
                                                    ボーナス
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="p-3 text-right font-medium">
                                        {formatCurrency(item.payment)}
                                    </td>
                                    <td className="p-3 text-right text-gray-700">
                                        {formatCurrency(item.principal)}
                                    </td>
                                    <td className="p-3 text-right text-gray-600">
                                        {formatCurrency(item.interest)}
                                    </td>
                                    <td className="p-3 text-right font-semibold text-gray-800">
                                        {formatCurrency(item.balance)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* 年ごとのサマリー（オプション） */}
                <div className="pt-4 border-t border-gray-200">
                    <details className="cursor-pointer">
                        <summary className="text-sm font-medium text-gray-700 hover:text-gray-900">
                            年ごとのサマリーを表示
                        </summary>
                        <div className="mt-4 space-y-3">
                            {groupedSchedule.map((group) => {
                                const yearPayment = group.items.reduce((sum, item) => sum + item.payment, 0);
                                const yearPrincipal = group.items.reduce((sum, item) => sum + item.principal, 0);
                                const yearInterest = group.items.reduce((sum, item) => sum + item.interest, 0);
                                const endBalance = group.items[group.items.length - 1].balance;

                                return (
                                    <div key={group.year} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="font-semibold text-gray-800">{group.year}年</span>
                                            <span className="text-xs text-gray-500">
                                                残高: {formatCurrency(endBalance)}
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-3 gap-4 text-xs">
                                            <div>
                                                <span className="text-gray-500">支払額合計</span>
                                                <p className="font-semibold text-gray-800">{formatCurrency(yearPayment)}</p>
                                            </div>
                                            <div>
                                                <span className="text-gray-500">元本返済</span>
                                                <p className="font-semibold text-gray-700">{formatCurrency(yearPrincipal)}</p>
                                            </div>
                                            <div>
                                                <span className="text-gray-500">利息</span>
                                                <p className="font-semibold text-gray-600">{formatCurrency(yearInterest)}</p>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </details>
                </div>
            </div>
        </Card>
    );
};




