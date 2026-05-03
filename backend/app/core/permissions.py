from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Optional

from ..database import get_db
from ..models.models import User, Card, List as ListModel
from .security import get_current_active_user


def can_modify_card(
    card_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
) -> bool:
    card = db.query(Card).filter(Card.id == card_id).first()
    if card is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="任务卡片不存在"
        )
    
    if card.creator_id == current_user.id:
        return True
    
    if card.assignee_id == current_user.id:
        return True
    
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="您没有权限修改此任务卡片"
    )


def can_view_card(
    card_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
) -> bool:
    card = db.query(Card).filter(Card.id == card_id).first()
    if card is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="任务卡片不存在"
        )
    
    return True


def is_admin(
    current_user: User = Depends(get_current_active_user)
) -> bool:
    if not hasattr(current_user, 'is_admin') or not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="需要管理员权限"
        )
    return True


def can_move_card(
    card_id: int,
    target_list_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
) -> bool:
    card = db.query(Card).filter(Card.id == card_id).first()
    if card is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="任务卡片不存在"
        )
    
    target_list = db.query(ListModel).filter(ListModel.id == target_list_id).first()
    if target_list is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="目标泳道不存在"
        )
    
    if card.creator_id == current_user.id:
        return True
    
    if card.assignee_id == current_user.id:
        return True
    
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="您没有权限移动此任务卡片"
    )
