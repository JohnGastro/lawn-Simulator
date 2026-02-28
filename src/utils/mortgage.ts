/**
 * 住宅ローン計算ユーティリティ
 */

export interface SimulationResult {
    monthlyPayment: number;
    bonusPayment: number;
    totalPayment: number;
    totalInterest: number;
    monthlyPrincipal: number; // 月々払いの元本部分
    bonusPrincipal: number;   // ボーナス払いの元本部分
    closingCosts: number;     // 諸経費
    totalCost: number;        // 総費用 (総支払額 + 諸経費)
    schedule: ScheduleItem[];
}

export interface ScheduleItem {
    month: number;
    year: number;
    balance: number;       // 残高
    payment: number;       // 支払額
    principal: number;     // 元本充当額
    interest: number;      // 利息分
    isBonusMonth: boolean;
}

export type PercentageBase = 'principal' | 'propertyPrice'; // %計算の基準

export interface ClosingCostItem {
    id: string;
    name: string;  // 項目名（例: 不動産取得税、登録免許税など）
    amount: number; // 金額 (円)
    percentage?: number; // 割合 (%)
    percentageBase?: PercentageBase; // %計算の基準（借入額 or 物件価格）
}

export type LoanType = 'flat35' | 'mortgage';

export interface ConstructionCostItem {
    id: string;
    name: string;  // 項目名（例: 基礎工事、外壁工事など）
    amount: number; // 金額 (円)
    percentage?: number; // 割合 (%)
    percentageBase?: PercentageBase; // %計算の基準（借入額 or 物件価格）
}

export interface LoanParams {
    customerName?: string;  // お客様名
    loanType: LoanType;    // ローンタイプ: 'flat35' | 'mortgage'
    principal: number;     // 借入金額 (円)
    propertyPrice?: number; // 物件価格 (円)
    closingCostEstimate?: number; // 諸費用概算 (円)
    interestRate: number;  // 年利 (%)
    years: number;         // 返済期間 (年)
    bonusPaymentAmount?: number; // ボーナス払いの希望額 (1回あたり)
    bonusTimes?: number; // 年間のボーナス回数
    bonusMonths?: number[]; // ボーナス月
    closingCostItems?: ClosingCostItem[]; // 諸経費項目リスト
    constructionCostItems?: ConstructionCostItem[]; // 建築費内訳項目リスト
}

/**
 * 元利均等返済の毎月返済額を計算 (PMT)
 * フラット35と住宅ローン共通の計算式
 * 
 * 計算式: PMT = P * r * (1+r)^n / ((1+r)^n - 1)
 * P: 元本, r: 月利 (年利/100/12), n: 返済回数 (年数*12)
 * 
 * 例: 3000万円、年利1.2%、35年の場合
 * - 月利 = 1.2 / 100 / 12 = 0.001
 * - 返済回数 = 35 * 12 = 420回
 * - PMT ≈ 87,510円/月
 */
export const calculatePMT = (principal: number, monthlyRate: number, payments: number): number => {
    if (monthlyRate === 0) return principal / payments;
    const pow = Math.pow(1 + monthlyRate, payments);
    return Math.floor((principal * monthlyRate * pow) / (pow - 1));
};

/**
 * 毎月の返済額から借入可能元本を逆算 (PV)
 * PV = PMT * ((1+r)^n - 1) / (r * (1+r)^n)
 */
export const calculatePV = (payment: number, monthlyRate: number, payments: number): number => {
    if (monthlyRate === 0) return payment * payments;
    const pow = Math.pow(1 + monthlyRate, payments);
    return Math.floor((payment * (pow - 1)) / (monthlyRate * pow));
};

/**
 * 住宅ローン計算メイン関数
 * ボーナス払いがある場合は、希望ボーナス額から元本を逆算して割り振る
 * 
 * フラット35と住宅ローンの計算方法:
 * - 両方とも元利均等返済の計算式を使用（PMT式）
 * - フラット35: 全期間固定金利、返済期間10年〜35年
 * - 住宅ローン: 変動金利や固定期間選択型など様々（ここでは入力された金利で固定として計算）
 * - 計算式自体は同じ: PMT = P * r * (1+r)^n / ((1+r)^n - 1)
 */
