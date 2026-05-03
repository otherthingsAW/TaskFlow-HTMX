import React, { useState, useEffect, useCallback } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Layout from '@/components/Layout';
import KanbanList from '@/components/kanban/KanbanList';
import KanbanCard from '@/components/kanban/KanbanCard';
import {
  ListWithCards,
  Card as CardType,
  CardStatus,
  CardCreate,
  CardUpdate,
  CardMove,
  List,
} from '@/types';
import { cardApi, listApi } from '@/api';
import { Plus, X, Save, Trash2, Edit2 } from 'lucide-react';
import { clsx } from 'clsx';

const initialLists: Omit<List, 'id' | 'created_at' | 'updated_at'>[] = [
  { title: '待办', position: 0, status: CardStatus.TODO },
  { title: '进行中', position: 1, status: CardStatus.IN_PROGRESS },
  { title: '已完成', position: 2, status: CardStatus.DONE },
];

const Kanban: React.FC = () => {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeCard, setActiveCard] = useState<CardType | null>(null);
  const [showCardModal, setShowCardModal] = useState(false);
  const [showListModal, setShowListModal] = useState(false);
  const [editingCard, setEditingCard] = useState<CardType | null>(null);
  const [editingList, setEditingList] = useState<ListWithCards | null>(null);
  const [selectedListId, setSelectedListId] = useState<number | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<CardStatus>(CardStatus.TODO);

  const [cardForm, setCardForm] = useState({
    title: '',
    description: '',
    due_date: '',
  });

  const [listForm, setListForm] = useState({
    title: '',
    status: CardStatus.TODO as CardStatus,
  });

  const queryClient = useQueryClient();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor)
  );

  const { data: kanbanData, isLoading, error, refetch } = useQuery({
    queryKey: ['kanban'],
    queryFn: cardApi.getKanban,
  });

  const { data: lists = [] } = useQuery({
    queryKey: ['lists'],
    queryFn: listApi.getAll,
    enabled: !kanbanData,
  });

  const [boardData, setBoardData] = useState<ListWithCards[]>([]);

  useEffect(() => {
    if (kanbanData) {
      let data = kanbanData.lists;
      
      if (data.length === 0) {
        const createDefaultLists = async () => {
          for (const list of initialLists) {
            await listApi.create(list);
          }
          refetch();
        };
        createDefaultLists();
      } else {
        setBoardData(data.sort((a, b) => a.position - b.position));
      }
    }
  }, [kanbanData, refetch]);

  const createCardMutation = useMutation({
    mutationFn: (data: CardCreate) => cardApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kanban'] });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    },
  });

  const updateCardMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: CardUpdate }) =>
      cardApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kanban'] });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    },
  });

  const moveCardMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: CardMove }) =>
      cardApi.move(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kanban'] });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    },
  });

  const deleteCardMutation = useMutation({
    mutationFn: cardApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kanban'] });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    },
  });

  const createListMutation = useMutation({
    mutationFn: (data: Omit<List, 'id' | 'created_at' | 'updated_at'>) =>
      listApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kanban'] });
      queryClient.invalidateQueries({ queryKey: ['lists'] });
    },
  });

  const updateListMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<List> }) =>
      listApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kanban'] });
      queryClient.invalidateQueries({ queryKey: ['lists'] });
    },
  });

  const deleteListMutation = useMutation({
    mutationFn: listApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kanban'] });
      queryClient.invalidateQueries({ queryKey: ['lists'] });
    },
  });

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const id = active.id as string;
    
    if (id.startsWith('card-')) {
      setActiveId(id);
      const cardId = parseInt(id.replace('card-', ''));
      
      for (const list of boardData) {
        const card = list.cards.find((c) => c.id === cardId);
        if (card) {
          setActiveCard(card);
          break;
        }
      }
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    setActiveCard(null);

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    if (activeId === overId) return;

    if (!activeId.startsWith('card-')) return;

    const cardId = parseInt(activeId.replace('card-', ''));

    let activeListId: number | null = null;
    let overListId: number | null = null;
    let activeIndex: number | null = null;
    let overIndex: number | null = null;

    for (const list of boardData) {
      const index = list.cards.findIndex((c) => `card-${c.id}` === activeId);
      if (index !== -1) {
        activeListId = list.id;
        activeIndex = index;
      }
    }

    if (overId.startsWith('list-')) {
      overListId = parseInt(overId.replace('list-', ''));
    } else if (overId.startsWith('card-')) {
      for (const list of boardData) {
        const index = list.cards.findIndex((c) => `card-${c.id}` === overId);
        if (index !== -1) {
          overListId = list.id;
          overIndex = index;
          break;
        }
      }
    }

    if (activeListId === null || overListId === null || activeIndex === null) return;

    const activeList = boardData.find((l) => l.id === activeListId);
    const overList = boardData.find((l) => l.id === overListId);

    if (!activeList || !overList) return;

    const movingCard = activeList.cards[activeIndex];

    const isSameList = activeListId === overListId;

    if (isSameList) {
      if (overIndex === null) overIndex = activeList.cards.length - 1;
      
      const newCards = arrayMove(activeList.cards, activeIndex, overIndex);
      
      setBoardData(
        boardData.map((list) =>
          list.id === activeListId
            ? { ...list, cards: newCards }
            : list
        )
      );

      newCards.forEach((card, index) => {
        if (card.position !== index) {
          updateCardMutation.mutate({
            id: card.id,
            data: { position: index },
          });
        }
      });
    } else {
      const activeListCards = [...activeList.cards];
      const overListCards = [...overList.cards];
      
      const [removed] = activeListCards.splice(activeIndex, 1);
      
      const insertIndex = overIndex !== null ? overIndex : overListCards.length;
      overListCards.splice(insertIndex, 0, removed);

      setBoardData(
        boardData.map((list) => {
          if (list.id === activeListId) {
            return { ...list, cards: activeListCards };
          }
          if (list.id === overListId) {
            return { ...list, cards: overListCards };
          }
          return list;
        })
      );

      activeListCards.forEach((card, index) => {
        if (card.position !== index) {
          updateCardMutation.mutate({
            id: card.id,
            data: { position: index },
          });
        }
      });

      overListCards.forEach((card, index) => {
        if (card.id === removed.id) {
          moveCardMutation.mutate({
            id: card.id,
            data: {
              target_list_id: overListId,
              new_position: index,
              target_status: overList.status,
            },
          });
        } else if (card.position !== index) {
          updateCardMutation.mutate({
            id: card.id,
            data: { position: index },
          });
        }
      });
    }
  };

  const handleAddCard = (listId: number, status: CardStatus) => {
    setSelectedListId(listId);
    setSelectedStatus(status);
    setEditingCard(null);
    setCardForm({ title: '', description: '', due_date: '' });
    setShowCardModal(true);
  };

  const handleEditCard = (card: CardType) => {
    setEditingCard(card);
    setCardForm({
      title: card.title,
      description: card.description || '',
      due_date: card.due_date ? new Date(card.due_date).toISOString().split('T')[0] : '',
    });
    setShowCardModal(true);
  };

  const handleDeleteCard = (id: number) => {
    if (window.confirm('确定要删除这个任务卡片吗？')) {
      deleteCardMutation.mutate(id);
    }
  };

  const handleSubmitCard = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!cardForm.title.trim()) return;

    if (editingCard) {
      const data: CardUpdate = {
        title: cardForm.title,
        description: cardForm.description || undefined,
        due_date: cardForm.due_date || undefined,
      };
      updateCardMutation.mutate({ id: editingCard.id, data });
    } else if (selectedListId !== null) {
      const data: CardCreate = {
        title: cardForm.title,
        description: cardForm.description || undefined,
        list_id: selectedListId,
        position: boardData.find((l) => l.id === selectedListId)?.cards.length || 0,
        status: selectedStatus,
        due_date: cardForm.due_date || undefined,
      };
      createCardMutation.mutate(data);
    }

    setShowCardModal(false);
    setCardForm({ title: '', description: '', due_date: '' });
  };

  const handleAddList = () => {
    setEditingList(null);
    setListForm({
      title: '',
      status: CardStatus.TODO,
    });
    setShowListModal(true);
  };

  const handleEditList = (list: ListWithCards) => {
    setEditingList(list);
    setListForm({
      title: list.title,
      status: list.status,
    });
    setShowListModal(true);
  };

  const handleDeleteList = (id: number) => {
    const list = boardData.find((l) => l.id === id);
    if (list && list.cards.length > 0) {
      alert('无法删除包含任务卡片的泳道');
      return;
    }
    if (window.confirm('确定要删除这个泳道吗？')) {
      deleteListMutation.mutate(id);
    }
  };

  const handleSubmitList = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!listForm.title.trim()) return;

    if (editingList) {
      updateListMutation.mutate({
        id: editingList.id,
        data: {
          title: listForm.title,
          status: listForm.status,
        },
      });
    } else {
      const data = {
        title: listForm.title,
        position: boardData.length,
        status: listForm.status,
      };
      createListMutation.mutate(data);
    }

    setShowListModal(false);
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

  if (error) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-64">
          <p className="text-red-600 mb-4">加载看板数据失败</p>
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
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">任务看板</h1>
            <p className="text-sm text-gray-500 mt-1">
              拖拽卡片可以在泳道之间移动
            </p>
          </div>
          <button
            onClick={handleAddList}
            className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors shadow-md"
          >
            <Plus className="w-4 h-4 mr-2" />
            添加泳道
          </button>
        </div>

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex space-x-4 overflow-x-auto pb-4 scrollbar-hide">
            {boardData.map((list) => (
              <KanbanList
                key={list.id}
                list={list}
                onAddCard={handleAddCard}
                onDeleteCard={handleDeleteCard}
                onEditCard={handleEditCard}
                onEditList={handleEditList}
                onDeleteList={handleDeleteList}
              />
            ))}
          </div>

          <DragOverlay>
            {activeId && activeCard ? (
              <div className="w-80 opacity-90">
                <KanbanCard card={activeCard} />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>

      {showCardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setShowCardModal(false)}
          />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg mx-4">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">
                {editingCard ? '编辑任务卡片' : '添加任务卡片'}
              </h2>
              <button
                onClick={() => setShowCardModal(false)}
                className="p-1 hover:bg-gray-100 rounded-md transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleSubmitCard} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  标题 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={cardForm.title}
                  onChange={(e) => setCardForm({ ...cardForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                  placeholder="输入任务标题"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  描述
                </label>
                <textarea
                  value={cardForm.description}
                  onChange={(e) => setCardForm({ ...cardForm, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none"
                  placeholder="输入任务描述"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  截止日期
                </label>
                <input
                  type="date"
                  value={cardForm.due_date}
                  onChange={(e) => setCardForm({ ...cardForm, due_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCardModal(false)}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {editingCard ? '保存' : '创建'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showListModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setShowListModal(false)}
          />
          <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">
                {editingList ? '编辑泳道' : '添加泳道'}
              </h2>
              <button
                onClick={() => setShowListModal(false)}
                className="p-1 hover:bg-gray-100 rounded-md transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleSubmitList} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  标题 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={listForm.title}
                  onChange={(e) => setListForm({ ...listForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                  placeholder="输入泳道标题"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  默认状态
                </label>
                <select
                  value={listForm.status}
                  onChange={(e) => setListForm({ ...listForm, status: e.target.value as CardStatus })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                >
                  <option value={CardStatus.TODO}>待办</option>
                  <option value={CardStatus.IN_PROGRESS}>进行中</option>
                  <option value={CardStatus.DONE}>已完成</option>
                </select>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowListModal(false)}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {editingList ? '保存' : '创建'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default Kanban;
