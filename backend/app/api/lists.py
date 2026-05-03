from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.models import List as ListModel, User
from ..schemas.schemas import ListCreate, ListUpdate, ListResponse, ListWithCards
from ..core.security import get_current_active_user

router = APIRouter(prefix="/lists", tags=["泳道管理"])


@router.get("/", response_model=List[ListResponse])
def get_all_lists(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    lists = db.query(ListModel).order_by(ListModel.position).all()
    return lists


@router.get("/{list_id}", response_model=ListWithCards)
def get_list_by_id(
    list_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    list_obj = db.query(ListModel).filter(ListModel.id == list_id).first()
    if not list_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="泳道不存在"
        )
    return list_obj


@router.post("/", response_model=ListResponse, status_code=status.HTTP_201_CREATED)
def create_list(
    list_data: ListCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    status_value = list_data.status.value if hasattr(list_data.status, 'value') else list_data.status
    
    new_list = ListModel(
        title=list_data.title,
        position=list_data.position,
        status=status_value
    )
    
    db.add(new_list)
    db.commit()
    db.refresh(new_list)
    
    return new_list


@router.put("/{list_id}", response_model=ListResponse)
def update_list(
    list_id: int,
    list_data: ListUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    list_obj = db.query(ListModel).filter(ListModel.id == list_id).first()
    if not list_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="泳道不存在"
        )
    
    update_data = list_data.model_dump(exclude_unset=True)
    
    if 'status' in update_data and hasattr(update_data['status'], 'value'):
        update_data['status'] = update_data['status'].value
    
    for key, value in update_data.items():
        setattr(list_obj, key, value)
    
    db.commit()
    db.refresh(list_obj)
    
    return list_obj


@router.delete("/{list_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_list(
    list_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    list_obj = db.query(ListModel).filter(ListModel.id == list_id).first()
    if not list_obj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="泳道不存在"
        )
    
    if list_obj.cards:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="无法删除包含任务卡片的泳道"
        )
    
    db.delete(list_obj)
    db.commit()
