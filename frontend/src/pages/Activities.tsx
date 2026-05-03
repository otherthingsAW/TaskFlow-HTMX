import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import Layout from '@/components/Layout';
import { Activity, ActivityType, CardStatus } from '@/types';
import { activitiesApi } from '@/api';
import {
  Activity as ActivityIcon,
  Plus,
  Edit3,
  ArrowRight,
  Trash2,
  List as ListIcon,
  Clock,
  User,
  ChevronDown,
  Filter,
  Loader2,
} from 'lucide-react';
import { clsx } from 'clsx';

const Activities: React.FC = () => {
  const [filterType, setFilterType] = useState<ActivityType | 'all'>('all');
  const [showFilter, setShowFilter] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    error,
    refetch,
  } = useInfiniteQuery({
    queryKey: ['activities', filterType],
    queryFn: async ({ pageParam }) => {
      const params: { limit: number; cursor?: string; activity_type?: string } = {
        limit: 20,
      };
      if (pageParam) {
        params.cursor = pageParam;
      }
      if (filterType !== 'all') {
        params.activity_type = filterType;
      }
      return activitiesApi.getAll(params);
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => {
      return lastPage.has_more ? lastPage.cursor : undefined;
    },
  });

  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [entry] = entries;
      if (entry.isIntersecting && hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    },
    [hasNextPage, isFetchingNextPage, fetchNextPage]
  );

  useEffect(() => {
    const observer = new IntersectionObserver(handleObserver, {
      rootMargin: '100px',
    });

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => {
      if (loadMoreRef.current) {
        observer.unobserve(loadMoreRef.current);
      }
    };
  }, [handleObserver]);

  useEffect(() => {
    refetch();
  }, [filterType, refetch]);

  const getActivityIcon = (type: ActivityType) => {
    switch (type) {
      case ActivityType.CARD_CREATED:
        return <Plus className="w-4 h-4" />;
      case ActivityType.CARD_UPDATED:
        return <Edit3 className="w-4 h-4" />;
      case ActivityType.CARD_MOVED:
        return <ArrowRight className="w-4 h-4" />;
      case ActivityType.CARD_DELETED:
        return <Trash2 className="w-4 h-4" />;
      case ActivityType.LIST_CREATED:
      case ActivityType.LIST_UPDATED:
      case ActivityType.LIST_DELETED:
        return <ListIcon className="w-4 h-4" />;
      default:
        return <ActivityIcon className="w-4 h-4" />;
    }
  };

  const getActivityColor = (type: ActivityType) => {
    switch (type) {
      case ActivityType.CARD_CREATED:
        return 'bg-green-100 text-green-600';
      case ActivityType.CARD_UPDATED:
        return 'bg-blue-100 text-blue-600';
      case ActivityType.CARD_MOVED:
        return 'bg-purple-100 text-purple-600';
      case ActivityType.CARD_DELETED:
        return 'bg-red-100 text-red-600';
      case ActivityType.LIST_CREATED:
        return 'bg-emerald-100 text-emerald-600';
      case ActivityType.LIST_UPDATED:
        return 'bg-cyan-100 text-cyan-600';
      case ActivityType.LIST_DELETED:
        return 'bg-orange-100 text-orange-600';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  const getActivityLabel = (type: ActivityType) => {
    switch (type) {
      case ActivityType.CARD_CREATED:
        return '创建了任务';
      case ActivityType.CARD_UPDATED:
        return '更新了任务';
      case ActivityType.CARD_MOVED:
        return '移动了任务';
      case ActivityType.CARD_DELETED:
        return '删除了任务';
      case ActivityType.LIST_CREATED:
        return '创建了泳道';
      case ActivityType.LIST_UPDATED:
        return '更新了泳道';
      case ActivityType.LIST_DELETED:
        return '删除了泳道';
      default:
        return '执行了操作';
    }
  };

  const getStatusLabel = (status: CardStatus | null) => {
    if (!status) return null;
    switch (status) {
      case CardStatus.TODO:
        return '待办';
      case CardStatus.IN_PROGRESS:
        return '进行中';
      case CardStatus.DONE:
        return '已完成';
      default:
        return status;
    }
  };

  const getStatusColor = (status: CardStatus | null) => {
    if (!status) return '';
    switch (status) {
      case CardStatus.TODO:
        return 'bg-gray-100 text-gray-700';
      case CardStatus.IN_PROGRESS:
        return 'bg-blue-100 text-blue-700';
      case CardStatus.DONE:
        return 'bg-green-100 text-green-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffSec < 60) {
      return '刚刚';
    } else if (diffMin < 60) {
      return `${diffMin} 分钟前`;
    } else if (diffHour < 24) {
      return `${diffHour} 小时前`;
    } else if (diffDay < 7) {
      return `${diffDay} 天前`;
    } else {
      return date.toLocaleDateString('zh-CN');
    }
  };

  const allActivities: Activity[] = data?.pages.flatMap((page) => page.items) || [];

  const totalCount = data?.pages[0]?.total || 0;

  const activityTypeOptions: { value: ActivityType | 'all'; label: string }[] = [
    { value: 'all', label: '全部活动' },
    { value: ActivityType.CARD_CREATED, label: '创建任务' },
    { value: ActivityType.CARD_UPDATED, label: '更新任务' },
    { value: ActivityType.CARD_MOVED, label: '移动任务' },
    { value: ActivityType.CARD_DELETED, label: '删除任务' },
  ];

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-64">
          <p className="text-red-600 mb-4">加载活动记录失败</p>
          <button
            onClick={() => refetch()}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            重试
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-primary-100 rounded-xl">
                <ActivityIcon className="w-6 h-6 text-primary-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">活动轨迹</h1>
                <p className="text-sm text-gray-500">
                  共 {totalCount} 条活动记录
                </p>
              </div>
            </div>

            <div className="relative">
              <button
                onClick={() => setShowFilter(!showFilter)}
                className="flex items-center px-3 py-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Filter className="w-4 h-4 mr-2 text-gray-500" />
                <span className="text-sm text-gray-700">
                  {filterType === 'all'
                    ? '全部活动'
                    : activityTypeOptions.find((o) => o.value === filterType)?.label || '筛选'}
                </span>
                <ChevronDown className="w-4 h-4 ml-2 text-gray-400" />
              </button>

              {showFilter && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowFilter(false)}
                  />
                  <div className="absolute right-0 top-12 z-20 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1">
                    {activityTypeOptions.map((option) => (
                      <button
                        key={option.value}
                        onClick={() => {
                          setFilterType(option.value);
                          setShowFilter(false);
                        }}
                        className={clsx(
                          'w-full text-left px-4 py-2 text-sm transition-colors',
                          filterType === option.value
                            ? 'bg-primary-50 text-primary-700'
                            : 'text-gray-700 hover:bg-gray-50'
                        )}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {allActivities.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-500">
              <ActivityIcon className="w-16 h-16 mb-4 opacity-30" />
              <p className="text-lg font-medium">暂无活动记录</p>
              <p className="text-sm mt-1">当有任务变更时，活动记录将显示在这里</p>
            </div>
          ) : (
            <div className="space-y-3">
              {allActivities.map((activity, index) => (
                <div
                  key={`${activity.id}-${index}`}
                  className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start space-x-4">
                    <div
                      className={clsx(
                        'flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center',
                        getActivityColor(activity.activity_type)
                      )}
                    >
                      {getActivityIcon(activity.activity_type)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-medium text-gray-900">
                            {activity.user?.full_name || activity.user?.username || '系统'}
                          </span>
                          <span className="text-sm text-gray-500">
                            {getActivityLabel(activity.activity_type)}
                          </span>
                        </div>
                        <div className="flex items-center space-x-1 text-gray-400">
                          <Clock className="w-3.5 h-3.5" />
                          <span className="text-xs">{formatTime(activity.created_at)}</span>
                        </div>
                      </div>

                      {activity.description && (
                        <p className="text-sm text-gray-600 mt-1">
                          {activity.description}
                        </p>
                      )}

                      {(activity.old_status || activity.new_status) && (
                        <div className="flex items-center space-x-2 mt-2">
                          {activity.old_status && (
                            <span
                              className={clsx(
                                'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                                getStatusColor(activity.old_status)
                              )}
                            >
                              {getStatusLabel(activity.old_status)}
                            </span>
                          )}
                          {activity.old_status && activity.new_status && (
                            <ArrowRight className="w-3 h-3 text-gray-400" />
                          )}
                          {activity.new_status && (
                            <span
                              className={clsx(
                                'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                                getStatusColor(activity.new_status)
                              )}
                            >
                              {getStatusLabel(activity.new_status)}
                            </span>
                          )}
                        </div>
                      )}

                      {activity.card && (
                        <div className="mt-2 inline-flex items-center px-3 py-1.5 bg-gray-50 rounded-lg">
                          <div className="w-2 h-2 bg-primary-500 rounded-full mr-2"></div>
                          <span className="text-xs text-gray-700">
                            {activity.card.title}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              <div ref={loadMoreRef} className="py-8">
                {isFetchingNextPage && (
                  <div className="flex items-center justify-center">
                    <Loader2 className="w-6 h-6 text-primary-600 animate-spin" />
                    <span className="ml-2 text-sm text-gray-500">加载更多...</span>
                  </div>
                )}
                {!hasNextPage && allActivities.length > 0 && (
                  <p className="text-center text-sm text-gray-400">
                    已加载全部活动记录
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Activities;
