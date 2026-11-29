import pytest
from pydantic import ValidationError
from backend.models.user import UserCreate

def test_only_space_in_password():
    with pytest.raises(ValidationError):
        UserCreate(email="a@b.pl", password=" " * 8)

def test_too_long_password_in_bytes():
    with pytest.raises(ValidationError):
        UserCreate(email="a@b.pl", password="ą" * 37)

def test_password_with_spaces_inside():
    user = UserCreate(email="a@b.pl", password=" john has a plane ")
    assert user.password == " john has a plane "

def test_create_user_with_incorrect_email():
    with pytest.raises(ValidationError):
        UserCreate(email="benek2137", password="12345678")

def test_create_user_with_correct_email():
    user = UserCreate(email="benek2137@gmail.com", password="12345678")

    assert user.email == "benek2137@gmail.com"
