import * as fs from "fs";
import * as path from "path";
import { 
  getPlayersNeedingImageIngestion, 
  updatePlayerImage,
  updateSyncMetadata 
} from "./data-service";

const IMAGES_DIR = path.resolve(process.cwd(), "assets", "player-images");
const THUMBNAILS_DIR = path.resolve(process.cwd(), "assets", "player-thumbnails");

async function ensureDirectories() {
  if (!fs.existsSync(IMAGES_DIR)) {
    fs.mkdirSync(IMAGES_DIR, { recursive: true });
  }
  if (!fs.existsSync(THUMBNAILS_DIR)) {
    fs.mkdirSync(THUMBNAILS_DIR, { recursive: true });
  }
}

async function downloadImage(url: string, destPath: string): Promise<boolean> {
  try {
    console.log(`[Images] Downloading: ${url}`);
    
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; TennisApp/1.0)",
      },
    });
    
    if (!response.ok) {
      console.error(`[Images] Failed to download ${url}: ${response.status}`);
      return false;
    }
    
    const buffer = Buffer.from(await response.arrayBuffer());
    fs.writeFileSync(destPath, buffer);
    console.log(`[Images] Saved to: ${destPath}`);
    return true;
  } catch (error) {
    console.error(`[Images] Error downloading ${url}:`, error);
    return false;
  }
}

export async function ingestPlayerImages(): Promise<{ processed: number; success: number }> {
  await ensureDirectories();
  
  const playersNeedingImages = await getPlayersNeedingImageIngestion();
  console.log(`[Images] Found ${playersNeedingImages.length} players needing image ingestion`);
  
  if (playersNeedingImages.length === 0) {
    return { processed: 0, success: 0 };
  }
  
  await updateSyncMetadata("images", {
    status: "syncing",
    lastSyncAt: new Date(),
  });
  
  let successCount = 0;
  
  for (const player of playersNeedingImages) {
    if (!player.imageUrl) continue;
    
    try {
      const ext = player.imageUrl.includes(".png") ? ".png" : ".jpg";
      const filename = `${player.id}${ext}`;
      const imagePath = path.join(IMAGES_DIR, filename);
      const thumbnailPath = path.join(THUMBNAILS_DIR, filename);
      
      const success = await downloadImage(player.imageUrl, imagePath);
      
      if (success) {
        fs.copyFileSync(imagePath, thumbnailPath);
        
        const localImageUrl = `/assets/player-images/${filename}`;
        const localThumbnailUrl = `/assets/player-thumbnails/${filename}`;
        
        await updatePlayerImage(player.id, localImageUrl, localThumbnailUrl);
        successCount++;
        console.log(`[Images] Successfully ingested image for ${player.id}`);
      }
    } catch (error) {
      console.error(`[Images] Error processing ${player.id}:`, error);
    }
  }
  
  await updateSyncMetadata("images", {
    status: "idle",
    lastSuccessfulSyncAt: new Date(),
    playerCount: successCount,
  });
  
  console.log(`[Images] Completed: ${successCount}/${playersNeedingImages.length} successful`);
  
  return { processed: playersNeedingImages.length, success: successCount };
}

export async function runImageIngestion(): Promise<{ success: boolean; message: string }> {
  try {
    const result = await ingestPlayerImages();
    return {
      success: true,
      message: `Processed ${result.processed} players, ${result.success} successful`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[Images] Ingestion failed:", message);
    return { success: false, message };
  }
}
