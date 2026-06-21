from fastapi import APIRouter
from database import get_connection
from pydantic import BaseModel

router = APIRouter()

# Schema for delete request
class DeleteBayanRequest(BaseModel):
    bayanId: int
    userId: int

# ============================================================
# DELETE BAYAN BOOKMARK BY BODY DATA
# ============================================================
@router.delete("/deleteBayanBookmark")
def delete_bayan_bookmark(req: DeleteBayanRequest):
    """
    Delete a bayan bookmark using BayanID and userId from the request body.
    """
    bayanId = req.bayanId
    userId = req.userId
    
    conn = get_connection()
    if conn is None:
        return {"message": "Database connection error", "success": False}
    
    try:
        cursor = conn.cursor()
        
        # Check if bookmark exists for this user
        cursor.execute("SELECT BayanID FROM BookmarkBayan WHERE BayanID = ? AND profileID = ?", (bayanId, userId))
        if not cursor.fetchone():
            conn.close()
            return {"message": "Bayan bookmark not found for this user", "success": False}
        
        # Delete query using both IDs
        cursor.execute("DELETE FROM BookmarkBayan WHERE BayanID = ? AND profileID = ?", (bayanId, userId))
        
        conn.commit()
        conn.close()
        
        return {
            "message": "Bayan bookmark deleted successfully",
            "success": True,
            "bayanId": bayanId
        }
        
    except Exception as e:
        if conn:
            conn.rollback()
            conn.close()
        return {"message": f"Error: {str(e)}", "success": False}

