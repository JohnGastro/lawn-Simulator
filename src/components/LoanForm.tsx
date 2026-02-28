import React, { useEffect, useMemo, useState } from 'react';
import { Card } from './ui/Card';
import type { LoanParams, ClosingCostItem, ConstructionCostItem, PercentageBase } from '../utils/mortgage';
import { Plus, Trash2, Save, FolderOpen, ChevronUp, ChevronDown, Percent } from 'lucide-react';
import { saveCustomer } from '../utils/storage';
import { CustomerList } from './CustomerList';

// %で計算できる諸経費項目のテンプレート
interface ClosingCostTemplate {
    name: string;
    percentage: number;
    percentageBase: PercentageBase;
    description?: string;
}

const PERCENTAGE_BASED_COST_TEMPLATES: ClosingCostTemplate[] = [
    { name: '不動産取得税', percentage: 3.0, percentageBase: 'propertyPrice', description: '物件価格の3%（中古は軽減あり）' },
    { name: '登録免許税', percentage: 0.4, percentageBase: 'principal', description: '借入額の0.4%（フラット35の場合）' },
    { name: '仲介手数料', percentage: 3.0, percentageBase: 'propertyPrice', description: '物件価格の3%+6万円（上限あり）' },
    { name: '融資事務手数料', percentage: 1.5, percentageBase: 'principal', description: '借入額の1-2%' },
    { name: 'ローン保証料', percentage: 1.0, percentageBase: 'principal', description: '借入額の0.5-2%' },
    { name: '火災保険料', percentage: 0.15, percentageBase: 'propertyPrice', description: '建物価格の0.1-0.2%' },
    { name: '固定資産税清算金', percentage: 0.1, percentageBase: 'propertyPrice', description: '物件価格の0.1%程度' },
];

// その他の固定額項目
const FIXED_COST_TEMPLATES: string[] = [
    '契約書印紙代',
    '金消契約印紙代',
    '団体信用生命保険料',
    '新しい家具・家電',
    '引っ越し費用',
    'リフォーム費用',
    '予備費',
];

// デフォルトの諸経費項目
const DEFAULT_CLOSING_COST_ITEMS: Array<{ name: string; amount: number }> = [
    { name: '契約書印紙代', amount: 10000 },
    { name: '登記費用', amount: 250000 },
    { name: '金消契約印紙代', amount: 24600 },
    { name: '融資事務手数料', amount: 750000 },
    { name: 'ローン保証料', amount: 946700 },
    { name: '団体信用生命保険料', amount: 0 },
    { name: '火災保険料', amount: 100000 },
    { name: '仲介手数料', amount: 0 },
    { name: '固定資産税清算金', amount: 100000 },
    { name: '新しい家具・家電', amount: 0 },
    { name: '引っ越し費用', amount: 250000 },
    { name: 'リフォーム費用', amount: 18000000 },
    { name: '予備費', amount: 300000 },
];

// 建築費内訳のテンプレート
const CONSTRUCTION_COST_TEMPLATES: string[] = [
    '基礎工事',
    '外壁工事',
    '屋根工事',
    '内装工事',
    'キッチン',
    'バス・トイレ',
    '給排水工事',
    '電気工事',
    'エアコン工事',
    '建具',
    '外構工事',
    '設計費',
    'その他',
];

interface LoanFormProps {
    params: LoanParams;
    onChange: (params: LoanParams) => void;
}

