import { NextRequest, NextResponse } from "next/server";
import { verifyAdminAPI } from "@/lib/auth/adminOnly";
import { getGalleryCollection } from "@/lib/db";
import { ObjectId } from "mongodb";
import { IGalleryImage } from "@/types";
import { parseDecorationPrices } from "@/lib/gallery/decorationPrices";
import { toStoredDecorationPrices } from "@/lib/gallery/storeDecorationPrices";

export async function GET() {
  const auth = await verifyAdminAPI();
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const collection = await getGalleryCollection();
    const images = await collection.find({}).sort({ createdAt: -1 }).toArray();
    
    return NextResponse.json(images);
  } catch (error) {
    console.error("Gallery GET Error:", error);
    return NextResponse.json({ error: "Failed to fetch gallery images" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await verifyAdminAPI();
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  try {
    const body = await request.json();
    const { imageUrl, title, description, categories, collectionIds, decorationPrice, decorationPrices, isActive, defaultAddons } = body;

    // Basic validation
    if (!imageUrl || !title) {
      return NextResponse.json({ error: "Image URL and Title are required" }, { status: 400 });
    }

    const parsedPrices = parseDecorationPrices(decorationPrices);
    if (!parsedPrices.ok) {
      return NextResponse.json({ error: parsedPrices.error }, { status: 400 });
    }

    const collection = await getGalleryCollection();
    
    const newImage: Omit<IGalleryImage, "_id"> = {
      imageUrl,
      title,
      description: description || "",
      categories: categories || [],
      collectionIds: Array.isArray(collectionIds) ? collectionIds : [],
      decorationPrice: decorationPrice !== undefined ? Number(decorationPrice) : undefined,
      decorationPrices: await toStoredDecorationPrices(parsedPrices.value),
      isActive: isActive !== undefined ? !!isActive : true,
      createdAt: new Date(),
      updatedAt: new Date(),
      defaultAddons: defaultAddons?.map((da: any) => ({
          addonId: new ObjectId(String(da.addonId)),
          variantId: new ObjectId(String(da.variantId))
      })) || [],
    };

    const result = await collection.insertOne(newImage as any);

    return NextResponse.json({ success: true, insertedId: result.insertedId }, { status: 201 });
  } catch (error) {
    console.error("Gallery POST Error:", error);
    return NextResponse.json({ error: "Failed to create gallery image" }, { status: 500 });
  }
}
