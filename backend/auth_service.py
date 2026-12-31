
import os
import jwt

from pathlib import Path
from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv

from pwdlib import PasswordHash

from fastapi import Depends, HTTPException

from fastapi.security import OAuth2PasswordBearer

from database import BASE_DIR

from auth_database import get_user_by_id


# Load environment variables

load_dotenv(BASE_DIR / ".env")


SECRET_KEY = os.getenv("JWT_SECRET_KEY")

ALGORITHM = "HS256"

ACCESS_TOKEN_EXPIRE_MINUTES = 60


if not SECRET_KEY or len(SECRET_KEY) < 32:

    raise RuntimeError(
        "JWT_SECRET_KEY must be configured securely in .env"
    )


# Password hashing configuration

password_hash = PasswordHash.recommended()


# Authentication token configuration

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/auth/login"
)


# Hash password

def hash_password(password):

    return password_hash.hash(password)


# Verify password

def verify_password(password, hashed_password):

    try:

        return password_hash.verify(
            password,
            hashed_password
        )

    except Exception:

        return False


# Generate JWT access token

def create_access_token(user_id):

    now = datetime.now(timezone.utc)

    expires_at = now + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )


    payload = {

        "sub": str(user_id),

        "iat": now,

        "exp": expires_at

    }


    token = jwt.encode(

        payload,

        SECRET_KEY,

        algorithm=ALGORITHM

    )


    return token


# Verify token and identify current user

def get_current_user(
    token: str = Depends(oauth2_scheme)
):

    credentials_exception = HTTPException(

        status_code=401,

        detail="Invalid or expired authentication token",

        headers={
            "WWW-Authenticate": "Bearer"
        }

    )


    try:

        payload = jwt.decode(

            token,

            SECRET_KEY,

            algorithms=[ALGORITHM],

            options={
                "require": ["sub", "iat", "exp"]
            }

        )


        user_id = payload.get("sub")


        if not user_id:

            raise credentials_exception


    except jwt.InvalidTokenError:

        raise credentials_exception


    user = get_user_by_id(user_id)


    if not user:

        raise credentials_exception


    return {

        "id": user["id"],

        "name": user["name"],

        "email": user["email"],

        "created_at": user["created_at"]

    }