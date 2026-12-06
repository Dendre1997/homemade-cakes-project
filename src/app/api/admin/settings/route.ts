import { verifyAdminAPI } from "@/lib/auth/adminOnly";
import { NextRequest, NextResponse } from "next/server";
import clientPromise from "@/lib/db";
import { AppSettings } from "@/types";
import { revalidatePath } from "next/cache";
import { getAppSettings } from "@/lib/api/settings";
import { getPublicIdFromUrl } from "@/lib/cloudinaryUtils";
import cloudinary from "@/lib/cloudinary";

/**
 * Flattens a nested object into MongoDB dot-notation keys for partial $set updates.
 * Arrays are kept intact (not flattened) so list fields replace atomically.
 */
function flattenForMongoSet(
  obj: Record<string, unknown>,
  prefix = ""
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(obj)) {
    if (key === "_id") continue;
    if (value === undefined) continue;

    const path = prefix ? `${prefix}.${key}` : key;

    if (Array.isArray(value)) {
      result[path] = value;
      continue;
    }

    if (
      value !== null &&
      typeof value === "object" &&
      !(value instanceof Date)
    ) {
      Object.assign(
        result,
        flattenForMongoSet(value as Record<string, unknown>, path)
      );
      continue;
    }

    result[path] = value;
  }

  return result;
}

export async function GET() {
  const auth = await verifyAdminAPI();
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const settings = await getAppSettings();
    return NextResponse.json(settings);
  } catch (error) {
    console.error("Failed to fetch settings:", error);
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const auth = await verifyAdminAPI();
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const body = await req.json();
    const client = await clientPromise;
    const db = client.db(process.env.MONGODB_DB_NAME);

    const filter = { _id: "global_settings" };

    const { _id, ...updateData } = body as Record<string, unknown>;
    const hasCandyBarImage = "candyBarImageUrl" in updateData;
    if (hasCandyBarImage) {
      const raw = updateData.candyBarImageUrl;
      updateData.candyBarImageUrl = typeof raw === "string" ? raw.trim() : "";
    }
    const flattenedUpdate = flattenForMongoSet(updateData);

    if (Object.keys(flattenedUpdate).length === 0) {
      return NextResponse.json(
        { error: "No valid settings fields to update" },
        { status: 400 }
      );
    }

    const collection = db.collection<AppSettings>("app_settings");
    const previous = hasCandyBarImage
      ? await collection.findOne(filter, { projection: { candyBarImageUrl: 1 } })
      : null;

    const result = await collection.findOneAndUpdate(
      filter,
      { $set: flattenedUpdate },
      { upsert: true, returnDocument: "after" }
    );

    const oldCandyBarImageUrl = previous?.candyBarImageUrl;
    if (hasCandyBarImage && oldCandyBarImageUrl && oldCandyBarImageUrl !== updateData.candyBarImageUrl) {
      const oldPublicId = getPublicIdFromUrl(oldCandyBarImageUrl);
      const newPublicId = getPublicIdFromUrl(String(updateData.candyBarImageUrl));
      // A crop only changes the URL transform, so the same asset must survive.
      if (oldPublicId && oldPublicId !== newPublicId) {
        cloudinary.uploader
          .destroy(oldPublicId, { invalidate: true })
          .catch((err: unknown) => console.error("Failed to delete old Candy bar image:", err));
      }
    }

    revalidatePath("/checkout");

    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to update settings:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
