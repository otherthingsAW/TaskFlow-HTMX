from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from ..models.models import CardStatus, ActivityType, ReminderFrequency


class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: str = Field(..., min_length=5, max_length=100)
    full_name: Optional[str] = Field(None, max_length=100)


class UserCreate(UserBase):
    password: str = Field(..., min_length=6, max_length=100)


class UserUpdate(BaseModel):
    username: Optional[str] = Field(None, min_length=3, max_length=50)
    email: Optional[str] = Field(None, min_length=5, max_length=100)
    full_name: Optional[str] = Field(None, max_length=100)


class UserResponse(UserBase):
    id: int
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    username: Optional[str] = None


class UserSettingsBase(BaseModel):
    reminder_frequency: ReminderFrequency = ReminderFrequency.DAILY
    email_notifications: bool = True
    push_notifications: bool = True


class UserSettingsResponse(UserSettingsBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ListBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=100)
    position: int = Field(..., ge=0)
    status: CardStatus = CardStatus.TODO


class ListCreate(ListBase):
    pass


class ListUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=100)
    position: Optional[int] = Field(None, ge=0)
    status: Optional[CardStatus] = None


class ListResponse(ListBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class CardBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    position: int = Field(..., ge=0)
    assignee_id: Optional[int] = None
    due_date: Optional[datetime] = None
    status: CardStatus = CardStatus.TODO


class CardCreate(CardBase):
    list_id: int = Field(..., gt=0)


class CardUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    position: Optional[int] = Field(None, ge=0)
    list_id: Optional[int] = Field(None, gt=0)
    assignee_id: Optional[int] = None
    due_date: Optional[datetime] = None
    status: Optional[CardStatus] = None


class CardMove(BaseModel):
    target_list_id: int = Field(..., gt=0)
    new_position: int = Field(..., ge=0)
    target_status: CardStatus


class CardResponse(CardBase):
    id: int
    list_id: int
    creator_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class CardDetailResponse(CardResponse):
    assignee: Optional[UserResponse] = None
    creator: UserResponse

    class Config:
        from_attributes = True


class ActivityBase(BaseModel):
    activity_type: ActivityType
    description: Optional[str] = None
    old_status: Optional[CardStatus] = None
    new_status: Optional[CardStatus] = None


class ActivityResponse(ActivityBase):
    id: int
    user_id: int
    card_id: Optional[int] = None
    old_list_id: Optional[int] = None
    new_list_id: Optional[int] = None
    created_at: datetime
    user: Optional[UserResponse] = None
    card: Optional[CardResponse] = None

    class Config:
        from_attributes = True


class ActivityListResponse(BaseModel):
    items: List[ActivityResponse]
    total: int
    cursor: Optional[str] = None
    has_more: bool


class ListWithCards(ListResponse):
    cards: List[CardResponse] = []

    class Config:
        from_attributes = True


class KanbanResponse(BaseModel):
    lists: List[ListWithCards]

    class Config:
        from_attributes = True
