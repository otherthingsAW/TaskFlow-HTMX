from typing import Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc

from ..database import get_db
from ..models.models import Activity, User
from ..schemas.schemas import ActivityListResponse, ActivityResponse
from ..core.security import get_current_active_user
import base64
import json

router = APIRouter(prefix="/activities", tags=["活动轨迹"])


def encode_cursor(cursor_data: dict) -> str:
    return base64.urlsafe_b64encode(json.dumps(cursor_data).encode()).decode()


def decode_cursor(cursor: str) -> Optional[dict]:
    try:
        return json.loads(base64.urlsafe_b64decode(cursor.encode()).decode())
    except Exception:
        return None


@router.get("/", response_model=ActivityListResponse)
def get_activities(
    limit: int = Query(20, ge=1, le=100),
    cursor: Optional[str] = Query(None),
    user_id: Optional[int] = Query(None),
    card_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    query = db.query(Activity).order_by(desc(Activity.created_at), desc(Activity.id))
    
    if user_id:
        query = query.filter(Activity.user_id == user_id)
    
    if card_id:
        query = query.filter(Activity.card_id == card_id)
    
    if cursor:
        cursor_data = decode_cursor(cursor)
        if cursor_data:
            created_at = cursor_data.get("created_at")
            id_val = cursor_data.get("id")
            if created_at and id_val:
                query = query.filter(
                    (Activity.created_at < created_at) |
                    ((Activity.created_at == created_at) & (Activity.id < id_val))
                )
    
    total = query.count()
    activities = query.limit(limit + 1).all()
    
    has_more = len(activities) > limit
    items = activities[:limit]
    
    next_cursor = None
    if has_more and items:
        last_activity = items[-1]
        next_cursor = encode_cursor({
            "created_at": last_activity.created_at.isoformat() if last_activity.created_at else None,
            "id": last_activity.id
        })
    
    return {
        "items": items,
        "total": total,
        "cursor": next_cursor,
        "has_more": has_more
    }


@router.get("/{activity_id}", response_model=ActivityResponse)
def get_activity_by_id(
    activity_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    from fastapi import HTTPException
    
    activity = db.query(Activity).filter(Activity.id == activity_id).first()
    if not activity:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="活动记录不存在"
        )
    return activity