export const LoanForm: React.FC<LoanFormProps> = ({ params, onChange }) => {
    const [focusedInputs, setFocusedInputs] = useState<Set<string>>(new Set());
    const [percentageInputs, setPercentageInputs] = useState<Set<string>>(new Set());
    const [showCustomerList, setShowCustomerList] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);

    const closingCostTotal = useMemo(
        () => (params.closingCostItems || []).reduce((sum, item) => sum + item.amount, 0),
        [params.closingCostItems]
    );

    const constructionCostTotal = useMemo(
        () => (params.constructionCostItems || []).reduce((sum, item) => sum + item.amount, 0),
        [params.constructionCostItems]
    );

    // 物件価格または借入額変更時に%で計算されている諸経費項目を自動更新
    useEffect(() => {
        const propertyPrice = params.propertyPrice ?? Math.max(0, params.principal - closingCostTotal - constructionCostTotal);
        const principal = params.principal || 0;
        const items = params.closingCostItems || [];
        const updatedItems = items.map(item => {
            if (item.percentage !== undefined && item.percentage > 0) {
                const base = item.percentageBase || 'propertyPrice';
                const baseAmount = base === 'principal' ? principal : propertyPrice;
                const calculatedAmount = Math.floor(baseAmount * item.percentage / 100);
                if (item.amount !== calculatedAmount) {
                    return { ...item, amount: calculatedAmount };
                }
            }
            return item;
        });
        
        const hasChanges = updatedItems.some((item, index) => item.amount !== items[index]?.amount);
        if (hasChanges) {
            onChange({ ...params, closingCostItems: updatedItems });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [params.propertyPrice, params.principal]);

    // 物件価格または借入額変更時に%で計算されている建築費内訳項目を自動更新
    useEffect(() => {
        const propertyPrice = params.propertyPrice ?? Math.max(0, params.principal - closingCostTotal - constructionCostTotal);
        const principal = params.principal || 0;
        const items = params.constructionCostItems || [];
        const updatedItems = items.map(item => {
            if (item.percentage !== undefined && item.percentage > 0) {
                const base = item.percentageBase || 'propertyPrice';
                const baseAmount = base === 'principal' ? principal : propertyPrice;
                const calculatedAmount = Math.floor(baseAmount * item.percentage / 100);
                if (item.amount !== calculatedAmount) {
                    return { ...item, amount: calculatedAmount };
                }
            }
            return item;
        });
        
        const hasChanges = updatedItems.some((item, index) => item.amount !== items[index]?.amount);
        if (hasChanges) {
            onChange({ ...params, constructionCostItems: updatedItems });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [params.propertyPrice, params.principal]);

    // 物件価格 + 建築費 + 諸費用を自動で借入金額に反映
    useEffect(() => {
        const propertyPrice = params.propertyPrice ?? Math.max(0, params.principal - closingCostTotal - constructionCostTotal);
        const newPrincipal = propertyPrice + constructionCostTotal + closingCostTotal;
        if (params.principal !== newPrincipal) {
            onChange({
                ...params,
                propertyPrice,
                principal: newPrincipal,
                closingCostEstimate: closingCostTotal,
            });
        }
    }, [closingCostTotal, constructionCostTotal, onChange, params.propertyPrice, params.principal]);

    const generateBonusMonths = (times: number): number[] => {
        if (times <= 0) return [];
        // よく使う回数は固定で分かりやすい月を設定
        const presets: Record<number, number[]> = {
            1: [6],
            2: [6, 12],
            3: [4, 8, 12],
            4: [3, 6, 9, 12],
        };
        if (presets[times]) return presets[times];

        const step = 12 / times;
        return Array.from({ length: times }, (_, i) => Math.min(12, Math.round((i + 1) * step)));
    };

    const handleChange = (field: keyof LoanParams, value: number | string) => {
        onChange({ ...params, [field]: value });
    };

    const handleClosingCostItemChange = (id: string, field: 'name' | 'amount' | 'percentage' | 'percentageBase', value: string | number) => {
        const items = params.closingCostItems || [];
        const propertyPrice = params.propertyPrice || 0;
        const principal = params.principal || 0;
        const updatedItems: ClosingCostItem[] = items.map(item => {
            if (item.id === id) {
                if (field === 'percentage') {
                    const percentage = Number(value);
                    const base = item.percentageBase || 'propertyPrice';
                    const baseAmount = base === 'principal' ? principal : propertyPrice;
                    const calculatedAmount = percentage > 0 ? Math.floor(baseAmount * percentage / 100) : item.amount;
                    return { ...item, percentage, amount: calculatedAmount };
                }
                if (field === 'percentageBase') {
                    const percentageBase = value as 'principal' | 'propertyPrice';
                    const baseAmount = percentageBase === 'principal' ? principal : propertyPrice;
                    const calculatedAmount = item.percentage && item.percentage > 0 
                        ? Math.floor(baseAmount * item.percentage / 100) 
                        : item.amount;
                    return { ...item, percentageBase, amount: calculatedAmount };
                }
                if (field === 'amount') {
                    // 金額を直接変更した場合は%をクリア
                    return { ...item, amount: Number(value), percentage: undefined };
                }
                return { ...item, name: String(value) };
            }
            return item;
        });
        onChange({ ...params, closingCostItems: updatedItems });
    };

    const togglePercentageMode = (id: string) => {
        if (percentageInputs.has(id)) {
            setPercentageInputs(prev => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
        } else {
            setPercentageInputs(prev => new Set(prev).add(id));
        }
    };

    const addClosingCostItem = () => {
        const items = params.closingCostItems || [];
        const newItem: ClosingCostItem = {
            id: `item-${Date.now()}`,
            name: '',
            amount: 0,
        };
        onChange({ ...params, closingCostItems: [...items, newItem] });
    };

    const applyPreset = () => {
        const presetItems: ClosingCostItem[] = DEFAULT_CLOSING_COST_ITEMS.map((preset) => ({
            id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name: preset.name,
            amount: preset.amount,
        }));
        onChange({ ...params, closingCostItems: presetItems });
    };

    const moveItem = (id: string, direction: 'up' | 'down') => {
        const items = params.closingCostItems || [];
        const index = items.findIndex(item => item.id === id);
        if (index === -1) return;

        const newIndex = direction === 'up' ? index - 1 : index + 1;
        if (newIndex < 0 || newIndex >= items.length) return;

        const newItems = [...items];
        [newItems[index], newItems[newIndex]] = [newItems[newIndex], newItems[index]];
        onChange({ ...params, closingCostItems: newItems });
    };

    const removeClosingCostItem = (id: string) => {
        const items = params.closingCostItems || [];
        onChange({ ...params, closingCostItems: items.filter(item => item.id !== id) });
    };

    // 建築費内訳のハンドラー関数
    const [constructionFocusedInputs, setConstructionFocusedInputs] = useState<Set<string>>(new Set());
    const [constructionPercentageInputs, setConstructionPercentageInputs] = useState<Set<string>>(new Set());

    const handleConstructionCostItemChange = (id: string, field: 'name' | 'amount' | 'percentage' | 'percentageBase', value: string | number) => {
        const items = params.constructionCostItems || [];
        const propertyPrice = params.propertyPrice || 0;
        const principal = params.principal || 0;
        const updatedItems: ConstructionCostItem[] = items.map(item => {
            if (item.id === id) {
                if (field === 'percentage') {
                    const percentage = Number(value);
                    const base = item.percentageBase || 'propertyPrice';
                    const baseAmount = base === 'principal' ? principal : propertyPrice;
                    const calculatedAmount = percentage > 0 ? Math.floor(baseAmount * percentage / 100) : item.amount;
                    return { ...item, percentage, amount: calculatedAmount };
                }
                if (field === 'percentageBase') {
                    const percentageBase = value as 'principal' | 'propertyPrice';
                    const baseAmount = percentageBase === 'principal' ? principal : propertyPrice;
                    const calculatedAmount = item.percentage && item.percentage > 0 
                        ? Math.floor(baseAmount * item.percentage / 100) 
                        : item.amount;
                    return { ...item, percentageBase, amount: calculatedAmount };
                }
                if (field === 'amount') {
                    return { ...item, amount: Number(value), percentage: undefined };
                }
                return { ...item, name: String(value) };
            }
            return item;
        });
        onChange({ ...params, constructionCostItems: updatedItems });
    };

    const toggleConstructionPercentageMode = (id: string) => {
        if (constructionPercentageInputs.has(id)) {
            setConstructionPercentageInputs(prev => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
        } else {
            setConstructionPercentageInputs(prev => new Set(prev).add(id));
        }
    };

    const addConstructionCostItem = () => {
        const items = params.constructionCostItems || [];
        const newItem: ConstructionCostItem = {
            id: `construction-${Date.now()}`,
            name: '',
            amount: 0,
        };
        onChange({ ...params, constructionCostItems: [...items, newItem] });
    };

    const moveConstructionItem = (id: string, direction: 'up' | 'down') => {
        const items = params.constructionCostItems || [];
        const index = items.findIndex(item => item.id === id);
        if (index === -1) return;

        const newIndex = direction === 'up' ? index - 1 : index + 1;
        if (newIndex < 0 || newIndex >= items.length) return;

        const newItems = [...items];
        [newItems[index], newItems[newIndex]] = [newItems[newIndex], newItems[index]];
        onChange({ ...params, constructionCostItems: newItems });
    };

    const removeConstructionCostItem = (id: string) => {
        const items = params.constructionCostItems || [];
        onChange({ ...params, constructionCostItems: items.filter(item => item.id !== id) });
    };

    const handleConstructionAmountFocus = (id: string) => {
        setConstructionFocusedInputs(prev => new Set(prev).add(id));
    };

    const handleConstructionAmountBlur = (id: string) => {
        setConstructionFocusedInputs(prev => {
            const next = new Set(prev);
            next.delete(id);
            return next;
        });
    };

    const handleAmountFocus = (id: string) => {
        setFocusedInputs(prev => new Set(prev).add(id));
    };

    const handleAmountBlur = (id: string) => {
        setFocusedInputs(prev => {
            const next = new Set(prev);
            next.delete(id);
            return next;
        });
    };

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('ja-JP').format(val);
    };

    const handleSave = () => {
        try {
            saveCustomer(params);
            setSaveSuccess(true);
            setTimeout(() => setSaveSuccess(false), 3000);
        } catch (error) {
            console.error('Failed to save customer:', error);
            alert('保存に失敗しました');
        }
    };

    const handleLoadCustomer = (loadedParams: LoanParams) => {
        onChange(loadedParams);
    };

    return (
        <div className="space-y-6">
            {/* 保存/読み込みボタン */}
            <div className="flex gap-2">
                <button
                    type="button"
                    onClick={handleSave}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 text-white rounded-lg hover:bg-primary-600 transition-colors shadow-md font-medium"
                    style={{ backgroundColor: 'var(--color-blue-700)' }}
                >
                    <Save size={18} />
                    保存
                </button>
                <button
                    type="button"
                    onClick={() => setShowCustomerList(true)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                >
                    <FolderOpen size={18} />
                    読み込み
                </button>
            </div>

            {saveSuccess && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm text-center">
                    お客様のデータを保存しました
                </div>
            )}

            {showCustomerList && (
                <CustomerList
                    onSelect={handleLoadCustomer}
                    onClose={() => setShowCustomerList(false)}
                />
            )}

            <Card title="お客様情報" delay={0.05}>
                <div className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-600">お名前</label>
                        <input
                            type="text"
                            value={params.customerName || ''}
                            onChange={(e) => handleChange('customerName', e.target.value)}
                            className="input-field"
                            placeholder="山田 太郎 様"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-600">ローンタイプ</label>
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() => handleChange('loanType', 'flat35')}
                                className={`px-4 py-3 rounded-lg border-2 transition-all ${
                                    params.loanType === 'flat35'
                                        ? 'border-primary-500 bg-primary-50 text-primary-700 font-semibold'
                                        : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                                }`}
                            >
                                フラット35
                            </button>
                            <button
                                type="button"
                                onClick={() => handleChange('loanType', 'mortgage')}
                                className={`px-4 py-3 rounded-lg border-2 transition-all ${
                                    params.loanType === 'mortgage'
                                        ? 'border-primary-500 bg-primary-50 text-primary-700 font-semibold'
                                        : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                                }`}
                            >
                                住宅ローン
                            </button>
                        </div>
                    </div>
                </div>
            </Card>

            <Card title="基本条件" delay={0.1}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-600">物件価格 (万円)</label>
                        <div className="relative">
                            <input
                                type="number"
                                value={(params.propertyPrice || 0) === 0 ? '' : (params.propertyPrice || 0) / 10000}
                                onChange={(e) => {
                                    const value = e.target.value === '' ? 0 : Number(e.target.value) * 10000;
                                    handleChange('propertyPrice', value);
                                }}
                                onFocus={(e) => {
                                    if ((params.propertyPrice || 0) === 0) {
                                        e.target.value = '';
                                    }
                                }}
                                className="input-field pr-8 text-lg font-semibold"
                                placeholder="0"
                                style={{ color: (params.propertyPrice || 0) === 0 ? '#9ca3af' : undefined }}
                            />
                            <span className="absolute right-3 top-2.5 text-gray-400 text-sm">万円</span>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-600">借入金額 (自動計算)</label>
                        <div className="relative">
                            <input
                                type="number"
                                value={params.principal / 10000}
                                readOnly
                                className="input-field pr-8 text-lg font-semibold bg-gray-50 cursor-not-allowed"
                            />
                            <span className="absolute right-3 top-2.5 text-gray-400 text-sm">万円</span>
                        </div>
                        <p className="text-xs text-gray-500">
                            物件価格 + 建築費 + 諸費用概算（入力済みの諸経費合計）で自動更新されます
                        </p>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-600">金利 (年利 %)</label>
                        <div className="relative">
                            <input
                                type="number"
                                step="0.01"
                                value={params.interestRate === 0 ? '' : params.interestRate}
                                onChange={(e) => {
                                    const value = e.target.value === '' ? 0 : Number(e.target.value);
                                    handleChange('interestRate', value);
                                }}
                                onFocus={(e) => {
                                    if (params.interestRate === 0) {
                                        e.target.value = '';
                                    }
                                }}
                                className="input-field pr-8 text-lg font-semibold"
                                placeholder="0"
                                style={{ color: params.interestRate === 0 ? '#9ca3af' : undefined }}
                            />
                            <span className="absolute right-3 top-2.5 text-gray-400 text-sm">%</span>
                        </div>
                    </div>

                    <div className="space-y-1 md:col-span-2">
                        <label className="text-sm font-medium text-gray-600 mb-1 block">
                            返済期間: {params.years}年
                            {params.loanType === 'flat35' && (params.years < 10 || params.years > 35) && (
                                <span className="text-red-500 text-xs ml-2">※ フラット35は10年〜35年です</span>
                            )}
                        </label>
                        <input
                            type="range"
                            min={params.loanType === 'flat35' ? 10 : 1}
                            max={params.loanType === 'flat35' ? 35 : 50}
                            value={params.years}
                            onChange={(e) => {
                                const newYears = Number(e.target.value);
                                // フラット35の場合、範囲外の値は調整
                                if (params.loanType === 'flat35') {
                                    const adjustedYears = Math.max(10, Math.min(35, newYears));
                                    handleChange('years', adjustedYears);
                                } else {
                                    handleChange('years', newYears);
                                }
                            }}
                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-500"
                        />
                        <div className="flex justify-between text-xs text-gray-400 px-1">
                            {params.loanType === 'flat35' ? (
                                <>
                                    <span>10年</span>
                                    <span>15年</span>
                                    <span>20年</span>
                                    <span>25年</span>
                                    <span>30年</span>
                                    <span>35年</span>
                                </>
                            ) : (
                                <>
                                    <span>1年</span>
                                    <span>10年</span>
                                    <span>20年</span>
                                    <span>30年</span>
                                    <span>35年</span>
                                    <span>50年</span>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </Card>

            <Card title="ボーナス払い" delay={0.2}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-600">1回あたりの加算額 (万円)</label>
                        <div className="relative">
                            <input
                                type="number"
                                value={(params.bonusPaymentAmount || 0) === 0 ? '' : (params.bonusPaymentAmount || 0) / 10000}
                                onChange={(e) => {
                                    const value = e.target.value === '' ? 0 : Number(e.target.value) * 10000;
                                    handleChange('bonusPaymentAmount', value);
                                }}
                                onFocus={(e) => {
                                    if ((params.bonusPaymentAmount || 0) === 0) {
                                        e.target.value = '';
                                    }
                                }}
                                className="input-field pr-8"
                                placeholder="0"
                                style={{ color: (params.bonusPaymentAmount || 0) === 0 ? '#9ca3af' : undefined }}
                            />
                            <span className="absolute right-3 top-2.5 text-gray-400 text-sm">万円</span>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-600">ボーナス回数 (年あたり)</label>
                        <select
                            value={params.bonusTimes ?? 2}
                            onChange={(e) => {
                                const times = Number(e.target.value);
                                const months = generateBonusMonths(times);
                                const payload: LoanParams = {
                                    ...params,
                                    bonusTimes: times,
                                    bonusMonths: months,
                                };
                                if (times === 0) {
                                    payload.bonusPaymentAmount = 0;
                                }
                                onChange({
                                    ...payload,
                                });
                            }}
                            className="input-field text-sm"
                        >
                            {[0, 1, 2, 3, 4].map((times) => (
                                <option key={times} value={times}>
                                    年{times}回
                                </option>
                            ))}
                        </select>
                        <p className="text-xs text-gray-500">
                            回数に応じて返済月を自動設定します（例: 2回は6月/12月）
                        </p>
                    </div>
                </div>
            </Card>

            <Card title="諸経費" delay={0.3}>
                <div className="space-y-4">
                    {/* プリセット一括設定 */}
                    <div>
                        <button
                            type="button"
                            onClick={applyPreset}
                            className="w-full px-4 py-2 text-sm font-medium bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors shadow-md"
                            style={{ backgroundColor: 'rgba(135, 94, 94, 1)' }}
                        >
                            プリセットを一括適用
                        </button>
                        <p className="text-xs text-gray-500 mt-1 text-center">
                            デフォルトの諸経費項目を一括で設定します
                        </p>
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                        <p className="text-sm font-medium text-gray-700">諸経費項目</p>
                        <button
                            type="button"
                            onClick={addClosingCostItem}
                            className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-primary-500 rounded-lg hover:bg-primary-600 transition-colors shadow-md hover:shadow-lg border border-gray-700"
                            style={{ color: 'var(--color-gray-800)' }}
                        >
                            <Plus size={18} />
                            カスタム項目を追加
                        </button>
                    </div>

                    <div className="space-y-3">
                        {(params.closingCostItems || []).map((item, index) => {
                            const isPercentageMode = percentageInputs.has(item.id);
                            return (
                                <div key={item.id} className="flex gap-2 items-start p-3 bg-gray-50 rounded-lg border border-gray-200">
                                    <div className="flex flex-col gap-1">
                                        <button
                                            type="button"
                                            onClick={() => moveItem(item.id, 'up')}
                                            disabled={index === 0}
                                            className={`p-1 rounded transition-colors ${
                                                index === 0
                                                    ? 'text-gray-300 cursor-not-allowed'
                                                    : 'text-gray-600 hover:bg-gray-200'
                                            }`}
                                            title="上に移動"
                                        >
                                            <ChevronUp size={16} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => moveItem(item.id, 'down')}
                                            disabled={index === (params.closingCostItems || []).length - 1}
                                            className={`p-1 rounded transition-colors ${
                                                index === (params.closingCostItems || []).length - 1
                                                    ? 'text-gray-300 cursor-not-allowed'
                                                    : 'text-gray-600 hover:bg-gray-200'
                                            }`}
                                            title="下に移動"
                                        >
                                            <ChevronDown size={16} />
                                        </button>
                                    </div>
                                    <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-2">
                                        <div>
                                            {(() => {
                                                const isCustomItem = item.name && 
                                                    !PERCENTAGE_BASED_COST_TEMPLATES.find(t => t.name === item.name) &&
                                                    !FIXED_COST_TEMPLATES.includes(item.name);
                                                
                                                if (isCustomItem) {
                                                    // カスタム項目の場合はテキスト入力
                                                    return (
                                                        <div>
                                                            <input
                                                                type="text"
                                                                value={item.name}
                                                                onChange={(e) => handleClosingCostItemChange(item.id, 'name', e.target.value)}
                                                                className="input-field text-sm"
                                                                placeholder="項目名を入力"
                                                            />
                                                        </div>
                                                    );
                                                } else {
                                                    // リストから選択
                                                    return (
                                                        <div>
                                                            <select
                                                                value={item.name || ''}
                                                                onChange={(e) => {
                                                                    const selectedName = e.target.value;
                                                                    if (selectedName === '__custom__') {
                                                                        // カスタム項目に切り替え
                                                                        const items = params.closingCostItems || [];
                                                                        const updatedItems = items.map(i => {
                                                                            if (i.id === item.id) {
                                                                                return { ...i, name: '' };
                                                                            }
                                                                            return i;
                                                                        });
                                                                        onChange({ ...params, closingCostItems: updatedItems });
                                                                    } else if (selectedName) {
                                                                        const template = PERCENTAGE_BASED_COST_TEMPLATES.find(t => t.name === selectedName);
                                                                        
                                                                        if (template) {
                                                                            // %で計算できる項目を選択した場合
                                                                            const propertyPrice = params.propertyPrice || 0;
                                                                            const principal = params.principal || 0;
                                                                            const baseAmount = template.percentageBase === 'principal' ? principal : propertyPrice;
                                                                            const calculatedAmount = Math.floor(baseAmount * template.percentage / 100);
                                                                            
                                                                            // %値と基準を設定
                                                                            const items = params.closingCostItems || [];
                                                                            const updatedItems = items.map(i => {
                                                                                if (i.id === item.id) {
                                                                                    return {
                                                                                        ...i,
                                                                                        name: selectedName,
                                                                                        percentage: template.percentage,
                                                                                        percentageBase: template.percentageBase,
                                                                                        amount: calculatedAmount,
                                                                                    };
                                                                                }
                                                                                return i;
                                                                            });
                                                                            onChange({ ...params, closingCostItems: updatedItems });
                                                                            // %モードに切り替え
                                                                            setPercentageInputs(prev => new Set(prev).add(item.id));
                                                                        } else {
                                                                            // 固定額項目
                                                                            handleClosingCostItemChange(item.id, 'name', selectedName);
                                                                        }
                                                                    }
                                                                }}
                                                                className="input-field text-sm"
                                                            >
                                                                <option value="">項目を選択</option>
                                                                <optgroup label="%で計算できる項目">
                                                                    {PERCENTAGE_BASED_COST_TEMPLATES.map(template => (
                                                                        <option key={template.name} value={template.name}>
                                                                            {template.name} ({template.percentage}% - {template.percentageBase === 'principal' ? '借入額' : '物件価格'}基準)
                                                                        </option>
                                                                    ))}
                                                                </optgroup>
                                                                <optgroup label="固定額項目">
                                                                    {FIXED_COST_TEMPLATES.map(name => (
                                                                        <option key={name} value={name}>
                                                                            {name}
                                                                        </option>
                                                                    ))}
                                                                </optgroup>
                                                                <option value="__custom__">+ カスタム項目を入力</option>
                                                            </select>
                                                            {item.name && PERCENTAGE_BASED_COST_TEMPLATES.find(t => t.name === item.name) && (
                                                                <p className="text-xs text-gray-500 mt-1">
                                                                    {PERCENTAGE_BASED_COST_TEMPLATES.find(t => t.name === item.name)?.description}
                                                                </p>
                                                            )}
                                                        </div>
                                                    );
                                                }
                                            })()}
                                        </div>
                                        <div className="space-y-1">
                                            {isPercentageMode ? (
                                                <div className="space-y-2">
                                                    <div className="relative">
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            value={(item.percentage ?? 0) === 0 ? '' : (item.percentage ?? 0)}
                                                            onChange={(e) => {
                                                                const percentage = e.target.value === '' ? 0 : Number(e.target.value);
                                                                handleClosingCostItemChange(item.id, 'percentage', percentage);
                                                            }}
                                                            onFocus={(e) => {
                                                                setPercentageInputs(prev => new Set(prev).add(item.id));
                                                                if ((item.percentage ?? 0) === 0) {
                                                                    e.target.value = '';
                                                                }
                                                            }}
                                                            className="input-field text-sm pr-12"
                                                            placeholder="0"
                                                            style={{ color: (item.percentage ?? 0) === 0 && !percentageInputs.has(item.id) ? '#9ca3af' : undefined }}
                                                        />
                                                        <span className="absolute right-3 top-2.5 text-gray-400 text-xs">%</span>
                                                    </div>
                                                    <select
                                                        value={item.name || (item.percentageBase === 'principal' ? '__principal__' : item.percentageBase === 'propertyPrice' ? '__propertyPrice__' : '')}
                                                        onChange={(e) => {
                                                            const selectedValue = e.target.value;
                                                            if (selectedValue === '__principal__') {
                                                                // 借入金額を基準に選択
                                                                const principal = params.principal || 0;
                                                                const calculatedAmount = item.percentage && item.percentage > 0 
                                                                    ? Math.floor(principal * item.percentage / 100) 
                                                                    : item.amount;
                                                                
                                                                const items = params.closingCostItems || [];
                                                                const updatedItems = items.map(i => {
                                                                    if (i.id === item.id) {
                                                                        const updated: ClosingCostItem = {
                                                                            ...i,
                                                                            percentageBase: 'principal' as PercentageBase,
                                                                            amount: calculatedAmount,
                                                                        };
                                                                        return updated;
                                                                    }
                                                                    return i;
                                                                });
                                                                onChange({ ...params, closingCostItems: updatedItems });
                                                            } else if (selectedValue === '__propertyPrice__') {
                                                                // 物件価格を基準に選択
                                                                const propertyPrice = params.propertyPrice || 0;
                                                                const calculatedAmount = item.percentage && item.percentage > 0 
                                                                    ? Math.floor(propertyPrice * item.percentage / 100) 
                                                                    : item.amount;
                                                                
                                                                const items = params.closingCostItems || [];
                                                                const updatedItems = items.map(i => {
                                                                    if (i.id === item.id) {
                                                                        const updated: ClosingCostItem = {
                                                                            ...i,
                                                                            percentageBase: 'propertyPrice' as PercentageBase,
                                                                            amount: calculatedAmount,
                                                                        };
                                                                        return updated;
                                                                    }
                                                                    return i;
                                                                });
                                                                onChange({ ...params, closingCostItems: updatedItems });
                                                            } else if (selectedValue) {
                                                                const template = PERCENTAGE_BASED_COST_TEMPLATES.find(t => t.name === selectedValue);
                                                                if (template) {
                                                                    // テンプレートから%値と基準を設定
                                                                    const propertyPrice = params.propertyPrice || 0;
                                                                    const principal = params.principal || 0;
                                                                    const baseAmount = template.percentageBase === 'principal' ? principal : propertyPrice;
                                                                    const calculatedAmount = Math.floor(baseAmount * template.percentage / 100);
                                                                    
                                                                    const items = params.closingCostItems || [];
                                                                    const updatedItems = items.map(i => {
                                                                        if (i.id === item.id) {
                                                                            return {
                                                                                ...i,
                                                                                name: selectedValue,
                                                                                percentage: template.percentage,
                                                                                percentageBase: template.percentageBase,
                                                                                amount: calculatedAmount,
                                                                            };
                                                                        }
                                                                        return i;
                                                                    });
                                                                    onChange({ ...params, closingCostItems: updatedItems });
                                                                } else {
                                                                    // 固定額項目を選択した場合
                                                                    handleClosingCostItemChange(item.id, 'name', selectedValue);
                                                                }
                                                            }
                                                        }}
                                                        className="input-field text-xs"
                                                    >
                                                        <option value="">基準を選択</option>
                                                        <optgroup label="基準">
                                                            <option value="__principal__">借入金額の%</option>
                                                            <option value="__propertyPrice__">物件価格の%</option>
                                                        </optgroup>
                                                        <optgroup label="%で計算できる項目">
                                                            {PERCENTAGE_BASED_COST_TEMPLATES.map(template => (
                                                                <option key={template.name} value={template.name}>
                                                                    {template.name} ({template.percentage}% - {template.percentageBase === 'principal' ? '借入額' : '物件価格'}基準)
                                                                </option>
                                                            ))}
                                                        </optgroup>
                                                        <optgroup label="固定額項目">
                                                            {FIXED_COST_TEMPLATES.map(name => (
                                                                <option key={name} value={name}>
                                                                    {name}
                                                                </option>
                                                            ))}
                                                        </optgroup>
                                                    </select>
                                                    {item.percentageBase && (
                                                        <p className="text-xs text-gray-500">
                                                            {item.percentageBase === 'principal' ? '借入額' : '物件価格'}基準
                                                        </p>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="relative">
                                                    <input
                                                        type="text"
                                                        value={
                                                            focusedInputs.has(item.id)
                                                                ? (item.amount === 0 ? '' : formatCurrency(item.amount))
                                                                : (item.amount === 0 ? '' : formatCurrency(item.amount))
                                                        }
                                                        onChange={(e) => {
                                                            // カンマと数字以外を除去
                                                            const numericValue = e.target.value.replace(/[^0-9]/g, '');
                                                            const amount = numericValue === '' ? 0 : Number(numericValue);
                                                            handleClosingCostItemChange(item.id, 'amount', amount);
                                                        }}
                                                        onFocus={(e) => {
                                                            handleAmountFocus(item.id);
                                                            // 0の場合は選択して消しやすくする
                                                            if (item.amount === 0) {
                                                                e.target.value = '';
                                                            }
                                                        }}
                                                        onBlur={() => handleAmountBlur(item.id)}
                                                        className="input-field text-sm pr-12"
                                                        placeholder="0"
                                                        style={{ color: item.amount === 0 && !focusedInputs.has(item.id) ? '#9ca3af' : undefined }}
                                                    />
                                                    <span className="absolute right-3 top-2.5 text-gray-400 text-xs">円</span>
                                                </div>
                                            )}
                                            {item.percentage !== undefined && item.percentage > 0 && (
                                                <p className="text-xs text-blue-600">
                                                    {item.percentage}% ({item.percentageBase === 'principal' ? '借入額' : '物件価格'}基準) = {formatCurrency(item.amount)}円
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <button
                                            type="button"
                                            onClick={() => togglePercentageMode(item.id)}
                                            className={`p-2 rounded-lg transition-colors ${
                                                isPercentageMode || item.percentage !== undefined
                                                    ? 'bg-primary-100 text-primary-700 hover:bg-primary-200'
                                                    : 'text-gray-600 hover:bg-gray-200'
                                            }`}
                                            title={isPercentageMode ? "金額入力に切り替え" : "%で計算"}
                                        >
                                            <Percent size={18} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => removeClosingCostItem(item.id)}
                                            className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                            title="削除"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {(!params.closingCostItems || params.closingCostItems.length === 0) && (
                        <div className="p-4 bg-blue-50 rounded-lg border-2 border-dashed border-blue-200 text-center">
                            <p className="text-sm text-blue-700 font-medium mb-2">
                                諸経費項目がありません
                            </p>
                            <button
                                type="button"
                                onClick={addClosingCostItem}
                                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-primary-500 rounded-lg hover:bg-primary-600 transition-colors shadow-md border border-gray-500"
                                style={{ color: 'var(--color-gray-900)' }}
                            >
                                <Plus size={18} />
                                最初の項目を追加
                            </button>
                            <p className="text-xs text-blue-600 mt-2">
                                例: 不動産取得税、登録免許税、印紙代、仲介手数料など
                            </p>
                        </div>
                    )}

                    <div className="pt-2 border-t border-gray-200">
                        <div className="flex justify-between items-center">
                            <span className="text-sm font-medium text-gray-700">合計</span>
                            <span className="text-lg font-bold text-primary-700">
                                {formatCurrency((params.closingCostItems || []).reduce((sum, item) => sum + item.amount, 0))}円
                            </span>
                        </div>
                    </div>
                </div>
            </Card>

            <Card title="建築費内訳" delay={0.35}>
                <div className="space-y-4">
                    <div className="flex justify-between items-center pt-2">
                        <p className="text-sm font-medium text-gray-700">建築費項目</p>
                        <button
                            type="button"
                            onClick={addConstructionCostItem}
                            className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-primary-500 rounded-lg hover:bg-primary-600 transition-colors shadow-md border border-gray-700"
                            style={{ color: 'var(--color-gray-800)' }}
                        >
                            <Plus size={18} />
                            項目を追加
                        </button>
                    </div>

                    <div className="space-y-3">
                        {(params.constructionCostItems || []).map((item, index) => {
                            const isPercentageMode = constructionPercentageInputs.has(item.id);
                            return (
                                <div key={item.id} className="flex gap-2 items-start p-3 bg-gray-50 rounded-lg border border-gray-200">
                                    <div className="flex flex-col gap-1">
                                        <button
                                            type="button"
                                            onClick={() => moveConstructionItem(item.id, 'up')}
                                            disabled={index === 0}
                                            className={`p-1 rounded transition-colors ${
                                                index === 0
                                                    ? 'text-gray-300 cursor-not-allowed'
                                                    : 'text-gray-600 hover:bg-gray-200'
                                            }`}
                                            title="上に移動"
                                        >
                                            <ChevronUp size={16} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => moveConstructionItem(item.id, 'down')}
                                            disabled={index === (params.constructionCostItems || []).length - 1}
                                            className={`p-1 rounded transition-colors ${
                                                index === (params.constructionCostItems || []).length - 1
                                                    ? 'text-gray-300 cursor-not-allowed'
                                                    : 'text-gray-600 hover:bg-gray-200'
                                            }`}
                                            title="下に移動"
                                        >
                                            <ChevronDown size={16} />
                                        </button>
                                    </div>
                                    <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-2">
                                        <div>
                                            {(() => {
                                                const isCustomItem = item.name && !CONSTRUCTION_COST_TEMPLATES.includes(item.name);
                                                
                                                if (isCustomItem) {
                                                    return (
                                                        <div>
                                                            <input
                                                                type="text"
                                                                value={item.name}
                                                                onChange={(e) => handleConstructionCostItemChange(item.id, 'name', e.target.value)}
                                                                className="input-field text-sm"
                                                                placeholder="項目名を入力"
                                                            />
                                                        </div>
                                                    );
                                                } else {
                                                    return (
                                                        <div>
                                                            <select
                                                                value={item.name || ''}
                                                                onChange={(e) => {
                                                                    const selectedName = e.target.value;
                                                                    if (selectedName === '__custom__') {
                                                                        const items = params.constructionCostItems || [];
                                                                        const updatedItems = items.map(i => {
                                                                            if (i.id === item.id) {
                                                                                return { ...i, name: '' };
                                                                            }
                                                                            return i;
                                                                        });
                                                                        onChange({ ...params, constructionCostItems: updatedItems });
                                                                    } else if (selectedName) {
                                                                        handleConstructionCostItemChange(item.id, 'name', selectedName);
                                                                    }
                                                                }}
                                                                className="input-field text-sm"
                                                            >
                                                                <option value="">項目を選択</option>
                                                                {CONSTRUCTION_COST_TEMPLATES.map(name => (
                                                                    <option key={name} value={name}>
                                                                        {name}
                                                                    </option>
                                                                ))}
                                                                <option value="__custom__">+ カスタム項目を入力</option>
                                                            </select>
                                                        </div>
                                                    );
                                                }
                                            })()}
                                        </div>
                                        <div className="space-y-1">
                                            {isPercentageMode ? (
                                                <div className="space-y-2">
                                                    <div className="relative">
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            value={(item.percentage ?? 0) === 0 ? '' : (item.percentage ?? 0)}
                                                            onChange={(e) => {
                                                                const percentage = e.target.value === '' ? 0 : Number(e.target.value);
                                                                handleConstructionCostItemChange(item.id, 'percentage', percentage);
                                                            }}
                                                            onFocus={(e) => {
                                                                setConstructionPercentageInputs(prev => new Set(prev).add(item.id));
                                                                if ((item.percentage ?? 0) === 0) {
                                                                    e.target.value = '';
                                                                }
                                                            }}
                                                            className="input-field text-sm pr-12"
                                                            placeholder="0"
                                                            style={{ color: (item.percentage ?? 0) === 0 && !constructionPercentageInputs.has(item.id) ? '#9ca3af' : undefined }}
                                                        />
                                                        <span className="absolute right-3 top-2.5 text-gray-400 text-xs">%</span>
                                                    </div>
                                                    <select
                                                        value={item.percentageBase || 'propertyPrice'}
                                                        onChange={(e) => {
                                                            handleConstructionCostItemChange(item.id, 'percentageBase', e.target.value);
                                                        }}
                                                        className="input-field text-xs"
                                                    >
                                                        <option value="propertyPrice">物件価格の%</option>
                                                        <option value="principal">借入額の%</option>
                                                    </select>
                                                </div>
                                            ) : (
                                                <div className="relative">
                                                    <input
                                                        type="text"
                                                        value={
                                                            constructionFocusedInputs.has(item.id)
                                                                ? (item.amount === 0 ? '' : formatCurrency(item.amount))
                                                                : (item.amount === 0 ? '' : formatCurrency(item.amount))
                                                        }
                                                        onChange={(e) => {
                                                            const numericValue = e.target.value.replace(/[^0-9]/g, '');
                                                            const amount = numericValue === '' ? 0 : Number(numericValue);
                                                            handleConstructionCostItemChange(item.id, 'amount', amount);
                                                        }}
                                                        onFocus={(e) => {
                                                            handleConstructionAmountFocus(item.id);
                                                            if (item.amount === 0) {
                                                                e.target.value = '';
                                                            }
                                                        }}
                                                        onBlur={() => handleConstructionAmountBlur(item.id)}
                                                        className="input-field text-sm pr-12"
                                                        placeholder="0"
                                                        style={{ color: item.amount === 0 && !constructionFocusedInputs.has(item.id) ? '#9ca3af' : undefined }}
                                                    />
                                                    <span className="absolute right-3 top-2.5 text-gray-400 text-xs">円</span>
                                                </div>
                                            )}
                                            {item.percentage !== undefined && item.percentage > 0 && (
                                                <p className="text-xs text-blue-600">
                                                    {item.percentage}% ({item.percentageBase === 'principal' ? '借入額' : '物件価格'}基準) = {formatCurrency(item.amount)}円
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <button
                                            type="button"
                                            onClick={() => toggleConstructionPercentageMode(item.id)}
                                            className={`p-2 rounded-lg transition-colors ${
                                                isPercentageMode || item.percentage !== undefined
                                                    ? 'bg-primary-100 text-primary-700 hover:bg-primary-200'
                                                    : 'text-gray-600 hover:bg-gray-200'
                                            }`}
                                            title={isPercentageMode ? "金額入力に切り替え" : "%で計算"}
                                        >
                                            <Percent size={18} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => removeConstructionCostItem(item.id)}
                                            className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                            title="削除"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {(!params.constructionCostItems || params.constructionCostItems.length === 0) && (
                        <div className="p-4 bg-blue-50 rounded-lg border-2 border-dashed border-blue-200 text-center">
                            <p className="text-sm text-blue-700 font-medium mb-2">
                                建築費項目がありません
                            </p>
                            <button
                                type="button"
                                onClick={addConstructionCostItem}
                                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-primary-500 rounded-lg hover:bg-primary-600 transition-colors shadow-md border border-gray-500"
                                style={{ color: 'var(--color-gray-900)' }}
                            >
                                <Plus size={18} />
                                最初の項目を追加
                            </button>
                            <p className="text-xs text-blue-600 mt-2">
                                例: 基礎工事、外壁工事、内装工事など
                            </p>
                        </div>
                    )}

                    <div className="pt-2 border-t border-gray-200">
                        <div className="flex justify-between items-center">
                            <span className="text-sm font-medium text-gray-700">合計</span>
                            <span className="text-lg font-bold text-primary-700">
                                {formatCurrency((params.constructionCostItems || []).reduce((sum, item) => sum + item.amount, 0))}円
                            </span>
                        </div>
                    </div>
                </div>
            </Card>
        </div>
    );
};
