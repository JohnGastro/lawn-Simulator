import type { LoanParams } from './mortgage';

export interface SavedCustomerData {
    id: string;
    name: string;
    params: LoanParams;
    createdAt: string;
    updatedAt: string;
}

const STORAGE_KEY = 'mortgage_customers';

/**
 * ローカルストレージから全顧客データを取得
 */
export const getAllCustomers = (): SavedCustomerData[] => {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        if (!data) return [];
        return JSON.parse(data);
    } catch (error) {
        console.error('Failed to load customers:', error);
        return [];
    }
};

/**
 * 顧客データを保存
 */
export const saveCustomer = (params: LoanParams): SavedCustomerData => {
    const customers = getAllCustomers();
    const now = new Date().toISOString();
    
    // 既存の顧客データがあるかチェック（お名前で判定）
    const existingIndex = params.customerName 
        ? customers.findIndex(c => c.name === params.customerName)
        : -1;
    
    const customerData: SavedCustomerData = {
        id: existingIndex >= 0 ? customers[existingIndex].id : `customer-${Date.now()}`,
        name: params.customerName || '無名のお客様',
        params: { ...params },
        createdAt: existingIndex >= 0 ? customers[existingIndex].createdAt : now,
        updatedAt: now,
    };

    if (existingIndex >= 0) {
        // 既存データを更新
        customers[existingIndex] = customerData;
    } else {
        // 新規追加
        customers.push(customerData);
    }

    // 作成日時でソート（新しい順）
    customers.sort((a, b) => 
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );

    localStorage.setItem(STORAGE_KEY, JSON.stringify(customers));
    return customerData;
};

/**
 * 顧客データを削除
 */
export const deleteCustomer = (id: string): boolean => {
    try {
        const customers = getAllCustomers();
        const filtered = customers.filter(c => c.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
        return true;
    } catch (error) {
        console.error('Failed to delete customer:', error);
        return false;
    }
};

/**
 * IDで顧客データを取得
 */
export const getCustomerById = (id: string): SavedCustomerData | null => {
    const customers = getAllCustomers();
    return customers.find(c => c.id === id) || null;
};



