from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.models import Card, List as ListModel, User, Activity, ActivityType
from ..schemas.schemas import (
    CardCreate, CardUpdate, CardResponse, CardDetailResponse,
    CardMove, KanbanResponse, ListWithCards
)
from ..core.security import get_current_active_user
from ..core.permissions import can_modify_card, can_move_card

router = APIRouter(prefix="/cards", tags=["任务卡片"])


def create_activity(
    db: Session,
    user: User,
    activity_type: ActivityType,
    card: Card = None,
    description: str = None,
    old_status: str = None,
    new_status: str = None,
    old_list_id: int = None,
    new_list_id: int = None
):
    activity = Activity(
        user_id=user.id,
        card_id=card.id if card else None,
        activity_type=activity_type.value,
        description=description,
        old_status=old_status,
        new_status=new_status,
        old_list_id=old_list_id,
        new_list_id=new_list_id
    )
    db.add(activity)
    db.commit()


@router.get("/kanban", response_model=KanbanResponse)
def get_kanban_board(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    lists = db.query(ListModel).order_by(ListModel.position).all()
    return {"lists": lists}


@router.get("/{card_id}", response_model=CardDetailResponse)
def get_card_by_id(
    card_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    card = db.query(Card).filter(Card.id == card_id).first()
    if not card:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="任务卡片不存在"
        )
    return card


@router.post("/", response_model=CardResponse, status_code=status.HTTP_201_CREATED)
def create_card(
    card_data: CardCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    list_obj = db.query(ListModel).filter(ListModel.id == card_data.list_id).first()
    if not list_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="目标泳道不存在"
        )
    
    status_value = card_data.status.value if hasattr(card_data.status, 'value') else card_data.status
    
    new_card = Card(
        title=card_data.title,
        description=card_data.description,
        list_id=card_data.list_id,
        position=card_data.position,
        assignee_id=card_data.assignee_id,
        creator_id=current_user.id,
        due_date=card_data.due_date,
        status=status_value
    )
    
    db.add(new_card)
    db.commit()
    db.refresh(new_card)
    
    create_activity(
        db=db,
        user=current_user,
        activity_type=ActivityType.CARD_CREATED,
        card=new_card,
        description=f"创建了任务卡片: {new_card.title}"
    )
    
    return new_card


@router.put("/{card_id}", response_model=CardResponse)
def update_card(
    card_id: int,
    card_data: CardUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    _: bool = Depends(can_modify_card)
):
    card = db.query(Card).filter(Card.id == card_id).first()
    if not card:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="任务卡片不存在"
        )
    
    old_status = card.status
    
    update_data = card_data.model_dump(exclude_unset=True)
    
    if 'list_id' in update_data:
        target_list = db.query(ListModel).filter(ListModel.id == update_data['list_id']).first()
        if not target_list:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="目标泳道不存在"
            )
    
    if 'status' in update_data and hasattr(update_data['status'], 'value'):
        update_data['status'] = update_data['status'].value
    
    for key, value in update_data.items():
        setattr(card, key, value)
    
    db.commit()
    db.refresh(card)
    
    new_status = card.status
    status_changed = old_status != new_status
    
    activity_description = f"更新了任务卡片: {card.title}"
    if status_changed:
        activity_description += f" (状态: {old_status} → {new_status})"
    
    create_activity(
        db=db,
        user=current_user,
        activity_type=ActivityType.CARD_UPDATED if not status_changed else ActivityType.CARD_MOVED,
        card=card,
        description=activity_description,
        old_status=old_status,
        new_status=new_status
    )
    
    return card


@router.post("/{card_id}/move", response_model=CardResponse)
def move_card(
    card_id: int,
    move_data: CardMove,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    _: bool = Depends(can_move_card)
):
    card = db.query(Card).filter(Card.id == card_id).first()
    if not card:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="任务卡片不存在"
        )
    
    target_list = db.query(ListModel).filter(ListModel.id == move_data.target_list_id).first()
    if not target_list:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="目标泳道不存在"
        )
    
    old_list_id = card.list_id
    old_status = card.status
    old_position = card.position
    
    target_status_value = move_data.target_status.value if hasattr(move_data.target_status, 'value') else move_data.target_status
    
    card.list_id = move_data.target_list_id
    card.position = move_data.new_position
    card.status = target_status_value
    
    db.commit()
    db.refresh(card)
    
    create_activity(
        db=db,
        user=current_user,
        activity_type=ActivityType.CARD_MOVED,
        card=card,
        description=f"将任务卡片从位置 {old_position} 移动到位置 {move_data.new_position}",
        old_status=old_status,
        new_status=target_status_value,
        old_list_id=old_list_id,
        new_list_id=move_data.target_list_id
    )
    
    return card


@router.delete("/{card_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_card(
    card_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    _: bool = Depends(can_modify_card)
):
    card = db.query(Card).filter(Card.id == card_id).first()
    if not card:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="任务卡片不存在"
        )
    
    card_title = card.title
    
    db.delete(card)
    db.commit()
    
    create_activity(
        db=db,
        user=current_user,
        activity_type=ActivityType.CARD_DELETED,
        description=f"删除了任务卡片: {card_title}"
    )
