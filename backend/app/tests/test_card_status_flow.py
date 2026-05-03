import pytest
from sqlalchemy.orm import Session
from fastapi.testclient import TestClient

from ..models.models import Card, CardStatus, Activity, ActivityType


class TestCardStatusFlow:
    """测试任务卡片状态流转逻辑"""

    def test_create_card_with_todo_status(self, client: TestClient, test_db: Session, test_lists, auth_headers):
        """测试创建任务卡片时默认为待办状态"""
        response = client.post(
            "/api/cards/",
            json={
                "title": "测试任务",
                "description": "这是一个测试任务",
                "list_id": test_lists["todo"].id,
                "position": 0,
                "status": "todo"
            },
            headers=auth_headers
        )
        
        assert response.status_code == 201
        data = response.json()
        assert data["status"] == "todo"
        assert data["list_id"] == test_lists["todo"].id
        
        card = test_db.query(Card).filter(Card.id == data["id"]).first()
        assert card.status == CardStatus.TODO

    def test_move_card_from_todo_to_in_progress(self, client: TestClient, test_db: Session, test_user, test_lists, auth_headers):
        """测试将任务卡片从待办移动到进行中"""
        card = Card(
            title="待办任务",
            list_id=test_lists["todo"].id,
            position=0,
            creator_id=test_user.id,
            status=CardStatus.TODO
        )
        test_db.add(card)
        test_db.commit()
        test_db.refresh(card)
        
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
        data = response.json()
        assert data["status"] == "in_progress"
        assert data["list_id"] == test_lists["in_progress"].id
        
        test_db.refresh(card)
        assert card.status == CardStatus.IN_PROGRESS
        
        activity = test_db.query(Activity).filter(
            Activity.card_id == card.id,
            Activity.activity_type == ActivityType.CARD_MOVED
        ).first()
        assert activity is not None
        assert activity.old_status == CardStatus.TODO
        assert activity.new_status == CardStatus.IN_PROGRESS

    def test_move_card_from_in_progress_to_done(self, client: TestClient, test_db: Session, test_user, test_lists, auth_headers):
        """测试将任务卡片从进行中移动到已完成"""
        card = Card(
            title="进行中任务",
            list_id=test_lists["in_progress"].id,
            position=0,
            creator_id=test_user.id,
            status=CardStatus.IN_PROGRESS
        )
        test_db.add(card)
        test_db.commit()
        test_db.refresh(card)
        
        response = client.post(
            f"/api/cards/{card.id}/move",
            json={
                "target_list_id": test_lists["done"].id,
                "new_position": 0,
                "target_status": "done"
            },
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "done"
        assert data["list_id"] == test_lists["done"].id
        
        test_db.refresh(card)
        assert card.status == CardStatus.DONE
        
        activity = test_db.query(Activity).filter(
            Activity.card_id == card.id,
            Activity.activity_type == ActivityType.CARD_MOVED
        ).first()
        assert activity is not None
        assert activity.old_status == CardStatus.IN_PROGRESS
        assert activity.new_status == CardStatus.DONE

    def test_update_card_status_via_put(self, client: TestClient, test_db: Session, test_user, test_lists, auth_headers):
        """测试通过更新接口修改卡片状态"""
        card = Card(
            title="测试任务",
            list_id=test_lists["todo"].id,
            position=0,
            creator_id=test_user.id,
            status=CardStatus.TODO
        )
        test_db.add(card)
        test_db.commit()
        test_db.refresh(card)
        
        response = client.put(
            f"/api/cards/{card.id}",
            json={
                "status": "in_progress",
                "list_id": test_lists["in_progress"].id
            },
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "in_progress"
        
        test_db.refresh(card)
        assert card.status == CardStatus.IN_PROGRESS

    def test_move_card_back_to_todo(self, client: TestClient, test_db: Session, test_user, test_lists, auth_headers):
        """测试将已完成的任务移回待办"""
        card = Card(
            title="已完成任务",
            list_id=test_lists["done"].id,
            position=0,
            creator_id=test_user.id,
            status=CardStatus.DONE
        )
        test_db.add(card)
        test_db.commit()
        test_db.refresh(card)
        
        response = client.post(
            f"/api/cards/{card.id}/move",
            json={
                "target_list_id": test_lists["todo"].id,
                "new_position": 0,
                "target_status": "todo"
            },
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "todo"
        
        test_db.refresh(card)
        assert card.status == CardStatus.TODO

    def test_get_kanban_board_with_statuses(self, client: TestClient, test_db: Session, test_user, test_lists, auth_headers):
        """测试获取看板数据，包含各状态的任务"""
        cards = [
            Card(title="待办1", list_id=test_lists["todo"].id, position=0, creator_id=test_user.id, status=CardStatus.TODO),
            Card(title="待办2", list_id=test_lists["todo"].id, position=1, creator_id=test_user.id, status=CardStatus.TODO),
            Card(title="进行中", list_id=test_lists["in_progress"].id, position=0, creator_id=test_user.id, status=CardStatus.IN_PROGRESS),
            Card(title="已完成", list_id=test_lists["done"].id, position=0, creator_id=test_user.id, status=CardStatus.DONE),
        ]
        test_db.add_all(cards)
        test_db.commit()
        
        response = client.get("/api/cards/kanban", headers=auth_headers)
        
        assert response.status_code == 200
        data = response.json()
        
        assert "lists" in data
        lists = data["lists"]
        
        todo_list = next(l for l in lists if l["status"] == "todo")
        in_progress_list = next(l for l in lists if l["status"] == "in_progress")
        done_list = next(l for l in lists if l["status"] == "done")
        
        assert len(todo_list["cards"]) == 2
        assert len(in_progress_list["cards"]) == 1
        assert len(done_list["cards"]) == 1
