from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, func, CheckConstraint
from sqlalchemy.orm import relationship
from ..database import Base
import enum


class ReminderFrequency(str, enum.Enum):
    NONE = "none"
    INSTANT = "instant"
    DAILY = "daily"
    WEEKLY = "weekly"


class CardStatus(str, enum.Enum):
    TODO = "todo"
    IN_PROGRESS = "in_progress"
    DONE = "done"


class ActivityType(str, enum.Enum):
    CARD_CREATED = "card_created"
    CARD_UPDATED = "card_updated"
    CARD_MOVED = "card_moved"
    CARD_DELETED = "card_deleted"
    LIST_CREATED = "list_created"
    LIST_UPDATED = "list_updated"
    LIST_DELETED = "list_deleted"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(100), nullable=True)
    is_active = Column(Integer, default=1)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    settings = relationship("UserSettings", back_populates="user", uselist=False)
    cards = relationship("Card", back_populates="assignee")
    created_cards = relationship("Card", back_populates="creator")
    activities = relationship("Activity", back_populates="user")


class UserSettings(Base):
    __tablename__ = "user_settings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    reminder_frequency = Column(
        String(20),
        default=ReminderFrequency.DAILY.value,
        nullable=False
    )
    email_notifications = Column(Integer, default=1)
    push_notifications = Column(Integer, default=1)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    user = relationship("User", back_populates="settings")

    __table_args__ = (
        CheckConstraint(
            reminder_frequency.in_([
                ReminderFrequency.NONE.value,
                ReminderFrequency.INSTANT.value,
                ReminderFrequency.DAILY.value,
                ReminderFrequency.WEEKLY.value
            ]),
            name='reminder_frequency_check'
        ),
    )


class List(Base):
    __tablename__ = "lists"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(100), nullable=False)
    position = Column(Integer, default=0)
    status = Column(
        String(20),
        default=CardStatus.TODO.value,
        nullable=False
    )
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    cards = relationship("Card", back_populates="list", order_by="Card.position")

    __table_args__ = (
        CheckConstraint(
            status.in_([
                CardStatus.TODO.value,
                CardStatus.IN_PROGRESS.value,
                CardStatus.DONE.value
            ]),
            name='list_status_check'
        ),
    )


class Card(Base):
    __tablename__ = "cards"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    list_id = Column(Integer, ForeignKey("lists.id"), nullable=False)
    position = Column(Integer, default=0)
    assignee_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    creator_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    due_date = Column(DateTime, nullable=True)
    status = Column(
        String(20),
        default=CardStatus.TODO.value,
        nullable=False
    )
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    list = relationship("List", back_populates="cards")
    assignee = relationship("User", back_populates="cards", foreign_keys=[assignee_id])
    creator = relationship("User", back_populates="created_cards", foreign_keys=[creator_id])
    activities = relationship("Activity", back_populates="card")

    __table_args__ = (
        CheckConstraint(
            status.in_([
                CardStatus.TODO.value,
                CardStatus.IN_PROGRESS.value,
                CardStatus.DONE.value
            ]),
            name='card_status_check'
        ),
    )


class Activity(Base):
    __tablename__ = "activities"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    card_id = Column(Integer, ForeignKey("cards.id"), nullable=True)
    activity_type = Column(String(50), nullable=False)
    description = Column(Text, nullable=True)
    old_status = Column(String(20), nullable=True)
    new_status = Column(String(20), nullable=True)
    old_list_id = Column(Integer, nullable=True)
    new_list_id = Column(Integer, nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    user = relationship("User", back_populates="activities")
    card = relationship("Card", back_populates="activities")

    __table_args__ = (
        CheckConstraint(
            activity_type.in_([
                ActivityType.CARD_CREATED.value,
                ActivityType.CARD_UPDATED.value,
                ActivityType.CARD_MOVED.value,
                ActivityType.CARD_DELETED.value,
                ActivityType.LIST_CREATED.value,
                ActivityType.LIST_UPDATED.value,
                ActivityType.LIST_DELETED.value
            ]),
            name='activity_type_check'
        ),
    )
