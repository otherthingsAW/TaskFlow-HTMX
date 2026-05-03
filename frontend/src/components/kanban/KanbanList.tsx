import React, { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { ListWithCards, CardStatus, Card as CardType } from '@/types';
import KanbanCard from './KanbanCard';
import { Plus, MoreHorizontal, Trash2, Edit2 } from 'lucide-react';
import { clsx } from 'clsx';

interface KanbanListProps {
  list: ListWithCards;
  onAddCard?: (listId: number, status: CardStatus) => void;
  onDeleteCard?: (id: number) => void;
  onEditCard?: (card: CardType) => void;
  onEditList?: (list: ListWithCards) => void;
  onDeleteList?: (id: number) => void;
}

const KanbanList: React.FC<KanbanListProps> = ({
  list,
  onAddCard,
  onDeleteCard,
  onEditCard,
  onEditList,
  onDeleteList,
}) => {
  const [showMenu, setShowMenu] = useState(false);

  const { setNodeRef, isOver } = useDroppable({
    id: `list-${list.id}`,
  });

  const cardIds = list.cards.map((card) => `card-${card.id}`);

  const getStatusColor = (status: CardStatus) => {
    switch (status) {
      case CardStatus.TODO:
        return 'border-gray-400';
      case CardStatus.IN_PROGRESS:
        return 'border-blue-500';
      case CardStatus.DONE:
        return 'border-green-500';
      default:
        return 'border-gray-400';
    }
  };

  const getHeaderBg = (status: CardStatus) => {
    switch (status) {
      case CardStatus.TODO:
        return 'bg-gray-50';
      case CardStatus.IN_PROGRESS:
        return 'bg-blue-50';
      case CardStatus.DONE:
        return 'bg-green-50';
      default:
        return 'bg-gray-50';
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

  return (
    <div
      className={clsx(
        'flex-shrink-0 w-80 bg-gray-100 rounded-xl overflow-hidden flex flex-col max-h-[calc(100vh-200px)]',
        isOver && 'ring-2 ring-primary-500'
      )}
    >
      <div
        className={clsx(
          'px-4 py-3 border-l-4 flex items-center justify-between',
          getHeaderBg(list.status),
          getStatusColor(list.status)
        )}
      >
        <div className="flex items-center space-x-2">
          <h3 className="font-semibold text-gray-800">{list.title}</h3>
          <span className="bg-white px-2 py-0.5 rounded-full text-xs font-medium text-gray-600 shadow-sm">
            {list.cards.length}
          </span>
        </div>

        <div className="flex items-center space-x-1">
          <button
            onClick={() => onAddCard?.(list.id, list.status)}
            className="p-1.5 rounded-md hover:bg-white transition-colors"
            title="添加卡片"
          >
            <Plus className="w-4 h-4 text-gray-600" />
          </button>

          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-1.5 rounded-md hover:bg-white transition-colors"
            >
              <MoreHorizontal className="w-4 h-4 text-gray-600" />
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
                      onEditList?.(list);
                      setShowMenu(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center"
                  >
                    <Edit2 className="w-4 h-4 mr-2" />
                    编辑
                  </button>
                  <button
                    onClick={() => {
                      onDeleteList?.(list.id);
                      setShowMenu(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors flex items-center"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    删除
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div
        ref={setNodeRef}
        className="flex-1 overflow-y-auto p-3 space-y-3 scrollbar-hide"
      >
        <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
          {list.cards.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-gray-400">
              <Plus className="w-8 h-8 mb-2 opacity-50" />
              <p className="text-sm">暂无任务</p>
              <button
                onClick={() => onAddCard?.(list.id, list.status)}
                className="mt-2 text-xs text-primary-600 hover:text-primary-700"
              >
                点击添加第一个任务
              </button>
            </div>
          ) : (
            list.cards.map((card) => (
              <KanbanCard
                key={card.id}
                card={card}
                onDelete={onDeleteCard}
                onEdit={onEditCard}
              />
            ))
          )}
        </SortableContext>
      </div>

      <div className="p-3 border-t border-gray-200">
        <button
          onClick={() => onAddCard?.(list.id, list.status)}
          className="w-full flex items-center justify-center py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-200 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4 mr-1" />
          添加卡片
        </button>
      </div>
    </div>
  );
};

export default KanbanList;
