from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from enum import Enum

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT settings
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Enums
class UserRole(str, Enum):
    MANAGER = "Manager"
    COACH = "Coach"
    STAFF = "Staff"

class PlayerPosition(str, Enum):
    GK = "Goalkeeper"
    DEF = "Defender"
    MID = "Midfielder"
    FWD = "Forward"

class InjuryStatus(str, Enum):
    ACTIVE = "Active"
    RECOVERING = "Recovering"
    RECOVERED = "Recovered"

class MatchStatus(str, Enum):
    SCHEDULED = "Scheduled"
    ONGOING = "Ongoing"
    COMPLETED = "Completed"
    CANCELLED = "Cancelled"

class TransactionType(str, Enum):
    SALARY = "Salary"
    TRANSFER_IN = "Transfer In"
    TRANSFER_OUT = "Transfer Out"
    EXPENSE = "Expense"
    INCOME = "Income"

# Models
class UserRegister(BaseModel):
    username: str
    email: EmailStr
    password: str
    full_name: str
    role: UserRole

class UserLogin(BaseModel):
    username: str
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    email: str
    full_name: str
    role: UserRole
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Player(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    jersey_number: int
    position: PlayerPosition
    date_of_birth: str
    nationality: str
    height: float  # in cm
    weight: float  # in kg
    contract_start: str
    contract_end: str
    salary: float
    market_value: float
    photo_url: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PlayerCreate(BaseModel):
    name: str
    jersey_number: int
    position: PlayerPosition
    date_of_birth: str
    nationality: str
    height: float
    weight: float
    contract_start: str
    contract_end: str
    salary: float
    market_value: float
    photo_url: Optional[str] = None

class Match(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    opponent: str
    match_date: str
    location: str
    is_home: bool
    status: MatchStatus
    our_score: Optional[int] = None
    opponent_score: Optional[int] = None
    attendance: Optional[int] = None
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MatchCreate(BaseModel):
    opponent: str
    match_date: str
    location: str
    is_home: bool
    status: MatchStatus = MatchStatus.SCHEDULED
    our_score: Optional[int] = None
    opponent_score: Optional[int] = None
    attendance: Optional[int] = None
    notes: Optional[str] = None

class Training(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    training_date: str
    start_time: str
    end_time: str
    location: str
    focus_area: str
    attendance: Optional[List[str]] = []  # player IDs
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TrainingCreate(BaseModel):
    title: str
    training_date: str
    start_time: str
    end_time: str
    location: str
    focus_area: str
    attendance: Optional[List[str]] = []
    notes: Optional[str] = None

class Injury(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    player_id: str
    injury_type: str
    injury_date: str
    expected_recovery_date: str
    status: InjuryStatus
    description: Optional[str] = None
    treatment_notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class InjuryCreate(BaseModel):
    player_id: str
    injury_type: str
    injury_date: str
    expected_recovery_date: str
    status: InjuryStatus = InjuryStatus.ACTIVE
    description: Optional[str] = None
    treatment_notes: Optional[str] = None

class Finance(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    transaction_type: TransactionType
    amount: float
    description: str
    transaction_date: str
    related_player_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class FinanceCreate(BaseModel):
    transaction_type: TransactionType
    amount: float
    description: str
    transaction_date: str
    related_player_id: Optional[str] = None

class PlayerStats(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    player_id: str
    match_id: str
    goals: int = 0
    assists: int = 0
    yellow_cards: int = 0
    red_cards: int = 0
    minutes_played: int = 0
    rating: Optional[float] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PlayerStatsCreate(BaseModel):
    player_id: str
    match_id: str
    goals: int = 0
    assists: int = 0
    yellow_cards: int = 0
    red_cards: int = 0
    minutes_played: int = 0
    rating: Optional[float] = None

# Helper functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, username: str, role: str) -> str:
    payload = {
        'user_id': user_id,
        'username': username,
        'role': role,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

# Auth endpoints
@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    existing = await db.users.find_one({"username": user_data.username})
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    user = User(
        username=user_data.username,
        email=user_data.email,
        full_name=user_data.full_name,
        role=user_data.role
    )
    
    doc = user.model_dump()
    doc['password'] = hash_password(user_data.password)
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.users.insert_one(doc)
    
    token = create_token(user.id, user.username, user.role.value)
    return {"user": user, "token": token}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"username": credentials.username})
    if not user_doc or not verify_password(credentials.password, user_doc['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user = User(**{k: v for k, v in user_doc.items() if k != 'password'})
    token = create_token(user.id, user.username, user.role.value)
    return {"user": user, "token": token}

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    user_doc = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0, "password": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user_doc)

# Player endpoints
@api_router.post("/players", response_model=Player)
async def create_player(player_data: PlayerCreate, current_user: dict = Depends(get_current_user)):
    player = Player(**player_data.model_dump())
    doc = player.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.players.insert_one(doc)
    return player

@api_router.get("/players", response_model=List[Player])
async def get_players(current_user: dict = Depends(get_current_user)):
    players = await db.players.find({}, {"_id": 0}).to_list(1000)
    for player in players:
        if isinstance(player.get('created_at'), str):
            player['created_at'] = datetime.fromisoformat(player['created_at'])
    return players

@api_router.get("/players/{player_id}", response_model=Player)
async def get_player(player_id: str, current_user: dict = Depends(get_current_user)):
    player = await db.players.find_one({"id": player_id}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Player not found")
    if isinstance(player.get('created_at'), str):
        player['created_at'] = datetime.fromisoformat(player['created_at'])
    return Player(**player)

@api_router.put("/players/{player_id}", response_model=Player)
async def update_player(player_id: str, player_data: PlayerCreate, current_user: dict = Depends(get_current_user)):
    doc = player_data.model_dump()
    result = await db.players.update_one({"id": player_id}, {"$set": doc})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Player not found")
    updated = await db.players.find_one({"id": player_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    return Player(**updated)

@api_router.delete("/players/{player_id}")
async def delete_player(player_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.players.delete_one({"id": player_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Player not found")
    return {"message": "Player deleted successfully"}

# Match endpoints
@api_router.post("/matches", response_model=Match)
async def create_match(match_data: MatchCreate, current_user: dict = Depends(get_current_user)):
    match = Match(**match_data.model_dump())
    doc = match.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.matches.insert_one(doc)
    return match

@api_router.get("/matches", response_model=List[Match])
async def get_matches(current_user: dict = Depends(get_current_user)):
    matches = await db.matches.find({}, {"_id": 0}).to_list(1000)
    for match in matches:
        if isinstance(match.get('created_at'), str):
            match['created_at'] = datetime.fromisoformat(match['created_at'])
    return matches

@api_router.put("/matches/{match_id}", response_model=Match)
async def update_match(match_id: str, match_data: MatchCreate, current_user: dict = Depends(get_current_user)):
    doc = match_data.model_dump()
    result = await db.matches.update_one({"id": match_id}, {"$set": doc})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Match not found")
    updated = await db.matches.find_one({"id": match_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    return Match(**updated)

@api_router.delete("/matches/{match_id}")
async def delete_match(match_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.matches.delete_one({"id": match_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Match not found")
    return {"message": "Match deleted successfully"}

# Training endpoints
@api_router.post("/trainings", response_model=Training)
async def create_training(training_data: TrainingCreate, current_user: dict = Depends(get_current_user)):
    training = Training(**training_data.model_dump())
    doc = training.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.trainings.insert_one(doc)
    return training

@api_router.get("/trainings", response_model=List[Training])
async def get_trainings(current_user: dict = Depends(get_current_user)):
    trainings = await db.trainings.find({}, {"_id": 0}).to_list(1000)
    for training in trainings:
        if isinstance(training.get('created_at'), str):
            training['created_at'] = datetime.fromisoformat(training['created_at'])
    return trainings

@api_router.put("/trainings/{training_id}", response_model=Training)
async def update_training(training_id: str, training_data: TrainingCreate, current_user: dict = Depends(get_current_user)):
    doc = training_data.model_dump()
    result = await db.trainings.update_one({"id": training_id}, {"$set": doc})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Training not found")
    updated = await db.trainings.find_one({"id": training_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    return Training(**updated)

@api_router.delete("/trainings/{training_id}")
async def delete_training(training_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.trainings.delete_one({"id": training_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Training not found")
    return {"message": "Training deleted successfully"}

# Injury endpoints
@api_router.post("/injuries", response_model=Injury)
async def create_injury(injury_data: InjuryCreate, current_user: dict = Depends(get_current_user)):
    injury = Injury(**injury_data.model_dump())
    doc = injury.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.injuries.insert_one(doc)
    return injury

@api_router.get("/injuries", response_model=List[Injury])
async def get_injuries(current_user: dict = Depends(get_current_user)):
    injuries = await db.injuries.find({}, {"_id": 0}).to_list(1000)
    for injury in injuries:
        if isinstance(injury.get('created_at'), str):
            injury['created_at'] = datetime.fromisoformat(injury['created_at'])
    return injuries

@api_router.put("/injuries/{injury_id}", response_model=Injury)
async def update_injury(injury_id: str, injury_data: InjuryCreate, current_user: dict = Depends(get_current_user)):
    doc = injury_data.model_dump()
    result = await db.injuries.update_one({"id": injury_id}, {"$set": doc})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Injury not found")
    updated = await db.injuries.find_one({"id": injury_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    return Injury(**updated)

@api_router.delete("/injuries/{injury_id}")
async def delete_injury(injury_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.injuries.delete_one({"id": injury_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Injury not found")
    return {"message": "Injury deleted successfully"}

# Finance endpoints
@api_router.post("/finances", response_model=Finance)
async def create_finance(finance_data: FinanceCreate, current_user: dict = Depends(get_current_user)):
    finance = Finance(**finance_data.model_dump())
    doc = finance.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.finances.insert_one(doc)
    return finance

@api_router.get("/finances", response_model=List[Finance])
async def get_finances(current_user: dict = Depends(get_current_user)):
    finances = await db.finances.find({}, {"_id": 0}).to_list(1000)
    for finance in finances:
        if isinstance(finance.get('created_at'), str):
            finance['created_at'] = datetime.fromisoformat(finance['created_at'])
    return finances

@api_router.get("/finances/summary")
async def get_finance_summary(current_user: dict = Depends(get_current_user)):
    finances = await db.finances.find({}, {"_id": 0}).to_list(1000)
    
    total_income = sum(f['amount'] for f in finances if f['transaction_type'] in ['Transfer Out', 'Income'])
    total_expense = sum(f['amount'] for f in finances if f['transaction_type'] in ['Salary', 'Transfer In', 'Expense'])
    balance = total_income - total_expense
    
    return {
        "total_income": total_income,
        "total_expense": total_expense,
        "balance": balance,
        "transactions_count": len(finances)
    }

@api_router.delete("/finances/{finance_id}")
async def delete_finance(finance_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.finances.delete_one({"id": finance_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Finance record not found")
    return {"message": "Finance record deleted successfully"}

# Player Stats endpoints
@api_router.post("/player-stats", response_model=PlayerStats)
async def create_player_stats(stats_data: PlayerStatsCreate, current_user: dict = Depends(get_current_user)):
    stats = PlayerStats(**stats_data.model_dump())
    doc = stats.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.player_stats.insert_one(doc)
    return stats

@api_router.get("/player-stats/player/{player_id}", response_model=List[PlayerStats])
async def get_player_stats(player_id: str, current_user: dict = Depends(get_current_user)):
    stats = await db.player_stats.find({"player_id": player_id}, {"_id": 0}).to_list(1000)
    for stat in stats:
        if isinstance(stat.get('created_at'), str):
            stat['created_at'] = datetime.fromisoformat(stat['created_at'])
    return stats

# Dashboard/Analytics endpoints
@api_router.get("/dashboard")
async def get_dashboard_data(current_user: dict = Depends(get_current_user)):
    players_count = await db.players.count_documents({})
    matches_count = await db.matches.count_documents({})
    injuries_count = await db.injuries.count_documents({"status": "Active"})
    
    # Get upcoming matches
    all_matches = await db.matches.find({"status": "Scheduled"}, {"_id": 0}).sort("match_date", 1).to_list(5)
    
    # Get recent injuries
    recent_injuries = await db.injuries.find({"status": "Active"}, {"_id": 0}).sort("injury_date", -1).to_list(5)
    
    # Get financial summary
    finances = await db.finances.find({}, {"_id": 0}).to_list(1000)
    total_expense = sum(f['amount'] for f in finances if f['transaction_type'] in ['Salary', 'Transfer In', 'Expense'])
    
    return {
        "total_players": players_count,
        "total_matches": matches_count,
        "active_injuries": injuries_count,
        "total_expenses": total_expense,
        "upcoming_matches": all_matches,
        "recent_injuries": recent_injuries
    }

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()