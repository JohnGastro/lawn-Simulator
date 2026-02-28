import React from 'react';
import { motion } from 'framer-motion';
import { Calculator, Download } from 'lucide-react';

interface HeaderProps {
    onDownload?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onDownload }) => {
    return (
        <motion.header
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="sticky top-0 z-50 px-6 py-4 glass-panel rounded-none border-t-0 border-x-0 mb-8"
        >
            <div className="max-w-7xl mx-auto flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg text-white shadow-lg">
                        <Calculator size={24} />
                    </div>
                    <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-gray-800 to-gray-600">
                        Smart Mortgage
                        <span className="text-sm font-normal text-gray-500 ml-2 block sm:inline">プレミアム住宅ローンシミュレーター</span>
                    </h1>
                </div>

                {onDownload && (
                    <button
                        onClick={onDownload}
                        className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors shadow-lg text-sm font-medium"
                    >
                        <Download size={16} />
                        <span className="hidden sm:inline">資金計画書 (PDF)</span>
                    </button>
                )}
            </div>
        </motion.header>
    );
};
