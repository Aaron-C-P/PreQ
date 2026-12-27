import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { notificationService } from '../services/notification.service';
import { Notification } from '../types/dashboard';

const NotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const data = await notificationService.getNotifications(user!.uid);
        setNotifications(data);
      } catch (error) {
        console.error('Error fetching notifications:', error);
      } finally {
        setLoading(false);
      }
    };

    if (user) fetchNotifications();
  }, [user]);

  const markRead = async (id: string) => {
    await notificationService.markAsRead(id);
    setNotifications((all) => all.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const getNotificationColor = (type: Notification['type']) => {
    switch (type) {
      case 'success':
        return 'bg-green-50 dark:bg-green-950/50 text-green-800 dark:text-green-300';
      case 'error':
        return 'bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-300';
      case 'warning':
        return 'bg-yellow-50 dark:bg-yellow-950/50 text-yellow-800 dark:text-yellow-300';
      default:
        return 'bg-blue-50 dark:bg-blue-950 text-blue-800 dark:text-blue-200';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white dark:bg-slate-900 shadow rounded-lg p-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Notifications</h2>
        
        {notifications.length === 0 ? (
          <p className="text-gray-500 dark:text-slate-400 text-center py-4">No notifications</p>
        ) : (
          <div className="space-y-4">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`p-4 rounded-lg ${getNotificationColor(notification.type)}`}
              >
                <div className="flex justify-between items-start">
                  <p className={`text-sm ${notification.read ? '' : 'font-semibold'}`}>{notification.message}</p>
                  {!notification.read && (
                    <button onClick={() => markRead(notification.id)} className="text-xs underline mx-2">Mark read</button>
                  )}
                  <span className="text-xs">
                    {new Date(notification.timestamp).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;