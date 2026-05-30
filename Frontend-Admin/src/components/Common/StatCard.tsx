import { motion } from 'framer-motion';
import { IconType } from 'react-icons';
import { FiTrendingUp, FiTrendingDown } from 'react-icons/fi';

interface StatCardProps {
    title: string;
    value: number;
    icon: IconType;
    color: string;
    trend?: number;
    trendLabel?: string;
}

export default function StatCard({
    title,
    value,
    icon: Icon,
    color,
    trend,
    trendLabel
}: StatCardProps) {
    const isPositive = trend ? trend > 0 : undefined;

    return (
        <motion.div
            whileHover={{
                scale: 1.05,
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)"
            }}
            transition={{ type: "spring", stiffness: 300 }}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden"
        >
            <div className="p-6">
                <div className="flex items-center justify-between">
                    <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                        className={`${color} p-3 rounded-lg text-white`}
                    >
                        <Icon className="w-6 h-6" />
                    </motion.div>

                    {trend !== undefined && (
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className={`flex items-center gap-1 text-sm ${isPositive ? 'text-green-600' : 'text-red-600'
                                }`}
                        >
                            {isPositive ? <FiTrendingUp /> : <FiTrendingDown />}
                            <span>{Math.abs(trend)}%</span>
                        </motion.div>
                    )}
                </div>

                <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="mt-4"
                >
                    <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</h3>
                    <motion.p
                        className="text-3xl font-bold text-gray-900 dark:text-white mt-1"
                        key={value}
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 500 }}
                    >
                        {value.toLocaleString()}
                    </motion.p>
                    {trendLabel && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{trendLabel}</p>
                    )}
                </motion.div>
            </div>

            <motion.div
                className="h-1 bg-gradient-to-r from-transparent via-current to-transparent"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.4, duration: 0.8 }}
                style={{ color: color.replace('bg-', '') }}
            />
        </motion.div>
    );
}