export const calculateMortgage = (params: LoanParams): SimulationResult => {
    const { principal, interestRate, years, loanType, bonusPaymentAmount = 0, closingCostItems = [] } = params;
    const closingCosts = closingCostItems.reduce((sum, item) => sum + item.amount, 0);
    
    // フラット35の返済期間制限チェック（10年〜35年）
    if (loanType === 'flat35') {
        if (years < 10 || years > 35) {
            console.warn(`フラット35の返済期間は10年〜35年です。現在の設定: ${years}年`);
        }
    }
    
    // 月利の計算（年利を12で割る）
    const monthlyRate = interestRate / 100 / 12;
    const totalMonths = years * 12;

    // ボーナス返済の設定 (年2回)
    // ボーナス返済分元本の逆算
    // ボーナス支払い1回額 = (ボーナス元本 * 半年利 * (1+半年利)^(年数*2)) / ((1+半年利)^(年数*2) - 1)
    // これを逆算して BonusPrincipal を求める

    const bonusMonths = params.bonusMonths && params.bonusMonths.length > 0 ? params.bonusMonths : [6, 12];
    const hasBonus = bonusPaymentAmount > 0 && bonusMonths.length > 0;

    let bonusPrincipal = 0;
    let monthlyLoanPrincipal = principal;

    if (hasBonus) {
        // ボーナス払いの計算
        // 日本の住宅ローン（フラット35含む）では「毎月払い」と「ボーナス払い」は
        // 独立した2つのローンとして計算して合算するのが通例
        
        // ボーナス払いは年2回（6月・12月）を想定
        // ボーナス払いの金利計算: 半年ごとの複利計算
        // 半年利 = 年利 / 2
        const semiAnnualRate = interestRate / 100 / 2;
        const bonusPaymentsCount = years * 2; // 年2回 × 年数

        // ボーナス払い1回分から、借入可能な元本(bonusPrincipal)を逆算
        // bonusPayment = P * r * (1+r)^n ...
        // P = bonusPayment * ((1+r)^n - 1) / (r * (1+r)^n)
        bonusPrincipal = calculatePV(bonusPaymentAmount, semiAnnualRate, bonusPaymentsCount);

        // 元本総額を超えないように調整（ありえない設定への対処）
        if (bonusPrincipal > principal) {
            bonusPrincipal = principal;
        }

        monthlyLoanPrincipal = principal - bonusPrincipal;
    }

    // 月々の支払い計算
    const monthlyPayment = calculatePMT(monthlyLoanPrincipal, monthlyRate, totalMonths);

    // スケジュール生成
    const schedule: ScheduleItem[] = [];
    let currentBalanceMonthly = monthlyLoanPrincipal;
    let currentBalanceBonus = bonusPrincipal;

    let totalInterest = 0;
    const activeBonusMonths = hasBonus ? bonusMonths : [];

    for (let i = 1; i <= totalMonths; i++) {
        // ボーナス月の判定: 月番号を計算 (1月=1, 2月=2, ..., 12月=12, 13月=1, ...)
        // (i - 1) % 12 で 0-11 の値になり、+1 で 1-12 に変換
        const monthNumber = ((i - 1) % 12) + 1;
        const isBonusMonth = activeBonusMonths.includes(monthNumber);
        // ※実際には「返済開始月」が必要だが、簡易シミュレーションとして1年目1月開始と仮定

        // 1. 月々返済部分
        const interestMonthly = Math.floor(currentBalanceMonthly * monthlyRate);
        let principalMonthly = monthlyPayment - interestMonthly;

        // 最終回調整
        if (currentBalanceMonthly - principalMonthly < 0) {
            principalMonthly = currentBalanceMonthly;
        }

        currentBalanceMonthly -= principalMonthly;

        // 2. ボーナス返済部分
        let paymentThisMonth = monthlyPayment;
        let interestBonus = 0;
        let principalBonusPart = 0;
        let bonusPay = 0;

        // ボーナス払いの計算方法:
        // 日本の住宅ローン（フラット35含む）では、ボーナス払い分は独立したローンとして扱う
        // ボーナス月（6月・12月）にのみ返済が発生し、半年分の利息をまとめて支払う
        // ボーナス月でない月は、ボーナス分の残高は減らない（利息も発生しない）

        if (isBonusMonth && bonusPrincipal > 0) {
            // 半年分の利息を計算（半年利を使用）
            const semiAnnualRate = interestRate / 100 / 2;
            interestBonus = Math.floor(currentBalanceBonus * semiAnnualRate);
            bonusPay = bonusPaymentAmount;

            principalBonusPart = bonusPay - interestBonus;

            // 最終回調整
            if (currentBalanceBonus - principalBonusPart < 0) {
                principalBonusPart = currentBalanceBonus;
                bonusPay = principalBonusPart + interestBonus;
            }
            currentBalanceBonus -= principalBonusPart;
            paymentThisMonth += bonusPay;
        }

        const totalInterestThisMonth = interestMonthly + interestBonus;
        const totalPrincipalThisMonth = principalMonthly + principalBonusPart;
        totalInterest += totalInterestThisMonth;

        schedule.push({
            month: i,
            year: Math.ceil(i / 12),
            balance: currentBalanceMonthly + currentBalanceBonus,
            payment: paymentThisMonth,
            principal: totalPrincipalThisMonth,
            interest: totalInterestThisMonth,
            isBonusMonth: isBonusMonth && bonusPrincipal > 0 && bonusPay > 0
        });

        if (currentBalanceMonthly <= 0 && currentBalanceBonus <= 0) break;
    }

    const totalPayment = schedule.reduce((acc, item) => acc + item.payment, 0);
    
    return {
        monthlyPayment,
        bonusPayment: bonusPaymentAmount,
        totalPayment,
        totalInterest,
        monthlyPrincipal: monthlyLoanPrincipal,
        bonusPrincipal,
        closingCosts,
        totalCost: totalPayment + closingCosts,
        schedule
    };
};

/**
 * n年後の残債を取得
 */
export const getRemainingBalance = (result: SimulationResult, years: number): number => {
    const targetMonth = years * 12;
    if (targetMonth >= result.schedule.length) return 0;
    return result.schedule[targetMonth - 1].balance;
};

/**
 * n年間の総支払額を取得
 */
export const getTotalPaymentUpToYears = (result: SimulationResult, years: number): number => {
    const targetMonth = years * 12;
    if (targetMonth >= result.schedule.length) {
        return result.totalPayment;
    }
    return result.schedule.slice(0, targetMonth).reduce((sum, item) => sum + item.payment, 0);
};
