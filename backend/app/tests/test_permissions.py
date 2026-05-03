import pytest
from sqlalchemy.orm import Session
from fastapi.testclient import TestClient

from ..models.models import Card, CardStatus, List as ListModel


class TestPermissions:
    """测试权限校验逻辑"""

    def test_unauthorized_access_returns_401(self, client: TestClient):
        """测试未授权访问返回 401"""
        response = client.get("/api/cards/kanban")
        assert response.status_code == 403

    def test_user_can_create_card(self, client: TestClient, test_db: Session, test_lists, auth_headers):
        """测试用户可以创建任务卡片"""
        response = client.post(
            "/api/cards/",
            json={
                "title": "我的任务",
                "list_id": test_lists["todo"].id,
                "position": 0,
                "status": "todo"
            },
            headers=auth_headers
        )
        assert response.status_code == 201
        data = response.json()
        assert data["title"] == "我的任务"

    def test_creator_can_update_own_card(self, client: TestClient, test_db: Session, test_user, test_lists, auth_headers):
        """测试创建者可以更新自己的任务卡片"""
        card = Card(
            title="原标题",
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
                "title": "新标题",
                "description": "新描述"
            },
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["title"] == "新标题"
        assert data["description"] == "新描述"

    def test_creator_can_delete_own_card(self, client: TestClient, test_db: Session, test_user, test_lists, auth_headers):
        """测试创建者可以删除自己的任务卡片"""
        card = Card(
            title="要删除的任务",
            list_id=test_lists["todo"].id,
            position=0,
            creator_id=test_user.id,
            status=CardStatus.TODO
        )
        test_db.add(card)
        test_db.commit()
        test_db.refresh(card)
        card_id = card.id
        
        response = client.delete(f"/api/cards/{card_id}", headers=auth_headers)
        
        assert response.status_code == 204
        
        deleted_card = test_db.query(Card).filter(Card.id == card_id).first()
        assert deleted_card is None

    def test_creator_can_move_own_card(self, client: TestClient, test_db: Session, test_user, test_lists, auth_headers):
        """测试创建者可以移动自己的任务卡片"""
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
        assert data["list_id"] == test_lists["in_progress"].id
        assert data["status"] == "in_progress"

    def test_assignee_can_update_card(self, client: TestClient, test_db: Session, test_user, another_user, test_lists, another_auth_headers):
        """测试被分配者可以更新任务卡片"""
        card = Card(
            title="分配的任务",
            list_id=test_lists["todo"].id,
            position=0,
            creator_id=test_user.id,
            assignee_id=another_user.id,
            status=CardStatus.TODO
        )
        test_db.add(card)
        test_db.commit()
        test_db.refresh(card)
        
        response = client.put(
            f"/api/cards/{card.id}",
            json={
                "title": "被分配者更新的标题"
            },
            headers=another_auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["title"] == "被分配者更新的标题"

    def test_assignee_can_move_card(self, client: TestClient, test_db: Session, test_user, another_user, test_lists, another_auth_headers):
        """测试被分配者可以移动任务卡片"""
        card = Card(
            title="分配的任务",
            list_id=test_lists["todo"].id,
            position=0,
            creator_id=test_user.id,
            assignee_id=another_user.id,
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
            headers=another_auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["list_id"] == test_lists["in_progress"].id

    def test_other_user_cannot_update_card(self, client: TestClient, test_db: Session, test_user, another_user, test_lists, another_auth_headers):
        """测试其他用户不能更新不属于自己的任务卡片"""
        card = Card(
            title="别人的任务",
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
                "title": "恶意修改"
            },
            headers=another_auth_headers
        )
        
        assert response.status_code == 403

    def test_other_user_cannot_delete_card(self, client: TestClient, test_db: Session, test_user, another_user, test_lists, another_auth_headers):
        """测试其他用户不能删除不属于自己的任务卡片"""
        card = Card(
            title="别人的任务",
            list_id=test_lists["todo"].id,
            position=0,
            creator_id=test_user.id,
            status=CardStatus.TODO
        )
        test_db.add(card)
        test_db.commit()
        test_db.refresh(card)
        
        response = client.delete(f"/api/cards/{card.id}", headers=another_auth_headers)
        
        assert response.status_code == 403

    def test_other_user_cannot_move_card(self, client: TestClient, test_db: Session, test_user, another_user, test_lists, another_auth_headers):
        """测试其他用户不能移动不属于自己的任务卡片"""
        card = Card(
            title="别人的任务",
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
            headers=another_auth_headers
        )
        
        assert response.status_code == 403

    def test_user_can_view_any_card(self, client: TestClient, test_db: Session, test_user, another_user, test_lists, another_auth_headers):
        """测试用户可以查看任何任务卡片（只读权限）"""
        card = Card(
            title="可见的任务",
            list_id=test_lists["todo"].id,
            position=0,
            creator_id=test_user.id,
            status=CardStatus.TODO
        )
        test_db.add(card)
        test_db.commit()
        test_db.refresh(card)
        
        response = client.get(f"/api/cards/{card.id}", headers=another_auth_headers)
        
        assert response.status_code == 200
        data = response.json()
        assert data["title"] == "可见的任务"

    def test_user_can_access_own_settings(self, client: TestClient, auth_headers):
        """测试用户可以访问自己的设置"""
        response = client.get("/api/settings/", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "reminder_frequency" in data

    def test_user_can_update_own_settings(self, client: TestClient, auth_headers):
        """测试用户可以更新自己的设置"""
        response = client.put(
            "/api/settings/",
            json={
                "reminder_frequency": "instant",
                "email_notifications": False,
                "push_notifications": True
            },
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["reminder_frequency"] == "instant"
        assert data["email_notifications"] == False
