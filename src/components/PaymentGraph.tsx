import React from 'react';
import { Card } from './ui/Card';
import type { SimulationResult } from '../utils/mortgage';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface PaymentGraphProps {
    result: SimulationResult;
}

export const PaymentGraph: React.FC<PaymentGraphProps> = ({ result }) => {
    // データを間引きしてパフォーマンス向上 (最大50点くらいにする)
    const data = result.schedule.filter((_, idx) => idx % 12 === 0 || idx === result.schedule.length - 1).map(item => ({
        year: item.year,
        balance: item.balance,
        paidPrincipal: result.schedule[0].balance - item.balance, // 簡易計算: 初期残高 - 現在残高
    }));

    const formatYAxis = (val: number) => {
        return (val / 10000).toLocaleString() + '万';
    };

    return (
        <Card title="返済推移グラフ" delay={0.4}>
            <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                        data={data}
                        margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                    >
                        <defs>
                            <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.8} />
                                <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="year" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                        <YAxis tickFormatter={formatYAxis} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} width={60} />
                        <Tooltip
                            formatter={(value: any) => [new Intl.NumberFormat('ja-JP').format(value) + '円', "残高"]}
                            labelFormatter={(label) => `${label}年目`}
                        />
                        <Area
                            type="monotone"
                            dataKey="balance"
                            stroke="#0ea5e9"
                            fillOpacity={1}
                            fill="url(#colorBalance)"
                            name="残高"
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </Card>
    );
};
