import { motion, Variants } from 'framer-motion';
import { FiUserPlus, FiCheckCircle, FiClock } from 'react-icons/fi';

interface User {
    _id: string;
    name: string;
    role: string;
    createdAt: string;
}

interface Attendance {
    _id: string;
    user: User;
    date: string;
    status: string;
    location: string;
}

interface RecentActivityProps {
    users: User[];
    attendance: Attendance[];
}

export default function RecentActivity({ users, attendance }: RecentActivityProps) {
    const activities = [
        ...users.map(user => ({
            id: user._id,
            type: 'new_user' as const,
            user: user.name,
            role: user.role,
            time: user.createdAt,
            icon: FiUserPlus,
            color: 'text-blue-500',
            bgColor: 'bg-blue-100 dark:bg-blue-900'
        })),
        ...attendance.map(record => ({
            id: record._id,
            type: 'attendance' as const,
            user: record.user?.name || 'Unknown User',
            status: record.status,
            location: record.location,
            time: record.date,
            icon: FiCheckCircle,
            color: 'text-green-500',
            bgColor: 'bg-green-100 dark:bg-green-900'
        }))
    ].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
        .slice(0, 5);

    // Fix: Properly type the variants
    const containerVariants: Variants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1,
                delayChildren: 0.3
            }
        }
    };

    const itemVariants: Variants = {
        hidden: {
            x: -20,
            opacity: 0
        },
        visible: {
            x: 0,
            opacity: 1,
            transition: {
                type: "spring",
                stiffness: 100
            }
        }
    };

    return (
        <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6"
        >
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">
                Recent Activity
            </h2>

            <div className="space-y-4">
                {activities.map((activity, index) => {
                    const Icon = activity.icon;

                    return (
                        <motion.div
                            key={activity.id}
                            variants={itemVariants}
                            whileHover={{ scale: 1.02, x: 5 }}
                            transition={{ type: "spring", stiffness: 300 }}
                            className="flex items-start gap-4 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                        >
                            <motion.div
                                whileHover={{ rotate: 360 }}
                                transition={{ duration: 0.5 }}
                                className={`p-2 rounded-full ${activity.bgColor}`}
                            >
                                <Icon className={`w-4 h-4 ${activity.color}`} />
                            </motion.div>

                            <div className="flex-1">
                                <p className="text-sm text-gray-900 dark:text-white">
                                    {activity.type === 'new_user' ? (
                                        <>
                                            <span className="font-medium">{activity.user}</span> joined as{' '}
                                            <span className="font-medium">{activity.role}</span>
                                        </>
                                    ) : (
                                        <>
                                            <span className="font-medium">{activity.user}</span> marked{' '}
                                            <span className="font-medium capitalize">{activity.status}</span>{' '}
                                            at {activity.location}
                                        </>
                                    )}
                                </p>
                                <div className="flex items-center gap-1 mt-1 text-xs text-gray-500 dark:text-gray-400">
                                    <FiClock className="w-3 h-3" />
                                    <span>{new Date(activity.time).toLocaleString()}</span>
                                </div>
                            </div>

                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ delay: 0.5 + index * 0.1 }}
                                className="w-2 h-2 bg-green-500 rounded-full"
                            />
                        </motion.div>
                    );
                })}
            </div>

            {activities.length === 0 && (
                <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center text-gray-500 dark:text-gray-400 py-8"
                >
                    No recent activity
                </motion.p>
            )}
        </motion.div>
    );
}