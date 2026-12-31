
import sqlite3

from fastapi import (
    APIRouter,
    HTTPException,
    Depends
)

from fastapi.security import OAuth2PasswordRequestForm

from pydantic import (
    BaseModel,
    EmailStr,
    Field
)

from auth_database import (
    create_user,
    get_user_by_email
)

from auth_service import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user
)


router = APIRouter(

    prefix="/auth",

    tags=["Authentication"]

)


# Signup request model

class SignupRequest(BaseModel):

    name: str = Field(
        min_length=2,
        max_length=80
    )

    email: EmailStr

    password: str = Field(
        min_length=8,
        max_length=128
    )

    confirm_password: str = Field(
        min_length=8,
        max_length=128
    )


# Signup API

@router.post("/signup", status_code=201)
def signup(request: SignupRequest):

    name = request.name.strip()

    email = str(request.email).strip().lower()


    if len(name) < 2:

        raise HTTPException(

            status_code=400,

            detail="Please enter a valid name"

        )


    if request.password != request.confirm_password:

        raise HTTPException(

            status_code=400,

            detail="Passwords do not match"

        )


    existing_user = get_user_by_email(email)


    if existing_user:

        raise HTTPException(

            status_code=409,

            detail="Email is already registered"

        )


    hashed_password = hash_password(
        request.password
    )


    try:

        user = create_user(

            name=name,

            email=email,

            password_hash=hashed_password

        )

    except sqlite3.IntegrityError:

        raise HTTPException(

            status_code=409,

            detail="Email is already registered"

        )


    return {

        "message": "Account created successfully",

        "user": user

    }


# Login API

@router.post("/login")
def login(

    form_data: OAuth2PasswordRequestForm = Depends()

):

    email = form_data.username.strip().lower()

    password = form_data.password


    if len(password) > 128:

        raise HTTPException(

            status_code=401,

            detail="Invalid email or password"

        )


    user = get_user_by_email(email)


    if not user or not verify_password(

        password,

        user["password_hash"]

    ):

        raise HTTPException(

            status_code=401,

            detail="Invalid email or password",

            headers={
                "WWW-Authenticate": "Bearer"
            }

        )


    access_token = create_access_token(
        user["id"]
    )


    return {

        "message": "Login successful",

        "access_token": access_token,

        "token_type": "bearer",

        "user": {

            "id": user["id"],

            "name": user["name"],

            "email": user["email"],

            "created_at": user["created_at"]

        }

    }


# Current user profile API

@router.get("/me")
def current_user(

    user: dict = Depends(get_current_user)

):

    return {

        "user": user

    }
