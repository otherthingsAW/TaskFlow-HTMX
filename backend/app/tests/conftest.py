import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from ..main import app
from ..database import Base, get_db
from ..models.models import User, List as ListModel, Card, UserSettings, CardStatus
from ..core.security import get_password_hash

SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(scope="function")
def test_db():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def client():
    return TestClient(app)


@pytest.fixture(scope="function")
def test_user(test_db):
    user = User(
        username="testuser",
        email="testuser@example.com",
        hashed_password=get_password_hash("testpassword123"),
        full_name="Test User"
    )
    test_db.add(user)
    test_db.commit()
    test_db.refresh(user)
    
    settings = UserSettings(user_id=user.id)
    test_db.add(settings)
    test_db.commit()
    
    return user


@pytest.fixture(scope="function")
def another_user(test_db):
    user = User(
        username="anotheruser",
        email="anotheruser@example.com",
        hashed_password=get_password_hash("testpassword123"),
        full_name="Another User"
    )
    test_db.add(user)
    test_db.commit()
    test_db.refresh(user)
    
    settings = UserSettings(user_id=user.id)
    test_db.add(settings)
    test_db.commit()
    
    return user


@pytest.fixture(scope="function")
def test_lists(test_db):
    todo_list = ListModel(
        title="待办",
        position=0,
        status=CardStatus.TODO
    )
    in_progress_list = ListModel(
        title="进行中",
        position=1,
        status=CardStatus.IN_PROGRESS
    )
    done_list = ListModel(
        title="已完成",
        position=2,
        status=CardStatus.DONE
    )
    
    test_db.add_all([todo_list, in_progress_list, done_list])
    test_db.commit()
    
    test_db.refresh(todo_list)
    test_db.refresh(in_progress_list)
    test_db.refresh(done_list)
    
    return {
        "todo": todo_list,
        "in_progress": in_progress_list,
        "done": done_list
    }


@pytest.fixture(scope="function")
def auth_headers(client, test_user):
    response = client.post(
        "/api/auth/login",
        data={
            "username": "testuser",
            "password": "testpassword123"
        }
    )
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(scope="function")
def another_auth_headers(client, another_user):
    response = client.post(
        "/api/auth/login",
        data={
            "username": "anotheruser",
            "password": "testpassword123"
        }
    )
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
