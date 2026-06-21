from fastapi import APIRouter, HTTPException
from database import get_connection
from pydantic import BaseModel
from typing import Optional
from datetime import datetime

router = APIRouter()

# ============================================================
# 1. GET - Get saved progress
# ============================================================
class DailyBayanProgressResponse(BaseModel):
    status: str
    profileId: int
    current_bayan_id: int
    updated_at: Optional[str] = None

@router.get("/daily/bayan/{profileId}", response_model=DailyBayanProgressResponse)
def get_daily_bayan_progress(profileId: int):
    conn = get_connection()
    if conn is None:
        raise HTTPException(status_code=500, detail="Database connection failed")

    try:
        cursor = conn.cursor()
        query = """
            SELECT current_bayan_id, updated_at
            FROM daily_bayan
            WHERE profileId = ?
        """
        cursor.execute(query, (profileId,))
        row = cursor.fetchone()

        if row:
            return {
                "status": "success",
                "profileId": profileId,
                "current_bayan_id": row[0],
                "updated_at": str(row[1]) if row[1] else None
            }
        else:
            # No progress found, return defaults (Bayan ID 1)
            return {
                "status": "success",
                "profileId": profileId,
                "current_bayan_id": 1,
                "updated_at": None
            }
    except Exception as e:
        print(f"Error in get_daily_bayan_progress: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        conn.close()


# ============================================================
# 2. POST - Save/Update progress
# ============================================================
class DailyBayanSaveSchema(BaseModel):
    profileId: int
    current_bayan_id: int

@router.post("/daily/bayan")
def save_daily_bayan_progress(data: DailyBayanSaveSchema):
    conn = get_connection()
    if conn is None:
        raise HTTPException(status_code=500, detail="Database connection failed")

    try:
        cursor = conn.cursor()
        
        # Check if record exists
        check_query = "SELECT id FROM daily_bayan WHERE profileId = ?"
        cursor.execute(check_query, (data.profileId,))
        existing = cursor.fetchone()

        if existing:
            # Update existing
            update_query = """
                UPDATE daily_bayan 
                SET current_bayan_id = ?, 
                    updated_at = GETDATE()
                WHERE profileId = ?
            """
            cursor.execute(update_query, (data.current_bayan_id, data.profileId))
        else:
            # Insert new
            insert_query = """
                INSERT INTO daily_bayan (profileId, current_bayan_id, updated_at)
                VALUES (?, ?, GETDATE())
            """
            cursor.execute(insert_query, (data.profileId, data.current_bayan_id))

        conn.commit()
        return {"status": "success", "message": "Progress saved"}

    except Exception as e:
        print(f"Error in save_daily_bayan_progress: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        conn.close()


# ============================================================
# 3. DELETE - Reset progress
# ============================================================
@router.delete("/daily/bayan/{profileId}")
def reset_daily_bayan_progress(profileId: int):
    conn = get_connection()
    if conn is None:
        raise HTTPException(status_code=500, detail="Database connection failed")

    try:
        cursor = conn.cursor()
        
        # Delete record
        delete_query = "DELETE FROM daily_bayan WHERE profileId = ?"
        cursor.execute(delete_query, (profileId,))
        conn.commit()

        return {"status": "success", "message": "Progress reset"}

    except Exception as e:
        print(f"Error in reset_daily_bayan_progress: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        conn.close()
