# app/routes/users.py
from datetime import datetime, timedelta
import logging
from typing import Optional

from fastapi import APIRouter, HTTPException, status, Depends
from pydantic import BaseModel, EmailStr, Field
from passlib.context import CryptContext
from jose import jwt, JWTError

from app.database import db  # expects `db = client.vacafy` in app/database.py
import os

# ---------- config ----------
logger = logging.getLogger("vacafy.users")
logging.basicConfig(level=logging.INFO)

SECRET_KEY = os.getenv("SECRET_KEY", "change-me-to-a-secure-random-string")  # <--- set via env
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
router = APIRouter()

# ---------- Pydantic Schemas ----------
class UserRegisterIn(BaseModel):
    username: str = Field(..., min_length=3)
    email: EmailStr
    password: str = Field(..., min_length=6)

class UserIn(BaseModel):
    username: str = Field(..., min_length=3)
    password: str = Field(..., min_length=6)

class UserOut(BaseModel):
    id: str
    username: str
    email: EmailStr

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

# ---------- helpers ----------
def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_user_by_username(username: str):
    return await db.users.find_one({"username": username})

# ---------- routes ----------
@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register(user: UserRegisterIn):
    # Basic validation already done by pydantic
    # Check uniqueness
    existing = await db.users.find_one({"$or": [{"username": user.username}, {"email": user.email}]})
    if existing:
        logger.warning(f"Attempt to register existing user/email: {user.username} / {user.email}")
        raise HTTPException(status_code=400, detail="Username or email already registered")

    hashed = get_password_hash(user.password)
    doc = {
        "username": user.username,
        "email": user.email,
        "password": hashed,
        "createdAt": datetime.utcnow(),
    }
    try:
        res = await db.users.insert_one(doc)
        logger.info(f"Registered user {user.username} ({res.inserted_id})")
        return {"id": str(res.inserted_id), "username": user.username, "email": user.email}
    except Exception as e:
        logger.error(f"DB error during registration: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")

@router.post("/login", response_model=Token)
async def login(user: UserIn):
    db_user = await get_user_by_username(user.username)
    if not db_user:
        logger.warning(f"Login failed, unknown user: {user.username}")
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid username or password")
    if not verify_password(user.password, db_user.get("password", "")):
        logger.warning(f"Login failed, bad password: {user.username}")
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid username or password")

    # Create JWT token
    access_token = create_access_token({"sub": user.username})
    logger.info(f"User logged in: {user.username}")
    return {"access_token": access_token, "token_type": "bearer"}

# Optional: route to get current user from token (example)
from fastapi.security import OAuth2PasswordBearer
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/users/login")

async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    user = await get_user_by_username(username)
    if user is None:
        raise credentials_exception
    # remove password before returning
    user["id"] = str(user["_id"])
    user.pop("password", None)
    return user

@router.get("/me", response_model=UserOut)
async def read_current_user(current_user: dict = Depends(get_current_user)):
    return {"id": current_user["id"], "username": current_user["username"], "email": current_user["email"]}
