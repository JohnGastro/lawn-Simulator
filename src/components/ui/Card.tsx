import React from 'react';
import { motion } from 'framer-motion';

interface CardProps {
    children: React.ReactNode;
    className?: string;
    delay?: number;
    title?: string;
}

export const Card: React.FC<CardProps> = ({ children, className = '', delay = 0, title }) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay }}
            className={`glass-panel p-6 ${className}`}
        >
            {title && (
                <h3 className="text-lg font-semibold text-gray-700 mb-4 border-b border-gray-100 pb-2">
                    {title}
                </h3>
            )}
            {children}
        </motion.div>
    );
};
