import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models.models import User, UserSettings
from ..schemas.schemas import UserSettingsBase, UserSettingsResponse
from ..core.security import get_current_active_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/settings", tags=["用户设置"])


@router.get("/", response_model=UserSettingsResponse)
def get_user_settings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    settings = db.query(UserSettings).filter(UserSettings.user_id == current_user.id).first()
    if not settings:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户设置不存在"
        )
    return settings


@router.put("/", response_model=UserSettingsResponse)
def update_user_settings(
    settings_data: UserSettingsBase,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    try:
        settings = db.query(UserSettings).filter(UserSettings.user_id == current_user.id).first()
        
        if not settings:
            logger.info(f"为用户 {current_user.id} 创建默认设置")
            settings = UserSettings(user_id=current_user.id)
            db.add(settings)
            db.commit()
            db.refresh(settings)
        
        update_data = settings_data.model_dump(exclude_unset=True)
        
        if 'reminder_frequency' in update_data:
            if hasattr(update_data['reminder_frequency'], 'value'):
                update_data['reminder_frequency'] = update_data['reminder_frequency'].value
        
        for key, value in update_data.items():
            logger.debug(f"更新设置: {key} = {value}")
            setattr(settings, key, value)
        
        db.commit()
        db.refresh(settings)
        
        return settings
    except Exception as e:
        logger.error(f"更新用户设置失败: {str(e)}")
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="更新设置失败"
        )
