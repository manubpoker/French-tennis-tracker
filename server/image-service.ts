import * as fs from "fs";
import * as path from "path";
import { db } from "./db";
import { players as playersTable } from "@shared/schema";
import { eq } from "drizzle-orm";

const IMAGES_DIR = path.resolve(process.cwd(), "assets", "player-images");

async function ensureDirectories() {
  if (!fs.existsSync(IMAGES_DIR)) {
    fs.mkdirSync(IMAGES_DIR, { recursive: true });
  }
}

const PLAYER_IMAGE_URLS: Record<string, string> = {
  "arthur-rinderknech": "https://www.atptour.com/-/media/alias/player-headshot/RI35",
  "corentin-moutet": "https://www.atptour.com/-/media/alias/player-headshot/MF10",
  "ugo-humbert": "https://www.atptour.com/-/media/alias/player-headshot/HE37",
  "arthur-fils": "https://www.atptour.com/-/media/alias/player-headshot/FA51",
  "alexandre-muller": "https://www.atptour.com/-/media/alias/player-headshot/MH80",
  "valentin-royer": "https://www.atptour.com/-/media/alias/player-headshot/RJ49",
  "giovanni-mpetshi-perricard": "https://www.atptour.com/-/media/alias/player-headshot/MI99",
  "terence-atmane": "https://www.atptour.com/-/media/alias/player-headshot/A0DI",
  "arthur-cazaux": "https://www.atptour.com/-/media/alias/player-headshot/CL13",
  "gael-monfils": "https://www.atptour.com/-/media/alias/player-headshot/MC65",
  "adrian-mannarino": "https://www.atptour.com/-/media/alias/player-headshot/MA31",
  "quentin-halys": "https://www.atptour.com/-/media/alias/player-headshot/HJ28",
  "hugo-gaston": "https://www.atptour.com/-/media/alias/player-headshot/GH37",
  "benjamin-bonzi": "https://www.atptour.com/-/media/alias/player-headshot/BQ48",
  "kyrian-jacquet": "https://www.atptour.com/-/media/alias/player-headshot/J0DF",
  "ugo-blanchet": "https://www.atptour.com/-/media/alias/player-headshot/B0GW",
  "titouan-droguet": "https://www.atptour.com/-/media/alias/player-headshot/D0FY",
  "pierre-hugues-herbert": "https://www.atptour.com/-/media/alias/player-headshot/HD92",
  "luca-van-assche": "https://www.atptour.com/-/media/alias/player-headshot/VA66",
  "harold-mayot": "https://www.atptour.com/-/media/alias/player-headshot/MJ27",
  "hugo-grenier": "https://www.atptour.com/-/media/alias/player-headshot/GM85",
  "arthur-gea": "https://www.atptour.com/-/media/alias/player-headshot/G0DW",
  "sascha-gueymard-wayenburg": "https://www.atptour.com/-/media/alias/player-headshot/G0BI",
  "dan-added": "https://www.atptour.com/-/media/alias/player-headshot/AQ08",
};

async function downloadImage(url: string, destPath: string): Promise<boolean> {
  try {
    console.log(`[Images] Downloading: ${url}`);
    
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
        "Referer": "https://www.atptour.com/",
      },
    });
    
    if (!response.ok) {
      console.error(`[Images] Failed to download ${url}: ${response.status}`);
      return false;
    }
    
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length < 1000) {
      console.error(`[Images] Image too small, likely invalid: ${buffer.length} bytes`);
      return false;
    }
    
    fs.writeFileSync(destPath, buffer);
    console.log(`[Images] Saved to: ${destPath} (${buffer.length} bytes)`);
    return true;
  } catch (error) {
    console.error(`[Images] Error downloading ${url}:`, error);
    return false;
  }
}

export async function ingestPlayerImages(): Promise<{ processed: number; success: number }> {
  await ensureDirectories();
  
  const allPlayers = await db.select().from(playersTable);
  console.log(`[Images] Processing ${allPlayers.length} players for image ingestion`);
  
  let successCount = 0;
  let processed = 0;
  
  for (const player of allPlayers) {
    const imageUrl = PLAYER_IMAGE_URLS[player.id];
    if (!imageUrl) {
      console.log(`[Images] No image URL configured for ${player.id}`);
      continue;
    }
    
    processed++;
    const filename = `${player.id}.jpg`;
    const imagePath = path.join(IMAGES_DIR, filename);
    
    if (fs.existsSync(imagePath)) {
      const stats = fs.statSync(imagePath);
      if (stats.size > 1000) {
        console.log(`[Images] Image already exists for ${player.id}`);
        const localImageUrl = `/assets/player-images/${filename}`;
        await db.update(playersTable)
          .set({ imageUrl: localImageUrl })
          .where(eq(playersTable.id, player.id));
        successCount++;
        continue;
      }
    }
    
    const success = await downloadImage(imageUrl, imagePath);
    
    if (success) {
      const localImageUrl = `/assets/player-images/${filename}`;
      await db.update(playersTable)
        .set({ imageUrl: localImageUrl })
        .where(eq(playersTable.id, player.id));
      successCount++;
      console.log(`[Images] Successfully ingested image for ${player.id}`);
    }
    
    await new Promise(r => setTimeout(r, 500));
  }
  
  console.log(`[Images] Completed: ${successCount}/${processed} successful`);
  
  return { processed, success: successCount };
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
