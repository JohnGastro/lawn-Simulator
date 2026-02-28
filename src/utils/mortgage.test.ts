import { describe, it, expect } from 'vitest';
import { calculateMortgage, getRemainingBalance } from './mortgage';

describe('Mortgage Calculator', () => {
    it('should calculate standard monthly payment correctly', () => {
        // 3000万円, 1.2%, 35年
        // 予想: 月々約 87,510円 (ネット上のシミュレーター参考値)
        const result = calculateMortgage({
            principal: 30000000,
            interestRate: 1.2,
            years: 35
        });

        expect(result.monthlyPayment).toBeGreaterThan(87000);
        expect(result.monthlyPayment).toBeLessThan(88000);
        expect(result.bonusPayment).toBe(0);
    });

    it('should handle bonus payments correctly', () => {
        // 3000万円, 1.2%, 35年
        // ボーナス払い: 年2回, 10万円希望
        const result = calculateMortgage({
            principal: 30000000,
            interestRate: 1.2,
            years: 35,
            bonusPaymentAmount: 100000,
        });

        // ボーナス分があるため、月々の支払いは減るはず
        // 年間返済額総額はおよそ変わらないか、少し増える（期間短縮効果はないため）
        // ボーナス払い分元本が引かれるため、月々支払いは 87,510 より安くなるはず
        expect(result.monthlyPayment).toBeLessThan(87510);
        expect(result.bonusPayment).toBe(100000);

        // ボーナス元本 + 月々元本 ≒ 3000万円
        // 多少の誤差(四捨五入)は許容
        const totalPrincipal = result.monthlyPrincipal + result.bonusPrincipal;
        expect(totalPrincipal).toBeGreaterThan(29990000);
        expect(totalPrincipal).toBeLessThan(30010000);
    });

    it('should calculate remaining balance correctly', () => {
        const result = calculateMortgage({
            principal: 30000000,
            interestRate: 1.2,
            years: 35
        });

        // 10年後の残債 (ネット参考: 約2250万円程度)
        const balance10Years = getRemainingBalance(result, 10);
        expect(balance10Years).toBeGreaterThan(20000000);
        expect(balance10Years).toBeLessThan(25000000);

        // 35年後は0
        const balance35Years = getRemainingBalance(result, 35);
        expect(balance35Years).toBe(0);
    });
});
