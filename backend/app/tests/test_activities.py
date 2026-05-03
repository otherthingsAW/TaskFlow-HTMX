import pytest
from sqlalchemy.orm import Session
from fastapi.testclient import TestClient

from ..models.models import Activity, ActivityType, CardStatus, User, List as ListModel, Card, UserSettings
from ..core.security import get_password_hash


class TestActivitiesAPI:
    """测试活动轨迹 API"""

    def test_get_activities_without_cursor(self, client: TestClient, test_db: Session, test_user, test_lists, auth_headers):
        """测试获取活动轨迹（无游标）"""
        for i in range(5):
            activity = Activity(
                user_id=test_user.id,
                activity_type=ActivityType.CARD_CREATED,
                description=f"测试活动 {i+1}"
            )
            test_db.add(activity)
        test_db.commit()
        
        response = client.get("/api/activities/?limit=10", headers=auth_headers)
        
        assert response.status_code == 200
        data = response.json()
        assert len(data["items"]) == 5
        assert data["total"] == 5
        assert data["has_more"] == False
        assert data["cursor"] is None

    def test_get_activities_with_pagination(self, client: TestClient, test_db: Session, test_user, test_lists, auth_headers):
        """测试活动轨迹分页"""
        for i in range(15):
            activity = Activity(
                user_id=test_user.id,
                activity_type=ActivityType.CARD_CREATED,
                description=f"测试活动 {i+1}"
            )
            test_db.add(activity)
        test_db.commit()
        
        response = client.get("/api/activities/?limit=5", headers=auth_headers)
        
        assert response.status_code == 200
        data = response.json()
        assert len(data["items"]) == 5
        assert data["total"] == 15
        assert data["has_more"] == True
        assert data["cursor"] is not None
        
        first_ids = [item["id"] for item in data["items"]]
        
        response2 = client.get(f"/api/activities/?limit=5&cursor={data['cursor']}", headers=auth_headers)
        
        assert response2.status_code == 200
        data2 = response2.json()
        assert len(data2["items"]) == 5
        
        second_ids = [item["id"] for item in data2["items"]]
        
        for id1 in first_ids:
            assert id1 not in second_ids

    def test_get_activities_filtered_by_user(self, client: TestClient, test_db: Session, test_user, another_user, test_lists, auth_headers):
        """测试按用户过滤活动轨迹"""
        for i in range(3):
            activity = Activity(
                user_id=test_user.id,
                activity_type=ActivityType.CARD_CREATED,
                description=f"用户1的活动 {i+1}"
            )
            test_db.add(activity)
        
        for i in range(2):
            activity = Activity(
                user_id=another_user.id,
                activity_type=ActivityType.CARD_UPDATED,
                description=f"用户2的活动 {i+1}"
            )
            test_db.add(activity)
        
        test_db.commit()
        
        response = client.get(f"/api/activities/?user_id={test_user.id}", headers=auth_headers)
        
        assert response.status_code == 200
        data = response.json()
        assert len(data["items"]) == 3
        
        for item in data["items"]:
            assert item["user_id"] == test_user.id

    def test_get_activities_filtered_by_card(self, client: TestClient, test_db: Session, test_user, test_lists, auth_headers):
        """测试按卡片过滤活动轨迹"""
        card1 = Card(
            title="卡片1",
            list_id=test_lists["todo"].id,
            position=0,
            creator_id=test_user.id,
            status=CardStatus.TODO
        )
        card2 = Card(
            title="卡片2",
            list_id=test_lists["todo"].id,
            position=1,
            creator_id=test_user.id,
            status=CardStatus.TODO
        )
        test_db.add_all([card1, card2])
        test_db.commit()
        test_db.refresh(card1)
        test_db.refresh(card2)
        
        for i in range(4):
            activity = Activity(
                user_id=test_user.id,
                card_id=card1.id,
                activity_type=ActivityType.CARD_UPDATED,
                description=f"卡片1的活动 {i+1}"
            )
            test_db.add(activity)
        
        activity = Activity(
            user_id=test_user.id,
            card_id=card2.id,
            activity_type=ActivityType.CARD_CREATED,
            description="卡片2的活动"
        )
        test_db.add(activity)
        
        test_db.commit()
        
        response = client.get(f"/api/activities/?card_id={card1.id}", headers=auth_headers)
        
        assert response.status_code == 200
        data = response.json()
        assert len(data["items"]) == 4
        
        for item in data["items"]:
            assert item["card_id"] == card1.id

    def test_card_move_creates_activity(self, client: TestClient, test_db: Session, test_user, test_lists, auth_headers):
        """测试移动卡片时创建活动记录"""
        card = Card(
            title="测试卡片",
            list_id=test_lists["todo"].id,
            position=0,
            creator_id=test_user.id,
            status=CardStatus.TODO
        )
        test_db.add(card)
        test_db.commit()
        test_db.refresh(card)
        
        initial_activity_count = test_db.query(Activity).filter(Activity.card_id == card.id).count()
        
        response = client.post(
            f"/api/cards/{card.id}/move",
            json={
                "target_list_id": test_lists["in_progress"].id,
                "new_position": 0,
                "target_status": "in_progress"
            },
            headers=auth_headers
        )
        
        assert response.status_code == 200
        
        activities = test_db.query(Activity).filter(Activity.card_id == card.id).all()
        assert len(activities) == initial_activity_count + 1
        
        activity = activities[-1]
        assert activity.activity_type == ActivityType.CARD_MOVED
        assert activity.old_status == CardStatus.TODO
        assert activity.new_status == CardStatus.IN_PROGRESS
        assert activity.old_list_id == test_lists["todo"].id
        assert activity.new_list_id == test_lists["in_progress"].id

    def test_card_create_creates_activity(self, client: TestClient, test_db: Session, test_lists, auth_headers):
        """测试创建卡片时创建活动记录"""
        initial_activity_count = test_db.query(Activity).count()
        
        response = client.post(
            "/api/cards/",
            json={
                "title": "新卡片",
                "list_id": test_lists["todo"].id,
                "position": 0,
                "status": "todo"
            },
            headers=auth_headers
        )
        
        assert response.status_code == 201
        card_id = response.json()["id"]
        
        final_activity_count = test_db.query(Activity).count()
        assert final_activity_count == initial_activity_count + 1
        
        activity = test_db.query(Activity).filter(Activity.card_id == card_id).first()
        assert activity is not None
        assert activity.activity_type == ActivityType.CARD_CREATED
