import React, { useState, useRef } from 'react';
import type { SimulationResult, LoanParams } from '../../utils/mortgage';
import { PdfTemplate } from './PdfTemplate';
import { X, Eye } from 'lucide-react';

interface PdfPreviewProps {
    result: SimulationResult;
    params: LoanParams;
}

export const PdfPreview: React.FC<PdfPreviewProps> = ({ result, params }) => {
    const [isOpen, setIsOpen] = useState(false);
    const previewRef = useRef<HTMLDivElement>(null);

    return (
        <>
            {/* プレビューボタン */}
            <button
                onClick={() => setIsOpen(true)}
                className="fixed bottom-4 right-4 z-50 flex items-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg shadow-lg hover:bg-blue-700 transition-colors font-medium"
                title="PDFプレビュー"
            >
                <Eye size={18} />
                <span className="hidden sm:inline">PDFプレビュー</span>
            </button>

            {/* モーダル */}
            {isOpen && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg shadow-2xl w-full max-w-7xl h-full max-h-[90vh] flex flex-col">
                        {/* ヘッダー */}
                        <div className="flex items-center justify-between p-4 border-b border-gray-200">
                            <h2 className="text-xl font-bold text-gray-800">PDFプレビュー（デバッグ用）</h2>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* プレビューコンテンツ */}
                        <div className="flex-1 overflow-auto p-4 bg-gray-100">
                            <div 
                                className="bg-white shadow-lg mx-auto" 
                                style={{ 
                                    width: '297mm', 
                                    maxWidth: '100%',
                                    aspectRatio: '297/210',
                                    display: 'flex',
                                    flexDirection: 'column'
                                }}
                            >
                                <PdfTemplate ref={previewRef} result={result} params={params} previewMode={true} />
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};


