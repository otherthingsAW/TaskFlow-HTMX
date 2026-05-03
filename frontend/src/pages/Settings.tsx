import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Layout from '@/components/Layout';
import { UserSettings, ReminderFrequency, UserSettingsUpdate } from '@/types';
import { settingsApi } from '@/api';
import { Settings as SettingsIcon, Bell, Mail, Smartphone, Save, AlertCircle } from 'lucide-react';
import { clsx } from 'clsx';

const Settings: React.FC = () => {
  const [formData, setFormData] = useState<UserSettingsUpdate>({
    reminder_frequency: ReminderFrequency.DAILY,
    email_notifications: true,
    push_notifications: true,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: settingsApi.get,
  });

  useEffect(() => {
    if (settings) {
      setFormData({
        reminder_frequency: settings.reminder_frequency,
        email_notifications: settings.email_notifications,
        push_notifications: settings.push_notifications,
      });
    }
  }, [settings]);

  const updateMutation = useMutation({
    mutationFn: (data: UserSettingsUpdate) => settingsApi.update(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      setMessage({ type: 'success', text: '设置保存成功！' });
      setTimeout(() => setMessage(null), 3000);
    },
    onError: () => {
      setMessage({ type: 'error', text: '保存失败，请稍后重试' });
      setTimeout(() => setMessage(null), 3000);
    },
    onSettled: () => {
      setIsSaving(false);
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    updateMutation.mutate(formData);
  };

  const handleToggle = (key: keyof UserSettingsUpdate) => {
    if (key === 'email_notifications' || key === 'push_notifications') {
      setFormData({
        ...formData,
        [key]: !formData[key],
      });
    }
  };

  const handleReminderChange = (value: string) => {
    setFormData({
      ...formData,
      reminder_frequency: value as ReminderFrequency,
    });
  };

  const getReminderLabel = (frequency: ReminderFrequency) => {
    switch (frequency) {
      case ReminderFrequency.NONE:
        return '不提醒';
      case ReminderFrequency.INSTANT:
        return '即时提醒';
      case ReminderFrequency.DAILY:
        return '每日汇总';
      case ReminderFrequency.WEEKLY:
        return '每周汇总';
      default:
        return frequency;
    }
  };

  const getReminderDescription = (frequency: ReminderFrequency) => {
    switch (frequency) {
      case ReminderFrequency.NONE:
        return '不会收到任何任务提醒';
      case ReminderFrequency.INSTANT:
        return '任务有更新时立即收到提醒';
      case ReminderFrequency.DAILY:
        return '每天一次汇总所有任务提醒';
      case ReminderFrequency.WEEKLY:
        return '每周一次汇总所有任务提醒';
      default:
        return '';
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-2xl mx-auto">
        <div className="space-y-6">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-primary-100 rounded-xl">
              <SettingsIcon className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">用户设置</h1>
              <p className="text-sm text-gray-500">管理您的通知偏好和个人设置</p>
            </div>
          </div>

          {message && (
            <div
              className={clsx(
                'flex items-center p-4 rounded-lg',
                message.type === 'success'
                  ? 'bg-green-50 border border-green-200'
                  : 'bg-red-50 border border-red-200'
              )}
            >
              <AlertCircle
                className={clsx(
                  'w-5 h-5 mr-2',
                  message.type === 'success' ? 'text-green-500' : 'text-red-500'
                )}
              />
              <span
                className={clsx(
                  'text-sm',
                  message.type === 'success' ? 'text-green-700' : 'text-red-700'
                )}
              >
                {message.text}
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center space-x-2 mb-1">
                  <Bell className="w-5 h-5 text-gray-600" />
                  <h2 className="text-lg font-semibold text-gray-900">
                    通知设置
                  </h2>
                </div>
                <p className="text-sm text-gray-500">
                  选择您希望接收任务提醒的方式和频率
                </p>
              </div>

              <div className="p-6 space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    提醒频率
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      ReminderFrequency.NONE,
                      ReminderFrequency.INSTANT,
                      ReminderFrequency.DAILY,
                      ReminderFrequency.WEEKLY,
                    ].map((frequency) => (
                      <button
                        key={frequency}
                        type="button"
                        onClick={() => handleReminderChange(frequency)}
                        className={clsx(
                          'p-4 rounded-lg border-2 text-left transition-all',
                          formData.reminder_frequency === frequency
                            ? 'border-primary-500 bg-primary-50'
                            : 'border-gray-200 hover:border-gray-300'
                        )}
                      >
                        <div
                          className={clsx(
                            'font-medium text-sm',
                            formData.reminder_frequency === frequency
                              ? 'text-primary-700'
                              : 'text-gray-700'
                          )}
                        >
                          {getReminderLabel(frequency)}
                        </div>
                        <div
                          className={clsx(
                            'text-xs mt-1',
                            formData.reminder_frequency === frequency
                              ? 'text-primary-600'
                              : 'text-gray-500'
                          )}
                        >
                          {getReminderDescription(frequency)}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="block text-sm font-medium text-gray-700">
                    通知渠道
                  </label>
                  
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <Mail className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          邮件通知
                        </div>
                        <div className="text-xs text-gray-500">
                          通过邮件接收任务提醒
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggle('email_notifications')}
                      className={clsx(
                        'relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
                        formData.email_notifications
                          ? 'bg-primary-600'
                          : 'bg-gray-200'
                      )}
                    >
                      <span
                        className={clsx(
                          'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
                          formData.email_notifications
                            ? 'translate-x-5'
                            : 'translate-x-0'
                        )}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-green-100 rounded-lg">
                        <Smartphone className="w-5 h-5 text-green-600" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          推送通知
                        </div>
                        <div className="text-xs text-gray-500">
                          在浏览器中接收推送通知
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggle('push_notifications')}
                      className={clsx(
                        'relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2',
                        formData.push_notifications
                          ? 'bg-primary-600'
                          : 'bg-gray-200'
                      )}
                    >
                      <span
                        className={clsx(
                          'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
                          formData.push_notifications
                            ? 'translate-x-5'
                            : 'translate-x-0'
                        )}
                      />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary-500/20"
              >
                {isSaving ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                ) : (
                  <Save className="w-5 h-5 mr-2" />
                )}
                保存设置
              </button>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  );
};

export default Settings;
