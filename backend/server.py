from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import asyncio
import resend

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Resend configuration
resend.api_key = os.environ.get('RESEND_API_KEY', '')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')
ADMIN_EMAIL = os.environ.get('ADMIN_EMAIL', 'info@dmsrealestatellc.com')

# JWT configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'dms-real-estate-secret-key-2024')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24

# Create the main app
app = FastAPI(title="DMS Real Estate API")

# Create router with /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer(auto_error=False)

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    phone: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    phone: Optional[str] = None
    role: str = "user"
    favorites: List[str] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PropertyCreate(BaseModel):
    title: str
    description: str
    price: float
    property_type: str  # apartment, villa, house, penthouse
    status: str  # for_sale, for_rent
    bedrooms: int
    bathrooms: int
    area: float
    location: str
    address: str
    amenities: List[str] = []
    images: List[str] = []
    featured: bool = False
    latitude: Optional[float] = None
    longitude: Optional[float] = None

class Property(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    price: float
    property_type: str
    status: str
    bedrooms: int
    bathrooms: int
    area: float
    location: str
    address: str
    amenities: List[str] = []
    images: List[str] = []
    featured: bool = False
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class InquiryCreate(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    subject: str
    message: str
    property_id: Optional[str] = None

class Inquiry(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    phone: Optional[str] = None
    subject: str
    message: str
    property_id: Optional[str] = None
    status: str = "new"  # new, read, responded
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TeamMember(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    position: str
    image: str
    bio: Optional[str] = None

# ==================== AUTH HELPERS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, role: str) -> str:
    payload = {
        'user_id': user_id,
        'role': role,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(credentials.credentials)
    user = await db.users.find_one({"id": payload['user_id']}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

async def get_optional_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        return None
    try:
        payload = decode_token(credentials.credentials)
        user = await db.users.find_one({"id": payload['user_id']}, {"_id": 0})
        return user
    except:
        return None

async def require_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    user = await get_current_user(credentials)
    if user.get('role') != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# ==================== EMAIL HELPER ====================

async def send_email(to: str, subject: str, html: str):
    if not resend.api_key:
        logger.warning("Resend API key not configured, skipping email")
        return None
    try:
        params = {
            "from": SENDER_EMAIL,
            "to": [to],
            "subject": subject,
            "html": html
        }
        result = await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Email sent to {to}: {result}")
        return result
    except Exception as e:
        logger.error(f"Failed to send email: {str(e)}")
        return None

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register")
async def register(data: UserCreate):
    existing = await db.users.find_one({"email": data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(
        name=data.name,
        email=data.email,
        phone=data.phone
    )
    user_dict = user.model_dump()
    user_dict['password_hash'] = hash_password(data.password)
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    token = create_token(user.id, user.role)
    
    return {
        "token": token,
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role
        }
    }

@api_router.post("/auth/login")
async def login(data: UserLogin):
    user = await db.users.find_one({"email": data.email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(data.password, user.get('password_hash', '')):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user['id'], user.get('role', 'user'))
    
    return {
        "token": token,
        "user": {
            "id": user['id'],
            "name": user['name'],
            "email": user['email'],
            "role": user.get('role', 'user')
        }
    }

@api_router.get("/auth/me")
async def get_me(user: dict = Depends(get_current_user)):
    return {
        "id": user['id'],
        "name": user['name'],
        "email": user['email'],
        "phone": user.get('phone'),
        "role": user.get('role', 'user'),
        "favorites": user.get('favorites', [])
    }

# ==================== PROPERTY ROUTES ====================

@api_router.get("/properties")
async def get_properties(
    property_type: Optional[str] = None,
    status: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    bedrooms: Optional[int] = None,
    location: Optional[str] = None,
    featured: Optional[bool] = None,
    search: Optional[str] = None,
    limit: int = 50,
    skip: int = 0
):
    query = {}
    
    if property_type and property_type != "all":
        query['property_type'] = property_type
    if status and status != "all":
        query['status'] = status
    if min_price is not None:
        query['price'] = {'$gte': min_price}
    if max_price is not None:
        query.setdefault('price', {})['$lte'] = max_price
    if bedrooms is not None:
        query['bedrooms'] = bedrooms
    if location:
        query['location'] = {'$regex': location, '$options': 'i'}
    if featured is not None:
        query['featured'] = featured
    if search:
        query['$or'] = [
            {'title': {'$regex': search, '$options': 'i'}},
            {'description': {'$regex': search, '$options': 'i'}},
            {'location': {'$regex': search, '$options': 'i'}}
        ]
    
    properties = await db.properties.find(query, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    total = await db.properties.count_documents(query)
    
    return {"properties": properties, "total": total}

@api_router.get("/properties/featured")
async def get_featured_properties(limit: int = 6):
    properties = await db.properties.find({"featured": True}, {"_id": 0}).limit(limit).to_list(limit)
    return {"properties": properties}

@api_router.get("/properties/{property_id}")
async def get_property(property_id: str):
    prop = await db.properties.find_one({"id": property_id}, {"_id": 0})
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    return prop

@api_router.post("/properties", status_code=201)
async def create_property(data: PropertyCreate, admin: dict = Depends(require_admin)):
    prop = Property(**data.model_dump())
    prop_dict = prop.model_dump()
    prop_dict['created_at'] = prop_dict['created_at'].isoformat()
    prop_dict['updated_at'] = prop_dict['updated_at'].isoformat()
    
    await db.properties.insert_one(prop_dict)
    # Fetch the created property without _id to avoid ObjectId serialization issues
    created = await db.properties.find_one({"id": prop.id}, {"_id": 0})
    return created

@api_router.put("/properties/{property_id}")
async def update_property(property_id: str, data: PropertyCreate, admin: dict = Depends(require_admin)):
    existing = await db.properties.find_one({"id": property_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Property not found")
    
    update_data = data.model_dump()
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.properties.update_one({"id": property_id}, {"$set": update_data})
    
    updated = await db.properties.find_one({"id": property_id}, {"_id": 0})
    return updated

@api_router.delete("/properties/{property_id}")
async def delete_property(property_id: str, admin: dict = Depends(require_admin)):
    result = await db.properties.delete_one({"id": property_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Property not found")
    return {"message": "Property deleted successfully"}

# ==================== FAVORITES ROUTES ====================

@api_router.post("/favorites/{property_id}")
async def add_favorite(property_id: str, user: dict = Depends(get_current_user)):
    prop = await db.properties.find_one({"id": property_id}, {"_id": 0})
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    
    await db.users.update_one(
        {"id": user['id']},
        {"$addToSet": {"favorites": property_id}}
    )
    return {"message": "Added to favorites"}

@api_router.delete("/favorites/{property_id}")
async def remove_favorite(property_id: str, user: dict = Depends(get_current_user)):
    await db.users.update_one(
        {"id": user['id']},
        {"$pull": {"favorites": property_id}}
    )
    return {"message": "Removed from favorites"}

@api_router.get("/favorites")
async def get_favorites(user: dict = Depends(get_current_user)):
    favorite_ids = user.get('favorites', [])
    if not favorite_ids:
        return {"properties": []}
    
    properties = await db.properties.find(
        {"id": {"$in": favorite_ids}},
        {"_id": 0}
    ).to_list(100)
    
    return {"properties": properties}

# ==================== INQUIRY ROUTES ====================

@api_router.post("/inquiries", status_code=201)
async def create_inquiry(data: InquiryCreate):
    inquiry = Inquiry(**data.model_dump())
    inquiry_dict = inquiry.model_dump()
    inquiry_dict['created_at'] = inquiry_dict['created_at'].isoformat()
    
    await db.inquiries.insert_one(inquiry_dict)
    
    # Send notification email to admin
    property_info = ""
    if data.property_id:
        prop = await db.properties.find_one({"id": data.property_id}, {"_id": 0})
        if prop:
            property_info = f"<p><strong>Property:</strong> {prop.get('title', 'N/A')}</p>"
    
    email_html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0F172A;">New Inquiry - DMS Real Estate</h2>
        <p><strong>Name:</strong> {data.name}</p>
        <p><strong>Email:</strong> {data.email}</p>
        <p><strong>Phone:</strong> {data.phone or 'Not provided'}</p>
        <p><strong>Subject:</strong> {data.subject}</p>
        {property_info}
        <p><strong>Message:</strong></p>
        <p style="background: #f5f5f5; padding: 15px; border-radius: 5px;">{data.message}</p>
    </div>
    """
    
    await send_email(ADMIN_EMAIL, f"New Inquiry: {data.subject}", email_html)
    
    # Send confirmation to user
    confirmation_html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #0F172A;">Thank You for Your Inquiry</h2>
        <p>Dear {data.name},</p>
        <p>Thank you for contacting DMS Real Estate. We have received your inquiry and our team will get back to you within 24 hours.</p>
        <p>Best regards,<br>DMS Real Estate Team</p>
        <hr style="border: none; border-top: 1px solid #E2E8F0; margin: 20px 0;">
        <p style="color: #64748B; font-size: 12px;">DMS Real Estates L.L.C<br>Dubai, UAE<br>+(44) 784 687 8851</p>
    </div>
    """
    
    await send_email(data.email, "Thank you for your inquiry - DMS Real Estate", confirmation_html)
    
    return {"message": "Inquiry submitted successfully", "id": inquiry.id}

@api_router.get("/inquiries")
async def get_inquiries(admin: dict = Depends(require_admin)):
    inquiries = await db.inquiries.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"inquiries": inquiries}

@api_router.put("/inquiries/{inquiry_id}/status")
async def update_inquiry_status(inquiry_id: str, status: str, admin: dict = Depends(require_admin)):
    if status not in ["new", "read", "responded"]:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    result = await db.inquiries.update_one({"id": inquiry_id}, {"$set": {"status": status}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Inquiry not found")
    
    return {"message": "Status updated"}

# ==================== TEAM ROUTES ====================

@api_router.get("/team")
async def get_team():
    team = await db.team.find({}, {"_id": 0}).to_list(20)
    return {"team": team}

@api_router.post("/team", status_code=201)
async def create_team_member(data: TeamMember, admin: dict = Depends(require_admin)):
    member_dict = data.model_dump()
    await db.team.insert_one(member_dict)
    return member_dict

# ==================== STATS ROUTES ====================

@api_router.get("/stats")
async def get_stats():
    total_properties = await db.properties.count_documents({})
    for_sale = await db.properties.count_documents({"status": "for_sale"})
    for_rent = await db.properties.count_documents({"status": "for_rent"})
    total_inquiries = await db.inquiries.count_documents({})
    
    return {
        "total_properties": total_properties,
        "for_sale": for_sale,
        "for_rent": for_rent,
        "total_inquiries": total_inquiries,
        "years_experience": 15,
        "happy_clients": 1000,
        "awards": 20
    }

# ==================== SEED DATA ====================

@api_router.post("/seed")
async def seed_data():
    # Check if already seeded
    existing = await db.properties.count_documents({})
    if existing > 0:
        return {"message": "Data already seeded"}
    
    # Seed properties
    properties = [
        {
            "id": str(uuid.uuid4()),
            "title": "Luxury Marina Penthouse",
            "description": "Stunning 4-bedroom penthouse with panoramic views of Dubai Marina. Features include private pool, smart home system, and direct elevator access. Premium finishes throughout with Italian marble flooring and custom cabinetry.",
            "price": 12500000,
            "property_type": "penthouse",
            "status": "for_sale",
            "bedrooms": 4,
            "bathrooms": 5,
            "area": 5500,
            "location": "Dubai Marina",
            "address": "Marina Gate Tower 1, Dubai Marina",
            "amenities": ["Private Pool", "Smart Home", "Private Elevator", "Gym", "Concierge", "Sea View"],
            "images": [
                "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800",
                "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800",
                "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=800"
            ],
            "featured": True,
            "latitude": 25.0804,
            "longitude": 55.1403,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Palm Jumeirah Villa",
            "description": "Exquisite beachfront villa on the Palm Jumeirah with private beach access. This masterpiece features 6 bedrooms, infinity pool, and breathtaking views of the Arabian Gulf.",
            "price": 28000000,
            "property_type": "villa",
            "status": "for_sale",
            "bedrooms": 6,
            "bathrooms": 7,
            "area": 12000,
            "location": "Palm Jumeirah",
            "address": "Frond M, Palm Jumeirah",
            "amenities": ["Private Beach", "Infinity Pool", "Cinema Room", "Wine Cellar", "Staff Quarters", "Garden"],
            "images": [
                "https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=800",
                "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800",
                "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800"
            ],
            "featured": True,
            "latitude": 25.1124,
            "longitude": 55.1390,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Downtown Dubai Apartment",
            "description": "Modern 2-bedroom apartment in the heart of Downtown Dubai with stunning Burj Khalifa views. Walking distance to Dubai Mall and Dubai Fountain.",
            "price": 15000,
            "property_type": "apartment",
            "status": "for_rent",
            "bedrooms": 2,
            "bathrooms": 2,
            "area": 1400,
            "location": "Downtown Dubai",
            "address": "Boulevard Point, Downtown Dubai",
            "amenities": ["Burj Khalifa View", "Gym", "Pool", "Concierge", "Parking", "Balcony"],
            "images": [
                "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800",
                "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800",
                "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800"
            ],
            "featured": True,
            "latitude": 25.1972,
            "longitude": 55.2744,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Emirates Hills Mansion",
            "description": "Prestigious 8-bedroom mansion in Emirates Hills with golf course views. Features include grand entrance, multiple living areas, and landscaped gardens.",
            "price": 45000000,
            "property_type": "villa",
            "status": "for_sale",
            "bedrooms": 8,
            "bathrooms": 10,
            "area": 18000,
            "location": "Emirates Hills",
            "address": "Sector E, Emirates Hills",
            "amenities": ["Golf View", "Tennis Court", "Pool", "Spa", "Home Theater", "Multiple Garages"],
            "images": [
                "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=800",
                "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=800",
                "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=800"
            ],
            "featured": True,
            "latitude": 25.0657,
            "longitude": 55.1713,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "title": "JBR Beachfront Apartment",
            "description": "Stunning 3-bedroom apartment with direct beach access at JBR. Fully furnished with designer interiors and panoramic sea views.",
            "price": 22000,
            "property_type": "apartment",
            "status": "for_rent",
            "bedrooms": 3,
            "bathrooms": 3,
            "area": 2200,
            "location": "Jumeirah Beach Residence",
            "address": "Sadaf 7, JBR",
            "amenities": ["Beach Access", "Sea View", "Furnished", "Gym", "Pool", "Retail Access"],
            "images": [
                "https://images.unsplash.com/photo-1600585154526-990dced4db0d?w=800",
                "https://images.unsplash.com/photo-1600573472550-8090b5e0745e?w=800",
                "https://images.unsplash.com/photo-1600566752355-35792bedcfea?w=800"
            ],
            "featured": True,
            "latitude": 25.0781,
            "longitude": 55.1332,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Business Bay Office Tower",
            "description": "Premium commercial space in Business Bay with stunning canal views. Perfect for corporate headquarters with state-of-the-art facilities.",
            "price": 8500000,
            "property_type": "apartment",
            "status": "for_sale",
            "bedrooms": 0,
            "bathrooms": 4,
            "area": 4500,
            "location": "Business Bay",
            "address": "Bay Square, Business Bay",
            "amenities": ["Canal View", "Meeting Rooms", "Parking", "24/7 Security", "Reception", "Cafeteria"],
            "images": [
                "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800",
                "https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=800",
                "https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=800"
            ],
            "featured": False,
            "latitude": 25.1850,
            "longitude": 55.2617,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    await db.properties.insert_many(properties)
    
    # Seed team members
    team = [
        {
            "id": str(uuid.uuid4()),
            "name": "Sasikumar Maruthamuthu",
            "position": "Managing Director",
            "image": "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400",
            "bio": "With over 15 years of experience in Dubai real estate, Sasikumar leads DMS with vision and excellence."
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Sarah Al-Rashid",
            "position": "Senior Property Consultant",
            "image": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400",
            "bio": "Specializing in luxury villas and penthouses across Dubai's prime locations."
        },
        {
            "id": str(uuid.uuid4()),
            "name": "James Wilson",
            "position": "Investment Advisor",
            "image": "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400",
            "bio": "Expert in off-plan investments and portfolio management for international clients."
        }
    ]
    
    await db.team.insert_many(team)
    
    # Create admin user
    admin_user = {
        "id": str(uuid.uuid4()),
        "name": "Admin",
        "email": "admin@dmsrealestatellc.com",
        "phone": "+44784687851",
        "role": "admin",
        "favorites": [],
        "password_hash": hash_password("admin123"),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    existing_admin = await db.users.find_one({"email": admin_user['email']}, {"_id": 0})
    if not existing_admin:
        await db.users.insert_one(admin_user)
    
    return {"message": "Data seeded successfully"}

@api_router.get("/")
async def root():
    return {"message": "DMS Real Estate API", "version": "1.0.0"}

# Include router
app.include_router(api_router)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
