import { useState, useMemo } from 'react';
import { Header } from './components/Header';
import { LoanForm } from './components/LoanForm';
import { Dashboard } from './components/Dashboard';
import { ExitSimulationCard } from './components/ExitSimulationCard';
import { PaymentGraph } from './components/PaymentGraph';
import { RepaymentSchedule } from './components/RepaymentSchedule';
import { RentalYieldCard } from './components/RentalYieldCard';
import { PdfTemplate } from './components/Pdf/PdfTemplate';
import { PdfPreview } from './components/Pdf/PdfPreview';
import { usePdfGenerator } from './hooks/usePdfGenerator';
import { useDebounce } from './hooks/useDebounce';
import { calculateMortgage } from './utils/mortgage';
import type { LoanParams, ClosingCostItem } from './utils/mortgage';
import { motion } from 'framer-motion';

function App() {
  const defaultClosingCostItems: ClosingCostItem[] = [
    { id: 'item-0', name: '契約書印紙代', amount: 10000 },
    { id: 'item-1', name: '登記費用', amount: 250000 },
    { id: 'item-2', name: '金消契約印紙代', amount: 24600 },
    { id: 'item-3', name: '融資事務手数料', amount: 750000 },
    { id: 'item-4', name: 'ローン保証料', amount: 946700 },
    { id: 'item-5', name: '団体信用生命保険料', amount: 0 },
    { id: 'item-6', name: '火災保険料', amount: 100000 },
    { id: 'item-7', name: '仲介手数料', amount: 0 },
    { id: 'item-8', name: '固定資産税清算金', amount: 100000 },
    { id: 'item-9', name: '新しい家具・家電', amount: 0 },
    { id: 'item-10', name: '引っ越し費用', amount: 250000 },
    { id: 'item-11', name: 'リフォーム費用', amount: 18000000 },
    { id: 'item-12', name: '予備費', amount: 300000 },
  ];

  const defaultClosingCostTotal = defaultClosingCostItems.reduce((sum, item) => sum + item.amount, 0);

  const [loanParams, setLoanParams] = useState<LoanParams>({
    customerName: '',
    loanType: 'mortgage',
    principal: 30000000 + defaultClosingCostTotal,
    propertyPrice: 30000000,
    closingCostEstimate: defaultClosingCostTotal,
    interestRate: 1.2,
    years: 35,
    bonusPaymentAmount: 0,
    bonusTimes: 2,
    bonusMonths: [6, 12],
    closingCostItems: defaultClosingCostItems,
  });

  const [yearsToSell, setYearsToSell] = useState<number>(10);

  const { componentRef, generatePdf } = usePdfGenerator();

  // 入力が終わってから計算するためにdebounceを適用
  const debouncedLoanParams = useDebounce(loanParams, 500);

  const result = useMemo(() => {
    return calculateMortgage(debouncedLoanParams);
  }, [debouncedLoanParams]);

  return (
    <div className="min-h-screen pb-20">
      <Header onDownload={() => generatePdf('資金計画書.pdf')} />

      {/* Hidden PDF Template */}
      <PdfTemplate ref={componentRef} result={result} params={loanParams} />

      {/* PDF Preview (デバッグ用) */}
      <PdfPreview result={result} params={loanParams} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col lg:flex-row gap-8">
        {/* Left Column: Input Form */}
        <motion.div
          initial={{ x: -50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="w-full lg:w-1/3 lg:max-w-md shrink-0 space-y-6"
        >
          <LoanForm params={loanParams} onChange={setLoanParams} />
        </motion.div>

        {/* Right Column: Dashboard & Graphs */}
        <motion.div
          initial={{ x: 50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="w-full lg:flex-1 space-y-6"
        >
          <Dashboard result={result} params={loanParams} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ExitSimulationCard
              result={result}
              yearsToSell={yearsToSell}
              onYearsChange={setYearsToSell}
              maxYears={loanParams.years}
            />
            <PaymentGraph result={result} />
          </div>

          {/* 利回りシミュレーション */}
          <RentalYieldCard params={loanParams} result={result} />

          {/* 返済予定表 */}
          <RepaymentSchedule result={result} />
        </motion.div>
      </main>
    </div>
  );
}

export default App;
