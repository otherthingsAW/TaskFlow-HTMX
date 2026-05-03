import React, { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Card as CardType, CardStatus } from '@/types';
import { MoreHorizontal, Calendar, Clock, User, Trash2 } from 'lucide-react';
import { clsx } from 'clsx';

interface KanbanCardProps {
  card: CardType;
  onDelete?: (id: number) => void;
  onEdit?: (card: CardType) => void;
}

const KanbanCard: React.FC<KanbanCardProps> = ({ card, onDelete, onEdit }) => {
  const [showMenu, setShowMenu] = useState(false);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: `card-${card.id}` });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const getStatusColor = (status: CardStatus) => {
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

  const getStatusLabel = (status: CardStatus) => {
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

  const formatDate = (dateString: string | null) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    const isOverdue = date < new Date() && card.status !== CardStatus.DONE;
    
    return {
      text: date.toLocaleDateString('zh-CN'),
      isOverdue,
    };
  };

  const dueDate = formatDate(card.due_date);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group relative"
    >
      <div
        {...attributes}
        {...listeners}
        onClick={(e) => {
          if (showMenu) {
            e.stopPropagation();
          }
        }}
        className={clsx(
          'bg-white rounded-lg shadow-sm border border-gray-200 p-4 cursor-grab active:cursor-grabbing hover:shadow-md transition-all',
          isDragging && 'shadow-lg ring-2 ring-primary-500'
        )}
      >
        <div className="flex justify-between items-start mb-2">
          <h4 className="font-medium text-gray-900 text-sm line-clamp-2 flex-1 pr-2">
            {card.title}
          </h4>
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowMenu(!showMenu);
              }}
              className="p-1 rounded-md hover:bg-gray-100 transition-colors opacity-0 group-hover:opacity-100"
            >
              <MoreHorizontal className="w-4 h-4 text-gray-500" />
            </button>
            
            {showMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowMenu(false)}
                />
                <div className="absolute right-0 top-8 z-20 w-36 bg-white rounded-lg shadow-lg border border-gray-200 py-1">
                  <button
                    onClick={() => {
                      onEdit?.(card);
                      setShowMenu(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    编辑
                  </button>
                  <button
                    onClick={() => {
                      onDelete?.(card.id);
                      setShowMenu(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <div className="flex items-center">
                      <Trash2 className="w-4 h-4 mr-2" />
                      删除
                    </div>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {card.description && (
          <p className="text-xs text-gray-500 mb-3 line-clamp-2">
            {card.description}
          </p>
        )}

        <div className="flex items-center justify-between mt-auto pt-2 border-t border-gray-100">
          <div className="flex items-center space-x-2">
            <span
              className={clsx(
                'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
                getStatusColor(card.status)
              )}
            >
              {getStatusLabel(card.status)}
            </span>
            
            {dueDate && (
              <div className={clsx(
                'inline-flex items-center text-xs',
                dueDate.isOverdue ? 'text-red-600' : 'text-gray-500'
              )}>
                {dueDate.isOverdue ? (
                  <Clock className="w-3 h-3 mr-1" />
                ) : (
                  <Calendar className="w-3 h-3 mr-1" />
                )}
                {dueDate.text}
              </div>
            )}
          </div>

          {card.assignee_id && (
            <div className="flex items-center">
              <User className="w-3 h-3 text-gray-400 mr-1" />
              <span className="text-xs text-gray-500">#{card.assignee_id}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default KanbanCard;
