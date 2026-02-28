import React, { useState, useEffect } from 'react';
import { Save, Trash2, X } from 'lucide-react';
import type { SavedCustomerData } from '../utils/storage';
import { getAllCustomers, deleteCustomer } from '../utils/storage';
import type { LoanParams } from '../utils/mortgage';

interface CustomerListProps {
    onSelect: (params: LoanParams) => void;
    onClose: () => void;
}

export const CustomerList: React.FC<CustomerListProps> = ({ onSelect, onClose }) => {
    const [customers, setCustomers] = useState<SavedCustomerData[]>([]);

    useEffect(() => {
        loadCustomers();
    }, []);

    const loadCustomers = () => {
        const data = getAllCustomers();
        setCustomers(data);
    };

    const handleDelete = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (window.confirm('このお客様のデータを削除しますか？')) {
            if (deleteCustomer(id)) {
                loadCustomers();
            }
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('ja-JP', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY', maximumFractionDigits: 0 }).format(val);
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div 
                className="glass-panel p-6 max-w-4xl w-full max-h-[80vh] overflow-hidden flex flex-col relative"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between mb-4 border-b border-gray-200 pb-3">
                    <h3 className="text-lg font-semibold text-gray-700">保存済みお客様一覧</h3>
                    <button
                        onClick={onClose}
                        className="p-2 text-gray-400 hover:text-gray-600 transition-colors rounded-lg hover:bg-gray-100"
                        aria-label="閉じる"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto mt-6">
                    {customers.length === 0 ? (
                        <div className="text-center py-12 text-gray-500">
                            <Save size={48} className="mx-auto mb-4 opacity-50" />
                            <p className="text-lg font-medium mb-2">保存されたデータがありません</p>
                            <p className="text-sm">お客様情報を入力して保存してください</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {customers.map((customer) => (
                                <div
                                    key={customer.id}
                                    onClick={() => {
                                        onSelect(customer.params);
                                        onClose();
                                    }}
                                    className="p-4 bg-white border border-gray-200 rounded-lg hover:border-primary-400 hover:shadow-md transition-all cursor-pointer group"
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-3 mb-2">
                                                <h3 className="text-lg font-semibold text-gray-800">
                                                    {customer.name}
                                                </h3>
                                                <span className="px-2 py-1 text-xs rounded bg-gray-100 text-gray-600">
                                                    {customer.params.loanType === 'flat35' ? 'フラット35' : '住宅ローン'}
                                                </span>
                                            </div>
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm text-gray-600">
                                                <div>
                                                    <span className="text-gray-500">借入金額:</span>{' '}
                                                    <span className="font-medium">{formatCurrency(customer.params.principal)}</span>
                                                </div>
                                                <div>
                                                    <span className="text-gray-500">金利:</span>{' '}
                                                    <span className="font-medium">{customer.params.interestRate}%</span>
                                                </div>
                                                <div>
                                                    <span className="text-gray-500">返済期間:</span>{' '}
                                                    <span className="font-medium">{customer.params.years}年</span>
                                                </div>
                                                {customer.params.bonusPaymentAmount && customer.params.bonusPaymentAmount > 0 && (
                                                    <div>
                                                        <span className="text-gray-500">ボーナス払い:</span>{' '}
                                                        <span className="font-medium">{formatCurrency(customer.params.bonusPaymentAmount)}</span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="mt-2 text-xs text-gray-400">
                                                更新日: {formatDate(customer.updatedAt)}
                                            </div>
                                        </div>
                                        <button
                                            onClick={(e) => handleDelete(customer.id, e)}
                                            className="ml-4 p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                                            title="削除"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};



