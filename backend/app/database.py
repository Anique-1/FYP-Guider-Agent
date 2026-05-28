from motor.motor_asyncio import AsyncIOMotorClient
from app.config import settings
import logging

logger = logging.getLogger(__name__)

class Database:
    client: AsyncIOMotorClient = None
    db = None

db_helper = Database()

async def connect_to_mongo():
    try:
        db_helper.client = AsyncIOMotorClient(settings.MONGODB_URL)
        db_helper.db = db_helper.client[settings.DATABASE_NAME]
        
        # Test connection
        await db_helper.client.admin.command('ping')
        
        # Create indexes
        await db_helper.db.users.create_index("email", unique=True)
        
        logger.info("Connected to MongoDB successfully!")
    except Exception as e:
        logger.error(f"Failed to connect to MongoDB: {e}")
        raise e

async def close_mongo_connection():
    if db_helper.client:
        db_helper.client.close()
        logger.info("Closed MongoDB connection.")

def get_db():
    return db_helper.db
