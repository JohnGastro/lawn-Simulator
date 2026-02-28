import { forwardRef } from 'react';
import type { SimulationResult, LoanParams } from '../../utils/mortgage';
import { getRemainingBalance } from '../../utils/mortgage';

interface PdfTemplateProps {
    result: SimulationResult;
    params: LoanParams;
    previewMode?: boolean; // プレビューモードの場合、スタイルを調整
}

export const PdfTemplate = forwardRef<HTMLDivElement, PdfTemplateProps>(({ result, params, previewMode = false }, ref) => {
    const formatCurrency = (val: number) => new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(val);
    const today = new Date().toLocaleDateString('ja-JP');

    const pageStyle = previewMode ? {
        position: 'relative' as const,
        backgroundColor: '#ffffff',
        color: '#1f2937',
        width: '100%', // 親コンテナの幅に合わせる
        height: '210mm', // A4横向きの高さに固定
        padding: '6mm',
        fontFamily: 'Noto Sans JP, sans-serif',
        lineHeight: '1.5',
        boxSizing: 'border-box' as const,
        marginBottom: '20px',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
        overflow: 'hidden' as const, // コンテンツがはみ出さないように
        display: 'flex' as const,
        flexDirection: 'column' as const,
    } : {
        position: 'fixed' as const,
        left: '-9999px',
        top: 0,
        visibility: 'visible' as const,
        opacity: 1,
        backgroundColor: '#ffffff',
        color: '#1f2937',
        width: '297mm', // A4横向きの幅
        minHeight: '210mm', // A4横向きの高さ
        padding: '6mm',
        fontFamily: 'Noto Sans JP, sans-serif',
        lineHeight: '1.5',
        boxSizing: 'border-box' as const
    };

    return (
        <div 
            ref={ref}
            style={previewMode ? {
                display: 'flex',
                flexDirection: 'column',
                width: '100%'
            } : {}}
        >
            {/* 1ページ目: 概要情報 */}
            <div 
                data-page="1"
                style={pageStyle}
            >
            {/* Header */}
            <div style={{ borderBottom: '2px solid #0284c7', paddingBottom: '6px', marginBottom: '8px', minHeight: '60px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#111827', margin: 0 }}>資金計画書</h1>
                    <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>作成日: {today}</p>
                </div>
                {params.customerName && (
                    <p style={{ fontSize: '14px', fontWeight: '600', color: '#374151', margin: '4px 0 0 0' }}>
                        {params.customerName}
                    </p>
                )}
                <p style={{ margin: '8px 0 0 0', fontSize: '10px', color: '#9ca3af', textAlign: 'center' }}>本シミュレーション結果は概算であり、実際の契約内容により異なる場合があります。</p>
            </div>

            {/* 上段: 借入情報まとめ | 月々の返済額 - 2列レイアウト */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '8px', marginBottom: '8px' }}>
                {/* 左側: 借入金額（大きく） + 借入条件 + その他サマリー */}
                <div style={{ backgroundColor: '#f9fafb', padding: '8px', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
                    {/* 借入金額 - 大きく表示 */}
                    <div style={{ textAlign: 'center', marginBottom: '6px', paddingBottom: '6px', borderBottom: '2px solid #e5e7eb' }}>
                        <p style={{ fontSize: '11px', color: '#6b7280', marginBottom: '3px', margin: 0 }}>借入金額</p>
                        <p style={{ fontSize: '28px', fontWeight: 'bold', color: '#111827', margin: 0, letterSpacing: '0.5px' }}>
                            {formatCurrency(params.principal)}
                        </p>
                    </div>

                    {/* 借入条件 */}
                    <div style={{ marginBottom: '6px', paddingBottom: '6px', borderBottom: '1px solid #e5e7eb' }}>
                        <h2 style={{ fontSize: '11px', fontWeight: 'bold', color: '#0369a1', marginBottom: '4px', paddingBottom: '2px' }}>借入条件</h2>
                        <dl style={{ margin: 0, padding: 0 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px', fontSize: '11px' }}>
                                <dt style={{ color: '#6b7280', margin: 0 }}>ローン</dt>
                                <dd style={{ fontWeight: '600', margin: 0, color: '#111827' }}>{params.loanType === 'flat35' ? 'フラット35' : '住宅ローン'}</dd>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px', fontSize: '11px' }}>
                                <dt style={{ color: '#6b7280', margin: 0 }}>金利</dt>
                                <dd style={{ fontWeight: '600', margin: 0, color: '#111827' }}>{params.interestRate}%</dd>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px', fontSize: '11px' }}>
                                <dt style={{ color: '#6b7280', margin: 0 }}>期間</dt>
                                <dd style={{ fontWeight: '600', margin: 0, color: '#111827' }}>{params.years}年</dd>
                            </div>
                            {params.bonusPaymentAmount && params.bonusPaymentAmount > 0 ? (
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
                                    <dt style={{ color: '#6b7280', margin: 0 }}>ボーナス</dt>
                                    <dd style={{ fontWeight: '600', margin: 0, color: '#111827' }}>{formatCurrency(params.bonusPaymentAmount)}</dd>
                                </div>
                            ) : null}
                        </dl>
                    </div>

                    {/* 総支払額と総費用 */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                        <div style={{ textAlign: 'center' }}>
                            <p style={{ fontSize: '9px', color: '#6b7280', marginBottom: '2px', margin: 0 }}>総支払額</p>
                            <p style={{ fontSize: '14px', fontWeight: 'bold', color: '#111827', margin: 0 }}>{formatCurrency(result.totalPayment)}</p>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                            <p style={{ fontSize: '9px', color: '#6b7280', marginBottom: '2px', margin: 0 }}>総費用</p>
                            <p style={{ fontSize: '14px', fontWeight: 'bold', color: '#111827', margin: 0 }}>{formatCurrency(result.totalCost)}</p>
                        </div>
                    </div>
                </div>

                {/* 右側: 月々の返済額 */}
                <div style={{ backgroundColor: '#eff6ff', padding: '8px', borderRadius: '6px', border: '2px solid #3b82f6', textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <p style={{ fontSize: '11px', color: '#1e40af', fontWeight: '600', marginBottom: '4px', margin: 0 }}>毎月の返済額</p>
                    <p style={{ fontSize: '28px', fontWeight: 'bold', color: '#1e3a8a', margin: '4px 0', letterSpacing: '0.5px' }}>
                        {formatCurrency(result.monthlyPayment)}
                    </p>
                    {result.bonusPayment > 0 && (
                        <p style={{ fontSize: '11px', color: '#1e40af', marginTop: '4px', margin: 0 }}>
                            ボーナス月 +{formatCurrency(result.bonusPayment)}
                        </p>
                    )}
                </div>
            </div>

            {/* 売却シミュレーションと返済推移 - 2列レイアウト */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '6px' }}>
                {/* 売却シミュレーション */}
                <div style={{ maxWidth: '800px' }}>
                    <h2 style={{ fontSize: '13px', fontWeight: 'bold', color: '#ea580c', marginBottom: '3px', borderBottom: '2px solid #fed7aa', paddingBottom: '2px' }}>売却シミュレーション</h2>
                    <div style={{ backgroundColor: '#fff7ed', padding: '6px', borderRadius: '4px', border: '1px solid #fed7aa', boxSizing: 'border-box', overflow: 'hidden' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', boxSizing: 'border-box', width: '100%' }}>
                            {[5, 10, 15, 20].filter(years => years <= params.years).map(years => {
                                const balance = getRemainingBalance(result, years);
                                return (
                                    <div key={years} style={{ backgroundColor: '#ffffff', padding: '4px', borderRadius: '3px', border: '1px solid #fed7aa', textAlign: 'center', boxSizing: 'border-box', minWidth: 0, overflow: 'hidden' }}>
                                        <p style={{ fontSize: '10px', color: '#9a3412', marginBottom: '2px', margin: 0, fontWeight: '500', wordBreak: 'break-word' }}>{years}年後</p>
                                        <p style={{ fontSize: '12px', fontWeight: 'bold', color: '#ea580c', margin: 0, wordBreak: 'break-word', overflow: 'hidden', textOverflow: 'ellipsis' }}>{formatCurrency(balance)}</p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* 返済推移サマリー */}
                <div>
                    <h2 style={{ fontSize: '13px', fontWeight: 'bold', color: '#0369a1', marginBottom: '3px', borderBottom: '2px solid #bfdbfe', paddingBottom: '2px' }}>返済推移</h2>
                    <div style={{ backgroundColor: '#eff6ff', padding: '6px', borderRadius: '4px', border: '1px solid #bfdbfe' }}>
                        <table style={{ width: '100%', fontSize: '11px', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ borderBottom: '2px solid #bfdbfe' }}>
                                    <th style={{ padding: '2px 4px', textAlign: 'left', color: '#1e40af', fontWeight: '600' }}>年</th>
                                    <th style={{ padding: '2px 4px', textAlign: 'right', color: '#1e40af', fontWeight: '600' }}>残債</th>
                                    <th style={{ padding: '2px 4px', textAlign: 'right', color: '#1e40af', fontWeight: '600' }}>返済率</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(() => {
                                    const years = [5, 10, 15, 20, 25, 30].filter(y => y <= params.years);
                                    if (params.years % 5 !== 0 && !years.includes(params.years)) {
                                        years.push(params.years);
                                    }
                                    return years.slice(0, 5).map(years => {
                                        const balance = getRemainingBalance(result, years);
                                        const repaymentRate = ((params.principal - balance) / params.principal * 100).toFixed(1);
                                        return (
                                            <tr key={years} style={{ borderBottom: '1px solid #dbeafe' }}>
                                                <td style={{ padding: '2px 4px', color: '#1e40af', fontWeight: '500' }}>{years}年</td>
                                                <td style={{ padding: '2px 4px', textAlign: 'right', fontWeight: '600', color: '#1e40af', fontSize: '10px' }}>{formatCurrency(balance)}</td>
                                                <td style={{ padding: '2px 4px', textAlign: 'right', color: '#1e40af' }}>{repaymentRate}%</td>
                                            </tr>
                                        );
                                    });
                                })()}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* 諸経費内訳と建築費内訳 - 2列レイアウト */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', flex: 1, minHeight: 0 }}>
                {/* 諸経費内訳 */}
                {params.closingCostItems && params.closingCostItems.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                        <h2 style={{ fontSize: '11px', fontWeight: 'bold', color: '#166534', marginBottom: '1px', borderBottom: '1px solid #bbf7d0', paddingBottom: '1px' }}>諸経費内訳</h2>
                        <div style={{ backgroundColor: '#f0fdf4', padding: '2px', borderRadius: '2px', border: '1px solid #bbf7d0', flex: 1, minHeight: 0 }}>
                            <table style={{ width: '100%', fontSize: '11px', borderCollapse: 'collapse', lineHeight: '1.0' }}>
                                <thead>
                                    <tr style={{ borderBottom: '1px solid #bbf7d0' }}>
                                        <th style={{ padding: '1px 2px', textAlign: 'left', color: '#166534', fontWeight: '600' }}>項目</th>
                                        <th style={{ padding: '1px 2px', textAlign: 'right', color: '#166534', fontWeight: '600' }}>金額</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {params.closingCostItems.map((item, idx) => (
                                        <tr key={item.id} style={{ borderBottom: '0.5px solid #dcfce7', backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f0fdf4' }}>
                                            <td style={{ padding: '1px 2px', color: '#166534', fontSize: '11px', lineHeight: '1.0' }}>{item.name || '(未入力)'}</td>
                                            <td style={{ padding: '1px 2px', textAlign: 'right', fontWeight: '600', color: '#166534', fontSize: '11px', lineHeight: '1.0' }}>{formatCurrency(item.amount)}</td>
                                        </tr>
                                    ))}
                                    <tr style={{ borderTop: '1px solid #bbf7d0', backgroundColor: '#dcfce7' }}>
                                        <td style={{ padding: '2px', fontWeight: 'bold', color: '#166534', fontSize: '11px' }}>合計</td>
                                        <td style={{ padding: '2px', textAlign: 'right', fontWeight: 'bold', color: '#166534', fontSize: '11px' }}>{formatCurrency(result.closingCosts)}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* 建築費内訳 */}
                {params.constructionCostItems && params.constructionCostItems.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                        <h2 style={{ fontSize: '11px', fontWeight: 'bold', color: '#7c2d12', marginBottom: '1px', borderBottom: '1px solid #fed7aa', paddingBottom: '1px' }}>建築費内訳</h2>
                        <div style={{ backgroundColor: '#fff7ed', padding: '2px', borderRadius: '2px', border: '1px solid #fed7aa', flex: 1, minHeight: 0, height: '220px' }}>
                            <table style={{ width: '100%', fontSize: '11px', borderCollapse: 'collapse', lineHeight: '1.0' }}>
                                <thead>
                                    <tr style={{ borderBottom: '1px solid #fed7aa' }}>
                                        <th style={{ padding: '1px 2px', textAlign: 'left', color: '#7c2d12', fontWeight: '600' }}>項目</th>
                                        <th style={{ padding: '1px 2px', textAlign: 'right', color: '#7c2d12', fontWeight: '600' }}>金額</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {params.constructionCostItems.map((item, idx) => (
                                        <tr key={item.id} style={{ borderBottom: '0.5px solid #ffedd5', backgroundColor: idx % 2 === 0 ? '#ffffff' : '#fff7ed' }}>
                                            <td style={{ padding: '1px 2px', color: '#7c2d12', fontSize: '11px', lineHeight: '1.0' }}>{item.name || '(未入力)'}</td>
                                            <td style={{ padding: '1px 2px', textAlign: 'right', fontWeight: '600', color: '#7c2d12', fontSize: '11px', lineHeight: '1.0' }}>{formatCurrency(item.amount)}</td>
                                        </tr>
                                    ))}
                                    <tr style={{ borderTop: '1px solid #fed7aa', backgroundColor: '#ffedd5' }}>
                                        <td style={{ padding: '2px', fontWeight: 'bold', color: '#7c2d12', fontSize: '11px' }}>合計</td>
                                        <td style={{ padding: '2px', textAlign: 'right', fontWeight: 'bold', color: '#7c2d12', fontSize: '11px' }}>
                                            {formatCurrency((params.constructionCostItems || []).reduce((sum, item) => sum + item.amount, 0))}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
            </div>

            {/* 2ページ目: 返済予定表 */}
            <div 
                data-page="2"
                style={pageStyle}
            >
                {/* Header */}
                <div style={{ borderBottom: '3px solid #0284c7', paddingBottom: '12px', marginBottom: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '6px' }}>
                        <div>
                            <h1 style={{ fontSize: '28px', fontWeight: 'bold', color: '#111827', margin: 0, letterSpacing: '0.5px' }}>返済予定表</h1>
                            <p style={{ fontSize: '13px', color: '#6b7280', marginTop: '4px', margin: 0 }}>住宅ローンシミュレーション結果</p>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <p style={{ fontSize: '13px', color: '#6b7280', margin: 0, fontWeight: '500' }}>作成日: {today}</p>
                            <p style={{ fontSize: '11px', color: '#9ca3af', margin: 0 }}>Smart Mortgage App</p>
                        </div>
                    </div>
                    {params.customerName && (
                        <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #e5e7eb' }}>
                            <p style={{ fontSize: '16px', fontWeight: '600', color: '#374151', margin: 0 }}>
                                {params.customerName}
                            </p>
                        </div>
                    )}
                </div>

                {/* 返済予定表（全期間） - 2カラムレイアウト */}
                <div style={{ marginBottom: '20px' }}>
                    <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1f2937', marginBottom: '12px', borderBottom: '2px solid #e5e7eb', paddingBottom: '6px' }}>返済予定表（全期間）</h2>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        {/* 年ごとのサマリー */}
                        <div>
                            <h3 style={{ fontSize: '15px', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>年ごとの返済サマリー</h3>
                            <div style={{ maxHeight: '280px', overflowY: 'auto', border: '1px solid #e5e7eb', borderRadius: '6px' }}>
                                <table style={{ width: '100%', fontSize: '11px', textAlign: 'left', color: '#4b5563', borderCollapse: 'collapse' }}>
                                    <thead style={{ backgroundColor: '#f3f4f6', color: '#374151', fontWeight: '600', position: 'sticky', top: 0 }}>
                                        <tr>
                                            <th style={{ padding: '6px 8px', textAlign: 'left', borderBottom: '2px solid #e5e7eb' }}>年</th>
                                            <th style={{ padding: '6px 8px', textAlign: 'right', borderBottom: '2px solid #e5e7eb' }}>支払額</th>
                                            <th style={{ padding: '6px 8px', textAlign: 'right', borderBottom: '2px solid #e5e7eb' }}>元本</th>
                                            <th style={{ padding: '6px 8px', textAlign: 'right', borderBottom: '2px solid #e5e7eb' }}>利息</th>
                                            <th style={{ padding: '6px 8px', textAlign: 'right', borderBottom: '2px solid #e5e7eb' }}>残高</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(() => {
                                            const yearGroups: { [year: number]: typeof result.schedule } = {};
                                            result.schedule.forEach(item => {
                                                if (!yearGroups[item.year]) {
                                                    yearGroups[item.year] = [];
                                                }
                                                yearGroups[item.year].push(item);
                                            });
                                            return Object.entries(yearGroups).map(([year, items]) => {
                                                const yearPayment = items.reduce((sum, item) => sum + item.payment, 0);
                                                const yearPrincipal = items.reduce((sum, item) => sum + item.principal, 0);
                                                const yearInterest = items.reduce((sum, item) => sum + item.interest, 0);
                                                const endBalance = items[items.length - 1].balance;
                                                return (
                                                    <tr key={year} style={{ borderBottom: '1px solid #f3f4f6' }}>
                                                        <td style={{ padding: '6px 8px', fontWeight: '500', backgroundColor: '#fafafa' }}>{year}年</td>
                                                        <td style={{ padding: '6px 8px', textAlign: 'right' }}>{formatCurrency(yearPayment)}</td>
                                                        <td style={{ padding: '6px 8px', textAlign: 'right' }}>{formatCurrency(yearPrincipal)}</td>
                                                        <td style={{ padding: '6px 8px', textAlign: 'right' }}>{formatCurrency(yearInterest)}</td>
                                                        <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: '600' }}>{formatCurrency(endBalance)}</td>
                                                    </tr>
                                                );
                                            });
                                        })()}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* 月次詳細（最初の1年） */}
                        <div>
                            <h3 style={{ fontSize: '15px', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>月次詳細（当初1年）</h3>
                            <div style={{ border: '1px solid #e5e7eb', borderRadius: '6px', overflow: 'hidden' }}>
                                <table style={{ width: '100%', fontSize: '11px', textAlign: 'left', color: '#4b5563', borderCollapse: 'collapse' }}>
                                    <thead style={{ backgroundColor: '#f3f4f6', color: '#374151', fontWeight: '600' }}>
                                        <tr>
                                            <th style={{ padding: '6px 8px', textAlign: 'left', borderBottom: '2px solid #e5e7eb' }}>年/月</th>
                                            <th style={{ padding: '6px 8px', textAlign: 'right', borderBottom: '2px solid #e5e7eb' }}>支払額</th>
                                            <th style={{ padding: '6px 8px', textAlign: 'right', borderBottom: '2px solid #e5e7eb' }}>元本</th>
                                            <th style={{ padding: '6px 8px', textAlign: 'right', borderBottom: '2px solid #e5e7eb' }}>利息</th>
                                            <th style={{ padding: '6px 8px', textAlign: 'right', borderBottom: '2px solid #e5e7eb' }}>残高</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {result.schedule.slice(0, 12).map((item, idx) => (
                                            <tr key={item.month} style={{ borderBottom: '1px solid #f3f4f6', backgroundColor: idx % 2 === 0 ? '#ffffff' : '#fafafa' }}>
                                                <td style={{ padding: '6px 8px' }}>
                                                    {item.year}年 {item.month % 12 === 0 ? 12 : item.month % 12}月
                                                    {item.isBonusMonth && <span style={{ marginLeft: '4px', color: '#ea580c', fontSize: '10px', fontWeight: 'bold' }}>★</span>}
                                                </td>
                                                <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: '500' }}>{formatCurrency(item.payment)}</td>
                                                <td style={{ padding: '6px 8px', textAlign: 'right' }}>{formatCurrency(item.principal)}</td>
                                                <td style={{ padding: '6px 8px', textAlign: 'right' }}>{formatCurrency(item.interest)}</td>
                                                <td style={{ padding: '6px 8px', textAlign: 'right' }}>{formatCurrency(item.balance)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <p style={{ fontSize: '10px', color: '#9ca3af', marginTop: '6px', margin: 0 }}>
                                ※ ★印はボーナス払い月です
                            </p>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div style={{ marginTop: 'auto', borderTop: '2px solid #e5e7eb', paddingTop: '10px', textAlign: 'center', fontSize: '11px', color: '#9ca3af' }}>
                    <p style={{ margin: 0 }}>本シミュレーション結果は概算であり、実際の契約内容により異なる場合があります。</p>
                </div>
            </div>
        </div>
    );
});

PdfTemplate.displayName = 'PdfTemplate';
